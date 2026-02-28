'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Cpu, TrendingUp, TrendingDown, Minus, Clock } from 'lucide-react'

interface Decision {
  asset: string
  action: string
  confidence: number
  reason: string
  timestamp?: number
}

interface ConsensusPanelProps {
  decision?: Decision
  isAnalyzing: boolean
}

const ACTION_STYLES: Record<string, { color: string; bg: string; border: string; Icon: React.ElementType }> = {
  BUY:  { color: '#00ff88', bg: 'rgba(0,255,136,0.07)',  border: 'rgba(0,255,136,0.3)',  Icon: TrendingUp },
  SELL: { color: '#ff4757', bg: 'rgba(255,71,87,0.07)',  border: 'rgba(255,71,87,0.3)',  Icon: TrendingDown },
  HOLD: { color: '#ffdd57', bg: 'rgba(255,221,87,0.07)', border: 'rgba(255,221,87,0.3)', Icon: Minus },
  WAIT: { color: '#00e5ff', bg: 'rgba(0,229,255,0.07)',  border: 'rgba(0,229,255,0.3)',  Icon: Minus },
}

export default function ConsensusPanel({ decision, isAnalyzing }: ConsensusPanelProps) {
  const style = decision ? (ACTION_STYLES[decision.action] || ACTION_STYLES.HOLD) : null

  return (
    <div className="terminal-panel h-full flex flex-col">
      <div className="terminal-header">
        <Cpu size={10} />
        NEXUS CONSENSUS
      </div>

      <div className="flex-1 p-4 flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <AnalyzingConsensus key="analyzing" />
          ) : decision && style ? (
            <motion.div
              key={`${decision.asset}-${decision.action}-${decision.timestamp}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col h-full gap-4"
            >
              {/* Action display */}
              <div
                className="rounded-lg p-4 flex flex-col items-center gap-2 border"
                style={{ background: style.bg, borderColor: style.border }}
              >
                <div className="font-mono text-[11px] text-text-muted tracking-widest">CONSENSUS ACTION</div>
                <div
                  className="font-display text-5xl font-black tracking-wide"
                  style={{ color: style.color, textShadow: `0 0 30px ${style.color}` }}
                >
                  {decision.action}
                </div>
                <div className="font-mono text-sm font-semibold" style={{ color: style.color }}>
                  {decision.asset}
                </div>
              </div>

              {/* Confidence */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-[10px] text-text-muted">CONSENSUS CONFIDENCE</span>
                  <span
                    className="font-mono text-lg font-bold"
                    style={{ color: style.color }}
                  >
                    {decision.confidence}%
                  </span>
                </div>
                <div className="confidence-bar h-2">
                  <motion.div
                    className="confidence-fill h-full"
                    style={{ background: `linear-gradient(90deg, ${style.color}88, ${style.color})`, boxShadow: `0 0 12px ${style.color}55` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${decision.confidence}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="font-mono text-[9px] text-text-dim">0%</span>
                  <span className="font-mono text-[9px] text-text-dim">100%</span>
                </div>
              </div>

              {/* Reason */}
              <div className="bg-terminal-bg rounded p-3 border border-terminal-border">
                <div className="font-mono text-[10px] text-text-muted mb-1">AI REASONING</div>
                <p className="font-mono text-xs text-text-primary leading-relaxed">
                  {decision.reason}
                </p>
              </div>

              {/* Timestamp */}
              {decision.timestamp && (
                <div className="flex items-center gap-1.5 mt-auto">
                  <Clock size={10} className="text-text-dim" />
                  <span className="font-mono text-[10px] text-text-dim">
                    {new Date(decision.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="ml-auto">
                    <OnChainBadge />
                  </span>
                </div>
              )}
            </motion.div>
          ) : (
            <EmptyConsensus key="empty" />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function AnalyzingConsensus() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center h-full gap-4 py-8"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
        className="w-14 h-14 rounded-full border-2 border-neon-green/20 border-t-neon-green"
      />
      <div className="text-center">
        <div className="font-mono text-xs text-neon-green mb-1">COMPUTING CONSENSUS</div>
        <div className="font-mono text-[10px] text-text-muted">Weighing agent signals...</div>
      </div>
      <div className="flex gap-1">
        {[0.1, 0.2, 0.3].map(d => (
          <motion.div
            key={d}
            animate={{ opacity: [0.2, 1, 0.2] }}
            transition={{ repeat: Infinity, duration: 1, delay: d }}
            className="w-1.5 h-1.5 rounded-full bg-neon-green"
          />
        ))}
      </div>
    </motion.div>
  )
}

function EmptyConsensus() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
      <Cpu size={28} className="text-text-dim" />
      <p className="font-mono text-xs text-text-muted text-center">
        Awaiting agent signals
      </p>
    </div>
  )
}

function OnChainBadge() {
  return (
    <span className="nexus-badge bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 flex items-center gap-1">
      ⬡ ON-CHAIN
    </span>
  )
}
