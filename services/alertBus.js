const { EventEmitter } = require('events');

const alertBus = new EventEmitter();
alertBus.setMaxListeners(200);

function emitSupervisorAlert(alertDoc) {
  if (!alertDoc) return;
  alertBus.emit('alert', alertDoc);
}

module.exports = { alertBus, emitSupervisorAlert };
