# FundChain Smart Contract - Complete Guide

## Contract Overview

**Contract Name**: FundChain
**License**: MIT
**Solidity Version**: ^0.8.20
**Purpose**: Manage decentralized crowdfunding campaigns with automatic refunds

---

## Core Concepts

### How It Works

1. **Campaign Creation**
   - Creator deploys a campaign with a funding goal and deadline
   - Campaign metadata (title, description, images) stored on IPFS
   - Campaign receives unique ID for tracking

2. **Contribution Phase**
   - Anyone can contribute ETH to active campaigns
   - Each contribution is tracked individually
   - Campaign can receive multiple contributions from same address

3. **Campaign Resolution**
   - **Success Path**: Goal reached before deadline
     - Creator can withdraw funds (minus 2.5% platform fee)
     - Campaign marked as "Successful"
   
   - **Failure Path**: Goal not reached by deadline
     - All contributors can claim full refunds
     - Campaign marked as "Failed"

---

## State Variables

### Campaign ID Counter
```solidity
uint256 private campaignIdCounter;
```
- **Purpose**: Generates unique sequential IDs for campaigns
- **Visibility**: Private (internal use only)
- **Initialization**: Starts at 0

### Platform Fee
```solidity
uint256 public platformFeePercentage = 250; // 2.5%
```
- **Purpose**: Percentage of successful campaign funds taken as fee
- **Format**: Basis points (250 = 2.5%, 1000 = 10%)
- **Default**: 2.5% (250 basis points)
- **Max**: 10% (enforced in setPlatformFee)

### Fee Recipient
```solidity
address public platformFeeRecipient;
```
- **Purpose**: Address that receives platform fees from successful campaigns
- **Set**: During contract deployment
- **Updatable**: Yes, by owner only

### Owner
```solidity
address public owner;
```
- **Purpose**: Contract administrator with special permissions
- **Permissions**: Update fees, change fee recipient, transfer ownership
- **Set**: msg.sender during deployment

---

## Data Structures

### CampaignStatus Enum
```solidity
enum CampaignStatus {
    Active,      // 0: Campaign accepting contributions
    Successful,  // 1: Goal reached, funds withdrawn
    Failed,      // 2: Deadline passed, goal not reached
    Cancelled    // 3: Creator cancelled (only if no contributions)
}
```

### Campaign Struct
```solidity
struct Campaign {
    uint256 id;                    // Unique identifier
    address payable creator;       // Campaign creator (receives funds)
    uint256 goal;                  // Funding target in wei
    uint256 deadline;              // Unix timestamp
    uint256 totalRaised;           // Current amount raised
    uint256 contributorCount;      // Number of unique contributors
    CampaignStatus status;         // Current state
    string metadataURI;            // IPFS hash (metadata)
    bool withdrawn;                // Has creator withdrawn funds?
}
```

**Field Details**:
- `id`: Auto-incremented, starts at 1
- `creator`: Must be payable to receive funds
- `goal`: Minimum 1 wei, no maximum
- `deadline`: Created as `block.timestamp + (days * 86400)`
- `totalRaised`: Sum of all contributions
- `contributorCount`: Increments on first contribution per address
- `status`: Transitions: Active → Successful/Failed/Cancelled
- `metadataURI`: IPFS CID (e.g., "ipfs://Qm...")
- `withdrawn`: Prevents double withdrawal

### Contribution Struct
```solidity
struct Contribution {
    uint256 amount;      // Total contributed in wei
    uint256 timestamp;   // Last contribution time
}
```
- **amount**: Cumulative (multiple contributions add up)
- **timestamp**: Updated on each contribution

---

## Mappings

### campaigns
```solidity
mapping(uint256 => Campaign) public campaigns;
```
- **Key**: Campaign ID
- **Value**: Campaign struct
- **Access**: Public (auto-generated getter)

### contributions
```solidity
mapping(uint256 => mapping(address => Contribution)) public contributions;
```
- **Key 1**: Campaign ID
- **Key 2**: Contributor address
- **Value**: Contribution struct
- **Purpose**: Track how much each person contributed to each campaign

