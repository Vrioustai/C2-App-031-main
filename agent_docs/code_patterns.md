# Code Patterns — TripNest AI

> Cập nhật: 2026-06-11 (Gen2). Pattern chat đã chuyển từ RAG thuần sang **AgentService** (agentic loop + tools).

## Backend (FastAPI)

### Streaming Chat Endpoint (thực tế hiện tại)
```python
# routers/chat.py — agent lấy từ app.state (khởi tạo 1 lần trong lifespan)
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from models.chat import ChatRequest

router = APIRouter()

@router.post("")
async def chat(request: Request, body: ChatRequest):
    agent = request.app.state.agent          # AgentService — init trong main.py lifespan

    async def generate():
        try:
            async for chunk in agent.stream(body.message, body.session_id):
                yield chunk
        except Exception as e:
            logger.error(f"[chat] stream error session={body.session_id}: {e}", exc_info=True)
            yield "\n\n[Lỗi hệ thống. Vui lòng thử lại.]"

    return StreamingResponse(generate(), media_type="text/plain; charset=utf-8")
```

### AgentService Pattern (Gen2 — core)
```python
# services/agent_service.py — các pattern chính:

# 1. Module-level caches (load 1 lần, không đọc file mỗi request)
_rooms_cache: list[dict] | None = None
_sessions: dict[str, list] = {}       # in-memory conversation history
_SESSION_TTL = 3 * 3600               # evict sau 3h idle

# 2. Agentic loop: Claude gọi tool → emit "[AGENT: <label>]" → chạy tool
#    → trả tool_result → Claude tiếp tục — lặp đến khi không còn tool_use
# 3. Tool results emit dạng ```json block để frontend parse (không render raw)
# 4. State machine theo tool đã gọi: discovery → filtering → comparison → decision → booking
# 5. A/B prompt variants: gán deterministic theo md5(session_id)
```

### RAG Service Pattern (vẫn dùng cho get_policy)
```python
# services/rag_service.py
class RAGService:
    def __init__(self):
        self.vectorstore = Chroma(persist_directory="./chroma_db")
        self.retriever = self.vectorstore.as_retriever(
            search_kwargs={"k": 5}
        )

    async def stream(self, message: str, session_id: str):
        # 1. Load conversation memory cho session này
        memory = get_memory(session_id)
        history = memory.load_memory_variables({}).get("chat_history", [])

        # 2. Retrieve relevant chunks (.invoke() thay vì deprecated get_relevant_documents)
        docs = self.retriever.invoke(message)
        context = "\n".join([d.page_content for d in docs])

        # 3. Build messages: system (cached) + history + user message mới
        claude_messages = []
        for msg in history:
            role = "user" if msg.type == "human" else "assistant"
            claude_messages.append({"role": role, "content": msg.content})
        claude_messages.append({
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT.format(context=context),
                    "cache_control": {"type": "ephemeral"}  # cache system+KB
                },
                {"type": "text", "text": message}
            ]
        })

        # 4. Stream từ Claude
        full_response = ""
        async with anthropic.messages.stream(
            model="claude-haiku-4-5-20251001",
            max_tokens=1024,
            messages=claude_messages
        ) as stream:
            async for text in stream.text_stream:
                full_response += text
                yield text

        # 5. Lưu turn vào memory sau khi stream xong
        memory.save_context({"input": message}, {"output": full_response})
```

### Pydantic Models
```python
# models/chat.py
from pydantic import BaseModel
from typing import Optional

class ChatRequest(BaseModel):
    message: str
    session_id: str

class UserNeeds(BaseModel):
    checkin: Optional[str] = None
    checkout: Optional[str] = None
    adults: int = 2
    children: int = 0
    budget: Optional[int] = None       # VND
    purpose: Optional[str] = None      # family/couple/friends/business

class MatchResult(BaseModel):
    room_id: str
    match_score: int                   # 0-100
    top_reasons: list[str]
