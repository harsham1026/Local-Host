const mongoose = require('mongoose');

const stationRankStrengthSchema = new mongoose.Schema(
  {
    strength_id: { type: Number, required: true, unique: true },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      required: true,
    },
    rank_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RANK',
      required: true,
    },
    sanctioned_strength: { type: Number, required: true, min: 0 },
    actual_strength: { type: Number, required: true, min: 0 },
    available_strength: { type: Number, required: true, min: 0 },
    recorded_on: { type: Date, default: Date.now },
  },
  { collection: 'station_rank_strengths', timestamps: true }
);

stationRankStrengthSchema.index({ station_id: 1, rank_id: 1 }, { unique: true });

module.exports = mongoose.model('STATION_RANK_STRENGTH', stationRankStrengthSchema);
