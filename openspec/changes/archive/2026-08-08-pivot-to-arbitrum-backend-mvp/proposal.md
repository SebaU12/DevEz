## Why

The current repository is a Moonbase-centered escrow demo focused on deploying and operating a single payment contract. For the Arbitrum hackathon, the product story changes: we need a fast, functional backend that turns informal client-freelancer agreements into structured contracts, reviews deliverables with AI, and records key lifecycle events on Arbitrum Sepolia.

## What Changes

- Replace the current escrow-first flow with an agreement-first workflow centered on `Project`, `Agreement`, `Contract`, `Milestone`, `Deliverable`, and `BlockchainRecord`.
- Introduce a backend MVP that can create users and projects, structure raw project descriptions with OpenAI, generate contract markdown, collect both acceptances, compute a SHA-256 contract hash, and register the agreement on Arbitrum Sepolia.
- Replace the current Solidity contract shape with a smaller `DevEzAgreements` contract that stores agreement metadata, milestone state, and verifiable approvals instead of escrow payment logic.
- Add milestone submission, AI review, and client approval flows so the demo can complete an end-to-end agreement lifecycle.
- Add hackathon-oriented operational shortcuts such as a backend-controlled signing wallet, mockable AI/blockchain service seams, and minimal audit/event history for debugging and demo support.
- **BREAKING** Remove the current assumption that the backend exists mainly to deploy, fund, cancel, and inspect escrow contracts on Moonbase.

## Capabilities

### New Capabilities
- `agreement-lifecycle`: manage users, projects, agreements, contracts, milestones, deliverables, and lifecycle endpoints for the DevEz MVP.
- `ai-agreement-processing`: structure informal project descriptions, generate demo contract markdown, and review deliverables with validated OpenAI responses.
- `arbitrum-agreement-registry`: register accepted agreements and approved milestones on Arbitrum Sepolia through a minimal Solidity contract and backend blockchain service.

### Modified Capabilities
- None.

## Impact

- Affected code: `server.js`, `src/EscrowManager.js`, `contracts/EscrowContract.sol`, deployment/interact/test scripts, environment configuration, and project documentation.
- New systems and dependencies likely needed: persistent storage, typed domain models, AI integration, Arbitrum Sepolia configuration, and a blockchain service abstraction.
- Affected APIs: the current escrow endpoints will no longer be the main product surface; new agreement, milestone, contract, and blockchain lifecycle endpoints become the core demo interface.
