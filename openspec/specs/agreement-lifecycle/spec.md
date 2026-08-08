# agreement-lifecycle

## Purpose
TBD: Define the backend-managed agreement lifecycle for the Arbitrum MVP.

## Requirements

### Requirement: Backend can create participants and draft projects
The system SHALL allow the backend to create users with client or freelancer roles and create a project draft that links one client, one freelancer, and a raw project description.

#### Scenario: Create client user
- **WHEN** a consumer sends `POST /users` with a valid name, email, and `CLIENT` role
- **THEN** the system creates the user and returns a persisted user identifier

#### Scenario: Create freelancer user
- **WHEN** a consumer sends `POST /users` with a valid name, email, and `FREELANCER` role
- **THEN** the system creates the user and returns a persisted user identifier

#### Scenario: Create project draft
- **WHEN** a consumer sends `POST /projects` with title, raw description, client id, and freelancer id
- **THEN** the system creates a project and an associated agreement in `DRAFT` status

### Requirement: Backend maintains agreement lifecycle state
The system SHALL persist agreement lifecycle state across draft creation, AI structuring, contract generation, acceptances, activation, completion, and cancellation.

#### Scenario: Agreement becomes structured
- **WHEN** structured agreement data and milestones are successfully produced for a draft project
- **THEN** the agreement status becomes `STRUCTURED`

#### Scenario: Agreement waits for signatures after contract generation
- **WHEN** a contract version is generated for an agreement
- **THEN** the system stores the contract version and moves the agreement to `WAITING_SIGNATURES`

#### Scenario: Agreement becomes signed
- **WHEN** both the client and freelancer accept the latest contract version
- **THEN** the agreement status becomes `SIGNED`

#### Scenario: Agreement becomes active after blockchain confirmation
- **WHEN** the accepted contract hash is successfully registered on Arbitrum Sepolia
- **THEN** the agreement status becomes `ACTIVE`

### Requirement: Backend stores contract versions and acceptances
The system SHALL keep versioned contract documents and record individual client and freelancer acceptances against the active agreement.

#### Scenario: Save generated contract version
- **WHEN** `POST /agreements/:id/generate-contract` succeeds
- **THEN** the system stores a new contract version with its generated content and status

#### Scenario: Record individual acceptance
- **WHEN** a consumer sends `POST /agreements/:id/accept` with a valid agreement participant
- **THEN** the system records that acceptance without requiring the other participant to accept in the same request

#### Scenario: Reject non-participant acceptance
- **WHEN** a consumer sends `POST /agreements/:id/accept` for a user that is neither the client nor freelancer of the agreement
- **THEN** the system rejects the request and does not modify agreement acceptance state

### Requirement: Backend manages milestone execution and deliverables
The system SHALL allow milestones to move through pending, in-progress, submitted, AI-reviewed, approved, and rejected states while storing deliverable metadata.

#### Scenario: Submit milestone deliverable
- **WHEN** a consumer sends `POST /milestones/:id/submit` with description and optional repository/deployment URLs
- **THEN** the system stores a deliverable and moves the milestone to `SUBMITTED`

#### Scenario: Approve reviewed milestone
- **WHEN** the client approves a milestone after AI review and any blockchain write succeeds or is queued according to system policy
- **THEN** the milestone becomes `APPROVED`

#### Scenario: Reject reviewed milestone
- **WHEN** a client rejects a reviewed milestone
- **THEN** the milestone becomes `REJECTED` and can later return to `SUBMITTED` after a new deliverable is provided

### Requirement: Backend exposes a full agreement lifecycle view
The system SHALL provide an aggregated agreement response that includes project context, participants, contract metadata, blockchain state, milestones, deliverables, and AI review results.

#### Scenario: Retrieve agreement lifecycle snapshot
- **WHEN** a consumer sends `GET /agreements/:id`
- **THEN** the response includes agreement status, client/freelancer identity, latest contract metadata, blockchain record, and milestone-level deliverable/review state
