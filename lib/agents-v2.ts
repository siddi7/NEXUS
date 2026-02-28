// ============================================================
// NEXUS v2 — Extended Agent Suite
// 4 new agents layered on top of the core 3
// Import these alongside agents.ts
// ============================================================

import type { PriceData, AgentSignal, AgentVote, NewsItem } from './agents'

// ============================================================
// TYPES
// ============================================================

export type MarketRegime = 'CALM' | 'VOLATILE' | 'TRENDING_UP' | 'TRENDING_DOWN' | 'MEAN_REVERTING'

export interface RegimeAnalysis {
  regime:        MarketRegime
  confidence:    number
  indicators:    Record<string, number | string>
  strategyHint:  string   // what strategy works best in this regime
  agentSignal:   AgentSignal
}

export interface CounterfactualScenario {
  id:          number
  label:       string
  hypothesis:  string        // "what if we buy now?"
  expectedPnL: number        // % gain/loss
  probability: number        // 0-100
  risks:       string[]
  verdict:     'FAVORABLE' | 'NEUTRAL' | 'UNFAVORABLE'
}

export interface CounterfactualAnalysis {
  scenarios:      CounterfactualScenario[]
  bestScenario:   CounterfactualScenario
  worstScenario:  CounterfactualScenario
  recommendation: string
  agentSignal:    AgentSignal
}

export interface RiskScore {
  overall:       number          // 0-100 (100 = max risk)
  components: {
    volatilityRisk:   number
    liquidityRisk:    number
    sentimentRisk:    number
    regimeRisk:       number
    concentrationRisk: number
  }
  level:         'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  failureModes:  string[]        // 3 specific ways this trade could fail
  mitigations:   string[]        // 3 things that reduce the risk
  agentSignal:   AgentSignal
}

export interface LiquidityEvent {
  type:          'PLU_UNLOCK' | 'LARGE_ADD' | 'LARGE_REMOVE' | 'LAUNCH_SIGNAL' | 'NORMAL'
  severity:      'HIGH' | 'MEDIUM' | 'LOW'
  description:   string
  volumeAnomaly: number     // % above normal
  impact:        'BULLISH' | 'BEARISH' | 'NEUTRAL'
}

export interface LiquidityIntelligence {
  events:        LiquidityEvent[]
  overallImpact: 'BULLISH' | 'BEARISH' | 'NEUTRAL'
  launchRisk:    number      // 0-100: risk of unlock/dump event
  agentSignal:   AgentSignal
}

// ============================================================
// AGENT 4: REGIME CLASSIFIER
// Classifies market into one of 5 regimes using
// price data, volatility, and momentum indicators
// ============================================================

export function regimeClassifierAgent(priceData: PriceData, klines?: number[][]): RegimeAnalysis {
  const pct  = priceData.priceChangePercent
  const high = priceData.high24h
  const low  = priceData.low24h
  const price = priceData.price

  // Volatility = (high - low) / price * 100
  const volatility = ((high - low) / price) * 100

  // Price position within 24h range (0 = at low, 100 = at high)
  const rangePosition = ((price - low) / (high - low)) * 100

  // Momentum score: combines direction and magnitude
  const momentum = pct

  // Simple regime classification logic
  let regime: MarketRegime
  let confidence: number
  let strategyHint: string

  if (volatility > 8) {
    // High volatility
    if (Math.abs(pct) > 5) {
      regime = pct > 0 ? 'TRENDING_UP' : 'TRENDING_DOWN'
      confidence = Math.min(90, 60 + Math.abs(pct) * 2)
      strategyHint = 'Trend-following works best. Avoid counter-trend positions.'
    } else {
      regime = 'VOLATILE'
      confidence = 70
      strategyHint = 'Reduce position size. Wide stops. Avoid overtrading.'
    }
  } else if (volatility < 3) {
    if (Math.abs(pct) < 0.5) {
      regime = 'MEAN_REVERTING'
      confidence = 68
      strategyHint = 'Range-bound. Buy dips toward low, sell rallies toward high.'
    } else {
      regime = 'CALM'
      confidence = 72
      strategyHint = 'Low volatility accumulation phase. Position building viable.'
    }
  } else {
    // Mid volatility — check momentum
    if (pct > 2 && rangePosition > 60) {
      regime = 'TRENDING_UP'
      confidence = 65
      strategyHint = 'Mild uptrend. Momentum entries on pullbacks preferred.'
    } else if (pct < -2 && rangePosition < 40) {
      regime = 'TRENDING_DOWN'
      confidence = 65
      strategyHint = 'Mild downtrend. Avoid catching falling knives. Wait for base.'
    } else {
      regime = 'MEAN_REVERTING'
      confidence = 58
      strategyHint = 'Choppy conditions. Short-term mean reversion likely.'
    }
  }

  // Map regime to agent vote
  const voteMap: Record<MarketRegime, AgentVote> = {
    TRENDING_UP:    'BUY',
    CALM:           'BUY',
    VOLATILE:       'WAIT',
    TRENDING_DOWN:  'SELL',
    MEAN_REVERTING: 'HOLD',
  }

  const agentSignal: AgentSignal = {
    agent:     'RegimeClassifier' as never,
    vote:      voteMap[regime],
    confidence,
    reason:    `Market regime: ${regime.replace('_', ' ')}. ${strategyHint}`,
    data:      { regime, volatility, momentum, rangePosition },
    timestamp: Date.now(),
  }

  return {
    regime,
    confidence,
    indicators: {
      volatility:     parseFloat(volatility.toFixed(2)),
      momentum:       parseFloat(momentum.toFixed(2)),
      rangePosition:  parseFloat(rangePosition.toFixed(1)),
      high24h:        high,
      low24h:         low,
    },
    strategyHint,
    agentSignal,
  }
}

