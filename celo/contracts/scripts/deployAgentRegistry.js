// scripts/deployAgentRegistry.js
const hre = require("hardhat");
const fs  = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying AgentRegistry with:", deployer.address);

  const AgentRegistry = await hre.ethers.getContractFactory("AgentRegistry");
  const registry = await AgentRegistry.deploy();
  await registry.waitForDeployment();
  const address = await registry.getAddress();
  console.log("AgentRegistry deployed to:", address);

  // Register the agent immediately if env vars are set
  const agentWallet  = process.env.AGENT_WALLET_ADDRESS;
  const selfAgentId  = process.env.SELF_AGENT_ID;

  if (agentWallet && selfAgentId) {
    console.log("Registering agent...");
    const tx = await registry.registerAgent(
      agentWallet,
      BigInt(selfAgentId),
      "ProofSelf AI Agent",
      "https://vitramind.app/agent-card.json"
    );
    await tx.wait();
    console.log("Agent registered. Tx:", tx.hash);
  } else {
    console.log("Skipping agent registration (AGENT_WALLET_ADDRESS or SELF_AGENT_ID not set).");
  }

  // Update deployments.celo.json
  const deploymentsPath = path.join(__dirname, "../deployments.celo.json");
  const deployments = JSON.parse(fs.readFileSync(deploymentsPath, "utf8"));
  deployments.AgentRegistry = address;
  deployments.agentRegisteredAt = new Date().toISOString();
  fs.writeFileSync(deploymentsPath, JSON.stringify(deployments, null, 2));
  console.log("deployments.celo.json updated.");
}

main().catch((err) => { console.error(err); process.exit(1); });
