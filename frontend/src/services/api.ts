/**
 * Backend API Service
 * Handles all HTTP requests to the backend
 */

import { logInfo, logError, logDebug, logApi, logTiming } from '../utils/debug';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Log API configuration on import
if (import.meta.env.DEV) {
  logApi('API Service initialized', { baseUrl: API_BASE_URL });
}

export interface CampaignMetadata {
  campaignId: number;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  creatorAddress: string;
  createdAt: string;
}

/**
 * Create campaign metadata
 */
export const createCampaignMetadata = async (
  metadata: Omit<CampaignMetadata, 'createdAt'>
): Promise<CampaignMetadata> => {
  const startTime = Date.now();
  logApi('Creating campaign metadata', { campaignId: metadata.campaignId });

  try {
    const url = `${API_BASE_URL}/campaigns`;
    logApi('POST request', { url, body: metadata });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });

    logApi('Response received', { 
      status: response.status, 
      statusText: response.statusText,
      duration: `${Date.now() - startTime}ms`,
    });

    if (!response.ok) {
      const error = await response.json();
      logError('API error response', undefined, {
        status: response.status,
        error,
        url,
      });
      throw new Error(error.error || 'Failed to create campaign metadata');
    }

    const result = await response.json();
    logInfo('✅ Campaign metadata created', { 
      campaignId: metadata.campaignId,
      duration: `${Date.now() - startTime}ms`,
    });
    return result.data;
  } catch (error) {
    logError('❌ Error creating campaign metadata', error, {
      campaignId: metadata.campaignId,
      duration: `${Date.now() - startTime}ms`,
    });
    throw error;
  }
};

/**
 * Get all campaigns metadata
 */
export const getAllCampaignsMetadata = async (
  filters?: { category?: string; creatorAddress?: string }
): Promise<CampaignMetadata[]> => {
  const startTime = Date.now();
  logApi('Fetching all campaigns', { filters });

  try {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.creatorAddress) params.append('creatorAddress', filters.creatorAddress);

    const url = `${API_BASE_URL}/campaigns${params.toString() ? `?${params.toString()}` : ''}`;
    logApi('GET request', { url });

    const response = await fetch(url);

    logApi('Response received', { 
      status: response.status,
      duration: `${Date.now() - startTime}ms`,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      logError('API error response', undefined, {
        status: response.status,
        error,
        url,
      });
      throw new Error(error.error || 'Failed to fetch campaigns');
    }

    const result = await response.json();
    logInfo('✅ Campaigns fetched', { 
      count: result.data?.length || 0,
      duration: `${Date.now() - startTime}ms`,
    });
    return result.data;
  } catch (error) {
    logError('❌ Error fetching campaigns', error, {
      filters,
      duration: `${Date.now() - startTime}ms`,
    });
    throw error;
  }
};

/**
 * Get campaign metadata by ID
 */
export const getCampaignMetadata = async (
  campaignId: number
): Promise<CampaignMetadata | null> => {
  const startTime = Date.now();
  logApi('Fetching campaign metadata', { campaignId });

  try {
    const url = `${API_BASE_URL}/campaigns/${campaignId}`;
    logApi('GET request', { url });

    const response = await fetch(url);

    logApi('Response received', { 
      status: response.status,
      duration: `${Date.now() - startTime}ms`,
    });

    if (!response.ok) {
      if (response.status === 404) {
        logDebug('Campaign not found', { campaignId });
        return null;
      }
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      logError('API error response', undefined, {
        status: response.status,
        error,
        url,
      });
      throw new Error(error.error || 'Failed to fetch campaign metadata');
    }

    const result = await response.json();
    logInfo('✅ Campaign metadata fetched', { 
      campaignId,
      duration: `${Date.now() - startTime}ms`,
    });
    return result.data;
  } catch (error) {
    logError('❌ Error fetching campaign metadata', error, {
      campaignId,
      duration: `${Date.now() - startTime}ms`,
    });
    throw error;
  }
};
