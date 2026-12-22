'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Header from '@/components/Header'
import PriceTicker from '@/components/PriceTicker'
import AgentPanel from '@/components/AgentPanel'
import ConsensusPanel from '@/components/ConsensusPanel'
import MemoryPanel from '@/components/MemoryPanel'
import ChainLog from '@/components/ChainLog'
import SearchRecommend from '@/components/SearchRecommend'
import NewsPanel from '@/components/NewsPanel'
import ScenarioPanel from '@/components/ScenarioPanel'

export default function NexusDashboard() {
  const [activeAsset, setActiveAsset] = useState('BNB')
  const [analysisData, setAnalysisData] = useState<AnalysisResult | null>(null)
  const [prices, setPrices] = useState<PriceData[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [autoRun, setAutoRun] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [chainLog, setChainLog] = useState<ChainEntry[]>([])
  const [alertQueue, setAlertQueue] = useState<string[]>([])
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch prices on load and every 30s
  const fetchPrices = useCallback(async () => {
    try {
      const res = await fetch('/api/prices?symbols=BNB,BTC,ETH,SOL')
      const data = await res.json()
      if (data.prices) setPrices(data.prices)
    } catch {}
  }, [])

  // Run full NEXUS analysis
  const runAnalysis = useCallback(async (symbol = activeAsset) => {
    if (isAnalyzing) return
    setIsAnalyzing(true)
    try {
      const res = await fetch('/api/analyze', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ symbol }),
      })
      const data = await res.json()
      if (data.success) {
        setAnalysisData(data)
        setLastUpdate(new Date())

        // Add to chain log
        if (data.chainResult) {
          setChainLog(prev => [{
            id:         Date.now(),
            asset:      data.decision.asset,
            action:     data.decision.action,
            confidence: data.decision.confidence,
            txHash:     data.chainResult.txHash,
            timestamp:  new Date(),
          }, ...prev].slice(0, 10))
        }

        // Trigger alert if strong signal
        if (data.priceData?.source === 'live' && data.decision.confidence > 75) {
          const msg = `⚡ NEXUS: ${data.decision.action} signal on ${data.decision.asset} — ${data.decision.confidence}% confidence`
          setAlertQueue(prev => [msg, ...prev].slice(0, 5))
          triggerBrowserNotification(msg)
        }
      }
    } catch (e) {
      console.error('Analysis error:', e)
    } finally {
      setIsAnalyzing(false)
    }
  }, [activeAsset, isAnalyzing])

  // Auto-run every 60 seconds when enabled
  useEffect(() => {
    if (autoRun) {
      intervalRef.current = setInterval(() => runAnalysis(), 60_000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [autoRun, runAnalysis])

  // Initial load
  useEffect(() => {
    const initialFetch = setTimeout(fetchPrices, 0)
    const priceInterval = setInterval(fetchPrices, 30_000)
    return () => {
      clearTimeout(initialFetch)
      clearInterval(priceInterval)
    }
  }, [fetchPrices])

  // First analysis on load
  useEffect(() => {
    const initialAnalysis = setTimeout(() => runAnalysis('BNB'), 0)
    return () => clearTimeout(initialAnalysis)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="min-h-screen bg-terminal-bg grid-bg">
      {/* Top bar */}
      <Header
        activeAsset={activeAsset}
        setActiveAsset={setActiveAsset}
        runAnalysis={runAnalysis}
        isAnalyzing={isAnalyzing}
        autoRun={autoRun}
        setAutoRun={setAutoRun}
        lastUpdate={lastUpdate}
      />

      {/* Price ticker strip */}
      <PriceTicker prices={prices} />

      {/* Alert bar */}
      <AlertBar alerts={alertQueue} />

      {/* Main grid */}
      <div className="max-w-[1600px] mx-auto px-4 pb-8 pt-3">
        {/* Top row: Search + Agents + Consensus */}
        <div className="grid grid-cols-12 gap-3 mb-3">
          {/* Search */}
          <div className="col-span-12 lg:col-span-3">
            <SearchRecommend />
          </div>

          {/* Agent Panel */}
          <div className="col-span-12 lg:col-span-5">
            <AgentPanel
              signals={analysisData?.decision?.signals}
              isAnalyzing={isAnalyzing}
              activeAsset={activeAsset}
            />
          </div>

          {/* Consensus */}
          <div className="col-span-12 lg:col-span-4">
            <ConsensusPanel
              decision={analysisData?.decision}
              isAnalyzing={isAnalyzing}
            />
          </div>
        </div>

        {/* Bottom row: Scenarios + Memory + Chain + News */}
        <div className="grid grid-cols-12 gap-3">
          {/* Scenarios */}
          <div className="col-span-12 lg:col-span-3">
            <ScenarioPanel
              scenarios={analysisData?.decision?.scenarios}
              isAnalyzing={isAnalyzing}
            />
          </div>

          {/* Memory */}
          <div className="col-span-12 lg:col-span-3">
            <MemoryPanel />
          </div>

          {/* Chain Log */}
          <div className="col-span-12 lg:col-span-3">
            <ChainLog entries={chainLog} />
          </div>

          {/* News */}
          <div className="col-span-12 lg:col-span-3">
            <NewsPanel news={analysisData?.news} />
          </div>
        </div>
      </div>
    </main>
  )
}

// ── Alert Bar ──────────────────────────────────────────────

function AlertBar({ alerts }: { alerts: string[] }) {
  if (!alerts.length) return null
  return (
    <div className="bg-yellow-500/10 border-y border-yellow-500/30 px-4 py-2 overflow-hidden">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={alerts[0]}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="flex items-center gap-3"
        >
          <span className="status-dot yellow flex-shrink-0" />
          <span className="font-mono text-xs text-neon-yellow tracking-wide">{alerts[0]}</span>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// ── Browser Notifications ─────────────────────────────────

function triggerBrowserNotification(message: string) {
  if (typeof window === 'undefined') return
  if (!('Notification' in window)) return
  if (Notification.permission === 'granted') {
    new Notification('NEXUS Intelligence Alert', {
      body: message,
      icon: '/favicon.ico',
    })
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification('NEXUS Intelligence Alert', { body: message })
      }
    })
  }
}

// ── Types ─────────────────────────────────────────────────

interface PriceData {
  symbol: string
  source: 'live' | 'demo'
  price: number
  priceChangePercent: number
}

interface AnalysisResult {
  decision: {
    asset: string
    action: string
    confidence: number
    reason: string
    signals: AgentSignal[]
    scenarios: {
      bullish: { label: string; probability: number }
      bearish: { label: string; probability: number }
      neutral: { label: string; probability: number }
    }
  }
  news: NewsItem[]
  chainResult?: { txHash: string; decisionId: string }
}

interface AgentSignal {
  agent: string
  vote: string
  confidence: number
  reason: string
}

interface NewsItem {
  title: string
  url: string
  source: string
  created_at: string
}

interface ChainEntry {
  id: number
  asset: string
  action: string
  confidence: number
  txHash: string
  timestamp: Date
}
