const {
  Personnel,
  Rank,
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

  const [ranks, activePersonnel, unavailableRecords] = await Promise.all([
    Rank.find().sort({ hierarchy_level: 1 }),
    Personnel.find({ station_id: stationId, employment_status: 'ACTIVE' }),
    Availability.find({
      availability_type: { $in: UNAVAILABLE_TYPES },
      start_date: { $lte: dayEnd },
      end_date: { $gte: dayStart },
    }),
  ]);

  const unavailableSet = new Set(
    unavailableRecords.map((rec) => rec.personnel_id.toString())
  );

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

module.exports = {
  UNAVAILABLE_TYPES,
  recalculateStationStrengths,
};
