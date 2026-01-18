import { ArrowRight, Shield, Zap, Globe, TrendingUp } from 'lucide-react';
import { Header } from './Header';
import { mockCampaigns } from '../data/campaigns';
import { CampaignCard } from './CampaignCard';

interface LandingPageProps {
  onNavigate: (screen: 'listing' | 'detail' | 'auth', campaignId?: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const featuredCampaigns = mockCampaigns.slice(0, 3);

  return (
    <div className="min-h-screen">
      <Header onNavigate={onNavigate} />

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-6xl font-bold mb-6 leading-tight">
            Fund Ideas.{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              Trust Code.
            </span>
          </h1>
          <p className="text-xl text-gray-400 mb-12 max-w-2xl mx-auto">
            The first fully decentralized crowdfunding platform. 
            Transparent, secure, and powered by smart contracts.
          </p>
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => onNavigate('listing')}
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-semibold transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
            >
              Explore Campaigns
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 bg-gradient-to-b from-transparent via-transparent to-gray-100/50 dark:to-white/[0.02]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/20 flex items-center justify-center">
                <Zap className="w-8 h-8 text-cyan-400" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Create Campaign</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Launch your project with a smart contract. Set your funding goal and deadline.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/20 flex items-center justify-center">
                <Globe className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Receive Funding</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Supporters contribute ETH directly to your campaign's smart contract.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/20 flex items-center justify-center">
                <Shield className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="text-xl font-semibold mb-3">100% Transparent</h3>
              <p className="text-gray-600 dark:text-gray-400">
                All transactions are on-chain. Contributors can request refunds if goals aren't met.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Campaigns */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold mb-2">Featured Campaigns</h2>
              <p className="text-gray-600 dark:text-gray-400">Support innovative projects changing the world</p>
            </div>
            <button
              onClick={() => onNavigate('listing')}
              className="text-cyan-400 hover:text-cyan-300 flex items-center gap-2 transition-colors"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {featuredCampaigns.map(campaign => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                onClick={() => onNavigate('detail', campaign.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-20 px-6 border-t border-gray-200 dark:border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12 text-center">
            <div>
              <div className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-2">
                $2.4M+
              </div>
              <div className="text-gray-600 dark:text-gray-400">Total Raised</div>
            </div>
            <div>
              <div className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent mb-2">
                1,200+
              </div>
              <div className="text-gray-600 dark:text-gray-400">Active Campaigns</div>
            </div>
            <div>
              <div className="text-4xl font-bold bg-gradient-to-r from-emerald-400 to-green-500 bg-clip-text text-transparent mb-2">
                15K+
              </div>
              <div className="text-gray-600 dark:text-gray-400">Contributors</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}