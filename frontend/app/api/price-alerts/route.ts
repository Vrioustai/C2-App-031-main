import { NextRequest, NextResponse } from 'next/server'

// Server-side only — use BACKEND_URL (same as chat route), not NEXT_PUBLIC_*
const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:8000'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const res = await fetch(`${BACKEND}/price-alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: 'Không thể kết nối backend' }, { status: 502 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get('email') ?? ''
    const res = await fetch(`${BACKEND}/price-alerts?email=${encodeURIComponent(email)}`)
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: 'Không thể kết nối backend' }, { status: 502 })
  }
}
