const mongoose = require('mongoose');

const geoBeatSchema = new mongoose.Schema(
  {
    beat_id: { type: Number, required: true, unique: true },
    beat_code: { type: String, required: true, unique: true, trim: true },
    beat_name: { type: String, required: true, trim: true },
    area_description: { type: String, default: '' },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    boundary_coords: {
      type: [[Number]],
      default: [],
    },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      required: true,
    },
    duty_category: {
      type: String,
      enum: ['BEAT_PATROL', 'SPECIAL_SQUAD', 'COURT_ESCORT', 'SENTRY', 'STATION_COMMAND', 'INVESTIGATION'],
      default: 'BEAT_PATROL',
    },
    is_public_location: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
    },
  },
  { collection: 'geo_beats', timestamps: true }
);

module.exports = mongoose.model('GEO_BEAT', geoBeatSchema);
