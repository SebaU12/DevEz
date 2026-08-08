const { createId, now, AgreementStatus, BlockchainStatus, MilestoneStatus, UserRole } = require('../common/domain');

function seedDemoData(database) {
    return database.update((data) => {
        if (data.users.length > 0 || data.projects.length > 0 || data.agreements.length > 0) {
            return {
                seeded: false,
                reason: 'Database already contains records'
            };
        }

        const clientId = createId();
        const freelancerId = createId();
        const agreementId = createId();
        const projectId = createId();
        const milestoneId = createId();

        data.users.push({
            id: clientId,
            name: 'Startup XYZ',
            email: 'client@example.com',
            role: UserRole.CLIENT,
            walletAddress: null,
            createdAt: now()
        });

        data.users.push({
            id: freelancerId,
            name: 'Freelancer Dev',
            email: 'freelancer@example.com',
            role: UserRole.FREELANCER,
            walletAddress: null,
            createdAt: now()
        });

        data.projects.push({
            id: projectId,
            title: 'Ecommerce for startup',
            rawDescription: 'Need an ecommerce app with login, products, cart, and checkout.',
            clientId,
            freelancerId,
            agreementId,
            createdAt: now()
        });

        data.agreements.push({
            id: agreementId,
            projectId,
            clientId,
            freelancerId,
            status: AgreementStatus.DRAFT,
            blockchainStatus: BlockchainStatus.NOT_STARTED,
            latestContractId: null,
            createdAt: now(),
            updatedAt: now()
        });

        data.milestones.push({
            id: milestoneId,
            agreementId,
            title: 'Frontend',
            description: 'Build the ecommerce frontend',
            amount: 400,
            position: 1,
            acceptanceCriteria: ['Functional login', 'Product catalog', 'Working cart', 'Responsive layout'],
            status: MilestoneStatus.PENDING,
            blockchainMilestoneId: null,
            createdAt: now(),
            updatedAt: now()
        });

        return {
            seeded: true,
            clientId,
            freelancerId,
            projectId,
            agreementId,
            milestoneId
        };
    });
}

module.exports = seedDemoData;
