const express = require('express');
const {
  SpecialEvent,
  Personnel,
  Availability,
  LeaveRequest,
  Attendance,
  AuditLog,
} = require('../models');
const { UNAVAILABLE_TYPES } = require('../services/strengthService');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

function normalizeLocationKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function getDateKeyAndBounds(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const key = d.toISOString().slice(0, 10);
  return {
    key,
    start: new Date(`${key}T00:00:00.000Z`),
    end: new Date(`${key}T23:59:59.999Z`),
  };
}

function shiftsOverlap(shiftA, shiftB) {
  if (shiftA === 'FULL_DAY' || shiftB === 'FULL_DAY') return true;
  return shiftA === shiftB;
}

function defaultRoleLabel(rank) {
  if (rank === 'CPI' || rank === 'CSI') return 'Event Overall In-Charge';
  if (rank === 'SI') return 'Event Sector In-Charge';
  if (rank === 'ASI') return 'Team Supervisor';
  if (rank === 'HC') return 'Unit Lead / Crowd Control';
  if (rank === 'WPC') return 'Women Safety / Helpdesk';
  return 'Bandobast / Field Duty';
}

async function buildAllocationContext(locationKey, dateKey, start, end, shift) {
  const [
    personnelList,
    unavailDocs,
    approvedLeaves,
    absentAtts,
    pastLocationEvents,
    sameDayEvents,
    allActiveEvents,
  ] = await Promise.all([
    Personnel.find({ employment_status: 'ACTIVE', account_status: { $ne: 'INACTIVE' } })
      .populate('rank_id', 'abbreviation rank_name hierarchy_level')
      .sort({ personnel_id: 1 })
      .lean(),
    Availability.find({
      availability_type: { $in: UNAVAILABLE_TYPES },
      start_date: { $lte: end },
      end_date: { $gte: start },
    }).lean(),
    LeaveRequest.find({
      approval_status: 'APPROVED',
      start_date: { $lte: end },
      end_date: { $gte: start },
    }).lean(),
    Attendance.find({
      $or: [{ date_key: dateKey }, { duty_date: { $gte: start, $lte: end } }],
      status: { $in: ['ABSENT', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING'] },
    }).lean(),
    locationKey
      ? SpecialEvent.find({
          location_key: locationKey,
          status: { $ne: 'CANCELLED' },
        }).lean()
      : Promise.resolve([]),
    SpecialEvent.find({
      date_key: dateKey,
      status: { $ne: 'CANCELLED' },
    }).lean(),
    SpecialEvent.find({ status: { $ne: 'CANCELLED' } }).lean(),
  ]);

  const unavailReason = new Map();
  for (const u of unavailDocs) unavailReason.set(u.personnel_id.toString(), u.availability_type);
  for (const lv of approvedLeaves) unavailReason.set(lv.personnel_id.toString(), `LEAVE (${lv.leave_type})`);
  for (const a of absentAtts) unavailReason.set(a.personnel_id.toString(), `ATTENDANCE (${a.status})`);

  for (const ev of sameDayEvents) {
    if (!shiftsOverlap(ev.shift, shift)) continue;
    for (const a of ev.assignments || []) {
      if (a.status === 'ASSIGNED' && a.personnel_id) {
        unavailReason.set(
          a.personnel_id.toString(),
          `Already on "${ev.event_name}" at ${ev.location_name} (${ev.shift})`
        );
      }
    }
  }

  const locationCountMap = new Map();
  const lastLocationDateMap = new Map();
  for (const ev of pastLocationEvents) {
    for (const a of ev.assignments || []) {
      if (a.status === 'ASSIGNED' && a.personnel_id) {
        const pid = a.personnel_id.toString();
        locationCountMap.set(pid, (locationCountMap.get(pid) || 0) + 1);
        const prevDate = lastLocationDateMap.get(pid);
        if (!prevDate || ev.date_key > prevDate) lastLocationDateMap.set(pid, ev.date_key);
      }
    }
  }

  const totalSpecialMap = new Map();
  for (const ev of allActiveEvents) {
    for (const a of ev.assignments || []) {
      if (a.status === 'ASSIGNED' && a.personnel_id) {
        const pid = a.personnel_id.toString();
        totalSpecialMap.set(pid, (totalSpecialMap.get(pid) || 0) + 1);
      }
    }
  }

  return {
    personnelList,
    unavailReason,
    locationCountMap,
    lastLocationDateMap,
    totalSpecialMap,
  };
}

// 1. List Special Occasion Events (strict per-person visibility!)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const role = String(req.user.role || '').toUpperCase();
    const isAdminOrSho = ['CSI', 'CPI', 'HRMS', 'SP'].includes(role);

    const events = await SpecialEvent.find({ status: { $ne: 'CANCELLED' } })
      .sort({ event_date: -1, event_id: -1 })
      .lean();

    if (isAdminOrSho) {
      return res.json({ scope: 'ALL', events });
    }

    // Individual officer (SI, ASI, HC, PC, WPC): only see events & rows assigned to them
    const myEvents = [];
    for (const ev of events) {
      if (ev.status !== 'PUBLISHED') continue;
      const myRows = (ev.assignments || []).filter(
        (a) => a.personnel_id && String(a.personnel_id) === String(req.user.id)
      );
      if (myRows.length > 0) {
        myEvents.push({
          ...ev,
          assignments: myRows,
          rank_requirements: [],
        });
      }
    }

    res.json({ scope: 'SELF', events: myEvents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Preview candidates & location repeat history for SHO before assigning
router.get(
  '/location-candidates',
  authenticateToken,
  authorizeRoles('CSI', 'CPI'),
  async (req, res) => {
    try {
      const locationKey = normalizeLocationKey(req.query.location);
      const { key, start, end } = getDateKeyAndBounds(req.query.date);
      const shift = ['DAY', 'NIGHT', 'FULL_DAY'].includes(req.query.shift) ? req.query.shift : 'DAY';

      const ctx = await buildAllocationContext(locationKey, key, start, end, shift);

      const candidates = ctx.personnelList.map((p) => {
        const pid = p._id.toString();
        const reason = ctx.unavailReason.get(pid) || null;
        const timesAtLocation = ctx.locationCountMap.get(pid) || 0;
        return {
          _id: p._id,
          service_number: p.service_number,
          name: p.name,
          rank: p.rank_id?.abbreviation || '',
          gender: p.gender,
          available: !reason,
          unavailable_reason: reason,
          previously_at_location: timesAtLocation > 0,
          times_at_location: timesAtLocation,
          last_at_location: ctx.lastLocationDateMap.get(pid) || null,
          total_special_events: ctx.totalSpecialMap.get(pid) || 0,
          total_duties: p.total_duties || 0,
        };
      });

      const knownLocations = await SpecialEvent.distinct('location_name', {
        status: { $ne: 'CANCELLED' },
      });

      res.json({
        location: req.query.location || '',
        date_key: key,
        shift,
        knownLocations,
        candidates,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 3. Create Special Occasion Event & Allocate Multi-Rank Team (SHO ONLY)
router.post(
  '/',
  authenticateToken,
  authorizeRoles('CSI', 'CPI'),
  async (req, res) => {
    try {
      const {
        event_name,
        location_name,
        event_date,
        shift = 'DAY',
        start_time = '08:00',
        end_time = '20:00',
        remarks = '',
        mode = 'AUTO',
        rank_requirements = [],
        manual_personnel_ids = [],
        allow_repeat_override = false,
        override_reason = '',
        allow_cycle_reset = false,
        status = 'PUBLISHED',
      } = req.body;

      const cleanEvent = String(event_name || '').trim();
      const cleanLocation = String(location_name || '').trim();
      if (!cleanEvent || !cleanLocation) {
        return res.status(400).json({ error: 'Event name and specific place/location are required.' });
      }
      if (!['DAY', 'NIGHT', 'FULL_DAY'].includes(shift)) {
        return res.status(400).json({ error: 'Shift must be DAY, NIGHT, or FULL_DAY.' });
      }

      const locationKey = normalizeLocationKey(cleanLocation);
      const { key: dateKey, start, end } = getDateKeyAndBounds(event_date);
      const ctx = await buildAllocationContext(locationKey, dateKey, start, end, shift);

      const finalAssignments = [];
      const normalizedReqs = [];
      const chosenRunIds = new Set();

      if (mode === 'MANUAL') {
        const ids = Array.isArray(manual_personnel_ids) ? [...new Set(manual_personnel_ids.map(String))] : [];
        if (ids.length === 0) {
          return res.status(400).json({ error: 'Select at least one officer for manual allocation.' });
        }

        const repeatConflicts = [];
        const unavailConflicts = [];
        const selectedOfficers = [];

        for (const id of ids) {
          const officer = ctx.personnelList.find((p) => p._id.toString() === id);
          if (!officer) continue;
          const reason = ctx.unavailReason.get(id);
          if (reason) unavailConflicts.push(`${officer.service_number} (${reason})`);
          const times = ctx.locationCountMap.get(id) || 0;
          if (times > 0) {
            repeatConflicts.push(`${officer.service_number} (already assigned ${times}x to ${cleanLocation})`);
          }
          selectedOfficers.push(officer);
        }

        if (unavailConflicts.length > 0) {
          return res.status(409).json({
            error: `Cannot assign unavailable officer(s): ${unavailConflicts.join(', ')}.`,
          });
        }
        if (repeatConflicts.length > 0 && !allow_repeat_override) {
          return res.status(409).json({
            error: `Equal-location rule: ${repeatConflicts.join(', ')}. Select different officers or enable Repeat Override with a reason.`,
          });
        }
        if (repeatConflicts.length > 0 && allow_repeat_override && String(override_reason).trim().length < 5) {
          return res.status(400).json({
            error: 'Provide an override reason (min 5 characters) when repeating an officer at the same place.',
          });
        }

        const rankCounts = new Map();
        for (const o of selectedOfficers) {
          const rk = o.rank_id?.abbreviation || 'PC';
          rankCounts.set(rk, (rankCounts.get(rk) || 0) + 1);
          const times = ctx.locationCountMap.get(o._id.toString()) || 0;
          finalAssignments.push({
            personnel_id: o._id,
            service_number: o.service_number,
            officer_name: o.name,
            rank: rk,
            assigned_role: defaultRoleLabel(rk),
            status: 'ASSIGNED',
            allocation_mode: 'MANUAL',
            location_repeat_override: times > 0,
            allocation_reason:
              times > 0
                ? `MANUAL OVERRIDE by ${req.user.service_number}: previously at "${cleanLocation}" (${times}x). Reason: ${String(override_reason).trim()}`
                : `Manually assigned by SHO (${req.user.service_number}) — first time at "${cleanLocation}".`,
          });
        }
        for (const [rank, required] of rankCounts.entries()) {
          normalizedReqs.push({ rank, required });
        }
      } else {
        // AUTO mode: smart multi-rank allocation avoiding repeat places
        const reqs = Array.isArray(rank_requirements) ? rank_requirements : [];
        const activeReqs = reqs
          .map((r) => ({ rank: String(r.rank || '').toUpperCase().trim(), required: Number(r.required) || 0 }))
          .filter((r) => r.rank && r.required > 0);

        if (activeReqs.length === 0) {
          return res.status(400).json({ error: 'Enter at least one required rank count (e.g., SI: 1, HC: 2, PC: 4).' });
        }

        for (const reqItem of activeReqs) {
          normalizedReqs.push(reqItem);
          const rankPool = ctx.personnelList.filter((p) => p.rank_id?.abbreviation === reqItem.rank);

          for (let slot = 0; slot < reqItem.required; slot++) {
            const excludedUnavail = [];
            const excludedRepeat = [];
            const freshEligible = [];
            const repeatEligible = [];

            for (const cand of rankPool) {
              const pid = cand._id.toString();
              if (chosenRunIds.has(pid)) continue;
              const uReason = ctx.unavailReason.get(pid);
              if (uReason) {
                excludedUnavail.push(`${cand.service_number} (${uReason})`);
                continue;
              }
              const times = ctx.locationCountMap.get(pid) || 0;
              if (times > 0) {
                excludedRepeat.push(`${cand.service_number} (${times}x at place)`);
                repeatEligible.push(cand);
              } else {
                freshEligible.push(cand);
              }
            }

            let poolToPick = freshEligible;
            let usedCycleReset = false;

            if (poolToPick.length === 0 && allow_cycle_reset && repeatEligible.length > 0) {
              poolToPick = repeatEligible;
              usedCycleReset = true;
            }

            if (poolToPick.length === 0) {
              const detail =
                rankPool.length === 0
                  ? `No active ${reqItem.rank} officers found.`
                  : excludedRepeat.length > 0
                    ? `All available ${reqItem.rank} officer(s) were already deployed to "${cleanLocation}" (${excludedRepeat.slice(0, 4).join(', ')}). Enable Repeat Cycle Override to rotate least-assigned.`
                    : `No available ${reqItem.rank} officer(s) left (${excludedUnavail.slice(0, 4).join(', ')}).`;

              finalAssignments.push({
                personnel_id: null,
                service_number: '',
                officer_name: '',
                rank: reqItem.rank,
                assigned_role: defaultRoleLabel(reqItem.rank),
                status: 'UNFILLED',
                allocation_mode: 'AUTO',
                location_repeat_override: false,
                allocation_reason: `UNFILLED: ${detail}`,
              });
              continue;
            }

            poolToPick.sort((a, b) => {
              const pidA = a._id.toString();
              const pidB = b._id.toString();
              const locA = ctx.locationCountMap.get(pidA) || 0;
              const locB = ctx.locationCountMap.get(pidB) || 0;
              if (locA !== locB) return locA - locB;

              const spA = ctx.totalSpecialMap.get(pidA) || 0;
              const spB = ctx.totalSpecialMap.get(pidB) || 0;
              if (spA !== spB) return spA - spB;

              return (a.total_duties || 0) - (b.total_duties || 0);
            });

            const chosen = poolToPick[0];
            const chosenId = chosen._id.toString();
            chosenRunIds.add(chosenId);

            const locCount = ctx.locationCountMap.get(chosenId) || 0;
            const totalSp = ctx.totalSpecialMap.get(chosenId) || 0;
            const reasonParts = [
              usedCycleReset
                ? `Cycle reset (all unvisited ${reqItem.rank} used): ${chosen.service_number} has lowest visits (${locCount}x) to "${cleanLocation}".`
                : `First time assigned to "${cleanLocation}" (equal location rotation).`,
              `Balanced workload (${totalSp} prior special events, ${chosen.total_duties || 0} total duties).`,
            ];
            if (excludedRepeat.length > 0) {
              reasonParts.push(`Skipped ${excludedRepeat.length} previously assigned to this place.`);
            }
            if (excludedUnavail.length > 0) {
              reasonParts.push(`Skipped ${excludedUnavail.length} unavailable.`);
            }

            finalAssignments.push({
              personnel_id: chosen._id,
              service_number: chosen.service_number,
              officer_name: chosen.name,
              rank: reqItem.rank,
              assigned_role: defaultRoleLabel(reqItem.rank),
              status: 'ASSIGNED',
              allocation_mode: 'AUTO',
              location_repeat_override: usedCycleReset,
              allocation_reason: reasonParts.join(' '),
            });
          }
        }
      }

      const lastEvent = await SpecialEvent.findOne().sort({ event_id: -1 });
      const nextEventId = lastEvent ? lastEvent.event_id + 1 : 1;

      const created = await SpecialEvent.create({
        event_id: nextEventId,
        event_name: cleanEvent,
        location_name: cleanLocation,
        location_key: locationKey,
        event_date: start,
        date_key: dateKey,
        shift,
        start_time,
        end_time,
        remarks: String(remarks || '').trim(),
        created_by: req.user.service_number,
        status: ['PLANNED', 'PUBLISHED'].includes(status) ? status : 'PUBLISHED',
        rank_requirements: normalizedReqs,
        assignments: finalAssignments,
      });

      const assignedCount = finalAssignments.filter((a) => a.status === 'ASSIGNED').length;
      const unfilledCount = finalAssignments.filter((a) => a.status === 'UNFILLED').length;

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: 'CREATE_SPECIAL_EVENT',
        target_collection: 'special_events',
        target_id: String(created.event_id),
        reason: `Created special occasion "${cleanEvent}" at ${cleanLocation} on ${dateKey} (${shift}) — ${assignedCount} assigned, ${unfilledCount} unfilled.`,
        changes: {
          event_name: cleanEvent,
          location_name: cleanLocation,
          mode,
          assigned: assignedCount,
          unfilled: unfilledCount,
          override_reason: override_reason || '',
        },
      });

      res.status(201).json({ event: created });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// 4. Update status (Publish / Cancel) — SHO ONLY
router.patch(
  '/:id/status',
  authenticateToken,
  authorizeRoles('CSI', 'CPI'),
  async (req, res) => {
    try {
      const { status } = req.body;
      if (!['PLANNED', 'PUBLISHED', 'CANCELLED'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status.' });
      }
      const ev = await SpecialEvent.findByIdAndUpdate(req.params.id, { status }, { new: true });
      if (!ev) return res.status(404).json({ error: 'Special event not found.' });

      await AuditLog.create({
        actor_id: req.user.service_number,
        actor_role: req.user.role,
        action: `SPECIAL_EVENT_${status}`,
        target_collection: 'special_events',
        target_id: String(ev.event_id),
        reason: `Marked special event "${ev.event_name}" at ${ev.location_name} as ${status}.`,
        changes: { status },
      });

      res.json({ event: ev });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
