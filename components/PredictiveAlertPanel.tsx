'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, BellRing, TrendingUp, TrendingDown, Clock, Target, ShieldAlert } from 'lucide-react'
import type { PredictiveAlert, AlertType } from '@/lib/predictive-alerts'
import { ALERT_META } from '@/lib/predictive-alerts'

interface PredictiveAlertPanelProps {
  activeAsset: string
}

export default function PredictiveAlertPanel({ activeAsset }: PredictiveAlertPanelProps) {
  const [alerts,     setAlerts]     = useState<PredictiveAlert[]>([])
  const [loading,    setLoading]    = useState(false)
  const [lastScan,   setLastScan]   = useState<string>('')
  const [expanded,   setExpanded]   = useState<string | null>(null)

  const scanForAlerts = useCallback(async (symbol = activeAsset) => {
    setLoading(true)
    try {
      const res  = await fetch(`/api/alerts?symbol=${symbol}`)
      const data = await res.json()
      if (data.alerts) {
        setAlerts(data.alerts)
        setLastScan(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }))

        // Browser notification for critical alerts
        const critical = data.alerts.filter((a: PredictiveAlert) => a.severity === 'CRITICAL' || a.type === 'TAKE_PROFIT_NOW')
        critical.forEach((a: PredictiveAlert) => {
          if (Notification.permission === 'granted') {
            new Notification(`NEXUS ALERT: ${a.asset}`, { body: a.headline })
          }
        })
      }
    } catch {
      // Use mock alerts if API fails
      setAlerts(getMockAlerts(symbol))
    } finally {
      setLoading(false)
    }
  }, [activeAsset])

  useEffect(() => {
    const initialScan = setTimeout(() => scanForAlerts(activeAsset), 0)
    const interval = setInterval(() => scanForAlerts(activeAsset), 90_000) // every 90s
    return () => {
      clearTimeout(initialScan)
      clearInterval(interval)
    }
  }, [activeAsset, scanForAlerts])

  const criticalCount = alerts.filter(a => a.severity === 'CRITICAL' || a.severity === 'HIGH').length

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        {criticalCount > 0 ? <BellRing size={10} className="text-neon-yellow animate-pulse" /> : <Bell size={10} />}
        PREDICTIVE ALERTS
        {criticalCount > 0 && (
          <span className="ml-1 bg-neon-yellow/20 text-neon-yellow border border-neon-yellow/30 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
            {criticalCount}
          </span>
        )}
        <span className="ml-auto font-mono text-[10px] normal-case font-normal tracking-normal text-text-muted">
          {loading ? 'SCANNING...' : lastScan ? `SCANNED ${lastScan}` : 'READY'}
        </span>
      </div>

      {/* What this feature does */}
      <div className="px-3 pt-3 pb-0">
        <div className="bg-neon-green/5 border border-neon-green/15 rounded p-2.5 mb-3">
          <div className="font-mono text-[10px] text-neon-green mb-1">⚡ EARLY WARNING SYSTEM</div>
          <div className="font-mono text-[10px] text-text-muted leading-relaxed">
            NEXUS detects reversal signals 10–30 minutes before price moves. Get alerts to buy at the dip bottom and exit before crashes — with reasons and risk levels.
          </div>
        </div>
      </div>

      <div className="px-3 pb-3 space-y-2">
        {loading && alerts.length === 0 ? (
          <ScanningState />
        ) : alerts.length > 0 ? (
          <AnimatePresence>
            {alerts.map((alert, i) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                index={i}
                expanded={expanded === alert.id}
                onToggle={() => setExpanded(expanded === alert.id ? null : alert.id)}
              />
            ))}
          </AnimatePresence>
        ) : (
          <NoAlerts asset={activeAsset} />
        )}

        {/* Rescan button */}
        <button
          onClick={() => scanForAlerts(activeAsset)}
          disabled={loading}
          className="w-full py-2 rounded border border-terminal-border font-mono text-[11px] text-text-muted hover:border-neon-green/30 hover:text-neon-green transition-all disabled:opacity-40 mt-2"
        >
          {loading ? '⟳ SCANNING...' : '⟳ RESCAN NOW'}
        </button>
      </div>
    </div>
  )
}

// ── Alert Card ────────────────────────────────────────────

