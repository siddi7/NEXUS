// ============================================================
// NEXUS — Agent Core
// Three specialized AI agents + Memory + Consensus Engine
// ============================================================

export type AgentVote = 'BUY' | 'SELL' | 'HOLD' | 'WAIT'
export type AgentName = 'MarketPulse' | 'NewsSentiment' | 'OpportunityScanner'

export interface AgentSignal {
  agent: AgentName
  vote: AgentVote
  confidence: number   // 0-100
  reason: string
  data: Record<string, unknown>
  timestamp: number
}

export interface MemoryEpisode {
  id: number
  summary: string
  dominantAction: AgentVote
  avgConfidence: number
  eventCount: number
  timestamp: number
  assets: string[]
}

export interface ConsensusDecision {
  asset: string
  action: AgentVote
  confidence: number
  reason: string
  signals: AgentSignal[]
  scenarios: {
    bullish:  { label: string; probability: number }
    bearish:  { label: string; probability: number }
    neutral:  { label: string; probability: number }
  }
  timestamp: number
}

// ============================================================
// AGENT 1: Market Pulse Agent
// Fetches live price data from Binance public API
// ============================================================

export interface PriceData {
  symbol: string
  source: 'live' | 'demo'
  price: number
  priceChange: number
  priceChangePercent: number
  volume: number
  high24h: number
  low24h: number
  quoteVolume: number
}

export async function fetchMarketData(symbol: string): Promise<PriceData | null> {
  try {
    const ticker = symbol.toUpperCase() + 'USDT'
    const res = await fetch(
      `https://api.binance.com/api/v3/ticker/24hr?symbol=${ticker}`,
      { next: { revalidate: 30 } }
    )
    if (!res.ok) throw new Error('Binance API error')
    const d = await res.json()
    return {
      symbol:             symbol.toUpperCase(),
      source:             'live',
      price:              parseFloat(d.lastPrice),
      priceChange:        parseFloat(d.priceChange),
      priceChangePercent: parseFloat(d.priceChangePercent),
      volume:             parseFloat(d.volume),
      high24h:            parseFloat(d.highPrice),
      low24h:             parseFloat(d.lowPrice),
      quoteVolume:        parseFloat(d.quoteVolume),
    }
  } catch {
    // Fallback mock data so demo never breaks
    return getMockPriceData(symbol)
  }
}

export async function fetchMultiplePrices(symbols: string[]): Promise<PriceData[]> {
  const results = await Promise.all(symbols.map(s => fetchMarketData(s)))
  return results.filter(Boolean) as PriceData[]
}

export async function fetchKlines(symbol: string, interval = '1h', limit = 48): Promise<number[][]> {
  try {
    const ticker = symbol.toUpperCase() + 'USDT'
    const res = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${ticker}&interval=${interval}&limit=${limit}`
    )
    if (!res.ok) throw new Error('Klines error')
    return await res.json()
  } catch {
    return generateMockKlines(limit)
  }
}

export function marketPulseAgent(data: PriceData): AgentSignal {
  const pct = data.priceChangePercent
  const isHighVolume = data.quoteVolume > 50_000_000

  let vote: AgentVote
  let confidence: number
  let reason: string

  if (pct > 3 && isHighVolume) {
    vote = 'BUY'; confidence = 78; reason = `Strong upward momentum +${pct.toFixed(1)}% with high volume`
  } else if (pct > 1) {
    vote = 'BUY'; confidence = 58; reason = `Mild positive trend +${pct.toFixed(1)}%`
  } else if (pct < -4 && isHighVolume) {
    vote = 'SELL'; confidence = 82; reason = `Heavy selling pressure ${pct.toFixed(1)}% on high volume`
  } else if (pct < -2) {
    vote = 'SELL'; confidence = 65; reason = `Downside momentum ${pct.toFixed(1)}%`
  } else if (pct < -0.5) {
    vote = 'WAIT'; confidence = 55; reason = `Slight weakness, awaiting confirmation`
  } else {
    vote = 'HOLD'; confidence = 52; reason = `Consolidation phase, neutral momentum`
  }

  return {
    agent: 'MarketPulse',
    vote,
    confidence,
    reason,
    data: { pct, price: data.price, volume: data.quoteVolume, high: data.high24h, low: data.low24h },
    timestamp: Date.now(),
  }
}

// ============================================================
// AGENT 2: News Sentiment Agent
// Fetches news from CryptoPanic, sends to Groq for analysis
// ============================================================

export interface NewsItem {
  title: string
  url: string
  source: string
  created_at: string
  votes?: { negative: number; positive: number }
}

export async function fetchCryptoNews(symbol: string): Promise<NewsItem[]> {
  try {
    const key = process.env.CRYPTOPANIC_API_KEY
    if (!key) throw new Error('No API key')
    const res = await fetch(
      `https://cryptopanic.com/api/v1/posts/?auth_token=${key}&currencies=${symbol}&public=true&kind=news&limit=10`
    )
    if (!res.ok) throw new Error('CryptoPanic error')
    const data = await res.json()
    return (data.results || []).slice(0, 8)
  } catch {
    return getMockNews(symbol)
  }
}

