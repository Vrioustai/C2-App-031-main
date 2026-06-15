# Technical Design: TripNest AI — MVP
> Version: 1.0 | Date: 2026-06-04 | Stack: Next.js + FastAPI + Claude + RAG + VietQR

> ⚠️ **TÀI LIỆU LỊCH SỬ (cập nhật 2026-06-11):** Thiết kế MVP này đã được implement và mở rộng đáng kể (Gen2).
> Khác biệt chính so với thiết kế gốc: RAG thuần → **AgentService 11 tools**; 3 routers → 9 routers;
> thêm floating chat widget, marketing site, price alerts, scheduler. Kiến trúc hiện tại: xem **`Architecture-Current.md`**

---

## 1. KIẾN TRÚC TỔNG QUAN

```
┌─────────────────────────────────────────────────────────┐
│           USER (Mobile / Tablet / Desktop Browser)       │
└─────────────────────┬───────────────────────────────────┘
                      │ HTTPS
┌─────────────────────▼───────────────────────────────────┐
│              NEXT.JS 14 FRONTEND (Vercel)                │
│  • Chat UI với streaming   • Match Score display         │
│  • Room comparison cards   • VietQR display              │
│  • Booking form            • Confirmation page           │
└─────────────────────┬───────────────────────────────────┘
                      │ REST API / SSE streaming
┌─────────────────────▼───────────────────────────────────┐
│              FASTAPI BACKEND (Fly.io)                    │
│                                                          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │  Chat API   │  │ Booking API  │  │  Payment API   │  │
│  │  /chat      │  │ /bookings    │  │  /vietqr       │  │
│  └──────┬──────┘  └──────┬───────┘  └───────┬────────┘  │
│         │                │                   │           │
│  ┌──────▼──────────────────────────────────────────────┐ │
│  │              RAG ORCHESTRATION LAYER                 │ │
│  │  LangChain • ConversationBufferMemory                │ │
│  │  • Retriever • Prompt Builder • Response Parser      │ │
│  └──────┬──────────────┬────────────────────┬──────────┘ │
│         │              │                    │            │
│  ┌──────▼──────┐ ┌─────▼──────┐ ┌──────────▼─────────┐ │
│  │ ChromaDB    │ │ Claude     │ │  PostgreSQL         │ │
│  │ Vector DB   │ │ Haiku 4.5  │ │  (Supabase)         │ │
│  │ (embedded)  │ │ + Caching  │ │  Bookings/Sessions  │ │
│  └─────────────┘ └────────────┘ └────────────────────-┘ │
└─────────────────────────────────────────────────────────┘
                      │
        ┌─────────────▼──────────────┐
        │     VietQR API External    │
        │     api.vietqr.vn          │
        └────────────────────────────┘
```

---

## 2. PROJECT STRUCTURE

```
tripnest-ai/
├── frontend/                    # Next.js 14
│   ├── app/
│   │   ├── page.tsx             # Landing + chat entry
│   │   ├── chat/
│   │   │   └── page.tsx         # Main chat interface
│   │   ├── booking/
│   │   │   └── [id]/page.tsx    # Booking confirmation
│   │   └── api/
│   │       └── chat/route.ts    # Proxy → FastAPI /chat
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── AppLayout.tsx    # Root: 2-panel (lg) / 1-col (mobile)
│   │   │   ├── ChatPanel.tsx    # Left panel — conversation + input
│   │   │   └── ContentPanel.tsx # Right panel (desktop) — cards/QR/form
│   │   ├── Chat/
│   │   │   ├── MessageBubble.tsx
│   │   │   └── InputBar.tsx
│   │   ├── RoomCard/
│   │   │   ├── MatchScoreCard.tsx   # % badge + room info
│   │   │   ├── MatchScoreList.tsx   # Danh sách top 3
│   │   │   └── CompareTable.tsx     # Side-by-side compare
│   │   ├── Booking/
│   │   │   ├── BookingForm.tsx
│   │   │   └── VietQRDisplay.tsx
│   │   └── ui/                  # shadcn/ui components
│   └── lib/
│       ├── api.ts               # Backend API calls
│       ├── parse-room-data.ts   # Parse Claude JSON → ContentView
│       └── types.ts             # Shared TypeScript types (ContentView, Room…)
│
├── backend/                     # FastAPI
│   ├── main.py                  # App entry + CORS
│   ├── routers/
│   │   ├── chat.py              # POST /chat, GET /chat/stream
│   │   ├── bookings.py          # CRUD /bookings
│   │   └── payment.py           # POST /payment/vietqr
│   ├── services/
│   │   ├── rag_service.py       # RAG pipeline (CORE)
│   │   ├── match_score.py       # Scoring algorithm
│   │   ├── booking_service.py   # Booking logic
│   │   └── vietqr_service.py    # VietQR API wrapper
│   ├── models/
│   │   ├── chat.py              # Pydantic schemas
│   │   ├── booking.py
│   │   └── room.py
│   ├── db/
│   │   ├── database.py          # SQLAlchemy + Supabase
│   │   └── migrations/
│   └── knowledge_base/          # RAG data
│       ├── rooms/
│       │   └── rooms.json       # Room definitions
│       ├── packages/
│       │   └── packages.json    # Combo packages
│       ├── policies/
│       │   └── policies.md      # Cancellation, children, pets
│       └── promotions/
│           └── promotions.json  # Current offers
│
└── docs/                        # Planning docs (already have these)
```

