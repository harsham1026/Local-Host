const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    doc_id: { type: Number, required: true, unique: true },
    file_number: { type: String, default: '' },
    station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      required: true,
    },
    doc_type: {
      type: String,
      enum: ['ORDER', 'MEMO', 'INWARD_FILE', 'ROSTER_PDF', 'LEAVE_ORDER'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['RECEIVED', 'UNDER_REVIEW', 'APPROVED', 'ARCHIVED', 'ACTIVE', 'PENDING_REVIEW'],
      default: 'RECEIVED',
    },
    uploaded_by: { type: String, required: true },
    file_url: { type: String, required: true },
  },
  { collection: 'documents', timestamps: true }
);

module.exports = mongoose.model('DOCUMENT', documentSchema);
