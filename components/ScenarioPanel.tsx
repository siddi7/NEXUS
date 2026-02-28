'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { GitBranch } from 'lucide-react'

interface Scenarios {
  bullish: { label: string; probability: number }
  bearish: { label: string; probability: number }
  neutral: { label: string; probability: number }
}

interface ScenarioPanelProps {
  scenarios?: Scenarios
  isAnalyzing: boolean
}

export default function ScenarioPanel({ scenarios, isAnalyzing }: ScenarioPanelProps) {
  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <GitBranch size={10} />
        SIMULATION ENGINE
        <span className="ml-auto font-mono text-[10px] text-neon-purple tracking-normal normal-case font-normal">
          Monte Carlo
        </span>
      </div>

      <div className="p-3">
        <div className="bg-neon-purple/5 border border-purple-500/15 rounded p-2.5 mb-3">
          <div className="font-mono text-[10px] text-purple-400 mb-1">BEFORE ACTING, NEXUS ASKS:</div>
          <div className="font-mono text-[10px] text-text-muted italic">
            &ldquo;What happens if I&apos;m wrong?&rdquo;
          </div>
        </div>

        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <SimulatingState key="sim" />
          ) : scenarios ? (
            <ScenarioCards key="cards" scenarios={scenarios} />
          ) : (
            <EmptyState key="empty" />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function ScenarioCards({ scenarios }: { scenarios: Scenarios }) {
  const items = [
    {
      key:   'bullish',
      label: 'BULLISH',
      data:  scenarios.bullish,
      color: '#00ff88',
      bg:    'rgba(0,255,136,0.05)',
      border:'rgba(0,255,136,0.2)',
      icon:  '↑',
    },
    {
      key:   'neutral',
      label: 'NEUTRAL',
      data:  scenarios.neutral,
      color: '#00e5ff',
      bg:    'rgba(0,229,255,0.05)',
      border:'rgba(0,229,255,0.2)',
      icon:  '→',
    },
    {
      key:   'bearish',
      label: 'BEARISH',
      data:  scenarios.bearish,
      color: '#ff4757',
      bg:    'rgba(255,71,87,0.05)',
      border:'rgba(255,71,87,0.2)',
      icon:  '↓',
    },
  ]

  // Find dominant scenario
  const dominant = items.sort((a, b) => b.data.probability - a.data.probability)[0].key

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-2"
    >
      {items.map((item, i) => (
        <motion.div
          key={item.key}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1 }}
          className={`rounded p-3 border ${item.key === dominant ? 'ring-1' : ''}`}
          style={{
            background:  item.bg,
            borderColor: item.border,
            ...(item.key === dominant ? { '--tw-ring-color': item.color + '40' } as React.CSSProperties : {}),
          }}
        >
          <div className="flex items-start justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-base" style={{ color: item.color }}>{item.icon}</span>
              <span className="font-mono text-[11px] font-bold" style={{ color: item.color }}>
                {item.label}
              </span>
              {item.key === dominant && (
                <span className="nexus-badge" style={{ background: `${item.color}15`, color: item.color, border: `1px solid ${item.color}30`, fontSize: '8px' }}>
                  LIKELY
                </span>
              )}
            </div>
            <span className="font-mono text-sm font-black" style={{ color: item.color }}>
              {item.data.probability}%
            </span>
          </div>
          <p className="font-mono text-[10px] text-text-muted leading-relaxed">
            {item.data.label}
          </p>
          <div className="confidence-bar mt-2">
            <motion.div
              className="confidence-fill"
              style={{ background: item.color }}
              initial={{ width: 0 }}
              animate={{ width: `${item.data.probability}%` }}
              transition={{ delay: i * 0.1 + 0.3, duration: 0.8 }}
            />
          </div>
        </motion.div>
      ))}

      <div className="font-mono text-[10px] text-text-dim text-center pt-1">
        Probability-weighted scenario analysis
      </div>
    </motion.div>
  )
}

function SimulatingState() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-2"
    >
      {['BULLISH', 'NEUTRAL', 'BEARISH'].map((label, i) => (
        <motion.div
          key={label}
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
          className="bg-terminal-bg border border-terminal-border rounded p-3"
        >
          <div className="flex justify-between mb-2">
            <span className="font-mono text-[11px] text-text-muted">{label}</span>
            <span className="font-mono text-xs text-text-dim">—%</span>
          </div>
          <div className="h-1 bg-terminal-muted rounded animate-pulse" />
        </motion.div>
      ))}
    </motion.div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center py-6 gap-2">
      <GitBranch size={20} className="text-text-dim" />
      <p className="font-mono text-[11px] text-text-muted text-center">
        Run analysis to see<br/>scenario simulations
      </p>
    </div>
  )
}
