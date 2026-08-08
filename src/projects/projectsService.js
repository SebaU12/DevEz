const { HttpError } = require('../common/errors');
const { AgreementStatus, BlockchainStatus, MilestoneStatus, UserRole, createId, now } = require('../common/domain');
const { appendAuditEvent } = require('../common/audit');

class ProjectsService {
    constructor(database) {
        this.database = database;
    }

    createProject(input) {
        return this.database.update((data) => {
            const client = data.users.find((user) => user.id === input.clientId);
            const freelancer = data.users.find((user) => user.id === input.freelancerId);

            if (!client) {
                throw new HttpError(404, 'Client user not found');
            }

            if (!freelancer) {
                throw new HttpError(404, 'Freelancer user not found');
            }

            if (client.role !== UserRole.CLIENT) {
                throw new HttpError(400, 'clientId must belong to a CLIENT user');
            }

            if (freelancer.role !== UserRole.FREELANCER) {
                throw new HttpError(400, 'freelancerId must belong to a FREELANCER user');
            }

            if (client.id === freelancer.id) {
                throw new HttpError(400, 'Client and freelancer must be different users');
            }

            const projectId = createId();
            const agreementId = createId();
            const timestamp = now();

            const project = {
                id: projectId,
                title: String(input.title).trim(),
                rawDescription: String(input.rawDescription).trim(),
                clientId: client.id,
                freelancerId: freelancer.id,
                agreementId,
                createdAt: timestamp
            };

            const agreement = {
                id: agreementId,
                projectId,
                clientId: client.id,
                freelancerId: freelancer.id,
                status: AgreementStatus.DRAFT,
                blockchainStatus: BlockchainStatus.NOT_STARTED,
                latestContractId: null,
                createdAt: timestamp,
                updatedAt: timestamp
            };

            data.projects.push(project);
            data.agreements.push(agreement);
            appendAuditEvent(data, agreementId, 'PROJECT_CREATED', {
                projectId,
                clientId: client.id,
                freelancerId: freelancer.id
            });

            return {
                ...project,
                status: agreement.status,
                agreementId
            };
        });
    }

    getProject(projectId) {
        const data = this.database.read();
        const project = data.projects.find((item) => item.id === projectId);

        if (!project) {
            throw new HttpError(404, 'Project not found');
        }

        const agreement = data.agreements.find((item) => item.id === project.agreementId) || null;

        return {
            ...project,
            agreement: agreement ? {
                id: agreement.id,
                status: agreement.status,
                blockchainStatus: agreement.blockchainStatus
            } : null
        };
    }

    getProjectRecord(projectId) {
        const data = this.database.read();
        const project = data.projects.find((item) => item.id === projectId);

        if (!project) {
            throw new HttpError(404, 'Project not found');
        }

        return project;
    }

    applyStructuredAgreement(projectId, structuredAgreement) {
        return this.database.update((data) => {
            const project = data.projects.find((item) => item.id === projectId);

            if (!project) {
                throw new HttpError(404, 'Project not found');
            }

            const agreement = data.agreements.find((item) => item.id === project.agreementId);

            if (!agreement) {
                throw new HttpError(404, 'Agreement not found');
            }

            if (![AgreementStatus.DRAFT, AgreementStatus.STRUCTURED].includes(agreement.status)) {
                throw new HttpError(400, 'Only draft or structured agreements can be restructured');
            }

            const timestamp = now();
            const existingSpecIndex = data.agreementSpecifications.findIndex((item) => item.agreementId === agreement.id);
            const specification = {
                id: createId(),
                agreementId: agreement.id,
                title: structuredAgreement.title,
                description: structuredAgreement.description,
                scope: structuredAgreement.scope,
                exclusions: structuredAgreement.exclusions,
                technologies: structuredAgreement.technologies,
                startDate: structuredAgreement.startDate || null,
                deadline: structuredAgreement.deadline || null,
                totalPrice: structuredAgreement.totalPrice,
                currency: structuredAgreement.currency,
                revisions: structuredAgreement.revisions || null,
                assumptions: structuredAgreement.assumptions,
                createdAt: timestamp,
                updatedAt: timestamp
            };

            if (existingSpecIndex >= 0) {
                data.agreementSpecifications[existingSpecIndex] = specification;
            } else {
                data.agreementSpecifications.push(specification);
            }

            const milestoneIds = new Set(
                data.milestones.filter((milestone) => milestone.agreementId === agreement.id).map((milestone) => milestone.id)
            );

            data.milestones = data.milestones.filter((milestone) => milestone.agreementId !== agreement.id);
            data.deliverables = data.deliverables.filter((deliverable) => !milestoneIds.has(deliverable.milestoneId));
            data.aiReviews = data.aiReviews.filter((review) => !milestoneIds.has(review.milestoneId));

            structuredAgreement.milestones.forEach((milestone, index) => {
                data.milestones.push({
                    id: createId(),
                    agreementId: agreement.id,
                    title: milestone.title,
                    description: milestone.description,
                    amount: milestone.amount,
                    position: index + 1,
                    acceptanceCriteria: milestone.acceptanceCriteria,
                    status: MilestoneStatus.PENDING,
                    blockchainMilestoneId: null,
                    createdAt: timestamp,
                    updatedAt: timestamp
                });
            });

            agreement.status = AgreementStatus.STRUCTURED;
            agreement.updatedAt = timestamp;
            appendAuditEvent(data, agreement.id, 'AI_REQUIREMENTS_GENERATED', {
                projectId: project.id,
                milestoneCount: structuredAgreement.milestones.length
            });

            return {
                projectId: project.id,
                agreementId: agreement.id,
                status: agreement.status,
                specification,
                milestones: data.milestones
                    .filter((milestone) => milestone.agreementId === agreement.id)
                    .sort((left, right) => left.position - right.position)
            };
        });
    }
}

module.exports = ProjectsService;