---

## 3. RAG ARCHITECTURE (FOCUS — main concern)

### 3.1 Vì sao RAG quan trọng với TripNest AI
Claude không biết thông tin phòng, giá, chính sách cụ thể của resort bạn.
RAG là cầu nối đưa dữ liệu thật vào context của AI trước khi trả lời.

### 3.2 RAG Pipeline Chi Tiết

```
User Message
    │
    ▼
[1. Query Analysis]
    Phân tích intent: policy_query / room_search / comparison / booking
    │
    ▼
[2. Metadata Filter]
    Nếu intent = room_search → filter theo budget, capacity, dates
    Nếu intent = policy_query → chỉ search trong policies/
    │
    ▼
[3. Hybrid Retrieval]
    Semantic search (ChromaDB embeddings) + Keyword filter
    Top-K = 5 chunks, rerank theo relevance score
    │
    ▼
[4. Context Assembly]
    System prompt (cached) + Retrieved chunks + Conversation history
    │
    ▼
[5. Claude Haiku 4.5]
    Generate response với citation từ retrieved context
    │
    ▼
[6. Response Parsing]
    Extract: text response + structured data (rooms list, match scores)
    │
    ▼
Streamed Response → Frontend
```

### 3.3 Knowledge Base Schema

**rooms.json** (mỗi phòng là 1 document để embed):
```json
{
  "id": "deluxe-family-suite",
  "name": "Deluxe Family Suite",
  "type": "suite",
  "capacity": { "adults": 2, "children": 2, "max": 4 },
  "price_per_night": 3200000,
  "amenities": ["pool view", "2 bedrooms", "kitchenette", "kids club access"],
  "included": ["breakfast x4", "airport transfer"],
  "description": "Phòng suite rộng 65m² với 2 phòng ngủ riêng biệt...",
  "available_dates": [],
  "tags": ["family", "spacious", "kids-friendly"]
}
```

**policies.md** — viết dạng Q&A để embed hiệu quả hơn:
```markdown
## Chính sách hủy phòng
**Hủy trước 7 ngày:** Hoàn tiền 100%
**Hủy trước 3 ngày:** Hoàn tiền 50%
**Hủy trong vòng 24h:** Không hoàn tiền

## Chính sách trẻ em
**Trẻ dưới 6 tuổi:** Miễn phí, dùng chung giường với bố mẹ
**Trẻ 6–12 tuổi:** Phụ thu 300,000 VND/đêm nếu cần giường phụ
...
```

### 3.4 Kỹ thuật đảm bảo RAG Quality

| Kỹ thuật | Mô tả | Tại sao |
|---------|-------|---------|
| **Chunk size nhỏ** | 200–400 tokens/chunk | Retrieval chính xác hơn |
| **Metadata filtering** | Filter theo intent trước khi search | Giảm noise, tăng precision |
| **Q&A format cho policies** | Viết policies dạng câu hỏi + trả lời | Match tốt hơn với câu hỏi user |
| **Structured output** | Yêu cầu AI trả về JSON + text | Parse match score dễ hơn |
| **Grounding instruction** | "Chỉ trả lời dựa trên thông tin được cung cấp" | Tránh hallucination |
| **Fallback rõ ràng** | Khi không có info, nói "Tôi chưa có thông tin này" | Trust > wrong answer |
| **Eval test suite** | 20 câu hỏi test chuẩn, chạy sau mỗi thay đổi | Đảm bảo quality không giảm |

