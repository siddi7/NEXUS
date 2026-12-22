# NEXUS — Multi-Agent AI Intelligence Layer for BNB Chain

> **7 specialized AI agents. Predictive early-warning alerts. Every decision permanently on BNB Chain.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![BNB Chain](https://img.shields.io/badge/BNB%20Chain-BSC%20Testnet-yellow)](https://testnet.bscscan.com)
[![Track](https://img.shields.io/badge/Track-1.2%20AI%2FArbitrage%20%2B%20Track%202%20PLU-cyan)](https://www.bnbchain.org)

---

## What is NEXUS?

NEXUS is the first multi-agent AI reasoning infrastructure for BNB Chain markets. Unlike trading bots that just say "BUY" or "SELL," NEXUS runs 7 parallel AI agents, detects early reversal signals 10–30 minutes before price moves, simulates alternate scenarios before acting, and writes every consensus decision permanently to BNB Chain.

## The 7 Agents

| # | Agent | Role |
|---|-------|------|
| 1 | Market Pulse | Price momentum, volume, 24h range |
| 2 | News Sentiment | Groq LLM analyzes crypto headlines |
| 3 | Opportunity Scanner | Signal divergence detection |
| 4 | Regime Classifier | CALM / VOLATILE / TRENDING / MEAN REVERTING |
| 5 | Counterfactual Engine | 3 "What-If" scenario simulations |
| 6 | Risk Scorer | 0–100 risk score + failure modes + mitigations |
| 7 | Liquidity Intelligence | PLU unlock detection + volume anomalies |
| + | Predictive Alerts | Early warning: buy at bottom, sell before crash |

## Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/nexus-bnb-hack
cd nexus-bnb-hack
npm install
cp .env.example .env.local
# Fill in GROQ_API_KEY, CRYPTOPANIC_API_KEY, CONTRACT_ADDRESS, PRIVATE_KEY
npm run dev
```

## Docker

```bash
docker-compose up --build
```

## Environment Variables

```env
GROQ_API_KEY=            # console.groq.com (free)
CRYPTOPANIC_API_KEY=     # cryptopanic.com/developers/api (free)
CONTRACT_ADDRESS=        # From Remix after deploying DecisionLogger.sol
NEXT_PUBLIC_CONTRACT_ADDRESS=  # Same as above
BSC_TESTNET_RPC=https://data-seed-prebsc-1-s1.binance.org:8545/
PRIVATE_KEY=             # MetaMask export (testnet only)
NEXUS_ENABLE_TESTNET_LOGGING=false
```

## Smart Contract

**Contract:** DecisionLogger.sol | **Network:** BSC Testnet
**Address:** [YOUR_CONTRACT_ADDRESS]
**BscScan:** https://testnet.bscscan.com/address/[YOUR_CONTRACT_ADDRESS]

## Tech Stack

Next.js 14 · TypeScript · Tailwind CSS · Framer Motion · ethers.js v6 · Groq API · Binance API · CryptoPanic API · Solidity 0.8.19

## Dependencies

All open-source. See package.json for full list. External APIs used: Binance (no key needed), Groq (free), CryptoPanic (free).

## License

MIT — free to fork, use, and build upon.

## 6-Month Roadmap

- Month 1–2: BSC Mainnet + PancakeSwap integration
- Month 2–3: Wallet connect + personalized alerts + Greenfield storage
- Month 3–4: NEXUS Intelligence API for DeFi protocols
- Month 4–5: PLU risk-as-a-service for launchpads
- Month 5–6: DAO-governed agent weights + community token

## Docs

- [Architecture](./docs/ARCHITECTURE.md)
- [User Journey](./docs/USER_JOURNEY.md)

*Built for BNB Chain × YZi Labs Hack Bengaluru 2026*
