## 1. Reframe the backend around agreements

- [x] 1.1 Isolate the current Moonbase escrow endpoints and mark them as legacy/non-MVP paths.
- [x] 1.2 Create the new backend module structure for users, projects, agreements, contracts, milestones, deliverables, AI, and blockchain concerns.
- [x] 1.3 Define shared enums and domain models for agreement status, milestone status, and blockchain status.

## 2. Add persistence for the hackathon workflow

- [x] 2.1 Add the persistence setup and environment configuration needed for the MVP source of truth.
- [x] 2.2 Implement storage for users, projects, agreements, specifications, contract versions, milestones, deliverables, blockchain records, and audit events.
- [x] 2.3 Seed or fixture the minimum demo data paths needed to exercise the lifecycle without manual database edits.

## 3. Build the agreement lifecycle API

- [x] 3.1 Implement `POST /users` and `GET /users/:id`.
- [x] 3.2 Implement `POST /projects` and `GET /projects/:id` with draft agreement creation.
- [x] 3.3 Implement `GET /agreements/:id`, `GET /agreements/:id/contracts`, and `GET /agreements/:id/milestones` as read endpoints for the demo.
- [x] 3.4 Implement `POST /agreements/:id/accept` with participant validation and signed-state transition.
- [x] 3.5 Implement `POST /milestones/:id/submit` and the backend state updates for submitted deliverables.

## 4. Add AI-backed processing with safe fallbacks

- [x] 4.1 Implement the AI service boundary for agreement extraction, contract generation, and deliverable review.
- [x] 4.2 Add schema validation and one-retry behavior for structured agreement extraction results.
- [x] 4.3 Implement `POST /projects/:id/structure` to create the agreement specification and milestones.
- [x] 4.4 Implement `POST /agreements/:id/generate-contract` to save markdown contract versions with the demo disclaimer.
- [x] 4.5 Implement `POST /milestones/:id/review` to persist AI review results without approving the milestone.
- [x] 4.6 Add fixture-backed AI mock mode controlled by configuration.

## 5. Replace escrow Solidity with the Arbitrum registry flow

- [x] 5.1 Create `DevEzAgreements.sol` with minimal agreement and milestone state for Arbitrum Sepolia.
- [x] 5.2 Add deployment configuration and scripts for Arbitrum Sepolia using the hackathon backend wallet.
- [x] 5.3 Replace `EscrowManager` with a blockchain service abstraction that supports real and mock implementations.
- [x] 5.4 Implement agreement registration on accepted contract hash with idempotency and blockchain status persistence.
- [x] 5.5 Implement milestone approval writes to Arbitrum Sepolia and persist transaction receipts/metadata.

## 6. Finish the demo path and verification loop

- [x] 6.1 Implement `GET /agreements/:id/blockchain` and ensure `GET /agreements/:id` includes lifecycle, AI, and blockchain data.
- [x] 6.2 Add audit event creation for project creation, AI processing, contract generation, acceptance, blockchain registration, deliverable submission, review, and approval.
- [x] 6.3 Add a happy-path demo script or API collection that exercises create -> structure -> generate -> accept -> register -> submit -> review -> approve.
- [x] 6.4 Verify the end-to-end Definition of Done on Arbitrum Sepolia and document the final demo commands and environment variables.
