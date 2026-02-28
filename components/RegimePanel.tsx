'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Compass } from 'lucide-react'
import type { MarketRegime } from '@/lib/agents-v2'

interface RegimeAnalysis {
  regime:       MarketRegime
  confidence:   number
  indicators:   Record<string, number | string>
  strategyHint: string
}

interface RegimePanelProps {
  analysis?:   RegimeAnalysis
  isAnalyzing: boolean
}

const REGIME_DISPLAY: Record<MarketRegime, {
  label:    string
  color:    string
  bg:       string
  border:   string
  emoji:    string
  desc:     string
}> = {
  CALM: {
    label:  'CALM',
    color:  '#00ff88',
    bg:     'rgba(0,255,136,0.06)',
    border: 'rgba(0,255,136,0.2)',
    emoji:  '〜',
    desc:   'Low volatility accumulation phase',
  },
  VOLATILE: {
    label:  'VOLATILE',
    color:  '#ff6b35',
    bg:     'rgba(255,107,53,0.06)',
    border: 'rgba(255,107,53,0.2)',
    emoji:  '⚡',
    desc:   'High volatility — reduce size',
  },
  TRENDING_UP: {
    label:  'TRENDING ↑',
    color:  '#00ff88',
    bg:     'rgba(0,255,136,0.06)',
    border: 'rgba(0,255,136,0.2)',
    emoji:  '↑',
    desc:   'Bullish momentum confirmed',
  },
  TRENDING_DOWN: {
    label:  'TRENDING ↓',
    color:  '#ff4757',
    bg:     'rgba(255,71,87,0.06)',
    border: 'rgba(255,71,87,0.2)',
    emoji:  '↓',
    desc:   'Bearish momentum — wait for base',
  },
  MEAN_REVERTING: {
    label:  'MEAN REV.',
    color:  '#ffdd57',
    bg:     'rgba(255,221,87,0.06)',
    border: 'rgba(255,221,87,0.2)',
    emoji:  '↔',
    desc:   'Range-bound — fade extremes',
  },
}

export default function RegimePanel({ analysis, isAnalyzing }: RegimePanelProps) {
  const meta = analysis ? REGIME_DISPLAY[analysis.regime] : null

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Compass size={10} />
        REGIME CLASSIFIER
        <span className="ml-auto font-mono text-[10px] normal-case font-normal tracking-normal text-text-muted">
          Agent 4 of 7
        </span>
      </div>

      <div className="p-3">
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <LoadingState key="loading" />
          ) : analysis && meta ? (
            <motion.div
              key={analysis.regime}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-3"
            >
              {/* Main regime display */}
              <div
                className="rounded-lg p-4 border text-center"
                style={{ background: meta.bg, borderColor: meta.border }}
              >
                <div className="text-3xl mb-1">{meta.emoji}</div>
                <div
                  className="font-display text-2xl font-black tracking-wider mb-1"
                  style={{ color: meta.color, textShadow: `0 0 20px ${meta.color}` }}
                >
                  {meta.label}
                </div>
                <div className="font-mono text-[11px] text-text-muted">{meta.desc}</div>
              </div>

              {/* Confidence */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-mono text-[10px] text-text-muted">CLASSIFIER CONFIDENCE</span>
                  <span className="font-mono text-[10px] font-bold" style={{ color: meta.color }}>
                    {analysis.confidence}%
                  </span>
                </div>
                <div className="confidence-bar">
                  <motion.div
                    className="confidence-fill"
                    style={{ background: meta.color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${analysis.confidence}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
              </div>

              {/* Indicators grid */}
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(analysis.indicators).slice(0, 4).map(([key, val]) => (
                  <div key={key} className="bg-terminal-bg border border-terminal-border rounded p-2">
                    <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide mb-0.5">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </div>
                    <div className="font-mono text-xs font-semibold text-text-primary">
                      {typeof val === 'number' ? val.toFixed(typeof val === 'number' && val > 10 ? 0 : 2) : val}
                      {key.toLowerCase().includes('risk') || key === 'volatility' || key === 'momentum' || key === 'rangePosition' ? '%' : ''}
                    </div>
                  </div>
                ))}
              </div>

              {/* Strategy hint */}
              <div className="bg-terminal-bg border border-terminal-border rounded p-2.5">
                <div className="font-mono text-[10px] text-text-muted mb-1">STRATEGY RECOMMENDATION</div>
                <p className="font-mono text-[11px] leading-relaxed" style={{ color: meta.color }}>
                  {analysis.strategyHint}
                </p>
              </div>
            </motion.div>
          ) : (
            <EmptyState key="empty" />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
      <div className="h-24 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
      <div className="h-4 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
      <div className="grid grid-cols-2 gap-1.5">
        {[0,1,2,3].map(i => (
          <div key={i} className="h-12 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
        ))}
      </div>
    </motion.div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center py-8 gap-2">
      <Compass size={20} className="text-text-dim" />
      <p className="font-mono text-[11px] text-text-muted text-center">
        Run analysis to classify market regime
      </p>
    </div>
  )
}
