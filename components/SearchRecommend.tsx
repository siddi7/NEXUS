'use client'

import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, TrendingUp, TrendingDown, AlertTriangle, Loader } from 'lucide-react'

interface Recommendation {
  verdict:   'PROFITABLE' | 'RISKY' | 'NEUTRAL' | 'AVOID'
  oneliner:  string
  action:    string
  confidence: number
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH'
}

interface PriceData {
  symbol:             string
  source:             'live' | 'demo'
  price:              number
  priceChangePercent: number
  high24h:            number
  low24h:             number
}

interface SearchResult {
  symbol:         string
  priceData:      PriceData
  recommendation: Recommendation
  newsCount:      number
}

const POPULAR = ['BNB', 'BTC', 'ETH', 'SOL', 'ADA', 'DOT']

export default function SearchRecommend() {
  const [query,   setQuery]   = useState('')
  const [result,  setResult]  = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const search = async (symbol: string) => {
    if (!symbol.trim()) return
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const res  = await fetch(`/api/recommend?symbol=${symbol.trim().toUpperCase()}`)
      const data = await res.json()

      if (data.error) {
        setError(`Asset "${symbol}" not found`)
      } else {
        setResult(data)
      }
    } catch {
      setError('Connection error — retrying with cached data')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') search(query)
  }

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Search size={10} />
        ASSET INTELLIGENCE
      </div>

      <div className="p-3">
        {/* Search input */}
        <div className="relative mb-3">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            placeholder="BNB, BTC, ETH..."
            maxLength={10}
            className="nexus-input w-full px-3 py-2.5 rounded pr-20 text-sm"
          />
          <button
            onClick={() => search(query)}
            disabled={loading || !query.trim()}
            className="absolute right-1 top-1 bottom-1 px-3 rounded bg-neon-green/10 border border-neon-green/30 text-neon-green font-mono text-xs font-bold hover:bg-neon-green/20 disabled:opacity-40 transition-all"
          >
            {loading ? <Loader size={12} className="animate-spin" /> : 'SCAN'}
          </button>
        </div>

        {/* Quick select */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {POPULAR.map(s => (
            <button
              key={s}
              onClick={() => { setQuery(s); search(s) }}
              className="font-mono text-[10px] px-2 py-1 rounded border border-terminal-border text-text-muted hover:border-neon-green/40 hover:text-neon-green transition-all"
            >
              {s}
            </button>
          ))}
        </div>

        {/* Results */}
        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center py-6 gap-3"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                className="w-8 h-8 rounded-full border-2 border-neon-green/20 border-t-neon-green"
              />
              <span className="font-mono text-xs text-text-muted">Scanning {query}...</span>
            </motion.div>
          )}

          {error && !loading && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded"
            >
              <AlertTriangle size={14} className="text-neon-red flex-shrink-0" />
              <span className="font-mono text-xs text-neon-red">{error}</span>
            </motion.div>
          )}

          {result && !loading && (
            <SearchResultCard key={result.symbol} result={result} />
          )}

          {!result && !loading && !error && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-4"
            >
              <Search size={20} className="text-text-dim mx-auto mb-2" />
              <p className="font-mono text-[11px] text-text-muted">
                Search any crypto asset<br/>
                for AI-powered intelligence
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function SearchResultCard({ result }: { result: SearchResult }) {
  const { priceData: p, recommendation: r } = result

  const verdictStyles: Record<string, { color: string; bg: string; border: string }> = {
    PROFITABLE: { color: '#00ff88', bg: 'rgba(0,255,136,0.07)',  border: 'rgba(0,255,136,0.25)' },
    RISKY:      { color: '#ffdd57', bg: 'rgba(255,221,87,0.07)', border: 'rgba(255,221,87,0.25)' },
    NEUTRAL:    { color: '#00e5ff', bg: 'rgba(0,229,255,0.07)',  border: 'rgba(0,229,255,0.25)' },
    AVOID:      { color: '#ff4757', bg: 'rgba(255,71,87,0.07)',  border: 'rgba(255,71,87,0.25)' },
  }

  const riskColor = { LOW: '#00ff88', MEDIUM: '#ffdd57', HIGH: '#ff4757' }[r.riskLevel]
  const vstyle = verdictStyles[r.verdict] || verdictStyles.NEUTRAL
  const up = p.priceChangePercent > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-2"
    >
      {/* Price header */}
      <div className="bg-terminal-bg border border-terminal-border rounded p-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="font-display text-lg font-bold text-text-primary">{result.symbol}</div>
            {p.source === 'demo' && <div className="text-xs text-text-muted">Uses demo prices</div>}
            <div className="font-mono text-xl font-bold text-neon-green">
              ${p.price >= 1000
                ? p.price.toLocaleString('en-US', { maximumFractionDigits: 0 })
                : p.price.toFixed(2)}
            </div>
          </div>
          <div className={`flex items-center gap-1 font-mono text-sm font-semibold ${up ? 'ticker-up' : 'ticker-down'}`}>
            {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {up ? '+' : ''}{p.priceChangePercent.toFixed(2)}%
          </div>
        </div>
        <div className="flex gap-3 mt-2">
          <span className="font-mono text-[10px] text-text-muted">H: ${p.high24h.toFixed(p.high24h >= 100 ? 0 : 2)}</span>
          <span className="font-mono text-[10px] text-text-muted">L: ${p.low24h.toFixed(p.low24h >= 100 ? 0 : 2)}</span>
          <span className="font-mono text-[10px] text-text-muted">{result.newsCount} news items</span>
        </div>
      </div>

      {/* Verdict */}
      <div className="rounded p-3 border" style={{ background: vstyle.bg, borderColor: vstyle.border }}>
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[10px] text-text-muted">AI VERDICT</span>
          <span className="font-mono text-sm font-black" style={{ color: vstyle.color }}>
            {r.verdict}
          </span>
        </div>
        <p className="font-mono text-[11px] leading-relaxed" style={{ color: vstyle.color }}>
          {r.oneliner}
        </p>
      </div>

      {/* Action + Risk */}
      <div className="flex gap-2">
        <div className="flex-1 bg-terminal-bg border border-terminal-border rounded p-2 text-center">
          <div className="font-mono text-[10px] text-text-muted">ACTION</div>
          <div className={`font-mono text-sm font-bold vote-chip ${r.action.toLowerCase()} mx-auto mt-1`}>
            {r.action}
          </div>
        </div>
        <div className="flex-1 bg-terminal-bg border border-terminal-border rounded p-2 text-center">
          <div className="font-mono text-[10px] text-text-muted">RISK</div>
          <div className="font-mono text-sm font-bold mt-1" style={{ color: riskColor }}>
            {r.riskLevel}
          </div>
        </div>
        <div className="flex-1 bg-terminal-bg border border-terminal-border rounded p-2 text-center">
          <div className="font-mono text-[10px] text-text-muted">CONF.</div>
          <div className="font-mono text-sm font-bold text-neon-cyan mt-1">{r.confidence}%</div>
        </div>
      </div>
    </motion.div>
  )
}
