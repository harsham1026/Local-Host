const mongoose = require('mongoose');

const rosterSchema = new mongoose.Schema(
  {
    roster_id: { type: Number, required: true, unique: true },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      required: true,
    },
    week_start: { type: Date, required: true },
    week_end: { type: Date, required: true },
    roster_status: {
      type: String,
      enum: ['DRAFT', 'PROPOSED', 'APPROVED', 'PUBLISHED'],
      default: 'PROPOSED',
    },
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      default: null,
    },
    approved_at: { type: Date, default: null },
  },
  { collection: 'rosters', timestamps: true }
);

module.exports = mongoose.model('ROSTER', rosterSchema);
