import { useState, useEffect } from 'react';
import { ArrowLeft, Upload, Loader2, CheckCircle } from 'lucide-react';
import { Header } from './Header';
import { useWallet } from './WalletContext';
import { useAuth } from './AuthContext';
import { toast } from 'sonner@2.0.3';
import { logDebug, logError } from '../utils/debug';

interface CreateCampaignProps {
  onNavigate: (screen: 'listing' | 'dashboard' | 'auth') => void;
}

export function CreateCampaign({ onNavigate }: CreateCampaignProps) {
  const { isConnected, address } = useWallet();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Technology',
    goal: '',
    duration: '30',
    image: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    logDebug('Form submitted', { 
      step,
      formData: {
        title: formData.title,
        goal: formData.goal,
        duration: formData.duration,
        category: formData.category,
      },
      isAuthenticated,
      isConnected,
    });
    
    if (!isAuthenticated) {
      logError('Submit failed - not authenticated');
      toast.error('Please sign in first');
      onNavigate('auth');
      return;
    }

    if (!isConnected) {
      logError('Submit failed - wallet not connected');
      toast.error('Please connect your wallet to deploy the smart contract');
      return;
    }

    // Validate form data
    if (!formData.title || !formData.description) {
      logError('Submit failed - missing required fields');
      toast.error('Please fill in all required fields');
      return;
    }

    if (!formData.goal || parseFloat(formData.goal) <= 0) {
      logError('Submit failed - invalid goal');
      toast.error('Please enter a valid funding goal');
      return;
    }

    if (!formData.duration || parseInt(formData.duration) < 1 || parseInt(formData.duration) > 90) {
      logError('Submit failed - invalid duration');
      toast.error('Please enter a valid duration (1-90 days)');
      return;
    }

    setIsProcessing(true);
    
    try {
      logDebug('Starting campaign creation process');
      // Import web3 service
      const { createCampaign: createCampaignOnChain } = await import('../services/web3');
      const { createCampaignMetadata } = await import('../services/api');

      // 1. Create campaign on blockchain
      const goalEth = parseFloat(formData.goal);
      const durationDays = parseInt(formData.duration);
      
      logDebug('Creating campaign on blockchain', { goalEth, durationDays });
      toast.info('Creating campaign on blockchain...', {
        description: 'Please confirm the transaction in MetaMask',
      });

      const campaignId = await createCampaignOnChain(goalEth, durationDays);
      logDebug('Campaign created on blockchain', { campaignId });
      
      // 2. Store metadata in backend
      logDebug('Storing campaign metadata', { campaignId });
      await createCampaignMetadata({
        campaignId,
        title: formData.title,
        description: formData.description,
        imageUrl: formData.image || 'https://via.placeholder.com/800x400',
        category: formData.category,
        creatorAddress: address || '',
      });

      setIsProcessing(false);
      logDebug('Campaign creation completed successfully', { campaignId });
      toast.success('Campaign created successfully! 🎉', {
        description: `Campaign ID: ${campaignId}. Your campaign is now live on-chain.`,
      });
      
      setTimeout(() => {
        onNavigate('dashboard');
      }, 1500);
    } catch (error: any) {
      setIsProcessing(false);
      logError('Campaign creation failed', error, {
        formData: {
          title: formData.title,
          goal: formData.goal,
          duration: formData.duration,
        },
      });
      toast.error('Failed to create campaign', {
        description: error.message || 'An error occurred',
      });
    }
  };

  const updateField = (field: string, value: string) => {
    logDebug('Form field updated', { field, value: field === 'description' ? value.substring(0, 50) + '...' : value });
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Log step changes
  useEffect(() => {
    logDebug('Step changed', { step, formData: {
      title: formData.title ? 'Set' : 'Empty',
      description: formData.description ? 'Set' : 'Empty',
      goal: formData.goal,
      duration: formData.duration,
    }});
  }, [step]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen">
        <Header onNavigate={onNavigate} />
        <div className="pt-24 px-6 pb-12">
          <div className="max-w-3xl mx-auto text-center py-20">
            <h2 className="text-3xl font-bold mb-4">Sign In Required</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">You need to sign in to create a campaign</p>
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

  return (
    <div className="min-h-screen">
      <Header onNavigate={onNavigate} />

      <div className="pt-24 px-6 pb-12">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => onNavigate('listing')}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-3">Create Campaign</h1>
            <p className="text-gray-600 dark:text-gray-400">Launch your project and start receiving contributions</p>
          </div>

          {/* Progress Steps */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step >= s
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white'
                      : 'bg-white/5 text-gray-500'
                  }`}>
                    {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                  </div>
                  {s < 3 && (
                    <div className={`flex-1 h-1 mx-2 ${
                      step > s ? 'bg-gradient-to-r from-cyan-500 to-blue-500' : 'bg-white/5'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-sm text-gray-400">
              <span>Campaign Details</span>
              <span>Funding Goals</span>
              <span>Review & Launch</span>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Step 1: Campaign Details */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Campaign Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="Enter a clear, compelling title"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-white border border-white/10 dark:border-white/10 light:border-gray-300 focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Description *</label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    placeholder="Describe your project, goals, and how funds will be used"
                    rows={6}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-white border border-white/10 dark:border-white/10 light:border-gray-300 focus:outline-none focus:border-cyan-500/50 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-white border border-white/10 dark:border-white/10 light:border-gray-300 focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="Technology">Technology</option>
                    <option value="Art">Art</option>
                    <option value="Environment">Environment</option>
                    <option value="Health">Health</option>
                    <option value="Education">Education</option>
                    <option value="Gaming">Gaming</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Campaign Image URL</label>
                  <div className="relative">
                    <input
                      type="url"
                      value={formData.image}
                      onChange={(e) => updateField('image', e.target.value)}
                      placeholder="https://example.com/image.jpg"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-white border border-white/10 dark:border-white/10 light:border-gray-300 focus:outline-none focus:border-cyan-500/50 pl-12"
                    />
                    <Upload className="w-5 h-5 text-gray-400 dark:text-gray-400 light:text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    logDebug('Step 1 Continue clicked', { 
                      currentStep: step,
                      formData: {
                        title: formData.title,
                        description: formData.description ? 'Set' : 'Empty',
                        category: formData.category,
                      }
                    });
                    setStep(2);
                  }}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-semibold transition-all shadow-lg shadow-cyan-500/20 text-white"
                >
                  Continue
                </button>
              </div>
            )}

            {/* Step 2: Funding Goals */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Funding Goal (ETH) *</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={formData.goal}
                      onChange={(e) => updateField('goal', e.target.value)}
                      placeholder="0.0"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-white border border-white/10 dark:border-white/10 light:border-gray-300 focus:outline-none focus:border-cyan-500/50 pr-16"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-400 light:text-gray-500">
                      ETH
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Set a realistic funding goal for your project
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Campaign Duration (days) *</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    required
                    value={formData.duration}
                    onChange={(e) => updateField('duration', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-white border border-white/10 dark:border-white/10 light:border-gray-300 focus:outline-none focus:border-cyan-500/50"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    How many days should the campaign run? (1-90 days)
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/10">
                  <p className="text-sm text-cyan-300/80">
                    <strong className="text-cyan-400">Note:</strong> If your campaign doesn't reach its goal by the deadline, contributors can claim full refunds through the smart contract.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      logDebug('Step 2 Back clicked', { currentStep: step });
                      setStep(1);
                    }}
                    className="flex-1 py-3.5 rounded-xl bg-white/5 dark:bg-white/5 light:bg-gray-100 hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-gray-200 font-semibold transition-all"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logDebug('Step 2 Continue clicked', { 
                        currentStep: step,
                        goal: formData.goal,
                        duration: formData.duration,
                      });
                      // Validate before proceeding
                      if (!formData.goal || parseFloat(formData.goal) <= 0) {
                        toast.error('Please enter a valid funding goal');
                        return;
                      }
                      if (!formData.duration || parseInt(formData.duration) < 1 || parseInt(formData.duration) > 90) {
                        toast.error('Please enter a valid duration (1-90 days)');
                        return;
                      }
                      setStep(3);
                    }}
                    className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-semibold transition-all shadow-lg shadow-cyan-500/20 text-white"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Review */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="p-6 rounded-xl bg-white/[0.02] dark:bg-white/[0.02] light:bg-gray-50 border border-white/10 dark:border-white/10 light:border-gray-200 space-y-4">
                  <div>
                    <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Title</div>
                    <div className="font-semibold">{formData.title}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Description</div>
                    <div className="text-sm text-gray-300 dark:text-gray-300 light:text-gray-700">{formData.description}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Category</div>
                      <div className="font-semibold">{formData.category}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Goal</div>
                      <div className="font-semibold">{formData.goal} ETH</div>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-400 dark:text-gray-400 light:text-gray-600 mb-1">Duration</div>
                    <div className="font-semibold">{formData.duration} days</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-yellow-500/5 border border-yellow-500/10">
                  <p className="text-sm text-yellow-300/80 dark:text-yellow-300/80 light:text-yellow-700">
                    <strong className="text-yellow-400 dark:text-yellow-400 light:text-yellow-600">Gas Fee Required:</strong> Creating a campaign requires deploying a smart contract. Estimated gas fee: ~0.015 ETH
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      logDebug('Step 3 Back clicked', { currentStep: step });
                      setStep(2);
                    }}
                    disabled={isProcessing}
                    className="flex-1 py-3.5 rounded-xl bg-white/5 dark:bg-white/5 light:bg-gray-100 hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-gray-200 font-semibold transition-all disabled:opacity-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 font-semibold transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex items-center justify-center gap-2 text-white"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Deploying Contract...
                      </>
                    ) : (
                      'Launch Campaign'
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}