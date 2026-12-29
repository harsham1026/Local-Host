const {
  Personnel,
  Rank,
  Attendance,
  Availability,
  StationRankStrength,
} = require('../models');

const UNAVAILABLE_TYPES = ['CL', 'LEAVE', 'W_OFF', 'OOD', 'TRAINING', 'ABSENT'];

/**
 * Recalculates station_rank_strengths for a given station and target date.
 * Updates actual_strength and available_strength based on active personnel
 * and overlapping unavailable availability records.
 */
async function recalculateStationStrengths(stationId, targetDate = new Date()) {
  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate);
  dayEnd.setHours(23, 59, 59, 999);

  const key = dayStart.toISOString().slice(0, 10);
  const [ranks, activePersonnel, unavailableRecords, absentAttendances] = await Promise.all([
    Rank.find().sort({ hierarchy_level: 1 }),
    Personnel.find({ station_id: stationId, employment_status: 'ACTIVE' }),
    Availability.find({
      availability_type: { $in: UNAVAILABLE_TYPES },
      start_date: { $lte: dayEnd },
      end_date: { $gte: dayStart },
    }),
    Attendance.find({
      $or: [{ date_key: key }, { duty_date: { $gte: dayStart, $lte: dayEnd } }],
      status: { $in: ['ABSENT', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING'] },
    }),
  ]);

  const unavailableSet = new Set(
    unavailableRecords.map((rec) => rec.personnel_id.toString())
  );
  for (const att of absentAttendances) {
    unavailableSet.add(att.personnel_id.toString());
  }

  const updated = [];
  for (const rank of ranks) {
    const rankPersonnel = activePersonnel.filter(
      (p) => p.rank_id.toString() === rank._id.toString()
    );
    const actual = rankPersonnel.length;
    const available = rankPersonnel.filter(
      (p) => !unavailableSet.has(p._id.toString())
    ).length;

    const record = await StationRankStrength.findOneAndUpdate(
      { station_id: stationId, rank_id: rank._id },
      {
        actual_strength: actual,
        available_strength: available,
        recorded_on: new Date(),
      },
      { new: true }
    );
    if (record) updated.push(record);
  }

  return updated;
}

async function getMinimumThresholdCheck(stationId, targetDate = new Date()) {
  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate);
  dayEnd.setHours(23, 59, 59, 999);

  const key = dayStart.toISOString().slice(0, 10);
  const [activePersonnel, unavailableRecords, absentAttendances] = await Promise.all([
    Personnel.find({ station_id: stationId, employment_status: 'ACTIVE' }).populate('rank_id', 'abbreviation'),
    Availability.find({
      availability_type: { $in: UNAVAILABLE_TYPES },
      start_date: { $lte: dayEnd },
      end_date: { $gte: dayStart },
    }),
    Attendance.find({
      $or: [{ date_key: key }, { duty_date: { $gte: dayStart, $lte: dayEnd } }],
      status: { $in: ['ABSENT', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING'] },
    }),
  ]);

  const unavailableSet = new Set(unavailableRecords.map((r) => r.personnel_id.toString()));
  for (const att of absentAttendances) {
    unavailableSet.add(att.personnel_id.toString());
  }
  const availHC = activePersonnel.filter(
    (p) => p.rank_id?.abbreviation === 'HC' && !unavailableSet.has(p._id.toString())
  ).length;
  const availPC = activePersonnel.filter(
    (p) => p.rank_id?.abbreviation === 'PC' && p.gender !== 'Female' && !unavailableSet.has(p._id.toString())
  ).length;
  const availWPC = activePersonnel.filter(
    (p) =>
      (p.rank_id?.abbreviation === 'WPC' || (p.rank_id?.abbreviation === 'PC' && p.gender === 'Female')) &&
      !unavailableSet.has(p._id.toString())
  ).length;

  const thresholds = { HC: 4, PC: 6, WPC: 3 };
  const shortfalls = [];
  if (availHC < thresholds.HC) shortfalls.push(`HC ${availHC}/${thresholds.HC}`);
  if (availPC < thresholds.PC) shortfalls.push(`PC ${availPC}/${thresholds.PC}`);
  if (availWPC < thresholds.WPC) shortfalls.push(`WPC ${availWPC}/${thresholds.WPC}`);

  return { availHC, availPC, availWPC, thresholds, shortfalls };
}

module.exports = {
  UNAVAILABLE_TYPES,
  recalculateStationStrengths,
  getMinimumThresholdCheck,
};
