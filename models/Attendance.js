const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    attendance_id: { type: Number, required: true, unique: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    duty_date: { type: Date, required: true },
    date_key: { type: String, trim: true },
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT', 'GENERAL'],
      default: 'DAY',
    },
    status: {
      type: String,
      enum: ['PRESENT', 'ABSENT', 'ON_DUTY', 'ON_LEAVE', 'WEEKLY_OFF', 'TRAINING', 'LATE', 'ON_POST'],
      default: 'PRESENT',
    },
    assigned_duty: { type: String, default: '' },
    assigned_location: { type: String, default: '' },
    check_in_time: { type: String, default: '' },
    check_out_time: { type: String, default: '' },
    marked_by: { type: String, required: true },
    verification_status: {
      type: String,
      enum: ['PENDING', 'VERIFIED'],
      default: 'PENDING',
    },
    expected_verifier_rank: { type: String, default: 'HC' },
    verified_by: { type: String, default: '' },
    verified_at: { type: Date, default: null },
    remarks: { type: String, default: '' },
    history: {
      type: [
        {
          action: { type: String },
          actor_id: { type: String },
          actor_role: { type: String },
          previous_status: { type: String, default: '' },
          new_status: { type: String, default: '' },
          remarks: { type: String, default: '' },
          timestamp: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { collection: 'attendances', timestamps: true }
);

attendanceSchema.pre('validate', function (next) {
  if (!this.date_key && this.duty_date) {
    this.date_key = new Date(this.duty_date).toISOString().slice(0, 10);
  }
  next();
});

attendanceSchema.index({ personnel_id: 1, date_key: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('ATTENDANCE', attendanceSchema);
