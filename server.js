require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const JsonDatabase = require('./src/database/JsonDatabase');
const UsersService = require('./src/users/usersService');
const ProjectsService = require('./src/projects/projectsService');
const AgreementsService = require('./src/agreements/agreementsService');
const ContractsService = require('./src/contracts/contractsService');
const MilestonesService = require('./src/milestones/milestonesService');
const AIService = require('./src/ai/AIService');
const BlockchainService = require('./src/blockchain/BlockchainService');
const { HttpError } = require('./src/common/errors');

const app = express();
const PORT = process.env.PORT || 3000;
const database = new JsonDatabase();

const usersService = new UsersService(database);
const projectsService = new ProjectsService(database);
const agreementsService = new AgreementsService(database);
const contractsService = new ContractsService(database);
const milestonesService = new MilestonesService(database);
const aiService = new AIService(database);
const blockchainService = new BlockchainService(database);

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        error: 'Too many requests',
        retryAfter: '15 minutes'
    }
});

app.use(limiter);
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

function asyncHandler(handler) {
    return async (req, res, next) => {
        try {
            await handler(req, res, next);
        } catch (error) {
            next(error);
        }
    };
}

function requireBodyFields(fields, body) {
    for (const field of fields) {
        if (body[field] === undefined || body[field] === null || body[field] === '') {
            throw new HttpError(400, `Field '${field}' is required`);
        }
    }
}

app.get('/api/health', asyncHandler(async (req, res) => {
    const stats = database.getStats();

    res.json({
        status: 'OK',
        app: 'DevEz Backend MVP',
        timestamp: new Date().toISOString(),
        persistence: {
            mode: 'json-file',
            filePath: stats.filePath,
            dataCounts: stats.counts
        },
        integrations: {
            aiMode: aiService.getMode(),
            blockchainMode: blockchainService.getMode()
        },
        version: '2.0.0-mvp'
    });
}));

app.post('/api/users', asyncHandler(async (req, res) => {
    requireBodyFields(['name', 'email', 'role'], req.body);
    const user = usersService.createUser(req.body);

    res.status(201).json(user);
}));

app.get('/api/users/:id', asyncHandler(async (req, res) => {
    const user = usersService.getUser(req.params.id);
    res.json(user);
}));

app.post('/api/projects', asyncHandler(async (req, res) => {
    requireBodyFields(['title', 'clientId', 'freelancerId'], req.body);
    const payload = {
        title: req.body.title,
        rawDescription: req.body.rawDescription || req.body.description,
        clientId: req.body.clientId,
        freelancerId: req.body.freelancerId
    };

    requireBodyFields(['rawDescription'], payload);

    const project = projectsService.createProject(payload);
    res.status(201).json(project);
}));

app.get('/api/projects/:id', asyncHandler(async (req, res) => {
    const project = projectsService.getProject(req.params.id);
    res.json(project);
}));

app.post('/api/projects/:id/structure', asyncHandler(async (req, res) => {
    const project = projectsService.getProjectRecord(req.params.id);
    const structuredAgreement = await aiService.extractAgreement(project.rawDescription);
    const result = projectsService.applyStructuredAgreement(project.id, structuredAgreement);

    res.json(result);
}));

app.get('/api/agreements/:id', asyncHandler(async (req, res) => {
    const agreement = agreementsService.getAgreement(req.params.id);
    res.json(agreement);
}));

app.get('/api/agreements/:id/contracts', asyncHandler(async (req, res) => {
    const contracts = contractsService.getContractsByAgreement(req.params.id);
    res.json({
        agreementId: req.params.id,
        contracts
    });
}));

app.get('/api/agreements/:id/milestones', asyncHandler(async (req, res) => {
    const milestones = milestonesService.getMilestonesByAgreement(req.params.id);
    res.json({
        agreementId: req.params.id,
        milestones
    });
}));

app.post('/api/agreements/:id/accept', asyncHandler(async (req, res) => {
    requireBodyFields(['userId'], req.body);
    const result = agreementsService.acceptAgreement(req.params.id, req.body);

    if (result.status === 'SIGNED' && blockchainService.getMode() !== 'disabled') {
        result.blockchain = await blockchainService.registerAgreement(req.params.id);
    }

    res.json(result);
}));

app.post('/api/agreements/:id/generate-contract', asyncHandler(async (req, res) => {
    const agreementContext = agreementsService.getContractGenerationContext(req.params.id);
    const contractContent = await aiService.generateContract(agreementContext);
    const result = agreementsService.saveGeneratedContract(req.params.id, contractContent);

    res.status(201).json(result);
}));

app.post('/api/milestones/:id/submit', asyncHandler(async (req, res) => {
    requireBodyFields(['description'], req.body);
    const result = milestonesService.submitDeliverable(req.params.id, req.body);
    res.status(201).json(result);
}));

app.post('/api/milestones/:id/review', asyncHandler(async (req, res) => {
    const reviewContext = milestonesService.getReviewContext(req.params.id);
    const review = await aiService.reviewDeliverable(reviewContext.milestone, reviewContext.deliverable);
    const result = milestonesService.storeReview(req.params.id, review);

    res.status(201).json(result);
}));

app.post('/api/milestones/:id/approve', asyncHandler(async (req, res) => {
    requireBodyFields(['userId'], req.body);
    milestonesService.getApprovalContext(req.params.id, req.body.userId);
    const blockchainResult = await blockchainService.approveMilestone(req.params.id);
    const result = milestonesService.markApproved(req.params.id, req.body.userId, blockchainResult);

    res.json(result);
}));

app.get('/api/agreements/:id/blockchain', asyncHandler(async (req, res) => {
    const blockchain = blockchainService.getAgreementBlockchainState(req.params.id);
    res.json(blockchain);
}));

app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found',
        message: `The route ${req.method} ${req.path} does not exist`,
        availableRoutes: [
            'GET /api/health',
            'POST /api/users',
            'GET /api/users/:id',
            'POST /api/projects',
            'GET /api/projects/:id',
            'POST /api/projects/:id/structure',
            'GET /api/agreements/:id',
            'GET /api/agreements/:id/blockchain',
            'GET /api/agreements/:id/contracts',
            'GET /api/agreements/:id/milestones',
            'POST /api/agreements/:id/generate-contract',
            'POST /api/agreements/:id/accept',
            'POST /api/milestones/:id/submit',
            'POST /api/milestones/:id/review',
            'POST /api/milestones/:id/approve'
        ]
    });
});

app.use((error, req, res, next) => {
    if (error instanceof HttpError) {
        return res.status(error.statusCode).json({
            error: error.name,
            message: error.message,
            details: error.details || null
        });
    }

    console.error('Unhandled server error:', error);
    res.status(500).json({
        error: 'InternalServerError',
        message: 'An unexpected error occurred'
    });
});

app.listen(PORT, () => {
    console.log('DevEz backend server started');
    console.log(`URL: http://localhost:${PORT}`);
    console.log(`Data file: ${database.getFilePath()}`);
});
