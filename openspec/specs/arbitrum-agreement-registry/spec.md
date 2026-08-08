# arbitrum-agreement-registry

## Purpose
TBD: Define blockchain registration and milestone approval behavior for the Arbitrum MVP.

## Requirements

### Requirement: Backend can register accepted agreements on Arbitrum Sepolia
The system SHALL register an agreement on Arbitrum Sepolia after both parties accept the latest contract version and the backend computes the final SHA-256 contract hash.

#### Scenario: Register accepted agreement
- **WHEN** an agreement has client and freelancer acceptances and a final contract version
- **THEN** the backend computes the contract hash, calls the blockchain service to create the agreement on Arbitrum Sepolia, and stores a blockchain record

#### Scenario: Prevent duplicate agreement registration
- **WHEN** blockchain registration is requested for an agreement whose blockchain status is already `CONFIRMED`
- **THEN** the system returns the existing blockchain record instead of creating a second on-chain agreement

#### Scenario: Preserve signed state on blockchain failure
- **WHEN** the agreement registration transaction fails
- **THEN** the agreement remains signed, the blockchain status becomes `FAILED`, and the system preserves enough metadata to retry later

### Requirement: Smart contract stores minimal verifiable agreement state
The system SHALL use a Solidity contract that stores only the data needed to verify participant identities, contract hash, agreement status, milestone titles, milestone statuses, and timestamps.

#### Scenario: Create agreement in Solidity registry
- **WHEN** the blockchain service creates an agreement on-chain
- **THEN** the contract stores the client, freelancer, contract hash, and milestone titles under a new blockchain agreement id

#### Scenario: Complete agreement when all milestones are approved
- **WHEN** the last milestone for an agreement is approved on-chain
- **THEN** the Solidity contract marks the agreement as completed

### Requirement: Backend can register milestone approvals on Arbitrum Sepolia
The system SHALL register milestone approval on-chain only after a client approval action occurs in the backend workflow.

#### Scenario: Approve milestone on-chain
- **WHEN** a client approves a reviewed milestone through `POST /milestones/:id/approve`
- **THEN** the backend calls the blockchain service to approve the corresponding milestone on Arbitrum Sepolia and stores the resulting transaction metadata

#### Scenario: Do not let AI trigger blockchain writes directly
- **WHEN** an AI review result exists without a client approval request
- **THEN** the system does not call the blockchain service for milestone approval

### Requirement: Blockchain access is abstracted for demo resilience
The system SHALL expose real and mock blockchain implementations behind the same backend boundary.

#### Scenario: Use blockchain mock mode
- **WHEN** blockchain mock mode is enabled by configuration
- **THEN** the system returns deterministic blockchain-style identifiers and status objects without requiring a live Arbitrum transaction

#### Scenario: Surface blockchain state to consumers
- **WHEN** a consumer sends `GET /agreements/:id/blockchain` or `GET /agreements/:id`
- **THEN** the response includes chain id, contract address, blockchain agreement id, transaction hash, and blockchain status if present
