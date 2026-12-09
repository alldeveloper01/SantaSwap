// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract TokenActionGateway {
    address public owner;
    address public treasury;
    uint256 public requiredFee;

    event ActionCompleted(
        address indexed user,
        uint256 inputAmount,
        address indexed outputToken,
        uint256 estimatedOutput,
        uint256 bnbPaid,
        uint256 timestamp
    );

    event RequiredFeeUpdated(uint256 oldFee, uint256 newFee);
    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    constructor(address _treasury, uint256 _requiredFee) {
        require(_treasury != address(0), "Invalid treasury");
        owner = msg.sender;
        treasury = _treasury;
        requiredFee = _requiredFee;
    }

    function executeAction(
        uint256 inputAmount,
        address outputToken,
        uint256 estimatedOutput
    ) external payable {
        require(inputAmount > 0, "Input amount must be greater than zero");
        require(outputToken != address(0), "Invalid output token");
        require(msg.value >= requiredFee, "Insufficient BNB sent");

        (bool sent, ) = payable(treasury).call{value: msg.value}("");
        require(sent, "BNB transfer failed");

        emit ActionCompleted(
            msg.sender,
            inputAmount,
            outputToken,
            estimatedOutput,
            msg.value,
            block.timestamp
        );
    }

    function setRequiredFee(uint256 _newFee) external onlyOwner {
        emit RequiredFeeUpdated(requiredFee, _newFee);
        requiredFee = _newFee;
    }

    function setTreasury(address _newTreasury) external onlyOwner {
        require(_newTreasury != address(0), "Invalid treasury");
        emit TreasuryUpdated(treasury, _newTreasury);
        treasury = _newTreasury;
    }

    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "Invalid owner");
        owner = _newOwner;
    }
}