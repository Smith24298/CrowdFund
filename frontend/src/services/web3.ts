import { ethers } from 'ethers';
// Import ABI - adjust path as needed
// In production, you may want to copy the ABI to frontend/src/abi/ or use a build step
import FundChainCoreABI from '../../../web3/abi/FundChainCore.json';
import { logInfo, logError, logDebug, logWeb3, logTiming } from '../utils/debug';

/**
 * Web3 Service
 * Handles all blockchain interactions using ethers.js v6
 */

// Contract configuration - UPDATE THESE AFTER DEPLOYMENT
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '';
const RPC_URL = import.meta.env.VITE_RPC_URL || 'http://localhost:8545';

// Log configuration on import
if (import.meta.env.DEV) {
  logWeb3('Web3 Service initialized', {
    contractAddress: CONTRACT_ADDRESS || 'NOT SET',
    rpcUrl: RPC_URL,
    hasABI: !!FundChainCoreABI,
  });
}

// Network configuration
export const NETWORKS = {
  sepolia: {
    chainId: '0xaa36a7', // 11155111 in decimal
    chainIdDecimal: 11155111,
    chainName: 'Sepolia',
    rpcUrls: [
      'https://sepolia.infura.io/v3/YOUR_PROJECT_ID',
      'https://rpc.sepolia.org',
      'https://sepolia.gateway.tenderly.co',
    ],
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
    nativeCurrency: {
      name: 'ETH',
      symbol: 'ETH',
      decimals: 18,
    },
  },
  localhost: {
    chainId: '0x7a69', // 31337 in decimal
    chainIdDecimal: 31337,
    chainName: 'Localhost',
    rpcUrls: ['http://localhost:8545'],
    blockExplorerUrls: [],
    nativeCurrency: {
      name: 'ETH',
      symbol: 'ETH',
      decimals: 18,
    },
  },
};

// Target network - Sepolia for testnet
const TARGET_NETWORK = NETWORKS.sepolia;
const TARGET_CHAIN_ID = TARGET_NETWORK.chainIdDecimal; // 11155111 for Sepolia

/**
 * Get provider from MetaMask
 */
export const getProvider = (): ethers.BrowserProvider | null => {
  logWeb3('Getting provider');
  
  if (typeof window === 'undefined') {
    logError('getProvider called in non-browser environment');
    return null;
  }

  if (!window.ethereum) {
    logError('MetaMask not found', undefined, {
      userAgent: navigator.userAgent,
    });
    return null;
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    logWeb3('Provider created successfully');
    return provider;
  } catch (error) {
    logError('Failed to create provider', error);
    return null;
  }
};

/**
 * Get current network chain ID
 */
export const getCurrentChainId = async (): Promise<number | null> => {
  try {
    const provider = getProvider();
    if (!provider) return null;

    const network = await provider.getNetwork();
    const chainId = Number(network.chainId);
    logWeb3('Current chain ID', { chainId, target: TARGET_CHAIN_ID });
    return chainId;
  } catch (error) {
    logError('Failed to get current chain ID', error);
    return null;
  }
};

/**
 * Check if user is on Sepolia network
 */
export const isOnSepolia = async (): Promise<boolean> => {
  const currentChainId = await getCurrentChainId();
  if (!currentChainId) return false;
  
  const isCorrect = currentChainId === TARGET_CHAIN_ID;
  logWeb3('Network check', { 
    currentChainId, 
    targetChainId: TARGET_CHAIN_ID, 
    isCorrect,
    network: isCorrect ? 'Sepolia' : 'Wrong network'
  });
  
  return isCorrect;
};

/**
 * Switch to Sepolia network
 */
