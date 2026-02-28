'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { GitFork, TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface CounterfactualScenario {
  id:          number
  label:       string
  hypothesis:  string
  expectedPnL: number
  probability: number
  risks:       string[]
  verdict:     'FAVORABLE' | 'NEUTRAL' | 'UNFAVORABLE'
}

interface CounterfactualAnalysis {
  scenarios:      CounterfactualScenario[]
  bestScenario:   CounterfactualScenario
  worstScenario:  CounterfactualScenario
  recommendation: string
}

interface CounterfactualPanelProps {
  analysis?:   CounterfactualAnalysis
  isAnalyzing: boolean
}

const VERDICT_STYLE = {
  FAVORABLE:   { color: '#00ff88', bg: 'rgba(0,255,136,0.06)',  border: 'rgba(0,255,136,0.2)',  icon: TrendingUp },
  NEUTRAL:     { color: '#ffdd57', bg: 'rgba(255,221,87,0.06)', border: 'rgba(255,221,87,0.2)', icon: Minus },
  UNFAVORABLE: { color: '#ff4757', bg: 'rgba(255,71,87,0.06)',  border: 'rgba(255,71,87,0.2)',  icon: TrendingDown },
}

export default function CounterfactualPanel({ analysis, isAnalyzing }: CounterfactualPanelProps) {
  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <GitFork size={10} />
        COUNTERFACTUAL ENGINE
        <span className="ml-auto font-mono text-[10px] normal-case font-normal tracking-normal text-text-muted">
          Agent 5 of 7 · &ldquo;What-If?&rdquo;
        </span>
      </div>

      <div className="p-3">
        {/* Concept pill */}
        <div className="bg-purple-500/5 border border-purple-500/15 rounded p-2.5 mb-3">
          <p className="font-mono text-[10px] text-purple-400 italic">
            Before acting, NEXUS simulates alternate realities to validate each decision.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <LoadingState key="loading" />
          ) : analysis ? (
            <motion.div
              key="loaded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-2"
            >
              {analysis.scenarios.map((scenario, i) => {
                const style  = VERDICT_STYLE[scenario.verdict]
                const Icon   = style.icon
                const isBest = scenario.id === analysis.bestScenario.id

                return (
                  <motion.div
                    key={scenario.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="rounded border p-3"
                    style={{ background: style.bg, borderColor: style.border }}
                  >
                    {/* Header row */}
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <Icon size={12} style={{ color: style.color }} />
                        <span className="font-mono text-xs font-bold" style={{ color: style.color }}>
                          {scenario.label}
                        </span>
                        {isBest && (
                          <span
                            className="nexus-badge"
                            style={{
                              background: `${style.color}15`,
                              color:       style.color,
                              border:     `1px solid ${style.color}30`,
                              fontSize:   '8px',
                            }}
                          >
                            BEST
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <div
                          className="font-mono text-sm font-black"
                          style={{ color: style.color }}
                        >
                          {scenario.expectedPnL > 0 ? '+' : ''}{scenario.expectedPnL.toFixed(1)}%
                        </div>
                        <div className="font-mono text-[9px] text-text-muted">{scenario.probability}% likely</div>
                      </div>
                    </div>

                    {/* Hypothesis */}
                    <p className="font-mono text-[10px] text-text-muted mb-2 italic">
                      &ldquo;{scenario.hypothesis}&rdquo;
                    </p>

                    {/* Risks */}
                    <div className="space-y-0.5">
                      {scenario.risks.map((risk, ri) => (
                        <div key={ri} className="flex items-start gap-1.5">
                          <span className="font-mono text-[10px] text-text-dim mt-0.5">⚠</span>
                          <span className="font-mono text-[10px] text-text-muted">{risk}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )
              })}

              {/* Final recommendation */}
              <div className="bg-terminal-bg border border-neon-green/20 rounded p-3 mt-2">
                <div className="font-mono text-[10px] text-neon-green mb-1">NEXUS RECOMMENDS</div>
                <p className="font-mono text-[11px] text-text-primary leading-relaxed">
                  {analysis.recommendation}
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
    <div className="space-y-2">
      {['Aggressive Entry', 'Wait for Dip', 'Short Hedge'].map((label, i) => (
        <motion.div
          key={label}
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
          className="bg-terminal-bg border border-terminal-border rounded p-3"
        >
          <div className="flex justify-between mb-2">
            <span className="font-mono text-[11px] text-text-muted">{label}</span>
            <span className="font-mono text-xs text-text-dim">simulating...</span>
          </div>
          <div className="h-1 bg-terminal-muted rounded animate-pulse" />
        </motion.div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center py-8 gap-2">
      <GitFork size={20} className="text-text-dim" />
      <p className="font-mono text-[11px] text-text-muted text-center">
        Run analysis to simulate alternate scenarios
      </p>
    </div>
  )
}