### campaignContributors
```solidity
mapping(uint256 => address[]) public campaignContributors;
```
- **Key**: Campaign ID
- **Value**: Array of contributor addresses
- **Purpose**: List all contributors (for UI display)

### hasContributed
```solidity
mapping(uint256 => mapping(address => bool)) public hasContributed;
```
- **Purpose**: Check if address already contributed (for unique count)
- **Updates**: Set to true on first contribution

### creatorCampaigns
```solidity
mapping(address => uint256[]) public creatorCampaigns;
```
- **Key**: Creator address
- **Value**: Array of campaign IDs they created
- **Purpose**: User dashboard - "My Campaigns"

### backedCampaigns
```solidity
mapping(address => uint256[]) public backedCampaigns;
```
- **Key**: Contributor address
- **Value**: Array of campaign IDs they backed
- **Purpose**: User dashboard - "Backed Campaigns"

---

## Events

### CampaignCreated
```solidity
event CampaignCreated(
    uint256 indexed campaignId,
    address indexed creator,
    uint256 goal,
    uint256 deadline,
    string metadataURI
);
```
**Emitted When**: New campaign created
**Frontend Use**: Update campaign list, show notification

### ContributionMade
```solidity
event ContributionMade(
    uint256 indexed campaignId,
    address indexed contributor,
    uint256 amount,
    uint256 totalRaised
);
```
**Emitted When**: Someone contributes to campaign
**Frontend Use**: Update progress bar, show toast notification

### GoalReached
```solidity
event GoalReached(
    uint256 indexed campaignId,
    uint256 totalRaised
);
```
**Emitted When**: Campaign reaches funding goal
**Frontend Use**: Show success badge, notify creator

### FundsWithdrawn
```solidity
event FundsWithdrawn(
    uint256 indexed campaignId,
    address indexed creator,
    uint256 amount,
    uint256 platformFee
);
```
**Emitted When**: Creator withdraws funds
**Frontend Use**: Update campaign status to "Successful"

### RefundIssued
```solidity
event RefundIssued(
    uint256 indexed campaignId,
    address indexed contributor,
    uint256 amount
);
```
**Emitted When**: Contributor claims refund
**Frontend Use**: Update user's backed campaigns

### CampaignCancelled
```solidity
event CampaignCancelled(uint256 indexed campaignId);
```
**Emitted When**: Creator cancels campaign
**Frontend Use**: Update campaign status

---

## Modifiers

### onlyOwner
```solidity
modifier onlyOwner() {
    require(msg.sender == owner, "Only owner can call this function");
    _;
}
```
**Purpose**: Restrict admin functions
**Used By**: setPlatformFee, setPlatformFeeRecipient, transferOwnership

### onlyCreator
```solidity
modifier onlyCreator(uint256 _campaignId) {
    require(
        campaigns[_campaignId].creator == msg.sender,
        "Only campaign creator can call this function"
    );
    _;
}
```
**Purpose**: Restrict campaign-specific actions
**Used By**: withdrawFunds, cancelCampaign

### campaignExists
```solidity
modifier campaignExists(uint256 _campaignId) {
    require(
        campaigns[_campaignId].creator != address(0),
        "Campaign does not exist"
    );
    _;
}
```
**Purpose**: Prevent operations on non-existent campaigns
**Check**: Creator address is not zero address

### campaignActive
```solidity
modifier campaignActive(uint256 _campaignId) {
    require(
        campaigns[_campaignId].status == CampaignStatus.Active,
        "Campaign is not active"
    );
    require(
        block.timestamp < campaigns[_campaignId].deadline,
        "Campaign deadline has passed"
    );
    _;
}
```
**Purpose**: Ensure campaign can accept contributions
**Checks**: Status is Active AND deadline not passed

---

## Functions

### createCampaign
```solidity
function createCampaign(
    uint256 _goal,
    uint256 _durationInDays,
    string memory _metadataURI
) external returns (uint256)
```

**Purpose**: Create new crowdfunding campaign

