// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title FundChainCore - Minimal On-Chain Crowdfunding Contract
 * @notice Stores only essential campaign data on-chain. Metadata stored off-chain.
 * @dev Refund-safe and withdraw-safe with reentrancy protection
 */
contract FundChainCore {
    
    // ========== STATE VARIABLES ==========
    
    /// @notice Counter for generating unique campaign IDs
    uint256 private campaignIdCounter;
    
    // ========== DATA STRUCTURES ==========
    
    /**
     * @dev Campaign states throughout its lifecycle
     */
    enum CampaignStatus {
        Active,
        Successful,
        Failed,
        Cancelled
    }
    
    /**
     * @dev Core campaign data structure - minimal on-chain storage
     * @param id Unique campaign identifier
     * @param creator Address of campaign creator
     * @param goal Funding goal in wei
     * @param deadline Unix timestamp when campaign ends
     * @param totalRaised Total amount raised in wei
     * @param status Current campaign status
     */
    struct Campaign {
        uint256 id;
        address payable creator;
        uint256 goal;
        uint256 deadline;
        uint256 totalRaised;
        CampaignStatus status;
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
    
    /// @notice Reentrancy guard per campaign
    mapping(uint256 => bool) private locked;
    
    // ========== EVENTS ==========
    
    /**
     * @dev Emitted when a new campaign is created
     */
    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 goal,
        uint256 deadline
    );
    
    /**
     * @dev Emitted when a contribution is made
     */
    event ContributionMade(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 totalRaised
    );
    
    /**
     * @dev Emitted when campaign reaches its funding goal
     */
    event GoalReached(
        uint256 indexed campaignId,
        uint256 totalRaised
    );
    
    /**
     * @dev Emitted when creator withdraws funds
     */
    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount
    );
    
    /**
     * @dev Emitted when a contributor receives a refund
     */
    event RefundIssued(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount
    );
    
    /**
     * @dev Emitted when a campaign is cancelled
     */
    event CampaignCancelled(
        uint256 indexed campaignId
    );
    
    // ========== MODIFIERS ==========
    
    /**
     * @dev Restricts function access to campaign creator only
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
    
    /**
     * @dev Reentrancy guard
     */
    modifier nonReentrant(uint256 _campaignId) {
        require(!locked[_campaignId], "Reentrant call");
        locked[_campaignId] = true;
        _;
        locked[_campaignId] = false;
    }
    
    // ========== CONSTRUCTOR ==========
    
    /**
     * @dev Initializes the contract
     */
    constructor() {
        campaignIdCounter = 0;
    }
    
    // ========== CAMPAIGN CREATION ==========
    
    /**
     * @notice Creates a new crowdfunding campaign
     * @dev Only stores essential on-chain data. Metadata stored off-chain.
     * @param _goal Funding goal in wei (must be > 0)
     * @param _durationInDays How long campaign runs (1-90 days)
     * @return campaignId The ID of the newly created campaign
     */
    function createCampaign(
        uint256 _goal,
        uint256 _durationInDays
    ) external returns (uint256) {
        require(_goal > 0, "Goal must be greater than 0");
        require(
            _durationInDays >= 1 && _durationInDays <= 90,
            "Duration must be between 1 and 90 days"
        );
        
        campaignIdCounter++;
        uint256 newCampaignId = campaignIdCounter;
        uint256 deadline = block.timestamp + (_durationInDays * 1 days);
        
        campaigns[newCampaignId] = Campaign({
            id: newCampaignId,
            creator: payable(msg.sender),
            goal: _goal,
            deadline: deadline,
            totalRaised: 0,
            status: CampaignStatus.Active
        });
        
        emit CampaignCreated(
            newCampaignId,
            msg.sender,
            _goal,
            deadline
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
        nonReentrant(_campaignId)
    {
        require(msg.value > 0, "Contribution must be greater than 0");
        require(
            msg.sender != campaigns[_campaignId].creator,
            "Creator cannot contribute to own campaign"
        );
        
        Campaign storage campaign = campaigns[_campaignId];
        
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
        nonReentrant(_campaignId)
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
        require(
            campaign.status == CampaignStatus.Active,
            "Campaign is not active"
        );
        
        campaign.status = CampaignStatus.Successful;
        
        uint256 amount = campaign.totalRaised;
        campaign.totalRaised = 0; // Prevent reentrancy
        
        // Transfer funds
        (bool success, ) = campaign.creator.call{value: amount}("");
        require(success, "Withdrawal transfer failed");
        
        emit FundsWithdrawn(_campaignId, msg.sender, amount);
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
        nonReentrant(_campaignId)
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
        
        // Mark campaign as failed if still active
        if (campaign.status == CampaignStatus.Active) {
            campaign.status = CampaignStatus.Failed;
        }
        
        // Reset contribution before transfer (prevent reentrancy)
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
    
    // ========== SECURITY ==========
    
    /**
     * @dev Explicitly reject direct ETH transfers
     */
    receive() external payable {
        revert("Direct ETH transfers not allowed. Use contribute() function.");
    }
    
    /**
     * @dev Explicitly reject fallback calls
     */
    fallback() external payable {
        revert("Function not found");
    }
}
