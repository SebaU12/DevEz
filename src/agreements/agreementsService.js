const { HttpError } = require('../common/errors');
const { AgreementStatus, createId, now } = require('../common/domain');
const { appendAuditEvent } = require('../common/audit');

class AgreementsService {
    constructor(database) {
        this.database = database;
    }

    getAgreement(agreementId) {
        const data = this.database.read();
        const agreement = data.agreements.find((item) => item.id === agreementId);

        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        const project = data.projects.find((item) => item.id === agreement.projectId) || null;
        const client = data.users.find((item) => item.id === agreement.clientId) || null;
        const freelancer = data.users.find((item) => item.id === agreement.freelancerId) || null;
        const contracts = data.contracts
            .filter((contract) => contract.agreementId === agreement.id)
            .sort((left, right) => right.version - left.version);
        const latestContract = contracts[0] || null;
        const blockchain = data.blockchainRecords.find((item) => item.agreementId === agreement.id) || null;
        const acceptances = data.agreementAcceptances.filter((item) => item.agreementId === agreement.id);
        const specification = data.agreementSpecifications.find((item) => item.agreementId === agreement.id) || null;

        const milestones = data.milestones
            .filter((item) => item.agreementId === agreement.id)
            .sort((left, right) => left.position - right.position)
            .map((milestone) => {
                const deliverable = data.deliverables
                    .filter((item) => item.milestoneId === milestone.id)
                    .sort((left, right) => new Date(right.submittedAt) - new Date(left.submittedAt))[0] || null;
                const aiReview = data.aiReviews
                    .filter((item) => item.milestoneId === milestone.id)
                    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))[0] || null;

                return {
                    ...milestone,
                    deliverable,
                    aiReview
                };
            });

        return {
            id: agreement.id,
            status: agreement.status,
            blockchainStatus: agreement.blockchainStatus,
            project,
            client,
            freelancer,
            specification,
            contract: latestContract ? {
                id: latestContract.id,
                version: latestContract.version,
                status: latestContract.status,
                hash: latestContract.hash,
                generatedByAI: latestContract.generatedByAI,
                createdAt: latestContract.createdAt
            } : null,
            contracts,
            acceptances,
            blockchain,
            milestones,
            createdAt: agreement.createdAt,
            updatedAt: agreement.updatedAt
        };
    }

    getContractGenerationContext(agreementId) {
        const data = this.database.read();
        const agreement = data.agreements.find((item) => item.id === agreementId);

        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        if (agreement.status !== AgreementStatus.STRUCTURED) {
            throw new HttpError(400, 'Agreement must be STRUCTURED before generating a contract');
        }

        const specification = data.agreementSpecifications.find((item) => item.agreementId === agreement.id);
        if (!specification) {
            throw new HttpError(400, 'Agreement specification not found');
        }

        const client = data.users.find((item) => item.id === agreement.clientId);
        const freelancer = data.users.find((item) => item.id === agreement.freelancerId);

        return {
            agreement,
            specification,
            milestones: data.milestones
                .filter((item) => item.agreementId === agreement.id)
                .sort((left, right) => left.position - right.position),
            client,
            freelancer
        };
    }

    saveGeneratedContract(agreementId, content) {
        return this.database.update((data) => {
            const agreement = data.agreements.find((item) => item.id === agreementId);

            if (!agreement) {
                throw new HttpError(404, 'Agreement not found');
            }

            if (agreement.status !== AgreementStatus.STRUCTURED) {
                throw new HttpError(400, 'Agreement must be STRUCTURED before generating a contract');
            }

            const currentVersions = data.contracts.filter((contract) => contract.agreementId === agreementId);
            const version = currentVersions.length + 1;
            const contractId = createId();
            const timestamp = now();

            const contract = {
                id: contractId,
                agreementId,
                version,
                content,
                hash: null,
                status: 'FINAL',
                generatedByAI: true,
                createdAt: timestamp
            };

            data.contracts.push(contract);
            agreement.latestContractId = contractId;
            agreement.status = AgreementStatus.WAITING_SIGNATURES;
            agreement.updatedAt = timestamp;
            appendAuditEvent(data, agreementId, 'CONTRACT_GENERATED', {
                contractId,
                version
            });

            return {
                agreementId,
                status: agreement.status,
                contract
            };
        });
    }

    acceptAgreement(agreementId, input) {
        return this.database.update((data) => {
            const agreement = data.agreements.find((item) => item.id === agreementId);

            if (!agreement) {
                throw new HttpError(404, 'Agreement not found');
            }

            const user = data.users.find((item) => item.id === input.userId);
            if (!user) {
                throw new HttpError(404, 'User not found');
            }

            if (user.id !== agreement.clientId && user.id !== agreement.freelancerId) {
                throw new HttpError(403, 'Only agreement participants can accept the agreement');
            }

            const latestContract = data.contracts
                .filter((contract) => contract.agreementId === agreementId)
                .sort((left, right) => right.version - left.version)[0] || null;

            if (!latestContract) {
                throw new HttpError(400, 'Agreement does not have a generated contract yet');
            }

            if (![AgreementStatus.WAITING_SIGNATURES, AgreementStatus.SIGNED].includes(agreement.status)) {
                throw new HttpError(400, 'Agreement is not ready for signatures');
            }

            const timestamp = now();
            let acceptance = data.agreementAcceptances.find((item) => item.agreementId === agreementId && item.userId === user.id);

            if (acceptance) {
                acceptance.accepted = true;
                acceptance.walletAddress = input.walletAddress || acceptance.walletAddress || null;
                acceptance.acceptedAt = timestamp;
            } else {
                acceptance = {
                    id: createId(),
                    agreementId,
                    userId: user.id,
                    accepted: true,
                    walletAddress: input.walletAddress || null,
                    acceptedAt: timestamp
                };

                data.agreementAcceptances.push(acceptance);
            }

            const acceptedUserIds = new Set(
                data.agreementAcceptances
                    .filter((item) => item.agreementId === agreementId && item.accepted)
                    .map((item) => item.userId)
            );

            if (acceptedUserIds.has(agreement.clientId) && acceptedUserIds.has(agreement.freelancerId)) {
                agreement.status = AgreementStatus.SIGNED;
            } else {
                agreement.status = AgreementStatus.WAITING_SIGNATURES;
            }

            agreement.updatedAt = timestamp;
            appendAuditEvent(
                data,
                agreementId,
                user.id === agreement.clientId ? 'CLIENT_ACCEPTED' : 'FREELANCER_ACCEPTED',
                { userId: user.id, agreementStatus: agreement.status }
            );

            return {
                agreementId,
                status: agreement.status,
                acceptance
            };
        });
    }

    activateAgreement(agreementId) {
        return this.database.update((data) => {
            const agreement = data.agreements.find((item) => item.id === agreementId);

            if (!agreement) {
                throw new HttpError(404, 'Agreement not found');
            }

            agreement.status = AgreementStatus.ACTIVE;
            agreement.updatedAt = now();
            return agreement;
        });
    }
}

module.exports = AgreementsService;
