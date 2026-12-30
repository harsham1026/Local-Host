const express = require('express');
const {
  Personnel,
  DutyAssignment,
  GeoAssignment,
  Roster,
  Attendance,
  Availability,
  DutyReport,
  LeaveRequest,
  AuditLog,
} = require('../models');
const { authenticateToken, authorizeRoles, JWT_SECRET } = require('../middleware/auth');
const jwt = require('jsonwebtoken');
const { alertBus, emitSupervisorAlert, emitOfficerNotify } = require('../services/alertBus');
const { checkWithinStationLimit } = require('../data/stations');

const router = express.Router();

const ROLE_META = {
  'Day SHO': { timing: '08:00 - 20:00', location: 'Station House Desk' },
  'Day Sentry': { timing: '08:00 - 20:00', location: 'Main Gate & Lockup' },
  'SW / ASW': { timing: '09:00 - 18:00', location: 'Station Writer Desk' },
  'Court Duty': { timing: '09:30 - 17:30', location: 'District Court Complex' },
  'Akka Pade': { timing: '08:00 - 19:00', location: 'Women Safety Patrol Zone' },
  'Computer': { timing: '09:00 - 18:00', location: 'CCTNS / Computer Room' },
  'Process': { timing: '09:00 - 18:00', location: 'Summons & Warrant Desk' },
  'Petition': { timing: '09:00 - 18:00', location: 'Public Grievance Desk' },
  'Crime Duty': { timing: '09:00 - 19:00', location: 'Crime Investigation Unit' },
  'Night SHO': { timing: '20:00 - 08:00', location: 'Station House Desk' },
  'Night Sentry': { timing: '20:00 - 08:00', location: 'Main Gate & Lockup' },
  'ERSS Duty': { timing: '20:00 - 08:00', location: '112 ERSS Patrol Vehicle' },
  'Night Beat 1&2': { timing: '21:00 - 06:00', location: 'Vinobhanagara Beat 1 & 2' },
  'Night Beat 3&4': { timing: '21:00 - 06:00', location: 'Vinobhanagara Beat 3 & 4' },
  'G/M Beat': { timing: '21:00 - 06:00', location: 'Gopala / Malligenahalli' },
  'Special Duty': { timing: '20:00 - 06:00', location: 'VIP / Bandobast Sector' },
};

function getRoleMeta(dutyName) {
  return ROLE_META[dutyName] || { timing: '08:00 - 20:00', location: 'Vinobhanagara PS Jurisdiction' };
}

