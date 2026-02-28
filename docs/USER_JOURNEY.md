# NEXUS — User Journey Documentation

## Primary User Flow

```mermaid
flowchart TD
    A[User opens nexus.app] --> B[Dashboard loads]
    B --> C{First visit?}
    C -->|Yes| D[Auto-analysis runs on BNB]
    C -->|No| E[Last asset remembered]
    D --> F[PriceTicker shows live BNB/BTC/ETH/SOL]
    E --> F
    F --> G[7 agents deliberate in real time]
    G --> H[Consensus panel shows BUY/SELL/HOLD]
    H --> I{Confidence > 75%?}
    I -->|Yes| J[Browser notification fires]
    I -->|No| K[Display result only]
    J --> L[Decision written to BNB Chain]
    K --> L
    L --> M[ChainLog shows txHash]
    M --> N[User clicks BscScan link]
    N --> O[Verifies decision on-chain]
```

---

## Predictive Alert Flow

```mermaid
flowchart TD
    A[Alert Engine scans every 90s] --> B[Fetch live price data]
    B --> C{Detect patterns}
    C --> D[Near 24h low + volume declining?]
    C --> E[Near 24h high + volume fading?]
    C --> F[Flat price + high volume?]
    C --> G[Sharp drop + rising volume?]
    C --> H[Tight range + low volume?]
    D -->|Yes| I[🟢 EARLY BUY OPPORTUNITY alert]
    E -->|Yes| J[🔴 TAKE PROFIT NOW alert]
    F -->|Yes| K[🔵 ACCUMULATION DETECTED alert]
    G -->|Yes| L[💀 MOMENTUM BREAKDOWN — CRITICAL]
    H -->|Yes| M[⚠️ VOLATILITY SPIKE WARNING]
    I --> N[Show in AlertPanel with target + stop-loss]
    J --> N
    K --> N
    L --> O[CRITICAL: Push notification + red banner]
    M --> N
    N --> P[User reads reason + action]
    P --> Q[User decides to act or ignore]
```

---

## Deep Analysis Flow (Tab 2)

```mermaid
flowchart LR
    A[User clicks DEEP ANALYSIS tab] --> B[Regime Classifier Agent]
    A --> C[Counterfactual Engine]
    A --> D[Risk Scorer Agent]
    A --> E[Liquidity Intelligence Agent]
    B --> F{Market Regime}
    F --> G[CALM → Accumulation strategy]
    F --> H[VOLATILE → Reduce size]
    F --> I[TRENDING UP → Follow momentum]
    F --> J[TRENDING DOWN → Wait for base]
    F --> K[MEAN REVERTING → Fade extremes]
    C --> L{3 What-If Scenarios}
    L --> M[Aggressive Entry: +3.2% / 58% likely]
    L --> N[Wait for Dip: +5.1% / 45% likely]
    L --> O[Short Hedge: -1.2% / 30% likely]
    D --> P{Risk Level}
    P --> Q[LOW 0-35: Green — proceed]
    P --> R[MEDIUM 36-54: Yellow — caution]
    P --> S[HIGH 55-74: Orange — reduce size]
    P --> T[CRITICAL 75+: Red — WAIT signal]
    E --> U{Liquidity Events}
    U --> V[PLU Unlock Detected → Bearish warning]
    U --> W[Volume Anomaly → Directional move likely]
    U --> X[Normal → No action needed]
```

---

## Search / Recommendation Flow

```mermaid
sequenceDiagram
    actor User
    participant SearchBox
    participant RecommendAPI
    participant MarketPulse
    participant GroqLLM
    participant Response

    User->>SearchBox: Types "BNB" and hits enter
    SearchBox->>RecommendAPI: GET /api/recommend?symbol=BNB
    RecommendAPI->>MarketPulse: Fetch price data
    MarketPulse-->>RecommendAPI: {price, pct, volume}
    RecommendAPI->>GroqLLM: "Give one-line verdict for BNB"
    GroqLLM-->>RecommendAPI: "BNB consolidating near support..."
    RecommendAPI-->>Response: {verdict, price, action, risk}
    Response-->>User: AI verdict card with color-coded action
```

---

## On-Chain Decision Flow

```mermaid
sequenceDiagram
    participant NEXUS Backend
    participant ConsensusEngine
    participant ethersJS
    participant DecisionLogger.sol
    participant BSC Testnet

    NEXUS Backend->>ConsensusEngine: All 7 agent signals
    ConsensusEngine-->>NEXUS Backend: {action, confidence, reason}
    NEXUS Backend->>ethersJS: writeDecisionToChain(asset, action, confidence, reason)
    ethersJS->>DecisionLogger.sol: logDecision() tx
    DecisionLogger.sol->>BSC Testnet: Broadcast transaction
    BSC Testnet-->>DecisionLogger.sol: Confirmed block
    DecisionLogger.sol-->>ethersJS: DecisionLogged event + txHash
    ethersJS-->>NEXUS Backend: {txHash, decisionId}
    NEXUS Backend-->>User: ChainLog entry with BscScan link
```

---

## Memory Compression Flow

```mermaid
flowchart TD
    A[New market event received] --> B[Add to short-term buffer]
    B --> C{Buffer has 10 events?}
    C -->|No| D[Keep in raw buffer — full detail retained]
    C -->|Yes| E[Trigger compression]
    E --> F[Extract: dominant action, avg confidence, assets]
    F --> G[Create compressed episode summary]
    G --> H[Append to long-term episodes list]
    H --> I{More than 20 episodes?}
    I -->|Yes| J[Drop oldest episode]
    I -->|No| K[Keep all episodes]
    J --> L[Clear raw buffer — start fresh]
    K --> L
    L --> M[Memory panel shows: buffer fill % + episode list]
```

---

## User Journey vs Existing Tools

| Step | Existing Tools | NEXUS |
|------|---------------|-------|
| Get market signal | Manual chart reading | 7 agents deliberate in parallel |
| Understand WHY | No explanation | Every decision has plain-language reason |
| Know WHEN to enter | Guess | Predictive alerts 10–30 min early |
| Verify trust | Nothing | Decision permanently on BNB Chain |
| Manage risk | Separate tool | Built-in risk score + failure modes |
| Detect PLU events | Specialist research | Automated by Liquidity Intelligence Agent |
| Remember market history | None | Hierarchical memory compression |

---

## Improved UX vs Existing Tools

**Problem with existing crypto tools:**
- TradingView → Charts only, no AI reasoning
- CryptoPanic → News only, no actionable signal
- DEX bots → Execute without explaining
- Price alerts → React to what already happened

**How NEXUS improves UX:**
1. Everything in one terminal — no tab switching
2. Alerts arrive BEFORE the price moves (not after)
3. Every signal comes with a reason in plain English
4. Risk level shown before acting, not discovered after
5. Audit trail on-chain — user can show anyone their decision history
6. Demo never crashes — graceful fallbacks on every API call
