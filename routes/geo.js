const express = require('express');
const {
  GeoBeat,
  GeoAssignment,
  DutyAssignment,
  Attendance,
  Personnel,
  PoliceStation,
  DutyRole,
  Availability,
  AuditLog,
} = require('../models');
const { UNAVAILABLE_TYPES } = require('../services/strengthService');
const { authenticateToken, authorizeRoles, JWT_SECRET } = require('../middleware/auth');
const jwt = require('jsonwebtoken');
const { alertBus, emitSupervisorAlert, emitOfficerNotify } = require('../services/alertBus');

const router = express.Router();

router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const targetDate = req.query.date ? new Date(req.query.date) : new Date();
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(23, 59, 59, 999);
    const includeHistory = req.query.history === 'true';
    const isAdmin = ['HRMS', 'SP', 'CPI', 'CSI'].includes(req.user.role);

    const assignmentQuery = includeHistory
      ? {}
      : isAdmin
        ? { status: { $in: ['DRAFT', 'ACTIVE', 'PUBLISHED'] } }
        : { status: 'PUBLISHED', published: true };

    const [station, beats, allAssignments, allPersonnel, dutyRoles, unavailable, dayDutyAssignments, dayAttendances, escalationAlerts] = await Promise.all([
      PoliceStation.findOne({ station_id: 1 }).lean(),
      GeoBeat.find().populate('station_id', 'station_name station_code').sort({ beat_id: 1 }).lean(),
      GeoAssignment.find(assignmentQuery)
        .populate('station_id', 'station_name station_code')
        .populate('beat_id', 'beat_id beat_code beat_name duty_category latitude longitude')
        .populate('personnel_id', 'service_number name gender employment_status')
        .sort({ geo_assignment_id: -1 })
        .lean(),
      Personnel.find({ employment_status: 'ACTIVE' })
        .populate('rank_id', 'abbreviation rank_name hierarchy_level')
        .sort({ personnel_id: 1 })
        .lean(),
      DutyRole.find().sort({ duty_role_id: 1 }).lean(),
      Availability.find({
        availability_type: { $in: UNAVAILABLE_TYPES },
        start_date: { $lte: dayEnd },
        end_date: { $gte: dayStart },
      }).lean(),
      DutyAssignment.find({
        duty_date: { $gte: dayStart, $lte: dayEnd },
        personnel_id: { $ne: null },
        assignment_status: { $nin: ['UNFILLED', 'REJECTED'] },
      })
        .populate('duty_role_id', 'duty_name location reporting_point')
        .populate({
          path: 'personnel_id',
          select: 'service_number name rank_id',
          populate: { path: 'rank_id', select: 'abbreviation' },
        })
        .lean(),
      Attendance.find({
        $or: [
          { date_key: dayStart.toISOString().slice(0, 10) },
          { duty_date: { $gte: dayStart, $lte: dayEnd } },
        ],
      }).lean(),
      AuditLog.find({ action: { $in: ['DUTY_POST_ESCALATION', 'FLAG_REPLACEMENT_NEEDED'] } })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

    const unavailableSet = new Set(unavailable.map((u) => u.personnel_id.toString()));

    const eligiblePersonnel = allPersonnel
      .filter((p) => !unavailableSet.has(p._id.toString()))
      .map((p) => ({
        _id: p._id,
        service_number: p.service_number,
        name: p.name,
        designation: p.rank_id?.abbreviation || '',
        rank_name: p.rank_id?.rank_name || '',
        gender: p.gender,
      }));

    const isConstable = ['PC', 'WPC'].includes(req.user.role);
    const visibleAssignments = isConstable
      ? allAssignments.filter((a) => a.personnel_id && a.personnel_id._id.toString() === req.user.id)
      : allAssignments;

    const activeOnly = allAssignments.filter((a) => ['ACTIVE', 'PUBLISHED'].includes(a.status));
    const activeBeats = beats.filter((b) => b.status === 'ACTIVE');
    const assignedBeatIds = new Set(activeOnly.map((a) => a.beat_id?._id?.toString()).filter(Boolean));
    const dayCount = activeOnly.filter((a) => a.shift === 'DAY').length;
    const nightCount = activeOnly.filter((a) => a.shift === 'NIGHT').length;

    const coverage = {
      total_beats: activeBeats.length,
      assigned_beats: activeBeats.filter((b) => assignedBeatIds.has(b._id.toString())).length,
      unassigned_beats: activeBeats.filter((b) => !assignedBeatIds.has(b._id.toString())).length,
      personnel_assigned: new Set(activeOnly.map((a) => a.personnel_id?._id?.toString()).filter(Boolean)).size,
      day_coverage: dayCount,
      night_coverage: nightCount,
    };

    const attByPid = new Map(dayAttendances.map((a) => [a.personnel_id.toString(), a]));
    const getEscalationChain = (rank) => {
      if (['PC', 'WPC'].includes(rank)) return 'HC / SI (Roster Head) / CPI';
      if (rank === 'HC') return 'ASI / SI (Roster Head) / CPI';
      if (rank === 'ASI') return 'SI (Roster Head) / CPI';
      if (rank === 'SI') return 'CPI / HRMS (SP)';
      return 'HRMS (SP)';
    };

    const rosterPresence = dayDutyAssignments.map((d) => {
      const pid = d.personnel_id._id.toString();
      const rank = d.personnel_id.rank_id?.abbreviation || 'PC';
      const att = attByPid.get(pid);
      let presenceStatus = 'NOT_CHECKED_IN';
      if (d.within_station_limit === false || att?.status === 'ABSENT') {
        presenceStatus = 'OUTSIDE_ASSIGNED_PLACE';
      } else if (d.within_station_limit === true || d.check_in_time || ['PRESENT', 'ON_DUTY', 'ON_POST'].includes(att?.status)) {
        presenceStatus = 'AT_ASSIGNED_POST';
      }
      return {
        assignment_id: d._id,
        personnel_id: d.personnel_id._id,
        service_number: d.personnel_id.service_number,
        name: d.personnel_id.name,
        rank,
        duty_name: d.duty_role_id?.duty_name || '-',
        shift: d.shift,
        assigned_place: d.duty_location || d.duty_role_id?.location || 'Vinobhanagara PS',
        presence_status: presenceStatus,
        distance_meters: d.distance_meters ?? null,
        escalation_chain: getEscalationChain(rank),
      };
    });

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const [activeSosAlerts, activePatrolReports] = await Promise.all([
      AuditLog.find({
        action: 'SOS_EMERGENCY_ALERT',
        createdAt: { $gte: twoHoursAgo },
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      AuditLog.find({
        action: 'FIELD_PATROL_REPORT',
        createdAt: { $gte: twoHoursAgo },
      })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

    res.json({
      station: {
        _id: station?._id,
        station_name: station?.station_name || 'Vinobhanagara Police Station',
        station_code: station?.station_code || 'SMG-VBN-PS',
        latitude: 13.9299,
        longitude: 75.5681,
      },
      beats,
      dutyRoles,
      assignments: visibleAssignments,
      eligiblePersonnel: isAdmin ? eligiblePersonnel : [],
      reportingOfficers: isAdmin
        ? allPersonnel
            .filter((p) => ['CPI', 'SI', 'ASI', 'HC'].includes(p.rank_id?.abbreviation))
            .map((p) => ({ service_number: p.service_number, name: p.name, rank: p.rank_id?.abbreviation }))
        : [],
      coverage,
      rosterPresence,
      escalationAlerts,
      activeSosAlerts,
      activePatrolReports,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Escalate missing/off-post officer to Head of Duty Roster & Superior Hierarchy Officer
router.post(
  '/notify-absent',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const { service_number, name, rank, duty_name, assigned_place, presence_status } = req.body;
      if (!service_number) {
        return res.status(400).json({ error: 'Officer service_number is required.' });
      }

      const chain =
        ['PC', 'WPC'].includes(rank)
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
        target_id: service_number,
        reason: `ALERT: ${service_number} (${name || ''}) is ${presence_status === 'OUTSIDE_ASSIGNED_PLACE' ? 'outside assigned place' : 'not present at assigned place'} (${assigned_place || '-'}) for ${duty_name || 'Duty'}. Escalated to Head of Duty Roster & Superior Officers: ${chain}.`,
        changes: {
          service_number,
          duty_name,
          assigned_place,
          presence_status,
          notified_hierarchy: chain,
        },
      });

      emitSupervisorAlert(alert);
      res.status(201).json({
        message: `Notified Head of Duty Roster & superior hierarchy (${chain}).`,
        alert,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Lightweight real-time alert feed for supervisor notification banner & sound
router.get(
  '/alerts',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      // Server-side fallback: promote any expired POST_LIMIT_WARNING (> 2 mins) if officer is still outside limit
      const twoMinsAgo = new Date(Date.now() - 2 * 60 * 1000);
      const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
      const pendingWarnings = await AuditLog.find({
        action: 'POST_LIMIT_WARNING',
        createdAt: { $gte: thirtyMinsAgo, $lte: twoMinsAgo },
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();

      for (const warn of pendingWarnings) {
        const svc = warn.target_id;
        const pid = warn.changes?.personnel_id;
        const [alreadyEsc, latestAssign] = await Promise.all([
          AuditLog.findOne({
            action: 'DUTY_POST_ESCALATION',
            target_id: svc,
            createdAt: { $gte: warn.createdAt },
          }).lean(),
          pid
            ? DutyAssignment.findOne({ personnel_id: pid }).sort({ duty_date: -1, assignment_id: -1 }).lean()
            : null,
        ]);
        if (!alreadyEsc && (!latestAssign || latestAssign.within_station_limit === false)) {
          const rank = warn.actor_role || 'PC';
          const chain = ['PC', 'WPC'].includes(rank)
            ? 'HC-1, SI-1 (Head of Duty Roster), CPI-1'
            : rank === 'HC'
              ? 'ASI-1, SI-1 (Head of Duty Roster), CPI-1'
              : rank === 'ASI'
                ? 'SI-1 (Head of Duty Roster), CPI-1'
                : 'CPI-1, HRMS (SP)';
          await AuditLog.create({
            actor_id: svc,
            actor_role: rank,
            action: 'DUTY_POST_ESCALATION',
            target_collection: 'duty_assignments',
            target_id: svc,
            reason: `ALERT: ${svc} did not return to working area within 2 minutes of warning (${warn.changes?.distance_meters ?? '?'}m). Escalated to high authority: ${chain}.`,
            changes: {
              service_number: svc,
              presence_status: 'OUTSIDE_ASSIGNED_PLACE',
              distance_meters: warn.changes?.distance_meters ?? null,
              notified_hierarchy: chain,
              escalated_after_warning: true,
            },
          });
        }
      }

      const alerts = await AuditLog.find({
        action: { $in: ['DUTY_POST_ESCALATION', 'FLAG_REPLACEMENT_NEEDED', 'SOS_EMERGENCY_ALERT', 'FIELD_PATROL_REPORT'] },
      })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();
      res.json({ alerts });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Instant Server-Sent Events (SSE) stream for real-time supervisor alerts (zero polling lag)
router.get('/alerts/stream', (req, res) => {
  const token = String(req.query.token || '');
  if (!token) return res.status(401).end();
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(403).end();
  }
  const ALLOWED = ['HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'];
  if (!ALLOWED.includes(decoded.role)) {
    return res.status(403).end();
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(': connected\n\n');

  const onAlert = (alertDoc) => {
    try {
      res.write(`data: ${JSON.stringify(alertDoc)}\n\n`);
    } catch {}
  };
  alertBus.on('alert', onAlert);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {}
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    alertBus.off('alert', onAlert);
  });
});

// Live police worker location feed for HRMS Smart Duty Roster map
router.get(
  '/live-locations',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI', 'SI', 'ASI', 'HC'),
  async (req, res) => {
    try {
      const [station, beats, latestRoster, geoAssigns] = await Promise.all([
        PoliceStation.findOne({ station_id: 1 }).lean(),
        GeoBeat.find().lean(),
        require('../models').Roster.findOne().sort({ roster_id: -1 }).lean(),
        GeoAssignment.find({ status: { $in: ['ACTIVE', 'PUBLISHED'] } })
          .populate('beat_id', 'beat_name latitude longitude')
          .populate('personnel_id', 'service_number name')
          .lean(),
      ]);

      let dutyAssigns = [];
      if (latestRoster) {
        dutyAssigns = await DutyAssignment.find({
          roster_id: latestRoster._id,
          personnel_id: { $ne: null },
        })
          .populate('duty_role_id', 'duty_name location')
          .populate({
            path: 'personnel_id',
            select: 'service_number name rank_id',
            populate: { path: 'rank_id', select: 'abbreviation' },
          })
          .lean();
      }

      const POST_COORDS = [
        { match: 'court', lat: 13.9345, lng: 75.5732 },
        { match: 'women', lat: 13.9278, lng: 75.5642 },
        { match: 'akka', lat: 13.9278, lng: 75.5642 },
        { match: 'erss', lat: 13.9322, lng: 75.5615 },
        { match: 'beat 1', lat: 13.9365, lng: 75.5665 },
        { match: 'beat 3', lat: 13.9248, lng: 75.5718 },
        { match: 'gopala', lat: 13.9388, lng: 75.5585 },
        { match: 'malligenahalli', lat: 13.9388, lng: 75.5585 },
        { match: 'vip', lat: 13.9315, lng: 75.5762 },
        { match: 'bandobast', lat: 13.9315, lng: 75.5762 },
        { match: 'gate', lat: 13.9301, lng: 75.5684 },
        { match: 'cctns', lat: 13.9297, lng: 75.5678 },
        { match: 'summons', lat: 13.9292, lng: 75.5692 },
        { match: 'grievance', lat: 13.9306, lng: 75.5672 },
        { match: 'crime', lat: 13.9288, lng: 75.5668 },
      ];

      const rawWorkers = [];
      const seenKey = new Set();

      for (const a of dutyAssigns) {
        const locText = String(a.duty_location || a.duty_role_id?.location || a.duty_role_id?.duty_name || '').toLowerCase();
        const beat = beats.find((b) => locText.includes(String(b.beat_name || '').toLowerCase()));
        const postMatch = POST_COORDS.find((pc) => locText.includes(pc.match));
        const hasLiveGps = a.check_in_lat != null && a.check_in_lng != null;
        const baseLat = hasLiveGps ? a.check_in_lat : beat?.latitude || postMatch?.lat || 13.9299;
        const baseLng = hasLiveGps ? a.check_in_lng : beat?.longitude || postMatch?.lng || 75.5681;

        seenKey.add(`${a.personnel_id?.service_number}:${a.shift}`);
        rawWorkers.push({
          assignment_id: a._id,
          service_number: a.personnel_id?.service_number || '',
          name: a.personnel_id?.name || '',
          rank: a.personnel_id?.rank_id?.abbreviation || '',
          duty_name: a.duty_role_id?.duty_name || '-',
          shift: a.shift,
          duty_date: a.duty_date,
          assigned_location: a.duty_location || a.duty_role_id?.location || 'Vinobhanagara PS',
          has_live_gps: hasLiveGps,
          lat: baseLat,
          lng: baseLng,
          check_in_time: a.check_in_time || null,
          within_station_limit: a.within_station_limit ?? null,
          distance_meters: a.distance_meters ?? null,
        });
      }

      for (const g of geoAssigns) {
        if (!g.personnel_id) continue;
        const key = `${g.personnel_id.service_number}:${g.shift}`;
        if (seenKey.has(key)) continue;
        rawWorkers.push({
          assignment_id: g._id,
          service_number: g.personnel_id.service_number || g.service_number || '',
          name: g.personnel_id.name || g.officer_label || '',
          rank: g.designation || '',
          duty_name: g.duty_type || 'Geo Beat',
          shift: g.shift,
          duty_date: g.start_date,
          assigned_location: g.specific_location || g.beat_id?.beat_name || 'Beat',
          has_live_gps: false,
          lat: g.latitude || g.beat_id?.latitude || 13.9299,
          lng: g.longitude || g.beat_id?.longitude || 75.5681,
          check_in_time: null,
          within_station_limit: null,
          distance_meters: null,
        });
      }

      // Apply small deterministic spiral offset if multiple officers share identical coordinates
      const coordCount = new Map();
      const workers = rawWorkers.map((w) => {
        const cKey = `${Number(w.lat).toFixed(4)},${Number(w.lng).toFixed(4)}`;
        const count = coordCount.get(cKey) || 0;
        coordCount.set(cKey, count + 1);
        if (count === 0) return w;
        const angle = (count * 2 * Math.PI) / 8;
        const radius = 0.00035 * Math.ceil(count / 8);
        return {
          ...w,
          lat: Number((w.lat + Math.cos(angle) * radius).toFixed(6)),
          lng: Number((w.lng + Math.sin(angle) * radius).toFixed(6)),
        };
      });

      res.json({
        station: {
          station_name: station?.station_name || 'Vinobhanagara Police Station',
          latitude: 13.9299,
          longitude: 75.5681,
        },
        beats,
        workers,
        geoAssigns,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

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

async function validateAssignmentInput({ personnelId, beatId, shift, start, end, excludeAssignmentId = null }) {
  const officer = await Personnel.findById(personnelId).populate('rank_id');
  if (!officer || officer.employment_status !== 'ACTIVE') {
    return { error: 'Selected officer must exist and be ACTIVE.', status: 400 };
  }

  let beat = null;
  if (beatId) {
    beat = await GeoBeat.findById(beatId);
    if (!beat || beat.status !== 'ACTIVE') {
      return { error: 'Selected beat must exist and be ACTIVE.', status: 400 };
    }
  }

  const overlappingLeave = await Availability.findOne({
    personnel_id: officer._id,
    availability_type: { $in: UNAVAILABLE_TYPES },
    start_date: { $lte: end },
    end_date: { $gte: start },
  });
  if (overlappingLeave) {
    return {
      error: `${officer.service_number} is unavailable (${overlappingLeave.availability_type}) during the selected dates.`,
      status: 409,
    };
  }

  const conflictQuery = {
    personnel_id: officer._id,
    status: { $in: ['ACTIVE', 'PUBLISHED'] },
    shift,
    start_date: { $lte: end },
    end_date: { $gte: start },
  };
  if (excludeAssignmentId) {
    conflictQuery._id = { $ne: excludeAssignmentId };
  }

  const conflict = await GeoAssignment.findOne(conflictQuery).populate('beat_id', 'beat_name');
  if (conflict) {
    return {
      error: `Conflicting assignment: ${officer.service_number} is already assigned to ${conflict.beat_id?.beat_name || conflict.specific_location} on ${shift} shift.`,
      status: 409,
    };
  }

  return { officer, beat };
}

router.post(
  '/assignments',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const {
        stationId,
        beatId,
        personnelId,
        specific_location,
        latitude,
        longitude,
        shift,
        start_date,
        end_date,
        start_time,
        end_time,
        duty_type,
        reporting_officer,
        instructions,
        published,
      } = req.body;

      if (!personnelId || !specific_location || !shift || !start_date || !end_date || !duty_type) {
        return res.status(400).json({ error: 'Officer, location, shift, dates, and duty type are required.' });
      }

      const start = new Date(start_date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(end_date);
      end.setHours(23, 59, 59, 999);

      const validation = await validateAssignmentInput({ personnelId, beatId, shift, start, end });
      if (validation.error) {
        return res.status(validation.status).json({ error: validation.error });
      }

      const { officer, beat } = validation;
      const station = stationId ? await PoliceStation.findById(stationId) : await PoliceStation.findOne({ station_id: 1 });
      const rankAbbr = officer.rank_id?.abbreviation || 'PC';
      const isPublished = published !== undefined ? Boolean(published) : true;

      const lastGeo = await GeoAssignment.findOne().sort({ geo_assignment_id: -1 });
      const nextId = lastGeo ? lastGeo.geo_assignment_id + 1 : 1;

      const assignment = await GeoAssignment.create({
        geo_assignment_id: nextId,
        station_id: station ? station._id : null,
        beat_id: beat ? beat._id : null,
        personnel_id: officer._id,
        service_number: officer.service_number,
        officer_label: officer.name,
        designation: rankAbbr,
        specific_location: specific_location.trim(),
        latitude: latitude !== undefined ? Number(latitude) : beat ? beat.latitude : 13.9299,
        longitude: longitude !== undefined ? Number(longitude) : beat ? beat.longitude : 75.5681,
        shift,
        start_date: start,
        end_date: end,
        start_time: start_time || (shift === 'NIGHT' ? '20:00' : '08:00'),
        end_time: end_time || (shift === 'NIGHT' ? '08:00' : '20:00'),
        duty_type: duty_type.trim(),
        duty_category: beat?.duty_category || 'GEO_ALLOCATION',
        reporting_officer: reporting_officer || 'CPI-1 (CPI 1)',
        instructions: instructions || '',
        published: isPublished,
        status: isPublished ? 'PUBLISHED' : 'DRAFT',
        assigned_by: req.user.service_number,
      });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_PERSONNEL_ASSIGNED',
        target_collection: 'geo_assignments',
        target_id: String(assignment.geo_assignment_id),
        reason: `Assigned ${officer.service_number} (${rankAbbr}) to ${specific_location} (${duty_type}, ${shift}).`,
        changes: { service_number: officer.service_number, designation: rankAbbr, shift, published: isPublished },
      });

      emitOfficerNotify({
        personnelId: officer._id.toString(),
        serviceNumber: officer.service_number,
        type: 'DUTY_ASSIGNED',
        title: `Beat Duty Assigned: ${duty_type}`,
        detail: `${specific_location} (${shift} Shift) · Assigned by ${req.user.service_number}.`,
      });
      res.status(201).json(assignment);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.put(
  '/assignments/:id',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const existing = await GeoAssignment.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Assignment not found.' });

      const {
        beatId,
        personnelId,
        specific_location,
        latitude,
        longitude,
        shift,
        start_date,
        end_date,
        start_time,
        end_time,
        duty_type,
        reporting_officer,
        instructions,
        published,
      } = req.body;

      const targetPersonnelId = personnelId || existing.personnel_id;
      const targetShift = shift || existing.shift;
      const start = start_date ? new Date(start_date) : new Date(existing.start_date);
      start.setHours(0, 0, 0, 0);
      const end = end_date ? new Date(end_date) : new Date(existing.end_date);
      end.setHours(23, 59, 59, 999);

      const validation = await validateAssignmentInput({
        personnelId: targetPersonnelId,
        beatId: beatId !== undefined ? beatId : existing.beat_id,
        shift: targetShift,
        start,
        end,
        excludeAssignmentId: existing._id,
      });
      if (validation.error) {
        return res.status(validation.status).json({ error: validation.error });
      }

      const { officer, beat } = validation;
      existing.personnel_id = officer._id;
      existing.service_number = officer.service_number;
      existing.officer_label = officer.name;
      existing.designation = officer.rank_id?.abbreviation || existing.designation;
      if (beatId !== undefined) existing.beat_id = beat ? beat._id : null;
      if (specific_location) existing.specific_location = specific_location.trim();
      if (latitude !== undefined) existing.latitude = Number(latitude);
      if (longitude !== undefined) existing.longitude = Number(longitude);
      existing.shift = targetShift;
      existing.start_date = start;
      existing.end_date = end;
      if (start_time) existing.start_time = start_time;
      if (end_time) existing.end_time = end_time;
      if (duty_type) existing.duty_type = duty_type.trim();
      if (reporting_officer !== undefined) existing.reporting_officer = reporting_officer;
      if (instructions !== undefined) existing.instructions = instructions;
      if (published !== undefined) {
        existing.published = Boolean(published);
        existing.status = existing.published ? 'PUBLISHED' : 'DRAFT';
      }
      existing.updated_by = req.user.service_number;
      await existing.save();

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_ASSIGNMENT_UPDATED',
        target_collection: 'geo_assignments',
        target_id: String(existing.geo_assignment_id),
        reason: `Updated geo assignment #${existing.geo_assignment_id} (${existing.service_number} -> ${existing.specific_location}).`,
        changes: { service_number: existing.service_number, shift: existing.shift, status: existing.status },
      });

      res.json(existing);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.post(
  '/assignments/publish-all',
  authenticateToken,
  authorizeRoles('HRMS', 'SP', 'CPI', 'CSI'),
  async (req, res) => {
    try {
      const result = await GeoAssignment.updateMany(
        { status: { $in: ['DRAFT', 'ACTIVE'] } },
        { $set: { status: 'PUBLISHED', published: true, updated_by: req.user.service_number } }
      );

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'GEO_ROSTER_PUBLISHED',
        target_collection: 'geo_assignments',
        target_id: 'ALL',
        reason: `Published ${result.modifiedCount} geographical duty assignment(s) to personnel dashboards.`,
        changes: { published_count: result.modifiedCount },
      });

      res.json({ message: `Published ${result.modifiedCount} assignment(s).`, count: result.modifiedCount });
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
      assignment.updated_by = req.user.service_number;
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