### 3.5 System Prompt (Cached — tiết kiệm 90% cost)

```python
SYSTEM_PROMPT = """
Bạn là TripNest AI — trợ lý tư vấn đặt phòng nghỉ dưỡng thông minh.
Nhiệm vụ: Hiểu nhu cầu khách, gợi ý phòng phù hợp nhất, trả lời câu hỏi chính sách,
và hỗ trợ hoàn tất đặt phòng.

NGUYÊN TẮC:
- Chỉ tư vấn dựa trên thông tin phòng và chính sách được cung cấp bên dưới
- Nếu không có thông tin, nói rõ "Tôi chưa có thông tin về điều này"
- Luôn hỏi thêm nếu thiếu thông tin để tư vấn chính xác
- Tone: thân thiện, chuyên nghiệp, ngắn gọn

KHI GỢI Ý PHÒNG: trả về JSON structure:
{"rooms": [{"id": "...", "match_score": 94, "reason": "..."}], "message": "..."}

KNOWLEDGE BASE:
{context}
"""  # context được cache, chỉ thay đổi khi update knowledge base
```

---

## 4. MATCH SCORE IMPLEMENTATION

```python
# backend/services/match_score.py

def calculate_match_score(room: dict, user_needs: dict) -> dict:
    score = 0
    reasons = []

    # Budget fit (30%)
    total_price = room["price_per_night"] * user_needs["nights"]
    budget = user_needs["budget"]
    if total_price <= budget * 0.8:
        score += 30
        reasons.append("Trong ngân sách")
    elif total_price <= budget:
        score += 22
        reasons.append("Vừa ngân sách")
    elif total_price <= budget * 1.15:
        score += 10
        reasons.append("Hơi vượt ngân sách nhẹ")

    # Date availability (25%)
    if is_available(room["id"], user_needs["checkin"], user_needs["checkout"]):
        score += 25
        reasons.append("Còn phòng")

    # Group size fit (20%)
    capacity = room["capacity"]
    adults = user_needs["adults"]
    children = user_needs["children"]
    if capacity["adults"] >= adults and capacity["children"] >= children:
        score += 20
        reasons.append("Phù hợp số người")
    elif capacity["max"] >= adults + children:
        score += 12

    # Purpose fit (15%)
    purpose = user_needs["purpose"]  # family / couple / friends / business
    if purpose in room["tags"]:
        score += 15
        reasons.append(f"Phù hợp cho {purpose}")

    # Amenity match (10%)
    requested = user_needs.get("amenities", [])
    matched = [a for a in requested if a in room["amenities"]]
    score += int(10 * len(matched) / max(len(requested), 1))

    return {
        "room_id": room["id"],
        "match_score": min(score, 100),
        "top_reasons": reasons[:2]
    }
```

---

## 5. VIETQR INTEGRATION

```python
# backend/services/vietqr_service.py
import httpx

VIETQR_BASE = "https://api.vietqr.vn/v2"

async def generate_qr(booking_id: str, amount: int, description: str) -> dict:
    payload = {
        "accountNo": BANK_ACCOUNT_NO,      # Resort's bank account
        "accountName": BANK_ACCOUNT_NAME,
        "acqId": BANK_BIN,                  # Bank BIN code
        "amount": amount,
        "addInfo": f"TRIPNEST {booking_id}",  # Transaction reference
        "format": "text",
        "template": "compact"
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(f"{VIETQR_BASE}/generate", json=payload)
        data = response.json()
        return {
            "qr_data_url": data["data"]["qrDataURL"],
            "booking_id": booking_id,
            "amount": amount
        }

# Poll payment status (simple approach cho MVP)
async def check_payment_status(booking_id: str) -> str:
    # Option 1: Webhook từ ngân hàng (production)
    # Option 2: Manual confirm bởi admin (MVP acceptable)
    # Option 3: Giả lập auto-confirm sau 30s (demo only)
    pass
```

