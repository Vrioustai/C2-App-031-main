import { NextRequest } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

// Agent có thể chạy tới 5 lượt tool-call tuần tự (search + itinerary có web
// search + combo + weather) — 60s vẫn có thể bị cắt giữa stream. Fluid Compute
// cho phép tới 300s trên Hobby plan.
export const maxDuration = 300

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { messages, session_id } = body

  if (!messages?.length) {
    return new Response('messages bắt buộc', { status: 400 })
  }
  if (!session_id) {
    return new Response('session_id bắt buộc', { status: 400 })
  }

  const lastMessage = messages[messages.length - 1]

  let backendRes: Response
  try {
    backendRes = await fetch(`${BACKEND_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: lastMessage.content,
        session_id,
      }),
    })
  } catch {
    return new Response('Không thể kết nối backend', { status: 502 })
  }

  if (!backendRes.ok) {
    return new Response('Backend error', { status: backendRes.status })
  }

  if (!backendRes.body) {
    return new Response('Backend trả về response rỗng', { status: 502 })
  }

  // Proxy stream thẳng về FE — FastAPI trả text/plain
  return new Response(backendRes.body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