export async function newsSentimentAgent(symbol: string, news: NewsItem[]): Promise<AgentSignal> {
  const headlines = news.map(n => n.title).join('\n')

  try {
    const groqKey = process.env.GROQ_API_KEY
    if (!groqKey) throw new Error('No Groq key')

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3-70b-8192',
        max_tokens: 300,
        temperature: 0.3,
        messages: [{
          role: 'system',
          content: `You are a crypto market sentiment analyst. Analyze news headlines and return ONLY valid JSON, no other text.`,
        }, {
          role: 'user',
          content: `Analyze these ${symbol} news headlines and return JSON:
Headlines:
${headlines}

Return this exact JSON structure:
{
  "sentiment": "BULLISH" | "BEARISH" | "NEUTRAL",
  "confidence": <number 0-100>,
  "vote": "BUY" | "SELL" | "HOLD" | "WAIT",
  "reason": "<one sentence max 15 words explaining why>",
  "keyFactor": "<the single biggest factor driving sentiment>"
}`,
        }],
      }),
    })

    if (!response.ok) throw new Error('Groq API error')
    const result = await response.json()
    const content = result.choices[0]?.message?.content || '{}'
    const parsed = JSON.parse(content.replace(/```json|```/g, '').trim())

    return {
      agent: 'NewsSentiment',
      vote: parsed.vote || 'HOLD',
      confidence: parsed.confidence || 50,
      reason: parsed.reason || 'Mixed sentiment from recent news',
      data: { sentiment: parsed.sentiment, keyFactor: parsed.keyFactor, newsCount: news.length },
      timestamp: Date.now(),
    }
  } catch {
    // Fallback: simple keyword scoring
    return fallbackSentimentAgent(symbol, news)
  }
}

function fallbackSentimentAgent(symbol: string, news: NewsItem[]): AgentSignal {
  const bullishWords = ['surge', 'rally', 'gain', 'bullish', 'pump', 'rise', 'high', 'growth', 'adoption', 'launch']
  const bearishWords = ['crash', 'drop', 'fall', 'bearish', 'dump', 'plunge', 'ban', 'hack', 'fraud', 'fear']

  let score = 0
  const text = news.map(n => n.title.toLowerCase()).join(' ')
  bullishWords.forEach(w => { if (text.includes(w)) score++ })
  bearishWords.forEach(w => { if (text.includes(w)) score-- })

  const vote: AgentVote = score > 1 ? 'BUY' : score < -1 ? 'SELL' : 'HOLD'
  const confidence = Math.min(90, 50 + Math.abs(score) * 8)

  return {
    agent: 'NewsSentiment',
    vote,
    confidence,
    reason: score > 0 ? 'Predominantly positive news coverage' : score < 0 ? 'Predominantly negative news coverage' : 'Mixed news signals',
    data: { score, newsCount: news.length },
    timestamp: Date.now(),
  }
}

