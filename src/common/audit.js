const { createId, now } = require('./domain');

function appendAuditEvent(data, agreementId, type, payload) {
    data.auditEvents.push({
        id: createId(),
        agreementId,
        type,
        payload,
        createdAt: now()
    });
}

module.exports = {
    appendAuditEvent
};
