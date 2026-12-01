import { NextResponse } from 'next/server'

// Bulk deletion is intentionally unavailable over HTTP. Use reviewed maintenance tooling.
export async function GET() {
  return NextResponse.json({ error: 'Ten endpoint został wyłączony' }, { status: 410 })
}
