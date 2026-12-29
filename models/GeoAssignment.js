const mongoose = require('mongoose');

const geoAssignmentSchema = new mongoose.Schema(
  {
    geo_assignment_id: { type: Number, required: true, unique: true },
    beat_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GEO_BEAT',
      required: true,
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
      enum: ['PC', 'WPC'],
      required: true,
    },
    specific_location: { type: String, required: true, trim: true },
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT'],
      required: true,
    },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
    duty_type: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'],
      default: 'ACTIVE',
    },
    assigned_by: { type: String, required: true },
  },
  { collection: 'geo_assignments', timestamps: true }
);

module.exports = mongoose.model('GEO_ASSIGNMENT', geoAssignmentSchema);
