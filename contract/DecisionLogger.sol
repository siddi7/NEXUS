// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title NEXUS Decision Logger
 * @notice Immutable on-chain audit trail for every AI consensus decision
 * @dev Deployed on BSC Testnet for BNB Hack 2026 - Bengaluru
 */
contract DecisionLogger {
    
    address public owner;
    uint256 public totalDecisions;

    struct Decision {
        uint256 id;
        string asset;        // e.g. "BNB", "BTC"
        string action;       // "BUY" | "SELL" | "HOLD" | "ALERT"
        uint8 confidence;    // 0-100
        string reason;       // AI-generated reason summary
        uint256 timestamp;
        address logger;
    }

    Decision[] public decisions;

    // Events — emitted for every decision, visible on BscScan
    event DecisionLogged(
        uint256 indexed id,
        string asset,
        string action,
        uint8 confidence,
        string reason,
        uint256 timestamp
    );

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        require(msg.sender == owner, "NEXUS: caller is not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        totalDecisions = 0;
    }

    /**
     * @notice Log a new AI consensus decision on-chain
     * @param _asset  Token symbol (e.g. "BNB")
     * @param _action Recommended action
     * @param _confidence Confidence score 0-100
     * @param _reason Short reason string from AI
     */
    function logDecision(
        string calldata _asset,
        string calldata _action,
        uint8 _confidence,
        string calldata _reason
    ) external returns (uint256) {
        require(bytes(_asset).length > 0, "NEXUS: asset cannot be empty");
        require(bytes(_action).length > 0, "NEXUS: action cannot be empty");
        require(_confidence <= 100, "NEXUS: confidence must be 0-100");

        uint256 decisionId = totalDecisions;

        decisions.push(Decision({
            id:         decisionId,
            asset:      _asset,
            action:     _action,
            confidence: _confidence,
            reason:     _reason,
            timestamp:  block.timestamp,
            logger:     msg.sender
        }));

        totalDecisions++;

        emit DecisionLogged(
            decisionId,
            _asset,
            _action,
            _confidence,
            _reason,
            block.timestamp
        );

        return decisionId;
    }

    /**
     * @notice Get a specific decision by ID
     */
    function getDecision(uint256 _id) external view returns (Decision memory) {
        require(_id < totalDecisions, "NEXUS: decision does not exist");
        return decisions[_id];
    }

    /**
     * @notice Get the last N decisions (for UI display)
     */
    function getRecentDecisions(uint256 count) external view returns (Decision[] memory) {
        uint256 total = totalDecisions;
        if (count > total) count = total;
        
        Decision[] memory recent = new Decision[](count);
        for (uint256 i = 0; i < count; i++) {
            recent[i] = decisions[total - count + i];
        }
        return recent;
    }

    /**
     * @notice Transfer ownership (useful for team handoff)
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "NEXUS: new owner is zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