export const switchToSepolia = async (): Promise<void> => {
  if (!window.ethereum) {
    throw new Error('MetaMask not found');
  }

  logWeb3('Switching to Sepolia network');

  try {
    // Try to switch to Sepolia
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: TARGET_NETWORK.chainId }], // '0xaa36a7'
    });
    logWeb3('Successfully switched to Sepolia');
  } catch (switchError: any) {
    // If network doesn't exist in MetaMask, add it
    if (switchError.code === 4902 || switchError.code === -32603) {
      logWeb3('Sepolia network not found in MetaMask, adding it...');
      
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: TARGET_NETWORK.chainId,
              chainName: TARGET_NETWORK.chainName,
              nativeCurrency: TARGET_NETWORK.nativeCurrency,
              rpcUrls: TARGET_NETWORK.rpcUrls,
              blockExplorerUrls: TARGET_NETWORK.blockExplorerUrls,
            },
          ],
        });
        logWeb3('Sepolia network added successfully');
      } catch (addError: any) {
        logError('Failed to add Sepolia network', addError);
        throw new Error('Failed to add Sepolia network. Please add it manually in MetaMask or switch to Sepolia network.');
      }
    } else {
      logError('Failed to switch to Sepolia', switchError);
      throw new Error('Failed to switch to Sepolia network. Please switch manually in MetaMask.');
    }
  }
};

/**
 * Ensure user is on Sepolia network, switch if needed
 */
export const ensureSepoliaNetwork = async (): Promise<void> => {
  const isCorrect = await isOnSepolia();
  
  if (!isCorrect) {
    logWeb3('Not on Sepolia network, attempting to switch...');
    await switchToSepolia();
    
    // Wait for network switch to complete
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Verify switch was successful
    const isNowCorrect = await isOnSepolia();
    if (!isNowCorrect) {
      throw new Error('Please switch to Sepolia network in MetaMask to continue.');
    }
  }
};

/**
 * Get signer from provider
 */
export const getSigner = async (): Promise<ethers.JsonRpcSigner | null> => {
  const startTime = Date.now();
  logWeb3('Getting signer');
  
  try {
    const provider = getProvider();
    if (!provider) {
      throw new Error('MetaMask not found. Please install MetaMask.');
    }

    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    logWeb3('Signer obtained', { address, duration: `${Date.now() - startTime}ms` });
    return signer;
  } catch (error) {
    logError('Failed to get signer', error, { duration: `${Date.now() - startTime}ms` });
    throw error;
  }
};

/**
 * Get contract instance
 */
export const getContract = async (): Promise<ethers.Contract | null> => {
  if (!CONTRACT_ADDRESS) {
    throw new Error('Contract address not configured. Please set VITE_CONTRACT_ADDRESS.');
  }

  // Ensure we're on Sepolia network
  await ensureSepoliaNetwork();

  const signer = await getSigner();
  if (!signer) {
    return null;
  }

  logWeb3('Creating contract instance', { address: CONTRACT_ADDRESS });
  return new ethers.Contract(
    CONTRACT_ADDRESS,
    FundChainCoreABI,
    signer
  );
};

/**
 * Get read-only contract instance (no signer required)
 */
export const getReadOnlyContract = (): ethers.Contract | null => {
  if (!CONTRACT_ADDRESS) {
    throw new Error('Contract address not configured.');
  }

  const provider = getProvider();
  if (!provider) {
    return null;
  }

  return new ethers.Contract(
    CONTRACT_ADDRESS,
    FundChainCoreABI,
    provider
  );
};

/**
 * Campaign data structure from blockchain
 */
export interface CampaignData {
  id: bigint;
  creator: string;
  goal: bigint;
  deadline: bigint;
  totalRaised: bigint;
  status: number; // 0: Active, 1: Successful, 2: Failed, 3: Cancelled
}

/**
 * Create a new campaign on-chain
 * @param goal Funding goal in ETH
 * @param durationInDays Campaign duration (1-90 days)
 * @returns Campaign ID
 */
