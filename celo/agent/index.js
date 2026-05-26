/**
 * ProofSelf AI Agent
 *
 * An autonomous on-chain agent that:
 *  1. Has its own wallet (AGENT_PRIVATE_KEY)
 *  2. Is registered in AgentRegistry with agentTypeId=8004 and a Self Agent ID
 *  3. Polls the Celo blockchain and calls oracle functions on ProofSelf contracts
 *     (rewardStreak, updateGrowth) — producing real on-chain transactions
 *
 * Registration with Self Agent ID is done once via the CLI:
 *   npx @selfxyz/agent-sdk register --mode wallet-free --key $AGENT_PRIVATE_KEY
 *
 * Usage:
 *   node index.js
 */

"use strict";

const { ethers } = require("ethers");
const { SelfAgent } = require("@selfxyz/agent-sdk");

// ── Config ────────────────────────────────────────────────────────────────────
require("dotenv").config();

const RPC_URL          = process.env.CELO_RPC_URL || "https://forno.celo.org";
const AGENT_PRIVATE_KEY = process.env.AGENT_PRIVATE_KEY;
const POLL_INTERVAL_MS  = parseInt(process.env.POLL_INTERVAL_MS || "60000", 10);

if (!AGENT_PRIVATE_KEY) {
  console.error("AGENT_PRIVATE_KEY is required");
  process.exit(1);
}

// Contract addresses (Celo mainnet)
const ADDRESSES = {
  RewardsEngine:  "0x4e0dc019d7Ca54A31b9A9929d394AEf3E1396557",
  GrowthNFT:      "0xB225effE84D95B4874842c94f04c8EA6183e39c1",
  StreakVerifier: "0xc55D27d217cd6ABfa666bdd7CD29Aa2B7b2977d4",
  AgentRegistry:  process.env.AGENT_REGISTRY_ADDRESS || "",
};

// Minimal ABIs — only the functions the agent calls
const REWARDS_ABI = [
  "function rewardStreak(address user, uint32 streakDays) external",
  "event StreakRewarded(address indexed user, uint32 streakDays, uint256 amount)",
];

const STREAK_ABI = [
  "event StreakAnchored(address indexed user, bytes32 proofHash, uint32 streak, uint256 timestamp)",
  "function latestStreak(address user) external view returns (tuple(bytes32 proofHash, uint32 streak, uint256 timestamp))",
];

const GROWTH_NFT_ABI = [
  "function updateGrowth(address user, uint8 newLevel, uint32 streakDays, uint32 totalLogs, string calldata metadataURI) external",
  "function ownerOf(uint256 tokenId) external view returns (address)",
  "function tokenOfOwner(address user) external view returns (uint256)",
];

const AGENT_REGISTRY_ABI = [
  "function registerAgent(address wallet, uint256 selfAgentId, string calldata name, string calldata metadataURI) external",
  "function isAgent(address wallet) external view returns (bool)",
  "function agent() external view returns (address wallet, uint256 selfAgentId, uint256 agentTypeId, string name, string metadataURI, uint256 registeredAt, bool active)",
];

// ── Setup ─────────────────────────────────────────────────────────────────────
const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet   = new ethers.Wallet(AGENT_PRIVATE_KEY, provider);

console.log(`ProofSelf AI Agent starting...`);
console.log(`Agent wallet: ${wallet.address}`);

const rewardsEngine  = new ethers.Contract(ADDRESSES.RewardsEngine,  REWARDS_ABI,  wallet);
const streakVerifier = new ethers.Contract(ADDRESSES.StreakVerifier,  STREAK_ABI,   provider);
const growthNFT      = new ethers.Contract(ADDRESSES.GrowthNFT,       GROWTH_NFT_ABI, wallet);

// Self Agent SDK — signs outbound requests with agent identity
let selfAgent = null;
try {
  selfAgent = new SelfAgent({
    privateKey: AGENT_PRIVATE_KEY,
    registryAddress: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944", // Self Agent Registry (Celo mainnet)
    rpcUrl: RPC_URL,
  });
  console.log("Self Agent SDK initialized.");
} catch (e) {
  console.warn("Self Agent SDK not available:", e.message);
}

// ── Self-register in AgentRegistry ───────────────────────────────────────────
async function ensureRegistered() {
  if (!ADDRESSES.AgentRegistry) return;
  try {
    const registry = new ethers.Contract(ADDRESSES.AgentRegistry, AGENT_REGISTRY_ABI, wallet);
    const isReg = await registry.isAgent(wallet.address);
    if (!isReg) {
      const selfAgentId = process.env.SELF_AGENT_ID || "0";
      console.log("Registering agent in AgentRegistry...");
      const tx = await registry.registerAgent(
        wallet.address,
        BigInt(selfAgentId),
        "ProofSelf AI Agent",
        "https://vitramind.app/agent-card.json"
      );
      await tx.wait();
      console.log("Agent registered on-chain. Tx:", tx.hash);
    } else {
      console.log("Agent already registered in AgentRegistry.");
    }
  } catch (e) {
    console.warn("AgentRegistry check failed:", e.message);
  }
}

// ── Core logic: reward eligible streaks ──────────────────────────────────────
// Track which users we've already rewarded this session to avoid double-sends
const rewardedThisSession = new Set();

async function processStreakEvents() {
  const blockNumber = await provider.getBlockNumber();
  const fromBlock   = blockNumber - 500; // ~last 500 blocks (~25 min on Celo)

  const filter = streakVerifier.filters.StreakAnchored();
  const events  = await streakVerifier.queryFilter(filter, fromBlock, blockNumber);

  for (const event of events) {
    const { user, streak } = event.args;
    const key = `${user}-${streak}`;
    if (rewardedThisSession.has(key)) continue;

    // Only reward at milestone streaks: 7, 30, 100
    if (![7, 30, 100].includes(Number(streak))) continue;

    try {
      console.log(`Rewarding streak milestone: user=${user} streak=${streak}`);
      const tx = await rewardsEngine.rewardStreak(user, streak);
      await tx.wait();
      console.log(`  ✓ Rewarded. Tx: ${tx.hash}`);
      rewardedThisSession.add(key);
    } catch (e) {
      // Already rewarded or not eligible — skip silently
      if (!e.message.includes("already")) {
        console.warn(`  ✗ rewardStreak failed for ${user}:`, e.message);
      }
    }
  }
}

// ── Heartbeat: send a small on-chain tx to prove agent is active ──────────────
// The agent anchors its own activity proof every POLL_INTERVAL_MS
async function heartbeat() {
  try {
    // Send a minimal self-call to prove wallet is active (0-value transfer to self)
    const tx = await wallet.sendTransaction({
      to: wallet.address,
      value: 0n,
      data: ethers.hexlify(ethers.toUtf8Bytes("vitramind-agent-heartbeat")),
    });
    await tx.wait();
    console.log(`Heartbeat tx: ${tx.hash}`);
  } catch (e) {
    console.warn("Heartbeat failed:", e.message);
  }
}

// ── Main loop ─────────────────────────────────────────────────────────────────
async function run() {
  await ensureRegistered();

  // Initial heartbeat to prove wallet is live
  await heartbeat();

  // Poll loop
  setInterval(async () => {
    try {
      await processStreakEvents();
    } catch (e) {
      console.error("Poll error:", e.message);
    }
  }, POLL_INTERVAL_MS);

  console.log(`Agent running. Polling every ${POLL_INTERVAL_MS / 1000}s.`);
}

run().catch((e) => { console.error(e); process.exit(1); });