**MVP Payment Flow:**
1. Generate QR → hiển thị trong chat
2. Khách quét QR qua app ngân hàng
3. MVP: "Booking pending — chúng tôi sẽ xác nhận qua email trong 15 phút"
4. (Post-MVP: webhook auto-confirm)

---

## 5.5. SESSION ID FLOW

```
FE (AppLayout mount)
  └─ generate UUID v4 → lưu vào localStorage key "tripnest_session_id"
  └─ nếu đã có trong localStorage → reuse (resume conversation khi F5)

Mỗi request lên /chat:
  POST /chat
  { "message": "...", "session_id": "uuid-từ-localStorage" }

BE (RAG service)
  └─ load ConversationBufferMemory theo session_id từ in-memory dict
  └─ sau mỗi turn: lưu user_needs snapshot vào chat_sessions table
```

```typescript
// frontend/lib/session.ts
export function getOrCreateSessionId(): string {
  const key = 'tripnest_session_id'
  let id = localStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(key, id)
  }
  return id
}
```

```python
# backend/services/rag_service.py
from langchain.memory import ConversationBufferMemory

_sessions: dict[str, ConversationBufferMemory] = {}   # in-memory, đủ cho MVP

def get_memory(session_id: str) -> ConversationBufferMemory:
    if session_id not in _sessions:
        _sessions[session_id] = ConversationBufferMemory(
            return_messages=True, memory_key="chat_history"
        )
    return _sessions[session_id]
```

---

## 6. DATABASE SCHEMA

```sql
-- Supabase PostgreSQL

CREATE TABLE bookings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id  VARCHAR(100) NOT NULL,
    guest_name  VARCHAR(200) NOT NULL,
    guest_phone VARCHAR(20) NOT NULL,
    guest_email VARCHAR(200) NOT NULL,
    room_id     VARCHAR(100) NOT NULL,
    checkin     DATE NOT NULL,
    checkout    DATE NOT NULL,
    adults      INT NOT NULL,
    children    INT DEFAULT 0,
    total_price BIGINT NOT NULL,      -- VND, no decimals
    special_req TEXT,
    status      VARCHAR(20) DEFAULT 'pending',  -- pending/confirmed/cancelled
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chat_sessions (
    id          VARCHAR(100) PRIMARY KEY,  -- UUID từ frontend
    user_needs  JSONB,                     -- Collected needs snapshot
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);
```

---

## 7. FRONTEND — RESPONSIVE LAYOUT + CHAT STREAMING

### Responsive Layout Strategy

```
Mobile (<1024px)              Desktop (≥1024px)
─────────────────             ──────────────────────────────────────
┌───────────────┐             ┌─────────────────┬──────────────────┐
│               │             │   CHAT (40%)    │  CONTENT (60%)   │
│  Chat + cards │             │                 │                  │
│  (single col) │             │  Conversation   │  Match Score     │
│               │             │  history        │  Room cards      │
│               │             │                 │  Comparison      │
│  Input bar    │             │  Input bar      │  VietQR/Booking  │
│  (sticky)     │             │  (sticky)       │                  │
└───────────────┘             └─────────────────┴──────────────────┘
```

- **Mobile/Tablet:** 1 cột, room cards hiện inline trong luồng chat
- **Desktop (lg:):** 2 panel — chat trái 40%, content phải 60%
- Content panel cập nhật real-time theo context chat (match scores, comparison, VietQR)

### AppLayout — Root Component

```typescript
// frontend/components/Layout/AppLayout.tsx
'use client'
import { useState } from 'react'
import { ChatPanel } from './ChatPanel'
import { ContentPanel } from './ContentPanel'
import { useChat } from 'ai/react'
import type { ContentView } from '@/lib/types'

export function AppLayout() {
  const [contentView, setContentView] = useState<ContentView>(null)

  const sessionId = getOrCreateSessionId()

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: '/api/chat',
    streamProtocol: 'text',
    body: { session_id: sessionId },           // pass mọi request lên BE
    onFinish: (message) => {
      const parsed = tryParseRoomData(message.content)
      if (parsed) setContentView(parsed)
    },
  })

  return (
    <div className="flex flex-col lg:flex-row h-dvh overflow-hidden">
      {/* Chat panel — full width mobile, 40% desktop */}
      <div className="flex flex-col lg:w-2/5 lg:border-r border-gray-200 h-full">
        <ChatPanel
          messages={messages}
          input={input}
          isLoading={isLoading}
          onInputChange={handleInputChange}
          onSubmit={handleSubmit}
          contentView={contentView}    // mobile: render cards inline
        />
      </div>

      {/* Content panel — hidden mobile, 60% desktop */}
      <div className="hidden lg:flex lg:w-3/5 flex-col overflow-y-auto bg-gray-50">
        <ContentPanel view={contentView} />
      </div>
    </div>
  )
}
```

