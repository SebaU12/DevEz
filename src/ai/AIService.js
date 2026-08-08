const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { z } = require('zod');

const { HttpError } = require('../common/errors');

const AgreementSchema = z.object({
    title: z.string(),
    description: z.string(),
    scope: z.array(z.string()),
    exclusions: z.array(z.string()),
    technologies: z.array(z.string()),
    startDate: z.string().nullable().optional(),
    deadline: z.string().nullable().optional(),
    totalPrice: z.number().nullable(),
    currency: z.string(),
    revisions: z.number().nullable().optional(),
    milestones: z.array(z.object({
        title: z.string(),
        description: z.string(),
        amount: z.number().nullable(),
        acceptanceCriteria: z.array(z.string())
    })).min(1),
    assumptions: z.array(z.string())
});

const ReviewSchema = z.object({
    result: z.enum(['PASS', 'PARTIAL', 'FAIL']),
    score: z.number().min(0).max(100),
    summary: z.string(),
    criteria: z.array(z.object({
        criterion: z.string(),
        status: z.enum(['PASS', 'PARTIAL', 'FAIL', 'UNKNOWN']),
        reason: z.string()
    }))
});

class AIService {
    constructor(database) {
        this.database = database;
        this.fixturesDir = path.join(process.cwd(), 'fixtures');
        this.openAIBaseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
        this.model = process.env.OPENAI_MODEL || 'gpt-5-mini';
    }

    getMode() {
        if (process.env.USE_AI_MOCK === 'true') {
            return 'mock';
        }

        if (process.env.OPENAI_API_KEY) {
            return 'live';
        }

        return 'disabled';
    }

    async extractAgreement(description) {
        return this.withValidatedRetry(async () => {
            if (this.getMode() === 'mock') {
                return this.readFixtureJson('agreement.json');
            }

            if (this.getMode() !== 'live') {
                throw new HttpError(503, 'AI service is disabled. Enable USE_AI_MOCK or provide OPENAI_API_KEY.');
            }

            const prompt = [
                'Transform the following freelance project description into structured JSON.',
                'Return JSON only.',
                'Use exactly this schema: { title: string, description: string, scope: string[], exclusions: string[], technologies: string[], totalPrice: number|null, currency: string, milestones: { title: string, description: string, amount: number|null, acceptanceCriteria: string[] }[], assumptions: string[] }.',
                'Important: scope, exclusions, technologies, and assumptions must be arrays of strings. milestones must be an array of objects, never an object map.',
                'If a value is unknown, use null for numbers and an empty array for lists.',
                '',
                description
            ].join('\n');

            const raw = await this.requestJsonCompletion(prompt);
            return this.normalizeAgreementPayload(this.parseJson(raw));
        }, AgreementSchema, 'Could not process project description');
    }

    async generateContract(context) {
        if (this.getMode() === 'mock') {
            return this.readFixtureText('contract.md');
        }

        if (this.getMode() !== 'live') {
            throw new HttpError(503, 'AI service is disabled. Enable USE_AI_MOCK or provide OPENAI_API_KEY.');
        }

        const prompt = [
            'Generate a markdown service agreement for a hackathon demo.',
            'It must include a disclaimer that it is a technology demonstration and not legal advice.',
            'Use the following agreement specification and milestones.',
            '',
            JSON.stringify(context, null, 2)
        ].join('\n');

        const content = await this.requestTextCompletion(prompt);
        return content.includes('not legal advice')
            ? content
            : `${content.trim()}\n\n---\n\nThis document is a technology demonstration and not legal advice.\n`;
    }

    async reviewDeliverable(milestone, deliverable) {
        return this.withValidatedRetry(async () => {
            if (this.getMode() === 'mock') {
                return this.readFixtureJson('review.json');
            }

            if (this.getMode() !== 'live') {
                throw new HttpError(503, 'AI service is disabled. Enable USE_AI_MOCK or provide OPENAI_API_KEY.');
            }

            const prompt = [
                'Review this milestone deliverable against the acceptance criteria.',
                'Return JSON only with result, score, summary, and criteria.',
                'Use exactly this schema: { result: PASS|PARTIAL|FAIL, score: number, summary: string, criteria: { criterion: string, status: PASS|PARTIAL|FAIL|UNKNOWN, reason: string }[] }.',
                'criteria must be an array, never an object map. Do not use REJECTED as result; use FAIL instead.',
                '',
                JSON.stringify({ milestone, deliverable }, null, 2)
            ].join('\n');

            const raw = await this.requestJsonCompletion(prompt);
            return this.normalizeReviewPayload(this.parseJson(raw));
        }, ReviewSchema, 'Could not review milestone deliverable');
    }

