// app/api/recommend/route.ts
// GET /api/recommend?symbol=BNB

import { NextRequest, NextResponse } from 'next/server'
import { fetchMarketData, fetchCryptoNews, generateRecommendation } from '@/lib/agents'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const symbol = (searchParams.get('symbol') || 'BNB').toUpperCase()

  try {
    const [priceData, news] = await Promise.all([
      fetchMarketData(symbol),
      fetchCryptoNews(symbol),
    ])

    if (!priceData) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    }

    const recommendation = await generateRecommendation(symbol, priceData, news)

    return NextResponse.json({
      symbol,
      priceData,
      recommendation,
      newsCount: news.length,
      timestamp: Date.now(),
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}