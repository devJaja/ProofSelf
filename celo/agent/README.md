# ProofSelf AI Agent

An autonomous on-chain agent that acts as the oracle layer for ProofSelf on Celo.

## What it does

- Has its own dedicated wallet that makes real on-chain transactions
- Registered with **agentTypeId = 8004** (ERC-8004 Proof-of-Human) in `AgentRegistry.sol`
- Registered with a **Self Agent ID** from [selfagentid.xyz](https://selfagentid.xyz)
- Polls `StreakVerifier` events and calls `RewardsEngine.rewardStreak()` at milestones (7 / 30 / 100 days)
- Sends a heartbeat transaction on every poll cycle to prove the wallet is active

## Setup

### 1. Install dependencies

```bash
cd agent
npm install
```

### 2. Generate a fresh agent wallet

```bash
node -e "const {ethers}=require('ethers'); const w=ethers.Wallet.createRandom(); console.log('Address:',w.address,'\nKey:',w.privateKey)"
```

Fund the wallet with a small amount of CELO for gas (~0.1 CELO is enough to start).

### 3. Register with Self Agent ID

```bash
npm run register
```

This opens the Self Agent ID registration flow. Scan your passport with the Self app.
After completion, note your **Self Agent ID** (a number like `42`).

### 4. Configure environment

```bash
cp .env.example .env
# Edit .env — fill in AGENT_PRIVATE_KEY, SELF_AGENT_ID
```

### 5. Deploy AgentRegistry and register on-chain

```bash
cd ../contracts
AGENT_WALLET_ADDRESS=<your-agent-address> SELF_AGENT_ID=<your-self-agent-id> \
  npx hardhat run scripts/deployAgentRegistry.js --network celo
```

Copy the deployed `AgentRegistry` address into `agent/.env` as `AGENT_REGISTRY_ADDRESS`.

### 6. Run the agent

```bash
npm start
```

## Architecture

```
Agent wallet (ECDSA)
    │
    ├── AgentRegistry.sol  ← registered with agentTypeId=8004 + Self Agent ID
    ├── RewardsEngine.sol  ← calls rewardStreak() at milestones
    └── Heartbeat tx       ← proves wallet is live on every poll cycle
```

## ERC-8004 / Self Agent ID

The agent implements the [ERC-8004](https://eips.ethereum.org/EIPS/eip-8004) Proof-of-Human extension via Self Protocol:

- `agentTypeId = 8004` stored in `AgentRegistry.sol`
- Self Agent ID links the agent wallet to a ZK-verified human passport proof
- The `@selfxyz/agent-sdk` signs all outbound requests with the agent's identity
