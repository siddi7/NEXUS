'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Droplets, AlertOctagon, Info } from 'lucide-react'

interface LiquidityEvent {
  type:          'PLU_UNLOCK' | 'LARGE_ADD' | 'LARGE_REMOVE' | 'LAUNCH_SIGNAL' | 'NORMAL'
  severity:      'HIGH' | 'MEDIUM' | 'LOW'
  description:   string
  volumeAnomaly: number
  impact:        'BULLISH' | 'BEARISH' | 'NEUTRAL'
}

interface LiquidityIntelligence {
  events:        LiquidityEvent[]
  overallImpact: 'BULLISH' | 'BEARISH' | 'NEUTRAL'
  launchRisk:    number
}

interface LiquidityPanelProps {
  intel?:      LiquidityIntelligence
  isAnalyzing: boolean
}

const EVENT_TYPE_META: Record<LiquidityEvent['type'], { label: string; icon: string; color: string }> = {
  PLU_UNLOCK:    { label: 'PLU Unlock Signal',      icon: '🔓', color: '#ff4757' },
  LARGE_ADD:     { label: 'Large Liquidity Add',    icon: '📈', color: '#00ff88' },
  LARGE_REMOVE:  { label: 'Large Liquidity Remove', icon: '📉', color: '#ff6b35' },
  LAUNCH_SIGNAL: { label: 'Token Launch Signal',    icon: '🚀', color: '#00e5ff' },
  NORMAL:        { label: 'Normal Conditions',      icon: '✓',  color: '#5a7a9a' },
}

const SEVERITY_COLOR: Record<LiquidityEvent['severity'], string> = {
  HIGH:   '#ff4757',
  MEDIUM: '#ffdd57',
  LOW:    '#5a7a9a',
}

const IMPACT_STYLE = {
  BULLISH: { color: '#00ff88', label: 'BULLISH IMPACT'  },
  BEARISH: { color: '#ff4757', label: 'BEARISH IMPACT'  },
  NEUTRAL: { color: '#5a7a9a', label: 'NEUTRAL IMPACT'  },
}

