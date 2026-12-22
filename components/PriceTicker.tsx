'use client'

import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface PriceData {
  symbol: string
  source?: 'live' | 'demo'
  price: number
  priceChangePercent: number
  high24h?: number
  low24h?: number
  quoteVolume?: number
}

interface PriceTickerProps {
  prices: PriceData[]
}

export default function PriceTicker({ prices }: PriceTickerProps) {
  const displayPrices = prices.length > 0 ? prices : MOCK_PRICES
  const hasDemoPrices = prices.length === 0 || prices.some((price) => price.source === 'demo')

  return (
    <div className="border-b border-terminal-border bg-terminal-bg/50 overflow-hidden">
      <div className="flex items-stretch">
        {/* LIVE label */}
        <div className="flex items-center gap-2 px-4 border-r border-terminal-border bg-neon-green/5 flex-shrink-0">
          <span className="status-dot green" />
          <span className="font-mono text-[10px] font-bold text-neon-green tracking-widest">
            {hasDemoPrices ? 'INCLUDES DEMO PRICES' : 'LIVE'}
          </span>
        </div>

        {/* Price cards */}
        <div className="flex overflow-x-auto no-scrollbar">
          {displayPrices.map(p => {
            const up   = p.priceChangePercent > 0
            const down = p.priceChangePercent < 0
            return (
              <motion.div
                key={p.symbol}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 px-5 py-2.5 border-r border-terminal-border hover:bg-white/[0.02] transition-colors cursor-default flex-shrink-0"
              >
                <div>
                  <div className="font-mono text-xs font-bold text-text-primary">
                    {p.symbol}{(prices.length === 0 || p.source === 'demo') && ' · Demo'}
                  </div>
                  <div className={`font-mono text-xs font-semibold ${up ? 'ticker-up' : down ? 'ticker-down' : 'ticker-flat'}`}>
                    ${formatPrice(p.price)}
                  </div>
                </div>
                <div className={`flex items-center gap-0.5 font-mono text-[11px] font-medium ${
                  up ? 'ticker-up' : down ? 'ticker-down' : 'ticker-flat'
                }`}>
                  {up ? <TrendingUp size={11} /> : down ? <TrendingDown size={11} /> : <Minus size={11} />}
                  {up ? '+' : ''}{p.priceChangePercent.toFixed(2)}%
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Volume info */}
        {displayPrices[0] && (
          <div className="ml-auto flex items-center px-4 flex-shrink-0 hidden lg:flex">
            <span className="font-mono text-[10px] text-text-muted">
              BNB VOL: ${formatVolume(displayPrices[0].quoteVolume || 0)}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function formatPrice(n: number): string {
  if (n >= 1000) return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  if (n >= 1)    return n.toFixed(2)
  return n.toFixed(4)
}

function formatVolume(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toFixed(0)
}

const MOCK_PRICES: PriceData[] = [
  { symbol: 'BNB', price: 420,    priceChangePercent:  2.4,  quoteVolume: 450_000_000 },
  { symbol: 'BTC', price: 67500,  priceChangePercent: -0.8 },
  { symbol: 'ETH', price: 3200,   priceChangePercent:  1.1 },
  { symbol: 'SOL', price: 155,    priceChangePercent:  3.2 },
]
