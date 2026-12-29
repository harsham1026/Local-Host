const express = require('express');
const {
  PoliceStation,
  StationRankStrength,
  Roster,
  LeaveRequest,
} = require('../models');
const { recalculateStationStrengths } = require('../services/strengthService');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const station = await PoliceStation.findOne({ station_id: 1 });
    if (!station) {
      return res.status(404).json({ error: 'Station not found.' });
    }

    await recalculateStationStrengths(station._id, new Date());

    const strengths = await StationRankStrength.find({ station_id: station._id })
      .populate('rank_id')
      .lean();

    strengths.sort((a, b) => a.rank_id.hierarchy_level - b.rank_id.hierarchy_level || a.rank_id.rank_id - b.rank_id.rank_id);

    const kpis = strengths.reduce(
      (acc, item) => {
        acc.sanctioned += item.sanctioned_strength;
        acc.actual += item.actual_strength;
        acc.available += item.available_strength;
        return acc;
      },
      { sanctioned: 0, actual: 0, available: 0 }
    );
    kpis.unavailable = Math.max(0, kpis.actual - kpis.available);

    const [latestRoster, pendingLeavesCount] = await Promise.all([
      Roster.findOne({ station_id: station._id }).sort({ roster_id: -1 }).lean(),
      LeaveRequest.countDocuments({ approval_status: 'PENDING' }),
    ]);

    res.json({
      station,
      kpis,
      ranks: strengths.map((s) => ({
        rank_id: s.rank_id.rank_id,
        abbreviation: s.rank_id.abbreviation,
        rank_name: s.rank_id.rank_name,
        hierarchy_level: s.rank_id.hierarchy_level,
        sanctioned_strength: s.sanctioned_strength,
        actual_strength: s.actual_strength,
        available_strength: s.available_strength,
        unavailable_strength: Math.max(0, s.actual_strength - s.available_strength),
      })),
      latestRoster,
      pendingLeavesCount,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