// ============================================================
// AGENT 5: COUNTERFACTUAL ENGINE
// Simulates 3 "What If" scenarios using Groq LLM
// before any action is taken — decision validation
// ============================================================

export async function counterfactualEngine(
  asset: string,
  priceData: PriceData,
  regime: MarketRegime,
  currentVote: AgentVote
): Promise<CounterfactualAnalysis> {
  const hypotheses = [
    { id: 0, label: 'Aggressive Entry',  hypothesis: `Buy ${asset} immediately at market price` },
    { id: 1, label: 'Wait for Dip',      hypothesis: `Wait for a 3% pullback before entering` },
    { id: 2, label: 'Short Hedge',       hypothesis: `Open a small short as a hedge against downside` },
  ]

  try {
    const groqKey = process.env.GROQ_API_KEY
    if (!groqKey) throw new Error('no key')

    const prompt = `You are a quantitative analyst. Evaluate these 3 trading scenarios for ${asset}.

Current conditions:
- Price: $${priceData.price.toFixed(2)}
- 24h change: ${priceData.priceChangePercent.toFixed(2)}%
- Market regime: ${regime}
- Current agent consensus vote: ${currentVote}

Scenarios to evaluate:
1. ${hypotheses[0].hypothesis}
2. ${hypotheses[1].hypothesis}  
3. ${hypotheses[2].hypothesis}

Return ONLY valid JSON, no other text:
{
  "scenarios": [
    {
      "id": 0,
      "label": "Aggressive Entry",
      "hypothesis": "${hypotheses[0].hypothesis}",
      "expectedPnL": <number, % gain or loss expected>,
      "probability": <number 0-100, likelihood this plays out>,
      "risks": ["<risk 1, max 8 words>", "<risk 2, max 8 words>", "<risk 3, max 8 words>"],
      "verdict": "FAVORABLE" | "NEUTRAL" | "UNFAVORABLE"
    },
    {
      "id": 1,
      "label": "Wait for Dip",
      "hypothesis": "${hypotheses[1].hypothesis}",
      "expectedPnL": <number>,
      "probability": <number 0-100>,
      "risks": ["<risk 1>", "<risk 2>", "<risk 3>"],
      "verdict": "FAVORABLE" | "NEUTRAL" | "UNFAVORABLE"
    },
    {
      "id": 2,
      "label": "Short Hedge",
      "hypothesis": "${hypotheses[2].hypothesis}",
      "expectedPnL": <number>,
      "probability": <number 0-100>,
      "risks": ["<risk 1>", "<risk 2>", "<risk 3>"],
      "verdict": "FAVORABLE" | "NEUTRAL" | "UNFAVORABLE"
    }
  ],
  "recommendation": "<one sentence, max 20 words, what to actually do>"
}`

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${groqKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:       'llama3-70b-8192',
        max_tokens:  600,
        temperature: 0.35,
        messages:    [{ role: 'user', content: prompt }],
      }),
    })

    if (!res.ok) throw new Error('groq error')
    const result  = await res.json()
    const content = result.choices[0]?.message?.content || '{}'
    const parsed  = JSON.parse(content.replace(/```json|```/g, '').trim())

    const scenarios: CounterfactualScenario[] = parsed.scenarios
    const best  = [...scenarios].sort((a, b) => b.expectedPnL - a.expectedPnL)[0]
    const worst = [...scenarios].sort((a, b) => a.expectedPnL - b.expectedPnL)[0]

    const agentSignal: AgentSignal = {
      agent:     'CounterfactualEngine' as never,
      vote:      best.verdict === 'FAVORABLE' ? currentVote : 'WAIT',
      confidence: best.probability,
      reason:    parsed.recommendation || `Best scenario: ${best.label} (${best.expectedPnL > 0 ? '+' : ''}${best.expectedPnL}%)`,
      data:      { bestScenario: best.label, worstScenario: worst.label },
      timestamp: Date.now(),
    }

    return { scenarios, bestScenario: best, worstScenario: worst, recommendation: parsed.recommendation, agentSignal }

  } catch {
    return fallbackCounterfactual(asset, priceData, regime, currentVote)
  }
}

