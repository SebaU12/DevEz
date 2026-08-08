require('dotenv').config();
const axios = require('axios');

const API_BASE_URL = `http://localhost:${process.env.PORT || 3000}/api`;
const RETRY_ATTEMPTS = Number(process.env.DEMO_FLOW_RETRY_ATTEMPTS || 3);
const RETRY_DELAY_MS = Number(process.env.DEMO_FLOW_RETRY_DELAY_MS || 1500);

async function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatError(error) {
    if (error.response) {
        return JSON.stringify(error.response.data);
    }

    return error.message;
}

async function retryRequest(label, operation, attempts = RETRY_ATTEMPTS) {
    let lastError = null;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            return await operation();
        } catch (error) {
            lastError = error;

            if (attempt === attempts) {
                break;
            }

            console.log(`[demo-flow] ${label} failed on attempt ${attempt}/${attempts}: ${formatError(error)}`);
            console.log(`[demo-flow] Retrying ${label} in ${RETRY_DELAY_MS}ms...`);
            await delay(RETRY_DELAY_MS);
        }
    }

    throw lastError;
}

async function main() {
    const clientUser = await axios.post(`${API_BASE_URL}/users`, {
        name: 'Demo Client',
        email: `client-${Date.now()}@example.com`,
        role: 'CLIENT',
        walletAddress: '0x1111111111111111111111111111111111111111'
    });

    const freelancerUser = await axios.post(`${API_BASE_URL}/users`, {
        name: 'Demo Freelancer',
        email: `freelancer-${Date.now()}@example.com`,
        role: 'FREELANCER',
        walletAddress: '0x2222222222222222222222222222222222222222'
    });

    const project = await axios.post(`${API_BASE_URL}/projects`, {
        title: 'Demo ecommerce',
        description: 'Need an ecommerce app with login, catalog, cart, checkout, and a launch-ready frontend.',
        clientId: clientUser.data.id,
        freelancerId: freelancerUser.data.id
    });

    const structure = await retryRequest('project structure', () =>
        axios.post(`${API_BASE_URL}/projects/${project.data.id}/structure`)
    );
    const agreementId = structure.data.agreementId;
    const firstMilestoneId = structure.data.milestones[0].id;

    await retryRequest('contract generation', () =>
        axios.post(`${API_BASE_URL}/agreements/${agreementId}/generate-contract`)
    );
    await axios.post(`${API_BASE_URL}/agreements/${agreementId}/accept`, { userId: clientUser.data.id });
    await axios.post(`${API_BASE_URL}/agreements/${agreementId}/accept`, { userId: freelancerUser.data.id });
    await axios.post(`${API_BASE_URL}/milestones/${firstMilestoneId}/submit`, {
        description: 'Frontend completed and deployed.',
        repositoryUrl: 'https://github.com/example/project',
        deploymentUrl: 'https://demo.example.com'
    });
    await retryRequest('milestone review', () =>
        axios.post(`${API_BASE_URL}/milestones/${firstMilestoneId}/review`)
    );
    await axios.post(`${API_BASE_URL}/milestones/${firstMilestoneId}/approve`, { userId: clientUser.data.id });

    const agreement = await axios.get(`${API_BASE_URL}/agreements/${agreementId}`);
    console.log(JSON.stringify(agreement.data, null, 2));
}

if (require.main === module) {
    main().catch((error) => {
        if (error.response) {
            console.error(JSON.stringify(error.response.data, null, 2));
        } else {
            console.error(error.message);
        }
        process.exit(1);
    });
}

module.exports = main;
