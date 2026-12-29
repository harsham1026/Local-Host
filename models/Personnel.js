const mongoose = require('mongoose');

const personnelSchema = new mongoose.Schema(
  {
    personnel_id: { type: Number, required: true, unique: true },
    service_number: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    rank_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RANK',
      required: true,
    },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      required: true,
    },
    gender: { type: String, enum: ['Male', 'Female'], default: 'Male' },
    employment_status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'RETIRED', 'TRANSFERRED'],
      default: 'ACTIVE',
    },
    total_duties: { type: Number, default: 0, min: 0 },
    night_duties: { type: Number, default: 0, min: 0 },
    password_hash: { type: String, required: true },
    force_password_reset: { type: Boolean, default: false },
    role_access: {
      type: [String],
      default: [],
    },
    joining_date: { type: Date, default: () => new Date('2020-06-15') },
    service_register: {
      posting_history: { type: [String], default: [] },
      promotions: { type: [String], default: [] },
      transfers: { type: [String], default: [] },
      training_records: { type: [String], default: [] },
    },
  },
  { collection: 'personnel', timestamps: true }
);

module.exports = mongoose.model('PERSONNEL', personnelSchema);
