# Architecture — Trạng thái hiện tại (Gen2)

> Cập nhật: 2026-06-11 | So với PRD/TechDesign gốc (2026-06-04), dự án đã vượt scope MVP đáng kể.

## Tổng quan

TripNest AI đã phát triển từ "chat đặt phòng" thành **AI Travel Agent đầy đủ** với giao diện marketing kiểu Vinpearl, floating chat widget toàn site, và 11 agent tools.

```
┌─ Frontend (Next.js 14) ──────────────────────────────────┐
│  Pages: / hotels promotions trai-nghiem vinclub          │
│         meetings news chat login itinerary/print         │
│  FloatingChat widget (toàn site) ⟷ /chat (full page)    │
│  API routes: /api/chat /api/price-alerts (proxy)         │
└──────────────────────┬───────────────────────────────────┘
                       │ BACKEND_URL (server-side)
┌─ Backend (FastAPI) ──▼───────────────────────────────────┐
│  AgentService (Claude Haiku 4.5, 11 tools, streaming)    │
│  Services: rag, match_score, profile, vietqr,            │
│            email, reminder, weather                      │
│  Routers: chat bookings payment rooms admin              │
│           promotions news meetings price_alerts          │
│  Scheduler: daily reminders 08:00 VN                     │
│  KB: rooms(96) attractions(12 cities) packages           │
│      promotions policies news meetings                   │
└──────────────────────────────────────────────────────────┘
```

---

## Khác biệt so với PRD gốc

### Đã có thêm (vượt MVP scope — vốn là "Out of Scope V2")

| Tính năng | Vị trí | Ghi chú |
|-----------|-------|---------|
| **AI Travel Agent + Itinerary** | `suggest_itinerary` tool, `ItineraryPanel.tsx` | Gợi ý lịch trình chi tiết theo điểm đến |
| **PDF Itinerary export** | `app/itinerary/print/page.tsx` | In/lưu lịch trình |
| **Guest DNA Profile** | `profile_service.py`, `save_preferences` tool | Lưu sở thích khách qua session |
| **Smart Combo Builder** | `build_combo` tool, `ComboPanel.tsx` | Phòng + vé + ăn uống |
| **Daily Budget Optimizer** | `optimize_daily_budget` tool | Phân bổ ngân sách theo ngày |
| **Price Alerts** | `routers/price_alerts.py`, `PriceAlertModal.tsx` | Theo dõi giá phòng |
| **Loyalty points (VinClub)** | `/vinclub` page | 1pt/2M VND, 1pt = 10.000đ |
| **Email reminders** | `email_service.py`, `reminder_service.py` | Tự động 08:00 VN hàng ngày |
| **Weather check** | `weather_service.py`, `check_weather` tool | Thời tiết điểm đến |
| **Marketing site** | hotels/promotions/news/meetings/trai-nghiem pages | UI kiểu Vinpearl |
| **Floating chat widget** | Toàn site, persist history khi expand sang `/chat` | Thay thế navigation trực tiếp |

### Vẫn đúng PRD

- Match Score Engine (5 tiêu chí: budget 30%, dates 25%, group 20%, purpose 15%, amenities 10%)
- Policy Q&A qua RAG (ChromaDB + LangChain)
- Booking flow + VietQR (không xử lý dữ liệu thẻ)
- Claude Haiku 4.5 + Prompt Caching, budget < $30/tháng

---

## Luồng chat (quan trọng nhất)

```
User gõ tin nhắn (FloatingChat hoặc /chat)
  → POST /api/chat (Next.js route, thêm session_id)
  → POST {BACKEND}/chat (FastAPI, SSE streaming)
  → AgentService: Claude Haiku 4.5 agentic loop
      - Emit "[AGENT: <label>]" trước mỗi tool call → UI step chips
      - Tool results emit dạng ```json block → UI parse, không render raw
  → MessageBubble.tsx xử lý:
      - AGENT_STEP_RE  → chips xanh (done) / xanh dương (running)
      - JSON_BLOCK_RE + BARE_JSON_START_RE → strip JSON khỏi text hiển thị
      - parse-room-data.ts → render RoomCard/MatchScoreCard
```

### Chống hallucination (đã fix nhiều vòng)

1. `search_rooms` có **city filter bắt buộc** — AI không thể bịa phòng ở thành phố khác
2. Tool results chứa field `city` để AI không nhầm
3. System prompt cấm AI tự viết JSON trong text trả lời
4. Frontend strip mọi JSON (kể cả partial khi streaming) khỏi bubble
5. Unaccented city matching ("da nang" → "Đà Nẵng")

---

## Session & State

| State | Lưu ở đâu |
|-------|----------|
| `session_id` | `lib/session.ts` — localStorage, `getOrCreateSessionId()` |
| Chat history (widget ↔ full page) | localStorage — save khi expand widget |
| Guest DNA Profile | Supabase qua `profile_service.py` |
| Bookings | Supabase PostgreSQL |
| Vector index | ChromaDB embedded (`chroma_db/`, volume mount trên Fly.io) |

---

## Quy ước nghiệp vụ

- **VND luôn là integer** — hiển thị bằng `Intl.NumberFormat('vi-VN')`
- **Dates**: `YYYY-MM-DD` trong API, `DD/MM/YYYY` khi hiển thị
- **Tiếng Việt** cho user-facing, **English** cho code/log/commit
- **Loyalty**: 1 điểm / 2.000.000đ chi tiêu; 1 điểm = 10.000đ
- **Breakfast Empire (Meliá)**: không gồm trong giá — 345.000đ/người

## Tài liệu liên quan

- [API-Reference.md](API-Reference.md) — toàn bộ endpoints
- [KnowledgeBase-Guide.md](KnowledgeBase-Guide.md) — schema + quy trình cập nhật KB
- [Deployment-Guide.md](Deployment-Guide.md) — Vercel + Fly.io
- [PRD-TripNestAI-MVP.md](PRD-TripNestAI-MVP.md) — PRD gốc (tham khảo lịch sử)
- [TechDesign-TripNestAI-MVP.md](TechDesign-TripNestAI-MVP.md) — tech design gốc
