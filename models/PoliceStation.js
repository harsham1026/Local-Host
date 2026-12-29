const mongoose = require('mongoose');

const policeStationSchema = new mongoose.Schema(
  {
    station_id: { type: Number, required: true, unique: true },
    station_name: { type: String, required: true, trim: true },
    station_code: { type: String, required: true, trim: true },
    subdivision: { type: String, required: true, trim: true },
    circle: { type: String, required: true, trim: true },
  },
  { collection: 'police_stations', timestamps: true }
);

module.exports = mongoose.model('POLICE_STATION', policeStationSchema);
