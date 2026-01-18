import { Router } from 'express';
import {
  createCampaign,
  getAllCampaigns,
  getCampaignById,
} from '../controllers/campaignController';

const router = Router();

/**
 * Campaign Routes
 * All routes are prefixed with /api/campaigns
 */

// POST /api/campaigns - Create campaign metadata
router.post('/', createCampaign);

// GET /api/campaigns - Get all campaigns
router.get('/', getAllCampaigns);

// GET /api/campaigns/:campaignId - Get campaign by ID
router.get('/:campaignId', getCampaignById);

export default router;