function fallbackCounterfactual(
  asset: string,
  priceData: PriceData,
  regime: MarketRegime,
  currentVote: AgentVote
): CounterfactualAnalysis {
  const pct = priceData.priceChangePercent
  const isBullRegime = ['TRENDING_UP', 'CALM'].includes(regime)

  const scenarios: CounterfactualScenario[] = [
    {
      id:          0,
      label:       'Aggressive Entry',
      hypothesis:  `Buy ${asset} immediately at market price`,
      expectedPnL: isBullRegime ? 3.2 : -2.1,
      probability: isBullRegime ? 58 : 35,
      risks:       ['Momentum reversal on profit taking', 'Wider spread increases slippage', 'Market maker stop hunt'],
      verdict:     isBullRegime ? 'FAVORABLE' : 'UNFAVORABLE',
    },
    {
      id:          1,
      label:       'Wait for Dip',
      hypothesis:  'Wait for a 3% pullback before entering',
      expectedPnL: isBullRegime ? 5.1 : 0.8,
      probability: 45,
      risks:       ['Price may not pull back', 'Missing breakout move', 'Waiting cost in opportunity'],
      verdict:     'NEUTRAL',
    },
    {
      id:          2,
      label:       'Short Hedge',
      hypothesis:  'Open a small short as a hedge against downside',
      expectedPnL: isBullRegime ? -1.2 : 4.0,
      probability: isBullRegime ? 30 : 62,
      risks:       ['Upside capped if bull run continues', 'Funding costs accumulate', 'Short squeeze risk'],
      verdict:     isBullRegime ? 'UNFAVORABLE' : 'FAVORABLE',
    },
  ]

  const best  = [...scenarios].sort((a, b) => b.expectedPnL - a.expectedPnL)[0]
  const worst = [...scenarios].sort((a, b) => a.expectedPnL - b.expectedPnL)[0]
  const recommendation = `${best.label} offers best risk-adjusted return in ${regime.replace('_', ' ')} regime`

  const agentSignal: AgentSignal = {
    agent:     'CounterfactualEngine' as never,
    vote:      best.verdict === 'FAVORABLE' ? currentVote : 'WAIT',
    confidence: best.probability,
    reason:    recommendation,
    data:      { bestScenario: best.label, regimeContext: regime },
    timestamp: Date.now(),
  }

  return { scenarios, bestScenario: best, worstScenario: worst, recommendation, agentSignal }
}

// ============================================================
// AGENT 6: EXPLAINABLE RISK SCORER
// Every decision gets a 0-100 risk score, component breakdown,
// 3 failure modes, and 3 mitigations — production-grade safety
// ============================================================

