const {
  PoliceStation,
  Rank,
  Personnel,
  DutyRole,
  Roster,
  DutyAssignment,
  Availability,
  GeoAssignment,
  AuditLog,
} = require('../models');
const { UNAVAILABLE_TYPES } = require('./strengthService');

function startOfDay(dateInput) {
  const d = new Date(dateInput);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(dateInput) {
  const d = new Date(dateInput);
  d.setHours(23, 59, 59, 999);
  return d;
}

function getWeekBounds(dateInput) {
  const d = startOfDay(dateInput);
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const weekStart = new Date(d);
  weekStart.setDate(d.getDate() + diffToMonday);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  return { weekStart, weekEnd };
}

/**
 * Generates an explainable smart duty roster for Vinobhanagara Police Station
 * for the specified dutyDate.
 */
async function generateSmartRoster({ dutyDate = new Date(), actorId = 'HRMS-ADMIN', actorRole = 'HRMS' } = {}) {
  const station = await PoliceStation.findOne({ station_id: 1 });
  if (!station) {
    throw new Error('Vinobhanagara Police Station not found in database.');
  }

  const targetDate = startOfDay(dutyDate);
  const dayEnd = endOfDay(dutyDate);
  const { weekStart, weekEnd } = getWeekBounds(targetDate);

  const [ranks, personnelList, dutyRoles, overlappingAvailabilities, activeGeoAssignments] = await Promise.all([
    Rank.find(),
    Personnel.find({ station_id: station._id, employment_status: 'ACTIVE' }).populate('rank_id'),
    DutyRole.find().sort({ duty_role_id: 1 }),
    Availability.find({
      availability_type: { $in: UNAVAILABLE_TYPES },
      start_date: { $lte: dayEnd },
      end_date: { $gte: targetDate },
    }),
    GeoAssignment.find({
      status: 'ACTIVE',
      start_date: { $lte: dayEnd },
      end_date: { $gte: targetDate },
    }).populate('beat_id', 'beat_name'),
  ]);

  const unavailableMap = new Map();
  for (const av of overlappingAvailabilities) {
    unavailableMap.set(av.personnel_id.toString(), av.availability_type);
  }

  const geoAssignmentMap = new Map();
  for (const ga of activeGeoAssignments) {
    geoAssignmentMap.set(ga.personnel_id.toString(), ga);
  }

  // Create or replace roster for this date/week
  const lastRoster = await Roster.findOne().sort({ roster_id: -1 });
  const nextRosterId = lastRoster ? lastRoster.roster_id + 1 : 1;

  const roster = await Roster.create({
    roster_id: nextRosterId,
    station_id: station._id,
    week_start: weekStart,
    week_end: weekEnd,
    roster_status: 'PROPOSED',
  });

  // Track assignments made during this generation run to prevent double-booking
  const assignedShiftsByPersonnel = new Map(); // personnelId -> Set of shifts
  const assignedDayPersonnel = new Set(); // prevent assigning same officer twice on same day when alternatives exist

  const lastAssignment = await DutyAssignment.findOne().sort({ assignment_id: -1 });
  let nextAssignmentId = lastAssignment ? lastAssignment.assignment_id + 1 : 1;

  // Working copy of duty counts for fair distribution
  const dutyLoad = new Map();
  for (const p of personnelList) {
    dutyLoad.set(p._id.toString(), {
      total: p.total_duties || 0,
      night: p.night_duties || 0,
    });
  }

  const createdAssignments = [];

  for (const role of dutyRoles) {
    for (let slot = 0; slot < role.required_personnel; slot++) {
      const rankMatched = personnelList.filter(
        (p) => p.rank_id && p.rank_id.abbreviation === role.required_rank
      );

      const excludedReasons = [];
      const eligible = [];

      for (const candidate of rankMatched) {
        const pid = candidate._id.toString();

        if (role.requires_female && candidate.gender !== 'Female') {
          excludedReasons.push(`${candidate.service_number} (gender mismatch)`);
          continue;
        }

        if (unavailableMap.has(pid)) {
          excludedReasons.push(`${candidate.service_number} on ${unavailableMap.get(pid)}`);
          continue;
        }

        const geoAssigned = geoAssignmentMap.get(pid);
        if (geoAssigned && (geoAssigned.shift !== role.default_shift || geoAssigned.duty_type !== role.duty_name)) {
          excludedReasons.push(
            `${candidate.service_number} geo-assigned (${geoAssigned.beat_id?.beat_name || 'Beat'} ${geoAssigned.shift})`
          );
          continue;
        }

        const existingShifts = assignedShiftsByPersonnel.get(pid);
        if (existingShifts && (existingShifts.has(role.default_shift) || assignedDayPersonnel.has(pid))) {
          excludedReasons.push(`${candidate.service_number} already assigned`);
          continue;
        }

        eligible.push(candidate);
      }

      if (eligible.length === 0) {
        const reasonDetail =
          rankMatched.length === 0
            ? `No active personnel found for required rank ${role.required_rank}.`
            : `All ${rankMatched.length} ${role.required_rank} personnel unavailable or already assigned (${excludedReasons.join('; ')}).`;

        const unfilled = await DutyAssignment.create({
          assignment_id: nextAssignmentId++,
          roster_id: roster._id,
          personnel_id: null,
          duty_role_id: role._id,
          duty_date: targetDate,
          shift: role.default_shift,
          assignment_status: 'UNFILLED',
          allocation_reason: `UNFILLED: ${reasonDetail}`,
        });
        createdAssignments.push(unfilled);
        continue;
      }

      // Sort by lowest night_duties for NIGHT shift, or lowest total_duties for DAY/GENERAL
      eligible.sort((a, b) => {
        const loadA = dutyLoad.get(a._id.toString());
        const loadB = dutyLoad.get(b._id.toString());
        if (role.default_shift === 'NIGHT') {
          if (loadA.night !== loadB.night) return loadA.night - loadB.night;
          if (loadA.total !== loadB.total) return loadA.total - loadB.total;
        } else {
          if (loadA.total !== loadB.total) return loadA.total - loadB.total;
          if (loadA.night !== loadB.night) return loadA.night - loadB.night;
        }
        return a.personnel_id - b.personnel_id;
      });

      const chosen = eligible[0];
      const chosenId = chosen._id.toString();
      const chosenLoad = dutyLoad.get(chosenId);

      const metricText =
        role.default_shift === 'NIGHT'
          ? `lowest night duty count (${chosenLoad.night} night, ${chosenLoad.total} total)`
          : `lowest total duty count (${chosenLoad.total} total, ${chosenLoad.night} night)`;

      const exclusionSummary =
        excludedReasons.length > 0
          ? `Excluded ${excludedReasons.length}: ${excludedReasons.slice(0, 4).join(', ')}${excludedReasons.length > 4 ? '...' : ''}. `
          : 'All rank officers available. ';

      const femaleNote = role.requires_female ? 'Verified Female/WPC eligibility. ' : '';

      const allocationReason =
        `Selected ${chosen.service_number} (${chosen.name}) for ${role.duty_name} (${role.default_shift}): ` +
        `matched required rank ${role.required_rank}. ${femaleNote}${exclusionSummary}` +
        `Balanced workload via ${metricText} among ${eligible.length} eligible officer(s).`;

      const assignment = await DutyAssignment.create({
        assignment_id: nextAssignmentId++,
        roster_id: roster._id,
        personnel_id: chosen._id,
        duty_role_id: role._id,
        duty_date: targetDate,
        shift: role.default_shift,
        assignment_status: 'ASSIGNED',
        allocation_reason: allocationReason,
      });

      createdAssignments.push(assignment);

      if (!assignedShiftsByPersonnel.has(chosenId)) {
        assignedShiftsByPersonnel.set(chosenId, new Set());
      }
      assignedShiftsByPersonnel.get(chosenId).add(role.default_shift);
      assignedDayPersonnel.add(chosenId);

      chosenLoad.total += 1;
      if (role.default_shift === 'NIGHT') {
        chosenLoad.night += 1;
      }
    }
  }

  await AuditLog.create({
    actor_id: actorId,
    actor_role: actorRole,
    action: 'GENERATE_SMART_ROSTER',
    target_collection: 'rosters',
    target_id: String(roster.roster_id),
    reason: `Generated explainable duty roster for ${targetDate.toISOString().slice(0, 10)} (${createdAssignments.length} slots).`,
    changes: {
      roster_id: roster.roster_id,
      duty_date: targetDate.toISOString().slice(0, 10),
      total_slots: createdAssignments.length,
      unfilled_slots: createdAssignments.filter((a) => a.assignment_status === 'UNFILLED').length,
    },
  });

  return roster;
}

module.exports = {
  generateSmartRoster,
};
