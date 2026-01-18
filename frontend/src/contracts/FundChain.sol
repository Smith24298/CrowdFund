// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FundChain - Decentralized Crowdfunding Platform
 * @notice This contract manages crowdfunding campaigns with goal-based funding
 * @dev Implements campaign creation, contributions, withdrawals, and refunds
 */
contract FundChain {
    
    // ========== STATE VARIABLES ==========
    
    /// @notice Counter for generating unique campaign IDs
    uint256 private campaignIdCounter;
    
    /// @notice Platform fee percentage (e.g., 250 = 2.5%)
    uint256 public platformFeePercentage = 250; // 2.5% fee
    
    /// @notice Address that receives platform fees
    address public platformFeeRecipient;
    
    /// @notice Owner of the contract (can update fees)
    address public owner;
    
    // ========== DATA STRUCTURES ==========
    
    /**
     * @dev Campaign states throughout its lifecycle
     * Active: Campaign is accepting contributions
     * Successful: Goal reached and funds withdrawn
     * Failed: Deadline passed without reaching goal
     * Cancelled: Creator cancelled the campaign
     */
    enum CampaignStatus {
        Active,
        Successful,
        Failed,
        Cancelled
    }
    
    /**
     * @dev Core campaign data structure
     * @param id Unique campaign identifier
     * @param creator Address of campaign creator
     * @param goal Funding goal in wei
     * @param deadline Unix timestamp when campaign ends
     * @param totalRaised Total amount raised in wei
     * @param contributorCount Number of unique contributors
     * @param status Current campaign status
     * @param metadataURI IPFS URI containing campaign details (title, description, image)
     * @param withdrawn Whether creator has withdrawn funds
     */
    struct Campaign {
        uint256 id;
        address payable creator;
        uint256 goal;
        uint256 deadline;
        uint256 totalRaised;
        uint256 contributorCount;
        CampaignStatus status;
        string metadataURI;
        bool withdrawn;
    }
    
    /**
     * @dev Tracks individual contributions per campaign per contributor
     */
    struct Contribution {
        uint256 amount;
        uint256 timestamp;
    }
    
    // ========== MAPPINGS ==========
    
    /// @notice campaignId => Campaign data
    mapping(uint256 => Campaign) public campaigns;
    
    /// @notice campaignId => contributor address => Contribution
    mapping(uint256 => mapping(address => Contribution)) public contributions;
    
    /// @notice campaignId => array of contributor addresses
    mapping(uint256 => address[]) public campaignContributors;
    
    /// @notice Track if address has contributed to campaign (for unique count)
    mapping(uint256 => mapping(address => bool)) public hasContributed;
    
    /// @notice creator address => array of campaign IDs
    mapping(address => uint256[]) public creatorCampaigns;
    
    /// @notice contributor address => array of campaign IDs they backed
    mapping(address => uint256[]) public backedCampaigns;
    
    // ========== EVENTS ==========
    
    /**
     * @dev Emitted when a new campaign is created
     * @param campaignId Unique campaign identifier
     * @param creator Address of campaign creator
     * @param goal Funding goal in wei
     * @param deadline Campaign end timestamp
     * @param metadataURI IPFS URI for campaign metadata
     */
    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 goal,
        uint256 deadline,
        string metadataURI
    );
    
    /**
     * @dev Emitted when a contribution is made
     * @param campaignId Campaign receiving the contribution
     * @param contributor Address making the contribution
     * @param amount Amount contributed in wei
     * @param totalRaised Total raised after this contribution
     */
    event ContributionMade(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 totalRaised
    );
    
    /**
     * @dev Emitted when campaign reaches its funding goal
     * @param campaignId Campaign that reached goal
     * @param totalRaised Total amount raised
     */
    event GoalReached(
        uint256 indexed campaignId,
        uint256 totalRaised
    );
    
    /**
     * @dev Emitted when creator withdraws funds
     * @param campaignId Campaign being withdrawn from
     * @param creator Address receiving funds
     * @param amount Amount withdrawn (after fees)
     * @param platformFee Fee paid to platform
     */
    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount,
        uint256 platformFee
    );
    
    /**
     * @dev Emitted when a contributor receives a refund
     * @param campaignId Campaign being refunded
     * @param contributor Address receiving refund
     * @param amount Amount refunded
     */
    event RefundIssued(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount
    );
    
    /**
     * @dev Emitted when a campaign is cancelled
     * @param campaignId Campaign being cancelled
     */
    event CampaignCancelled(
        uint256 indexed campaignId
    );
    
    // ========== MODIFIERS ==========
    
    /**
     * @dev Restricts function access to contract owner only
     */
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    /**
     * @dev Restricts function access to campaign creator only
     * @param _campaignId Campaign to check ownership of
     */
    modifier onlyCreator(uint256 _campaignId) {
        require(
            campaigns[_campaignId].creator == msg.sender,
            "Only campaign creator can call this function"
        );
        _;
    }
    
    /**
     * @dev Ensures campaign exists
     * @param _campaignId Campaign to verify
     */
    modifier campaignExists(uint256 _campaignId) {
        require(
            campaigns[_campaignId].creator != address(0),
            "Campaign does not exist"
        );
        _;
    }
    
    /**
     * @dev Ensures campaign is still active
     * @param _campaignId Campaign to check status
     */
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
    
    // ========== CONSTRUCTOR ==========
    
    /**
     * @dev Initializes the contract
     * @param _platformFeeRecipient Address that will receive platform fees
     */
    constructor(address _platformFeeRecipient) {
        require(_platformFeeRecipient != address(0), "Invalid fee recipient");
        owner = msg.sender;
        platformFeeRecipient = _platformFeeRecipient;
        campaignIdCounter = 0;
    }
    
    // ========== CAMPAIGN CREATION ==========
    
    /**
     * @notice Creates a new crowdfunding campaign
     * @dev Campaign metadata (title, description, image) stored on IPFS
     * @param _goal Funding goal in wei (must be > 0)
     * @param _durationInDays How long campaign runs (1-90 days)
     * @param _metadataURI IPFS URI containing campaign details
     * @return campaignId The ID of the newly created campaign
     */
    function createCampaign(
        uint256 _goal,
        uint256 _durationInDays,
        string memory _metadataURI
    ) external returns (uint256) {
        require(_goal > 0, "Goal must be greater than 0");
        require(
            _durationInDays >= 1 && _durationInDays <= 90,
            "Duration must be between 1 and 90 days"
        );
        require(bytes(_metadataURI).length > 0, "Metadata URI required");
        
        campaignIdCounter++;
        uint256 newCampaignId = campaignIdCounter;
        uint256 deadline = block.timestamp + (_durationInDays * 1 days);
        
        campaigns[newCampaignId] = Campaign({
            id: newCampaignId,
            creator: payable(msg.sender),
            goal: _goal,
            deadline: deadline,
            totalRaised: 0,
            contributorCount: 0,
            status: CampaignStatus.Active,
            metadataURI: _metadataURI,
            withdrawn: false
        });
        
        creatorCampaigns[msg.sender].push(newCampaignId);
        
        emit CampaignCreated(
            newCampaignId,
            msg.sender,
            _goal,
            deadline,
            _metadataURI
        );
        
        return newCampaignId;
    }
    
    // ========== CONTRIBUTIONS ==========
    
    /**
     * @notice Contribute ETH to a campaign
     * @dev Payable function that accepts contributions
     * @param _campaignId Campaign to contribute to
     */
    function contribute(uint256 _campaignId)
        external
        payable
        campaignExists(_campaignId)
        campaignActive(_campaignId)
    {
        require(msg.value > 0, "Contribution must be greater than 0");
        require(
            msg.sender != campaigns[_campaignId].creator,
            "Creator cannot contribute to own campaign"
        );
        
        Campaign storage campaign = campaigns[_campaignId];
        
        // Track if this is a new contributor
        if (!hasContributed[_campaignId][msg.sender]) {
            hasContributed[_campaignId][msg.sender] = true;
            campaign.contributorCount++;
            campaignContributors[_campaignId].push(msg.sender);
            backedCampaigns[msg.sender].push(_campaignId);
        }
        
        // Update contribution record
        contributions[_campaignId][msg.sender].amount += msg.value;
        contributions[_campaignId][msg.sender].timestamp = block.timestamp;
        
        // Update campaign total
        campaign.totalRaised += msg.value;
        
        emit ContributionMade(
            _campaignId,
            msg.sender,
            msg.value,
            campaign.totalRaised
        );
        
        // Check if goal reached
        if (campaign.totalRaised >= campaign.goal) {
            emit GoalReached(_campaignId, campaign.totalRaised);
        }
    }
    
    // ========== WITHDRAWALS ==========
    
    /**
     * @notice Creator withdraws funds after successful campaign
     * @dev Only callable after deadline if goal reached
     * @param _campaignId Campaign to withdraw from
     */
    function withdrawFunds(uint256 _campaignId)
        external
        campaignExists(_campaignId)
        onlyCreator(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        
        require(
            block.timestamp >= campaign.deadline,
            "Campaign has not ended yet"
        );
        require(
            campaign.totalRaised >= campaign.goal,
            "Campaign goal not reached"
        );
        require(!campaign.withdrawn, "Funds already withdrawn");
        require(
            campaign.status == CampaignStatus.Active,
            "Campaign is not active"
        );
        
        campaign.withdrawn = true;
        campaign.status = CampaignStatus.Successful;
        
        // Calculate platform fee
        uint256 platformFee = (campaign.totalRaised * platformFeePercentage) / 10000;
        uint256 creatorAmount = campaign.totalRaised - platformFee;
        
        // Transfer funds
        (bool feeSuccess, ) = platformFeeRecipient.call{value: platformFee}("");
        require(feeSuccess, "Platform fee transfer failed");
        
        (bool creatorSuccess, ) = campaign.creator.call{value: creatorAmount}("");
        require(creatorSuccess, "Creator transfer failed");
        
        emit FundsWithdrawn(_campaignId, msg.sender, creatorAmount, platformFee);
    }
    
    // ========== REFUNDS ==========
    
    /**
     * @notice Contributors get refund if campaign fails
     * @dev Only callable after deadline if goal not reached
     * @param _campaignId Campaign to get refund from
     */
    function claimRefund(uint256 _campaignId)
        external
        campaignExists(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        
        require(
            block.timestamp >= campaign.deadline,
            "Campaign has not ended yet"
        );
        require(
            campaign.totalRaised < campaign.goal,
            "Campaign goal was reached - no refunds"
        );
        
        uint256 contributedAmount = contributions[_campaignId][msg.sender].amount;
        require(contributedAmount > 0, "No contribution to refund");
        
        // Mark campaign as failed
        if (campaign.status == CampaignStatus.Active) {
            campaign.status = CampaignStatus.Failed;
        }
        
        // Reset contribution
        contributions[_campaignId][msg.sender].amount = 0;
        
        // Transfer refund
        (bool success, ) = msg.sender.call{value: contributedAmount}("");
        require(success, "Refund transfer failed");
        
        emit RefundIssued(_campaignId, msg.sender, contributedAmount);
    }
    
    // ========== CAMPAIGN MANAGEMENT ==========
    
    /**
     * @notice Creator cancels active campaign (only if no contributions)
     * @param _campaignId Campaign to cancel
     */
    function cancelCampaign(uint256 _campaignId)
        external
        campaignExists(_campaignId)
        onlyCreator(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        
        require(
            campaign.status == CampaignStatus.Active,
            "Campaign is not active"
        );
        require(
            campaign.totalRaised == 0,
            "Cannot cancel campaign with contributions"
        );
        
        campaign.status = CampaignStatus.Cancelled;
        
        emit CampaignCancelled(_campaignId);
    }
    
    // ========== VIEW FUNCTIONS ==========
    
    /**
     * @notice Get full campaign details
     * @param _campaignId Campaign to query
     * @return Campaign struct with all details
     */
    function getCampaign(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (Campaign memory)
    {
        return campaigns[_campaignId];
    }
    
    /**
     * @notice Get contributor's contribution amount
     * @param _campaignId Campaign to query
     * @param _contributor Address to check
     * @return amount Amount contributed in wei
     */
    function getContribution(uint256 _campaignId, address _contributor)
        external
        view
        returns (uint256 amount)
    {
        return contributions[_campaignId][_contributor].amount;
    }
    
    /**
     * @notice Get all campaigns created by an address
     * @param _creator Creator address
     * @return Array of campaign IDs
     */
    function getCreatorCampaigns(address _creator)
        external
        view
        returns (uint256[] memory)
    {
        return creatorCampaigns[_creator];
    }
    
    /**
     * @notice Get all campaigns backed by an address
     * @param _backer Backer address
     * @return Array of campaign IDs
     */
    function getBackedCampaigns(address _backer)
        external
        view
        returns (uint256[] memory)
    {
        return backedCampaigns[_backer];
    }
    
    /**
     * @notice Get all contributors to a campaign
     * @param _campaignId Campaign to query
     * @return Array of contributor addresses
     */
    function getCampaignContributors(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (address[] memory)
    {
        return campaignContributors[_campaignId];
    }
    
    /**
     * @notice Check if campaign deadline has passed
     * @param _campaignId Campaign to check
     * @return True if deadline passed
     */
    function isDeadlinePassed(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (bool)
    {
        return block.timestamp >= campaigns[_campaignId].deadline;
    }
    
    /**
     * @notice Check if campaign reached its goal
     * @param _campaignId Campaign to check
     * @return True if goal reached
     */
    function isGoalReached(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (bool)
    {
        return campaigns[_campaignId].totalRaised >= campaigns[_campaignId].goal;
    }
    
    /**
     * @notice Get total number of campaigns created
     * @return Total campaign count
     */
    function getTotalCampaigns() external view returns (uint256) {
        return campaignIdCounter;
    }
    
    // ========== ADMIN FUNCTIONS ==========
    
    /**
     * @notice Update platform fee percentage
     * @dev Only owner can call. Max fee is 10%
     * @param _newFeePercentage New fee (e.g., 250 = 2.5%)
     */
    function setPlatformFee(uint256 _newFeePercentage) external onlyOwner {
        require(_newFeePercentage <= 1000, "Fee cannot exceed 10%");
        platformFeePercentage = _newFeePercentage;
    }
    
    /**
     * @notice Update platform fee recipient address
     * @dev Only owner can call
     * @param _newRecipient New fee recipient address
     */
    function setPlatformFeeRecipient(address _newRecipient) external onlyOwner {
        require(_newRecipient != address(0), "Invalid address");
        platformFeeRecipient = _newRecipient;
    }
    
    /**
     * @notice Transfer contract ownership
     * @dev Only current owner can call
     * @param _newOwner New owner address
     */
    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "Invalid address");
        owner = _newOwner;
    }
}
