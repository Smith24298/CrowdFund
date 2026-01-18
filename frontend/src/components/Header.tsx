import { Wallet, User, Plus, Moon, Sun, LogOut } from 'lucide-react';
import { useWallet } from './WalletContext';
import { useTheme } from './ThemeContext';
import { useAuth } from './AuthContext';
import { WalletModal } from './WalletModal';
import { useState } from 'react';

interface HeaderProps {
  onNavigate: (screen: 'landing' | 'listing' | 'create' | 'dashboard' | 'auth') => void;
}

export function Header({ onNavigate }: HeaderProps) {
  const { address, balance, isConnected } = useWallet();
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [showWalletModal, setShowWalletModal] = useState(false);

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const handleLogout = () => {
    logout();
    onNavigate('landing');
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/5 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <button 
            onClick={() => onNavigate('landing')}
            className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent"
          >
            FundChain
          </button>

          <nav className="flex items-center gap-8">
            <button
              onClick={() => onNavigate('listing')}
              className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Explore
            </button>
            {isAuthenticated && (
              <>
                <button
                  onClick={() => onNavigate('create')}
                  className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create
                </button>
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <User className="w-4 h-4" />
                  Dashboard
                </button>
              </>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-gray-400" />
              ) : (
                <Moon className="w-4 h-4 text-gray-600" />
              )}
            </button>

            {isAuthenticated ? (
              <>
                {isConnected ? (
                  <button
                    onClick={() => setShowWalletModal(true)}
                    className="flex items-center gap-3 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 hover:border-cyan-500/40 transition-all"
                  >
                    <Wallet className="w-4 h-4 text-cyan-400" />
                    <div className="flex flex-col items-start">
                      <span className="text-xs text-gray-500 dark:text-gray-400">{balance} ETH</span>
                      <span className="text-sm font-mono text-gray-900 dark:text-white">{formatAddress(address!)}</span>
                    </div>
                  </button>
                ) : (
                  <button
                    onClick={() => setShowWalletModal(true)}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-medium transition-all shadow-lg shadow-cyan-500/20 text-white"
                  >
                    Connect Wallet
                  </button>
                )}
                
                <div className="flex items-center gap-2 pl-3 border-l border-gray-200 dark:border-white/10">
                  <div className="text-right mr-2">
                    <div className="text-sm font-medium">{user?.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-500 transition-colors"
                    aria-label="Logout"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => onNavigate('auth')}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-medium transition-all shadow-lg shadow-cyan-500/20 text-white"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {showWalletModal && <WalletModal onClose={() => setShowWalletModal(false)} />}
    </>
  );
}