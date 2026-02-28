// app/api/analyze/route.ts  (v2 — 7 agents)
import { NextRequest, NextResponse } from 'next/server'
import {
  fetchMarketData,
  fetchCryptoNews,
  marketPulseAgent,
  newsSentimentAgent,
  opportunityScannerAgent,
  addToMemory,
} from '@/lib/agents'
import {
  regimeClassifierAgent,
  counterfactualEngine,
  riskScorerAgent,
  liquidityIntelligenceAgent,
  AGENT_WEIGHTS_V2,
} from '@/lib/agents-v2'
import { writeDecisionToChain } from '@/lib/blockchain'

export async function POST(req: NextRequest) {
  try {
    const body   = await req.json()
    const symbol = (body.symbol || 'BNB').toUpperCase()

    // ── Step 1: Fetch all data in parallel ──────────────────
    const [priceData, news] = await Promise.all([
      fetchMarketData(symbol),
      fetchCryptoNews(symbol),
    ])

    if (!priceData) {
      return NextResponse.json({ error: 'Could not fetch market data' }, { status: 500 })
    }

    // ── Step 2: Run original 3 agents ───────────────────────
    const marketSignal = marketPulseAgent(priceData)
    const newsSignal   = await newsSentimentAgent(symbol, news)
    const oppSignal    = opportunityScannerAgent(priceData, newsSignal)

    // ── Step 3: Regime first — others depend on it ──────────
    const regimeAnalysis = regimeClassifierAgent(priceData)

    // ── Step 4: Run 3 new agents in parallel ────────────────
    const [counterfactual, riskScore, liquidityIntel] = await Promise.all([
      counterfactualEngine(symbol, priceData, regimeAnalysis.regime, marketSignal.vote),
      Promise.resolve(riskScorerAgent(priceData, regimeAnalysis.regime, newsSignal.confidence, marketSignal.confidence)),
      liquidityIntelligenceAgent(symbol, priceData, news),
    ])

    // ── Step 5: All 7 signals ────────────────────────────────
    const allSignals = [
      marketSignal,
      newsSignal,
      oppSignal,
      regimeAnalysis.agentSignal,
      counterfactual.agentSignal,
      riskScore.agentSignal,
      liquidityIntel.agentSignal,
    ]

    // ── Step 6: Memory ───────────────────────────────────────
    const newEpisode = addToMemory(marketSignal)

    // ── Step 7: Weighted consensus ───────────────────────────
    const decision = buildConsensus(symbol, allSignals)

    // ── Step 8: On-chain log ─────────────────────────────────
    const chainResult = await writeDecisionToChain(
      decision.asset,
      decision.action,
      decision.confidence,
      decision.reason.substring(0, 100)
    )

    return NextResponse.json({
      success:        true,
      decision,
      priceData,
      news:           news.slice(0, 6),
      chainResult,
      newEpisode:     newEpisode || null,
      timestamp:      Date.now(),
      regimeAnalysis,
      counterfactual,
      riskScore,
      liquidityIntel,
    })
  } catch (error) {
    console.error('NEXUS v2 analyze error:', error)
    return NextResponse.json(
      { error: 'Analysis failed', details: String(error) },
      { status: 500 }
    )
  }
}

function buildConsensus(asset: string, signals: { agent: string; vote: string; confidence: number; reason: string; data: Record<string, unknown>; timestamp: number }[]) {
  const voteScores: Record<string, number> = { BUY: 0, SELL: 0, HOLD: 0, WAIT: 0 }

  signals.forEach(sig => {
    const weight = AGENT_WEIGHTS_V2[sig.agent] || 0.14
    voteScores[sig.vote] = (voteScores[sig.vote] || 0) + (sig.confidence / 100) * weight * 100
  })

  const action = Object.entries(voteScores).sort(([, a], [, b]) => b - a)[0][0] as 'BUY' | 'SELL' | 'HOLD' | 'WAIT'
  const totalWeight = signals.reduce((s, sig) => s + (AGENT_WEIGHTS_V2[sig.agent] || 0.14), 0)
  const confidence  = Math.round(Math.min(95, Math.max(20, voteScores[action] / totalWeight)))
  const topSignal   = [...signals].sort((a, b) => b.confidence - a.confidence)[0]

  const bProb = action === 'BUY' ? 55 : 25
  const sProb = action === 'SELL' ? 55 : 25
  const nProb = 100 - bProb - sProb

  return {
    asset, action, confidence,
    reason:    topSignal.reason,
    signals,
    scenarios: {
      bullish: { label: 'Momentum continues to target',  probability: bProb },
      bearish: { label: 'Reversal on profit taking',      probability: sProb },
      neutral: { label: 'Sideways consolidation extends', probability: nProb },
    },
    timestamp: Date.now(),
  }
}