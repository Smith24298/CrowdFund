import { Users, Clock } from 'lucide-react';
import { Campaign, getTimeRemaining } from '../data/campaigns';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface CampaignCardProps {
  campaign: Campaign;
  onClick: () => void;
}

export function CampaignCard({ campaign, onClick }: CampaignCardProps) {
  const progress = (campaign.raised / campaign.goal) * 100;
  const timeLeft = getTimeRemaining(campaign.deadline);

  return (
    <button
      onClick={onClick}
      className="group w-full text-left rounded-2xl overflow-hidden bg-white dark:bg-white/[0.02] border border-gray-200 dark:border-white/10 hover:border-cyan-500/30 transition-all hover:shadow-lg hover:shadow-cyan-500/10"
    >
      <div className="aspect-video w-full overflow-hidden bg-gray-200 dark:bg-gray-800">
        <ImageWithFallback
          src={campaign.image}
          alt={campaign.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium">
            {campaign.category}
          </span>
          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
            campaign.status === 'active' 
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
              : campaign.status === 'funded'
              ? 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
              : 'bg-red-500/10 border border-red-500/20 text-red-400'
          }`}>
            {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
          </span>
        </div>

        <h3 className="font-semibold text-lg mb-2 line-clamp-2 group-hover:text-cyan-400 transition-colors">
          {campaign.title}
        </h3>
        
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
          {campaign.shortDescription}
        </p>

        <div className="mb-4">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-2xl font-bold">{campaign.raised} ETH</span>
            <span className="text-sm text-gray-500 dark:text-gray-400">of {campaign.goal} ETH</span>
          </div>
          <div className="h-2 bg-gray-200 dark:bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>{campaign.contributors} backers</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{timeLeft}</span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/5">
          <div className="text-xs text-gray-500">
            by <span className="text-gray-600 dark:text-gray-400 font-mono">{campaign.creator.slice(0, 10)}...</span>
          </div>
        </div>
      </div>
    </button>
  );
}