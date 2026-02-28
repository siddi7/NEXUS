'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, Layers } from 'lucide-react'

interface MemoryState {
  rawBufferSize: number
  rawBufferLimit: number
  episodeCount: number
  episodes: Episode[]
  bufferFill: number
}

interface Episode {
  id: number
  summary: string
  dominantAction: string
  avgConfidence: number
  eventCount: number
  timestamp: number
}

export default function MemoryPanel() {
  const [memory, setMemory] = useState<MemoryState | null>(null)

  useEffect(() => {
    const fetchMemory = async () => {
      try {
        const res  = await fetch('/api/memory')
        const data = await res.json()
        if (data.memory) setMemory(data.memory)
      } catch {}
    }
    fetchMemory()
    const interval = setInterval(fetchMemory, 10_000)
    return () => clearInterval(interval)
  }, [])

  const fillColor = memory
    ? memory.bufferFill > 80 ? '#ff6b35'
    : memory.bufferFill > 50 ? '#ffdd57'
    : '#00ff88'
    : '#00ff88'

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Database size={10} />
        MEMORY COMPRESSION ENGINE
      </div>

      <div className="p-3">
        {/* Buffer fill gauge */}
        <div className="bg-terminal-bg rounded border border-terminal-border p-3 mb-3">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-[10px] text-text-muted">RAW EVENT BUFFER</span>
            <span className="font-mono text-xs font-bold" style={{ color: fillColor }}>
              {memory?.rawBufferSize || 0} / {memory?.rawBufferLimit || 10}
            </span>
          </div>
          <div className="confidence-bar h-3">
            <motion.div
              className="confidence-fill h-full"
              style={{ background: fillColor, boxShadow: `0 0 8px ${fillColor}66` }}
              animate={{ width: `${memory?.bufferFill || 0}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <div className="font-mono text-[10px] text-text-muted mt-1.5">
            {memory?.bufferFill === 100
              ? '⚡ Compressing now...'
              : `${10 - (memory?.rawBufferSize || 0)} events until compression`}
          </div>
        </div>

        {/* Episode count */}
        <div className="flex gap-2 mb-3">
          <div className="flex-1 bg-terminal-bg rounded border border-terminal-border p-2 text-center">
            <div className="font-mono text-lg font-bold text-neon-green">
              {memory?.episodeCount || 0}
            </div>
            <div className="font-mono text-[10px] text-text-muted">EPISODES</div>
          </div>
          <div className="flex-1 bg-terminal-bg rounded border border-terminal-border p-2 text-center">
            <div className="font-mono text-lg font-bold text-neon-cyan">
              {memory ? memory.episodeCount * 10 : 0}
            </div>
            <div className="font-mono text-[10px] text-text-muted">COMPRESSED</div>
          </div>
        </div>

        {/* Architecture explanation */}
        <div className="bg-neon-green/5 border border-neon-green/15 rounded p-2.5 mb-3">
          <div className="font-mono text-[10px] text-neon-green mb-1">HOW IT WORKS</div>
          <div className="font-mono text-[10px] text-text-muted leading-relaxed">
            Raw events → Episode Summary → Pattern Embedding<br/>
            Older events merge into abstractions, reducing memory cost while preserving strategic intelligence.
          </div>
        </div>

        {/* Recent episodes */}
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] text-text-muted mb-2 flex items-center gap-1">
            <Layers size={10} /> RECENT EPISODES
          </div>
          <AnimatePresence>
            {memory?.episodes.length ? (
              memory.episodes.slice().reverse().map(ep => (
                <motion.div
                  key={ep.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-terminal-bg border border-terminal-border rounded p-2"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] text-text-muted">EP-{ep.id.toString().padStart(3, '0')}</span>
                    <span className={`vote-chip ${ep.dominantAction.toLowerCase()}`} style={{ fontSize: '9px' }}>
                      {ep.dominantAction}
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-text-muted leading-relaxed">{ep.summary}</p>
                  <div className="font-mono text-[9px] text-text-dim mt-1">
                    {new Date(ep.timestamp).toLocaleTimeString()} · {ep.eventCount} events compressed
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="font-mono text-[10px] text-text-dim text-center py-3">
                No episodes yet — run NEXUS to generate memory
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
