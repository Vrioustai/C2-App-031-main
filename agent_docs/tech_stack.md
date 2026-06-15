# Tech Stack — TripNest AI

> Cập nhật: 2026-06-11 (Gen2). Chi tiết kiến trúc: `docs/Architecture-Current.md`

## Stack Overview

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| Frontend | Next.js | 14 | App Router, SSR |
| UI | Tailwind CSS + shadcn/ui | latest | Responsive (mobile/tablet/desktop) |
| AI Streaming | Vercel AI SDK | latest | `useChat` hook, streamProtocol: 'text' |
| Backend | FastAPI | latest | Python 3.11+ |
| AI Model | Claude Haiku 4.5 | claude-haiku-4-5-20251001 | Agentic loop 11 tools, Prompt Caching |
| RAG | LangChain | latest | langchain_chroma |
| Vector DB | ChromaDB | latest | Embedded — volume mount trên Fly.io |
| Embeddings | ChromaLocalEmbeddings | — | Local, không tốn API |
| Database | PostgreSQL via Supabase | — | Bookings, profiles, price alerts |
| Payment | VietQR API | v2 | api.vietqr.vn |
| Deploy FE | Vercel | — | Auto-deploy từ GitHub |
| Deploy BE | Fly.io | — | App `tripnest-ai-backend`, region `sin`, không spin down |

## Project Structure (thực tế)

```
tripnest-ai/
├── frontend/
│   ├── app/
│   │   ├── page.tsx                    # Landing (Vinpearl-style)
│   │   ├── chat/page.tsx               # Full chat page
│   │   ├── hotels/page.tsx             # Grid khách sạn
│   │   ├── promotions/page.tsx
│   │   ├── trai-nghiem/page.tsx
│   │   ├── vinclub/page.tsx            # Loyalty
│   │   ├── meetings/page.tsx
│   │   ├── news/page.tsx
│   │   ├── login/page.tsx
│   │   ├── itinerary/print/page.tsx    # PDF export
│   │   └── api/
│   │       ├── chat/route.ts           # Proxy → BACKEND_URL/chat
│   │       └── price-alerts/route.ts
│   ├── components/
│   │   ├── Layout/                     # AppLayout, ChatPanel, ContentPanel
│   │   ├── Chat/                       # MessageBubble (step chips + JSON strip), InputBar
│   │   ├── RoomCard/                   # MatchScoreCard, MatchScoreList, CompareTable
│   │   ├── Booking/                    # BookingForm, VietQRDisplay
│   │   ├── Combo/ComboPanel.tsx
│   │   ├── Itinerary/ItineraryPanel.tsx
│   │   ├── PriceAlert/PriceAlertModal.tsx
│   │   └── Home/                       # Navbar, DestinationsSection...
│   └── lib/
│       ├── api.ts / types.ts / session.ts / parse-room-data.ts
│
├── backend/
│   ├── main.py                  # Lifespan: init_db + AgentService + reminder scheduler
│   ├── Dockerfile / fly.toml / .dockerignore
│   ├── routers/
│   │   ├── chat.py              # POST /chat (SSE streaming)
│   │   ├── bookings.py          # POST /bookings, GET /bookings/{id}
│   │   ├── payment.py           # vietqr, confirm, status
│   │   ├── rooms.py             # GET /rooms, GET /rooms/{id}
│   │   ├── promotions.py        # GET /promotions, /packages
│   │   ├── news.py              # GET /news, /news/{id}
│   │   ├── meetings.py          # GET /meetings/venues, /meetings/packages
│   │   ├── price_alerts.py      # POST/GET/DELETE /price-alerts
│   │   └── admin.py             # POST /admin/run-reminders
│   ├── services/
│   │   ├── agent_service.py     # ⭐ Core: Claude agentic loop, 11 tools, A/B prompt, state machine
│   │   ├── rag_service.py       # ChromaDB + ChromaLocalEmbeddings
│   │   ├── match_score.py       # 5 tiêu chí scoring
│   │   ├── profile_service.py   # Guest DNA Profile (Supabase)
│   │   ├── vietqr_service.py
│   │   ├── email_service.py
│   │   ├── reminder_service.py  # Chạy bởi scheduler 08:00 VN
│   │   └── weather_service.py
│   ├── models/                  # chat, booking, room, profile
│   └── knowledge_base/
│       ├── rooms/rooms.json             # 96 phòng / 10 thành phố
│       ├── attractions/attractions.json # 12 thành phố
│       ├── packages/packages.json
│       ├── promotions/promotions.json
│       ├── policies/policies.md
│       ├── news/news.json
│       └── meetings/                    # venues.json, event_packages.json
│
├── AGENTS.md / CLAUDE.md
├── agent_docs/                  # Context cho AI assistants
└── docs/                        # PRD, TechDesign, API-Reference, Architecture-Current...
```

## Environment Variables

```bash
# backend/.env
ANTHROPIC_API_KEY=                   # bắt buộc — chat
SUPABASE_URL=                        # bookings/profiles
SUPABASE_KEY=
DATABASE_URL=                        # postgresql+asyncpg://... — bỏ trống = fallback SQLite local
VIETQR_BANK_ACCOUNT=
VIETQR_BANK_BIN=
VIETQR_ACCOUNT_NAME=
RESEND_API_KEY=                      # email reminders — bỏ trống thì skip gửi mail
RESEND_FROM=                         # vd no-reply@yourdomain.com
TAVILY_API_KEY=                      # optional — web search bổ sung cho itinerary
RESORT_CITY=                         # optional — mặc định "Đà Nẵng" (weather_service)
RESORT_LAT=                          # optional — mặc định 16.0544
RESORT_LON=                          # optional — mặc định 108.2022
CORS_ORIGINS=http://localhost:3000,https://tripnesttravel.online,https://www.tripnesttravel.online,https://tripnest-ai-pearl.vercel.app
# Lưu ý: KHÔNG cần OPENAI_API_KEY ở runtime — RAG dùng local embeddings (all-MiniLM-L6-v2).

# frontend/.env.local  (xem .env.local.example)
BACKEND_URL=http://localhost:8000    # server-side only, KHÔNG dùng NEXT_PUBLIC_
```

## Key API Endpoints

> Đầy đủ: `docs/API-Reference.md`

```
GET  /health
POST /chat                          → streaming (SSE) — AgentService 11 tools
POST /bookings   GET /bookings/{id}
POST /payment/vietqr   POST /payment/confirm/{id}   GET /payment/status/{id}
GET  /rooms   GET /rooms/{id}
GET  /promotions   GET /packages
GET  /news   GET /news/{id}
GET  /meetings/venues   GET /meetings/packages
POST|GET /price-alerts   DELETE /price-alerts/{id}
POST /admin/run-reminders
```

## Agent Tools (11)

`search_rooms` · `check_availability` · `calculate_best_price` · `get_policy` · `trigger_booking_form` · `suggest_itinerary` · `check_weather` · `suggest_packages` · `save_preferences` · `build_combo` · `optimize_daily_budget`
