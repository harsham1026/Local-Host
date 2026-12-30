const { EventEmitter } = require('events');

const alertBus = new EventEmitter();
alertBus.setMaxListeners(200);

function emitSupervisorAlert(alertDoc) {
  if (!alertDoc) return;
  alertBus.emit('alert', alertDoc);
}

function emitOfficerNotify(payload) {
  if (!payload) return;
  alertBus.emit('officer-notify', {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    ...payload,
  });
}

module.exports = { alertBus, emitSupervisorAlert, emitOfficerNotify };
