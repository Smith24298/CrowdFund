import { useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { CampaignListing } from './components/CampaignListing';
import { CampaignDetail } from './components/CampaignDetail';
import { CreateCampaign } from './components/CreateCampaign';
import { UserDashboard } from './components/UserDashboard';
import { WalletProvider } from './components/WalletContext';
import { ThemeProvider } from './components/ThemeContext';
import { AuthProvider, useAuth } from './components/AuthContext';
import { AuthPage } from './components/AuthPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NetworkStatus } from './components/NetworkStatus';
import { logEnv } from './utils/debug';

// Log environment info on app start
if (import.meta.env.DEV) {
  logEnv();
}

type Screen = 'landing' | 'listing' | 'detail' | 'create' | 'dashboard' | 'auth';

function AppContent() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('landing');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  const handleNavigate = (screen: Screen, campaignId?: string) => {
    // Protect certain routes with authentication
    if ((screen === 'create' || screen === 'dashboard') && !isAuthenticated) {
      setCurrentScreen('auth');
      return;
    }
    
    setCurrentScreen(screen);
    if (campaignId) {
      setSelectedCampaignId(campaignId);
    }
  };

  // Show auth page if needed
  if (currentScreen === 'auth') {
    return <AuthPage onSuccess={() => setCurrentScreen('landing')} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a0a] text-gray-900 dark:text-white transition-colors duration-200">
      {currentScreen === 'landing' && <LandingPage onNavigate={handleNavigate} />}
      {currentScreen === 'listing' && <CampaignListing onNavigate={handleNavigate} />}
      {currentScreen === 'detail' && selectedCampaignId && (
        <CampaignDetail campaignId={selectedCampaignId} onNavigate={handleNavigate} />
      )}
      {currentScreen === 'create' && <CreateCampaign onNavigate={handleNavigate} />}
      {currentScreen === 'dashboard' && <UserDashboard onNavigate={handleNavigate} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <WalletProvider>
            <NetworkStatus />
            <AppContent />
          </WalletProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}