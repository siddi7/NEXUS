# NEXUS — System Architecture

## Overview

NEXUS is a 7-agent AI intelligence layer for BNB Chain markets. It combines real-time market data ingestion, LLM-powered reasoning, hierarchical memory compression, counterfactual simulation, and on-chain decision logging.

---

## High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                         NEXUS FRONTEND (Next.js)                      │
│  PriceTicker │ AgentPanel │ ConsensusPanel │ AlertPanel │ ChainLog    │
└──────────────────────────┬───────────────────────────────────────────┘
                           │ HTTP (API Routes)
┌──────────────────────────▼───────────────────────────────────────────┐
│                      NEXUS API LAYER (Next.js API Routes)             │
│                                                                        │
│  POST /api/analyze    GET /api/prices    GET /api/alerts               │
│  GET /api/recommend   GET /api/memory                                  │
└────────┬──────────────────┬─────────────────────┬─────────────────────┘
         │                  │                     │
┌────────▼──────┐  ┌────────▼──────┐  ┌──────────▼──────────────────────┐
│ DATA SOURCES  │  │  AGENT CORE   │  │     BLOCKCHAIN LAYER             │
│               │  │               │  │                                   │
│ Binance API   │  │ Agent 1–7     │  │  DecisionLogger.sol              │
│ CryptoPanic   │  │ Memory Engine │  │  BSC Testnet                     │
│ Groq LLM      │  │ Consensus     │  │  ethers.js v6                    │
└───────────────┘  └───────────────┘  └──────────────────────────────────┘
```

---

## Agent Pipeline (Detailed)

```
Raw Market Data (Binance)
        │
        ▼
┌─────────────────────────────────────────────────────────┐
│                    PERCEPTION LAYER                      │
│                                                          │
│  Agent 1: Market Pulse                                   │
│  ├── Input: price, volume, 24h high/low                  │
│  ├── Logic: momentum calculation, range position         │
│  └── Output: {vote, confidence, reason}                  │
│                                                          │
│  Agent 2: News Sentiment                                 │
│  ├── Input: CryptoPanic headlines (last 10)              │
│  ├── Logic: Groq llama3-70b LLM analysis                 │
│  └── Output: {sentiment, vote, confidence, keyFactor}    │
│                                                          │
│  Agent 3: Opportunity Scanner                            │
│  ├── Input: MarketPulse + NewsSentiment outputs          │
│  ├── Logic: divergence detection                         │
│  └── Output: {alignment, vote, confidence}               │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│                   REASONING LAYER                        │
│                                                          │
│  Agent 4: Regime Classifier                              │
│  ├── Input: price data (volatility, momentum, range)     │
│  ├── Logic: rule-based classification                    │
│  └── Output: CALM|VOLATILE|TRENDING_UP|TRENDING_DOWN     │
│              |MEAN_REVERTING + strategyHint              │
│                                                          │
│  Agent 5: Counterfactual Engine                          │
│  ├── Input: asset, priceData, regime, currentVote        │
│  ├── Logic: Groq LLM generates 3 "What If" scenarios     │
│  └── Output: [{hypothesis, expectedPnL, probability,     │
│               risks, verdict}] × 3                       │
│                                                          │
│  Agent 6: Risk Scorer                                    │
│  ├── Input: priceData, regime, newsConf, consConf        │
│  ├── Logic: 5-component weighted risk model              │
│  └── Output: {overall, components, level,                │
│               failureModes[3], mitigations[3]}           │
│                                                          │
│  Agent 7: Liquidity Intelligence                         │
│  ├── Input: priceData, news headlines                    │
│  ├── Logic: PLU keyword detection + volume anomaly       │
│  └── Output: {events, overallImpact, launchRisk}         │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│                   MEMORY LAYER                           │
│                                                          │
│  Hierarchical Episodic Memory                            │
│  ├── Short-term buffer: last 10 raw events               │
│  ├── Compression trigger: every 10 events                │
│  │   Raw Events → Episode Summary → Pattern              │
│  └── Long-term: compressed episodes (max 20)             │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│               CONSENSUS ENGINE                           │
│                                                          │
│  Weighted voting across all 7 agent signals:             │
│  MarketPulse(0.22) + NewsSentiment(0.18) +               │
│  OpportunityScanner(0.15) + RegimeClassifier(0.18) +     │
│  CounterfactualEngine(0.12) + RiskScorer(0.10) +         │
│  LiquidityIntelligence(0.05)                             │
│                                                          │
│  Output: {action, confidence, reason, scenarios}         │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              BLOCKCHAIN EXECUTION LAYER                  │
│                                                          │
│  DecisionLogger.sol (BSC Testnet)                        │
│  logDecision(asset, action, confidence, reason)          │
│  → Emits DecisionLogged event                            │
│  → Verifiable on testnet.bscscan.com                     │
└─────────────────────────────────────────────────────────┘
```

---

## Predictive Alert Engine (Separate Pipeline)

```
Price Data (real-time)
        │
        ▼
