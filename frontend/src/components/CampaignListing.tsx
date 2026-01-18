import { useState, useEffect } from 'react';
import { Filter, Loader2 } from 'lucide-react';
import { Header } from './Header';
import { CampaignCard } from './CampaignCard';
import { getAllCampaignsMetadata } from '../services/api';
import { getCampaign, getTotalCampaigns, formatEther, CampaignData } from '../services/web3';

interface CampaignListingProps {
  onNavigate: (screen: 'detail' | 'landing' | 'auth', campaignId?: string) => void;
}

type FilterType = 'all' | 'active' | 'funded' | 'failed';
type SortType = 'newest' | 'trending' | 'funded';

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
}

export function CampaignListing({ onNavigate }: CampaignListingProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('trending');
  const [campaigns, setCampaigns] = useState<CampaignWithData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    try {
      setLoading(true);
      
      // 1. Get all metadata from backend
      const metadataList = await getAllCampaignsMetadata();
      
      // 2. Fetch blockchain data for each campaign
      const campaignsWithData: CampaignWithData[] = await Promise.all(
        metadataList.map(async (metadata) => {
          try {
            const blockchainData = await getCampaign(metadata.campaignId);
            
            if (!blockchainData) {
              return null;
            }

            // Determine status from blockchain
            let status: 'active' | 'funded' | 'failed' = 'active';
            if (blockchainData.status === 1) status = 'funded';
            else if (blockchainData.status === 2) status = 'failed';
            else if (Number(blockchainData.deadline) * 1000 < Date.now()) {
              status = blockchainData.totalRaised >= blockchainData.goal ? 'funded' : 'failed';
            }

            return {
              id: metadata.campaignId.toString(),
              campaignId: metadata.campaignId,
              title: metadata.title,
              description: metadata.description,
              shortDescription: metadata.description.substring(0, 100) + '...',
              image: metadata.imageUrl,
              creator: metadata.creatorAddress,
              creatorName: metadata.creatorAddress.substring(0, 6) + '...' + metadata.creatorAddress.substring(38),
              goal: parseFloat(formatEther(blockchainData.goal)),
              raised: parseFloat(formatEther(blockchainData.totalRaised)),
              contributors: 0, // Would need to fetch from events
              deadline: new Date(Number(blockchainData.deadline) * 1000),
              status,
              category: metadata.category,
            };
          } catch (error) {
            console.error(`Error loading campaign ${metadata.campaignId}:`, error);
            return null;
          }
        })
      );

      // Filter out nulls
      const validCampaigns = campaignsWithData.filter((c): c is CampaignWithData => c !== null);
      setCampaigns(validCampaigns);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCampaigns = campaigns.filter(campaign => {
    if (filter === 'all') return true;
    return campaign.status === filter;
  });

  const sortedCampaigns = [...filteredCampaigns].sort((a, b) => {
    switch (sort) {
      case 'trending':
        return b.raised - a.raised;
      case 'funded':
        return b.raised - a.raised;
      case 'newest':
      default:
        return b.deadline.getTime() - a.deadline.getTime();
    }
  });

  return (
    <div className="min-h-screen">
      <Header onNavigate={onNavigate} />

      <div className="pt-24 px-6 pb-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-3">Explore Campaigns</h1>
            <p className="text-gray-600 dark:text-gray-400">Discover and support innovative Web3 projects</p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 mb-8 p-4 rounded-xl bg-white dark:bg-white/[0.02] border border-gray-200 dark:border-white/5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Filter:</span>
            </div>
            <div className="flex gap-2">
              {(['all', 'active', 'funded', 'failed'] as FilterType[]).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filter === f
                      ? 'bg-cyan-500 text-white'
                      : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">Sort by:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortType)}
                className="px-4 py-2 rounded-lg bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-sm focus:outline-none focus:border-cyan-500/50"
              >
                <option value="trending">Trending</option>
                <option value="newest">Newest</option>
                <option value="funded">Most Funded</option>
              </select>
            </div>
          </div>

          {/* Campaign Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
            </div>
          ) : (
            <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedCampaigns.map(campaign => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                onClick={() => onNavigate('detail', campaign.id)}
              />
            ))}
          </div>

          {sortedCampaigns.length === 0 && (
            <div className="text-center py-20">
              <p className="text-gray-600 dark:text-gray-400">No campaigns found matching your filters.</p>
            </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}