export const createCampaign = async (
  goal: number,
  durationInDays: number
): Promise<number> => {
  const startTime = Date.now();
  logWeb3('Creating campaign', { goal, durationInDays });

  try {
    // Ensure we're on Sepolia before proceeding
    await ensureSepoliaNetwork();

    const contract = await getContract();
    if (!contract) {
      throw new Error('Failed to get contract instance. Please ensure you are connected to Sepolia network.');
    }

    // Convert ETH to wei
    const goalWei = ethers.parseEther(goal.toString());
    logWeb3('Campaign parameters', { goal, goalWei: goalWei.toString(), durationInDays });

    logWeb3('Sending createCampaign transaction');
    const tx = await contract.createCampaign(goalWei, durationInDays);
    logWeb3('Transaction sent', { hash: tx.hash });

    logWeb3('Waiting for transaction confirmation');
    const receipt = await tx.wait();
    logWeb3('Transaction confirmed', { 
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed?.toString(),
    });

    // Get campaign ID from event
    const event = receipt.logs.find((log: any) => {
      try {
        const parsed = contract.interface.parseLog(log);
        return parsed?.name === 'CampaignCreated';
      } catch {
        return false;
      }
    });

    let campaignId: number;
    if (event) {
      const parsed = contract.interface.parseLog(event);
      campaignId = Number(parsed?.args[0] || 0);
      logWeb3('Campaign ID from event', { campaignId });
    } else {
      // Fallback: get total campaigns and use that as ID
      logWeb3('Event not found, using fallback method');
      const totalCampaigns = await contract.getTotalCampaigns();
      campaignId = Number(totalCampaigns);
      logWeb3('Campaign ID from total campaigns', { campaignId });
    }

    logInfo('✅ Campaign created successfully', { 
      campaignId, 
      duration: `${Date.now() - startTime}ms`,
    });

    return campaignId;
  } catch (error: any) {
    logError('❌ Error creating campaign', error, {
      goal,
      durationInDays,
      duration: `${Date.now() - startTime}ms`,
      errorCode: error.code,
      errorReason: error.reason,
      errorData: error.data,
    });
    throw new Error(error.reason || error.message || 'Failed to create campaign');
  }
};

/**
 * Contribute to a campaign
 * @param campaignId Campaign ID
 * @param amount Amount in ETH
 */