┌─────────────────────────────────────┐
│     Pattern Detection               │
│                                     │
│  1. Near 24h low + declining vol?   │ → EARLY_BUY_OPPORTUNITY
│  2. Near 24h high + vol fading?     │ → TAKE_PROFIT_NOW
│  3. Flat price + high volume?       │ → ACCUMULATION_DETECTED
│  4. Consolidation near resistance?  │ → MOMENTUM_BREAKOUT
│  5. Sharp drop + rising volume?     │ → MOMENTUM_BREAKDOWN
│  6. Tight range + very low vol?     │ → VOLATILITY_SPIKE_WARNING
└─────────────────────────────────────┘
        │
        ▼
Alert → Browser Push Notification
Alert → UI AlertPanel (with target price + stop loss)
Alert → Severity color coding (CRITICAL / HIGH / MEDIUM / INFO)
```

---

## Data Flow

```
User opens NEXUS
    │
    ├── [Immediate] Fetch live prices (Binance API × 4 assets)
    │
    ├── [On load] Run full analysis pipeline:
    │       Binance + CryptoPanic → 7 Agents → Consensus → On-Chain Log
    │
    ├── [Every 30s] Refresh price ticker
    │
    ├── [Every 90s] Run predictive alert scan
    │
    └── [On demand] User clicks RUN NEXUS or selects new asset
```

---

## Smart Contract Interface

```solidity
// DecisionLogger.sol — BSC Testnet
function logDecision(
    string calldata _asset,      // "BNB"
    string calldata _action,     // "BUY" | "SELL" | "HOLD" | "WAIT"
    uint8 _confidence,           // 0-100
    string calldata _reason      // AI reasoning (max 100 chars)
) external returns (uint256 decisionId)

// Read functions
function getRecentDecisions(uint256 count) external view returns (Decision[] memory)
function getDecision(uint256 id) external view returns (Decision memory)
function totalDecisions() external view returns (uint256)
```

---

## Module Dependency Map

```
lib/agents.ts          → Core 3 agents + memory + consensus
lib/agents-v2.ts       → Extended 4 agents (Regime, Counterfactual, Risk, Liquidity)
lib/predictive-alerts.ts → Early warning pattern detection
lib/blockchain.ts      → ethers.js + contract interaction

app/api/analyze/       → Orchestrates all 7 agents + consensus + chain write
app/api/prices/        → Binance price data
app/api/recommend/     → Single-asset AI verdict
app/api/alerts/        → Predictive alert generation
app/api/memory/        → Memory state

components/Header          → Navigation + controls
components/PriceTicker     → Live price strip
components/AgentPanel      → All agent votes
components/ConsensusPanel  → Final decision display
components/MemoryPanel     → Memory compression visualization
components/ScenarioPanel   → Monte Carlo scenarios
components/RegimePanel     → Market regime display
components/CounterfactualPanel → What-if simulations
components/RiskPanel       → Risk score + failure modes
components/LiquidityPanel  → PLU + liquidity events
components/ChainLog        → On-chain decision history
components/SearchRecommend → Asset intelligence search
components/NewsPanel       → Market news feed
components/PredictiveAlertPanel → Early warning alerts
```
