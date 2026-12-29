const express = require('express');
const {
  Personnel,
  Rank,
  AuditLog,
  ProfileCorrectionRequest,
} = require('../models');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { recalculateStationStrengths } = require('../services/strengthService');

const router = express.Router();

const RANK_HIERARCHY = {
  HRMS: 0,
  SP: 0,
  CPI: 1,
  CSI: 1,
  SI: 2,
  ASI: 3,
  HC: 4,
  PC: 5,
  WPC: 5,
};

const ALLOWED_CORRECTION_FIELDS = new Set([
  'name',
  'date_of_birth',
  'gender',
  'mobile_number',
  'email',
  'residential_address',
  'emergency_contact',
]);

function formatProfile(p) {
  const stationName = p.police_station_name || p.station_id?.station_name || '';
  return {
    _id: p._id,
    personnel_id: p.personnel_id,
    service_number: p.service_number,
    name: p.name,
    profile_photo: p.profile_photo || '',
    date_of_birth: p.date_of_birth || null,
    gender: p.gender || '',
    rank: p.rank_id?.abbreviation || '',
    rank_name: p.rank_id?.rank_name || '',
    hierarchy_level: p.rank_id?.hierarchy_level ?? 99,
    department: p.department || '',
    police_station: stationName,
    district: p.district || '',
    joining_date: p.joining_date || null,
    employment_status: p.employment_status || 'ACTIVE',
    mobile_number: p.mobile_number || '',
    email: p.email || '',
    residential_address: p.residential_address || '',
    emergency_contact: p.emergency_contact || '',
    reporting_officer_name: p.reporting_officer_name || '',
    reporting_officer_service_number: p.reporting_officer_service_number || '',
    supervisory_rank: p.supervisory_rank || '',
    assigned_police_station: p.assigned_police_station || stationName,
    login_user_id: p.login_user_id || p.service_number,
    account_status: p.account_status || 'ACTIVE',
    created_at: p.createdAt || null,
    last_login: p.last_login || null,
    total_duties: p.total_duties ?? 0,
    night_duties: p.night_duties ?? 0,
    service_register: p.service_register || {
      posting_history: [],
      promotions: [],
      transfers: [],
      training_records: [],
    },
  };
}

async function findPersonnelByParam(idParam) {
  const query = /^\d+$/.test(String(idParam))
    ? { personnel_id: Number(idParam) }
    : { _id: idParam };
  return Personnel.findOne(query)
    .populate('rank_id', 'rank_id rank_name abbreviation hierarchy_level')
    .populate('station_id', 'station_name station_code');
}

