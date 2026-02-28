'use client'

import { motion } from 'framer-motion'
import { Newspaper, ExternalLink } from 'lucide-react'

interface NewsItem {
  title:      string
  url:        string
  source:     string
  created_at: string
}

interface NewsPanelProps {
  news?: NewsItem[]
}

export default function NewsPanel({ news }: NewsPanelProps) {
  const items = news && news.length > 0 ? news : MOCK_NEWS

  return (
    <div className="terminal-panel h-full">
      <div className="terminal-header">
        <Newspaper size={10} />
        MARKET INTELLIGENCE FEED
      </div>

      <div className="p-3 space-y-1.5">
        {items.slice(0, 6).map((item, i) => (
          <motion.a
            key={i}
            href={item.url !== '#' ? item.url : undefined}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="block bg-terminal-bg border border-terminal-border rounded p-2.5 hover:border-neon-cyan/30 transition-colors group cursor-pointer"
          >
            <div className="flex items-start gap-2">
              <div className="w-1 h-full min-h-[6px] bg-neon-cyan/30 rounded-full flex-shrink-0 mt-1 group-hover:bg-neon-cyan transition-colors" />
              <div className="flex-1 min-w-0">
                <p className="font-mono text-[11px] text-text-primary leading-relaxed line-clamp-2 group-hover:text-neon-cyan transition-colors">
                  {item.title}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-mono text-[9px] text-text-dim">
                    {formatNewsTime(item.created_at)}
                  </span>
                  {item.url !== '#' && (
                    <ExternalLink size={8} className="text-text-dim group-hover:text-neon-cyan transition-colors" />
                  )}
                </div>
              </div>
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  )
}

function formatNewsTime(iso: string): string {
  try {
    const d    = new Date(iso)
    const diff = Date.now() - d.getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 60)  return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24)   return `${hrs}h ago`
    return d.toLocaleDateString()
  } catch {
    return ''
  }
}

const MOCK_NEWS: NewsItem[] = [
  { title: 'BNB Chain records highest daily transactions in Q1 2026',      url: '#', source: 'CryptoPanic', created_at: new Date(Date.now() - 1800000).toISOString() },
  { title: 'YZi Labs announces expanded BNB ecosystem grants program',      url: '#', source: 'CryptoPanic', created_at: new Date(Date.now() - 3600000).toISOString() },
  { title: 'BNB prediction markets see 40% volume increase this week',     url: '#', source: 'CryptoPanic', created_at: new Date(Date.now() - 7200000).toISOString() },
  { title: 'AI-powered DeFi protocols gaining institutional traction',      url: '#', source: 'CryptoPanic', created_at: new Date(Date.now() - 10800000).toISOString() },
  { title: 'Crypto markets stable despite global macro uncertainty',        url: '#', source: 'CryptoPanic', created_at: new Date(Date.now() - 14400000).toISOString() },
  { title: 'BNB Chain DEX volumes surpass previous quarterly record',       url: '#', source: 'CryptoPanic', created_at: new Date(Date.now() - 18000000).toISOString() },
]
