# FundChain Architecture Documentation

## System Overview
FundChain is a decentralized crowdfunding platform with two layers:
- **Authentication Layer**: Traditional web2 login for user data management
- **Blockchain Layer**: Smart contracts for campaign funding and transparency

---

## Core Data Models

### User (Authentication Layer)
```typescript
interface User {
  id: string;           // Unique identifier for the user
  email: string;        // User's email address
  name: string;         // User's display name
}
```

**Purpose**: Store user profile information for campaign management dashboard
**Storage**: LocalStorage (mock) - In production: Database
**Security**: Passwords hashed, sessions managed via JWT tokens

---

### Campaign (Blockchain + Database)
```typescript
interface Campaign {
  id: string;                    // Unique campaign identifier
  title: string;                 // Campaign name/title
  description: string;           // Full campaign description
  shortDescription: string;      // Brief summary for card display
  image: string;                 // Campaign banner image URL
  creator: string;               // Ethereum address of campaign creator (0x...)
  creatorName: string;           // Human-readable creator name
  goal: number;                  // Funding goal in ETH
  raised: number;                // Current amount raised in ETH
  contributors: number;          // Count of unique contributors
  deadline: Date;                // Campaign end timestamp
  status: 'active' | 'funded' | 'failed';  // Campaign state
  category: string;              // Campaign category (Technology, Art, etc.)
}
```

**Purpose**: Represents a crowdfunding campaign
**Storage**: 
- On-chain: goal, raised, deadline, creator, contributors
- Off-chain: title, description, image, category (stored in IPFS/database)

---

## Context Providers (React State Management)

### 1. ThemeContext
**File**: `/components/ThemeContext.tsx`

**State**:
- `theme: 'dark' | 'light'` - Current theme mode

**Functions**:
- `toggleTheme()` - Switches between dark and light mode
  - Updates document.documentElement.classList
  - Persists preference to localStorage

**Usage**: Provides theme switching across entire app

---

### 2. AuthContext
**File**: `/components/AuthContext.tsx`

**State**:
- `user: User | null` - Currently logged-in user
- `isAuthenticated: boolean` - Login status

**Functions**:
- `login(email, password): Promise<boolean>`
  - Validates credentials against stored users
  - Sets user session
  - Returns success/failure
  
- `signup(email, password, name): Promise<boolean>`
  - Creates new user account
  - Checks for duplicate emails
  - Auto-logs in after signup
  
- `loginWithGoogle(): Promise<boolean>`
  - Simulates Google OAuth flow
  - Creates session from Google user data
  
- `logout()`
  - Clears user session
  - Removes localStorage data

**Storage**: localStorage (mock database)
**Production**: Would connect to backend API with JWT authentication

---

### 3. WalletContext
**File**: `/components/WalletContext.tsx`

**State**:
- `address: string | null` - Connected Ethereum wallet address
- `balance: string` - ETH balance of connected wallet
- `isConnected: boolean` - Wallet connection status

**Functions**:
- `connect(): Promise<void>`
  - Simulates MetaMask connection
  - In production: Uses `window.ethereum.request({ method: 'eth_requestAccounts' })`
  - Fetches wallet address and balance
  
- `disconnect()`
  - Disconnects wallet
  - Clears wallet state

**Production Integration**:
```javascript
// Real implementation would use:
const provider = new ethers.BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
const address = await signer.getAddress();
const balance = await provider.getBalance(address);
```

---

## Key Components

### 1. Header Component
**File**: `/components/Header.tsx`

**Props**:
- `onNavigate: (screen) => void` - Navigation handler

**Features**:
- Theme toggle button
- Authentication state display
- Wallet connection button
- User profile menu with logout
- Dynamic navigation based on auth status

**Logic**:
- Shows "Sign In" if not authenticated
- Shows user info + logout if authenticated
- Shows "Connect Wallet" if not connected (but authenticated)
- Shows wallet address + balance if connected

---

### 2. AuthPage Component
**File**: `/components/AuthPage.tsx`

**Props**:
- `onSuccess: () => void` - Callback after successful auth

**State**:
- `mode: 'login' | 'signup'` - Current form mode
- `isLoading: boolean` - Form submission state
- `isGoogleLoading: boolean` - Google auth loading state
- `formData: { email, password, name }` - Form inputs

**Features**:
- Google OAuth button
- Email/password form
- Mode switching (login ↔ signup)
- Form validation
- Error handling with toast notifications

**Validation Rules**:
- Email: Must be valid email format
- Password: Minimum 6 characters
- Name: Required for signup only

