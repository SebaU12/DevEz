// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract DevEzAgreements {
    enum AgreementStatus {
        Active,
        Completed,
        Cancelled
    }

    enum MilestoneStatus {
        Pending,
        Submitted,
        Approved
    }

    struct Milestone {
        string title;
        MilestoneStatus status;
    }

    struct Agreement {
        uint256 id;
        address client;
        address freelancer;
        bytes32 contractHash;
        AgreementStatus status;
        uint256 createdAt;
    }

    address public immutable owner;
    uint256 public nextAgreementId;
    mapping(uint256 => Agreement) public agreements;
    mapping(uint256 => Milestone[]) private milestones;

    event AgreementCreated(uint256 indexed agreementId, address indexed client, address indexed freelancer, bytes32 contractHash);
    event MilestoneSubmitted(uint256 indexed agreementId, uint256 indexed milestoneId);
    event MilestoneApproved(uint256 indexed agreementId, uint256 indexed milestoneId);
    event AgreementCompleted(uint256 indexed agreementId);

    modifier onlyOwner() {
        require(msg.sender == owner, 'Only the backend owner can execute this function');
        _;
    }

    modifier agreementExists(uint256 agreementId) {
        require(agreementId < nextAgreementId, 'Agreement does not exist');
        _;
    }

    modifier validMilestone(uint256 agreementId, uint256 milestoneId) {
        require(milestoneId < milestones[agreementId].length, 'Milestone does not exist');
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function createAgreement(
        address client,
        address freelancer,
        bytes32 contractHash,
        string[] calldata milestoneTitles
    ) external onlyOwner returns (uint256) {
        require(client != address(0), 'Client address is required');
        require(freelancer != address(0), 'Freelancer address is required');
        require(client != freelancer, 'Client and freelancer must differ');
        require(milestoneTitles.length > 0, 'At least one milestone is required');
        require(milestoneTitles.length <= 50, 'Too many milestones');

        uint256 agreementId = nextAgreementId;
        nextAgreementId += 1;

        agreements[agreementId] = Agreement({
            id: agreementId,
            client: client,
            freelancer: freelancer,
            contractHash: contractHash,
            status: AgreementStatus.Active,
            createdAt: block.timestamp
        });

        for (uint256 index = 0; index < milestoneTitles.length; index++) {
            milestones[agreementId].push(Milestone({
                title: milestoneTitles[index],
                status: MilestoneStatus.Pending
            }));
        }

        emit AgreementCreated(agreementId, client, freelancer, contractHash);
        return agreementId;
    }

    function submitMilestone(uint256 agreementId, uint256 milestoneId)
        external
        onlyOwner
        agreementExists(agreementId)
        validMilestone(agreementId, milestoneId)
    {
        Milestone storage milestone = milestones[agreementId][milestoneId];
        require(milestone.status == MilestoneStatus.Pending, 'Milestone is not pending');

        milestone.status = MilestoneStatus.Submitted;
        emit MilestoneSubmitted(agreementId, milestoneId);
    }

    function approveMilestone(uint256 agreementId, uint256 milestoneId)
        external
        onlyOwner
        agreementExists(agreementId)
        validMilestone(agreementId, milestoneId)
    {
        Agreement storage agreement = agreements[agreementId];
        require(agreement.status == AgreementStatus.Active, 'Agreement is not active');

        Milestone storage milestone = milestones[agreementId][milestoneId];
        require(milestone.status != MilestoneStatus.Approved, 'Milestone already approved');

        milestone.status = MilestoneStatus.Approved;
        emit MilestoneApproved(agreementId, milestoneId);

        if (_allMilestonesApproved(agreementId)) {
            agreement.status = AgreementStatus.Completed;
            emit AgreementCompleted(agreementId);
        }
    }

    function getAgreement(uint256 agreementId)
        external
        view
        agreementExists(agreementId)
        returns (Agreement memory)
    {
        return agreements[agreementId];
    }

    function getMilestoneCount(uint256 agreementId)
        external
        view
        agreementExists(agreementId)
        returns (uint256)
    {
        return milestones[agreementId].length;
    }

    function getMilestone(uint256 agreementId, uint256 milestoneId)
        external
        view
        agreementExists(agreementId)
        validMilestone(agreementId, milestoneId)
        returns (Milestone memory)
    {
        return milestones[agreementId][milestoneId];
    }

    function getMilestones(uint256 agreementId)
        external
        view
        agreementExists(agreementId)
        returns (Milestone[] memory)
    {
        return milestones[agreementId];
    }

    function _allMilestonesApproved(uint256 agreementId) internal view returns (bool) {
        uint256 length = milestones[agreementId].length;

        for (uint256 index = 0; index < length; index++) {
            if (milestones[agreementId][index].status != MilestoneStatus.Approved) {
                return false;
            }
        }

        return true;
    }
}
