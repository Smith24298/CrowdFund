# FundChain - Decentralized Crowdfunding Platform

A complete full-stack Web3 crowdfunding application with clean separation between frontend, backend, and smart contract layers.

## Architecture

```
fundchain/
├── frontend/          # React + TypeScript + Vite
├── backend/           # Node.js + Express + MongoDB (metadata only)
└── web3/              # Solidity smart contract + ABI
```

## Key Principles

- **Blockchain is the source of truth** for all financial data (raised amount, status, contributions)
- **Backend stores metadata only** (title, description, image, category)
- **Frontend merges** blockchain data with backend metadata for display
- **No private keys or ETH** stored in backend
- **No blockchain state duplication** in backend

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or cloud)
- MetaMask browser extension
- Deployed smart contract (or use local network)

### 1. Smart Contract Deployment

1. Navigate to `web3/` directory
2. Compile and deploy `FundChainCore.sol` to your network
3. Note the contract address

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
npm run dev
```

Backend runs on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create `.env` file:
```
VITE_CONTRACT_ADDRESS=0x...  # Your deployed contract address
VITE_RPC_URL=https://...     # Your RPC URL
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

Frontend runs on `http://localhost:3000`

## Project Structure

### Frontend (`frontend/`)

- **Components**: React components for UI
- **Services**:
  - `web3.ts`: All blockchain interactions (ethers.js v6)
  - `api.ts`: Backend API calls
- **Context**: Wallet and Auth context providers

### Backend (`backend/`)

- **Models**: MongoDB schemas (CampaignMetadata)
- **Routes**: Express routes (`/api/campaigns`)
- **Controllers**: Request handlers
- **Config**: Database connection

### Web3 (`web3/`)

- **Contracts**: `FundChainCore.sol` - Minimal on-chain storage
- **ABI**: Contract ABI for frontend integration

## Smart Contract Features

- Minimal on-chain storage (no metadata)
- Campaign ID as primary key
- Stores: creator, goal, deadline, totalRaised, status, contributions
- Refund-safe and withdraw-safe
- Reentrancy protection
- `receive()` and `fallback()` revert

## API Endpoints

### POST /api/campaigns
Create campaign metadata.

**Body:**
```json
{
  "campaignId": 1,
  "title": "My Campaign",
  "description": "Description",
  "imageUrl": "https://...",
  "category": "Technology",
  "creatorAddress": "0x..."
}
```

### GET /api/campaigns
Get all campaigns (optional filters: `category`, `creatorAddress`).

### GET /api/campaigns/:campaignId
Get campaign metadata by ID.

## Workflow

### Creating a Campaign

1. User fills form in frontend
2. Frontend calls `createCampaign()` on smart contract
3. Receives `campaignId` from blockchain
4. Frontend stores metadata via `POST /api/campaigns`

### Viewing Campaigns

1. Frontend fetches metadata from backend (`GET /api/campaigns`)
2. For each campaign, fetches blockchain state (`getCampaign()`)
3. Merges both for display

### Contributing

1. User enters amount
2. Frontend calls `contribute(campaignId, amount)` on contract
3. MetaMask prompts for signature
4. Transaction confirmed on-chain
5. UI updates with new `totalRaised`

## Environment Variables

### Frontend (.env)
```
VITE_CONTRACT_ADDRESS=0x...
VITE_RPC_URL=https://...
VITE_API_URL=http://localhost:5000/api
```

### Backend (.env)
```
MONGODB_URI=mongodb://localhost:27017/fundchain
PORT=5000
```

## Development

### Frontend
```bash
cd frontend
npm run dev
```

### Backend
```bash
cd backend
npm run dev
```

## Production Build

### Frontend
```bash
cd frontend
npm run build
```

### Backend
```bash
cd backend
npm run build
npm start
```

## Security Notes

- Backend never holds ETH or private keys
- All financial operations happen on-chain
- Frontend always reads truth from blockchain
- Metadata in backend is for display only

## License

MIT
