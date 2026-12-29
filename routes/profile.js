const express = require('express');
const bcrypt = require('bcryptjs');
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

const CORRECTABLE_OFFICIAL_FIELDS = new Map([
  ['police_station', { dbField: 'police_station_name', label: 'Police Station' }],
  ['department', { dbField: 'department', label: 'Department' }],
  ['district', { dbField: 'district', label: 'District' }],
  ['joining_date', { dbField: 'joining_date', label: 'Date of Joining' }],
  ['reporting_officer_name', { dbField: 'reporting_officer_name', label: 'Reporting Officer' }],
  ['reporting_officer_service_number', { dbField: 'reporting_officer_service_number', label: 'Reporting Officer Service Number' }],
  ['supervisory_rank', { dbField: 'supervisory_rank', label: 'Supervisory Rank' }],
  ['assigned_police_station', { dbField: 'assigned_police_station', label: 'Assigned Police Station' }],
  ['rank', { dbField: 'rank_id', label: 'Designation / Rank' }],
  ['employment_status', { dbField: 'employment_status', label: 'Employment Status' }],
  ['service_number', { dbField: 'service_number', label: 'Service Number' }],
]);

function calcYears(dateVal) {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return null;
  const diffMs = Date.now() - d.getTime();
  return Math.max(0, Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000)));
}

