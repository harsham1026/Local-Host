const mongoose = require('mongoose');

const specialEventSchema = new mongoose.Schema(
  {
    event_id: { type: Number, required: true, unique: true },
    event_name: { type: String, required: true, trim: true },
    location_name: { type: String, required: true, trim: true },
    location_key: { type: String, required: true, trim: true, index: true },
    event_date: { type: Date, required: true },
    date_key: { type: String, required: true, index: true },
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT', 'FULL_DAY'],
      default: 'DAY',
    },
    start_time: { type: String, default: '08:00' },
    end_time: { type: String, default: '20:00' },
    remarks: { type: String, default: '' },
    created_by: { type: String, required: true },
    status: {
      type: String,
      enum: ['PLANNED', 'PUBLISHED', 'CANCELLED'],
      default: 'PUBLISHED',
    },
    rank_requirements: {
      type: [
        {
          rank: { type: String, required: true },
          required: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
    assignments: {
      type: [
        {
          personnel_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'PERSONNEL',
            default: null,
          },
          service_number: { type: String, default: '' },
          officer_name: { type: String, default: '' },
          rank: { type: String, required: true },
          assigned_role: { type: String, default: 'Special Occasion Duty' },
          status: {
            type: String,
            enum: ['ASSIGNED', 'UNFILLED'],
            default: 'ASSIGNED',
          },
          allocation_mode: {
            type: String,
            enum: ['AUTO', 'MANUAL'],
            default: 'AUTO',
          },
          allocation_reason: { type: String, default: '' },
          location_repeat_override: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
  },
  { collection: 'special_events', timestamps: true }
);

module.exports = mongoose.model('SPECIAL_EVENT', specialEventSchema);