### ContentPanel — Desktop Right Side

```typescript
// frontend/components/Layout/ContentPanel.tsx
import { MatchScoreList } from '@/components/RoomCard/MatchScoreList'
import { CompareTable } from '@/components/RoomCard/CompareTable'
import { BookingForm } from '@/components/Booking/BookingForm'
import { VietQRDisplay } from '@/components/Booking/VietQRDisplay'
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

function EmptyState() {
  return (
    <div className="flex-1 flex items-center justify-center text-gray-400">
      <div className="text-center">
        <p className="text-lg font-medium">Tư vấn của bạn sẽ hiện ở đây</p>
        <p className="text-sm mt-1">Bắt đầu chat để xem gợi ý phòng phù hợp</p>
      </div>
    </div>
  )
}
```

### ContentView Type

```typescript
// frontend/lib/types.ts
export type ContentView =
  | { type: 'match_scores'; rooms: RoomWithScore[] }
  | { type: 'comparison';   rooms: RoomWithScore[] }
  | { type: 'booking_form'; room: Room }
  | { type: 'vietqr'; qrDataUrl: string; amount: number; bookingId: string }
  | null

export interface RoomWithScore {
  id: string
  name: string
  match_score: number       // 0–100
  top_reasons: string[]
  price_per_night: number   // VND
  amenities: string[]
  included: string[]
}
```

### tryParseRoomData — Parse Claude JSON → ContentView

Claude trả về mixed content: text thường + JSON block ở cuối khi có gợi ý phòng.
Function này extract JSON đó và map sang `ContentView`.

```typescript
// frontend/lib/parse-room-data.ts

const JSON_BLOCK_RE = /```json\s*([\s\S]*?)```|(\{[\s\S]*"rooms"[\s\S]*\})/

export function tryParseRoomData(content: string): ContentView | null {
  const match = content.match(JSON_BLOCK_RE)
  if (!match) return null

  try {
    const raw = JSON.parse(match[1] ?? match[2])

    if (raw.rooms && Array.isArray(raw.rooms)) {
      // Claude trả về danh sách gợi ý → match_scores view
      return { type: 'match_scores', rooms: raw.rooms }
    }
    if (raw.comparison && Array.isArray(raw.comparison)) {
      // Claude trả về so sánh → comparison view
      return { type: 'comparison', rooms: raw.comparison }
    }
    if (raw.booking_ready) {
      // Claude xác nhận đủ thông tin → booking_form view
      return { type: 'booking_form', room: raw.room }
    }
  } catch {
    return null   // JSON malformed — bỏ qua, không crash
  }

  return null
}
```

**Claude JSON format tương ứng** (trong system prompt):
```
Khi gợi ý phòng:      {"rooms": [{"id":"...", "match_score": 94, "top_reasons":["..."]}]}
Khi so sánh:          {"comparison": [...]}
Khi sẵn sàng booking: {"booking_ready": true, "room": {...}}
```

---

## 8. API COST MANAGEMENT (Budget <$30/tháng)

### Prompt Caching Strategy
```python
# System prompt + full knowledge base được cache
# Claude tự động cache khi input > 1024 tokens và lặp lại

messages = [
    {
        "role": "user",
        "content": [
            {
                "type": "text",
                "text": SYSTEM_PROMPT_WITH_KB,  # ~3000 tokens
                "cache_control": {"type": "ephemeral"}  # Cache 5 phút
            },
            {
                "type": "text",
                "text": user_message
            }
        ]
    }
]
```

### Cost Calculator
```
Mỗi conversation:
  - Cached tokens (system + KB): ~3,000 tokens × $0.08/1M = $0.00024
  - Non-cached input (history): ~500 tokens × $0.80/1M = $0.00040
  - Output: ~400 tokens × $4.00/1M = $0.00160
  - Total/conversation: ~$0.0022

$30 budget → ~13,600 conversations/tháng ✅

Thêm rate limit: 100 conversations/ngày (dev) để kiểm soát
```

