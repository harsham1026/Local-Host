const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    actor_id: { type: String, required: true },
    actor_role: { type: String, default: 'SYSTEM' },
    action: { type: String, required: true },
    target_collection: { type: String, required: true },
    target_id: { type: String, required: true },
    reason: { type: String, default: '' },
    changes: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
  },
  { collection: 'audit_logs' }
);

module.exports = mongoose.model('AUDIT_LOG', auditLogSchema);