export const contribute = async (
  campaignId: number,
  amount: number
): Promise<void> => {
  const startTime = Date.now();
  logWeb3('Contributing to campaign', { campaignId, amount });

  try {
    // Ensure we're on Sepolia before proceeding
    await ensureSepoliaNetwork();

    const contract = await getContract();
    if (!contract) {
      throw new Error('Failed to get contract instance. Please ensure you are connected to Sepolia network.');
    }

    // Validate campaign exists and get campaign data
    logWeb3('Validating campaign before contribution', { campaignId });
    const campaignData = await getCampaign(campaignId);
    if (!campaignData) {
      throw new Error(`Campaign ${campaignId} does not exist`);
    }

    // Check if campaign is active
    const now = Math.floor(Date.now() / 1000);
    const deadline = Number(campaignData.deadline);
    if (now >= deadline) {
      throw new Error('Campaign deadline has passed');
    }

    // Check campaign status
    if (campaignData.status !== 0) { // 0 = Active
      throw new Error('Campaign is not active');
    }

    // Get signer to check if user is the creator
    const signer = await getSigner();
    if (!signer) {
      throw new Error('Failed to get signer');
    }
    const userAddress = await signer.getAddress();
    
    // Check if user is trying to contribute to their own campaign
    if (campaignData.creator.toLowerCase() === userAddress.toLowerCase()) {
      throw new Error('You cannot contribute to your own campaign');
    }

    // Validate amount
    if (amount <= 0) {
      throw new Error('Contribution amount must be greater than 0');
    }

    // Convert ETH to wei
    const amountWei = ethers.parseEther(amount.toString());
    logWeb3('Contribution parameters', { 
      amount, 
      amountWei: amountWei.toString(),
      campaignCreator: campaignData.creator,
      userAddress,
      isCreator: campaignData.creator.toLowerCase() === userAddress.toLowerCase(),
    });

    // Try to estimate gas first to catch errors early
    try {
      logWeb3('Estimating gas for contribution');
      const gasEstimate = await contract.contribute.estimateGas(campaignId, { value: amountWei });
      logWeb3('Gas estimate', { gasEstimate: gasEstimate.toString() });
    } catch (estimateError: any) {
      logError('Gas estimation failed', estimateError);
      
      // Provide helpful error messages
      if (estimateError.message?.includes('Campaign does not exist')) {
        throw new Error('Campaign does not exist');
      }
      if (estimateError.message?.includes('Campaign is not active')) {
        throw new Error('Campaign is not active or deadline has passed');
      }
      if (estimateError.message?.includes('Creator cannot contribute')) {
        throw new Error('You cannot contribute to your own campaign');
      }
      if (estimateError.message?.includes('deadline')) {
        throw new Error('Campaign deadline has passed');
      }
      
      throw new Error(`Transaction would fail: ${estimateError.message || 'Unknown error'}`);
    }

    logWeb3('Sending contribute transaction');
    const tx = await contract.contribute(campaignId, { value: amountWei });
    logWeb3('Transaction sent', { hash: tx.hash });

    logWeb3('Waiting for transaction confirmation');
    const receipt = await tx.wait();
    logWeb3('Transaction confirmed', { 
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed?.toString(),
    });

    logInfo('✅ Contribution successful', { 
      campaignId, 
      amount,
      duration: `${Date.now() - startTime}ms`,
    });
  } catch (error: any) {
    logError('❌ Error contributing', error, {
      campaignId,
      amount,
      duration: `${Date.now() - startTime}ms`,
      errorCode: error.code,
      errorReason: error.reason,
      errorData: error.data,
      errorMessage: error.message,
    });

    // Provide user-friendly error messages
    let errorMessage = 'Failed to contribute';
    
    if (error.message) {
      errorMessage = error.message;
    } else if (error.reason) {
      errorMessage = error.reason;
    } else if (error.code === 'CALL_EXCEPTION') {
      errorMessage = 'Transaction would fail. Please check: 1) Campaign exists and is active, 2) You are not the creator, 3) Campaign deadline has not passed';
    } else if (error.code === 4001) {
      errorMessage = 'Transaction rejected by user';
    } else if (error.code === 'INSUFFICIENT_FUNDS') {
      errorMessage = 'Insufficient funds for contribution and gas fees';
    }

    throw new Error(errorMessage);
  }
};

/**
 * Get campaign data from blockchain
 * @param campaignId Campaign ID
 * @returns Campaign data
 */
export const getCampaign = async (
  campaignId: number
): Promise<CampaignData | null> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const campaign = await contract.getCampaign(campaignId);
    return {
      id: campaign[0],
      creator: campaign[1],
      goal: campaign[2],
      deadline: campaign[3],
      totalRaised: campaign[4],
      status: Number(campaign[5]),
    };
  } catch (error: any) {
    console.error('Error fetching campaign:', error);
    return null;
  }
};

/**
 * Get user's contribution to a campaign
 * @param campaignId Campaign ID
 * @param contributorAddress Contributor address
 * @returns Contribution amount in wei
 */
export const getContribution = async (
  campaignId: number,
  contributorAddress: string
): Promise<bigint> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const contribution = await contract.getContribution(campaignId, contributorAddress);
    return contribution;
  } catch (error: any) {
    logError('Error fetching contribution', error);
    return BigInt(0);
  }
};

/**
 * Get all campaigns created by an address
 * Note: Since contract doesn't expose creatorCampaigns mapping directly,
 * we'll need to check all campaigns and filter by creator
 */
