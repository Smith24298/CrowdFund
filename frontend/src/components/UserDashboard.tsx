import { useState, useEffect } from 'react';
import { ArrowLeft, TrendingUp, Heart, Wallet, Loader2, RefreshCw } from 'lucide-react';
import { Header } from './Header';
import { useWallet } from './WalletContext';
import { useAuth } from './AuthContext';
import { CampaignCard } from './CampaignCard';
import { getCreatedCampaigns, getBackedCampaigns, getCampaign, getContribution, formatEther, CampaignData } from '../services/web3';
import { getAllCampaignsMetadata, getCampaignMetadata, CampaignMetadata } from '../services/api';
import { logDebug, logError, logInfo } from '../utils/debug';
import { toast } from 'sonner';

interface UserDashboardProps {
  onNavigate: (screen: 'listing' | 'detail' | 'auth', campaignId?: string) => void;
}

interface CampaignWithData {
  id: string;
  campaignId: number;
  title: string;
  description: string;
  shortDescription: string;
  image: string;
  creator: string;
  creatorName: string;
  goal: number;
  raised: number;
  contributors: number;
  deadline: Date;
  status: 'active' | 'funded' | 'failed';
  category: string;
  userContribution?: number; // For backed campaigns
}

export function UserDashboard({ onNavigate }: UserDashboardProps) {
  const { address, balance, isConnected, refreshBalance } = useWallet();
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'created' | 'backed'>('created');
  const [createdCampaigns, setCreatedCampaigns] = useState<CampaignWithData[]>([]);
  const [backedCampaigns, setBackedCampaigns] = useState<CampaignWithData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated && address) {
      loadDashboard();
    }
  }, [isAuthenticated, address, activeTab]);

  const loadDashboard = async () => {
    if (!address) return;

    try {
      setLoading(true);
      logDebug('Loading dashboard', { address, tab: activeTab });

      if (activeTab === 'created') {
        await loadCreatedCampaigns();
      } else {
        await loadBackedCampaigns();
      }
    } catch (error) {
      logError('Error loading dashboard', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadCreatedCampaigns = async () => {
    if (!address) return;

    try {
      logDebug('Loading created campaigns', { address });
      
      // Get campaign IDs created by user from blockchain
      const campaignIds = await getCreatedCampaigns(address);
      logDebug('Found created campaign IDs', { campaignIds });

      if (campaignIds.length === 0) {
        setCreatedCampaigns([]);
        return;
      }

      // Fetch metadata and blockchain data for each campaign
      const campaigns: CampaignWithData[] = await Promise.all(
        campaignIds.map(async (campaignId) => {
          try {
            // Get metadata from backend
            const metadata = await getCampaignMetadata(campaignId);
            if (!metadata) {
              logDebug('Metadata not found for campaign', { campaignId });
              return null;
            }

            // Get blockchain data
            const blockchainData = await getCampaign(campaignId);
            if (!blockchainData) {
              return null;
            }

            // Determine status
            let status: 'active' | 'funded' | 'failed' = 'active';
            if (blockchainData.status === 1) status = 'funded';
            else if (blockchainData.status === 2) status = 'failed';
            else if (Number(blockchainData.deadline) * 1000 < Date.now()) {
              status = blockchainData.totalRaised >= blockchainData.goal ? 'funded' : 'failed';
            }

            return {
              id: campaignId.toString(),
              campaignId,
              title: metadata.title,
              description: metadata.description,
              shortDescription: metadata.description.substring(0, 100) + '...',
              image: metadata.imageUrl,
              creator: metadata.creatorAddress,
              creatorName: metadata.creatorAddress.substring(0, 6) + '...' + metadata.creatorAddress.substring(38),
              goal: parseFloat(formatEther(blockchainData.goal)),
              raised: parseFloat(formatEther(blockchainData.totalRaised)),
              contributors: 0, // Would need events to get accurate count
              deadline: new Date(Number(blockchainData.deadline) * 1000),
              status,
              category: metadata.category,
            };
          } catch (error) {
            logError(`Error loading campaign ${campaignId}`, error);
            return null;
          }
        })
      );

      const validCampaigns = campaigns.filter((c): c is CampaignWithData => c !== null);
      setCreatedCampaigns(validCampaigns);
      logInfo('✅ Created campaigns loaded', { count: validCampaigns.length });
    } catch (error) {
      logError('Error loading created campaigns', error);
      throw error;
    }
  };

  const loadBackedCampaigns = async () => {
    if (!address) return;

    try {
      logDebug('Loading backed campaigns', { address });
      
      // Get campaign IDs backed by user from blockchain
      const campaignIds = await getBackedCampaigns(address);
      logDebug('Found backed campaign IDs', { campaignIds });

      if (campaignIds.length === 0) {
        setBackedCampaigns([]);
        return;
      }

      // Fetch metadata and blockchain data for each campaign
      const campaigns: CampaignWithData[] = await Promise.all(
        campaignIds.map(async (campaignId) => {
          try {
            // Get metadata from backend
            const metadata = await getCampaignMetadata(campaignId);
            if (!metadata) {
              return null;
            }

            // Get blockchain data
            const blockchainData = await getCampaign(campaignId);
            if (!blockchainData) {
              return null;
            }

            // Get user's contribution amount
            const contributionWei = await getContribution(campaignId, address);
            const userContribution = parseFloat(formatEther(contributionWei));

            // Determine status
            let status: 'active' | 'funded' | 'failed' = 'active';
            if (blockchainData.status === 1) status = 'funded';
            else if (blockchainData.status === 2) status = 'failed';
            else if (Number(blockchainData.deadline) * 1000 < Date.now()) {
              status = blockchainData.totalRaised >= blockchainData.goal ? 'funded' : 'failed';
            }

            return {
              id: campaignId.toString(),
              campaignId,
              title: metadata.title,
              description: metadata.description,
              shortDescription: metadata.description.substring(0, 100) + '...',
              image: metadata.imageUrl,
              creator: metadata.creatorAddress,
              creatorName: metadata.creatorAddress.substring(0, 6) + '...' + metadata.creatorAddress.substring(38),
              goal: parseFloat(formatEther(blockchainData.goal)),
              raised: parseFloat(formatEther(blockchainData.totalRaised)),
              contributors: 0,
              deadline: new Date(Number(blockchainData.deadline) * 1000),
              status,
              category: metadata.category,
              userContribution,
            };
          } catch (error) {
            logError(`Error loading backed campaign ${campaignId}`, error);
            return null;
          }
        })
      );

      const validCampaigns = campaigns.filter((c): c is CampaignWithData => c !== null);
      setBackedCampaigns(validCampaigns);
      logInfo('✅ Backed campaigns loaded', { count: validCampaigns.length });
    } catch (error) {
      logError('Error loading backed campaigns', error);
      throw error;
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshBalance();
      await loadDashboard();
      toast.success('Dashboard refreshed');
    } catch (error) {
      logError('Error refreshing dashboard', error);
      toast.error('Failed to refresh dashboard');
    } finally {
      setRefreshing(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen">
        <Header onNavigate={onNavigate} />
        <div className="pt-24 px-6 pb-12">
          <div className="max-w-7xl mx-auto text-center py-20">
            <h2 className="text-3xl font-bold mb-4">Sign In Required</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">You need to sign in to view your dashboard</p>
            <button
              onClick={() => onNavigate('auth')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-medium transition-all shadow-lg shadow-cyan-500/20 text-white"
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentCampaigns = activeTab === 'created' ? createdCampaigns : backedCampaigns;

  return (
    <div className="min-h-screen">
      <Header onNavigate={onNavigate} />

      <div className="pt-24 px-6 pb-12">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => onNavigate('listing')}
            className="flex items-center gap-2 text-gray-400 hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to campaigns
          </button>


          {/* Header with refresh */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-3">Dashboard</h1>
              <p className="text-gray-400">Manage your campaigns and contributions</p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="px-4 py-2 rounded-xl bg-white/5 dark:bg-white/5 hover:bg-white/10 dark:hover:bg-white/10 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Stats */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <div className="p-6 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-cyan-400" />
                </div>
                <div>
                  <div className="text-sm text-gray-400">Wallet Balance</div>
                  <div className="text-2xl font-bold">{balance} ETH</div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <div className="text-sm text-gray-400">Campaigns Created</div>
                  <div className="text-2xl font-bold">
                    {loading ? '...' : createdCampaigns.length}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-green-500/10 border border-emerald-500/20">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <div className="text-sm text-gray-400">Campaigns Backed</div>
                  <div className="text-2xl font-bold">
                    {loading ? '...' : backedCampaigns.length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-8">
            <button
              onClick={() => setActiveTab('created')}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                activeTab === 'created'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20'
                  : 'bg-white/5 dark:bg-white/5 light:bg-gray-100 text-gray-400 dark:text-gray-400 light:text-gray-600 hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-gray-200'
              }`}
            >
              Created Campaigns
            </button>
            <button
              onClick={() => setActiveTab('backed')}
              className={`px-6 py-3 rounded-xl font-medium transition-all ${
                activeTab === 'backed'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/20'
                  : 'bg-white/5 dark:bg-white/5 light:bg-gray-100 text-gray-400 dark:text-gray-400 light:text-gray-600 hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-gray-200'
              }`}
            >
              Backed Campaigns
            </button>
          </div>

          {/* Campaign Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
            </div>
          ) : (
            <>
              {activeTab === 'created' && (
                <div>
                  {createdCampaigns.length > 0 ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {createdCampaigns.map(campaign => (
                        <CampaignCard
                          key={campaign.id}
                          campaign={campaign}
                          onClick={() => onNavigate('detail', campaign.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20 text-gray-400 dark:text-gray-400">
                      <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg mb-2">No campaigns created yet</p>
                      <p className="text-sm mb-6">Start by creating your first campaign!</p>
                      <button
                        onClick={() => onNavigate('create')}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-medium transition-all shadow-lg shadow-cyan-500/20 text-white"
                      >
                        Create Campaign
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'backed' && (
                <div>
                  {backedCampaigns.length > 0 ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {backedCampaigns.map(campaign => (
                        <div key={campaign.id} className="relative">
                          <CampaignCard
                            campaign={campaign}
                            onClick={() => onNavigate('detail', campaign.id)}
                          />
                          {campaign.userContribution && campaign.userContribution > 0 && (
                            <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30">
                              <div className="text-xs text-emerald-400 font-medium">
                                Your Contribution
                              </div>
                              <div className="text-sm font-bold text-emerald-300">
                                {campaign.userContribution.toFixed(4)} ETH
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20 text-gray-400 dark:text-gray-400">
                      <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg mb-2">No campaigns backed yet</p>
                      <p className="text-sm mb-6">Explore campaigns and start supporting projects!</p>
                      <button
                        onClick={() => onNavigate('listing')}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-medium transition-all shadow-lg shadow-cyan-500/20 text-white"
                      >
                        Explore Campaigns
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}