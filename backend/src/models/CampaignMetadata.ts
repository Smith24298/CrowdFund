import mongoose, { Schema, Document } from 'mongoose';

/**
 * CampaignMetadata Interface
 * Stores ONLY metadata. Blockchain state is the source of truth.
 */
export interface ICampaignMetadata extends Document {
  campaignId: number; // From blockchain
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  creatorAddress: string;
  createdAt: Date;
}

const CampaignMetadataSchema = new Schema<ICampaignMetadata>({
  campaignId: {
    type: Number,
    required: true,
    unique: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  imageUrl: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  creatorAddress: {
    type: String,
    required: true,
    lowercase: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export const CampaignMetadata = mongoose.model<ICampaignMetadata>(
  'CampaignMetadata',
  CampaignMetadataSchema
);