// ASI / HC Team Portal
router.get(
  '/team',
  authenticateToken,
  authorizeRoles('ASI', 'HC', 'SI', 'CSI', 'CPI', 'HRMS'),
  async (req, res) => {
    try {
      const latestRoster = await Roster.findOne().sort({ roster_id: -1 }).lean();
      let assignments = [];
      if (latestRoster) {
        assignments = await DutyAssignment.find({ roster_id: latestRoster._id })
          .populate('duty_role_id')
          .populate({
            path: 'personnel_id',
            populate: { path: 'rank_id', select: 'abbreviation rank_name' },
          })
          .sort({ assignment_id: 1 })
          .lean();
      }

      const teamMembers = assignments
        .filter((a) => a.personnel_id && ['PC', 'WPC'].includes(a.personnel_id.rank_id?.abbreviation))
        .map((a) => {
          const meta = getRoleMeta(a.duty_role_id?.duty_name);
          return {
            assignment_id: a.assignment_id,
            personnel_id: a.personnel_id._id,
            service_number: a.personnel_id.service_number,
            name: a.personnel_id.name,
            rank: a.personnel_id.rank_id?.abbreviation,
            duty_name: a.duty_role_id?.duty_name,
            shift: a.shift,
            timing: meta.timing,
            location: meta.location,
            assignment_status: a.assignment_status,
          };
        });

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const [attendances, reports, myGeoRaw, myRosterRaw] = await Promise.all([
        Attendance.find({ duty_date: { $gte: todayStart } })
          .populate('personnel_id', 'service_number name')
          .sort({ attendance_id: -1 })
          .lean(),
        DutyReport.find()
          .populate('submitted_by', 'service_number name')
          .sort({ report_id: -1 })
          .limit(20)
          .lean(),
        GeoAssignment.find({ personnel_id: req.user.id, status: 'PUBLISHED', published: true })
          .populate('beat_id', 'beat_code beat_name duty_category')
          .sort({ start_date: -1, geo_assignment_id: -1 })
          .lean(),
        DutyAssignment.find({ personnel_id: req.user.id })
          .populate('duty_role_id')
          .sort({ duty_date: -1 })
          .lean(),
      ]);

      const myDuties = [
        ...myGeoRaw.map((g) => ({
          assignment_id: `GEO-${g.geo_assignment_id}`,
          duty_date: g.start_date,
          shift: g.shift,
          duty_name: g.duty_type,
          duty_category: g.duty_category || g.beat_id?.duty_category || 'GEO_ALLOCATION',
          location: g.specific_location,
          latitude: g.latitude,
          longitude: g.longitude,
          start_time: g.start_time,
          end_time: g.end_time,
          timing: `${g.start_time || '08:00'} - ${g.end_time || '20:00'}`,
          reporting_officer: g.reporting_officer || 'CPI-1 (CPI 1)',
          instructions: g.instructions || '',
          assignment_status: g.status,
        })),
        ...myRosterRaw.map((a) => {
          const meta = getRoleMeta(a.duty_role_id?.duty_name);
          return {
            assignment_id: a.assignment_id,
            duty_date: a.duty_date,
            shift: a.shift,
            duty_name: a.duty_role_id?.duty_name || '-',
            duty_category: a.duty_role_id?.duty_category || '-',
            location: a.duty_role_id?.location || meta.location,
            timing: meta.timing,
            reporting_officer: 'CPI-1 (CPI 1)',
            instructions: '',
            assignment_status: a.assignment_status,
          };
        }),
      ];

      res.json({ teamMembers, attendances, reports, myDuties });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/attendance',
  authenticateToken,
  authorizeRoles('ASI', 'HC', 'SI', 'CSI', 'CPI', 'HRMS'),
  async (req, res) => {
    try {
      const { personnelId, shift, status, remarks } = req.body;
      if (!personnelId || !status) {
        return res.status(400).json({ error: 'Personnel and attendance status are required.' });
      }
      const officer = await Personnel.findById(personnelId);
      if (!officer) {
        return res.status(404).json({ error: 'Personnel not found.' });
      }

      const lastAtt = await Attendance.findOne().sort({ attendance_id: -1 });
      const nextId = lastAtt ? lastAtt.attendance_id + 1 : 1;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const record = await Attendance.create({
        attendance_id: nextId,
        personnel_id: officer._id,
        duty_date: today,
        shift: shift || 'DAY',
        status,
        marked_by: req.user.service_number,
        remarks: remarks || '',
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: status === 'ABSENT' ? 'FLAG_REPLACEMENT_NEEDED' : 'MARK_ATTENDANCE',
        target_collection: 'attendances',
        target_id: String(record.attendance_id),
        reason:
          status === 'ABSENT'
            ? `Marked ${officer.service_number} ABSENT (${record.shift}) — Replacement needed (notified ASI/SI/CPI-1).`
            : `Marked ${officer.service_number} as ${status} (${record.shift} shift).`,
        changes: { status, shift: record.shift },
      });

      res.status(201).json(record);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/duty-reports',
  authenticateToken,
  authorizeRoles('ASI', 'HC', 'SI', 'CSI', 'CPI', 'HRMS'),
  async (req, res) => {
    try {
      const { shift, completion_status, remarks, escalate_to_command } = req.body;
      if (!shift || !remarks || !remarks.trim()) {
        return res.status(400).json({ error: 'Shift and completion remarks are required.' });
      }

      const lastRep = await DutyReport.findOne().sort({ report_id: -1 });
      const nextId = lastRep ? lastRep.report_id + 1 : 1;

      const report = await DutyReport.create({
        report_id: nextId,
        submitted_by: req.user.id,
        duty_date: new Date(),
        shift,
        completion_status: completion_status || 'COMPLETED',
        escalate_to_command: Boolean(escalate_to_command),
        review_status: 'SUBMITTED',
        remarks: remarks.trim(),
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'SUBMIT_DUTY_REPORT',
        target_collection: 'duty_reports',
        target_id: String(report.report_id),
        reason: `${shift} shift report (${report.completion_status}): ${report.remarks}`,
        changes: { shift, completion_status: report.completion_status },
      });

      res.status(201).json(report);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// PC / WPC / Officer Personal Portal (merges Roster DutyAssignments + Published GeoAssignments)
router.get('/my-portal', authenticateToken, async (req, res) => {
  try {
    const [officerDoc, myAssignmentsRaw, myGeoRaw, latestRoster] = await Promise.all([
      Personnel.findById(req.user.id).lean(),
      DutyAssignment.find({ personnel_id: req.user.id })
        .populate('duty_role_id')
        .populate('roster_id', 'roster_id roster_status week_start week_end')
        .sort({ duty_date: -1, assignment_id: -1 })
        .lean(),
      GeoAssignment.find({ personnel_id: req.user.id, status: 'PUBLISHED', published: true })
        .populate('beat_id', 'beat_code beat_name duty_category')
        .sort({ start_date: -1, geo_assignment_id: -1 })
        .lean(),
      Roster.findOne().sort({ roster_id: -1 }).lean(),
    ]);

    let supervisorByShift = { DAY: 'HC 1 / ASI 1', NIGHT: 'HC 2 / ASI 1', GENERAL: 'SI 1' };
    if (latestRoster) {
      const supAssignments = await DutyAssignment.find({ roster_id: latestRoster._id })
        .populate({ path: 'personnel_id', populate: { path: 'rank_id', select: 'abbreviation' } })
        .lean();
      for (const sh of ['DAY', 'NIGHT']) {
        const sups = supAssignments
          .filter((a) => a.shift === sh && a.personnel_id && ['HC', 'ASI'].includes(a.personnel_id.rank_id?.abbreviation))
          .map((a) => a.personnel_id.name);
        if (sups.length > 0) supervisorByShift[sh] = sups.join(' / ');
      }
    }

    const geoDuties = myGeoRaw.map((g) => ({
      _id: g._id,
      assignment_id: `GEO-${g.geo_assignment_id}`,
      roster_id: null,
      roster_status: 'PUBLISHED',
      duty_date: g.start_date,
      end_date: g.end_date,
      shift: g.shift,
      duty_name: g.duty_type,
      duty_category: g.duty_category || g.beat_id?.duty_category || 'GEO_ALLOCATION',
      start_time: g.start_time || '08:00',
      end_time: g.end_time || '20:00',
      timing: `${g.start_time || '08:00'} - ${g.end_time || '20:00'}`,
      location: g.specific_location,
      latitude: g.latitude,
      longitude: g.longitude,
      supervisor: g.reporting_officer || supervisorByShift[g.shift] || 'CPI-1 (CPI 1)',
      reporting_officer: g.reporting_officer || supervisorByShift[g.shift] || 'CPI-1 (CPI 1)',
      instructions: g.instructions || '',
      assignment_status: g.status,
      allocation_reason: `Allocated by ${g.assigned_by} at ${g.specific_location}${g.beat_id ? ` (${g.beat_id.beat_code})` : ''}.`,
    }));

    const rosterDuties = myAssignmentsRaw.map((a) => {
      const meta = getRoleMeta(a.duty_role_id?.duty_name);
      const [sTime, eTime] = meta.timing.split(' - ');
      return {
        _id: a._id,
        assignment_id: a.assignment_id,
        roster_id: a.roster_id?.roster_id,
        roster_status: a.roster_id?.roster_status,
        duty_date: a.duty_date,
        shift: a.shift,
        duty_name: a.duty_role_id?.duty_name || '-',
        duty_category: a.duty_role_id?.duty_category || '-',
        start_time: sTime || '08:00',
        end_time: eTime || '20:00',
        timing: meta.timing,
        location: a.duty_role_id?.location || meta.location,
        supervisor: supervisorByShift[a.shift] || 'HC 1 / ASI 1',
        reporting_officer: supervisorByShift[a.shift] || 'HC 1 / ASI 1',
        instructions: '',
        assignment_status: a.assignment_status,
        allocation_reason: a.allocation_reason,
      };
    });

    const myDuties = [...geoDuties, ...rosterDuties];

    const [myLeaves, myAttendances, recentLogs] = await Promise.all([
      LeaveRequest.find({ personnel_id: req.user.id })
        .populate('approved_by', 'service_number name')
        .sort({ leave_id: -1 })
        .lean(),
      Attendance.find({ personnel_id: req.user.id }).sort({ createdAt: -1, duty_date: -1 }).lean(),
      AuditLog.find({
        $or: [
          { reason: { $regex: req.user.service_number, $options: 'i' } },
          { 'changes.new_personnel': req.user.service_number },
          { 'changes.officer': req.user.service_number },
          { action: { $in: ['APPROVE_ROSTER', 'PUBLISH_ROSTER'] } },
        ],
      })
        .sort({ timestamp: -1 })
        .limit(15)
        .lean(),
    ]);

    const notifications = [];
    for (const d of myDuties) {
      notifications.push({
        type: d.assignment_status === 'OVERRIDDEN' ? 'ROSTER_CHANGE' : 'DUTY_ASSIGNED',
        title:
          d.assignment_status === 'OVERRIDDEN'
            ? `Roster Updated: ${d.duty_name} (${d.shift})`
            : `Assigned to ${d.duty_name} (${d.shift})`,
        detail: `${d.location} | ${d.timing}`,
        timestamp: d.duty_date,
      });
    }
    for (const l of myLeaves) {
      if (l.approval_status !== 'PENDING') {
        notifications.push({
          type: 'LEAVE_UPDATE',
          title: `Leave #${l.leave_id} (${l.leave_type}) ${l.approval_status}`,
          detail: l.reason || 'Processed by station command',
          timestamp: l.updatedAt || l.start_date,
        });
      }
    }
    for (const log of recentLogs) {
      if (log.action === 'APPROVE_ROSTER' || log.action === 'PUBLISH_ROSTER') {
        notifications.push({
          type: 'ROSTER_STATUS',
          title: log.action === 'PUBLISH_ROSTER' ? 'Station Roster Published' : 'Station Roster Approved',
          detail: log.reason,
          timestamp: log.timestamp,
        });
      }
    }

    notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const totalDuties = officerDoc ? officerDoc.total_duties || 0 : 0;
    const nightDuties = officerDoc ? officerDoc.night_duties || 0 : 0;

    const [recentHandovers, myPatrolReports] = await Promise.all([
      AuditLog.find({ action: 'SHIFT_HANDOVER_NOTE' }).sort({ createdAt: -1 }).limit(6).lean(),
      AuditLog.find({ action: 'FIELD_PATROL_REPORT', actor_id: req.user.service_number })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    res.json({
      myDuties,
      myLeaves,
      myAttendances,
      monthlySummary: {
        total_duties: totalDuties,
        day_duties: Math.max(0, totalDuties - nightDuties),
        night_duties: nightDuties,
      },
      notifications: notifications.slice(0, 15),
      recentHandovers,
      myPatrolReports,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/check-in', authenticateToken, async (req, res) => {
  try {
    const { shift, location, lat, lng, assignmentId, beatQrCode } = req.body;
    let verifiedBeatCode = null;
    if (beatQrCode) {
      const cleanCode = String(beatQrCode).trim().replace(/^BEAT:/i, '').split(':')[0].trim().toUpperCase();
      const beatDoc = await require('../models').GeoBeat.findOne({ beat_code: cleanCode }).lean();
      if (!beatDoc) {
        return res.status(400).json({ error: `Invalid Beat QR Code "${cleanCode}". Scan an official Beat Checkpoint QR.` });
      }
      verifiedBeatCode = beatDoc.beat_code;
    }
    const lastAtt = await Attendance.findOne().sort({ attendance_id: -1 });
    const nextId = lastAtt ? lastAtt.attendance_id + 1 : 1;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let limitCheck = null;
    const parsedLat = lat !== undefined && lat !== null && lat !== '' ? Number(lat) : null;
    const parsedLng = lng !== undefined && lng !== null && lng !== '' ? Number(lng) : null;
    if (parsedLat !== null && parsedLng !== null && !Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
      limitCheck = checkWithinStationLimit(req.user.station_code || 'SMG-VNB-01', parsedLat, parsedLng);

      // Update latest DutyAssignment for this officer with live check-in GPS & limit status
      const assignQuery = assignmentId
        ? { _id: assignmentId }
        : { personnel_id: req.user.id };
      const latestAssign = await DutyAssignment.findOne(assignQuery).sort({ duty_date: -1, assignment_id: -1 });
      if (latestAssign) {
        latestAssign.check_in_lat = parsedLat;
        latestAssign.check_in_lng = parsedLng;
        latestAssign.check_in_time = new Date();
        latestAssign.distance_meters = limitCheck.distanceMeters;
        latestAssign.within_station_limit = limitCheck.withinLimit;
        await latestAssign.save();
      }
    }

    const gpsNote = limitCheck
      ? ` [GPS: ${parsedLat.toFixed(4)}, ${parsedLng.toFixed(4)} · ${limitCheck.distanceMeters}m · ${limitCheck.withinLimit ? 'WITHIN STATION LIMIT' : 'OUTSIDE STATION LIMIT'}]`
      : '';
    const qrNote = verifiedBeatCode ? ` [BEAT QR VERIFIED: ${verifiedBeatCode}]` : '';

    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const remarksText = (location ? `Checked in at ${location}` : 'Self check-in to post') + gpsNote + qrNote;
    let record = await Attendance.findOne({
      personnel_id: req.user.id,
      $or: [{ date_key: dateKey }, { duty_date: today }],
    });
    if (record) {
      record.shift = shift || record.shift || 'DAY';
      record.status = 'ON_POST';
      record.marked_by = req.user.service_number;
      record.check_in_time = new Date();
      record.remarks = remarksText;
      record.date_key = dateKey;
      await record.save();
    } else {
      record = await Attendance.create({
        attendance_id: nextId,
        personnel_id: req.user.id,
        duty_date: today,
        date_key: dateKey,
        shift: shift || 'DAY',
        status: 'ON_POST',
        marked_by: req.user.service_number,
        check_in_time: new Date(),
        remarks: remarksText,
      });
    }

    await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'POST_CHECK_IN',
      target_collection: 'attendances',
      target_id: String(record.attendance_id),
      reason: `${req.user.service_number} checked in to post (${record.shift} shift).${gpsNote}`,
      changes: {
        status: 'ON_POST',
        shift: record.shift,
        lat: parsedLat,
        lng: parsedLng,
        within_station_limit: limitCheck ? limitCheck.withinLimit : null,
        distance_meters: limitCheck ? limitCheck.distanceMeters : null,
      },
    });

    // Step 1: Issue a WARNING first when check-in is outside working area (do NOT alert high authority immediately)
    let warningLog = null;
    const graceSeconds = 120;
    if (limitCheck && limitCheck.withinLimit === false) {
      warningLog = await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'POST_LIMIT_WARNING',
        target_collection: 'duty_assignments',
        target_id: req.user.service_number,
        reason: `WARNING issued to ${req.user.service_number} (${req.user.name || ''}): checked in outside working area (${limitCheck.distanceMeters}m from station). ${graceSeconds}s grace period before high-authority escalation.`,
        changes: {
          service_number: req.user.service_number,
          personnel_id: req.user.id,
          assigned_place: location || 'Assigned Post',
          distance_meters: limitCheck.distanceMeters,
          grace_seconds: graceSeconds,
        },
      });
    }

    res.status(201).json({
      record,
      limitCheck,
      warningIssued: Boolean(warningLog),
      graceSeconds: warningLog ? graceSeconds : 0,
      warningId: warningLog ? warningLog._id : null,
      warningMessage: warningLog
        ? `WARNING: You are outside your working area (${limitCheck.distanceMeters}m). Return to your post and re-check in within ${graceSeconds} seconds, otherwise higher authority will be alerted.`
        : null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function dispatchExternalAlertWebhook(alertDoc) {
  emitSupervisorAlert(alertDoc);
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url || !alertDoc) return;
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event: alertDoc.action,
      officer: alertDoc.target_id,
      reason: alertDoc.reason,
      changes: alertDoc.changes,
      timestamp: alertDoc.createdAt || new Date().toISOString(),
    }),
  }).catch(() => {});
}

// Step 2: Escalate to high authority ONLY after the officer's warning grace period expires without returning to post
router.post('/escalate-warning', authenticateToken, async (req, res) => {
  try {
    const latestAssign = await DutyAssignment.findOne({ personnel_id: req.user.id }).sort({
      duty_date: -1,
      assignment_id: -1,
    });
    if (latestAssign && latestAssign.within_station_limit === true) {
      return res.json({
        escalated: false,
        message: 'Officer has already returned within the working area.',
      });
    }

    // Prevent duplicate escalation for the same officer within the last 5 minutes
    const recentEsc = await AuditLog.findOne({
      action: 'DUTY_POST_ESCALATION',
      target_id: req.user.service_number,
      createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) },
    }).lean();
    if (recentEsc) {
      return res.json({ escalated: true, alert: recentEsc, deduplicated: true });
    }

    const rank = req.user.rank || req.user.role || 'PC';
    const chain = ['PC', 'WPC'].includes(rank)
      ? 'HC-1, SI-1 (Head of Duty Roster), CPI-1'
      : rank === 'HC'
        ? 'ASI-1, SI-1 (Head of Duty Roster), CPI-1'
        : rank === 'ASI'
          ? 'SI-1 (Head of Duty Roster), CPI-1'
          : 'CPI-1, HRMS (SP)';

    const alert = await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'DUTY_POST_ESCALATION',
      target_collection: 'duty_assignments',
      target_id: req.user.service_number,
      reason: `ALERT: ${req.user.service_number} (${req.user.name || ''}) ignored working-area warning and remains OUTSIDE assigned post (${latestAssign?.distance_meters ?? '?'}m). Escalated to high authority: ${chain}.`,
      changes: {
        service_number: req.user.service_number,
        assigned_place: latestAssign?.duty_location || 'Assigned Post',
        presence_status: 'OUTSIDE_ASSIGNED_PLACE',
        distance_meters: latestAssign?.distance_meters ?? null,
        notified_hierarchy: chain,
        escalated_after_warning: true,
      },
    });

    dispatchExternalAlertWebhook(alert);
    res.status(201).json({ escalated: true, alert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function findNearbyAvailableOfficers(targetLat, targetLng, excludeServiceNumber) {
  const refLat = targetLat !== null && !Number.isNaN(targetLat) ? Number(targetLat) : 13.9299;
  const refLng = targetLng !== null && !Number.isNaN(targetLng) ? Number(targetLng) : 75.5681;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setHours(23, 59, 59, 999);

  const [officers, unavailAtts, todayAssigns, activeGeo] = await Promise.all([
    Personnel.find({
      employment_status: 'ACTIVE',
      account_status: { $ne: 'INACTIVE' },
      service_number: { $ne: excludeServiceNumber },
    })
      .populate('rank_id', 'abbreviation')
      .lean(),
    Attendance.find({
      duty_date: { $gte: todayStart, $lte: todayEnd },
      status: { $in: ['ABSENT', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING'] },
    }).lean(),
    DutyAssignment.find({ duty_date: { $gte: todayStart, $lte: todayEnd }, personnel_id: { $ne: null } })
      .sort({ assignment_id: -1 })
      .lean(),
    GeoAssignment.find({ status: { $in: ['ACTIVE', 'PUBLISHED'] }, personnel_id: { $ne: null } })
      .sort({ geo_assignment_id: -1 })
      .lean(),
  ]);

  const unavailSet = new Set(unavailAtts.map((a) => a.personnel_id.toString()));
  const assignByPid = new Map();
  for (const a of todayAssigns) {
    const k = a.personnel_id.toString();
    if (!assignByPid.has(k)) assignByPid.set(k, a);
  }
  const geoByPid = new Map();
  for (const g of activeGeo) {
    const k = g.personnel_id.toString();
    if (!geoByPid.has(k)) geoByPid.set(k, g);
  }

  const candidates = [];
  for (const off of officers) {
    const rank = off.rank_id?.abbreviation || '';
    if (!['PC', 'WPC', 'HC', 'ASI', 'SI'].includes(rank)) continue;
    const pid = off._id.toString();
    if (unavailSet.has(pid)) continue;

    const asg = assignByPid.get(pid);
    const geo = geoByPid.get(pid);
    let oLat = 13.9299;
    let oLng = 75.5681;
    let locLabel = 'Station Standby';
    let source = 'STANDBY';

    if (asg?.check_in_lat && asg?.check_in_lng) {
      oLat = asg.check_in_lat;
      oLng = asg.check_in_lng;
      locLabel = asg.duty_location || asg.assigned_location || 'Checked-In Post';
      source = 'LIVE_GPS';
    } else if (asg?.assigned_lat && asg?.assigned_lng) {
      oLat = asg.assigned_lat;
      oLng = asg.assigned_lng;
      locLabel = asg.duty_location || asg.assigned_location || 'Assigned Post';
      source = 'ROSTER_POST';
    } else if (geo?.latitude && geo?.longitude) {
      oLat = geo.latitude;
      oLng = geo.longitude;
      locLabel = geo.specific_location || 'Beat Post';
      source = 'GEO_BEAT';
    }

    const distance_meters = haversineMeters(refLat, refLng, oLat, oLng);
    candidates.push({
      personnel_id: pid,
      service_number: off.service_number,
      name: off.name,
      rank,
      distance_meters,
      location_label: locLabel,
      source,
      lat: oLat,
      lng: oLng,
      total_duties: off.total_duties || 0,
    });
  }

  candidates.sort((a, b) => {
    if (a.distance_meters !== b.distance_meters) return a.distance_meters - b.distance_meters;
    return a.total_duties - b.total_duties;
  });

  return candidates.slice(0, 5);
}

// One-Tap SOS / Backup Alert from Field Officer
router.post('/sos', authenticateToken, async (req, res) => {
  try {
    const { lat, lng, location, message } = req.body;
    const parsedLat = lat !== undefined && lat !== null && lat !== '' ? Number(lat) : null;
    const parsedLng = lng !== undefined && lng !== null && lng !== '' ? Number(lng) : null;
    const gpsText =
      parsedLat !== null && parsedLng !== null && !Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)
        ? `GPS: ${parsedLat.toFixed(5)}, ${parsedLng.toFixed(5)}`
        : 'GPS unavailable';

    const recommendedOfficers = await findNearbyAvailableOfficers(parsedLat, parsedLng, req.user.service_number);

    const alert = await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'SOS_EMERGENCY_ALERT',
      target_collection: 'duty_assignments',
      target_id: req.user.service_number,
      reason: `SOS EMERGENCY: ${req.user.service_number} (${req.user.name || req.user.role}) requested immediate backup at ${location || 'current field location'} (${gpsText}). ${message ? 'Note: ' + String(message).trim() : ''}`.trim(),
      changes: {
        service_number: req.user.service_number,
        officer_name: req.user.name || '',
        rank: req.user.rank || req.user.role,
        location: location || 'Field Location',
        lat: parsedLat,
        lng: parsedLng,
        message: message ? String(message).trim() : 'Immediate Backup Needed',
        recommended_officers: recommendedOfficers,
      },
    });

    dispatchExternalAlertWebhook(alert);
    res.status(201).json({
      message: 'SOS Emergency Alert sent to Station Command & Supervisors!',
      alert,
      recommendedOfficers,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Supervisor dispatches additional force / backup to officer's live SOS or Patrol location
router.post(
  '/dispatch-backup',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const { targetServiceNumber, assignedOfficerServiceNumber, lat, lng, note } = req.body;
      if (!targetServiceNumber) {
        return res.status(400).json({ error: 'Target officer service number is required.' });
      }
      const assignedSvc = assignedOfficerServiceNumber ? String(assignedOfficerServiceNumber).trim() : '';
      const log = await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'BACKUP_DISPATCHED',
        target_collection: 'duty_assignments',
        target_id: String(targetServiceNumber).trim(),
        reason: `ADDITIONAL FORCE DISPATCHED by ${req.user.service_number} (${req.user.role})${assignedSvc ? ` — Assigned nearby officer ${assignedSvc}` : ''} to assist ${targetServiceNumber}${lat && lng ? ` at GPS ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}` : ''}. ${note || ''}`.trim(),
        changes: {
          dispatched_by: req.user.service_number,
          target_service_number: String(targetServiceNumber).trim(),
          assigned_officer_service_number: assignedSvc || null,
          lat: lat ? Number(lat) : null,
          lng: lng ? Number(lng) : null,
        },
      });
      emitOfficerNotify({
        serviceNumber: String(targetServiceNumber).trim(),
        type: 'BACKUP_DISPATCHED',
        title: 'Additional Force Dispatched',
        detail: `${req.user.service_number} (${req.user.role}) dispatched ${assignedSvc || 'backup'} to your location. ${note || ''}`.trim(),
      });
      if (assignedSvc) {
        emitOfficerNotify({
          serviceNumber: assignedSvc,
          type: 'EMERGENCY_ASSIGNMENT',
          title: `URGENT DISPATCH: Assist ${targetServiceNumber}`,
          detail: `Assigned by ${req.user.service_number} (${req.user.role}) as nearest available officer${lat && lng ? ` to GPS ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}` : ''}.`,
        });
      }
      res.status(201).json({
        message: assignedSvc
          ? `Assigned & dispatched nearby officer ${assignedSvc} to assist ${targetServiceNumber}!`
          : `Additional force dispatched to ${targetServiceNumber}!`,
        log,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Shift Handover & Beat Diary Note
router.post('/handover', authenticateToken, async (req, res) => {
  try {
    const { shift, location, note } = req.body;
    if (!note || !String(note).trim()) {
      return res.status(400).json({ error: 'Handover note cannot be empty.' });
    }
    const entry = await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'SHIFT_HANDOVER_NOTE',
      target_collection: 'duty_reports',
      target_id: req.user.service_number,
      reason: `[${shift || 'DAY'} HANDOVER @ ${location || 'Post'}] ${req.user.service_number}: ${String(note).trim()}`,
      changes: {
        service_number: req.user.service_number,
        officer_name: req.user.name || '',
        shift: shift || 'DAY',
        location: location || 'Station Post',
        note: String(note).trim(),
      },
    });
    res.status(201).json({ message: 'Shift handover note saved.', entry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Geotagged Field Patrol Report (Photo + Note + GPS)
router.post('/patrol-report', authenticateToken, async (req, res) => {
  try {
    const { title, notes, photo_data, lat, lng, location } = req.body;
    if (!title || !String(title).trim() || !notes || !String(notes).trim()) {
      return res.status(400).json({ error: 'Report title and field notes are required.' });
    }
    const parsedLat = lat !== undefined && lat !== null && lat !== '' ? Number(lat) : null;
    const parsedLng = lng !== undefined && lng !== null && lng !== '' ? Number(lng) : null;
    const recommendedOfficers = await findNearbyAvailableOfficers(parsedLat, parsedLng, req.user.service_number);
    const report = await AuditLog.create({
      actor_id: req.user.service_number,
      actor_role: req.user.role,
      action: 'FIELD_PATROL_REPORT',
      target_collection: 'duty_reports',
      target_id: req.user.service_number,
      reason: `[PATROL REPORT ALERT → Head of Duty Roster & High Authorities] ${req.user.service_number}: ${String(title).trim()} — ${String(notes).trim()}`,
      changes: {
        service_number: req.user.service_number,
        officer_name: req.user.name || '',
        title: String(title).trim(),
        notes: String(notes).trim(),
        location: location || 'Patrol Beat',
        lat: parsedLat,
        lng: parsedLng,
        photo_data: photo_data ? String(photo_data).slice(0, 2000000) : null,
        notified_hierarchy: 'SI-1 (Head of Duty Roster), CPI-1, HRMS (SP)',
        alert_sound_seconds: 20,
        recommended_officers: recommendedOfficers,
      },
    });
    dispatchExternalAlertWebhook(report);
    res.status(201).json({
      message: 'Field patrol report submitted & Head of Duty Roster / High Authorities alerted!',
      report,
      recommendedOfficers,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/patrol-reports', authenticateToken, async (req, res) => {
  try {
    const isSup = ['HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'].includes(req.user.role);
    const query = isSup
      ? { action: 'FIELD_PATROL_REPORT' }
      : { action: 'FIELD_PATROL_REPORT', actor_id: req.user.service_number };
    const reports = await AuditLog.find(query).sort({ createdAt: -1 }).limit(20).lean();
    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// HC (Head Constable) Portal
router.get(
  '/hc-portal',
  authenticateToken,
  authorizeRoles('HC', 'ASI', 'SI', 'CSI', 'CPI', 'HRMS'),
  async (req, res) => {
    try {
      const latestRoster = await Roster.findOne().sort({ roster_id: -1 }).lean();
      let allAssignments = [];
      if (latestRoster) {
        allAssignments = await DutyAssignment.find({ roster_id: latestRoster._id })
          .populate('duty_role_id')
          .populate({
            path: 'personnel_id',
            populate: { path: 'rank_id', select: 'abbreviation rank_name' },
          })
          .sort({ assignment_id: 1 })
          .lean();
      }

      const myShiftAssignments = allAssignments.filter(
        (a) => a.personnel_id && a.personnel_id._id.toString() === req.user.id
      );

      const [myDutiesRaw, myGeoRaw] = await Promise.all([
        DutyAssignment.find({ personnel_id: req.user.id })
          .populate('duty_role_id')
          .populate('roster_id', 'roster_id roster_status')
          .sort({ duty_date: -1, assignment_id: -1 })
          .lean(),
        GeoAssignment.find({ personnel_id: req.user.id, status: 'PUBLISHED', published: true })
          .populate('beat_id', 'beat_code beat_name duty_category')
          .sort({ start_date: -1, geo_assignment_id: -1 })
          .lean(),
      ]);

      const myDuties = [
        ...myGeoRaw.map((g) => ({
          assignment_id: `GEO-${g.geo_assignment_id}`,
          duty_date: g.start_date,
          shift: g.shift,
          duty_name: g.duty_type,
          duty_category: g.duty_category || g.beat_id?.duty_category || 'GEO_ALLOCATION',
          location: g.specific_location,
          latitude: g.latitude,
          longitude: g.longitude,
          timing: `${g.start_time || '08:00'} - ${g.end_time || '20:00'}`,
          reporting_officer: g.reporting_officer || 'CPI-1 (CPI 1)',
          instructions: g.instructions || '',
          assignment_status: g.status,
        })),
        ...myDutiesRaw.map((a) => {
          const meta = getRoleMeta(a.duty_role_id?.duty_name);
          return {
            assignment_id: a.assignment_id,
            duty_date: a.duty_date,
            shift: a.shift,
            duty_name: a.duty_role_id?.duty_name || '-',
            duty_category: a.duty_role_id?.duty_category || '-',
            location: a.duty_role_id?.location || meta.location,
            timing: meta.timing,
            reporting_officer: 'CPI-1 (CPI 1)',
            instructions: '',
            assignment_status: a.assignment_status,
          };
        }),
      ];

      const myActiveShift = myDuties[0]
        ? {
            duty_name: myDuties[0].duty_name,
            shift: myDuties[0].shift,
            location: myDuties[0].location,
            timing: myDuties[0].timing,
            status: myDuties[0].assignment_status,
          }
        : null;

      const squad = allAssignments
        .filter((a) => a.personnel_id && ['PC', 'WPC'].includes(a.personnel_id.rank_id?.abbreviation))
        .map((a) => {
          const meta = getRoleMeta(a.duty_role_id?.duty_name);
          return {
            assignment_id: a.assignment_id,
            personnel_id: a.personnel_id._id,
            service_number: a.personnel_id.service_number,
            name: a.personnel_id.name,
            rank: a.personnel_id.rank_id?.abbreviation,
            duty_name: a.duty_role_id?.duty_name || '-',
            shift: a.shift,
            timing: meta.timing,
            location: a.duty_role_id?.location || meta.location,
            assignment_status: a.assignment_status,
          };
        });

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [attendances, reports, myLeaves, recentLogs] = await Promise.all([
        Attendance.find({ duty_date: { $gte: todayStart } })
          .populate('personnel_id', 'service_number name')
          .sort({ createdAt: -1 })
          .lean(),
        DutyReport.find()
          .populate('submitted_by', 'service_number name')
          .sort({ report_id: -1 })
          .limit(20)
          .lean(),
        LeaveRequest.find({ personnel_id: req.user.id }).sort({ leave_id: -1 }).lean(),
        AuditLog.find({
          $or: [
            { reason: { $regex: req.user.service_number, $options: 'i' } },
            { action: { $in: ['APPROVE_ROSTER', 'PUBLISH_ROSTER', 'OVERRIDE_DUTY_ASSIGNMENT', 'FLAG_REPLACEMENT_NEEDED'] } },
          ],
        })
          .sort({ timestamp: -1 })
          .limit(15)
          .lean(),
      ]);

      const notifications = [];
      for (const d of myDuties) {
        notifications.push({
          title: `Shift Assigned: ${d.duty_name} (${d.shift})`,
          detail: `${d.location} | ${d.timing}`,
          timestamp: d.duty_date,
        });
      }
      for (const l of myLeaves) {
        if (l.approval_status !== 'PENDING') {
          notifications.push({
            title: `Leave #${l.leave_id} (${l.leave_type}) ${l.approval_status}`,
            detail: l.reason || 'Processed by station command',
            timestamp: l.updatedAt || l.start_date,
          });
        }
      }
      for (const log of recentLogs) {
        notifications.push({
          title: log.action.replace(/_/g, ' '),
          detail: log.reason,
          timestamp: log.timestamp,
        });
      }
      notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      res.json({
        myActiveShift,
        myDuties,
        squad,
        attendances,
        reports,
        myLeaves,
        notifications: notifications.slice(0, 15),
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Hierarchy-Wise Subordinate Duty, Presence & Replacement Tracker
router.get(
  '/hierarchy-tracker',
  authenticateToken,
  authorizeRoles('HC', 'ASI', 'SI', 'CSI', 'CPI', 'HRMS', 'SP'),
  async (req, res) => {
    try {
      const HIERARCHY_SUBORDINATES = {
        HC: ['PC', 'WPC'],
        ASI: ['HC', 'PC', 'WPC'],
        SI: ['ASI', 'HC', 'PC', 'WPC'],
        CSI: ['SI', 'ASI', 'HC', 'PC', 'WPC'],
        CPI: ['SI', 'ASI', 'HC', 'PC', 'WPC'],
        HRMS: ['CPI', 'SI', 'ASI', 'HC', 'PC', 'WPC'],
        SP: ['CPI', 'SI', 'ASI', 'HC', 'PC', 'WPC'],
      };
      const visibleRanks = HIERARCHY_SUBORDINATES[req.user.role] || ['PC', 'WPC'];

      const dateStr = req.query.date || new Date().toISOString().slice(0, 10);
      const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
      const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);

      const [personnelList, latestRoster, attendances, availabilities, overrideLogs] = await Promise.all([
        Personnel.find({ employment_status: 'ACTIVE' }).populate('rank_id', 'abbreviation rank_name').sort({ personnel_id: 1 }).lean(),
        Roster.findOne().sort({ roster_id: -1 }).lean(),
        Attendance.find({ $or: [{ date_key: dateStr }, { duty_date: { $gte: dayStart, $lte: dayEnd } }] }).lean(),
        Availability.find({ start_date: { $lte: dayEnd }, end_date: { $gte: dayStart } }).lean(),
        AuditLog.find({ action: { $in: ['OVERRIDE_DUTY_ASSIGNMENT', 'HEAD_ASSIGN_DUTY'] } })
          .sort({ timestamp: -1 })
          .limit(50)
          .lean(),
      ]);

      const assignments = latestRoster
        ? await DutyAssignment.find({ roster_id: latestRoster._id })
            .populate('duty_role_id', 'duty_name location')
            .populate('personnel_id', 'service_number name')
            .lean()
        : [];

      const attMap = new Map(attendances.map((a) => [a.personnel_id.toString(), a]));
      const avMap = new Map(availabilities.map((av) => [av.personnel_id.toString(), av.availability_type]));
      const assignMap = new Map();
      for (const a of assignments) {
        if (a.personnel_id) assignMap.set(a.personnel_id._id.toString(), a);
      }

      // Build replacement lookup from override logs
      const replacedByMap = new Map(); // previous_personnel -> "Replaced by NEW (by ACTOR)"
      const coveringForMap = new Map(); // new_personnel -> "Covering for PREV (by ACTOR)"
      for (const log of overrideLogs) {
        const ch = log.changes || {};
        if (log.action === 'OVERRIDE_DUTY_ASSIGNMENT' && ch.previous_personnel && ch.new_personnel) {
          if (!replacedByMap.has(ch.previous_personnel)) {
            replacedByMap.set(
              ch.previous_personnel,
              `Replaced by ${ch.new_personnel} (by ${log.actor_id}: ${log.reason || 'Override'})`
            );
          }
          if (!coveringForMap.has(ch.new_personnel)) {
            coveringForMap.set(
              ch.new_personnel,
              `Assigned in place of ${ch.previous_personnel} (by ${log.actor_id})`
            );
          }
        } else if (log.action === 'HEAD_ASSIGN_DUTY' && ch.officer) {
          if (!coveringForMap.has(ch.officer)) {
            coveringForMap.set(ch.officer, `Directly assigned by ${log.actor_id} (${log.actor_role})`);
          }
        }
      }

      const subordinates = personnelList
        .filter((p) => visibleRanks.includes(p.rank_id?.abbreviation))
        .map((p) => {
          const pid = p._id.toString();
          const att = attMap.get(pid);
          const av = avMap.get(pid);
          const asg = assignMap.get(pid);

          let presence = 'UNMARKED';
          if (att) presence = att.status;
          else if (av === 'W_OFF') presence = 'WEEKLY_OFF';
          else if (av === 'ABSENT') presence = 'ABSENT';
          else if (av) presence = av;

          const dutyName = asg?.duty_role_id?.duty_name || (att?.assigned_duty || 'Unassigned / Pool');
          const location = asg?.assigned_location || asg?.duty_role_id?.location || att?.assigned_location || '-';
          const shift = asg?.shift || att?.shift || '-';

          const replacementInfo =
            replacedByMap.get(p.service_number) ||
            coveringForMap.get(p.service_number) ||
            (asg?.assignment_status === 'OVERRIDDEN' ? asg.override_reason || 'Overridden' : 'Standard Roster');

          return {
            service_number: p.service_number,
            name: p.name,
            rank: p.rank_id?.abbreviation || '-',
            assigned_duty: dutyName,
            assigned_location: location,
            shift,
            presence,
            check_in_time: att?.check_in_time || '-',
            marked_by: att?.marked_by || '-',
            replacement_info: replacementInfo,
          };
        });

      res.json({ viewerRole: req.user.role, visibleRanks, date: dateStr, subordinates });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Instant SSE stream for assigned officer notifications (new duty, roster edit, backup dispatched)
router.get('/notifications/stream', (req, res) => {
  const token = String(req.query.token || '');
  if (!token) return res.status(401).end();
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(403).end();
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(': connected\n\n');

  const onNotify = (ev) => {
    try {
      const matchId = ev.personnelId && String(ev.personnelId) === String(decoded.id);
      const matchSvc =
        ev.serviceNumber &&
        String(ev.serviceNumber).toUpperCase() === String(decoded.service_number).toUpperCase();
      if (matchId || matchSvc || ev.broadcast) {
        res.write(`data: ${JSON.stringify(ev)}\n\n`);
      }
    } catch {}
  };
  alertBus.on('officer-notify', onNotify);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {}
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    alertBus.off('officer-notify', onNotify);
  });
});

module.exports = router;