export function riskScorerAgent(
  priceData: PriceData,
  regime: MarketRegime,
  newsSignalConfidence: number,
  consensusConfidence: number
): RiskScore {
  const pct      = priceData.priceChangePercent
  const high     = priceData.high24h
  const low      = priceData.low24h
  const price    = priceData.price
  const vol      = priceData.quoteVolume || 0

  // Component risk scores (each 0-100)
  const volatilityRisk   = Math.min(100, ((high - low) / price) * 100 * 8)
  const liquidityRisk    = vol > 100_000_000 ? 15 : vol > 10_000_000 ? 35 : 65
  const sentimentRisk    = 100 - newsSignalConfidence
  const regimeRisk       = { CALM: 15, MEAN_REVERTING: 30, TRENDING_UP: 35, TRENDING_DOWN: 70, VOLATILE: 80 }[regime] ?? 50
  const concentrationRisk = Math.abs(pct) > 8 ? 75 : Math.abs(pct) > 4 ? 50 : 25

  const overall = Math.round(
    volatilityRisk    * 0.25 +
    liquidityRisk     * 0.20 +
    sentimentRisk     * 0.20 +
    regimeRisk        * 0.25 +
    concentrationRisk * 0.10
  )

  const level: RiskScore['level'] =
    overall >= 75 ? 'CRITICAL' :
    overall >= 55 ? 'HIGH' :
    overall >= 35 ? 'MEDIUM' : 'LOW'

  // Failure modes — contextual based on regime + metrics
  const failureModes: string[] = []
  const mitigations:  string[] = []

  if (volatilityRisk > 50) {
    failureModes.push(`Volatility spike (${((high-low)/price*100).toFixed(1)}% range) triggers stop loss`)
    mitigations.push('Use wider stops or reduce position size by 40%')
  } else {
    failureModes.push('Low volatility compression precedes sudden directional break')
    mitigations.push('Set alerts at range extremes for breakout confirmation')
  }

  if (regime === 'TRENDING_DOWN' || pct < -3) {
    failureModes.push('Continued downside momentum overwhelms buy signal')
    mitigations.push('Wait for 2 consecutive green candles before entry')
  } else {
    failureModes.push('False breakout traps late buyers before reversal')
    mitigations.push('Scale in gradually rather than full position at once')
  }

  if (liquidityRisk > 40) {
    failureModes.push('Thin order book causes significant slippage on execution')
    mitigations.push('Use limit orders; avoid market orders in low-volume periods')
  } else {
    failureModes.push('Large seller absorbs rally and creates hidden resistance')
    mitigations.push('Monitor order book depth before executing large orders')
  }

  const vote: AgentVote = level === 'CRITICAL' ? 'WAIT' : level === 'HIGH' ? 'HOLD' : 'BUY'

  const agentSignal: AgentSignal = {
    agent:     'RiskScorer' as never,
    vote:      overall > 70 ? 'WAIT' : overall > 50 ? 'HOLD' : vote,
    confidence: Math.round(100 - overall * 0.6),
    reason:    `Risk level ${level} (${overall}/100). ${failureModes[0]}`,
    data:      { overall, level, volatilityRisk, liquidityRisk, regimeRisk },
    timestamp: Date.now(),
  }

  return {
    overall,
    components: {
      volatilityRisk:    Math.round(volatilityRisk),
      liquidityRisk:     Math.round(liquidityRisk),
      sentimentRisk:     Math.round(sentimentRisk),
      regimeRisk:        Math.round(regimeRisk),
      concentrationRisk: Math.round(concentrationRisk),
    },
    level,
    failureModes,
    mitigations,
    agentSignal,
  }
}

// ============================================================
// AGENT 7: LIQUIDITY INTELLIGENCE AGENT
// Monitors for PLU/launchpad unlock events, large liquidity
// movements, and abnormal volume signatures.
// Bridges Track 1.2 (AI Agent) + Track 2 (Launchpads/PLU)
// ============================================================