function formatProfile(p) {
  const stationName = p.police_station_name || p.station_id?.station_name || '';
  return {
    _id: p._id,
    personnel_id: p.personnel_id,
    service_number: p.service_number,
    name: p.name,
    profile_photo: p.profile_photo || '',
    date_of_birth: p.date_of_birth || null,
    age: calcYears(p.date_of_birth),
    gender: p.gender || '',
    rank: p.rank_id?.abbreviation || '',
    rank_name: p.rank_id?.rank_name || '',
    hierarchy_level: p.rank_id?.hierarchy_level ?? 99,
    department: p.department || '',
    police_station: stationName,
    district: p.district || '',
    joining_date: p.joining_date || null,
    years_of_service: calcYears(p.joining_date),
    employment_status: p.employment_status || 'ACTIVE',
    mobile_number: p.mobile_number || '',
    email: p.email || '',
    residential_address: p.residential_address || '',
    emergency_contact: p.emergency_contact || '',
    emergency_contact_name: p.emergency_contact_name || '',
    emergency_contact_number: p.emergency_contact_number || '',
    reporting_officer_name: p.reporting_officer_name || '',
    reporting_officer_service_number: p.reporting_officer_service_number || '',
    supervisory_rank: p.supervisory_rank || '',
    assigned_police_station: p.assigned_police_station || stationName,
    education: p.education || {
      highest_qualification: '',
      institution: '',
      certifications: [],
      professional_training: [],
    },
    interests: p.interests || {
      hobbies: [],
      favourite_sports: [],
      areas_of_interest: [],
      languages_known: [],
      special_skills: [],
      community_activities: [],
    },
    achievements: p.achievements || {
      awards: [],
      professional_achievements: [],
      training_achievements: [],
      commendations: [],
    },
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

// 1b. Self-service update of Personal & Contact Information (all authenticated roles, own profile only)
router.put('/me', authenticateToken, async (req, res) => {
  try {
    const officer = await Personnel.findOne({ personnel_id: req.user.personnel_id })
      .populate('rank_id', 'rank_id rank_name abbreviation hierarchy_level')
      .populate('station_id', 'station_name station_code');

    if (!officer) {
      return res.status(404).json({ error: 'Personnel profile not found for this account.' });
    }

    const {
      name,
      date_of_birth,
      gender,
      profile_photo,
      mobile_number,
      email,
      residential_address,
      emergency_contact,
      emergency_contact_name,
      emergency_contact_number,
      education,
      interests,
    } = req.body;

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ error: 'Full Name cannot be empty.' });
      }
      officer.name = trimmedName;
    }

    if (date_of_birth !== undefined) {
      if (date_of_birth) {
        const dob = new Date(date_of_birth);
        if (Number.isNaN(dob.getTime())) {
          return res.status(400).json({ error: 'Invalid Date of Birth.' });
        }
        officer.date_of_birth = dob;
      } else {
        officer.date_of_birth = null;
      }
    }

    if (gender !== undefined) {
      if (!['Male', 'Female', 'Other'].includes(gender)) {
        return res.status(400).json({ error: 'Gender must be Male, Female, or Other.' });
      }
      officer.gender = gender;
    }

    if (mobile_number !== undefined) {
      const mob = String(mobile_number).trim();
      if (mob && !/^[+\d\s()-]{7,20}$/.test(mob)) {
        return res.status(400).json({ error: 'Please enter a valid mobile number.' });
      }
      officer.mobile_number = mob;
    }

    if (email !== undefined) {
      const em = String(email).trim();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
      officer.email = em;
    }

    if (residential_address !== undefined) {
      officer.residential_address = String(residential_address).trim();
    }

    if (emergency_contact !== undefined) {
      officer.emergency_contact = String(emergency_contact).trim();
    }
    if (emergency_contact_name !== undefined) {
      officer.emergency_contact_name = String(emergency_contact_name).trim();
    }
    if (emergency_contact_number !== undefined) {
      officer.emergency_contact_number = String(emergency_contact_number).trim();
    }
    if (education && typeof education === 'object') {
      officer.education = {
        highest_qualification: String(education.highest_qualification || officer.education?.highest_qualification || '').trim(),
        institution: String(education.institution || officer.education?.institution || '').trim(),
        certifications: Array.isArray(education.certifications)
          ? education.certifications.map((s) => String(s).trim()).filter(Boolean)
          : officer.education?.certifications || [],
        professional_training: Array.isArray(education.professional_training)
          ? education.professional_training.map((s) => String(s).trim()).filter(Boolean)
          : officer.education?.professional_training || [],
      };
    }
    if (interests && typeof interests === 'object') {
      const cleanArr = (arr, fallback) =>
        Array.isArray(arr) ? arr.map((s) => String(s).trim()).filter(Boolean) : fallback || [];
      officer.interests = {
        hobbies: cleanArr(interests.hobbies, officer.interests?.hobbies),
        favourite_sports: cleanArr(interests.favourite_sports, officer.interests?.favourite_sports),
        areas_of_interest: cleanArr(interests.areas_of_interest, officer.interests?.areas_of_interest),
        languages_known: cleanArr(interests.languages_known, officer.interests?.languages_known),
        special_skills: cleanArr(interests.special_skills, officer.interests?.special_skills),
        community_activities: cleanArr(interests.community_activities, officer.interests?.community_activities),
      };
    }

    if (profile_photo !== undefined) {
      const photoStr = String(profile_photo);
      if (photoStr) {
        if (!/^data:image\/(jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(photoStr)) {
          return res.status(400).json({ error: 'Profile photograph must be a valid JPG, JPEG, or PNG image.' });
        }
        if (photoStr.length > 2.5 * 1024 * 1024) {
          return res.status(400).json({ error: 'Profile photograph is too large (max 2 MB).' });
        }
      }
      officer.profile_photo = photoStr;
    }

    await officer.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'PROFILE_SELF_UPDATED',
      target_collection: 'personnel',
      target_id: String(officer.personnel_id),
      reason: `${officer.service_number} (${officer.name}) updated their personal/contact profile.`,
      changes: {
        updated_fields: Object.keys(req.body).filter((k) =>
          ['name', 'date_of_birth', 'gender', 'mobile_number', 'email', 'residential_address', 'emergency_contact', 'profile_photo'].includes(k)
        ),
        updated_at: new Date().toISOString(),
      },
    });

    res.json({ profile: formatProfile(officer) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 1c. Self-service Change Password (all authenticated roles, own account only)
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { current_password, new_password, confirm_password } = req.body;
    if (!current_password || !new_password || !confirm_password) {
      return res.status(400).json({ error: 'Current password, new password, and confirmation are required.' });
    }
    if (new_password !== confirm_password) {
      return res.status(400).json({ error: 'New password and confirm password do not match.' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }
    if (current_password === new_password) {
      return res.status(400).json({ error: 'New password must not be identical to the current password.' });
    }

    const officer = await Personnel.findOne({ personnel_id: req.user.personnel_id });
    if (!officer) {
      return res.status(404).json({ error: 'Personnel account not found.' });
    }

    const isCurrentValid = await bcrypt.compare(current_password, officer.password_hash);
    if (!isCurrentValid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const isSameAsHash = await bcrypt.compare(new_password, officer.password_hash);
    if (isSameAsHash) {
      return res.status(400).json({ error: 'New password must not be identical to the current password.' });
    }

    officer.password_hash = await bcrypt.hash(new_password, 10);
    officer.force_password_reset = false;
    officer.token_version = (officer.token_version || 0) + 1;
    await officer.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'PASSWORD_CHANGED',
      target_collection: 'personnel',
      target_id: String(officer.personnel_id),
      reason: `${officer.service_number} changed their account password.`,
      changes: { changed_at: new Date().toISOString() },
    });

    res.json({
      message: 'Password updated successfully. Please log in again with your new password.',
      requireRelogin: true,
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

// 3. Submit a profile correction request for official service / reporting fields
router.post('/correction-requests', authenticateToken, async (req, res) => {
  try {
    const { field_name, requested_value, reason } = req.body;
    if (!field_name || !requested_value || !reason) {
      return res.status(400).json({ error: 'Field name, requested value, and reason are required.' });
    }

    const fieldMeta = CORRECTABLE_OFFICIAL_FIELDS.get(field_name);
    if (!fieldMeta) {
      return res.status(400).json({
        error: 'Invalid or unsupported correction field selected.',
      });
    }

    const officer = await Personnel.findOne({ personnel_id: req.user.personnel_id })
      .populate('rank_id', 'abbreviation')
      .populate('station_id', 'station_name');
    if (!officer) {
      return res.status(404).json({ error: 'Personnel record not found.' });
    }

    const lastReq = await ProfileCorrectionRequest.findOne().sort({ request_id: -1 });
    const nextReqId = lastReq ? lastReq.request_id + 1 : 1;

    let currentVal = 'Information Not Provided';
    if (field_name === 'police_station') {
      currentVal = officer.police_station_name || officer.station_id?.station_name || 'Information Not Provided';
    } else if (field_name === 'rank') {
      currentVal = officer.rank_id?.abbreviation || 'Information Not Provided';
    } else if (field_name === 'joining_date') {
      currentVal = officer.joining_date ? new Date(officer.joining_date).toISOString().slice(0, 10) : 'Information Not Provided';
    } else if (officer[fieldMeta.dbField]) {
      currentVal = String(officer[fieldMeta.dbField]);
    }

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

      if (status === 'APPROVED') {
        const fieldMeta = CORRECTABLE_OFFICIAL_FIELDS.get(corrReq.field_name);
        const officer = await Personnel.findOne({ personnel_id: corrReq.personnel_id });
        if (officer && fieldMeta) {
          if (corrReq.field_name === 'rank') {
            const rankDoc = await Rank.findOne({ abbreviation: corrReq.requested_value.toUpperCase() });
            if (!rankDoc) {
              return res.status(400).json({ error: `Invalid rank: ${corrReq.requested_value}` });
            }
            officer.rank_id = rankDoc._id;
          } else if (corrReq.field_name === 'service_number') {
            const nextSvc = corrReq.requested_value.toUpperCase();
            const dup = await Personnel.findOne({ service_number: nextSvc, _id: { $ne: officer._id } });
            if (dup) {
              return res.status(409).json({ error: `Service number ${nextSvc} already exists.` });
            }
            officer.service_number = nextSvc;
            officer.login_user_id = nextSvc;
          } else if (corrReq.field_name === 'joining_date') {
            const d = new Date(corrReq.requested_value);
            if (Number.isNaN(d.getTime())) {
              return res.status(400).json({ error: 'Requested joining date is invalid.' });
            }
            officer.joining_date = d;
          } else if (corrReq.field_name === 'police_station') {
            officer.police_station_name = corrReq.requested_value;
            officer.assigned_police_station = corrReq.requested_value;
          } else {
            officer[fieldMeta.dbField] = corrReq.requested_value;
          }
          await officer.save();
          await recalculateStationStrengths(officer.station_id, new Date());
        }
      }

      corrReq.status = status;
      corrReq.reviewed_by = req.user.service_number;
      corrReq.reviewed_at = new Date();
      corrReq.review_remarks = review_remarks ? String(review_remarks).trim() : '';
      await corrReq.save();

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

// 1c. Self-service Change Password (all authenticated roles, own account only)
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { current_password, new_password, confirm_password } = req.body;
    if (!current_password || !new_password || !confirm_password) {
      return res.status(400).json({ error: 'Current password, new password, and confirmation are required.' });
    }
    if (new_password !== confirm_password) {
      return res.status(400).json({ error: 'New password and confirm password do not match.' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }
    if (current_password === new_password) {
      return res.status(400).json({ error: 'New password must not be identical to the current password.' });
    }

    const officer = await Personnel.findOne({ personnel_id: req.user.personnel_id });
    if (!officer) {
      return res.status(404).json({ error: 'Personnel account not found.' });
    }

    const isCurrentValid = await bcrypt.compare(current_password, officer.password_hash);
    if (!isCurrentValid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const isSameAsHash = await bcrypt.compare(new_password, officer.password_hash);
    if (isSameAsHash) {
      return res.status(400).json({ error: 'New password must not be identical to the current password.' });
    }

    officer.password_hash = await bcrypt.hash(new_password, 10);
    officer.force_password_reset = false;
    officer.token_version = (officer.token_version || 0) + 1;
    await officer.save();

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'PASSWORD_CHANGED',
      target_collection: 'personnel',
      target_id: String(officer.personnel_id),
      reason: `${officer.service_number} changed their account password.`,
      changes: { changed_at: new Date().toISOString() },
    });

    res.json({
      message: 'Password updated successfully. Please log in again with your new password.',
      requireRelogin: true,
    });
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
