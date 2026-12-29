const mongoose = require('mongoose');

const leaveRequestSchema = new mongoose.Schema(
  {
    leave_id: { type: Number, required: true, unique: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    applicant_service_number: { type: String, default: '' },
    applicant_rank: { type: String, default: '' },
    leave_type: {
      type: String,
      enum: ['CL', 'EL', 'COM_LEAVE', 'MEDICAL', 'W_OFF', 'OOD', 'TRAINING', 'ABSENT'],
      required: true,
    },
    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },
    num_days: { type: Number, default: 1, min: 1 },
    reason: { type: String, default: '' },
    approval_status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'FORWARDED_TO_CPI'],
      default: 'PENDING',
    },
    assigned_approver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      default: null,
    },
    assigned_approver_service_number: { type: String, default: '' },
    assigned_approver_rank: { type: String, default: '' },
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      default: null,
    },
    approver_designation: { type: String, default: '' },
    decision_timestamp: { type: Date, default: null },
    rejection_reason: { type: String, default: '' },
  },
  { collection: 'leave_requests', timestamps: true }
);

module.exports = mongoose.model('LEAVE_REQUEST', leaveRequestSchema);