```

### Error Handling
```python
# Luôn wrap external API calls
async def generate_qr(booking_id: str, amount: int) -> dict:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(VIETQR_URL, json=payload)
            response.raise_for_status()
            return response.json()
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="VietQR timeout")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=502, detail=f"VietQR error: {e}")
```

---

## Frontend (Next.js + TypeScript)

> Gen2: chat chính đi qua **FloatingChat widget** (toàn site) — expand sang `/chat` full page có persist history (localStorage). AppLayout 2-panel bên dưới vẫn dùng cho `/chat`.
> `MessageBubble.tsx` xử lý thêm: strip `[AGENT: ...]` thành step chips, strip JSON blocks (kể cả partial khi streaming) — xem `components/Chat/MessageBubble.tsx`.

### Responsive Layout — 2 Panel (Desktop) / 1 Column (Mobile)

```
Mobile/Tablet (<lg)      Desktop (≥lg)
──────────────           ──────────────────────────────
┌─────────────┐          ┌──────────────┬─────────────┐
│  Chat +     │          │  Chat (40%)  │ Content(60%)│
│  cards      │          │              │ Match Score │
│  inline     │          │  Conversation│ Comparison  │
│             │          │              │ VietQR      │
│  [Input]    │          │  [Input]     │ Booking     │
└─────────────┘          └──────────────┴─────────────┘
```

### AppLayout — Root Component
```typescript
// components/Layout/AppLayout.tsx
'use client'
import { useState } from 'react'
import { useChat } from 'ai/react'
import { ChatPanel } from './ChatPanel'
import { ContentPanel } from './ContentPanel'
import { getOrCreateSessionId } from '@/lib/session'
import { tryParseRoomData } from '@/lib/parse-room-data'
import type { ContentView } from '@/lib/types'

export function AppLayout() {
  const [contentView, setContentView] = useState<ContentView>(null)
  const sessionId = getOrCreateSessionId()   // UUID từ localStorage

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: '/api/chat',
    streamProtocol: 'text',
    body: { session_id: sessionId },          // pass mọi request
    onFinish: (message) => {
      const parsed = tryParseRoomData(message.content)
      if (parsed) setContentView(parsed)
    },
  })

  return (
    <div className="flex flex-col lg:flex-row h-dvh overflow-hidden">
      <div className="flex flex-col lg:w-2/5 lg:border-r border-gray-200 h-full">
        <ChatPanel
          messages={messages}
          input={input}
          isLoading={isLoading}
          onInputChange={handleInputChange}
          onSubmit={handleSubmit}
          contentView={contentView}   {/* mobile: render cards inline */}
        />
      </div>
      {/* Ẩn trên mobile, hiện 60% trên desktop */}
      <div className="hidden lg:flex lg:w-3/5 flex-col overflow-y-auto bg-gray-50">
        <ContentPanel view={contentView} />
      </div>
    </div>
  )
}
```

### ContentPanel — Desktop Right Side
```typescript
// components/Layout/ContentPanel.tsx
import type { ContentView } from '@/lib/types'

export function ContentPanel({ view }: { view: ContentView }) {
  if (!view) return <EmptyState />
  return (
    <div className="p-6">
      {view.type === 'match_scores' && <MatchScoreList rooms={view.rooms} />}
      {view.type === 'comparison'   && <CompareTable rooms={view.rooms} />}
      {view.type === 'booking_form' && <BookingForm room={view.room} />}
      {view.type === 'vietqr'       && <VietQRDisplay {...view} />}
    </div>
  )
}
```

### ContentView Type
```typescript
// lib/types.ts
export type ContentView =
  | { type: 'match_scores'; rooms: RoomWithScore[] }
  | { type: 'comparison';   rooms: RoomWithScore[] }
  | { type: 'booking_form'; room: Room }
  | { type: 'vietqr'; qrDataUrl: string; amount: number; bookingId: string }
  | null
```

### tryParseRoomData — Claude JSON → ContentView
```typescript
// lib/parse-room-data.ts
const JSON_BLOCK_RE = /```json\s*([\s\S]*?)```|(\{[\s\S]*"rooms"[\s\S]*\})/

