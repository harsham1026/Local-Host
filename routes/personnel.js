const express = require('express');
const bcrypt = require('bcryptjs');
const {
  Personnel,
  Rank,
  PoliceStation,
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

    const [personnelList, activeUnavailabilities] = await Promise.all([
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
    ]);

    const statusByPersonnel = new Map();
    for (const av of activeUnavailabilities) {
      statusByPersonnel.set(av.personnel_id.toString(), av.availability_type);
    }

    const enriched = personnelList.map((p) => ({
      _id: p._id,
      personnel_id: p.personnel_id,
      service_number: p.service_number,
      name: p.name,
      rank: p.rank_id ? p.rank_id.abbreviation : '',
      rank_name: p.rank_id ? p.rank_id.rank_name : '',
      hierarchy_level: p.rank_id ? p.rank_id.hierarchy_level : 99,
      station_name: p.station_id ? p.station_id.station_name : 'Vinobhanagara Police Station',
      gender: p.gender,
      employment_status: p.employment_status,
      availability_status: statusByPersonnel.get(p._id.toString()) || 'AVAILABLE',
      total_duties: p.total_duties,
      night_duties: p.night_duties,
      joining_date: p.joining_date,
      service_register: p.service_register || {},
    }));

    res.json({ personnel: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/service-register', authenticateToken, async (req, res) => {
  try {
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
      const { service_number, name, rank, gender, employment_status, temporary_password, force_password_reset } = req.body;
      if (!service_number || !name || !rank) {
        return res.status(400).json({ error: 'Service number, numbered label, and rank are required.' });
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

      const created = await Personnel.create({
        personnel_id: nextId,
        service_number: normalizedServiceNo,
        name: name.trim(),
        rank_id: rankDoc._id,
        station_id: station._id,
        gender: gender || (rank === 'WPC' ? 'Female' : 'Male'),
        employment_status: employment_status || 'ACTIVE',
        total_duties: 0,
        night_duties: 0,
        password_hash: passwordHash,
        force_password_reset: force_password_reset !== undefined ? Boolean(force_password_reset) : true,
        role_access: [rank],
        joining_date: new Date(),
        service_register: {
          posting_history: [`Vinobhanagara Police Station (${new Date().toISOString().slice(0, 10)} - Present)`],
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
        reason: `Created personnel account ${created.service_number} (${created.name}) with rank ${rank}.`,
        changes: {
          service_number: created.service_number,
          rank,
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
  authorizeRoles('HRMS', 'CSI', 'CPI'),
  async (req, res) => {
    try {
      const { name, rank, gender, employment_status } = req.body;
      const officer = await Personnel.findById(req.params.id);
      if (!officer) {
        return res.status(404).json({ error: 'Personnel not found.' });
      }

      if (name) officer.name = name.trim();
      if (gender) officer.gender = gender;
      if (employment_status) officer.employment_status = employment_status;
      if (rank) {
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
        changes: { name, rank, gender, employment_status },
      });

      res.json(officer);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
