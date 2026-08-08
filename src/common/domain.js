const crypto = require('crypto');

const UserRole = Object.freeze({
    CLIENT: 'CLIENT',
    FREELANCER: 'FREELANCER'
});

const AgreementStatus = Object.freeze({
    DRAFT: 'DRAFT',
    STRUCTURED: 'STRUCTURED',
    CONTRACT_GENERATED: 'CONTRACT_GENERATED',
    WAITING_SIGNATURES: 'WAITING_SIGNATURES',
    SIGNED: 'SIGNED',
    ACTIVE: 'ACTIVE',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED'
});

const MilestoneStatus = Object.freeze({
    PENDING: 'PENDING',
    IN_PROGRESS: 'IN_PROGRESS',
    SUBMITTED: 'SUBMITTED',
    AI_REVIEWED: 'AI_REVIEWED',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED'
});

const BlockchainStatus = Object.freeze({
    NOT_STARTED: 'NOT_STARTED',
    PENDING: 'PENDING',
    CONFIRMED: 'CONFIRMED',
    FAILED: 'FAILED'
});

function now() {
    return new Date().toISOString();
}

function createId() {
    return crypto.randomUUID();
}

function createEmptyStore() {
    return {
        users: [],
        projects: [],
        agreements: [],
        agreementSpecifications: [],
        contracts: [],
        agreementAcceptances: [],
        milestones: [],
        deliverables: [],
        aiReviews: [],
        blockchainRecords: [],
        auditEvents: []
    };
}

module.exports = {
    UserRole,
    AgreementStatus,
    MilestoneStatus,
    BlockchainStatus,
    now,
    createId,
    createEmptyStore
};
