// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

/// @title AgentRegistry
/// @notice Registers the ProofSelf AI agent with ERC-8004 / Self Agent ID compliance.
///         Stores the agent's wallet address, Self Agent ID, and the canonical agent
///         identifier (8004) required by the Proof-of-Ship programme.
contract AgentRegistry {
    struct AgentInfo {
        address wallet;       // agent's operational wallet
        uint256 selfAgentId;  // Self Agent ID from selfagentid.xyz
        uint256 agentTypeId;  // 8004 — ERC-8004 Proof-of-Human agent type
        string  name;
        string  metadataURI;  // IPFS or HTTPS URI with agent card JSON
        uint256 registeredAt;
        bool    active;
    }

    address public owner;
    AgentInfo public agent;

    event AgentRegistered(
        address indexed wallet,
        uint256 selfAgentId,
        uint256 agentTypeId,
        uint256 timestamp
    );
    event AgentUpdated(address indexed wallet, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @notice Register or update the ProofSelf AI agent
    /// @param wallet       Agent's operational wallet address
    /// @param selfAgentId  Self Agent ID obtained from selfagentid.xyz
    /// @param name         Human-readable agent name
    /// @param metadataURI  URI pointing to the agent card JSON
    function registerAgent(
        address wallet,
        uint256 selfAgentId,
        string calldata name,
        string calldata metadataURI
    ) external onlyOwner {
        require(wallet != address(0), "Invalid wallet");
        bool isNew = !agent.active;
        agent = AgentInfo({
            wallet:       wallet,
            selfAgentId:  selfAgentId,
            agentTypeId:  8004,
            name:         name,
            metadataURI:  metadataURI,
            registeredAt: block.timestamp,
            active:       true
        });
        if (isNew) {
            emit AgentRegistered(wallet, selfAgentId, 8004, block.timestamp);
        } else {
            emit AgentUpdated(wallet, block.timestamp);
        }
    }

    /// @notice Returns true if the given address is the registered agent wallet
    function isAgent(address wallet) external view returns (bool) {
        return agent.active && agent.wallet == wallet;
    }

    /// @notice Deactivate the agent (emergency stop)
    function deactivate() external onlyOwner {
        agent.active = false;
    }
}
