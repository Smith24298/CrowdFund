# FundChain Backend

Backend API for FundChain - **Metadata storage only**.

## Important

This backend:
- ✅ Stores campaign metadata (title, description, image, category)
- ✅ Does NOT store blockchain state (raised amount, status, etc.)
- ✅ Does NOT hold ETH or private keys
- ✅ Does NOT sign blockchain transactions

**Blockchain is the source of truth for all financial data.**

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Update `.env` with your MongoDB connection string.

4. Run development server:
```bash
npm run dev
```

## API Endpoints

### POST /api/campaigns
Create campaign metadata.

**Request Body:**
```json
{
  "campaignId": 1,
  "title": "My Campaign",
  "description": "Campaign description",
  "imageUrl": "https://example.com/image.jpg",
  "category": "Technology",
  "creatorAddress": "0x..."
}
```

### GET /api/campaigns
Get all campaigns (with optional filters).

**Query Parameters:**
- `category` - Filter by category
- `creatorAddress` - Filter by creator

### GET /api/campaigns/:campaignId
Get campaign metadata by ID.

## Database Schema

```typescript
{
  campaignId: number,      // From blockchain
  title: string,
  description: string,
  imageUrl: string,
  category: string,
  creatorAddress: string,
  createdAt: Date
}
```
