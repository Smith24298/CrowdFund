# FundChain Web3 Layer

This directory contains the smart contract and ABI for the FundChain crowdfunding platform.

## Smart Contract

**File:** `contracts/FundChainCore.sol`

### Features

- Minimal on-chain storage (no metadata)
- Campaign ID as primary key
- Stores only: creator address, goal, deadline, totalRaised, status, contributions
- Refund-safe and withdraw-safe
- Explicit reentrancy guard
- `receive()` and `fallback()` revert

### Compilation

To compile the contract, use Hardhat or Foundry:

```bash
# Using Hardhat
npx hardhat compile

# Using Foundry
forge build
```

### Deployment

Deploy to your preferred network (Sepolia, Mumbai, etc.) and update the contract address in:
- `frontend/src/services/web3.ts`
- `backend/src/config/constants.ts` (if needed)

### ABI

The ABI is exported to `abi/FundChainCore.json` and used by the frontend to interact with the contract.

## Network Configuration

Update the RPC URLs and contract addresses in the frontend configuration based on your deployment.