export const getCreatedCampaigns = async (
  creatorAddress: string
): Promise<number[]> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const totalCampaigns = await contract.getTotalCampaigns();
    const campaignIds: number[] = [];

    // Check each campaign to see if creator matches
    // Note: This is inefficient but necessary since contract doesn't expose creatorCampaigns
    for (let i = 1; i <= Number(totalCampaigns); i++) {
      try {
        const campaign = await contract.getCampaign(i);
        if (campaign[1].toLowerCase() === creatorAddress.toLowerCase()) {
          campaignIds.push(i);
        }
      } catch {
        // Campaign might not exist, skip
        continue;
      }
    }

    logWeb3('Found created campaigns', { creatorAddress, count: campaignIds.length });
    return campaignIds;
  } catch (error: any) {
    logError('Error fetching created campaigns', error);
    return [];
  }
};

/**
 * Get all campaigns backed by an address (where they contributed)
 * Note: We check all campaigns and see where user has contributions > 0
 */
export const getBackedCampaigns = async (
  contributorAddress: string
): Promise<number[]> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const totalCampaigns = await contract.getTotalCampaigns();
    const campaignIds: number[] = [];

    // Check each campaign for contributions
    for (let i = 1; i <= Number(totalCampaigns); i++) {
      try {
        const contribution = await contract.getContribution(i, contributorAddress);
        if (contribution > 0) {
          campaignIds.push(i);
        }
      } catch {
        // Campaign might not exist, skip
        continue;
      }
    }

    logWeb3('Found backed campaigns', { contributorAddress, count: campaignIds.length });
    return campaignIds;
  } catch (error: any) {
    logError('Error fetching backed campaigns', error);
    return [];
  }
};

/**
 * Withdraw funds (creator only)
 * @param campaignId Campaign ID
 */
export const withdrawFunds = async (campaignId: number): Promise<void> => {
  const contract = await getContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const tx = await contract.withdrawFunds(campaignId);
    await tx.wait();
  } catch (error: any) {
    console.error('Error withdrawing funds:', error);
    throw new Error(error.reason || 'Failed to withdraw funds');
  }
};

/**
 * Claim refund (contributor)
 * @param campaignId Campaign ID
 */
export const claimRefund = async (campaignId: number): Promise<void> => {
  const contract = await getContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const tx = await contract.claimRefund(campaignId);
    await tx.wait();
  } catch (error: any) {
    console.error('Error claiming refund:', error);
    throw new Error(error.reason || 'Failed to claim refund');
  }
};

/**
 * Check if campaign deadline has passed
 * @param campaignId Campaign ID
 * @returns True if deadline passed
 */
export const isDeadlinePassed = async (campaignId: number): Promise<boolean> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    return await contract.isDeadlinePassed(campaignId);
  } catch (error: any) {
    console.error('Error checking deadline:', error);
    return false;
  }
};

/**
 * Check if campaign reached its goal
 * @param campaignId Campaign ID
 * @returns True if goal reached
 */
export const isGoalReached = async (campaignId: number): Promise<boolean> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    return await contract.isGoalReached(campaignId);
  } catch (error: any) {
    console.error('Error checking goal:', error);
    return false;
  }
};

/**
 * Get total number of campaigns
 * @returns Total campaign count
 */
export const getTotalCampaigns = async (): Promise<number> => {
  const contract = getReadOnlyContract();
  if (!contract) {
    throw new Error('Failed to get contract instance');
  }

  try {
    const total = await contract.getTotalCampaigns();
    return Number(total);
  } catch (error: any) {
    console.error('Error fetching total campaigns:', error);
    return 0;
  }
};

/**
 * Format wei to ETH
 */
export const formatEther = (wei: bigint | string): string => {
  return ethers.formatEther(wei);
};

/**
 * Parse ETH to wei
 */
export const parseEther = (ether: string): bigint => {
  return ethers.parseEther(ether);
};