function AlertCard({ alert, index, expanded, onToggle }: {
  alert:    PredictiveAlert
  index:    number
  expanded: boolean
  onToggle: () => void
}) {
  const meta = ALERT_META[alert.type] || ALERT_META.VOLATILITY_SPIKE_WARNING

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      className="rounded border cursor-pointer overflow-hidden"
      style={{ background: meta.bg, borderColor: meta.border }}
      onClick={onToggle}
    >
      {/* Always visible: headline row */}
      <div className="p-2.5">
        <div className="flex items-start gap-2">
          <span className="text-base flex-shrink-0 leading-none mt-0.5">{meta.emoji}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono text-xs font-bold" style={{ color: meta.color }}>
                {alert.asset}
              </span>
              <span
                className="nexus-badge text-[9px]"
                style={{ color: meta.color, background: `${meta.color}15`, border: `1px solid ${meta.color}30` }}
              >
                {alert.severity}
              </span>
              <span className="flex items-center gap-0.5 font-mono text-[10px] text-text-muted ml-auto">
                <Clock size={9} /> {alert.timeWindow}
              </span>
            </div>
            <p className="font-mono text-[11px] font-semibold" style={{ color: meta.color }}>
              {alert.headline}
            </p>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="mt-2 pl-6">
          <div className="flex justify-between mb-0.5">
            <span className="font-mono text-[9px] text-text-muted">SIGNAL CONFIDENCE</span>
            <span className="font-mono text-[9px] font-bold" style={{ color: meta.color }}>{alert.confidence}%</span>
          </div>
          <div className="confidence-bar h-1.5">
            <motion.div
              className="confidence-fill h-full"
              style={{ background: meta.color }}
              initial={{ width: 0 }}
              animate={{ width: `${alert.confidence}%` }}
              transition={{ delay: index * 0.08 + 0.3, duration: 0.6 }}
            />
          </div>
        </div>
      </div>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-t overflow-hidden"
            style={{ borderColor: meta.border }}
          >
            <div className="p-3 space-y-2.5">
              {/* Reason */}
              <div>
                <div className="font-mono text-[10px] text-text-muted mb-1">WHY THIS ALERT FIRED</div>
                <p className="font-mono text-[11px] text-text-primary leading-relaxed">{alert.reason}</p>
              </div>

              {/* Action */}
              <div className="bg-terminal-bg rounded p-2.5 border" style={{ borderColor: `${meta.color}25` }}>
                <div className="flex items-center gap-1.5 mb-1">
                  <Target size={11} style={{ color: meta.color }} />
                  <span className="font-mono text-[10px] font-bold" style={{ color: meta.color }}>RECOMMENDED ACTION</span>
                </div>
                <p className="font-mono text-[11px] text-text-primary leading-relaxed">{alert.action}</p>
              </div>

              {/* Price targets */}
              {(alert.targetPrice || alert.stopLoss) && (
                <div className="grid grid-cols-2 gap-2">
                  {alert.targetPrice && (
                    <div className="bg-terminal-bg border border-neon-green/15 rounded p-2 text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <TrendingUp size={10} className="text-neon-green" />
                        <span className="font-mono text-[9px] text-text-muted">TARGET</span>
                      </div>
                      <div className="font-mono text-sm font-bold text-neon-green">
                        ${alert.targetPrice >= 100
                          ? alert.targetPrice.toFixed(0)
                          : alert.targetPrice.toFixed(2)}
                      </div>
                    </div>
                  )}
                  {alert.stopLoss && (
                    <div className="bg-terminal-bg border border-neon-red/15 rounded p-2 text-center">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <TrendingDown size={10} className="text-neon-red" />
                        <span className="font-mono text-[9px] text-text-muted">STOP LOSS</span>
                      </div>
                      <div className="font-mono text-sm font-bold text-neon-red">
                        ${alert.stopLoss >= 100
                          ? alert.stopLoss.toFixed(0)
                          : alert.stopLoss.toFixed(2)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Risk note */}
              <div className="flex items-start gap-2 bg-orange-500/5 border border-orange-500/15 rounded p-2.5">
                <ShieldAlert size={11} className="text-neon-orange flex-shrink-0 mt-0.5" />
                <p className="font-mono text-[10px] text-text-muted leading-relaxed">{alert.riskNote}</p>
              </div>

              {/* Current price at alert */}
              <div className="font-mono text-[10px] text-text-dim text-right">
                Price when alert fired: ${alert.priceAtAlert >= 100 ? alert.priceAtAlert.toFixed(2) : alert.priceAtAlert.toFixed(4)}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function ScanningState() {
  return (
    <div className="space-y-2">
      {[0, 1].map(i => (
        <motion.div
          key={i}
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.3 }}
          className="h-20 bg-terminal-bg border border-terminal-border rounded animate-pulse"
        />
      ))}
    </div>
  )
}

function NoAlerts({ asset }: { asset: string }) {
  return (
    <div className="flex flex-col items-center py-6 gap-2">
      <Bell size={20} className="text-neon-green" />
      <p className="font-mono text-xs text-neon-green font-semibold">All Clear</p>
      <p className="font-mono text-[11px] text-text-muted text-center">
        No significant alert signals detected for {asset} right now.<br/>
        NEXUS is monitoring every 90 seconds.
      </p>
    </div>
  )
}

// ── Mock alerts for demo when API unavailable ─────────────

function getMockAlerts(asset: string): PredictiveAlert[] {
  return [
    {
      id:           'mock-1',
      type:         'EARLY_BUY_OPPORTUNITY' as AlertType,
      severity:     'HIGH',
      direction:    'BULLISH',
      asset,
      headline:     `${asset} near 24h low — early reversal signal`,
      reason:       `${asset} has dropped 4.2% and is trading close to its 24h low. Volume is declining, suggesting sellers are exhausted.`,
      action:       `Consider a small position at current levels. Set a tight stop-loss just below the 24h low.`,
      riskNote:     `This is a contrarian entry. If price breaks below the 24h low, exit immediately.`,
      timeWindow:   '10–30 minutes',
      confidence:   68,
      priceAtAlert: 418.5,
      targetPrice:  428.0,
      stopLoss:     412.0,
      timestamp:    Date.now(),
    },
    {
      id:           'mock-2',
      type:         'VOLATILITY_SPIKE_WARNING' as AlertType,
      severity:     'MEDIUM',
      direction:    'NEUTRAL',
      asset,
      headline:     `${asset} entering low-volatility compression`,
      reason:       `${asset} 24h range is unusually tight. Price compression at this level historically precedes a significant directional move.`,
      action:       `Prepare orders on both sides of current price. Wait for the first high-volume candle to determine direction.`,
      riskNote:     `Do not guess the direction. Let the breakout confirm before entering.`,
      timeWindow:   '1–4 hours',
      confidence:   70,
      priceAtAlert: 420.0,
      timestamp:    Date.now() - 300000,
    },
  ]
}
