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
    roster_type: {
      type: String,
      enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'],
      default: 'DAILY',
    },
    station_name: { type: String, default: 'Vinobhanagara Police Station' },
    generated_by: { type: String, default: '' },
    roster_status: {
      type: String,
      enum: ['DRAFT', 'GENERATED', 'PROPOSED', 'APPROVED', 'PUBLISHED'],
      default: 'GENERATED',
    },
    conflicts: {
      type: [
        {
          type: { type: String },
          severity: { type: String, default: 'MEDIUM' },
          duty_date: { type: Date },
          duty_name: { type: String },
          shift: { type: String },
          message: { type: String },
        },
      ],
      default: [],
    },
    allocation_rules: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        balanceWorkload: true,
        avoidConsecutiveNight: true,
        maxConsecutiveShifts: 2,
      }),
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