export default function LiquidityPanel({ intel, isAnalyzing }: LiquidityPanelProps) {
  const impactStyle = intel ? IMPACT_STYLE[intel.overallImpact] : null
  const riskColor   = intel
    ? intel.launchRisk > 70 ? '#ff4757'
    : intel.launchRisk > 40 ? '#ff6b35'
    : intel.launchRisk > 20 ? '#ffdd57'
    : '#00ff88'
    : '#00ff88'

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Droplets size={10} />
        LIQUIDITY INTELLIGENCE
        <span className="ml-auto font-mono text-[10px] normal-case font-normal tracking-normal text-text-muted">
          Agent 7 · PLU Monitor
        </span>
      </div>

      <div className="p-3">
        {/* Track badge — key differentiator for judges */}
        <div className="bg-cyan-500/5 border border-cyan-500/15 rounded p-2 mb-3">
          <div className="font-mono text-[10px] text-cyan-400 mb-0.5">TRACKS COVERED</div>
          <div className="flex gap-2">
            <span className="nexus-badge" style={{ background: 'rgba(0,229,255,0.1)', color: '#00e5ff', border: '1px solid rgba(0,229,255,0.2)' }}>
              Track 1.2 — AI Agent
            </span>
            <span className="nexus-badge" style={{ background: 'rgba(255,221,87,0.1)', color: '#ffdd57', border: '1px solid rgba(255,221,87,0.2)' }}>
              Track 2 — PLU/Launchpad
            </span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <LoadingState key="loading" />
          ) : intel && impactStyle ? (
            <motion.div
              key="loaded"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              {/* Overall impact + launch risk side by side */}
              <div className="grid grid-cols-2 gap-2">
                <div
                  className="rounded border p-3 text-center"
                  style={{
                    background: `${impactStyle.color}08`,
                    borderColor: `${impactStyle.color}25`,
                  }}
                >
                  <div className="font-mono text-[10px] text-text-muted mb-1">MARKET IMPACT</div>
                  <div
                    className="font-mono text-xs font-black"
                    style={{ color: impactStyle.color }}
                  >
                    {impactStyle.label.split(' ')[0]}
                  </div>
                </div>
                <div className="rounded border border-terminal-border bg-terminal-bg p-3 text-center">
                  <div className="font-mono text-[10px] text-text-muted mb-1">LAUNCH RISK</div>
                  <div
                    className="font-mono text-xl font-black"
                    style={{ color: riskColor }}
                  >
                    {intel.launchRisk}
                  </div>
                </div>
              </div>

              {/* Launch risk bar */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-mono text-[10px] text-text-muted">PLU / DUMP RISK METER</span>
                  <span className="font-mono text-[10px] font-bold" style={{ color: riskColor }}>
                    {intel.launchRisk < 20 ? 'SAFE' : intel.launchRisk < 40 ? 'CAUTION' : intel.launchRisk < 70 ? 'ELEVATED' : 'DANGER'}
                  </span>
                </div>
                <div className="confidence-bar h-2.5">
                  <motion.div
                    className="confidence-fill h-full"
                    style={{ background: `linear-gradient(90deg, #00ff88, ${riskColor})` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${intel.launchRisk}%` }}
                    transition={{ duration: 0.8 }}
                  />
                </div>
                <div className="flex justify-between mt-0.5">
                  <span className="font-mono text-[9px] text-text-dim">SAFE</span>
                  <span className="font-mono text-[9px] text-text-dim">DANGER</span>
                </div>
              </div>

              {/* Events list */}
              <div>
                <div className="font-mono text-[10px] text-text-muted mb-2 flex items-center gap-1">
                  <AlertOctagon size={10} /> DETECTED EVENTS ({intel.events.length})
                </div>
                <div className="space-y-1.5">
                  {intel.events.map((event, i) => {
                    const meta = EVENT_TYPE_META[event.type]
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-terminal-bg border border-terminal-border rounded p-2.5"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm">{meta.icon}</span>
                          <span className="font-mono text-[11px] font-semibold" style={{ color: meta.color }}>
                            {meta.label}
                          </span>
                          <span
                            className="ml-auto nexus-badge"
                            style={{
                              color:      SEVERITY_COLOR[event.severity],
                              background: `${SEVERITY_COLOR[event.severity]}15`,
                              border:     `1px solid ${SEVERITY_COLOR[event.severity]}30`,
                            }}
                          >
                            {event.severity}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-text-muted leading-relaxed">
                          {event.description}
                        </p>
                        {event.volumeAnomaly > 0 && (
                          <div className="font-mono text-[9px] text-text-dim mt-1">
                            Volume anomaly: +{event.volumeAnomaly.toFixed(0)}%
                          </div>
                        )}
                      </motion.div>
                    )
                  })}
                </div>
              </div>

              {/* Educational note for judges */}
              <div className="bg-terminal-bg border border-terminal-border rounded p-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <Info size={10} className="text-text-muted" />
                  <span className="font-mono text-[10px] text-text-muted">PLU CONTEXT</span>
                </div>
                <p className="font-mono text-[10px] text-text-dim leading-relaxed">
                  Progressive Liquidity Unlock events can cause sharp sell pressure when token holders receive newly unlocked tokens. NEXUS monitors for these signals and incorporates them into the consensus decision.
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
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="h-16 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
        <div className="h-16 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
      </div>
      <div className="h-4 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
      <div className="h-16 bg-terminal-bg border border-terminal-border rounded animate-pulse" />
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center py-8 gap-2">
      <Droplets size={20} className="text-text-dim" />
      <p className="font-mono text-[11px] text-text-muted text-center">
        Run analysis to scan for liquidity events
      </p>
    </div>
  )
}
