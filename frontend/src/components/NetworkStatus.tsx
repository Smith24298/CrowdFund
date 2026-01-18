import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { isOnSepolia, switchToSepolia, getCurrentChainId } from '../services/web3';
import { logDebug, logError } from '../utils/debug';
import { toast } from 'sonner';

/**
 * Network Status Component
 * Shows network status and allows switching to Sepolia
 */
export function NetworkStatus() {
  const [isSepolia, setIsSepolia] = useState<boolean | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);

  useEffect(() => {
    // Only check network if MetaMask is available
    if (!window.ethereum) {
      return;
    }

    checkNetwork();

    // Listen for network changes
    const handleChainChanged = () => {
      checkNetwork();
    };

    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  const checkNetwork = async () => {
    try {
      if (!window.ethereum) {
        return;
      }

      const currentChainId = await getCurrentChainId();
      const onSepolia = await isOnSepolia();
      
      setChainId(currentChainId);
      setIsSepolia(onSepolia);
      
      logDebug('Network status checked', { chainId: currentChainId, isSepolia: onSepolia });
    } catch (error) {
      logError('Error checking network', error);
      setIsSepolia(null);
    }
  };

  const handleSwitchToSepolia = async () => {
    setIsSwitching(true);
    try {
      await switchToSepolia();
      toast.success('Switched to Sepolia network');
      await checkNetwork();
    } catch (error: any) {
      logError('Failed to switch network', error);
      toast.error(error.message || 'Failed to switch to Sepolia. Please switch manually in MetaMask.');
    } finally {
      setIsSwitching(false);
    }
  };

  // Don't show anything if network check hasn't completed or if already on Sepolia
  if (isSepolia === null || isSepolia === true) {
    return null;
  }

  // Show warning if not on Sepolia
  return (
    <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 max-w-md w-full mx-4">
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3 shadow-lg">
        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="text-sm font-semibold text-red-400 mb-1">
            Wrong Network Detected
          </div>
          <div className="text-xs text-red-300/80 mb-3">
            You are currently on network with Chain ID: {chainId || 'Unknown'}. 
            Please switch to Sepolia testnet to use your Sepolia ETH (2.52 ETH available).
          </div>
          <button
            onClick={handleSwitchToSepolia}
            disabled={isSwitching}
            className="px-4 py-2 bg-red-500 hover:bg-red-400 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSwitching ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Switching...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Switch to Sepolia
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