// ============================================================
// AGENT 3: Opportunity Scanner
// Cross-market gap detection logic
// ============================================================

export function opportunityScannerAgent(priceData: PriceData, newsSignal: AgentSignal): AgentSignal {
  const pct = priceData.priceChangePercent
  const newsConf = newsSignal.confidence
  const newsVote = newsSignal.vote

  // Detect divergence: price says one thing, news says another
  const priceBullish = pct > 1
  const priceBeairsh = pct < -1
  const newsBullish  = newsVote === 'BUY'
  const newsBearish  = newsVote === 'SELL'

  // Alignment = strong signal; Divergence = wait
  if (priceBullish && newsBullish) {
    const conf = Math.round((newsConf + 70) / 2)
    return {
      agent: 'OpportunityScanner',
      vote: 'BUY',
      confidence: conf,
      reason: 'Price momentum and news sentiment aligned bullish — high probability setup',
      data: { alignment: 'bullish', priceSignal: pct, newsConf },
      timestamp: Date.now(),
    }
  }

  if (priceBeairsh && newsBearish) {
    const conf = Math.round((newsConf + 65) / 2)
    return {
      agent: 'OpportunityScanner',
      vote: 'SELL',
      confidence: conf,
      reason: 'Bearish alignment across price action and sentiment — elevated risk',
      data: { alignment: 'bearish', priceSignal: pct, newsConf },
      timestamp: Date.now(),
    }
  }

  if ((priceBullish && newsBearish) || (priceBeairsh && newsBullish)) {
    return {
      agent: 'OpportunityScanner',
      vote: 'WAIT',
      confidence: 45,
      reason: 'Divergence detected between price action and sentiment — await resolution',
      data: { alignment: 'divergent', priceSignal: pct, newsConf },
      timestamp: Date.now(),
    }
  }

  return {
    agent: 'OpportunityScanner',
    vote: 'HOLD',
    confidence: 50,
    reason: 'No clear edge detected — neutral positioning recommended',
    data: { alignment: 'neutral', priceSignal: pct, newsConf },
    timestamp: Date.now(),
  }
}

// ============================================================
// MEMORY COMPRESSION ENGINE
// ============================================================

const RAW_BUFFER_LIMIT = 10 // Compress every 10 events
let episodeCounter = 0

// In-memory store (in production this would be Redis or a DB)
const rawEventBuffer:  AgentSignal[] = []
const episodeMemory:   MemoryEpisode[] = []

export function addToMemory(signal: AgentSignal): MemoryEpisode | null {
  rawEventBuffer.push(signal)

  if (rawEventBuffer.length >= RAW_BUFFER_LIMIT) {
    return compressMemory()
  }
  return null
}

function compressMemory(): MemoryEpisode {
  const events = rawEventBuffer.splice(0, RAW_BUFFER_LIMIT)

  const voteCounts: Record<string, number> = {}
  let totalConf = 0
  const assets = new Set<string>()

  events.forEach(e => {
    voteCounts[e.vote] = (voteCounts[e.vote] || 0) + 1
    totalConf += e.confidence
    if (e.data.symbol) assets.add(e.data.symbol as string)
  })

  const dominantAction = Object.entries(voteCounts)
    .sort(([,a],[,b]) => b - a)[0][0] as AgentVote

  const episode: MemoryEpisode = {
    id:              episodeCounter++,
    summary:         `${events.length} events compressed. Dominant signal: ${dominantAction}. Agents: ${[...new Set(events.map(e => e.agent))].join(', ')}`,
    dominantAction,
    avgConfidence:   Math.round(totalConf / events.length),
    eventCount:      events.length,
    timestamp:       Date.now(),
    assets:          [...assets],
  }

  episodeMemory.push(episode)
  if (episodeMemory.length > 20) episodeMemory.shift() // Keep last 20 episodes
  return episode
}

export function getMemoryState() {
  return {
    rawBufferSize:  rawEventBuffer.length,
    rawBufferLimit: RAW_BUFFER_LIMIT,
    episodeCount:   episodeMemory.length,
    episodes:       episodeMemory.slice(-5),  // Last 5 episodes
    bufferFill:     Math.round((rawEventBuffer.length / RAW_BUFFER_LIMIT) * 100),
  }
}