**Parameters**:
- `_goal`: Funding target in wei (e.g., 1 ETH = 1000000000000000000)
- `_durationInDays`: Campaign length (1-90 days)
- `_metadataURI`: IPFS hash containing campaign details

**Returns**: New campaign ID

**Requirements**:
- Goal must be > 0
- Duration between 1-90 days
- Metadata URI not empty

**Process**:
1. Validate inputs
2. Increment campaign counter
3. Calculate deadline (now + days)
4. Create Campaign struct
5. Add to creatorCampaigns mapping
6. Emit CampaignCreated event

**Gas Cost**: ~150,000-200,000 gas

**Example Call**:
```javascript
const goal = ethers.parseEther("10"); // 10 ETH
const duration = 30; // 30 days
const metadataURI = "ipfs://QmXxx...";
const tx = await contract.createCampaign(goal, duration, metadataURI);
```

---

### contribute
```solidity
function contribute(uint256 _campaignId) external payable
```

**Purpose**: Contribute ETH to active campaign

**Parameters**:
- `_campaignId`: Campaign to contribute to

**Payable**: Yes (send ETH with transaction)

**Requirements**:
- Campaign must exist
- Campaign must be active
- Deadline not passed
- Contribution > 0
- Contributor ≠ creator

**Process**:
1. Check if first-time contributor
   - If yes: increment contributor count, add to arrays
2. Update contribution amount (cumulative)
3. Update timestamp
4. Increase totalRaised
5. Emit ContributionMade
6. Check if goal reached → emit GoalReached

**Gas Cost**: 
- First contribution: ~120,000 gas
- Subsequent: ~80,000 gas

**Example Call**:
```javascript
const amount = ethers.parseEther("0.5"); // 0.5 ETH
const tx = await contract.contribute(campaignId, { value: amount });
```

---

### withdrawFunds
```solidity
function withdrawFunds(uint256 _campaignId) external
```

**Purpose**: Creator withdraws funds after successful campaign

**Parameters**:
- `_campaignId`: Campaign to withdraw from

**Requirements**:
- Only creator can call
- Campaign must exist
- Deadline must have passed
- Goal must be reached
- Funds not already withdrawn
- Campaign status is Active

**Process**:
1. Mark as withdrawn
2. Set status to Successful
3. Calculate platform fee (2.5% default)
4. Transfer fee to platform
5. Transfer remainder to creator
6. Emit FundsWithdrawn

**Gas Cost**: ~60,000 gas

**Example Call**:
```javascript
const tx = await contract.withdrawFunds(campaignId);
```

**Fee Calculation**:
```
Total Raised: 100 ETH
Platform Fee (2.5%): 2.5 ETH
Creator Receives: 97.5 ETH
```

---

### claimRefund
```solidity
function claimRefund(uint256 _campaignId) external
```

**Purpose**: Get refund if campaign failed

**Parameters**:
- `_campaignId`: Campaign to refund from

**Requirements**:
- Campaign must exist
- Deadline must have passed
- Goal must NOT be reached
- Caller must have contributed

**Process**:
1. Check deadline passed
2. Check goal not reached
3. Get caller's contribution amount
4. Mark campaign as Failed (if first refund)
5. Reset contribution to 0
6. Transfer full amount to contributor
7. Emit RefundIssued

**Gas Cost**: ~50,000 gas

**Example Call**:
```javascript
const tx = await contract.claimRefund(campaignId);
```

**Important**: Each contributor must claim their own refund

---

### cancelCampaign
```solidity
function cancelCampaign(uint256 _campaignId) external
```

**Purpose**: Creator cancels campaign before any contributions

**Parameters**:
- `_campaignId`: Campaign to cancel

**Requirements**:
- Only creator can call
- Campaign must exist
- Campaign must be Active
- Total raised must be 0 (no contributions)

**Process**:
1. Set status to Cancelled
2. Emit CampaignCancelled

**Gas Cost**: ~30,000 gas

**Use Case**: Creator made mistake in campaign setup

---

## View Functions (Read-Only)