export async function liquidityIntelligenceAgent(
  asset:     string,
  priceData: PriceData,
  news:      NewsItem[]
): Promise<LiquidityIntelligence> {
  const vol     = priceData.quoteVolume || 0
  const price   = priceData.price
  const pct     = priceData.priceChangePercent
  const high    = priceData.high24h
  const low     = priceData.low24h

  // Volume anomaly detection — compare to rough expected daily volume
  const expectedDailyVol = price * 1_000_000  // rough baseline
  const volumeAnomaly    = ((vol - expectedDailyVol) / expectedDailyVol) * 100

  const events: LiquidityEvent[] = []

  // 1. Detect PLU/unlock signals from news
  const newsText = news.map(n => n.title.toLowerCase()).join(' ')
  const unlockKeywords = ['unlock', 'vesting', 'release', 'cliff', 'launch', 'listing', 'launchpad', 'ido', 'ieo']
  const hasUnlockSignal = unlockKeywords.some(k => newsText.includes(k))

  if (hasUnlockSignal) {
    events.push({
      type:          'PLU_UNLOCK',
      severity:      'HIGH',
      description:   'Token unlock or launch event detected in news signals — elevated sell pressure risk',
      volumeAnomaly: Math.abs(volumeAnomaly),
      impact:        'BEARISH',
    })
  }

  // 2. Detect large volume spikes
  if (volumeAnomaly > 150) {
    events.push({
      type:          'LARGE_ADD',
      severity:      'HIGH',
      description:   `Abnormal volume spike: ${volumeAnomaly.toFixed(0)}% above baseline — possible whale accumulation or dump`,
      volumeAnomaly: volumeAnomaly,
      impact:        pct > 0 ? 'BULLISH' : 'BEARISH',
    })
  } else if (volumeAnomaly > 50) {
    events.push({
      type:          'LARGE_ADD',
      severity:      'MEDIUM',
      description:   `Elevated volume: ${volumeAnomaly.toFixed(0)}% above baseline — directional move likely`,
      volumeAnomaly: volumeAnomaly,
      impact:        'NEUTRAL',
    })
  }

  // 3. Detect large price range (possible liquidity removal)
  const rangeRatio = (high - low) / price
  if (rangeRatio > 0.08) {
    events.push({
      type:          'LARGE_REMOVE',
      severity:      'MEDIUM',
      description:   `Wide price range (${(rangeRatio*100).toFixed(1)}%) suggests liquidity thin — large swings possible`,
      volumeAnomaly: 0,
      impact:        'NEUTRAL',
    })
  }

  // 4. Default if no events
  if (events.length === 0) {
    events.push({
      type:          'NORMAL',
      severity:      'LOW',
      description:   'No significant liquidity events detected — normal market conditions',
      volumeAnomaly: 0,
      impact:        'NEUTRAL',
    })
  }

  // Overall impact — priority: PLU unlock > large volume > range
  const hasBearish = events.some(e => e.impact === 'BEARISH')
  const hasBullish = events.some(e => e.impact === 'BULLISH')
  const overallImpact: 'BULLISH' | 'BEARISH' | 'NEUTRAL' =
    hasBearish ? 'BEARISH' : hasBullish ? 'BULLISH' : 'NEUTRAL'

  // Launch risk score
  const launchRisk = Math.min(100,
    (hasUnlockSignal ? 40 : 0) +
    (volumeAnomaly > 100 ? 30 : volumeAnomaly > 50 ? 15 : 0) +
    (rangeRatio > 0.08 ? 20 : 0) +
    (pct < -5 ? 15 : 0)
  )

  const vote: AgentVote =
    overallImpact === 'BEARISH' ? 'SELL' :
    overallImpact === 'BULLISH' ? 'BUY' : 'HOLD'

  const agentSignal: AgentSignal = {
    agent:     'LiquidityIntelligence' as never,
    vote,
    confidence: Math.round(60 + (events[0].severity === 'HIGH' ? 20 : events[0].severity === 'MEDIUM' ? 10 : 0)),
    reason:    events[0].description,
    data:      { launchRisk, overallImpact, eventCount: events.length, volumeAnomaly },
    timestamp: Date.now(),
  }

  return { events, overallImpact, launchRisk, agentSignal }
}

// ============================================================
// UPDATED AGENT WEIGHTS (now 7 agents)
// ============================================================

export const AGENT_WEIGHTS_V2: Record<string, number> = {
  MarketPulse:            0.22,
  NewsSentiment:          0.18,
  OpportunityScanner:     0.15,
  RegimeClassifier:       0.18,   // High weight — regime context is critical
  CounterfactualEngine:   0.12,
  RiskScorer:             0.10,   // Acts as veto agent in extreme cases
  LiquidityIntelligence:  0.05,
}

// ============================================================
// HELPER: Format regime for display
// ============================================================

export function formatRegime(regime: MarketRegime): { label: string; color: string; emoji: string } {
  const map: Record<MarketRegime, { label: string; color: string; emoji: string }> = {
    CALM:           { label: 'Calm',           color: '#00ff88', emoji: '〜' },
    VOLATILE:       { label: 'Volatile',        color: '#ff6b35', emoji: '⚡' },
    TRENDING_UP:    { label: 'Trending Up',     color: '#00ff88', emoji: '↑' },
    TRENDING_DOWN:  { label: 'Trending Down',   color: '#ff4757', emoji: '↓' },
    MEAN_REVERTING: { label: 'Mean Reverting',  color: '#ffdd57', emoji: '↔' },
  }
  return map[regime] || map.CALM
}

export function formatRiskLevel(level: RiskScore['level']): { color: string; bg: string } {
  const map = {
    LOW:      { color: '#00ff88', bg: 'rgba(0,255,136,0.08)'  },
    MEDIUM:   { color: '#ffdd57', bg: 'rgba(255,221,87,0.08)' },
    HIGH:     { color: '#ff6b35', bg: 'rgba(255,107,53,0.08)' },
    CRITICAL: { color: '#ff4757', bg: 'rgba(255,71,87,0.08)'  },
  }
  return map[level] || map.LOW
}