    async withValidatedRetry(executor, schema, message) {
        let lastError = null;

        for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
                const value = await executor();
                return schema.parse(value);
            } catch (error) {
                lastError = error;
            }
        }

        if (lastError instanceof HttpError) {
            throw lastError;
        }

        throw new HttpError(503, message, lastError ? lastError.message : null);
    }

    readFixtureJson(fileName) {
        return JSON.parse(fs.readFileSync(path.join(this.fixturesDir, fileName), 'utf8'));
    }

    readFixtureText(fileName) {
        return fs.readFileSync(path.join(this.fixturesDir, fileName), 'utf8');
    }

    async requestJsonCompletion(prompt) {
        const response = await axios.post(`${this.openAIBaseUrl}/chat/completions`, {
            model: this.model,
            response_format: { type: 'json_object' },
            messages: [
                {
                    role: 'system',
                    content: 'You are a backend service. Return only valid JSON.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ]
        }, {
            headers: {
                Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        return response.data.choices[0].message.content;
    }

    async requestTextCompletion(prompt) {
        const response = await axios.post(`${this.openAIBaseUrl}/chat/completions`, {
            model: this.model,
            messages: [
                {
                    role: 'system',
                    content: 'You are a backend service generating markdown contracts for a hackathon MVP.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ]
        }, {
            headers: {
                Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        return response.data.choices[0].message.content;
    }

    parseJson(content) {
        const sanitized = String(content).trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return JSON.parse(sanitized);
    }

    normalizeAgreementPayload(payload) {
        const normalized = payload && typeof payload === 'object' ? { ...payload } : {};

        normalized.title = this.toStringOrFallback(normalized.title, 'Untitled Agreement');
        normalized.description = this.toStringOrFallback(normalized.description, 'No description provided.');
        normalized.scope = this.toStringArray(normalized.scope);
        normalized.exclusions = this.toStringArray(normalized.exclusions);
        normalized.technologies = this.toStringArray(normalized.technologies);
        normalized.totalPrice = this.toNullableNumber(normalized.totalPrice);
        normalized.currency = this.toStringOrFallback(normalized.currency, 'USD');
        normalized.revisions = this.toNullableNumber(normalized.revisions);
        normalized.assumptions = this.toStringArray(normalized.assumptions);
        normalized.startDate = this.toNullableString(normalized.startDate);
        normalized.deadline = this.toNullableString(normalized.deadline);
        normalized.milestones = this.normalizeMilestones(normalized.milestones, normalized.scope);

        if (normalized.scope.length === 0 && normalized.milestones.length > 0) {
            normalized.scope = normalized.milestones.map((milestone) => milestone.title);
        }

        return normalized;
    }

    normalizeReviewPayload(payload) {
        const normalized = payload && typeof payload === 'object' ? { ...payload } : {};

        normalized.result = this.normalizeReviewResult(normalized.result);
        normalized.score = this.normalizeScore(normalized.score, normalized.result);
        normalized.summary = this.toStringOrFallback(normalized.summary, 'No summary provided.');
        normalized.criteria = this.normalizeReviewCriteria(normalized.criteria);

        if (normalized.criteria.length === 0) {
            normalized.criteria = [
                {
                    criterion: 'General deliverable review',
                    status: normalized.result === 'PASS' ? 'PASS' : normalized.result === 'PARTIAL' ? 'PARTIAL' : 'FAIL',
                    reason: normalized.summary
                }
            ];
        }

        return normalized;
    }

    normalizeMilestones(input, scope) {
        const items = this.toArray(input);

        if (items.length === 0 && Array.isArray(scope) && scope.length > 0) {
            return scope.map((entry, index) => ({
                title: this.toStringOrFallback(entry, `Milestone ${index + 1}`),
                description: `Deliver ${this.toStringOrFallback(entry, `milestone ${index + 1}`)}.`,
                amount: null,
                acceptanceCriteria: [this.toStringOrFallback(entry, `Milestone ${index + 1} completed`)]
            }));
        }

        return items.map((item, index) => this.normalizeMilestone(item, index)).filter(Boolean);
    }

    normalizeMilestone(item, index) {
        if (typeof item === 'string') {
            const title = item.trim() || `Milestone ${index + 1}`;
            return {
                title,
                description: `Deliver ${title}.`,
                amount: null,
                acceptanceCriteria: [title]
            };
        }

        if (!item || typeof item !== 'object') {
            return {
                title: `Milestone ${index + 1}`,
                description: `Deliver milestone ${index + 1}.`,
                amount: null,
                acceptanceCriteria: [`Milestone ${index + 1} completed`]
            };
        }

        const title = this.toStringOrFallback(
            item.title || item.name || item.milestone || item.phase,
            `Milestone ${index + 1}`
        );

        const description = this.toStringOrFallback(
            item.description || item.summary || item.details || item.deliverable,
            `Deliver ${title}.`
        );

        let acceptanceCriteria = this.toStringArray(
            item.acceptanceCriteria || item.criteria || item.requirements || item.checklist
        );

        if (acceptanceCriteria.length === 0 && item.tasks) {
            acceptanceCriteria = this.toStringArray(item.tasks);
        }

        if (acceptanceCriteria.length === 0 && Array.isArray(item.scope)) {
            acceptanceCriteria = this.toStringArray(item.scope);
        }

        if (acceptanceCriteria.length === 0) {
            acceptanceCriteria = [title];
        }

        return {
            title,
            description,
            amount: this.toNullableNumber(item.amount || item.price || item.budget),
            acceptanceCriteria
        };
    }

    normalizeReviewCriteria(value) {
        const items = this.toArray(value);

        return items.map((item, index) => {
            if (typeof item === 'string') {
                return {
                    criterion: item.trim() || `Criterion ${index + 1}`,
                    status: 'UNKNOWN',
                    reason: item.trim() || 'No reason provided.'
                };
            }

            if (!item || typeof item !== 'object') {
                return {
                    criterion: `Criterion ${index + 1}`,
                    status: 'UNKNOWN',
                    reason: 'No reason provided.'
                };
            }

            return {
                criterion: this.toStringOrFallback(item.criterion || item.title || item.name || item.requirement, `Criterion ${index + 1}`),
                status: this.normalizeCriterionStatus(item.status || item.result || item.outcome),
                reason: this.toStringOrFallback(item.reason || item.explanation || item.summary || item.notes, 'No reason provided.')
            };
        });
    }

    toArray(value) {
        if (Array.isArray(value)) {
            return value;
        }

        if (!value || typeof value !== 'object') {
            return [];
        }

        return Object.entries(value).map(([key, nested]) => {
            if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
                return { criterion: key, ...nested };
            }

            if (typeof nested === 'string') {
                return { criterion: key, reason: nested };
            }

            return nested;
        });
    }

    toStringArray(value) {
        if (Array.isArray(value)) {
            return value
                .flatMap((item) => {
                    if (typeof item === 'string') {
                        return [item.trim()];
                    }

                    if (item && typeof item === 'object') {
                        const direct = item.name || item.title || item.description || item.value || item.text;
                        if (typeof direct === 'string') {
                            return [direct.trim()];
                        }

                        return Object.values(item)
                            .filter((nested) => typeof nested === 'string')
                            .map((nested) => nested.trim());
                    }

                    return [];
                })
                .filter(Boolean);
        }

        if (value && typeof value === 'object') {
            return Object.entries(value)
                .flatMap(([key, nested]) => {
                    if (typeof nested === 'string') {
                        return nested.trim() ? [nested.trim()] : [key.trim()];
                    }

                    if (Array.isArray(nested)) {
                        const nestedValues = this.toStringArray(nested);
                        return nestedValues.length > 0 ? nestedValues : [key.trim()];
                    }

                    if (nested && typeof nested === 'object') {
                        const direct = nested.name || nested.title || nested.description || nested.value || nested.text;
                        if (typeof direct === 'string' && direct.trim()) {
                            return [direct.trim()];
                        }
                    }

                    return key.trim() ? [key.trim()] : [];
                })
                .filter(Boolean);
        }

        if (typeof value === 'string') {
            return value
                .split(/[\n,;]+/)
                .map((item) => item.trim())
                .filter(Boolean);
        }

        return [];
    }

    toNullableNumber(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }

        if (typeof value === 'number' && Number.isFinite(value)) {
            return value;
        }

        if (typeof value === 'string') {
            const sanitized = value.replace(/[^0-9.-]/g, '');
            if (!sanitized) {
                return null;
            }

            const parsed = Number(sanitized);
            return Number.isFinite(parsed) ? parsed : null;
        }

        return null;
    }

    toNullableString(value) {
        if (value === null || value === undefined || value === '') {
            return null;
        }

        return String(value).trim() || null;
    }

    toStringOrFallback(value, fallback) {
        if (value === null || value === undefined) {
            return fallback;
        }

        const stringValue = String(value).trim();
        return stringValue || fallback;
    }

    normalizeReviewResult(value) {
        const normalized = this.toStringOrFallback(value, 'PARTIAL').toUpperCase();

        if (['PASS', 'PARTIAL', 'FAIL'].includes(normalized)) {
            return normalized;
        }

        if (['REJECTED', 'FAILED', 'NO', 'NOT_MET'].includes(normalized)) {
            return 'FAIL';
        }

        if (['APPROVED', 'YES', 'MET'].includes(normalized)) {
            return 'PASS';
        }

        return 'PARTIAL';
    }

    normalizeCriterionStatus(value) {
        const normalized = this.toStringOrFallback(value, 'UNKNOWN').toUpperCase();

        if (['PASS', 'PARTIAL', 'FAIL', 'UNKNOWN'].includes(normalized)) {
            return normalized;
        }

        if (['REJECTED', 'FAILED', 'NO', 'NOT_MET'].includes(normalized)) {
            return 'FAIL';
        }

        if (['APPROVED', 'YES', 'MET'].includes(normalized)) {
            return 'PASS';
        }

        return 'UNKNOWN';
    }

    normalizeScore(value, result) {
        const numeric = this.toNullableNumber(value);
        if (numeric !== null) {
            return Math.max(0, Math.min(100, numeric));
        }

        if (result === 'PASS') {
            return 90;
        }

        if (result === 'FAIL') {
            return 40;
        }

        return 70;
    }
}

module.exports = AIService;
