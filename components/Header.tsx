'use client'

import { motion } from 'framer-motion'
import { Play, Pause, RefreshCw, Zap } from 'lucide-react'

const ASSETS = ['BNB', 'BTC', 'ETH', 'SOL']

interface HeaderProps {
  activeAsset: string
  setActiveAsset: (s: string) => void
  runAnalysis: (s?: string) => void
  isAnalyzing: boolean
  autoRun: boolean
  setAutoRun: (v: boolean) => void
  lastUpdate: Date | null
}

export default function Header({
  activeAsset, setActiveAsset, runAnalysis,
  isAnalyzing, autoRun, setAutoRun, lastUpdate
}: HeaderProps) {
  return (
    <header className="border-b border-terminal-border bg-terminal-surface/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-[1600px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="w-8 h-8 rounded border border-neon-green/40 flex items-center justify-center bg-neon-green/5">
            <span className="text-neon-green font-mono font-bold text-sm">N</span>
          </div>
          <div>
            <h1
              className="logo-glitch text-neon-green font-display font-bold text-lg leading-none tracking-wider"
              data-text="NEXUS"
            >
              NEXUS
            </h1>
            <p className="text-[9px] font-mono text-text-muted tracking-[0.2em] uppercase leading-none mt-0.5">
              AI Market Intelligence
            </p>
          </div>
        </div>

        {/* Asset selector */}
        <div className="flex items-center gap-1 bg-terminal-bg border border-terminal-border rounded p-1">
          {ASSETS.map(asset => (
            <button
              key={asset}
              onClick={() => {
                setActiveAsset(asset)
                runAnalysis(asset)
              }}
              className={`px-3 py-1 rounded font-mono text-xs font-semibold transition-all ${
                activeAsset === asset
                  ? 'bg-neon-green/15 text-neon-green border border-neon-green/30'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {asset}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Auto-run toggle */}
          <button
            onClick={() => setAutoRun(!autoRun)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded border font-mono text-xs transition-all ${
              autoRun
                ? 'bg-neon-green/10 border-neon-green/40 text-neon-green'
                : 'border-terminal-border text-text-muted hover:border-terminal-border-bright'
            }`}
          >
            {autoRun ? <Pause size={12} /> : <Play size={12} />}
            {autoRun ? 'AUTO ON' : 'AUTO'}
          </button>

          {/* Manual analyze */}
          <motion.button
            onClick={() => runAnalysis()}
            disabled={isAnalyzing}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-1.5 rounded bg-neon-green/10 border border-neon-green/40 text-neon-green font-mono text-xs font-semibold hover:bg-neon-green/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isAnalyzing ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                >
                  <RefreshCw size={12} />
                </motion.div>
                ANALYZING...
              </>
            ) : (
              <>
                <Zap size={12} />
                RUN NEXUS
              </>
            )}
          </motion.button>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2 flex-shrink-0 hidden md:flex">
          <span className={`status-dot ${isAnalyzing ? 'yellow' : 'green'}`} />
          <span className="font-mono text-[10px] text-text-muted">
            {isAnalyzing
              ? 'PROCESSING'
              : lastUpdate
                ? `UPDATED ${lastUpdate.toLocaleTimeString()}`
                : 'READY'}
          </span>
        </div>

        {/* BNB Chain badge */}
        <div className="hidden lg:flex items-center gap-1.5 bg-yellow-500/5 border border-yellow-500/20 rounded px-2 py-1 flex-shrink-0">
          <span className="text-[10px] font-mono text-yellow-400">⬡ BSC TESTNET</span>
        </div>
      </div>
    </header>
  )
}
