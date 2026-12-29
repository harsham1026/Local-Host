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
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT', 'GENERAL'],
      default: 'DAY',
    },
    status: {
      type: String,
      enum: ['PRESENT', 'LATE', 'ABSENT', 'ON_POST'],
      default: 'PRESENT',
    },
    marked_by: { type: String, required: true },
    remarks: { type: String, default: '' },
  },
  { collection: 'attendances', timestamps: true }
);

module.exports = mongoose.model('ATTENDANCE', attendanceSchema);
