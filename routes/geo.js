const express = require('express');
const {
  GeoBeat,
  GeoAssignment,
  Personnel,
  PoliceStation,
  Availability,
  AuditLog,
} = require('../models');
const { UNAVAILABLE_TYPES } = require('../services/strengthService');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const targetDate = req.query.date ? new Date(req.query.date) : new Date();
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(23, 59, 59, 999);

    const [station, beats, allAssignments, allPcWpc, unavailable] = await Promise.all([
      PoliceStation.findOne({ station_id: 1 }).lean(),
      GeoBeat.find().populate('station_id', 'station_name station_code').sort({ beat_id: 1 }).lean(),
      GeoAssignment.find({ status: 'ACTIVE' })
        .populate('beat_id', 'beat_id beat_code beat_name duty_category latitude longitude')
        .populate('personnel_id', 'service_number name gender employment_status')
        .sort({ geo_assignment_id: -1 })
        .lean(),
      Personnel.find({ employment_status: 'ACTIVE' })
        .populate('rank_id', 'abbreviation')
        .sort({ personnel_id: 1 })
        .lean(),
      Availability.find({
        availability_type: { $in: UNAVAILABLE_TYPES },
        start_date: { $lte: dayEnd },
        end_date: { $gte: dayStart },
      }).lean(),
    ]);

    const unavailableSet = new Set(unavailable.map((u) => u.personnel_id.toString()));

    const eligiblePersonnel = allPcWpc
      .filter((p) => ['PC', 'WPC'].includes(p.rank_id?.abbreviation) && !unavailableSet.has(p._id.toString()))
      .map((p) => ({
        _id: p._id,
        service_number: p.service_number,
        name: p.name,
        designation: p.rank_id.abbreviation,
        gender: p.gender,
      }));

    const isConstable = ['PC', 'WPC'].includes(req.user.role);
    const visibleAssignments = isConstable
      ? allAssignments.filter((a) => a.personnel_id && a.personnel_id._id.toString() === req.user.id)
      : allAssignments;

    const activeBeats = beats.filter((b) => b.status === 'ACTIVE');
    const assignedBeatIds = new Set(allAssignments.map((a) => a.beat_id?._id?.toString()).filter(Boolean));
    const dayCount = allAssignments.filter((a) => a.shift === 'DAY').length;
    const nightCount = allAssignments.filter((a) => a.shift === 'NIGHT').length;

    const coverage = {
      total_beats: activeBeats.length,
      assigned_beats: activeBeats.filter((b) => assignedBeatIds.has(b._id.toString())).length,
      unassigned_beats: activeBeats.filter((b) => !assignedBeatIds.has(b._id.toString())).length,
      personnel_assigned: new Set(allAssignments.map((a) => a.personnel_id?._id?.toString()).filter(Boolean)).size,
      day_coverage: dayCount,
      night_coverage: nightCount,
    };

    res.json({
      station: {
        station_name: station?.station_name || 'Vinobhanagara Police Station',
        station_code: station?.station_code || 'SMG-VBN-PS',
        latitude: 13.9299,
        longitude: 75.5681,
      },
      beats,
      assignments: visibleAssignments,
      eligiblePersonnel: ['HRMS', 'SP', 'CPI', 'CSI'].includes(req.user.role) ? eligiblePersonnel : [],
      coverage,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/beats',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const { beat_code, beat_name, area_description, latitude, longitude, boundary_coords, duty_category, is_public_location, status } = req.body;
      if (!beat_code || !beat_name || latitude === undefined || longitude === undefined) {
        return res.status(400).json({ error: 'Beat ID/code, Beat Name, Latitude, and Longitude are required.' });
      }

      const code = beat_code.trim().toUpperCase();
      const dup = await GeoBeat.findOne({ beat_code: code });
      if (dup) {
        return res.status(409).json({ error: `Beat code "${code}" already exists.` });
      }

      const [station, lastBeat] = await Promise.all([
        PoliceStation.findOne({ station_id: 1 }),
        GeoBeat.findOne().sort({ beat_id: -1 }),
      ]);

      const nextId = lastBeat ? lastBeat.beat_id + 1 : 1;
      const lat = Number(latitude);
      const lng = Number(longitude);
      const coords =
        Array.isArray(boundary_coords) && boundary_coords.length >= 3
          ? boundary_coords
          : [
              [lat + 0.0025, lng - 0.003],
              [lat + 0.0025, lng + 0.003],
              [lat - 0.0025, lng + 0.003],
              [lat - 0.0025, lng - 0.003],
            ];

      const beat = await GeoBeat.create({
        beat_id: nextId,
        beat_code: code,
        beat_name: beat_name.trim(),
        area_description: area_description || '',
        latitude: lat,
        longitude: lng,
        boundary_coords: coords,
        station_id: station._id,
        duty_category: duty_category || 'BEAT_PATROL',
        is_public_location: Boolean(is_public_location),
        status: status || 'ACTIVE',
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_BEAT_CREATED',
        target_collection: 'geo_beats',
        target_id: String(beat.beat_id),
        reason: `Created geographical beat ${beat.beat_code} (${beat.beat_name}) at [${lat}, ${lng}].`,
        changes: { beat_code: beat.beat_code, duty_category: beat.duty_category },
      });

      res.status(201).json(beat);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.put(
  '/beats/:id',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const beat = await GeoBeat.findById(req.params.id);
      if (!beat) return res.status(404).json({ error: 'Beat not found.' });

      const { beat_name, area_description, latitude, longitude, boundary_coords, duty_category, status } = req.body;
      if (beat_name) beat.beat_name = beat_name.trim();
      if (area_description !== undefined) beat.area_description = area_description;
      if (latitude !== undefined) beat.latitude = Number(latitude);
      if (longitude !== undefined) beat.longitude = Number(longitude);
      if (Array.isArray(boundary_coords) && boundary_coords.length >= 3) beat.boundary_coords = boundary_coords;
      if (duty_category) beat.duty_category = duty_category;
      if (status) beat.status = status;
      await beat.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_BEAT_UPDATED',
        target_collection: 'geo_beats',
        target_id: String(beat.beat_id),
        reason: `Updated beat ${beat.beat_code} (${beat.beat_name}) — Status: ${beat.status}.`,
        changes: { status: beat.status, duty_category: beat.duty_category },
      });

      res.json(beat);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/assignments',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const { beatId, personnelId, specific_location, shift, start_date, end_date, duty_type } = req.body;
      if (!beatId || !personnelId || !specific_location || !shift || !start_date || !end_date || !duty_type) {
        return res.status(400).json({ error: 'All geographical assignment fields are required.' });
      }

      const [beat, officer] = await Promise.all([
        GeoBeat.findById(beatId),
        Personnel.findById(personnelId).populate('rank_id'),
      ]);
      if (!beat || beat.status !== 'ACTIVE') {
        return res.status(400).json({ error: 'Selected beat must exist and be ACTIVE.' });
      }
      if (!officer || officer.employment_status !== 'ACTIVE') {
        return res.status(400).json({ error: 'Selected officer must be ACTIVE.' });
      }

      const rankAbbr = officer.rank_id?.abbreviation;
      if (!['PC', 'WPC'].includes(rankAbbr)) {
        return res.status(400).json({ error: 'Only PC and WPC personnel can be assigned to beat locations.' });
      }

      const start = new Date(start_date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(end_date);
      end.setHours(23, 59, 59, 999);

      const overlappingLeave = await Availability.findOne({
        personnel_id: officer._id,
        availability_type: { $in: UNAVAILABLE_TYPES },
        start_date: { $lte: end },
        end_date: { $gte: start },
      });
      if (overlappingLeave) {
        return res.status(409).json({
          error: `${officer.service_number} is unavailable (${overlappingLeave.availability_type}) during the selected dates.`,
        });
      }

      const conflict = await GeoAssignment.findOne({
        personnel_id: officer._id,
        status: 'ACTIVE',
        shift,
        start_date: { $lte: end },
        end_date: { $gte: start },
      }).populate('beat_id', 'beat_name');

      if (conflict) {
        return res.status(409).json({
          error: `Conflicting assignment: ${officer.service_number} is already assigned to ${conflict.beat_id?.beat_name || 'another beat'} on ${shift} shift.`,
        });
      }

      const lastGeo = await GeoAssignment.findOne().sort({ geo_assignment_id: -1 });
      const nextId = lastGeo ? lastGeo.geo_assignment_id + 1 : 1;

      const assignment = await GeoAssignment.create({
        geo_assignment_id: nextId,
        beat_id: beat._id,
        personnel_id: officer._id,
        service_number: officer.service_number,
        officer_label: officer.name,
        designation: rankAbbr,
        specific_location: specific_location.trim(),
        shift,
        start_date: start,
        end_date: end,
        duty_type: duty_type.trim(),
        status: 'ACTIVE',
        assigned_by: req.user.service_number,
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_PERSONNEL_ASSIGNED',
        target_collection: 'geo_assignments',
        target_id: String(assignment.geo_assignment_id),
        reason: `Assigned ${officer.service_number} (${rankAbbr}) to ${beat.beat_name} (${specific_location}) on ${shift} shift.`,
        changes: { beat_code: beat.beat_code, service_number: officer.service_number, shift },
      });

      res.status(201).json(assignment);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.delete(
  '/assignments/:id',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const assignment = await GeoAssignment.findById(req.params.id);
      if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
      assignment.status = 'CANCELLED';
      await assignment.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_ASSIGNMENT_CANCELLED',
        target_collection: 'geo_assignments',
        target_id: String(assignment.geo_assignment_id),
        reason: `Cancelled geographical assignment for ${assignment.service_number}.`,
        changes: { status: 'CANCELLED' },
      });

      res.json({ message: 'Geographical assignment cancelled.' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