---

### 3. CampaignCard Component
**File**: `/components/CampaignCard.tsx`

**Props**:
- `campaign: Campaign` - Campaign data to display
- `onClick: () => void` - Click handler for navigation

**Displays**:
- Campaign image
- Category badge
- Status badge (active/funded/failed)
- Title and short description
- Funding progress (raised/goal)
- Progress bar (visual representation)
- Contributor count
- Time remaining
- Creator address (shortened)

**Calculations**:
- `progress = (raised / goal) * 100` - Percentage funded
- `timeLeft = getTimeRemaining(deadline)` - Human-readable countdown

---

### 4. CampaignDetail Component
**File**: `/components/CampaignDetail.tsx`

**Props**:
- `campaignId: string` - ID of campaign to display
- `onNavigate: (screen) => void` - Navigation handler

**State**:
- `amount: string` - User's contribution amount input
- `isProcessing: boolean` - Transaction processing state

**Features**:
- Full campaign display (image, description, creator info)
- Contribution form with ETH input
- Real-time progress tracking
- Transaction status feedback
- Wallet connection requirement check

**Flow**:
1. User enters contribution amount
2. Clicks "Fund Campaign"
3. System checks wallet connection
4. Simulates blockchain transaction (2.5s delay)
5. Shows success/error toast
6. Updates UI (in production, would listen to smart contract events)

---

### 5. CreateCampaign Component
**File**: `/components/CreateCampaign.tsx`

**Props**:
- `onNavigate: (screen) => void` - Navigation handler

**State**:
- `step: 1 | 2 | 3` - Current form step
- `isProcessing: boolean` - Contract deployment state
- `formData: { title, description, category, goal, duration, image }` - Campaign data

**Multi-Step Form**:

**Step 1: Campaign Details**
- Title (required)
- Description (required, textarea)
- Category (dropdown: Technology, Art, Environment, Health, Education, Gaming)
- Image URL (optional)

**Step 2: Funding Goals**
- Goal amount in ETH (required, number, min 0.01)
- Duration in days (required, number, 1-90)
- Refund policy notice

**Step 3: Review & Launch**
- Display all entered data
- Gas fee estimate notice
- Final confirmation
- Deploy smart contract (simulated)

**Validation**:
- Requires authentication to access
- Requires wallet connection to deploy
- All required fields must be filled
- Goal must be positive number
- Duration must be 1-90 days

---

### 6. UserDashboard Component
**File**: `/components/UserDashboard.tsx`

**Props**:
- `onNavigate: (screen, campaignId?) => void` - Navigation handler

**State**:
- `activeTab: 'created' | 'backed'` - Current tab view

**Features**:
- Wallet balance display
- Campaign statistics (created count, backed count)
- Tabbed interface:
  - Created Campaigns: Shows user's campaigns
  - Backed Campaigns: Shows campaigns user contributed to
- Campaign grid with filtering

**Access Control**:
- Requires authentication
- Shows "Sign In Required" if not authenticated

---

## Utility Functions

### getTimeRemaining(deadline: Date): string
**File**: `/data/campaigns.ts`

**Purpose**: Converts deadline timestamp to human-readable countdown

**Algorithm**:
```typescript
1. Calculate diff = deadline - now
2. If diff <= 0, return "Ended"
3. Calculate days = floor(diff / milliseconds_per_day)
4. Calculate hours = floor(remaining / milliseconds_per_hour)
5. Return formatted string "Xd Yh" or "Yh"
```

**Examples**:
- 5 days remaining → "5d 12h"
- 18 hours remaining → "18h"
- Past deadline → "Ended"

---

### getCampaignById(id: string): Campaign | undefined
**File**: `/data/campaigns.ts`

**Purpose**: Retrieve campaign by ID
**Input**: Campaign ID string
**Output**: Campaign object or undefined if not found

---

## Navigation Flow

```
Landing Page (Public)
  ├─→ Explore Campaigns (Public)
  │     └─→ Campaign Detail (Public, can view)
  │           └─→ Contribute (Requires wallet connection)
  │
  ├─→ Sign In (Public)
  │     ├─→ Dashboard (Requires auth)
  │     └─→ Create Campaign (Requires auth + wallet)
  │
  └─→ Dashboard (Requires auth)
        ├─→ Created Campaigns
        └─→ Backed Campaigns
```

**Access Control Matrix**:
| Screen | Auth Required | Wallet Required |
|--------|---------------|-----------------|
| Landing | No | No |
| Explore | No | No |
| Campaign Detail | No | No |
| Contribute | No | Yes |
| Sign In | No | No |
| Dashboard | Yes | No |
| Create Campaign | Yes | Yes |

