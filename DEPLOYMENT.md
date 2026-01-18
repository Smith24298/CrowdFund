# FundChain Deployment Guide

## Prerequisites

1. **Node.js 18+** installed
2. **MongoDB** running (local or cloud like MongoDB Atlas)
3. **MetaMask** browser extension
4. **Ethereum wallet** with testnet ETH (for Sepolia/Mumbai) or local node

## Step 1: Deploy Smart Contract

### Option A: Using Hardhat

1. Install Hardhat:
```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
```

2. Create `hardhat.config.js`:
```javascript
require("@nomicfoundation/hardhat-toolbox");

module.exports = {
  solidity: "0.8.20",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL,
      accounts: [process.env.PRIVATE_KEY]
    }
  }
};
```

3. Deploy:
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### Option B: Using Remix

1. Go to https://remix.ethereum.org
2. Create new file: `FundChainCore.sol`
3. Copy content from `web3/contracts/FundChainCore.sol`
4. Compile with Solidity 0.8.20
5. Deploy to your network
6. Copy contract address

### Option C: Local Development

1. Start local node:
```bash
npx hardhat node
```

2. Deploy to local network:
```bash
npx hardhat run scripts/deploy.js --network localhost
```

## Step 2: Configure Backend

1. Navigate to backend:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env`:
```bash
MONGODB_URI=mongodb://localhost:27017/fundchain
PORT=5000
```

For MongoDB Atlas:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/fundchain
```

4. Start backend:
```bash
npm run dev
```

Backend should be running on `http://localhost:5000`

## Step 3: Configure Frontend

1. Navigate to frontend:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env`:
```bash
VITE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
VITE_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
VITE_API_URL=http://localhost:5000/api
```

For local development:
```
VITE_CONTRACT_ADDRESS=0xYourLocalContractAddress
VITE_RPC_URL=http://localhost:8545
VITE_API_URL=http://localhost:5000/api
```

4. Start frontend:
```bash
npm run dev
```

Frontend should be running on `http://localhost:3000`

## Step 4: Test the Application

1. Open `http://localhost:3000` in browser
2. Connect MetaMask wallet
3. Create a test campaign
4. Contribute to campaigns
5. Test withdraw/refund flows

## Network Configuration

### Sepolia Testnet

- Chain ID: 11155111 (0xaa36a7)
- RPC: https://sepolia.infura.io/v3/YOUR_PROJECT_ID
- Faucet: https://sepoliafaucet.com/

### Mumbai Testnet (Polygon)

- Chain ID: 80001
- RPC: https://rpc-mumbai.maticvigil.com/
- Faucet: https://faucet.polygon.technology/

### Local Network

- Chain ID: 31337 (Hardhat default)
- RPC: http://localhost:8545
- Use Hardhat accounts

## Troubleshooting

### "MetaMask not found"
- Install MetaMask browser extension
- Refresh page

### "Contract address not configured"
- Check `.env` file has `VITE_CONTRACT_ADDRESS`
- Restart dev server after changing `.env`

### "Failed to connect to MongoDB"
- Ensure MongoDB is running
- Check `MONGODB_URI` in backend `.env`
- For local: `mongod` should be running

### "Transaction failed"
- Check you have enough ETH for gas
- Verify contract address is correct
- Check network matches in MetaMask

### ABI Import Error
- Ensure `web3/abi/FundChainCore.json` exists
- If using Vite, you may need to copy ABI to `frontend/public/` or use a different import method

## Production Deployment

### Frontend (Vercel/Netlify)

1. Build:
```bash
cd frontend
npm run build
```

2. Deploy `dist/` folder
3. Set environment variables in hosting platform

### Backend (Railway/Render)

1. Push to Git repository
2. Connect to hosting platform
3. Set environment variables:
   - `MONGODB_URI`
   - `PORT`
4. Deploy

### Smart Contract (Mainnet)

1. Use verified deployment script
2. Verify contract on Etherscan
3. Update frontend `.env` with mainnet contract address
4. Update RPC URL to mainnet

## Security Checklist

- [ ] Contract address verified on Etherscan
- [ ] Backend `.env` not committed to Git
- [ ] Frontend `.env` variables set correctly
- [ ] MongoDB connection secured
- [ ] Private keys never in code
- [ ] Contract tested on testnet first
