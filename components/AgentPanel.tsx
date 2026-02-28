'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Brain, Activity, Newspaper, Target } from 'lucide-react'

interface AgentSignal {
  agent: string
  vote: string
  confidence: number
  reason: string
}

interface AgentPanelProps {
  signals?: AgentSignal[]
  isAnalyzing: boolean
  activeAsset: string
}

const AGENT_META: Record<string, { icon: React.ReactNode; label: string; color: string; desc: string }> = {
  MarketPulse: {
    icon:  <Activity size={14} />,
    label: 'Market Pulse',
    color: 'cyan',
    desc:  'Price momentum & volume analysis',
  },
  NewsSentiment: {
    icon:  <Newspaper size={14} />,
    label: 'News Sentiment',
    color: 'purple',
    desc:  'AI-powered news analysis via Groq',
  },
  OpportunityScanner: {
    icon:  <Target size={14} />,
    label: 'Opportunity Scanner',
    color: 'orange',
    desc:  'Cross-signal divergence detection',
  },
}

export default function AgentPanel({ signals, isAnalyzing, activeAsset }: AgentPanelProps) {
  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Brain size={10} />
        AGENT COUNCIL — {activeAsset}
        <span className="ml-auto text-[10px] text-text-muted normal-case font-normal tracking-normal">
          {isAnalyzing ? 'DELIBERATING...' : signals ? `${signals.length} agents active` : 'Awaiting analysis'}
        </span>
      </div>

      <div className="p-3 space-y-2">
        {isAnalyzing ? (
          <AnalyzingState />
        ) : signals && signals.length > 0 ? (
          <AnimatePresence>
            {signals.map((sig, i) => (
              <AgentCard key={sig.agent} signal={sig} index={i} />
            ))}
          </AnimatePresence>
        ) : (
          <EmptyState />
        )}
      </div>

      {/* Vote tally */}
      {signals && signals.length > 0 && !isAnalyzing && (
        <VoteTally signals={signals} />
      )}
    </div>
  )
}

function AgentCard({ signal, index }: { signal: AgentSignal; index: number }) {
  const meta = AGENT_META[signal.agent] || {
    icon: <Brain size={14} />, label: signal.agent, color: 'green', desc: ''
  }

  const voteColor = {
    BUY:  'buy',
    SELL: 'sell',
    HOLD: 'hold',
    WAIT: 'wait',
  }[signal.vote] || 'hold'

  const colorMap: Record<string, string> = {
    cyan:   '#00e5ff',
    purple: '#bd93f9',
    orange: '#ff6b35',
    green:  '#00ff88',
  }
  const agentColor = colorMap[meta.color] || '#00ff88'

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.12 }}
      className="bg-terminal-bg rounded border border-terminal-border p-3 hover:border-terminal-border/80 transition-colors"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        {/* Agent info */}
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0"
            style={{ background: `${agentColor}15`, color: agentColor, border: `1px solid ${agentColor}30` }}
          >
            {meta.icon}
          </div>
          <div>
            <div className="font-mono text-xs font-semibold text-text-primary">{meta.label}</div>
            <div className="font-mono text-[10px] text-text-muted">{meta.desc}</div>
          </div>
        </div>

        {/* Vote chip */}
        <span className={`vote-chip ${voteColor} flex-shrink-0`}>
          {signal.vote}
        </span>
      </div>

      {/* Reason */}
      <p className="font-mono text-[11px] text-text-muted leading-relaxed mb-2 pl-9">
        {signal.reason}
      </p>

      {/* Confidence bar */}
      <div className="pl-9">
        <div className="flex items-center justify-between mb-1">
          <span className="font-mono text-[10px] text-text-muted">CONFIDENCE</span>
          <span className="font-mono text-[10px] font-bold" style={{ color: agentColor }}>
            {signal.confidence}%
          </span>
        </div>
        <div className="confidence-bar">
          <motion.div
            className="confidence-fill"
            style={{ background: agentColor, boxShadow: `0 0 8px ${agentColor}66` }}
            initial={{ width: 0 }}
            animate={{ width: `${signal.confidence}%` }}
            transition={{ delay: index * 0.12 + 0.3, duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>
    </motion.div>
  )
}

function VoteTally({ signals }: { signals: AgentSignal[] }) {
  const votes: Record<string, number> = {}
  signals.forEach(s => { votes[s.vote] = (votes[s.vote] || 0) + 1 })

  return (
    <div className="px-3 pb-3 pt-1 border-t border-terminal-border mt-1">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-mono text-[10px] text-text-muted">VOTE TALLY:</span>
        {Object.entries(votes).map(([vote, count]) => (
          <span key={vote} className={`vote-chip ${vote.toLowerCase()}`}>
            {vote} ×{count}
          </span>
        ))}
      </div>
    </div>
  )
}

function AnalyzingState() {
  const agents = ['Market Pulse', 'News Sentiment', 'Opportunity Scanner']
  return (
    <div className="space-y-2">
      {agents.map((name, i) => (
        <motion.div
          key={name}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.3 }}
          className="bg-terminal-bg rounded border border-terminal-border p-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded bg-neon-green/5 border border-neon-green/20 animate-pulse" />
            <div className="flex-1">
              <div className="font-mono text-xs text-text-muted mb-1">{name}</div>
              <div className="h-1.5 bg-terminal-muted rounded animate-pulse" />
            </div>
            <div className="font-mono text-[10px] text-neon-green">THINKING...</div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-3">
      <Brain size={24} className="text-text-dim" />
      <p className="font-mono text-xs text-text-muted text-center">
        Click RUN NEXUS to activate agents
      </p>
    </div>
  )
}
