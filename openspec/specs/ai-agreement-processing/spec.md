# ai-agreement-processing

## Purpose
TBD: Define AI-assisted agreement structuring, contract generation, and review for the Arbitrum MVP.

## Requirements

### Requirement: AI can structure informal project descriptions
The system SHALL transform a project's raw natural-language description into validated structured agreement data and draft milestones.

#### Scenario: Structure raw project description
- **WHEN** a consumer sends `POST /projects/:id/structure` for a project in `DRAFT`
- **THEN** the system requests structured output from the AI service, validates it, stores the resulting agreement specification and milestones, and moves the agreement to `STRUCTURED`

#### Scenario: Retry invalid structured output once
- **WHEN** the AI service returns malformed or schema-invalid structured output
- **THEN** the system retries the generation once before failing the request

#### Scenario: Reject unvalidated structured output
- **WHEN** structured output still fails validation after the allowed retry
- **THEN** the system returns an AI service error and does not persist partial agreement data

### Requirement: AI can generate demo contract markdown
The system SHALL generate a markdown contract from the structured agreement and milestone data and store it as a contract version for review and acceptance.

#### Scenario: Generate contract draft
- **WHEN** a consumer sends `POST /agreements/:id/generate-contract` for a structured agreement
- **THEN** the system produces markdown contract content, stores a new contract version, and marks the agreement as waiting for signatures

#### Scenario: Include demo disclaimer
- **WHEN** the system generates contract markdown for the hackathon MVP
- **THEN** the contract content states that it is a technology demonstration and not legal advice

### Requirement: AI can review milestone deliverables without making approval decisions
The system SHALL compare a submitted deliverable against milestone acceptance criteria and produce a structured review containing result, score, criteria-level findings, and summary.

#### Scenario: Review submitted deliverable
- **WHEN** a consumer sends `POST /milestones/:id/review` for a milestone with a stored deliverable
- **THEN** the system stores an AI review result and moves the milestone to `AI_REVIEWED`

#### Scenario: AI review does not approve milestone
- **WHEN** the AI service returns a passing review
- **THEN** the system records the review but leaves final milestone approval to an explicit client action

### Requirement: AI services support hackathon-safe fallback modes
The system SHALL support a fixture-backed AI mode for development and recovery when live AI calls are unavailable.

#### Scenario: Use AI mock mode
- **WHEN** AI mock mode is enabled by configuration
- **THEN** the system returns fixture-backed agreement structure, contract content, or review results through the same application interface used by live AI
