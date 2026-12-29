const mongoose = require('mongoose');

const postingHistorySchema = new mongoose.Schema(
  {
    posting_id: { type: Number, required: true, unique: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    service_number: { type: String, required: true, trim: true },
    officer_name: { type: String, required: true },
    rank: { type: String, required: true },

    previous_station: { type: String, required: true },
    previous_district: { type: String, default: 'Shivamogga' },
    previous_designation: { type: String, default: '' },

    new_station: { type: String, required: true },
    new_district: { type: String, default: 'Shivamogga' },
    new_subdivision: { type: String, default: '' },
    new_circle: { type: String, default: '' },
    new_special_unit: { type: String, default: '' },

    joining_date: { type: Date, required: true },
    relieving_date: { type: Date, default: null },
    transfer_order_reference: { type: String, required: true },
    reporting_officer: { type: String, default: '' },
    created_by: { type: String, default: '' },
  },
  { collection: 'posting_histories', timestamps: true }
);

module.exports = mongoose.model('POSTING_HISTORY', postingHistorySchema);
