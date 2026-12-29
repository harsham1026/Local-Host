const mongoose = require('mongoose');

const geoAssignmentSchema = new mongoose.Schema(
  {
    geo_assignment_id: { type: Number, required: true, unique: true },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      default: null,
    },
    beat_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GEO_BEAT',
      default: null,
    },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    service_number: { type: String, required: true },
    officer_label: { type: String, required: true },
    designation: {
      type: String,
      enum: ['CPI', 'SI', 'ASI', 'HC', 'PC', 'WPC'],
      required: true,
    },
    specific_location: { type: String, required: true, trim: true },
    latitude: { type: Number, default: 13.9299 },
    longitude: { type: Number, default: 75.5681 },
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT'],
      required: true,
    },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
    start_time: { type: String, default: '08:00' },
    end_time: { type: String, default: '20:00' },
    duty_type: { type: String, required: true, trim: true },
    duty_category: { type: String, default: 'GENERAL' },
    reporting_officer: { type: String, default: 'CPI-1 (CPI 1)' },
    instructions: { type: String, default: '' },
    published: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['DRAFT', 'ACTIVE', 'PUBLISHED', 'COMPLETED', 'CANCELLED'],
      default: 'PUBLISHED',
    },
    assigned_by: { type: String, required: true },
    updated_by: { type: String, default: '' },
  },
  { collection: 'geo_assignments', timestamps: true }
);

module.exports = mongoose.model('GEO_ASSIGNMENT', geoAssignmentSchema);
