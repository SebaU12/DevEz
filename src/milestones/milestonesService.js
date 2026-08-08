const { HttpError } = require('../common/errors');
const { MilestoneStatus, createId, now } = require('../common/domain');
const { appendAuditEvent } = require('../common/audit');

class MilestonesService {
    constructor(database) {
        this.database = database;
    }

    getMilestonesByAgreement(agreementId) {
        const data = this.database.read();
        const agreement = data.agreements.find((item) => item.id === agreementId);

        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        return data.milestones
            .filter((item) => item.agreementId === agreementId)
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
    }

    submitDeliverable(milestoneId, input) {
        return this.database.update((data) => {
            const milestone = data.milestones.find((item) => item.id === milestoneId);

            if (!milestone) {
                throw new HttpError(404, 'Milestone not found');
            }

            if (milestone.status === MilestoneStatus.APPROVED) {
                throw new HttpError(400, 'Approved milestones cannot receive new deliverables');
            }

            const agreement = data.agreements.find((item) => item.id === milestone.agreementId);
            if (!agreement) {
                throw new HttpError(404, 'Agreement not found for milestone');
            }

            const submittedBy = input.submittedBy || agreement.freelancerId;
            const submitter = data.users.find((item) => item.id === submittedBy);

            if (!submitter) {
                throw new HttpError(404, 'Submitter user not found');
            }

            if (submitter.id !== agreement.freelancerId) {
                throw new HttpError(403, 'Only the agreement freelancer can submit deliverables');
            }

            const deliverable = {
                id: createId(),
                milestoneId,
                submittedBy: submitter.id,
                description: String(input.description).trim(),
                repositoryUrl: input.repositoryUrl || null,
                deploymentUrl: input.deploymentUrl || null,
                commitHash: input.commitHash || null,
                submittedAt: now()
            };

            data.deliverables.push(deliverable);
            milestone.status = MilestoneStatus.SUBMITTED;
            milestone.updatedAt = now();
            appendAuditEvent(data, milestone.agreementId, 'MILESTONE_SUBMITTED', {
                milestoneId,
                deliverableId: deliverable.id
            });

            return {
                milestoneId,
                milestoneStatus: milestone.status,
                deliverable
            };
        });
    }

    getReviewContext(milestoneId) {
        const data = this.database.read();
        const milestone = data.milestones.find((item) => item.id === milestoneId);

        if (!milestone) {
            throw new HttpError(404, 'Milestone not found');
        }

        const deliverable = data.deliverables
            .filter((item) => item.milestoneId === milestone.id)
            .sort((left, right) => new Date(right.submittedAt) - new Date(left.submittedAt))[0] || null;

        if (!deliverable) {
            throw new HttpError(400, 'Milestone does not have a deliverable to review');
        }

        return {
            milestone,
            deliverable
        };
    }

    storeReview(milestoneId, review) {
        return this.database.update((data) => {
            const milestone = data.milestones.find((item) => item.id === milestoneId);

            if (!milestone) {
                throw new HttpError(404, 'Milestone not found');
            }

            const deliverable = data.deliverables
                .filter((item) => item.milestoneId === milestone.id)
                .sort((left, right) => new Date(right.submittedAt) - new Date(left.submittedAt))[0] || null;

            if (!deliverable) {
                throw new HttpError(400, 'Milestone does not have a deliverable to review');
            }

            const record = {
                id: createId(),
                milestoneId,
                deliverableId: deliverable.id,
                result: review.result,
                score: review.score,
                summary: review.summary,
                criteria: review.criteria,
                rawResponse: review.rawResponse,
                createdAt: now()
            };

            data.aiReviews.push(record);
            milestone.status = MilestoneStatus.AI_REVIEWED;
            milestone.updatedAt = now();
            appendAuditEvent(data, milestone.agreementId, 'AI_REVIEW_COMPLETED', {
                milestoneId,
                reviewId: record.id,
                result: record.result,
                score: record.score
            });

            return {
                milestoneId,
                milestoneStatus: milestone.status,
                review: record
            };
        });
    }

    getApprovalContext(milestoneId, userId) {
        const data = this.database.read();
        const milestone = data.milestones.find((item) => item.id === milestoneId);

        if (!milestone) {
            throw new HttpError(404, 'Milestone not found');
        }

        const agreement = data.agreements.find((item) => item.id === milestone.agreementId);
        if (!agreement) {
            throw new HttpError(404, 'Agreement not found');
        }

        if (agreement.clientId !== userId) {
            throw new HttpError(403, 'Only the agreement client can approve milestones');
        }

        if (milestone.status !== MilestoneStatus.AI_REVIEWED) {
            throw new HttpError(400, 'Milestone must be AI_REVIEWED before approval');
        }

        return {
            agreement,
            milestone
        };
    }

    markApproved(milestoneId, userId, blockchainResult) {
        return this.database.update((data) => {
            const milestone = data.milestones.find((item) => item.id === milestoneId);

            if (!milestone) {
                throw new HttpError(404, 'Milestone not found');
            }

            const agreement = data.agreements.find((item) => item.id === milestone.agreementId);
            if (!agreement) {
                throw new HttpError(404, 'Agreement not found');
            }

            milestone.status = MilestoneStatus.APPROVED;
            milestone.updatedAt = now();
            milestone.blockchainTransactionHash = blockchainResult.transactionHash;
            milestone.blockchainBlockNumber = blockchainResult.blockNumber;

            const allApproved = data.milestones
                .filter((item) => item.agreementId === agreement.id)
                .every((item) => item.status === MilestoneStatus.APPROVED);

            if (allApproved) {
                agreement.status = 'COMPLETED';
                agreement.updatedAt = now();
            }

            appendAuditEvent(data, agreement.id, 'MILESTONE_APPROVED', {
                milestoneId,
                approvedBy: userId,
                transactionHash: blockchainResult.transactionHash
            });

            return {
                milestoneId,
                milestoneStatus: milestone.status,
                agreementStatus: agreement.status,
                blockchain: blockchainResult
            };
        });
    }
}

module.exports = MilestonesService;
