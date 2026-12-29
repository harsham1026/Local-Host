const mongoose = require('mongoose');

const profileCorrectionRequestSchema = new mongoose.Schema(
  {
    request_id: { type: Number, required: true, unique: true },
    personnel_id: { type: Number, required: true },
    personnel_ref: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    service_number: { type: String, required: true, trim: true },
    officer_name: { type: String, required: true, trim: true },
    field_name: { type: String, required: true, trim: true },
    current_value: { type: String, default: '' },
    requested_value: { type: String, required: true, trim: true },
    reason: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    reviewed_by: { type: String, default: '' },
    reviewed_at: { type: Date, default: null },
    review_remarks: { type: String, default: '' },
  },
  { collection: 'profile_correction_requests', timestamps: true }
);

module.exports = mongoose.model('PROFILE_CORRECTION_REQUEST', profileCorrectionRequestSchema);