---

## Data Flow

### Campaign Creation Flow
```
1. User signs in (AuthContext)
2. User navigates to Create Campaign
3. User fills form (3 steps)
4. User connects wallet (WalletContext)
5. User submits form
6. Frontend validates data
7. Smart contract is deployed (simulated)
   - In production: Web3 transaction to blockchain
8. Campaign data stored:
   - On-chain: Financial data (goal, raised, deadline)
   - Off-chain: Metadata (title, description, image)
9. User redirected to Dashboard
10. Campaign appears in "Created Campaigns" tab
```

### Contribution Flow
```
1. User views campaign (anyone can view)
2. User enters contribution amount
3. User clicks "Fund Campaign"
4. System checks wallet connection
   - If not connected: Show error
5. User confirms MetaMask transaction
   - In production: Calls smart contract contribute() function
6. Transaction processed on blockchain
7. Smart contract emits event
8. Frontend listens for event
9. UI updates:
   - Raised amount increases
   - Contributor count increases
   - Progress bar updates
10. Success notification shown
```

---

## Error Handling

### Authentication Errors
- Invalid credentials → "Invalid email or password"
- Duplicate email → "Email already registered"
- Network error → "Something went wrong. Please try again."

### Wallet Errors
- Wallet not connected → "Please connect your wallet first"
- Insufficient balance → "Insufficient funds"
- User rejected transaction → "Transaction rejected"
- Network error → "Transaction failed"

### Form Validation Errors
- Empty required field → "Please enter [field name]"
- Invalid email format → Browser validation
- Password too short → "Must be at least 6 characters"
- Invalid amount → "Please enter a valid amount"

---

## Mock Data vs Production

### Current (Mock Implementation):
- **User data**: Stored in localStorage
- **Campaigns**: Hardcoded array in `/data/campaigns.ts`
- **Wallet**: Simulated with random address/balance
- **Transactions**: setTimeout to simulate delay

### Production Implementation:
- **User data**: PostgreSQL/MongoDB with backend API
- **Campaigns**: Smart contract storage + IPFS for metadata
- **Wallet**: Real MetaMask integration via ethers.js
- **Transactions**: Actual blockchain transactions on Ethereum/Polygon

---

## Security Considerations

### Current Mock Security:
- Passwords stored in plain text (localStorage)
- No actual encryption
- No rate limiting
- No CSRF protection

### Production Security Requirements:
- Password hashing (bcrypt, Argon2)
- JWT tokens with expiration
- HTTPS only
- Rate limiting on API endpoints
- Input sanitization
- Smart contract auditing
- Multi-signature wallets for high-value campaigns
- Reentrancy guards in smart contracts
- Access control modifiers

---

## Smart Contract Integration Points

### Functions Needed in Smart Contract:

1. **createCampaign(goal, deadline, metadataURI)**
   - Creates new campaign
   - Stores campaign data on-chain
   - Returns campaign ID

2. **contribute(campaignId)**
   - Payable function
   - Accepts ETH contributions
   - Tracks contributor addresses
   - Emits Contribution event

3. **withdraw(campaignId)**
   - Creator withdraws funds if goal met
   - Only callable after deadline
   - Only if goal reached

4. **refund(campaignId)**
   - Contributors get refund if goal not met
   - Only callable after deadline
   - Only if goal not reached

5. **getCampaign(campaignId)**
   - Returns campaign details
   - Public view function

6. **getContributions(campaignId, contributor)**
   - Returns contributor's contribution amount
   - Public view function

### Events to Emit:
- `CampaignCreated(campaignId, creator, goal, deadline)`
- `Contribution(campaignId, contributor, amount)`
- `GoalReached(campaignId, totalRaised)`
- `Withdrawal(campaignId, creator, amount)`
- `Refund(campaignId, contributor, amount)`

---

## Technology Stack Summary

**Frontend**:
- React 18 (UI framework)
- TypeScript (Type safety)
- Tailwind CSS v4 (Styling)
- Lucide React (Icons)
- Sonner (Toast notifications)

**Blockchain (Production)**:
- Solidity (Smart contracts)
- ethers.js v6 (Web3 library)
- MetaMask (Wallet)
- IPFS (Decentralized storage)

**State Management**:
- React Context API (Global state)
- useState/useEffect (Local state)
- localStorage (Persistence)

This architecture separates concerns between user authentication (centralized) and financial transactions (decentralized), providing the best of both worlds for security and user experience.
