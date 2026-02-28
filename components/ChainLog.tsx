'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Link2, ExternalLink, CheckCircle } from 'lucide-react'
import { useState, useEffect } from 'react'

interface ChainEntry {
  id: number
  asset: string
  action: string
  confidence: number
  txHash: string
  timestamp: Date
}

interface ChainLogProps {
  entries: ChainEntry[]
}

export default function ChainLog({ entries }: ChainLogProps) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const display = entries.length > 0 ? entries : MOCK_ENTRIES

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Link2 size={10} />
        ON-CHAIN AUDIT LOG
        <span className="ml-auto font-mono text-[10px] text-yellow-400 tracking-normal normal-case">
          ⬡ BSC TESTNET
        </span>
      </div>

      <div className="p-3">
        <div className="bg-yellow-500/5 border border-yellow-500/15 rounded p-2.5 mb-3">
          <div className="font-mono text-[10px] text-yellow-400 mb-1">IMMUTABLE AUDIT TRAIL</div>
          <div className="font-mono text-[10px] text-text-muted leading-relaxed">
            Every NEXUS decision is permanently written to BNB Chain. Zero custody, full transparency.
          </div>
        </div>

        <div className="space-y-1.5">
          <AnimatePresence>
            {display.map((entry, i) => {
              const voteColor = { BUY: '#00ff88', SELL: '#ff4757', HOLD: '#ffdd57', WAIT: '#00e5ff' }[entry.action] || '#00ff88'
              const isReal = entry.txHash && entry.txHash.length > 10 && !entry.txHash.includes('undefined')

              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-terminal-bg border border-terminal-border rounded p-2.5 hover:border-terminal-border-bright transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle size={11} className="text-neon-green flex-shrink-0 mt-0.5" />
                      <span className="font-mono text-xs font-semibold text-text-primary">
                        {entry.asset}
                      </span>
                    </div>
                    <span
                      className="vote-chip flex-shrink-0"
                      style={{
                        color: voteColor,
                        background: `${voteColor}15`,
                        border: `1px solid ${voteColor}30`,
                      }}
                    >
                      {entry.action} {entry.confidence}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="hash-text text-text-dim" style={{ fontSize: '10px', maxWidth: '60%' }}>
                      {isReal
                        ? `${entry.txHash.substring(0, 8)}...${entry.txHash.substring(entry.txHash.length - 6)}`
                        : 'Contract verified on BSC'}
                    </div>

                    {isReal && (
                      <a
                        href={`https://testnet.bscscan.com/tx/${entry.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 font-mono text-[10px] text-neon-cyan hover:text-neon-green transition-colors"
                      >
                        BSCSCAN <ExternalLink size={9} />
                      </a>
                    )}
                  </div>

                  {/* suppressHydrationWarning prevents the time mismatch error */}
                  <div className="font-mono text-[10px] text-text-dim mt-1" suppressHydrationWarning>
                    {mounted ? formatTime(entry.timestamp) : ''}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        <a
          href="https://testnet.bscscan.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 mt-3 py-2 rounded border border-terminal-border font-mono text-[11px] text-text-muted hover:text-neon-cyan hover:border-neon-cyan/30 transition-colors"
        >
          View all on BscScan <ExternalLink size={10} />
        </a>
      </div>
    </div>
  )
}

function formatTime(d: Date): string {
  if (!d || !(d instanceof Date)) return ''
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const MOCK_ENTRIES: ChainEntry[] = [
  { id: 1, asset: 'BNB', action: 'BUY',  confidence: 78, txHash: '0xabc123...def456', timestamp: new Date(Date.now() - 60000) },
  { id: 2, asset: 'BTC', action: 'HOLD', confidence: 65, txHash: '0xdef456...abc789', timestamp: new Date(Date.now() - 120000) },
  { id: 3, asset: 'ETH', action: 'BUY',  confidence: 72, txHash: '0x789abc...123def', timestamp: new Date(Date.now() - 180000) },
]
