const mongoose = require('mongoose');

const payrollRecordSchema = new mongoose.Schema(
  {
    payroll_id: { type: Number, required: true, unique: true },
    reference_number: { type: String, required: true, unique: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    service_number: { type: String, required: true, trim: true },
    officer_name: { type: String, required: true },
    rank: { type: String, required: true },
    station_name: { type: String, default: 'Vinobhanagara Police Station' },

    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    period_key: { type: String, required: true }, // YYYY-MM

    // Earnings snapshot
    basic_pay: { type: Number, default: 0 },
    da: { type: Number, default: 0 },
    hra: { type: Number, default: 0 },
    travel_allowance: { type: Number, default: 0 },
    medical_allowance: { type: Number, default: 0 },
    night_duty_allowance: { type: Number, default: 0 },
    special_duty_allowance: { type: Number, default: 0 },
    other_allowances: { type: Number, default: 0 },
    total_allowances: { type: Number, default: 0 },
    gross_salary: { type: Number, default: 0 },

    // Deductions snapshot
    pf_nps: { type: Number, default: 0 },
    professional_tax: { type: Number, default: 0 },
    income_tax: { type: Number, default: 0 },
    other_deductions: { type: Number, default: 0 },
    total_deductions: { type: Number, default: 0 },
    net_salary: { type: Number, default: 0 },

    // Attendance & leave snapshot (informational unless authorized adjustment)
    present_days: { type: Number, default: 0 },
    absent_days: { type: Number, default: 0 },
    leave_days: { type: Number, default: 0 },
    night_shifts: { type: Number, default: 0 },
    special_duties: { type: Number, default: 0 },
    attendance_remarks: { type: String, default: '' },

    status: {
      type: String,
      enum: ['DRAFT', 'UNDER_REVIEW', 'PENDING_APPROVAL', 'APPROVED', 'PAID', 'REJECTED'],
      default: 'DRAFT',
    },
    expected_reviewer_rank: { type: String, default: 'HC' },
    reviewed_by: { type: String, default: '' },
    reviewed_at: { type: Date, default: null },
    approved_by: { type: String, default: '' },
    approved_at: { type: Date, default: null },
    paid_by: { type: String, default: '' },
    paid_at: { type: Date, default: null },
    payment_reference: { type: String, default: '' },
    rejection_reason: { type: String, default: '' },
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
  { collection: 'payroll_records', timestamps: true }
);

payrollRecordSchema.index({ personnel_id: 1, period_key: 1 }, { unique: true });

module.exports = mongoose.model('PAYROLL_RECORD', payrollRecordSchema);
