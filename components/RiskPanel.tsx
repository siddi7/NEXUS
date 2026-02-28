'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Shield, AlertTriangle, CheckCircle } from 'lucide-react'

interface RiskComponents {
  volatilityRisk:    number
  liquidityRisk:     number
  sentimentRisk:     number
  regimeRisk:        number
  concentrationRisk: number
}

interface RiskScore {
  overall:     number
  components:  RiskComponents
  level:       'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  failureModes: string[]
  mitigations:  string[]
}

interface RiskPanelProps {
  riskScore?:  RiskScore
  isAnalyzing: boolean
}

const LEVEL_STYLE = {
  LOW:      { color: '#00ff88', bg: 'rgba(0,255,136,0.07)',  border: 'rgba(0,255,136,0.25)'  },
  MEDIUM:   { color: '#ffdd57', bg: 'rgba(255,221,87,0.07)', border: 'rgba(255,221,87,0.25)' },
  HIGH:     { color: '#ff6b35', bg: 'rgba(255,107,53,0.07)', border: 'rgba(255,107,53,0.25)' },
  CRITICAL: { color: '#ff4757', bg: 'rgba(255,71,87,0.07)',  border: 'rgba(255,71,87,0.25)'  },
}

const COMPONENT_LABELS: Record<keyof RiskComponents, string> = {
  volatilityRisk:    'Volatility',
  liquidityRisk:     'Liquidity',
  sentimentRisk:     'Sentiment',
  regimeRisk:        'Regime',
  concentrationRisk: 'Concentration',
}

export default function RiskPanel({ riskScore, isAnalyzing }: RiskPanelProps) {
  const style = riskScore ? LEVEL_STYLE[riskScore.level] : null

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Shield size={10} />
        RISK INTELLIGENCE
        <span className="ml-auto font-mono text-[10px] normal-case font-normal tracking-normal text-text-muted">
          Agent 6 of 7
        </span>
      </div>

      <div className="p-3">
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <LoadingState key="loading" />
          ) : riskScore && style ? (
            <motion.div
              key={riskScore.overall}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              {/* Overall score */}
              <div
                className="rounded-lg p-4 border text-center"
                style={{ background: style.bg, borderColor: style.border }}
              >
                <div className="font-mono text-[11px] text-text-muted mb-1">RISK SCORE</div>
                <div
                  className="font-display text-5xl font-black mb-1"
                  style={{ color: style.color, textShadow: `0 0 20px ${style.color}` }}
                >
                  {riskScore.overall}
                </div>
                <div
                  className="font-mono text-sm font-bold tracking-widest"
                  style={{ color: style.color }}
                >
                  {riskScore.level}
                </div>
                <div className="font-mono text-[10px] text-text-muted mt-1">out of 100</div>
              </div>

              {/* Component breakdown */}
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-text-muted mb-2">RISK COMPONENTS</div>
                {(Object.entries(riskScore.components) as [keyof RiskComponents, number][]).map(([key, val], i) => {
                  const compColor = val > 70 ? '#ff4757' : val > 45 ? '#ff6b35' : val > 25 ? '#ffdd57' : '#00ff88'
                  return (
                    <div key={key}>
                      <div className="flex justify-between mb-0.5">
                        <span className="font-mono text-[10px] text-text-muted">
                          {COMPONENT_LABELS[key]}
                        </span>
                        <span className="font-mono text-[10px] font-semibold" style={{ color: compColor }}>
                          {val}
                        </span>
                      </div>
                      <div className="confidence-bar h-1.5">
                        <motion.div
                          className="confidence-fill h-full"
                          style={{ background: compColor }}
                          initial={{ width: 0 }}
                          animate={{ width: `${val}%` }}
                          transition={{ delay: i * 0.08, duration: 0.6 }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Failure modes */}
              <div className="bg-red-500/5 border border-red-500/15 rounded p-2.5">
                <div className="flex items-center gap-1.5 mb-2">
                  <AlertTriangle size={11} className="text-neon-red" />
                  <span className="font-mono text-[10px] text-neon-red">FAILURE MODES</span>
                </div>
                <div className="space-y-1">
                  {riskScore.failureModes.map((fm, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="font-mono text-[10px] text-neon-red mt-0.5 flex-shrink-0">{i + 1}.</span>
                      <span className="font-mono text-[10px] text-text-muted leading-relaxed">{fm}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mitigations */}
              <div className="bg-green-500/5 border border-green-500/15 rounded p-2.5">
                <div className="flex items-center gap-1.5 mb-2">
                  <CheckCircle size={11} className="text-neon-green" />
                  <span className="font-mono text-[10px] text-neon-green">MITIGATIONS</span>
                </div>
                <div className="space-y-1">
                  {riskScore.mitigations.map((m, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <span className="font-mono text-[10px] text-neon-green mt-0.5 flex-shrink-0">✓</span>
                      <span className="font-mono text-[10px] text-text-muted leading-relaxed">{m}</span>
                    </div>
                  ))}
                </div>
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
    <div className="space-y-3">
      <div className="h-24 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
      <div className="space-y-1.5">
        {[0,1,2,3,4].map(i => (
          <div key={i} className="h-6 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
        ))}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center py-8 gap-2">
      <Shield size={20} className="text-text-dim" />
      <p className="font-mono text-[11px] text-text-muted text-center">
        Run analysis to score risk profile
      </p>
    </div>
  )
}
