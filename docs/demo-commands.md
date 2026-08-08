# DevEz MVP Demo Commands

## Recommended local mock demo

1. Copy `.env.example` to `.env`.
2. Set:

```env
USE_AI_MOCK=true
USE_BLOCKCHAIN_MOCK=true
```

3. Start the API:

```bash
npm start
```

4. Run the demo flow:

```bash
node scripts/demo-flow.js
```

## Arbitrum Sepolia preparation

Set these variables before deploying:

```env
ARBITRUM_RPC_URL=
ARBITRUM_CHAIN_ID=421614
BACKEND_PRIVATE_KEY=
DEV_EZ_CONTRACT_ADDRESS=
```

Compile and deploy:

```bash
npx hardhat compile
npx hardhat run scripts/deploy-dev-ez.js --network arbitrumSepolia
```

## Endpoints used by the demo

- `POST /api/users`
- `POST /api/projects`
- `POST /api/projects/:id/structure`
- `POST /api/agreements/:id/generate-contract`
- `POST /api/agreements/:id/accept`
- `POST /api/milestones/:id/submit`
- `POST /api/milestones/:id/review`
- `POST /api/milestones/:id/approve`
- `GET /api/agreements/:id`
