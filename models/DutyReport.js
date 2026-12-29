const mongoose = require('mongoose');

const dutyReportSchema = new mongoose.Schema(
  {
    report_id: { type: Number, required: true, unique: true },
    submitted_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    duty_date: { type: Date, required: true },
    shift: {
      type: String,
      enum: ['DAY', 'NIGHT', 'GENERAL'],
      required: true,
    },
    completion_status: {
      type: String,
      enum: ['COMPLETED', 'PARTIAL', 'PENDING', 'HANDED_OVER'],
      default: 'COMPLETED',
    },
    escalate_to_command: { type: Boolean, default: false },
    review_status: {
      type: String,
      enum: ['SUBMITTED', 'REVIEWED'],
      default: 'SUBMITTED',
    },
    remarks: { type: String, required: true },
  },
  { collection: 'duty_reports', timestamps: true }
);

module.exports = mongoose.model('DUTY_REPORT', dutyReportSchema);
