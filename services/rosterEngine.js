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
  // Weekly routine (Sun-Sat)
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

/**
 * Resolves eligible rank(s) for a duty role according to station rules:
 * - Night SHO: 5 HC (pool/rounds), weekly rotation (Sun-Sat)
 * - Night Sentry: PC
 * - Night Beat: PC
 * - ERSS Duty: Night SHO / Sentry pool (HC or PC)
 * - Akka Pade: WASI / WPC (female)
 * - Good Morning Beat (G/M Beat): PC / HC
 */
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

/**
 * Generates an explainable smart duty roster for Vinobhanagara Police Station
 * for the specified dutyDate following all station allocation rules.
 */
async function generateSmartRoster({ dutyDate = new Date(), actorId = 'HRMS-ADMIN', actorRole = 'HRMS' } = {}) {
  const station = await PoliceStation.findOne({ station_id: 1 });
  if (!station) {
    throw new Error('Vinobhanagara Police Station not found in database.');
  }

  const targetDate = startOfDay(dutyDate);
  const dayEnd = endOfDay(dutyDate);
  const { weekStart, weekEnd } = getWeekBounds(targetDate);
  const prevWeekStart = new Date(weekStart);
  prevWeekStart.setDate(weekStart.getDate() - 7);
  const prevMonthStart = new Date(targetDate);
  prevMonthStart.setDate(targetDate.getDate() - 30);

  const [ranks, personnelList, dutyRoles, overlappingAvailabilities, activeGeoAssignments, recentAssignments] =
    await Promise.all([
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
      DutyAssignment.find({
        duty_date: { $gte: prevMonthStart, $lt: targetDate },
        assignment_status: 'ASSIGNED',
        personnel_id: { $ne: null },
      }).populate('duty_role_id', 'duty_name'),
    ]);

  const unavailableMap = new Map();
  for (const av of overlappingAvailabilities) {
    unavailableMap.set(av.personnel_id.toString(), av.availability_type);
  }

  const geoAssignmentMap = new Map();
  for (const ga of activeGeoAssignments) {
    geoAssignmentMap.set(ga.personnel_id.toString(), ga);
  }

  // Minimum Available ("Only Duty / Bunda Beku"): 4 HC, 6 PC, 3 WPC
  const availHC = personnelList.filter(
    (p) => p.rank_id?.abbreviation === 'HC' && !unavailableMap.has(p._id.toString())
  ).length;
  const availPC = personnelList.filter(
    (p) => p.rank_id?.abbreviation === 'PC' && p.gender !== 'Female' && !unavailableMap.has(p._id.toString())
  ).length;
  const availWPC = personnelList.filter(
    (p) =>
      (p.rank_id?.abbreviation === 'WPC' || (p.rank_id?.abbreviation === 'PC' && p.gender === 'Female')) &&
      !unavailableMap.has(p._id.toString())
  ).length;

  const minThresholds = { HC: 4, PC: 6, WPC: 3 };
  const thresholdShortfalls = [];
  if (availHC < minThresholds.HC) thresholdShortfalls.push(`HC ${availHC}/${minThresholds.HC}`);
  if (availPC < minThresholds.PC) thresholdShortfalls.push(`PC ${availPC}/${minThresholds.PC}`);
  if (availWPC < minThresholds.WPC) thresholdShortfalls.push(`WPC ${availWPC}/${minThresholds.WPC}`);

  // Historical rotation sets from recentAssignments
  const prevWeekErssSet = new Set();
  const prevWeekNightShoSet = new Set();
  const prevMonthAkkaSet = new Set();
  const currentWeekNightSentrySet = new Set();
  const currentWeekNightBeatSet = new Set();

  for (const ra of recentAssignments) {
    const pid = ra.personnel_id.toString();
    const dn = String(ra.duty_role_id?.duty_name || '').toLowerCase();
    const rDate = new Date(ra.duty_date);

    if (rDate >= prevWeekStart && rDate < weekStart) {
      if (dn.includes('erss')) prevWeekErssSet.add(pid);
      if (dn.includes('night sho')) prevWeekNightShoSet.add(pid);
    }
    if (rDate >= weekStart && rDate <= weekEnd) {
      if (dn.includes('night sentry')) currentWeekNightSentrySet.add(pid);
      if (dn.includes('night beat')) currentWeekNightBeatSet.add(pid);
    }
    if (dn.includes('akka')) prevMonthAkkaSet.add(pid);
  }

  // Create roster for this date/week (Sun-Sat)
  const lastRoster = await Roster.findOne().sort({ roster_id: -1 });
  const nextRosterId = lastRoster ? lastRoster.roster_id + 1 : 1;

  const roster = await Roster.create({
    roster_id: nextRosterId,
    station_id: station._id,
    week_start: weekStart,
    week_end: weekEnd,
    roster_status: 'PROPOSED',
  });

  // Track assignments made during this generation run
  const assignedShiftsByPersonnel = new Map();
  const assignedDayPersonnel = new Set();
  const assignedNightSentryRun = new Set();
  const assignedNightBeatRun = new Set();

  const lastAssignment = await DutyAssignment.findOne().sort({ assignment_id: -1 });
  let nextAssignmentId = lastAssignment ? lastAssignment.assignment_id + 1 : 1;

  const dutyLoad = new Map();
  for (const p of personnelList) {
    dutyLoad.set(p._id.toString(), {
      total: p.total_duties || 0,
      night: p.night_duties || 0,
    });
  }

  const weekNum = getIsoWeekNumber(targetDate);
  const createdAssignments = [];

  for (const role of dutyRoles) {
    const dn = String(role.duty_name || '').toLowerCase();
    const eligibleRanks = getEligibleRanksForRole(role);
    const requiresFemaleRole = role.requires_female || dn.includes('akka');

    for (let slot = 0; slot < role.required_personnel; slot++) {
      const rankMatched = personnelList.filter(
        (p) => p.rank_id && eligibleRanks.includes(p.rank_id.abbreviation)
      );

      const excludedReasons = [];
      const eligible = [];

      for (const candidate of rankMatched) {
        const pid = candidate._id.toString();

        if (requiresFemaleRole && candidate.gender !== 'Female') {
          excludedReasons.push(`${candidate.service_number} (gender mismatch)`);
          continue;
        }

        // Exclude from station routine duties while on OOD / Leave / W-OFF / Training / Absent
        if (unavailableMap.has(pid)) {
          const avType = unavailableMap.get(pid);
          excludedReasons.push(
            avType === 'OOD'
              ? `${candidate.service_number} excluded (on SPL/OOD)`
              : `${candidate.service_number} on ${avType}`
          );
          continue;
        }

        // Night Sentry and Night Beat must NOT be the same person
        if (dn.includes('night sentry') && (assignedNightBeatRun.has(pid) || currentWeekNightBeatSet.has(pid))) {
          excludedReasons.push(`${candidate.service_number} on Night Beat (Sentry/Beat separation)`);
          continue;
        }
        if (dn.includes('night beat') && (assignedNightSentryRun.has(pid) || currentWeekNightSentrySet.has(pid))) {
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
            ? `No active personnel found for required rank(s) ${eligibleRanks.join('/')}.`
            : `All ${rankMatched.length} ${eligibleRanks.join('/')} personnel unavailable or excluded (${excludedReasons.join('; ')}).`;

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

      // Sort by rotation rules + workload fairness
      eligible.sort((a, b) => {
        const pidA = a._id.toString();
        const pidB = b._id.toString();

        // ERSS Duty: Alternative Weeks (deprioritize officers who did ERSS last week)
        if (dn.includes('erss')) {
          const prevA = prevWeekErssSet.has(pidA) ? 1 : 0;
          const prevB = prevWeekErssSet.has(pidB) ? 1 : 0;
          if (prevA !== prevB) return prevA - prevB;
        }

        // Night SHO: Rotate among HCs on a weekly basis (Sun-Sat)
        if (dn.includes('night sho')) {
          const prevA = prevWeekNightShoSet.has(pidA) ? 1 : 0;
          const prevB = prevWeekNightShoSet.has(pidB) ? 1 : 0;
          if (prevA !== prevB) return prevA - prevB;
        }

        // Akka Pade: Monthly alternative rotation
        if (dn.includes('akka')) {
          const prevA = prevMonthAkkaSet.has(pidA) ? 1 : 0;
          const prevB = prevMonthAkkaSet.has(pidB) ? 1 : 0;
          if (prevA !== prevB) return prevA - prevB;
        }

        const loadA = dutyLoad.get(pidA);
        const loadB = dutyLoad.get(pidB);
        if (role.default_shift === 'NIGHT') {
          if (loadA.night !== loadB.night) return loadA.night - loadB.night;
          if (loadA.total !== loadB.total) return loadA.total - loadB.total;
        } else {
          if (loadA.total !== loadB.total) return loadA.total - loadB.total;
          if (loadA.night !== loadB.night) return loadA.night - loadB.night;
        }
        return ((a.personnel_id + weekNum) % 100) - ((b.personnel_id + weekNum) % 100);
      });

      const chosen = eligible[0];
      const chosenId = chosen._id.toString();
      const chosenLoad = dutyLoad.get(chosenId);

      const metricText =
        role.default_shift === 'NIGHT'
          ? `lowest night duty count (${chosenLoad.night} night, ${chosenLoad.total} total)`
          : `lowest total duty count (${chosenLoad.total} total, ${chosenLoad.night} night)`;

      const ruleNotes = [];
      if (dn.includes('night sho')) ruleNotes.push('Weekly HC pool rotation (Sun–Sat).');
      if (dn.includes('night sentry') || dn.includes('night beat')) ruleNotes.push('Verified Night Sentry ≠ Night Beat.');
      if (dn.includes('erss')) ruleNotes.push('Alternative-week ERSS rotation.');
      if (dn.includes('akka')) ruleNotes.push('Monthly alternative WASI/WPC rotation.');
      if (dn.includes('g/m') || dn.includes('gm beat')) ruleNotes.push('Routine PC/HC rotation.');

      const exclusionSummary =
        excludedReasons.length > 0
          ? `Excluded ${excludedReasons.length}: ${excludedReasons.slice(0, 4).join(', ')}${excludedReasons.length > 4 ? '...' : ''}. `
          : 'All rank officers available. ';

      const femaleNote = requiresFemaleRole ? 'Verified WASI/WPC eligibility. ' : '';

      const allocationReason =
        `Selected ${chosen.service_number} (${chosen.name}) for ${role.duty_name} (${role.default_shift}): ` +
        `matched rank ${eligibleRanks.join('/')}. ${femaleNote}${ruleNotes.join(' ')} ${exclusionSummary}` +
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

      if (dn.includes('night sentry')) assignedNightSentryRun.add(chosenId);
      if (dn.includes('night beat')) assignedNightBeatRun.add(chosenId);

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
    reason:
      `Generated explainable duty roster for ${targetDate.toISOString().slice(0, 10)} (${createdAssignments.length} slots).` +
      (thresholdShortfalls.length
        ? ` Min Available ("Bunda Beku" 4 HC, 6 PC, 3 WPC) warning: ${thresholdShortfalls.join(', ')}.`
        : ' Min Available ("Bunda Beku" 4 HC, 6 PC, 3 WPC) satisfied.'),
    changes: {
      roster_id: roster.roster_id,
      duty_date: targetDate.toISOString().slice(0, 10),
      total_slots: createdAssignments.length,
      unfilled_slots: createdAssignments.filter((a) => a.assignment_status === 'UNFILLED').length,
      minimum_available: { availHC, availPC, availWPC, thresholds: minThresholds, shortfalls: thresholdShortfalls },
    },
  });

  return roster;
}

module.exports = {
  generateSmartRoster,
};
