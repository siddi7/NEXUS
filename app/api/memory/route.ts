// app/api/memory/route.ts
// GET /api/memory — returns current memory state

import { NextResponse } from 'next/server'
import { getMemoryState } from '@/lib/agents'

export async function GET() {
  const memory = getMemoryState()
  return NextResponse.json({ memory, timestamp: Date.now() })
}