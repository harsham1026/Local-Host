const mongoose = require('mongoose');

const dutyRoleSchema = new mongoose.Schema(
  {
    duty_role_id: { type: Number, required: true, unique: true },
    duty_name: { type: String, required: true, unique: true, trim: true },
    duty_category: {
      type: String,
      enum: ['STATION_COMMAND', 'SENTRY', 'BEAT_PATROL', 'COURT_ESCORT', 'SPECIAL_SQUAD', 'INVESTIGATION'],
      required: true,
    },
    required_rank: { type: String, required: true, trim: true },
    required_personnel: { type: Number, required: true, default: 1, min: 1 },
    default_shift: {
      type: String,
      enum: ['DAY', 'NIGHT', 'GENERAL'],
      required: true,
    },
    location: { type: String, default: 'Vinobhanagara PS' },
    reporting_point: { type: String, default: 'Station House Desk' },
    requires_female: { type: Boolean, default: false },
  },
  { collection: 'duty_roles', timestamps: true }
);

module.exports = mongoose.model('DUTY_ROLE', dutyRoleSchema);
