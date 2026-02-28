// app/api/prices/route.ts
// GET /api/prices?symbols=BNB,BTC,ETH,SOL

import { NextRequest, NextResponse } from 'next/server'
import { fetchMultiplePrices } from '@/lib/agents'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const symbolsParam = searchParams.get('symbols') || 'BNB,BTC,ETH,SOL'
  const symbols = symbolsParam.split(',').map(s => s.trim().toUpperCase()).slice(0, 8)

  try {
    const prices = await fetchMultiplePrices(symbols)
    return NextResponse.json({ prices, timestamp: Date.now() })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}