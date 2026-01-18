import { useState, useEffect } from 'react';
import { ArrowLeft, Users, Clock, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Header } from './Header';
import { useWallet } from './WalletContext';
import { toast } from 'sonner@2.0.3';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { getCampaignMetadata } from '../services/api';
import { getCampaign, contribute, formatEther, CampaignData } from '../services/web3';

interface CampaignDetailProps {
  campaignId: string;
  onNavigate: (screen: 'listing' | 'landing' | 'auth') => void;
}

interface CampaignDetailData {
  campaignId: number;
  title: string;
  description: string;
  image: string;
  creator: string;
  creatorName: string;
  goal: number;
  raised: number;
  contributors: number;
  deadline: Date;
  status: 'active' | 'funded' | 'failed';
  category: string;
}

function getTimeRemaining(deadline: Date): string {
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  
  if (diff <= 0) return 'Ended';
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}

export function CampaignDetail({ campaignId, onNavigate }: CampaignDetailProps) {
  const { isConnected, address } = useWallet();
  const [amount, setAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [campaign, setCampaign] = useState<CampaignDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCampaign();
  }, [campaignId]);

  const loadCampaign = async () => {
    try {
      setLoading(true);
      const id = parseInt(campaignId);
      
      // 1. Get metadata from backend
      const metadata = await getCampaignMetadata(id);
      if (!metadata) {
        setLoading(false);
        return;
      }

      // 2. Get blockchain data
      const blockchainData = await getCampaign(id);
      if (!blockchainData) {
        setLoading(false);
        return;
      }

      // Determine status
      let status: 'active' | 'funded' | 'failed' = 'active';
      if (blockchainData.status === 1) status = 'funded';
      else if (blockchainData.status === 2) status = 'failed';
      else if (Number(blockchainData.deadline) * 1000 < Date.now()) {
        status = blockchainData.totalRaised >= blockchainData.goal ? 'funded' : 'failed';
      }

      setCampaign({
        campaignId: metadata.campaignId,
        title: metadata.title,
        description: metadata.description,
        image: metadata.imageUrl,
        creator: metadata.creatorAddress,
        creatorName: metadata.creatorAddress.substring(0, 6) + '...' + metadata.creatorAddress.substring(38),
        goal: parseFloat(formatEther(blockchainData.goal)),
        raised: parseFloat(formatEther(blockchainData.totalRaised)),
        contributors: 0, // Would need to fetch from events
        deadline: new Date(Number(blockchainData.deadline) * 1000),
        status,
        category: metadata.category,
      });
    } catch (error) {
      console.error('Error loading campaign:', error);
      toast.error('Failed to load campaign');
    } finally {
      setLoading(false);
    }
  };

  const handleContribute = async () => {
    if (!isConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!address) {
      toast.error('Wallet address not found. Please reconnect your wallet.');
      return;
    }

    const contributionAmount = parseFloat(amount);
    if (isNaN(contributionAmount) || contributionAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!campaign) return;

    // Check if user is the creator
    if (campaign.creator.toLowerCase() === address.toLowerCase()) {
      toast.error('You cannot contribute to your own campaign');
      return;
    }

    // Check if campaign is active
    if (campaign.status !== 'active') {
      toast.error('This campaign is no longer accepting contributions');
      return;
    }

    // Check if deadline has passed
    if (campaign.deadline.getTime() < Date.now()) {
      toast.error('Campaign deadline has passed');
      return;
    }

    setIsProcessing(true);
    
    try {
      toast.info('Processing contribution...', {
        description: 'Please confirm the transaction in MetaMask',
      });

      await contribute(campaign.campaignId, contributionAmount);
      
      setIsProcessing(false);
      toast.success(`Successfully contributed ${amount} ETH! 🎉`, {
        description: 'Your transaction has been confirmed on-chain',
      });
      setAmount('');
      
      // Reload campaign data
      await loadCampaign();
    } catch (error: any) {
      setIsProcessing(false);
      
      // Show user-friendly error message
      const errorMessage = error.message || 'An error occurred';
      toast.error('Failed to contribute', {
        description: errorMessage,
        duration: 5000,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Campaign not found</p>
      </div>
    );
  }

  const progress = (campaign.raised / campaign.goal) * 100;
  const timeLeft = getTimeRemaining(campaign.deadline);

  return (
    <div className="min-h-screen">
      <Header onNavigate={onNavigate} />

      <div className="pt-24 px-6 pb-12">
        <div className="max-w-5xl mx-auto">
          <button
            onClick={() => onNavigate('listing')}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to campaigns
          </button>

          {/* Campaign Image */}
          <div className="aspect-video w-full rounded-2xl overflow-hidden mb-8 bg-gray-200 dark:bg-gray-800">
            <ImageWithFallback
              src={campaign.image}
              alt={campaign.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm font-medium">
                  {campaign.category}
                </span>
                <span className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  campaign.status === 'active' 
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : campaign.status === 'funded'
                    ? 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
                    : 'bg-red-500/10 border border-red-500/20 text-red-400'
                }`}>
                  {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                </span>
              </div>

              <h1 className="text-4xl font-bold mb-4">{campaign.title}</h1>
              
              <div className="flex items-center gap-4 mb-8 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>{campaign.contributors} backers</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>{timeLeft} remaining</span>
                </div>
              </div>

              <div className="prose prose-invert max-w-none mb-8">
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{campaign.description}</p>
              </div>

              {/* Creator Info */}
              <div className="p-6 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-gray-200 dark:border-white/10">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-3">Campaign Creator</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold mb-1">{campaign.creatorName}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 font-mono">{campaign.creator}</div>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-400 text-sm">
                    <CheckCircle className="w-4 h-4" />
                    Verified
                  </div>
                </div>
              </div>
            </div>

            {/* Funding Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 p-6 rounded-2xl bg-white dark:bg-white/[0.02] border border-gray-200 dark:border-white/10">
                <div className="mb-6">
                  <div className="text-3xl font-bold mb-1">{campaign.raised} ETH</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">raised of {campaign.goal} ETH goal</div>
                </div>

                <div className="mb-6">
                  <div className="h-3 bg-gray-200 dark:bg-white/5 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">{progress.toFixed(1)}% funded</div>
                </div>

                <div className="space-y-4 mb-6">
                  <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/5">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Contributors</span>
                    <span className="font-semibold">{campaign.contributors}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-white/5">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Time Left</span>
                    <span className="font-semibold">{timeLeft}</span>
                  </div>
                </div>

                {campaign.status === 'active' && (
                  <>
                    <div className="mb-4">
                      <label className="block text-sm font-medium mb-2">Contribution Amount</label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.0"
                          className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-300 dark:border-white/10 focus:outline-none focus:border-cyan-500/50"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                          ETH
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleContribute}
                      disabled={isProcessing || !isConnected}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-semibold transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-white"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        'Fund Campaign'
                      )}
                    </button>

                    {!isConnected && (
                      <div className="mt-3 text-xs text-center text-gray-500 dark:text-gray-400">
                        Connect your wallet to contribute
                      </div>
                    )}
                  </>
                )}

                {campaign.status === 'funded' && (
                  <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold mb-1">Campaign Funded!</div>
                      <div className="text-blue-300/80">This campaign has reached its funding goal.</div>
                    </div>
                  </div>
                )}

                <div className="mt-4 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                  <div className="flex items-start gap-3 text-sm text-emerald-400">
                    <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-medium mb-1">On-Chain Transparency</div>
                      <div className="text-emerald-300/70">
                        All contributions are tracked on Ethereum. If the goal isn't met by the deadline, contributors can claim refunds.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}