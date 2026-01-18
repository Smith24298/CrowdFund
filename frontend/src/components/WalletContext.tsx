import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { getProvider, formatEther, isOnSepolia, switchToSepolia } from '../services/web3';
import { logDebug, logError, logWarn } from '../utils/debug';

interface WalletContextType {
  address: string | null;
  balance: string;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

// Extend Window interface for MetaMask
declare global {
  interface Window {
    ethereum?: any;
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState('0');

  // Define functions before using them in useEffect
  const disconnect = () => {
    setAddress(null);
    setBalance('0');
  };

  const handleAccountsChanged = (accounts: string[]) => {
    if (accounts.length === 0) {
      disconnect();
    } else {
      setAddress(accounts[0]);
    }
  };

  const refreshBalance = async () => {
    if (!address) {
      setBalance('0');
      return;
    }

    try {
      const provider = getProvider();
      if (!provider) {
        return;
      }

      const balanceWei = await provider.getBalance(address);
      const balanceEth = formatEther(balanceWei);
      setBalance(parseFloat(balanceEth).toFixed(4));
    } catch (error) {
      logError('Error fetching balance', error);
    }
  };

  const checkConnection = async () => {
    if (!window.ethereum) {
      logDebug('MetaMask not available');
      return;
    }

    try {
      const provider = getProvider();
      if (!provider) {
        logDebug('Provider not available');
        return;
      }

      const accounts = await provider.listAccounts();
      if (accounts.length > 0) {
        logDebug('Found existing connection', { address: accounts[0].address });
        setAddress(accounts[0].address);
      } else {
        logDebug('No existing accounts connected');
      }
    } catch (error) {
      logError('Error checking connection', error);
    }
  };

  const connect = async () => {
    if (!window.ethereum) {
      throw new Error('MetaMask not found. Please install MetaMask extension.');
    }

    try {
      logDebug('Connecting wallet');
      const provider = getProvider();
      if (!provider) {
        throw new Error('Failed to get provider');
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length > 0) {
        setAddress(accounts[0]);
        logDebug('Wallet connected', { address: accounts[0] });

        // Check if on Sepolia network
        const onSepolia = await isOnSepolia();
        if (!onSepolia) {
          logWarn('Not on Sepolia network', { 
            message: 'Please switch to Sepolia network to use testnet ETH' 
          });
        }
      }
    } catch (error: any) {
      logError('Error connecting wallet', error);
      if (error.code === 4001) {
        throw new Error('Please connect to MetaMask.');
      }
      throw new Error(error.message || 'Failed to connect wallet');
    }
  };

  // Check if already connected on mount
  useEffect(() => {
    checkConnection();
    
    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, []);

  // Update balance when address changes
  useEffect(() => {
    if (address) {
      refreshBalance();
    }
  }, [address]);


  // Always provide context value, even if not initialized
  const contextValue = {
    address,
    balance,
    isConnected: !!address,
    connect,
    disconnect,
    refreshBalance,
  };

  return (
    <WalletContext.Provider value={contextValue}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    // Provide more helpful error message
    console.error('useWallet called outside WalletProvider. Make sure WalletProvider wraps your component.');
    throw new Error('useWallet must be used within WalletProvider. Please ensure WalletProvider wraps your component tree.');
  }
  return context;
}
