## Context

The current codebase is a JavaScript Express backend plus a Moonbase escrow contract. The existing center of gravity is `EscrowContract.sol` and `EscrowManager.js`, which assumes three fixed blockchain actors, direct contract deployment, deposit flows, and requirement completion on-chain.

The hackathon target is different:

```text
informal project description
          |
          v
   OpenAI structures agreement
          |
          v
   OpenAI generates contract
          |
          v
   both parties accept
          |
          v
 SHA-256 hash + minimal metadata
          |
          v
   Arbitrum Sepolia registry
          |
          v
 milestone submit -> AI review -> client approve
          |
          v
    on-chain milestone approval
```

The main design constraint is speed. This is a hackathon pivot, not a production rewrite. The design therefore favors a functional modular monolith, thin blockchain storage, service abstractions for unreliable external dependencies, and a demo-friendly workflow that can be completed end to end.

## Goals / Non-Goals

**Goals:**
- Re-center the backend around the `Agreement` lifecycle instead of escrow funding operations.
- Preserve as much of the current repo/tooling as practical so the team can move quickly.
- Introduce a minimal Solidity contract on Arbitrum Sepolia that stores verifiable agreement and milestone state.
- Treat the database as the operational source of truth and blockchain as the verifiable record.
- Support three AI-backed actions: agreement structuring, contract generation, and deliverable review.
- Keep failure handling demo-safe through idempotent writes and optional mock service seams.

**Non-Goals:**
- Building a legally robust contract engine.
- Implementing real escrow, fiat payments, arbitration, wallet signature flows, or dispute resolution.
- Turning the current project into microservices.
- Modeling every possible workflow beyond the hackathon path.

## Decisions

### 1. Keep the current repo and evolve it into a modular monolith

Decision:
- Reuse the existing repository, Node runtime, and contract toolchain instead of doing a clean-slate rewrite before the hackathon.
- Reorganize the backend around domain modules (`users`, `projects`, `agreements`, `contracts`, `milestones`, `deliverables`, `ai`, `blockchain`) even if the first implementation starts from the current Express app.

Rationale:
- The repo already has working blockchain connectivity, deployment scripts, and an HTTP server.
- A framework rewrite to NestJS + full TypeScript migration is valuable, but it is expensive in hackathon time.
- The hackathon value is the working story, not framework purity.

Alternatives considered:
- Rewrite immediately to NestJS and TypeScript: cleaner long term, but higher delivery risk.
- Leave the app as a single-file Express API: faster on day one, but it will become hard to evolve through the multi-step agreement flow.

### 2. Replace the escrow domain with an agreement domain

Decision:
- Replace `EscrowContract` semantics with `DevEzAgreements` semantics.
- Model the lifecycle around `User`, `Project`, `Agreement`, `AgreementSpecification`, `Contract`, `AgreementAcceptance`, `Milestone`, `Deliverable`, `AIReview`, `BlockchainRecord`, and `AuditEvent`.

Rationale:
- The objective document is explicit that the main entity is `Agreement` and that the MVP demonstrates lifecycle orchestration rather than payment custody.
- The current escrow contract stores too much workflow meaning in the chain layer and not enough in backend state.

Alternatives considered:
- Patch the escrow contract to look like agreement workflow: this keeps too much irrelevant funding logic.
- Keep agreement state mostly on-chain: this slows iteration and makes UI queries harder.

### 3. Use a thin on-chain contract and keep operational state off-chain

Decision:
- The smart contract stores only minimal verifiable data: participants, contract hash, milestone titles/statuses, agreement status, and timestamps.
- The backend database remains the source of truth for rich workflow state, deliverables, AI output, and demo screens.

Rationale:
- This matches the objective document and reduces contract complexity.
- It keeps Solidity small and easy to deploy and explain to judges.

Alternatives considered:
- Put full contract text or deliverables on-chain: too expensive and unnecessary.
- Derive all UI state from the chain: poor fit for the multi-step review flow.

### 4. Introduce explicit service seams for AI and blockchain

Decision:
- Define `AIService` and `BlockchainService` as backend boundaries.
- Provide a real implementation and a mock/fixture-backed implementation for each.

