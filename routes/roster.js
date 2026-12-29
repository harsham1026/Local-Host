const express = require('express');
const {
  Roster,
  DutyAssignment,
  DutyRole,
  PoliceStation,
  Personnel,
  Document,
  AuditLog,
} = require('../models');
const { generateSmartRoster } = require('../services/rosterEngine');
const { getMinimumThresholdCheck } = require('../services/strengthService');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { getStationGeo, checkWithinStationLimit } = require('../data/stations');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const roster = await Roster.findOne()
      .sort({ roster_id: -1 })
      .populate('approved_by', 'service_number name')
      .lean();

    if (!roster) {
      return res.json({ roster: null, assignments: [] });
    }

    const assignments = await DutyAssignment.find({ roster_id: roster._id })
      .populate('duty_role_id')
      .populate({
        path: 'personnel_id',
        select: 'personnel_id service_number name gender total_duties night_duties rank_id',
        populate: { path: 'rank_id', select: 'abbreviation rank_name' },
      })
      .sort({ assignment_id: 1 })
      .lean();

    const station = await PoliceStation.findOne({ station_id: 1 }).lean();
    const minimumThresholdCheck = station ? await getMinimumThresholdCheck(station._id, new Date()) : null;

    res.json({ roster, assignments, minimumThresholdCheck });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/generate',
  authenticateToken,
  authorizeRoles('HRMS', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const dutyDate = req.body.dutyDate ? new Date(req.body.dutyDate) : new Date();
      const roster = await generateSmartRoster({
        dutyDate,
        actorId: req.user.service_number,
        actorRole: req.user.role,
      });

      const assignments = await DutyAssignment.find({ roster_id: roster._id })
        .populate('duty_role_id')
        .populate({
          path: 'personnel_id',
          select: 'personnel_id service_number name gender total_duties night_duties rank_id',
          populate: { path: 'rank_id', select: 'abbreviation rank_name' },
        })
        .sort({ assignment_id: 1 })
        .lean();

      const minimumThresholdCheck = await getMinimumThresholdCheck(roster.station_id, dutyDate || new Date());
      res.status(201).json({ roster, assignments, minimumThresholdCheck });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/:id/approve',
  authenticateToken,
  authorizeRoles('HRMS', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) {
        return res.status(404).json({ error: 'Roster not found.' });
      }
      if (roster.roster_status === 'APPROVED') {
        return res.status(400).json({ error: 'Roster is already approved.' });
      }

      roster.roster_status = 'APPROVED';
      roster.approved_by = req.user.id;
      roster.approved_at = new Date();
      await roster.save();

      const assignments = await DutyAssignment.find({ roster_id: roster._id });
      for (const a of assignments) {
        if (a.assignment_status === 'PROPOSED') {
          a.assignment_status = 'ASSIGNED';
          await a.save();
        }
        if (a.personnel_id) {
          const inc = a.shift === 'NIGHT' ? { total_duties: 1, night_duties: 1 } : { total_duties: 1 };
          await Personnel.findByIdAndUpdate(a.personnel_id, { $inc: inc });
        }
      }

      const lastDoc = await Document.findOne().sort({ doc_id: -1 });
      const nextDocId = lastDoc ? lastDoc.doc_id + 1 : 1;
      await Document.create({
        doc_id: nextDocId,
        station_id: roster.station_id,
        doc_type: 'ROSTER_PDF',
        title: `Approved Duty Roster #${roster.roster_id} (${new Date(roster.week_start).toISOString().slice(0, 10)})`,
        status: 'APPROVED',
        uploaded_by: req.user.service_number,
        file_url: `/docs/roster-${roster.roster_id}.pdf`,
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'APPROVE_ROSTER',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} approved by ${req.user.service_number} (${req.user.role}).`,
        changes: { roster_status: 'APPROVED' },
      });

      res.json({ message: 'Roster approved.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/:id/publish',
  authenticateToken,
  authorizeRoles('HRMS', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) {
        return res.status(404).json({ error: 'Roster not found.' });
      }
      if (roster.roster_status === 'PUBLISHED') {
        return res.status(400).json({ error: 'Roster is already published.' });
      }

      roster.roster_status = 'PUBLISHED';
      if (!roster.approved_by) {
        roster.approved_by = req.user.id;
        roster.approved_at = new Date();
      }
      await roster.save();

      await DutyAssignment.updateMany(
        { roster_id: roster._id, assignment_status: 'PROPOSED' },
        { $set: { assignment_status: 'ASSIGNED' } }
      );

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'PUBLISH_ROSTER',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} published to station personnel by ${req.user.service_number} (${req.user.role}).`,
        changes: { roster_status: 'PUBLISHED' },
      });

      res.json({ message: 'Roster published.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/:id/submit-cpi',
  authenticateToken,
  authorizeRoles('SI', 'CSI', 'CPI', 'HRMS'),
  async (req, res) => {
    try {
      const roster = await Roster.findById(req.params.id);
      if (!roster) {
        return res.status(404).json({ error: 'Roster not found.' });
      }
      roster.roster_status = 'PROPOSED';
      await roster.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'SUBMIT_ROSTER_TO_CPI',
        target_collection: 'rosters',
        target_id: String(roster.roster_id),
        reason: `Roster #${roster.roster_id} submitted to CPI-1 for final approval by ${req.user.service_number}.`,
        changes: { roster_status: 'PROPOSED' },
      });

      res.json({ message: 'Roster submitted to CPI-1.', roster });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/assignments/:assignmentId/override',
  authenticateToken,
  authorizeRoles('HRMS', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { newPersonnelId, reason } = req.body;
      const finalReason = (reason && reason.trim()) || 'Assigned by Station Head';
      if (!newPersonnelId) {
        return res.status(400).json({ error: 'Replacement personnel must be selected.' });
      }

      const assignment = await DutyAssignment.findById(req.params.assignmentId).populate('personnel_id');
      if (!assignment) {
        return res.status(404).json({ error: 'Duty assignment not found.' });
      }

      const newOfficer = await Personnel.findById(newPersonnelId).populate('rank_id');
      if (!newOfficer) {
        return res.status(404).json({ error: 'Replacement personnel not found.' });
      }

      const previousLabel = assignment.personnel_id
        ? assignment.personnel_id.service_number
        : 'UNFILLED';

      assignment.personnel_id = newOfficer._id;
      assignment.assignment_status = 'OVERRIDDEN';
      assignment.override_reason = finalReason;
      assignment.allocation_reason =
        `ASSIGNED by ${req.user.service_number} (${req.user.role}): Replaced ${previousLabel} with ${newOfficer.service_number} (${newOfficer.name}). Note: ${finalReason}`;
      await assignment.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'OVERRIDE_DUTY_ASSIGNMENT',
        target_collection: 'duty_assignments',
        target_id: String(assignment.assignment_id),
        reason: finalReason,
        changes: {
          previous_personnel: previousLabel,
          new_personnel: newOfficer.service_number,
          assignment_status: 'OVERRIDDEN',
        },
      });

      res.json({ message: 'Assignment overridden.', assignment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.get('/station-limits', authenticateToken, (req, res) => {
  const geo = getStationGeo(req.user.station_code || 'SMG-VNB-01');
  res.json(geo);
});

// Head direct duty assignment (adds a new duty slot to the current/selected date roster)
router.post(
  '/assign',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CSI', 'CPI', 'SI'),
  async (req, res) => {
    try {
      const { dutyRoleId, personnelId, shift, dutyDate, reason, locationName, lat, lng } = req.body;
      if (!dutyRoleId || !personnelId) {
        return res.status(400).json({ error: 'Duty Role and Officer must be selected.' });
      }

      const stationCode = req.user.station_code || 'SMG-VNB-01';
      let parsedLat = null;
      let parsedLng = null;
      if (lat !== undefined && lat !== null && lat !== '' && lng !== undefined && lng !== null && lng !== '') {
        parsedLat = Number(lat);
        parsedLng = Number(lng);
        if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
          return res.status(400).json({ error: 'Latitude and Longitude must be valid numbers.' });
        }
        const limitCheck = checkWithinStationLimit(stationCode, parsedLat, parsedLng);
        if (!limitCheck.withinLimit) {
          return res.status(400).json({
            error: `Location (${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)}) is ${limitCheck.distanceMeters}m from ${limitCheck.stationName}, exceeding the ${limitCheck.radiusMeters}m station limit.`,
            limitCheck,
          });
        }
      }

      const [role, officer] = await Promise.all([
        DutyRole.findById(dutyRoleId),
        Personnel.findById(personnelId).populate('rank_id'),
      ]);
      if (!role) return res.status(404).json({ error: 'Duty role not found.' });
      if (!officer) return res.status(404).json({ error: 'Officer not found.' });

      let roster = await Roster.findOne().sort({ roster_id: -1 });
      const targetDate = dutyDate ? new Date(dutyDate) : new Date();
      targetDate.setHours(0, 0, 0, 0);

      if (!roster) {
        const station = await PoliceStation.findOne({ station_id: 1 });
        const weekStart = new Date(targetDate);
        weekStart.setDate(targetDate.getDate() - targetDate.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        roster = await Roster.create({
          roster_id: 1,
          station_id: station._id,
          week_start: weekStart,
          week_end: weekEnd,
          roster_status: 'PROPOSED',
        });
      }

      const lastAssign = await DutyAssignment.findOne().sort({ assignment_id: -1 });
      const nextId = lastAssign ? lastAssign.assignment_id + 1 : 1;
      const finalShift = shift || role.default_shift || 'DAY';
      const finalLocation = (locationName && locationName.trim()) || `${req.user.station_name || 'Station'} Jurisdiction`;
      const finalReason = (reason && reason.trim()) || `Directly assigned by ${req.user.service_number} (${req.user.role})`;

      const assignment = await DutyAssignment.create({
        assignment_id: nextId,
        roster_id: roster._id,
        personnel_id: officer._id,
        duty_role_id: role._id,
        duty_date: targetDate,
        shift: finalShift,
        assignment_status: 'ASSIGNED',
        assigned_location: finalLocation,
        assigned_lat: parsedLat,
        assigned_lng: parsedLng,
        allocation_reason: `HEAD ASSIGNMENT by ${req.user.service_number} (${req.user.role}): ${officer.service_number} (${officer.name}) assigned to ${role.duty_name} (${finalShift}) at ${finalLocation}. ${finalReason}`,
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'HEAD_ASSIGN_DUTY',
        target_collection: 'duty_assignments',
        target_id: String(assignment.assignment_id),
        reason: finalReason,
        changes: {
          duty_role: role.duty_name,
          shift: finalShift,
          officer: officer.service_number,
          assigned_location: finalLocation,
          assigned_lat: parsedLat,
          assigned_lng: parsedLng,
        },
      });

      res.status(201).json({ message: 'Duty assigned to officer within station limit.', assignment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
