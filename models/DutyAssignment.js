const mongoose = require('mongoose');

const dutyAssignmentSchema = new mongoose.Schema(
  {
    assignment_id: { type: Number, required: true, unique: true },
    roster_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ROSTER',
      required: true,
    },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      default: null,
    },
    duty_role_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DUTY_ROLE',
      required: true,
    },
    duty_date: { type: Date, required: true },
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT', 'GENERAL'],
      required: true,
    },
    duty_location: { type: String, default: '' },
    reporting_point: { type: String, default: 'Station House Desk' },
    geo_coordinates: { type: String, default: '' },
    conflict_flags: { type: [String], default: [] },
    assignment_status: {
      type: String,
      enum: ['PROPOSED', 'ASSIGNED', 'APPROVED', 'REJECTED', 'OVERRIDDEN', 'UNFILLED'],
      default: 'PROPOSED',
    },
    allocation_reason: { type: String, required: true },
    override_reason: { type: String, default: null },
    assigned_location: { type: String, default: '' },
    assigned_lat: { type: Number, default: null },
    assigned_lng: { type: Number, default: null },
    check_in_lat: { type: Number, default: null },
    check_in_lng: { type: Number, default: null },
    check_in_time: { type: Date, default: null },
    distance_meters: { type: Number, default: null },
    within_station_limit: { type: Boolean, default: null },
  },
  { collection: 'duty_assignments', timestamps: true }
);

module.exports = mongoose.model('DUTY_ASSIGNMENT', dutyAssignmentSchema);
