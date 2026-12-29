const mongoose = require('mongoose');

const salaryProfileSchema = new mongoose.Schema(
  {
    salary_profile_id: { type: Number, required: true, unique: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
      unique: true,
    },
    service_number: { type: String, required: true, unique: true, trim: true },
    bank_name: { type: String, default: 'State Bank of India' },
    account_number: { type: String, default: '' },
    ifsc_code: { type: String, default: '' },
    branch_name: { type: String, default: 'Shivamogga Main' },

    // Earnings
    basic_pay: { type: Number, default: 25000, min: 0 },
    da: { type: Number, default: 7500, min: 0 },
    hra: { type: Number, default: 4000, min: 0 },
    travel_allowance: { type: Number, default: 1500, min: 0 },
    medical_allowance: { type: Number, default: 1000, min: 0 },
    night_duty_allowance: { type: Number, default: 1200, min: 0 },
    special_duty_allowance: { type: Number, default: 800, min: 0 },
    other_allowances: { type: Number, default: 0, min: 0 },

    // Deductions
    pf_nps: { type: Number, default: 2500, min: 0 },
    professional_tax: { type: Number, default: 200, min: 0 },
    income_tax: { type: Number, default: 0, min: 0 },
    other_deductions: { type: Number, default: 0, min: 0 },

    // Computed
    total_allowances: { type: Number, default: 0, min: 0 },
    gross_salary: { type: Number, default: 0, min: 0 },
    total_deductions: { type: Number, default: 0, min: 0 },
    net_salary: { type: Number, default: 0, min: 0 },

    effective_date: { type: Date, default: Date.now },
    revision_history: {
      type: [
        {
          revision_type: {
            type: String,
            enum: ['INITIAL', 'ANNUAL_INCREMENT', 'PROMOTION_REVISION', 'ALLOWANCE_CHANGE', 'ADJUSTMENT'],
            default: 'INITIAL',
          },
          effective_date: { type: Date, default: Date.now },
          previous_gross: { type: Number, default: 0 },
          new_gross: { type: Number, default: 0 },
          previous_net: { type: Number, default: 0 },
          new_net: { type: Number, default: 0 },
          remarks: { type: String, default: '' },
          updated_by: { type: String, default: '' },
          updated_at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { collection: 'salary_profiles', timestamps: true }
);

salaryProfileSchema.pre('save', function (next) {
  this.total_allowances =
    (this.da || 0) +
    (this.hra || 0) +
    (this.travel_allowance || 0) +
    (this.medical_allowance || 0) +
    (this.night_duty_allowance || 0) +
    (this.special_duty_allowance || 0) +
    (this.other_allowances || 0);
  this.gross_salary = (this.basic_pay || 0) + this.total_allowances;
  this.total_deductions =
    (this.pf_nps || 0) +
    (this.professional_tax || 0) +
    (this.income_tax || 0) +
    (this.other_deductions || 0);
  this.net_salary = Math.max(0, this.gross_salary - this.total_deductions);
  next();
});

module.exports = mongoose.model('SALARY_PROFILE', salaryProfileSchema);