// 1. Get logged-in officer's own profile (matched by unique personnel_id)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const officer = await Personnel.findOne({ personnel_id: req.user.personnel_id })
      .populate('rank_id', 'rank_id rank_name abbreviation hierarchy_level')
      .populate('station_id', 'station_name station_code')
      .lean();

    if (!officer) {
      return res.status(404).json({ error: 'Personnel profile not found for this account.' });
    }

    const correctionRequests = await ProfileCorrectionRequest.find({
      personnel_id: officer.personnel_id,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({
      profile: formatProfile(officer),
      correction_requests: correctionRequests,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. List all profile correction requests (HRMS / CPI)
router.get(
  '/correction-requests/list',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const requests = await ProfileCorrectionRequest.find()
        .sort({ status: 1, createdAt: -1 })
        .limit(100)
        .lean();
      res.json({ requests });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 3. Submit a profile correction request (self-service for PC/WPC/HC/ASI/SI)
router.post('/correction-requests', authenticateToken, async (req, res) => {
  try {
    const { field_name, requested_value, reason } = req.body;
    if (!field_name || !requested_value || !reason) {
      return res.status(400).json({ error: 'Field name, requested value, and reason are required.' });
    }

    if (!ALLOWED_CORRECTION_FIELDS.has(field_name)) {
      return res.status(403).json({
        error: 'You cannot request self-service changes to service number, rank, or administrative permissions.',
      });
    }

    const officer = await Personnel.findOne({ personnel_id: req.user.personnel_id });
    if (!officer) {
      return res.status(404).json({ error: 'Personnel record not found.' });
    }

    const lastReq = await ProfileCorrectionRequest.findOne().sort({ request_id: -1 });
    const nextReqId = lastReq ? lastReq.request_id + 1 : 1;

    const currentVal = officer[field_name]
      ? field_name === 'date_of_birth'
        ? new Date(officer[field_name]).toISOString().slice(0, 10)
        : String(officer[field_name])
      : 'Information Not Provided';

    const created = await ProfileCorrectionRequest.create({
      request_id: nextReqId,
      personnel_id: officer.personnel_id,
      personnel_ref: officer._id,
      service_number: officer.service_number,
      officer_name: officer.name,
      field_name,
      current_value: currentVal,
      requested_value: String(requested_value).trim(),
      reason: String(reason).trim(),
      status: 'PENDING',
    });

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'PROFILE_CORRECTION_REQUESTED',
      target_collection: 'profile_correction_requests',
      target_id: String(created.request_id),
      reason: `Requested change to ${field_name} for ${officer.service_number}.`,
      changes: { field_name, current_value: currentVal, requested_value },
    });

    res.status(201).json({ request: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Review (Approve / Reject) a profile correction request
router.patch(
  '/correction-requests/:requestId',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const { status, review_remarks } = req.body;
      if (!['APPROVED', 'REJECTED'].includes(status)) {
        return res.status(400).json({ error: 'Status must be APPROVED or REJECTED.' });
      }

      const corrReq = await ProfileCorrectionRequest.findById(req.params.requestId);
      if (!corrReq) {
        return res.status(404).json({ error: 'Correction request not found.' });
      }

      corrReq.status = status;
      corrReq.reviewed_by = req.user.service_number;
      corrReq.reviewed_at = new Date();
      corrReq.review_remarks = review_remarks ? String(review_remarks).trim() : '';
      await corrReq.save();

      if (status === 'APPROVED' && ALLOWED_CORRECTION_FIELDS.has(corrReq.field_name)) {
        const officer = await Personnel.findOne({ personnel_id: corrReq.personnel_id });
        if (officer) {
          officer[corrReq.field_name] =
            corrReq.field_name === 'date_of_birth'
              ? new Date(corrReq.requested_value)
              : corrReq.requested_value;
          await officer.save();
        }
      }

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: `PROFILE_CORRECTION_${status}`,
        target_collection: 'profile_correction_requests',
        target_id: String(corrReq.request_id),
        reason: `${status} correction request for ${corrReq.service_number} (${corrReq.field_name}).`,
        changes: { status, field_name: corrReq.field_name, requested_value: corrReq.requested_value },
      });

      res.json({ request: corrReq });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 5. Get a specific personnel profile (role-based access control)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const officer = await findPersonnelByParam(req.params.id);
    if (!officer) {
      return res.status(404).json({ error: 'Personnel profile not found.' });
    }

    const role = req.user.role;
    const isOwn = officer.personnel_id === req.user.personnel_id;
    const isAdmin = ['HRMS', 'SP', 'CPI', 'CSI'].includes(role);
    const requesterLevel = RANK_HIERARCHY[role] ?? 99;
    const targetLevel = officer.rank_id?.hierarchy_level ?? 99;
    const isSupervisorViewingSubordinate =
      ['SI', 'ASI', 'HC'].includes(role) && targetLevel >= requesterLevel;

    if (!isOwn && !isAdmin && !isSupervisorViewingSubordinate) {
      return res.status(403).json({ error: 'Access denied. You are not authorized to view this profile.' });
    }

    res.json({ profile: formatProfile(officer) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Update personnel profile (HRMS / SP / CPI / CSI)
router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const officer = await findPersonnelByParam(req.params.id);
      if (!officer) {
        return res.status(404).json({ error: 'Personnel profile not found.' });
      }

      const isHrmsOrSp = ['HRMS', 'SP'].includes(req.user.role);
      const {
        name,
        profile_photo,
        date_of_birth,
        gender,
        rank,
        department,
        police_station,
        district,
        joining_date,
        employment_status,
        mobile_number,
        email,
        residential_address,
        emergency_contact,
        reporting_officer_name,
        reporting_officer_service_number,
        supervisory_rank,
        assigned_police_station,
        account_status,
      } = req.body;

      if (name !== undefined && String(name).trim()) officer.name = String(name).trim();
      if (profile_photo !== undefined) officer.profile_photo = String(profile_photo);
      if (date_of_birth !== undefined) {
        officer.date_of_birth = date_of_birth ? new Date(date_of_birth) : null;
      }
      if (gender !== undefined && ['Male', 'Female', 'Other'].includes(gender)) {
        officer.gender = gender;
      }
      if (department !== undefined) officer.department = String(department).trim();
      if (police_station !== undefined) officer.police_station_name = String(police_station).trim();
      if (district !== undefined) officer.district = String(district).trim();
      if (joining_date !== undefined && joining_date) {
        officer.joining_date = new Date(joining_date);
      }
      if (employment_status !== undefined) officer.employment_status = employment_status;

      if (mobile_number !== undefined) officer.mobile_number = String(mobile_number).trim();
      if (email !== undefined) officer.email = String(email).trim();
      if (residential_address !== undefined) officer.residential_address = String(residential_address).trim();
      if (emergency_contact !== undefined) officer.emergency_contact = String(emergency_contact).trim();

      if (reporting_officer_name !== undefined) {
        officer.reporting_officer_name = String(reporting_officer_name).trim();
      }
      if (reporting_officer_service_number !== undefined) {
        officer.reporting_officer_service_number = String(reporting_officer_service_number).trim().toUpperCase();
      }
      if (supervisory_rank !== undefined) officer.supervisory_rank = String(supervisory_rank).trim();
      if (assigned_police_station !== undefined) {
        officer.assigned_police_station = String(assigned_police_station).trim();
      }

      if (rank !== undefined && rank && isHrmsOrSp) {
        const rankDoc = await Rank.findOne({ abbreviation: rank });
        if (rankDoc) officer.rank_id = rankDoc._id;
      }

      if (account_status !== undefined && ['ACTIVE', 'INACTIVE'].includes(account_status) && isHrmsOrSp) {
        officer.account_status = account_status;
      }

      await officer.save();
      await recalculateStationStrengths(officer.station_id._id || officer.station_id, new Date());

      const refreshed = await findPersonnelByParam(officer._id);

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PROFILE_UPDATED',
        target_collection: 'personnel',
        target_id: String(officer.personnel_id),
        reason: `Updated personnel profile for ${officer.service_number} (${officer.name}).`,
        changes: {
          updated_by: req.user.service_number,
          employment_status: officer.employment_status,
          account_status: officer.account_status,
        },
      });

      res.json({ profile: formatProfile(refreshed) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 7. Activate / Deactivate account (HRMS / SP)
router.patch(
  '/:id/status',
  authenticateToken,
  authorizeRoles('HRMS', 'SP'),
  async (req, res) => {
    try {
      const { account_status } = req.body;
      if (!['ACTIVE', 'INACTIVE'].includes(account_status)) {
        return res.status(400).json({ error: 'account_status must be ACTIVE or INACTIVE.' });
      }

      const officer = await findPersonnelByParam(req.params.id);
      if (!officer) {
        return res.status(404).json({ error: 'Personnel profile not found.' });
      }

      officer.account_status = account_status;
      if (account_status === 'INACTIVE' && officer.employment_status === 'ACTIVE') {
        officer.employment_status = 'INACTIVE';
      } else if (account_status === 'ACTIVE' && officer.employment_status === 'INACTIVE') {
        officer.employment_status = 'ACTIVE';
      }
      await officer.save();
      await recalculateStationStrengths(officer.station_id._id || officer.station_id, new Date());

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'ACCOUNT_STATUS_CHANGED',
        target_collection: 'personnel',
        target_id: String(officer.personnel_id),
        reason: `Set account status of ${officer.service_number} to ${account_status}.`,
        changes: { account_status, employment_status: officer.employment_status },
      });

      res.json({ profile: formatProfile(officer) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
