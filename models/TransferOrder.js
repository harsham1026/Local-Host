const mongoose = require('mongoose');

const transferOrderSchema = new mongoose.Schema(
  {
    transfer_id: { type: Number, required: true, unique: true },
    transfer_order_number: { type: String, required: true, unique: true, trim: true },
    personnel_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PERSONNEL',
      required: true,
    },
    service_number: { type: String, required: true, trim: true },
    officer_name: { type: String, required: true },
    rank: { type: String, required: true },

    // Current posting
    current_district: { type: String, default: 'Shivamogga' },
    current_subdivision: { type: String, default: 'Shivamogga Sub-Division' },
    current_circle: { type: String, default: '' },
    current_station: { type: String, required: true },
    current_station_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'POLICE_STATION',
      default: null,
    },

    // New posting
    new_district: { type: String, default: 'Shivamogga' },
    new_subdivision: { type: String, default: '' },
    new_circle: { type: String, default: '' },
    new_station: { type: String, required: true },
    new_special_unit: { type: String, default: '' },
    new_reporting_officer: { type: String, default: '' },
    new_reporting_officer_svc: { type: String, default: '' },

    transfer_type: {
      type: String,
      enum: [
        'Administrative Transfer',
        'Requested Transfer',
        'Mutual Transfer',
        'Promotion-Based Posting',
        'Other',
      ],
      default: 'Administrative Transfer',
    },

    order_date: { type: Date, default: Date.now },
    effective_date: { type: Date, required: true },
    relieving_date: { type: Date, default: null },
    reporting_date: { type: Date, default: null },
    joined_at: { type: Date, default: null },

    status: {
      type: String,
      enum: [
        'DRAFT',
        'SUBMITTED',
        'UNDER_REVIEW',
        'APPROVED',
        'REJECTED',
        'RELIEVED',
        'AWAITING_JOINING',
        'JOINED',
        'COMPLETED',
      ],
      default: 'DRAFT',
    },

    remarks: { type: String, default: '' },
    transfer_order_doc: { type: String, default: '' },
    relieving_report_doc: { type: String, default: '' },
    joining_report_doc: { type: String, default: '' },

    created_by: { type: String, default: '' },
    approved_by: { type: String, default: '' },
    approved_at: { type: Date, default: null },
    relieved_by: { type: String, default: '' },
    joining_confirmed_by: { type: String, default: '' },

    approval_history: {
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
  { collection: 'transfer_orders', timestamps: true }
);

module.exports = mongoose.model('TRANSFER_ORDER', transferOrderSchema);