// ============================================================
// CONSENSUS ENGINE
// Multi-agent weighted voting → final decision
// ============================================================

const AGENT_WEIGHTS: Record<AgentName, number> = {
  MarketPulse:      0.40,
  NewsSentiment:    0.35,
  OpportunityScanner: 0.25,
}

export async function runConsensus(
  asset: string,
  signals: AgentSignal[]
): Promise<ConsensusDecision> {
  const voteScores: Record<string, number> = { BUY: 0, SELL: 0, HOLD: 0, WAIT: 0 }

  signals.forEach(sig => {
    const weight = AGENT_WEIGHTS[sig.agent] || 0.33
    voteScores[sig.vote] += (sig.confidence / 100) * weight * 100
  })

  const action = Object.entries(voteScores)
    .sort(([,a],[,b]) => b - a)[0][0] as AgentVote

  const totalWeight = signals.reduce((sum, s) => sum + (AGENT_WEIGHTS[s.agent] || 0.33), 0)
  const confidence  = Math.round(voteScores[action] / totalWeight)

  // Generate scenarios with Groq (or fallback)
  const scenarios = await generateScenarios(asset, signals, action, confidence)

  // Build reason from top signal
  const topSignal = signals.sort((a, b) => b.confidence - a.confidence)[0]

  return {
    asset,
    action,
    confidence: Math.min(95, Math.max(20, confidence)),
    reason:     topSignal.reason,
    signals,
    scenarios,
    timestamp:  Date.now(),
  }
}

async function generateScenarios(
  asset: string,
  signals: AgentSignal[],
  action: AgentVote,
  confidence: number
): Promise<ConsensusDecision['scenarios']> {
  try {
    const groqKey = process.env.GROQ_API_KEY
    if (!groqKey) throw new Error('No key')

    const signalSummary = signals.map(s => `${s.agent}: ${s.vote} (${s.confidence}%) — ${s.reason}`).join('\n')

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3-70b-8192',
        max_tokens: 250,
        temperature: 0.4,
        messages: [{
          role: 'user',
          content: `For ${asset} with current consensus action: ${action} (confidence: ${confidence}%), based on signals:
${signalSummary}

Return ONLY this JSON (no other text):
{
  "bullish": { "label": "<8 words max>", "probability": <number 0-100> },
  "bearish": { "label": "<8 words max>", "probability": <number 0-100> },
  "neutral": { "label": "<8 words max>", "probability": <number 0-100> }
}
Probabilities must sum to 100.`,
        }],
      }),
    })

    if (!res.ok) throw new Error('Groq error')
    const result = await res.json()
    const content = result.choices[0]?.message?.content || '{}'
    return JSON.parse(content.replace(/```json|```/g, '').trim())
  } catch {
    // Deterministic fallback based on action
    if (action === 'BUY') return {
      bullish: { label: 'Momentum continues, target reached',    probability: 58 },
      bearish: { label: 'Reversal on profit taking',             probability: 24 },
      neutral: { label: 'Consolidation before next move',        probability: 18 },
    }
    if (action === 'SELL') return {
      bullish: { label: 'Oversold bounce, temporary recovery',   probability: 22 },
      bearish: { label: 'Continued decline on weak demand',      probability: 55 },
      neutral: { label: 'Range-bound, sideways price action',    probability: 23 },
    }
    return {
      bullish: { label: 'Break above resistance on volume',      probability: 30 },
      bearish: { label: 'Support fails, downside continues',     probability: 30 },
      neutral: { label: 'Consolidation phase extends further',   probability: 40 },
    }
  }
}

// ============================================================
// RECOMMENDATION GENERATOR (Search feature)
// ============================================================

