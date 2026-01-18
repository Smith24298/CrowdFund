import { Request, Response } from 'express';
import { CampaignMetadata } from '../models/CampaignMetadata';
import { logInfo, logError, logDebug, logDb } from '../utils/logger';

/**
 * Create campaign metadata
 * POST /api/campaigns
 */
export const createCampaign = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  
  try {
    logDebug('Creating campaign metadata', { body: req.body });
    const { campaignId, title, description, imageUrl, category, creatorAddress } = req.body;

    // Validation
    if (!campaignId || !title || !description || !imageUrl || !category || !creatorAddress) {
      logError('Validation failed - missing required fields', undefined, {
        campaignId: !!campaignId,
        title: !!title,
        description: !!description,
        imageUrl: !!imageUrl,
        category: !!category,
        creatorAddress: !!creatorAddress,
      });
      res.status(400).json({ 
        error: 'All fields are required',
        missing: {
          campaignId: !campaignId,
          title: !title,
          description: !description,
          imageUrl: !imageUrl,
          category: !category,
          creatorAddress: !creatorAddress,
        },
      });
      return;
    }

    logDb('findOne', 'CampaignMetadata', { campaignId });
    // Check if campaignId already exists
    const existing = await CampaignMetadata.findOne({ campaignId });
    if (existing) {
      logError('Campaign metadata already exists', undefined, { campaignId });
      res.status(409).json({ 
        error: 'Campaign metadata already exists for this campaignId',
        campaignId,
      });
      return;
    }

    logDb('create', 'CampaignMetadata', { campaignId, title, category });
    const metadata = new CampaignMetadata({
      campaignId,
      title,
      description,
      imageUrl,
      category,
      creatorAddress: creatorAddress.toLowerCase(),
    });

    await metadata.save();
    logDb('save', 'CampaignMetadata', { campaignId, _id: metadata._id });

    const duration = Date.now() - startTime;
    logInfo(`✅ Campaign metadata created`, { campaignId, duration: `${duration}ms` });

    res.status(201).json({
      message: 'Campaign metadata created successfully',
      data: metadata,
    });
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logError('❌ Error creating campaign metadata', error, {
      campaignId: req.body.campaignId,
      duration: `${duration}ms`,
      errorCode: error.code,
      errorName: error.name,
    });
    
    const errorResponse: any = {
      error: 'Failed to create campaign metadata',
      timestamp: new Date().toISOString(),
    };

    if (process.env.DEBUG === 'true') {
      errorResponse.details = {
        message: error.message,
        code: error.code,
        name: error.name,
      };
    }

    res.status(500).json(errorResponse);
  }
};

/**
 * Get all campaigns metadata
 * GET /api/campaigns
 */
export const getAllCampaigns = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  
  try {
    const { category, creatorAddress } = req.query;
    logDebug('Fetching all campaigns', { category, creatorAddress });

    const filter: any = {};
    if (category) {
      filter.category = category;
    }
    if (creatorAddress) {
      filter.creatorAddress = (creatorAddress as string).toLowerCase();
    }

    logDb('find', 'CampaignMetadata', { filter });
    const campaigns = await CampaignMetadata.find(filter).sort({ createdAt: -1 });
    
    const duration = Date.now() - startTime;
    logInfo(`✅ Retrieved ${campaigns.length} campaigns`, { 
      count: campaigns.length,
      filters: Object.keys(filter).length,
      duration: `${duration}ms`,
    });

    res.status(200).json({
      message: 'Campaigns retrieved successfully',
      data: campaigns,
      count: campaigns.length,
    });
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logError('❌ Error fetching campaigns', error, { duration: `${duration}ms` });
    
    const errorResponse: any = {
      error: 'Failed to fetch campaigns',
      timestamp: new Date().toISOString(),
    };

    if (process.env.DEBUG === 'true') {
      errorResponse.details = {
        message: error.message,
        stack: error.stack,
      };
    }

    res.status(500).json(errorResponse);
  }
};

/**
 * Get campaign metadata by ID
 * GET /api/campaigns/:campaignId
 */
export const getCampaignById = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  
  try {
    const campaignId = parseInt(req.params.campaignId);
    logDebug('Fetching campaign by ID', { campaignId, rawParam: req.params.campaignId });

    if (isNaN(campaignId)) {
      logError('Invalid campaign ID', undefined, { 
        campaignId: req.params.campaignId,
        parsed: campaignId,
      });
      res.status(400).json({ 
        error: 'Invalid campaign ID',
        provided: req.params.campaignId,
      });
      return;
    }

    logDb('findOne', 'CampaignMetadata', { campaignId });
    const campaign = await CampaignMetadata.findOne({ campaignId });

    if (!campaign) {
      logError('Campaign not found', undefined, { campaignId });
      res.status(404).json({ 
        error: 'Campaign metadata not found',
        campaignId,
      });
      return;
    }

    const duration = Date.now() - startTime;
    logInfo(`✅ Campaign retrieved`, { campaignId, duration: `${duration}ms` });

    res.status(200).json({
      message: 'Campaign retrieved successfully',
      data: campaign,
    });
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logError('❌ Error fetching campaign', error, { 
      campaignId: req.params.campaignId,
      duration: `${duration}ms`,
    });
    
    const errorResponse: any = {
      error: 'Failed to fetch campaign',
      timestamp: new Date().toISOString(),
    };

    if (process.env.DEBUG === 'true') {
      errorResponse.details = {
        message: error.message,
        stack: error.stack,
      };
    }

    res.status(500).json(errorResponse);
  }
};
