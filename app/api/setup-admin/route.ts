import { NextResponse } from 'next/server'

// One-off bootstrap is complete. Privileges must be managed through authenticated admin tools.
export async function GET() {
  return NextResponse.json({ error: 'Ten endpoint został wyłączony' }, { status: 410 })
}