export async function generateRecommendation(symbol: string, priceData: PriceData, news: NewsItem[]): Promise<{
  verdict: string
  oneliner: string
  action: AgentVote
  confidence: number
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH'
}> {
  try {
    const groqKey = process.env.GROQ_API_KEY
    if (!groqKey) throw new Error('No key')

    const topNews = news.slice(0, 5).map(n => n.title).join('; ')

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3-70b-8192',
        max_tokens: 200,
        temperature: 0.3,
        messages: [{
          role: 'user',
          content: `${symbol} market data:
- Price: $${priceData.price.toFixed(2)}
- 24h change: ${priceData.priceChangePercent.toFixed(2)}%
- 24h high: $${priceData.high24h.toFixed(2)}, low: $${priceData.low24h.toFixed(2)}
- Recent news: ${topNews}

Return ONLY valid JSON:
{
  "verdict": "PROFITABLE" | "RISKY" | "NEUTRAL" | "AVOID",
  "oneliner": "<max 20 words explaining current situation and reason>",
  "action": "BUY" | "SELL" | "HOLD" | "WAIT",
  "confidence": <number 0-100>,
  "riskLevel": "LOW" | "MEDIUM" | "HIGH"
}`,
        }],
      }),
    })

    if (!res.ok) throw new Error('Groq error')
    const result = await res.json()
    const content = result.choices[0]?.message?.content || '{}'
    return JSON.parse(content.replace(/```json|```/g, '').trim())
  } catch {
    const pct = priceData.priceChangePercent
    return {
      verdict:    pct > 2 ? 'PROFITABLE' : pct < -3 ? 'AVOID' : 'NEUTRAL',
      oneliner:   pct > 2 ? `${symbol} gaining momentum, watch for continuation above current levels` :
                  pct < -3 ? `${symbol} under heavy pressure, risk elevated at current levels` :
                  `${symbol} consolidating, wait for clear directional signal`,
      action:     pct > 2 ? 'BUY' : pct < -3 ? 'SELL' : 'HOLD',
      confidence: Math.round(50 + Math.min(40, Math.abs(pct) * 5)),
      riskLevel:  Math.abs(pct) > 4 ? 'HIGH' : Math.abs(pct) > 2 ? 'MEDIUM' : 'LOW',
    }
  }
}

// ============================================================
// MOCK DATA (Fallbacks — ensures demo never crashes)
// ============================================================

function getMockPriceData(symbol: string): PriceData {
  const prices: Record<string, number> = {
    BNB: 420, BTC: 67500, ETH: 3200, SOL: 155
  }
  const base = prices[symbol.toUpperCase()] || 100
  const pct  = (Math.random() - 0.45) * 8

  return {
    symbol:             symbol.toUpperCase(),
    source:             'demo',
    price:              base * (1 + pct / 100),
    priceChange:        base * pct / 100,
    priceChangePercent: pct,
    volume:             1_000_000 + Math.random() * 10_000_000,
    high24h:            base * 1.04,
    low24h:             base * 0.96,
    quoteVolume:        base * (1_000_000 + Math.random() * 10_000_000),
  }
}

function getMockNews(symbol: string): NewsItem[] {
  const templates = [
    `${symbol} sees increased institutional interest amid market recovery`,
    `BNB Chain records highest daily transactions in Q1 2026`,
    `${symbol} technical analysis shows key support holding`,
    `Crypto markets react to global macro developments`,
    `${symbol} DeFi ecosystem expands with new protocol launches`,
  ]
  return templates.map((title, i) => ({
    title,
    url:        '#',
    source:     'CryptoPanic',
    created_at: new Date(Date.now() - i * 3600000).toISOString(),
  }))
}

function generateMockKlines(limit: number): number[][] {
  const klines: number[][] = []
  let price = 420
  const now = Date.now()
  for (let i = 0; i < limit; i++) {
    const open  = price
    const close = open * (1 + (Math.random() - 0.5) * 0.02)
    const high  = Math.max(open, close) * (1 + Math.random() * 0.01)
    const low   = Math.min(open, close) * (1 - Math.random() * 0.01)
    klines.push([now - (limit - i) * 3600000, open, high, low, close, 1000000])
    price = close
  }
  return klines
}
