const {
  PoliceStation,
  Rank,
  Personnel,
  DutyRole,
  Roster,
  DutyAssignment,
  Availability,
  LeaveRequest,
  GeoBeat,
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
  const weekStart = new Date(d);
  weekStart.setDate(d.getDate() - day);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  return { weekStart, weekEnd };
}

function getIsoWeekNumber(dateInput) {
  const d = new Date(Date.UTC(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function getEligibleRanksForRole(role) {
  const dn = String(role.duty_name || '').toLowerCase();
  if (dn.includes('night sho')) return ['HC'];
  if (dn.includes('night sentry')) return ['PC'];
  if (dn.includes('night beat')) return ['PC'];
  if (dn.includes('erss')) return ['HC', 'PC'];
  if (dn.includes('akka')) return ['ASI', 'WPC', 'PC'];
  if (dn.includes('g/m') || dn.includes('gm beat') || dn.includes('good morning')) return ['PC', 'HC'];
  return [role.required_rank];
}

function enumerateDates(startDate, endDate) {
  const dates = [];
  const cur = startOfDay(startDate);
  const last = startOfDay(endDate);
  // Cap at 31 days to keep generation responsive
  for (let i = 0; i < 31 && cur <= last; i++) {
    dates.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

/**
 * Generates an explainable smart duty roster for Daily, Weekly, Monthly, or Custom ranges
 * with availability checks, conflict detection, workload balancing, and geo integration.
 */
async function generateSmartRoster({
  dutyDate = new Date(),
  rosterType = 'DAILY',
  startDate = null,
  endDate = null,
  stationName = 'Vinobhanagara Police Station',
  shifts = null,
  dutyRoleIds = null,
  geoBeatIds = null,
  rules = {},
  actorId = 'HRMS-ADMIN',
  actorRole = 'HRMS',
} = {}) {
  const station = await PoliceStation.findOne({ station_id: 1 });
  if (!station) {
    throw new Error('Vinobhanagara Police Station not found in database.');
  }

  const normalizedType = ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'].includes(String(rosterType).toUpperCase())
    ? String(rosterType).toUpperCase()
    : 'DAILY';

  const baseStart = startOfDay(startDate || dutyDate);
  let baseEnd;
  if (endDate) {
    baseEnd = endOfDay(endDate);
  } else if (normalizedType === 'WEEKLY') {
    baseEnd = new Date(baseStart);
    baseEnd.setDate(baseStart.getDate() + 6);
    baseEnd = endOfDay(baseEnd);
  } else if (normalizedType === 'MONTHLY') {
    baseEnd = new Date(baseStart);
    baseEnd.setDate(baseStart.getDate() + 29);
    baseEnd = endOfDay(baseEnd);
  } else {
    baseEnd = endOfDay(baseStart);
  }

  if (baseEnd < baseStart) {
    throw new Error('Roster End Date cannot be earlier than Start Date.');
  }

  const dateList = enumerateDates(baseStart, baseEnd);
  const { weekStart, weekEnd } = getWeekBounds(baseStart);
  const prevWeekStart = new Date(weekStart);
  prevWeekStart.setDate(weekStart.getDate() - 7);
  const prevMonthStart = new Date(baseStart.getFullYear(), baseStart.getMonth() - 1, 1);

  const allocRules = {
    balanceWorkload: rules.balanceWorkload !== false,
    avoidConsecutiveNight: rules.avoidConsecutiveNight !== false,
    respectLeaves: rules.respectLeaves !== false,
    respectTraining: rules.respectTraining !== false,
    respectGeo: rules.respectGeo !== false,
    maxConsecutiveShifts: Number(rules.maxConsecutiveShifts) || 2,
  };

  const roleQuery = {};
  if (Array.isArray(dutyRoleIds) && dutyRoleIds.length > 0) {
    roleQuery._id = { $in: dutyRoleIds };
  }
  if (Array.isArray(shifts) && shifts.length > 0) {
    roleQuery.default_shift = { $in: shifts };
  }

  const [
    personnelList,
    dutyRoles,
    overlappingAvailabilities,
    approvedLeaves,
    activeGeoAssignments,
    geoBeats,
    recentAssignments,
    existingRangeAssignments,
  ] = await Promise.all([
    Personnel.find({
      station_id: station._id,
      employment_status: 'ACTIVE',
      account_status: { $ne: 'INACTIVE' },
    }).populate('rank_id'),
    DutyRole.find(roleQuery).sort({ duty_role_id: 1 }),
    Availability.find({
      availability_type: { $in: UNAVAILABLE_TYPES },
      start_date: { $lte: baseEnd },
      end_date: { $gte: baseStart },
    }),
    LeaveRequest.find({
      approval_status: 'APPROVED',
      start_date: { $lte: baseEnd },
      end_date: { $gte: baseStart },
    }),
    GeoAssignment.find({
      status: 'ACTIVE',
      start_date: { $lte: baseEnd },
      end_date: { $gte: baseStart },
    }).populate('beat_id', 'beat_name latitude longitude'),
    GeoBeat.find(
      Array.isArray(geoBeatIds) && geoBeatIds.length > 0 ? { _id: { $in: geoBeatIds } } : {}
    ).lean(),
    DutyAssignment.find({
      duty_date: { $gte: prevMonthStart, $lt: baseStart },
      assignment_status: { $in: ['PROPOSED', 'ASSIGNED', 'APPROVED', 'OVERRIDDEN'] },
      personnel_id: { $ne: null },
    }).populate('duty_role_id', 'duty_name'),
    DutyAssignment.find({
      duty_date: { $gte: baseStart, $lte: baseEnd },
      assignment_status: { $in: ['ASSIGNED', 'APPROVED', 'OVERRIDDEN'] },
      personnel_id: { $ne: null },
    }).lean(),
  ]);

  if (dutyRoles.length === 0) {
    throw new Error('No matching Station Duty Requirements found for the selected filters.');
  }

  // Historical rotation sets (tracks previous cycle so next cycle picks unassigned officers)
  const prevWeekErssSet = new Set();
  const prevWeekNightShoSet = new Set();
  const prevWeekNightShiftSet = new Set();
  const prevMonthAkkaSet = new Set();
  const prevCycleByDuty = new Map(); // duty_name_lower -> Set of personnelIds assigned in previous cycle
  const currentWeekNightSentrySet = new Set();
  const currentWeekNightBeatSet = new Set();
  const lastNightDutyByPersonnel = new Map();
  const curMonthStart = new Date(baseStart.getFullYear(), baseStart.getMonth(), 1);

  const avgTotalDuties =
    personnelList.length > 0
      ? personnelList.reduce((acc, p) => acc + (p.total_duties || 0), 0) / personnelList.length
      : 0;

  const prev7DaysStart = new Date(baseStart);
  prev7DaysStart.setDate(baseStart.getDate() - 7);

  for (const ra of recentAssignments) {
    const pid = ra.personnel_id.toString();
    const dn = String(ra.duty_role_id?.duty_name || '').toLowerCase();
    const rDate = startOfDay(ra.duty_date);

    if ((rDate >= prevWeekStart && rDate < weekStart) || (rDate >= prev7DaysStart && rDate < baseStart)) {
      if (ra.shift === 'NIGHT') prevWeekNightShiftSet.add(pid);
      if (dn.includes('erss')) prevWeekErssSet.add(pid);
      if (dn.includes('night sho')) prevWeekNightShoSet.add(pid);
      if (!prevCycleByDuty.has(dn)) prevCycleByDuty.set(dn, new Set());
      prevCycleByDuty.get(dn).add(pid);
    }
    if (rDate >= weekStart && rDate <= weekEnd) {
      if (dn.includes('night sentry')) currentWeekNightSentrySet.add(pid);
      if (dn.includes('night beat')) currentWeekNightBeatSet.add(pid);
    }
    if (dn.includes('akka') && rDate < curMonthStart) {
      prevMonthAkkaSet.add(pid);
    } else if (dn.includes('akka') && recentAssignments.length > 0 && prevMonthAkkaSet.size === 0) {
      prevMonthAkkaSet.add(pid);
    }

    if (ra.shift === 'NIGHT') {
      const prev = lastNightDutyByPersonnel.get(pid);
      if (!prev || rDate > prev) lastNightDutyByPersonnel.set(pid, rDate);
    }
  }

  // Existing published/assigned shifts per day to prevent overlapping assignments
  const existingByDatePersonnel = new Map();
  for (const ea of existingRangeAssignments) {
    const key = `${startOfDay(ea.duty_date).toISOString().slice(0, 10)}:${ea.personnel_id.toString()}`;
    if (!existingByDatePersonnel.has(key)) existingByDatePersonnel.set(key, new Set());
    existingByDatePersonnel.get(key).add(ea.shift);
  }

  const lastRoster = await Roster.findOne().sort({ roster_id: -1 });
  const nextRosterId = lastRoster ? lastRoster.roster_id + 1 : 1;

  const roster = await Roster.create({
    roster_id: nextRosterId,
    station_id: station._id,
    station_name: stationName || station.station_name,
    roster_type: normalizedType,
    week_start: baseStart,
    week_end: baseEnd,
    roster_status: 'GENERATED',
    generated_by: actorId,
    allocation_rules: allocRules,
  });

  const lastAssignment = await DutyAssignment.findOne().sort({ assignment_id: -1 });
  let nextAssignmentId = lastAssignment ? lastAssignment.assignment_id + 1 : 1;

  const dutyLoad = new Map();
  const consecutiveShiftCount = new Map();
  const thisWeekNightCohort = new Set();
  for (const p of personnelList) {
    dutyLoad.set(p._id.toString(), {
      total: p.total_duties || 0,
      night: p.night_duties || 0,
    });
    consecutiveShiftCount.set(p._id.toString(), 0);
  }

  const conflicts = [];
  const createdAssignments = [];

  for (const targetDate of dateList) {
    const dayStart = startOfDay(targetDate);
    const dayEnd = endOfDay(targetDate);
    const dayKey = dayStart.toISOString().slice(0, 10);
    const yesterday = new Date(dayStart);
    yesterday.setDate(dayStart.getDate() - 1);

    // Build day-specific unavailability map
    const unavailableMap = new Map();
    for (const av of overlappingAvailabilities) {
      if (av.start_date <= dayEnd && av.end_date >= dayStart) {
        if (!allocRules.respectTraining && av.availability_type === 'TRAINING') continue;
        if (!allocRules.respectLeaves && ['CL', 'LEAVE', 'COM_LEAVE'].includes(av.availability_type)) continue;
        unavailableMap.set(av.personnel_id.toString(), av.availability_type);
      }
    }
    if (allocRules.respectLeaves) {
      for (const lv of approvedLeaves) {
        if (lv.start_date <= dayEnd && lv.end_date >= dayStart) {
          unavailableMap.set(lv.personnel_id.toString(), lv.leave_type);
        }
      }
    }

    const geoAssignmentMap = new Map();
    if (allocRules.respectGeo) {
      for (const ga of activeGeoAssignments) {
        if (ga.start_date <= dayEnd && ga.end_date >= dayStart) {
          geoAssignmentMap.set(ga.personnel_id.toString(), ga);
        }
      }
    }

    const assignedShiftsToday = new Map();
    const assignedDayPersonnel = new Set();
    const assignedNightSentryToday = new Set();
    const assignedNightBeatToday = new Set();
    const weekNum = getIsoWeekNumber(dayStart);

    // Process NIGHT roles before DAY roles in WEEKLY mode so Week-1 Night officers
    // are kept free for DAY shift instead of being forced back onto NIGHT
    const orderedDutyRoles =
      normalizedType === 'WEEKLY'
        ? [...dutyRoles].sort((a, b) => {
            const rankShift = (s) => (s === 'NIGHT' ? 0 : s === 'GENERAL' ? 1 : 2);
            return rankShift(a.default_shift) - rankShift(b.default_shift);
          })
        : dutyRoles;

    for (const role of orderedDutyRoles) {
      const dn = String(role.duty_name || '').toLowerCase();
      const eligibleRanks = getEligibleRanksForRole(role);
      const requiresFemaleRole = role.requires_female || dn.includes('akka');

      // Match geographical beat if applicable
      const matchedBeat =
        geoBeats.find((b) => dn.includes(String(b.beat_name || '').toLowerCase())) ||
        geoBeats.find((b) => b.category === role.duty_category) ||
        null;
      const dutyLocation = matchedBeat
        ? `${matchedBeat.beat_name} (${role.location || stationName})`
        : role.location || stationName;
      const geoCoords = matchedBeat && matchedBeat.latitude && matchedBeat.longitude
        ? `${matchedBeat.latitude}, ${matchedBeat.longitude}`
        : '';
      const reportingPoint = role.reporting_point || 'Station House Desk';

      const slotCount = dn.includes('akka') ? Math.max(4, role.required_personnel) : role.required_personnel;
      for (let slot = 0; slot < slotCount; slot++) {
        const rankMatched = personnelList.filter(
          (p) => p.rank_id && eligibleRanks.includes(p.rank_id.abbreviation)
        );

        const excludedReasons = [];
        const eligible = [];
        let leaveCount = 0;
        let trainingCount = 0;

        for (const candidate of rankMatched) {
          const pid = candidate._id.toString();

          if (requiresFemaleRole && candidate.gender !== 'Female') {
            excludedReasons.push(`${candidate.service_number} (gender mismatch)`);
            continue;
          }

          if (unavailableMap.has(pid)) {
            const avType = unavailableMap.get(pid);
            if (avType === 'TRAINING') trainingCount++;
            else leaveCount++;
            excludedReasons.push(
              avType === 'OOD'
                ? `${candidate.service_number} excluded (on SPL/OOD)`
                : `${candidate.service_number} on ${avType}`
            );
            continue;
          }

          if (dn.includes('night sentry') && (assignedNightBeatToday.has(pid) || currentWeekNightBeatSet.has(pid))) {
            excludedReasons.push(`${candidate.service_number} on Night Beat (Sentry/Beat separation)`);
            continue;
          }
          if (dn.includes('night beat') && (assignedNightSentryToday.has(pid) || currentWeekNightSentrySet.has(pid))) {
            excludedReasons.push(`${candidate.service_number} on Night Sentry (Sentry/Beat separation)`);
            continue;
          }

          const geoAssigned = geoAssignmentMap.get(pid);
          if (geoAssigned && (geoAssigned.shift !== role.default_shift || geoAssigned.duty_type !== role.duty_name)) {
            excludedReasons.push(
              `${candidate.service_number} geo-assigned (${geoAssigned.beat_id?.beat_name || 'Beat'} ${geoAssigned.shift})`
            );
            continue;
          }

          const existingToday = existingByDatePersonnel.get(`${dayKey}:${pid}`);
          if (existingToday && existingToday.has(role.default_shift)) {
            excludedReasons.push(`${candidate.service_number} already has ${role.default_shift} assignment`);
            continue;
          }

          const runShifts = assignedShiftsToday.get(pid);
          if (runShifts && (runShifts.has(role.default_shift) || assignedDayPersonnel.has(pid))) {
            excludedReasons.push(`${candidate.service_number} already assigned on ${dayKey}`);
            continue;
          }

          eligible.push(candidate);
        }

        // Strictly prevent Week-1 Night Shift officers from getting Night Shift again in Week 2
        // (whenever at least one non-night-week officer is available; Week-1 night officers are rotated to DAY)
        if (role.default_shift === 'NIGHT' && eligible.length > 0) {
          const freshCandidates = eligible.filter((c) => !prevWeekNightShiftSet.has(c._id.toString()));
          if (freshCandidates.length > 0) {
            eligible.length = 0;
            eligible.push(...freshCandidates);
          }
        }

        if (eligible.length === 0) {
          const reasonDetail =
            rankMatched.length === 0
              ? `No active personnel found for required rank(s) ${eligibleRanks.join('/')}.`
              : `All ${rankMatched.length} ${eligibleRanks.join('/')} personnel unavailable or excluded (${excludedReasons.slice(0, 5).join('; ')}).`;

          const conflictType =
            trainingCount > 0 && leaveCount === 0
              ? 'TRAINING_CONFLICT'
              : leaveCount > 0
                ? 'LEAVE_CONFLICT'
                : 'INSUFFICIENT_MANPOWER';

          conflicts.push({
            type: conflictType,
            severity: 'HIGH',
            duty_date: dayStart,
            duty_name: role.duty_name,
            shift: role.default_shift,
            message: `${dayKey} ${role.duty_name} (${role.default_shift}) UNFILLED: ${reasonDetail}`,
          });

          const unfilled = await DutyAssignment.create({
            assignment_id: nextAssignmentId++,
            roster_id: roster._id,
            personnel_id: null,
            duty_role_id: role._id,
            duty_date: dayStart,
            shift: role.default_shift,
            duty_location: dutyLocation,
            reporting_point: reportingPoint,
            geo_coordinates: geoCoords,
            conflict_flags: [conflictType, 'UNFILLED_DUTY'],
            assignment_status: 'UNFILLED',
            allocation_reason: `UNFILLED: ${reasonDetail}`,
          });
          createdAssignments.push(unfilled);
          continue;
        }

        // Sort by rotation rules, consecutive shift avoidance, and workload fairness
        eligible.sort((a, b) => {
          const pidA = a._id.toString();
          const pidB = b._id.toString();

          if (normalizedType === 'WEEKLY' && role.default_shift === 'NIGHT') {
            const inCohortA = thisWeekNightCohort.has(pidA) ? 0 : 1;
            const inCohortB = thisWeekNightCohort.has(pidB) ? 0 : 1;
            if (inCohortA !== inCohortB) return inCohortA - inCohortB;
          } else if (allocRules.avoidConsecutiveNight) {
            const lastNightA = lastNightDutyByPersonnel.get(pidA);
            const lastNightB = lastNightDutyByPersonnel.get(pidB);
            const hadNightYestA = lastNightA && startOfDay(lastNightA).getTime() === yesterday.getTime() ? 1 : 0;
            const hadNightYestB = lastNightB && startOfDay(lastNightB).getTime() === yesterday.getTime() ? 1 : 0;
            if (hadNightYestA !== hadNightYestB) return hadNightYestA - hadNightYestB;
          }

          if (dn.includes('erss')) {
            const prevA = prevWeekErssSet.has(pidA) ? 1 : 0;
            const prevB = prevWeekErssSet.has(pidB) ? 1 : 0;
            if (prevA !== prevB) return prevA - prevB;
          }
          if (dn.includes('night sho')) {
            const prevA = prevWeekNightShoSet.has(pidA) ? 1 : 0;
            const prevB = prevWeekNightShoSet.has(pidB) ? 1 : 0;
            if (prevA !== prevB) return prevA - prevB;
          }
          if (dn.includes('akka')) {
            const prevA = prevMonthAkkaSet.has(pidA) ? 1 : 0;
            const prevB = prevMonthAkkaSet.has(pidB) ? 1 : 0;
            if (prevA !== prevB) return prevA - prevB;
          }
          const prevRoleSet = prevCycleByDuty.get(dn);
          if (prevRoleSet) {
            const prevA = prevRoleSet.has(pidA) ? 1 : 0;
            const prevB = prevRoleSet.has(pidB) ? 1 : 0;
            if (prevA !== prevB) return prevA - prevB;
          }

          // Weekly Night <-> Day alternative rotation for PC/HC:
          // Worked NIGHT last week -> avoid NIGHT this week, prefer DAY this week
          if (role.default_shift === 'NIGHT') {
            const nwA = prevWeekNightShiftSet.has(pidA) ? 1 : 0;
            const nwB = prevWeekNightShiftSet.has(pidB) ? 1 : 0;
            if (nwA !== nwB) return nwA - nwB;
          } else if (role.default_shift === 'DAY') {
            const nwA = prevWeekNightShiftSet.has(pidA) ? 1 : 0;
            const nwB = prevWeekNightShiftSet.has(pidB) ? 1 : 0;
            if (nwA !== nwB) return nwB - nwA;
          }

          // Excuse officers who worked extra duties above station average when peers are available
          const extraA = (dutyLoad.get(pidA)?.total || 0) > avgTotalDuties + 1 ? 1 : 0;
          const extraB = (dutyLoad.get(pidB)?.total || 0) > avgTotalDuties + 1 ? 1 : 0;
          if (extraA !== extraB) return extraA - extraB;

          if (allocRules.balanceWorkload) {
            const loadA = dutyLoad.get(pidA);
            const loadB = dutyLoad.get(pidB);
            if (role.default_shift === 'NIGHT') {
              if (loadA.night !== loadB.night) return loadA.night - loadB.night;
              if (loadA.total !== loadB.total) return loadA.total - loadB.total;
            } else {
              if (loadA.total !== loadB.total) return loadA.total - loadB.total;
              if (loadA.night !== loadB.night) return loadA.night - loadB.night;
            }
          }
          return ((a.personnel_id + weekNum) % 100) - ((b.personnel_id + weekNum) % 100);
        });

        const chosen = eligible[0];
        const chosenId = chosen._id.toString();
        const chosenLoad = dutyLoad.get(chosenId);

        const slotConflicts = [];
        const prevNight = lastNightDutyByPersonnel.get(chosenId);
        if (prevNight && startOfDay(prevNight).getTime() === yesterday.getTime()) {
          slotConflicts.push('CONSECUTIVE_SHIFT');
          conflicts.push({
            type: 'CONSECUTIVE_SHIFT',
            severity: 'MEDIUM',
            duty_date: dayStart,
            duty_name: role.duty_name,
            shift: role.default_shift,
            message: `${chosen.service_number} had a NIGHT duty on ${yesterday.toISOString().slice(0, 10)} before ${dayKey} ${role.default_shift}.`,
          });
        }

        const metricText =
          role.default_shift === 'NIGHT'
            ? `lowest night duty count (${chosenLoad.night} night, ${chosenLoad.total} total)`
            : `lowest total duty count (${chosenLoad.total} total, ${chosenLoad.night} night)`;

        const ruleNotes = [];
        if (dn.includes('night sho')) ruleNotes.push('Weekly HC pool rotation (Sun-Sat).');
        if (dn.includes('night sentry') || dn.includes('night beat')) ruleNotes.push('Night Sentry != Night Beat enforced.');
        if (dn.includes('erss')) ruleNotes.push('Alternative-week ERSS rotation.');
        if (dn.includes('akka')) ruleNotes.push('Monthly alternative WASI/WPC rotation.');
        if (role.default_shift === 'DAY' && prevWeekNightShiftSet.has(chosenId)) {
          ruleNotes.push('Rotated from last week NIGHT shift to DAY shift.');
        } else if (role.default_shift === 'NIGHT' && !prevWeekNightShiftSet.has(chosenId)) {
          ruleNotes.push('Weekly alternative Night/Day rotation.');
        }
        if (chosenLoad.total > avgTotalDuties + 1) {
          ruleNotes.push(`Note: Officer worked extra duties (${chosenLoad.total} vs avg ${Math.round(avgTotalDuties)}) — notify for rest/excusal.`);
        }

        const exclusionSummary =
          excludedReasons.length > 0
            ? `Excluded ${excludedReasons.length}: ${excludedReasons.slice(0, 3).join(', ')}${excludedReasons.length > 3 ? '...' : ''}. `
            : 'All rank officers available. ';

        const allocationReason =
          `Selected ${chosen.service_number} (${chosen.name}) for ${role.duty_name} (${role.default_shift}) on ${dayKey}: ` +
          `matched rank ${eligibleRanks.join('/')}. ${ruleNotes.join(' ')} ${exclusionSummary}` +
          `Balanced workload via ${metricText} among ${eligible.length} eligible officer(s). Location: ${dutyLocation}, Reporting: ${reportingPoint}.`;

        const assignment = await DutyAssignment.create({
          assignment_id: nextAssignmentId++,
          roster_id: roster._id,
          personnel_id: chosen._id,
          duty_role_id: role._id,
          duty_date: dayStart,
          shift: role.default_shift,
          duty_location: dutyLocation,
          reporting_point: reportingPoint,
          geo_coordinates: geoCoords,
          conflict_flags: slotConflicts,
          assignment_status: 'PROPOSED',
          allocation_reason: allocationReason,
        });

        createdAssignments.push(assignment);

        if (!assignedShiftsToday.has(chosenId)) assignedShiftsToday.set(chosenId, new Set());
        assignedShiftsToday.get(chosenId).add(role.default_shift);
        assignedDayPersonnel.add(chosenId);

        if (dn.includes('night sentry')) assignedNightSentryToday.add(chosenId);
        if (dn.includes('night beat')) assignedNightBeatToday.add(chosenId);

        chosenLoad.total += 1;
        if (role.default_shift === 'NIGHT') {
          chosenLoad.night += 1;
          lastNightDutyByPersonnel.set(chosenId, dayStart);
          thisWeekNightCohort.add(chosenId);
        }
      }
    }
  }

  roster.conflicts = conflicts;
  await roster.save();

  await AuditLog.create({
    actor_id: actorId,
    actor_role: actorRole,
    action: 'GENERATE_SMART_ROSTER',
    target_collection: 'rosters',
    target_id: String(roster.roster_id),
    reason: `Generated ${normalizedType} smart roster (${baseStart.toISOString().slice(0, 10)} to ${baseEnd.toISOString().slice(0, 10)}) with ${createdAssignments.length} slots and ${conflicts.length} detected conflict(s).`,
    changes: {
      roster_id: roster.roster_id,
      roster_type: normalizedType,
      total_slots: createdAssignments.length,
      unfilled_slots: createdAssignments.filter((a) => a.assignment_status === 'UNFILLED').length,
      conflicts_detected: conflicts.length,
    },
  });

  return roster;
}

module.exports = {
  generateSmartRoster,
  getEligibleRanksForRole,
};
