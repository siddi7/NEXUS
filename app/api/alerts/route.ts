// app/api/alerts/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { fetchMarketData } from '@/lib/agents'
import { generatePredictiveAlerts } from '@/lib/predictive-alerts'

// Simple in-memory cache of previous price snapshots
const priceCache = new Map<string, { data: Awaited<ReturnType<typeof fetchMarketData>>; ts: number }>()

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const symbol = (searchParams.get('symbol') || 'BNB').toUpperCase()

  try {
    const current = await fetchMarketData(symbol)
    if (!current) return NextResponse.json({ alerts: [] })

    // Get previous snapshot if available (for volume comparison)
    const cached   = priceCache.get(symbol)
    const previous = cached && Date.now() - cached.ts < 600_000 ? cached.data : undefined

    // Update cache
    priceCache.set(symbol, { data: current, ts: Date.now() })

    const alerts = generatePredictiveAlerts(symbol, current, previous ?? undefined)

    return NextResponse.json({
      alerts,
      priceAtScan: current.price,
      timestamp:   Date.now(),
    })
  } catch (error) {
    return NextResponse.json({ alerts: [], error: String(error) })
  }
}
