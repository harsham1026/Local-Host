const express = require('express');
const bcrypt = require('bcryptjs');
const {
  Personnel,
  Rank,
  PoliceStation,
  Attendance,
  Availability,
  DutyAssignment,
  Document,
  AuditLog,
} = require('../models');
const { UNAVAILABLE_TYPES, recalculateStationStrengths } = require('../services/strengthService');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todayKey = new Date().toISOString().slice(0, 10);
    const [personnelList, activeUnavailabilities, todayAttendances] = await Promise.all([
      Personnel.find()
        .populate('rank_id', 'rank_id rank_name abbreviation hierarchy_level')
        .populate('station_id', 'station_name station_code')
        .sort({ personnel_id: 1 })
        .lean(),
      Availability.find({
        availability_type: { $in: UNAVAILABLE_TYPES },
        start_date: { $lte: todayEnd },
        end_date: { $gte: todayStart },
      }).lean(),
      Attendance.find({
        $or: [{ date_key: todayKey }, { duty_date: { $gte: todayStart, $lte: todayEnd } }],
        status: { $in: ['ABSENT', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING'] },
      }).lean(),
    ]);

    const statusByPersonnel = new Map();
    for (const av of activeUnavailabilities) {
      statusByPersonnel.set(av.personnel_id.toString(), av.availability_type);
    }
    const attMapToAvail = { ABSENT: 'ABSENT', ON_LEAVE: 'LEAVE', WEEKLY_OFF: 'W_OFF', TRAINING: 'TRAINING' };
    for (const att of todayAttendances) {
      statusByPersonnel.set(att.personnel_id.toString(), attMapToAvail[att.status] || att.status);
    }

    const enriched = personnelList.map((p) => {
      const stationName = p.police_station_name || (p.station_id ? p.station_id.station_name : 'Vinobhanagara Police Station');
      return {
        _id: p._id,
        personnel_id: p.personnel_id,
        service_number: p.service_number,
        name: p.name,
        profile_photo: p.profile_photo || '',
        date_of_birth: p.date_of_birth || null,
        rank: p.rank_id ? p.rank_id.abbreviation : '',
        rank_name: p.rank_id ? p.rank_id.rank_name : '',
        hierarchy_level: p.rank_id ? p.rank_id.hierarchy_level : 99,
        department: p.department || 'Law & Order',
        station_name: stationName,
        police_station: stationName,
        district: p.district || 'Shivamogga',
        gender: p.gender,
        employment_status: p.employment_status,
        account_status: p.account_status || 'ACTIVE',
        login_user_id: p.login_user_id || p.service_number,
        last_login: p.last_login || null,
        created_at: p.createdAt || null,
        mobile_number: p.mobile_number || '',
        email: p.email || '',
        residential_address: p.residential_address || '',
        emergency_contact: p.emergency_contact || '',
        reporting_officer_name: p.reporting_officer_name || '',
        reporting_officer_service_number: p.reporting_officer_service_number || '',
        supervisory_rank: p.supervisory_rank || '',
        assigned_police_station: p.assigned_police_station || stationName,
        availability_status: statusByPersonnel.get(p._id.toString()) || 'AVAILABLE',
        total_duties: p.total_duties,
        night_duties: p.night_duties,
        joining_date: p.joining_date,
        service_register: p.service_register || {},
      };
    });

    res.json({ personnel: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/service-register', authenticateToken, async (req, res) => {
  try {
    if (!require('mongoose').Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid personnel ID.' });
    }
    const officer = await Personnel.findById(req.params.id)
      .populate('rank_id', 'rank_name abbreviation hierarchy_level')
      .populate('station_id', 'station_name station_code')
      .lean();
    if (!officer) {
      return res.status(404).json({ error: 'Personnel record not found.' });
    }

    const [docs, availabilities, assignments] = await Promise.all([
      Document.find({
        $or: [
          { uploaded_by: officer.service_number },
          { title: { $regex: officer.service_number, $options: 'i' } },
        ],
      })
        .sort({ doc_id: -1 })
        .lean(),
      Availability.find({ personnel_id: officer._id })
        .sort({ start_date: -1 })
        .limit(10)
        .lean(),
      DutyAssignment.find({ personnel_id: officer._id })
        .populate('duty_role_id', 'duty_name default_shift')
        .sort({ duty_date: -1 })
        .limit(10)
        .lean(),
    ]);

    res.json({
      officer: {
        _id: officer._id,
        service_number: officer.service_number,
        name: officer.name,
        rank: officer.rank_id?.abbreviation,
        rank_name: officer.rank_id?.rank_name,
        station_name: officer.station_id?.station_name,
        gender: officer.gender,
        employment_status: officer.employment_status,
        joining_date: officer.joining_date,
        total_duties: officer.total_duties,
        night_duties: officer.night_duties,
        service_register: officer.service_register || {
          posting_history: [],
          promotions: [],
          transfers: [],
          training_records: [],
        },
      },
      documents: docs,
      availabilities,
      assignments,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const {
        service_number,
        name,
        rank,
        gender,
        date_of_birth,
        profile_photo,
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
        temporary_password,
        force_password_reset,
      } = req.body;
      if (!service_number || !name || !rank) {
        return res.status(400).json({ error: 'Service number, full name, and rank are required.' });
      }

      const normalizedServiceNo = service_number.trim().toUpperCase();
      if (!/^(CPI|SI|ASI|HC|PC|WPC)-\d+$/.test(normalizedServiceNo)) {
        return res.status(400).json({
          error: 'Service Number must use a valid rank prefix and number (e.g., PC-21, WPC-5, HC-9).',
        });
      }

      const existing = await Personnel.findOne({ service_number: normalizedServiceNo });
      if (existing) {
        return res.status(409).json({ error: `Service Number "${normalizedServiceNo}" already exists.` });
      }

      const [rankDoc, station, lastPerson] = await Promise.all([
        Rank.findOne({ abbreviation: rank }),
        PoliceStation.findOne({ station_id: 1 }),
        Personnel.findOne().sort({ personnel_id: -1 }),
      ]);

      if (!rankDoc) return res.status(400).json({ error: `Invalid rank: ${rank}` });

      const rawPassword = (temporary_password && temporary_password.trim()) || 'police360';
      if (rawPassword.length < 6) {
        return res.status(400).json({ error: 'Temporary password must be at least 6 characters.' });
      }

      const nextId = lastPerson ? lastPerson.personnel_id + 1 : 1;
      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const stationName = (police_station && police_station.trim()) || station.station_name;
      const joinDateObj = joining_date ? new Date(joining_date) : new Date();

      const created = await Personnel.create({
        personnel_id: nextId,
        service_number: normalizedServiceNo,
        name: name.trim(),
        rank_id: rankDoc._id,
        station_id: station._id,
        gender: gender || (rank === 'WPC' ? 'Female' : 'Male'),
        date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
        profile_photo: profile_photo || '',
        department: (department && department.trim()) || 'Law & Order',
        police_station_name: stationName,
        district: (district && district.trim()) || 'Shivamogga',
        employment_status: employment_status || 'ACTIVE',
        mobile_number: (mobile_number && mobile_number.trim()) || '',
        email: (email && email.trim()) || '',
        residential_address: (residential_address && residential_address.trim()) || '',
        emergency_contact: (emergency_contact && emergency_contact.trim()) || '',
        reporting_officer_name: (reporting_officer_name && reporting_officer_name.trim()) || '',
        reporting_officer_service_number: (reporting_officer_service_number && reporting_officer_service_number.trim().toUpperCase()) || '',
        supervisory_rank: (supervisory_rank && supervisory_rank.trim()) || '',
        assigned_police_station: (assigned_police_station && assigned_police_station.trim()) || stationName,
        login_user_id: normalizedServiceNo,
        account_status: account_status || 'ACTIVE',
        last_login: null,
        total_duties: 0,
        night_duties: 0,
        password_hash: passwordHash,
        force_password_reset: force_password_reset !== undefined ? Boolean(force_password_reset) : true,
        role_access: [rank],
        joining_date: joinDateObj,
        service_register: {
          posting_history: [`${stationName} (${joinDateObj.toISOString().slice(0, 10)} - Present)`],
          promotions: [],
          transfers: [],
          training_records: ['Induction & Station Duty Orientation'],
        },
      });

      await recalculateStationStrengths(station._id, new Date());

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'ACCOUNT_CREATED',
        target_collection: 'personnel',
        target_id: String(created.personnel_id),
        reason: `Created personnel account & profile ${created.service_number} (${created.name}) with rank ${rank}.`,
        changes: {
          service_number: created.service_number,
          rank,
          police_station: stationName,
          force_password_reset: created.force_password_reset,
        },
      });

      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI'),
  async (req, res) => {
    try {
      const {
        name,
        rank,
        gender,
        date_of_birth,
        profile_photo,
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
      const officer = await Personnel.findById(req.params.id);
      if (!officer) {
        return res.status(404).json({ error: 'Personnel not found.' });
      }

      if (name !== undefined && String(name).trim()) officer.name = String(name).trim();
      if (gender !== undefined) officer.gender = gender;
      if (date_of_birth !== undefined) officer.date_of_birth = date_of_birth ? new Date(date_of_birth) : null;
      if (profile_photo !== undefined) officer.profile_photo = profile_photo;
      if (department !== undefined) officer.department = String(department).trim();
      if (police_station !== undefined) officer.police_station_name = String(police_station).trim();
      if (district !== undefined) officer.district = String(district).trim();
      if (joining_date !== undefined && joining_date) officer.joining_date = new Date(joining_date);
      if (employment_status !== undefined) officer.employment_status = employment_status;
      if (mobile_number !== undefined) officer.mobile_number = String(mobile_number).trim();
      if (email !== undefined) officer.email = String(email).trim();
      if (residential_address !== undefined) officer.residential_address = String(residential_address).trim();
      if (emergency_contact !== undefined) officer.emergency_contact = String(emergency_contact).trim();
      if (reporting_officer_name !== undefined) officer.reporting_officer_name = String(reporting_officer_name).trim();
      if (reporting_officer_service_number !== undefined) {
        officer.reporting_officer_service_number = String(reporting_officer_service_number).trim().toUpperCase();
      }
      if (supervisory_rank !== undefined) officer.supervisory_rank = String(supervisory_rank).trim();
      if (assigned_police_station !== undefined) officer.assigned_police_station = String(assigned_police_station).trim();
      if (account_status !== undefined && ['ACTIVE', 'INACTIVE'].includes(account_status) && ['HRMS', 'SP'].includes(req.user.role)) {
        officer.account_status = account_status;
      }
      if (rank && ['HRMS', 'SP', 'CPI', 'CSI'].includes(req.user.role)) {
        const rankDoc = await Rank.findOne({ abbreviation: rank });
        if (rankDoc) officer.rank_id = rankDoc._id;
      }
      await officer.save();

      await recalculateStationStrengths(officer.station_id, new Date());

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PERSONNEL_UPDATED',
        target_collection: 'personnel',
        target_id: String(officer.personnel_id),
        reason: `Updated ${officer.service_number} (${officer.name}) — Status: ${officer.employment_status}.`,
        changes: { name, rank, gender, employment_status, account_status },
      });

      res.json(officer);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