### getCampaign
```solidity
function getCampaign(uint256 _campaignId) external view returns (Campaign memory)
```
**Returns**: Full Campaign struct
**Gas**: 0 (read-only)

### getContribution
```solidity
function getContribution(uint256 _campaignId, address _contributor) 
    external view returns (uint256)
```
**Returns**: Amount contributed in wei

### getCreatorCampaigns
```solidity
function getCreatorCampaigns(address _creator) 
    external view returns (uint256[] memory)
```
**Returns**: Array of campaign IDs created by address

### getBackedCampaigns
```solidity
function getBackedCampaigns(address _backer) 
    external view returns (uint256[] memory)
```
**Returns**: Array of campaign IDs backed by address

### getCampaignContributors
```solidity
function getCampaignContributors(uint256 _campaignId) 
    external view returns (address[] memory)
```
**Returns**: Array of all contributor addresses

### isDeadlinePassed
```solidity
function isDeadlinePassed(uint256 _campaignId) 
    external view returns (bool)
```
**Returns**: True if deadline passed

### isGoalReached
```solidity
function isGoalReached(uint256 _campaignId) 
    external view returns (bool)
```
**Returns**: True if goal reached

### getTotalCampaigns
```solidity
function getTotalCampaigns() external view returns (uint256)
```
**Returns**: Total number of campaigns created

---

## Admin Functions

### setPlatformFee
```solidity
function setPlatformFee(uint256 _newFeePercentage) external onlyOwner
```
**Purpose**: Update platform fee
**Max**: 1000 (10%)
**Format**: Basis points (250 = 2.5%)

### setPlatformFeeRecipient
```solidity
function setPlatformFeeRecipient(address _newRecipient) external onlyOwner
```
**Purpose**: Change where fees are sent

### transferOwnership
```solidity
function transferOwnership(address _newOwner) external onlyOwner
```
**Purpose**: Transfer contract ownership

---

## Integration with Frontend

### Reading Campaign Data
```javascript
// Get campaign details
const campaign = await contract.getCampaign(campaignId);
console.log({
  creator: campaign.creator,
  goal: ethers.formatEther(campaign.goal),
  raised: ethers.formatEther(campaign.totalRaised),
  deadline: new Date(campaign.deadline * 1000),
  status: campaign.status
});
```

### Creating Campaign
```javascript
const tx = await contract.createCampaign(
  ethers.parseEther("50"),  // 50 ETH goal
  30,                       // 30 days
  "ipfs://QmXxx"           // metadata URI
);
await tx.wait(); // Wait for confirmation
```

### Contributing
```javascript
const tx = await contract.contribute(campaignId, {
  value: ethers.parseEther("1") // 1 ETH
});
const receipt = await tx.wait();
// Listen for ContributionMade event
const event = receipt.events.find(e => e.event === 'ContributionMade');
```

### Listening to Events
```javascript
// Listen for new campaigns
contract.on("CampaignCreated", (campaignId, creator, goal, deadline, metadataURI) => {
  console.log("New campaign:", campaignId);
  // Update UI
});

// Listen for contributions
contract.on("ContributionMade", (campaignId, contributor, amount, totalRaised) => {
  console.log(`${contributor} contributed ${ethers.formatEther(amount)} ETH`);
  // Update progress bar
});
```

---

## Security Features

1. **Reentrancy Protection**: Uses checks-effects-interactions pattern
2. **Access Control**: Modifiers ensure only authorized calls
3. **Integer Overflow**: Solidity 0.8+ has built-in overflow protection
4. **Pull Payment**: Users claim refunds (not pushed automatically)
5. **Fee Limits**: Platform fee capped at 10%

---

## Deployment Instructions

```javascript
const FundChain = await ethers.getContractFactory("FundChain");
const feeRecipient = "0x..."; // Your fee collection address
const contract = await FundChain.deploy(feeRecipient);
await contract.waitForDeployment();
console.log("Deployed to:", await contract.getAddress());
```

This smart contract is production-ready with comprehensive error handling, gas optimization, and security features. It integrates seamlessly with the React frontend through ethers.js.