export function tryParseRoomData(content: string): ContentView | null {
  const match = content.match(JSON_BLOCK_RE)
  if (!match) return null
  try {
    const raw = JSON.parse(match[1] ?? match[2])
    if (raw.rooms)          return { type: 'match_scores', rooms: raw.rooms }
    if (raw.comparison)     return { type: 'comparison',   rooms: raw.comparison }
    if (raw.booking_ready)  return { type: 'booking_form', room: raw.room }
  } catch { return null }
  return null
}
```

### Session ID — FE generate, lưu localStorage, pass mọi request
```typescript
// lib/session.ts
export function getOrCreateSessionId(): string {
  const key = 'tripnest_session_id'
  let id = localStorage.getItem(key)
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(key, id) }
  return id
}
```

```python
# backend/services/rag_service.py — session memory
from langchain.memory import ConversationBufferMemory

_sessions: dict[str, ConversationBufferMemory] = {}

def get_memory(session_id: str) -> ConversationBufferMemory:
    if session_id not in _sessions:
        _sessions[session_id] = ConversationBufferMemory(
            return_messages=True, memory_key="chat_history"
        )
    return _sessions[session_id]
```

### Match Score Card
```typescript
// components/RoomCard/MatchScoreCard.tsx
interface MatchScoreCardProps {
  room: Room
  score: number
  reasons: string[]
  onSelect: (roomId: string) => void
}

export function MatchScoreCard({ room, score, reasons, onSelect }: MatchScoreCardProps) {
  const scoreColor = score >= 85 ? 'text-green-600' : score >= 70 ? 'text-yellow-600' : 'text-orange-600'

  return (
    <div className="border rounded-xl p-4 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-lg">{room.name}</h3>
        <span className={`text-2xl font-bold ${scoreColor}`}>{score}%</span>
      </div>
      <p className="text-sm text-gray-500 mb-2">phù hợp với bạn</p>
      <ul className="text-sm space-y-1 mb-4">
        {reasons.map(r => <li key={r} className="flex items-center gap-1">✓ {r}</li>)}
      </ul>
      <div className="flex justify-between items-center">
        <span className="font-medium">{formatVND(room.price_per_night)}/đêm</span>
        <button
          onClick={() => onSelect(room.id)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
        >
          Chọn phòng này
        </button>
      </div>
    </div>
  )
}
```

### VietQR Display
```typescript
// components/Booking/VietQRDisplay.tsx
import Image from 'next/image'

interface VietQRDisplayProps {
  qrDataUrl: string
  amount: number
  bookingId: string
}

export function VietQRDisplay({ qrDataUrl, amount, bookingId }: VietQRDisplayProps) {
  return (
    <div className="text-center p-6 border rounded-xl">
      <h3 className="font-semibold mb-4">Thanh toán qua VietQR</h3>
      {/* next/image thay vì <img> để tránh Next.js warning và tối ưu load */}
      <Image src={qrDataUrl} alt="VietQR" width={192} height={192} className="mx-auto mb-4" unoptimized />
      <p className="text-2xl font-bold text-blue-700 mb-2">{formatVND(amount)}</p>
      <p className="text-sm text-gray-500 mb-4">Nội dung: TRIPNEST {bookingId}</p>
      <p className="text-xs text-gray-400">
        Mở app ngân hàng → Quét mã QR → Xác nhận thanh toán
      </p>
      <div className="mt-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800">
        ⏳ Chờ xác nhận thanh toán — chúng tôi sẽ gửi email xác nhận trong 15 phút
      </div>
    </div>
  )
}
```

---

## Conventions

- **API calls:** Luôn dùng `async/await`, không dùng `.then()`
- **Error messages:** Tiếng Việt cho user, English cho logs
- **VND formatting:** `Intl.NumberFormat('vi-VN', {style: 'currency', currency: 'VND'})`
- **Dates:** `YYYY-MM-DD` format cho API, hiển thị `DD/MM/YYYY` cho user
- **Branch naming:** `feature/ten-tinh-nang`, `fix/mo-ta-loi`
- **Commit message:** tiếng Anh, imperative: `add match score algorithm`