Rationale:
- OpenAI and Arbitrum Sepolia are both external dependencies that can fail at the worst time.
- Mocks keep development moving and allow rehearsal, while real services remain the target for final demo execution.

Alternatives considered:
- Hardwire OpenAI and blockchain calls directly into controllers: simple initially, but brittle and hard to recover.
- Mock everything by default: safer locally, but risks drifting from the real demo path.

### 5. Validate all AI structured outputs before persistence

Decision:
- Treat OpenAI as an untrusted structured-output producer.
- Validate agreement extraction and deliverable review payloads before saving them, with one retry on parse/validation failure.

Rationale:
- This is a core architectural rule in the objectives and prevents malformed AI output from corrupting lifecycle state.

Alternatives considered:
- Trust raw model text: fastest, but unacceptable for deterministic workflow steps.

### 6. Use backend-controlled transaction execution for the MVP

Decision:
- Use a backend-controlled testnet wallet for Arbitrum Sepolia writes during the hackathon MVP.
- Record blockchain status as `NOT_STARTED`, `PENDING`, `CONFIRMED`, or `FAILED` in backend state.

Rationale:
- It removes wallet-signing complexity and helps the team deliver a working end-to-end demo faster.
- The status field allows retries without blocking the rest of the lifecycle.

Alternatives considered:
- Require client wallet signatures now: better decentralization story, but much slower to finish.

### 7. Prefer idempotent blockchain registration over strict synchronous coupling

Decision:
- Register on-chain only after both acceptances exist and a final contract hash is available.
- Before sending a create-agreement transaction, check whether the agreement is already confirmed on-chain in backend state.
- Milestone approval follows the same pattern: update backend intent, submit blockchain transaction, persist receipt/result.

Rationale:
- Duplicate on-chain agreement creation would be one of the worst hackathon bugs because it breaks the verifiable narrative.

Alternatives considered:
- Fire and forget writes with no retry metadata: simpler, but high demo risk.

### 8. Build the demo around one high-value aggregated read model

Decision:
- `GET /agreements/:id` becomes the primary inspection endpoint and returns the full lifecycle view needed by the frontend/demo.

Rationale:
- The demo story is strongest when one request can show project, contract, acceptances, milestones, AI review, and blockchain status together.

Alternatives considered:
- Many disconnected endpoints only: workable for internal debugging, weaker for the actual presentation.

## Risks / Trade-offs

- [Framework drift] -> Reusing Express is faster, but the architecture can become ad hoc; mitigate by structuring modules and services before adding many endpoints.
- [Persistence overhead] -> Adding relational persistence is more work than a pure in-memory demo; mitigate by implementing only the tables/entities needed for the happy path first.
- [Arbitrum instability] -> Testnet availability or gas issues can block progress; mitigate with a real/mock blockchain boundary and pre-funded backend wallet.
- [AI variability] -> Model outputs may be invalid or inconsistent; mitigate with schemas, retries, prompt discipline, and fixtures.
- [Scope creep] -> Auth, wallet signatures, or escrow can consume remaining time; mitigate by keeping them explicitly out of P0.
- [Contract replacement cost] -> Moving from `EscrowContract` to `DevEzAgreements` discards existing on-chain business logic; mitigate by treating current Solidity code as a reference for tooling only, not as the business model.

## Migration Plan

1. Freeze the current escrow flow as legacy demo code.
2. Introduce the new agreement domain and persistence model.
3. Add AI structuring and contract generation around project/agreement data.
4. Replace the current contract with `DevEzAgreements.sol` and deploy it to Arbitrum Sepolia.
5. Add blockchain registration and milestone approval flows through a `BlockchainService`.
6. Build the aggregated agreement read endpoint and demo fixture paths.
7. Keep a rollback option by preserving the current Moonbase escrow scripts until the new Arbitrum path is proven.

## Open Questions

- Should persistence start directly on PostgreSQL, or should the implementation begin with a Prisma-compatible local database to reduce setup time and swap to Postgres before final demo?
- Should the first implementation use `viem` immediately, or should the team keep `ethers` for the first functional slice and switch only if needed for alignment with the target architecture?
- Does the team want `POST /agreements/:id/activate`, or should agreement activation happen automatically when blockchain registration is confirmed?