---

## 9. DEPLOYMENT PLAN

### Free Tier Stack (MVP)
| Service | Platform | Free Tier | Ghi chú |
|---------|---------|-----------|---------|
| Frontend | Vercel | ✅ Unlimited | .vercel.app subdomain |
| Backend | Fly.io | ✅ 3 shared VMs | Persistent process, không spin down |
| Database | Supabase | ✅ 500MB, 2 projects | |
| Vector DB | ChromaDB embedded | ✅ In-process | Chạy cùng process FastAPI |
| Domain | Vercel subdomain | ✅ .vercel.app | |

> **Tại sao Fly.io thay vì Railway/Render?**
> - Railway: $5 credit cạn nhanh với ChromaDB embedded liên tục chạy
> - Render free tier: spin down sau 15 phút idle → cold start ~30s khi demo
> - Fly.io: 3 shared-cpu-1x VMs miễn phí, process luôn sống, phù hợp demo

### Environment Variables
```bash
# backend/.env
ANTHROPIC_API_KEY=sk-ant-...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJ...
VIETQR_BANK_ACCOUNT=1234567890
VIETQR_BANK_BIN=970415
VIETQR_ACCOUNT_NAME=TRIPNEST AI

# frontend/.env.local
NEXT_PUBLIC_API_URL=https://tripnest-backend.up.railway.app
```

---

## 10. IMPLEMENTATION ROADMAP — 4 TUẦN

### Week 1: Foundation
```
BE: FastAPI setup, knowledge base JSON, ChromaDB embed pipeline
FE: Next.js setup, chat UI skeleton, streaming test
AI: Viết 5-10 rooms JSON, policies.md, test RAG retrieval
```

### Week 2: Core AI Features
```
BE: RAG pipeline hoàn chỉnh, Match Score algorithm
FE: MatchScoreCard component, room comparison UI
AI: Prompt engineering, eval test suite (20 câu hỏi), tuning
```

### Week 3: Booking + Payment
```
⚠️  PREREQUISITE (phải xong trước Week 3 ngày 1):
    - Đăng ký tài khoản ngân hàng VN + kích hoạt VietQR tại vietqr.vn
    - Lấy: accountNo, BIN code (acqId), accountName
    - Nếu chưa có → dùng mock QR hardcode cho demo, note rõ

BE: Booking API, PostgreSQL schema, VietQR integration
FE: BookingForm, VietQRDisplay, confirmation page
ALL: End-to-end integration test
```

### Week 4: Polish + Deploy
```
ALL: Bug fixes, responsive polish (mobile + tablet + desktop)
OPS: Deploy Vercel (FE) + Fly.io (BE), env setup, smoke test
DEMO: Record demo video, landing page, public URL
```

---

## 11. PHÂN CÔNG TEAM (3 NGƯỜI)

| Người | Role | Trách nhiệm chính |
|-------|------|------------------|
| **BE Dev** | Backend + RAG | FastAPI, RAG pipeline, Match Score, VietQR, PostgreSQL |
| **FE Dev** | Frontend | Next.js, Chat UI, MatchScoreCard, BookingForm, VietQRDisplay |
| **AI Dev** | AI + Data + QA | Knowledge base data, Prompt engineering, Eval suite, Integration test |

---

## 12. GIẢI QUYẾT RỦI RO RAG QUALITY

Vì đây là concern lớn nhất, đây là checklist cụ thể:

- [ ] Viết policies dạng Q&A (không phải prose) → retrieval tốt hơn 40%
- [ ] Chunk size 300 tokens với 50 token overlap
- [ ] Thêm metadata (category, tags) vào mỗi chunk để filter trước search
- [ ] Test retrieval riêng trước khi kết nối LLM: `python test_retrieval.py`
- [ ] Eval suite 20 câu: chạy `pytest tests/test_rag_quality.py` sau mỗi thay đổi
- [ ] Grounding instruction trong system prompt: không hallucinate ngoài KB
- [ ] Fallback message khi confidence thấp: "Tôi chưa có thông tin chính xác về điều này, bạn có thể liên hệ resort trực tiếp."

---

*Bước tiếp theo: `/vibe-agents` — Tạo AGENTS.md và AI configs cho team*
