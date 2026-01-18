import { X, Wallet } from 'lucide-react';
import { useWallet } from './WalletContext';
import { useState } from 'react';

interface WalletModalProps {
  onClose: () => void;
}

export function WalletModal({ onClose }: WalletModalProps) {
  const { isConnected, connect, disconnect, address, balance } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    await connect();
    setIsConnecting(false);
    setTimeout(onClose, 500);
  };

  const handleDisconnect = () => {
    disconnect();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#141414] rounded-2xl border border-gray-200 dark:border-white/10 w-full max-w-md mx-4 overflow-hidden transition-colors duration-200">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-white/5">
          <h2 className="text-xl font-semibold">
            {isConnected ? 'Wallet Connected' : 'Connect Wallet'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {isConnected ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Address</div>
                <div className="font-mono text-sm">{address}</div>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Balance</div>
                <div className="text-2xl font-semibold">{balance} ETH</div>
              </div>
              <button
                onClick={handleDisconnect}
                className="w-full py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                onClick={handleConnect}
                disabled={isConnecting}
                className="w-full p-4 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 transition-all flex items-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold">MetaMask</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {isConnecting ? 'Connecting...' : 'Connect with MetaMask'}
                  </div>
                </div>
              </button>

              <div className="text-xs text-center text-gray-500 pt-2">
                By connecting, you agree to our terms of service
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}