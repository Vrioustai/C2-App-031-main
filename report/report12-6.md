# Báo cáo — Team 031 (TripNest AI) | 12/06/2026

## Thông tin dự án

| | |
|---|---|
| **Tên** | TripNest AI |
| **Mô tả** | AI Travel Agent đặt phòng & tư vấn gói nghỉ dưỡng cá nhân hóa cho thị trường Việt Nam |
| **Stack** | Next.js 14 · FastAPI · Claude Haiku 4.5 · LangChain · ChromaDB · VietQR · Supabase |
| **Repo** | https://github.com/AI20K-Build-Cohort-2/C2-App-031 |
| **Live** | https://tripnesttravel.online (FE) · https://tripnest-ai-backend.fly.dev (BE) |

---

## Done — Đã hoàn thành

### AI Agent Core
- **11 agent tools** đầy đủ: `search_rooms`, `check_availability`, `suggest_itinerary`, `build_combo`, `optimize_daily_budget`, `save_preferences`, `check_weather`, `suggest_packages`, `get_promotions`, `get_attractions`, `create_booking`
- Conversation State Machine + Hesitation Detector — AI tự nhận biết khi user do dự và chủ động upsell hợp lý
- Guest DNA Profile (`segment` / `travel_style` / `mood_signal`) — lưu sở thích xuyên session qua Supabase

### Knowledge Base
- **96 phòng / 10 thành phố** (Hà Nội, TP.HCM, Đà Nẵng, Nha Trang, Phú Quốc, Hội An, Sầm Sơn, Hạ Long, Đà Lạt, Huế)
- Attractions với giá vé thực tế verify cho toàn bộ 10 thành phố
- Policies dạng Q&A tối ưu cho RAG retrieval

### Chống Hallucination (5 lớp)
1. `search_rooms` có **city filter bắt buộc** — AI không thể bịa phòng ở thành phố sai
2. Tool result chứa field `city` để AI không nhầm địa danh
3. System prompt cấm AI tự viết JSON trong text response
4. Frontend strip mọi JSON block (kể cả partial khi streaming) khỏi bubble
5. Unaccented city matching — "da nang" → "Đà Nẵng"

### Frontend (Next.js 14)
- Marketing site kiểu Vinpearl: Home, Hotels, Promotions, Trải nghiệm, VinClub, Meetings, News
- **Floating chat widget** toàn site — CTA bất kỳ trang nào đều mở chat qua CustomEvent (không route sang `/chat`, không prop drilling)
- Full `/chat` page với content panel: RoomCards, MatchScoreCard, ComboPanel, PackagePanel, ItineraryPanel
- Chat history persist khi chuyển giữa widget ↔ `/chat` (localStorage)
- PDF Itinerary export (`/itinerary/print`)

### Backend (FastAPI)
- SSE streaming — AI "gõ" từng chữ thay vì chờ toàn bộ response
- Agent step chips — emit `[AGENT: <label>]` trước mỗi tool call, UI render chip xanh/xanh dương
- Booking flow: form → `POST /bookings` → `POST /payment/vietqr` → QR + countdown 15 phút
- VietQR payment, VinClub loyalty (1 điểm / 2.000.000đ), email confirmation (Resend)
- Price Alerts — user đăng ký theo dõi giá, backend tự check và notify
- Email reminder scheduler — tự động chạy 08:00 VN hàng ngày
- Weather integration — Open-Meteo (không cần API key), cảnh báo mưa/bão trong 10 ngày

### Mobile (React Native + Expo SDK 56)
- Chat streaming gọi thẳng `POST /chat` qua `expo/fetch` (WinterCG ReadableStream)
- Port đầy đủ: AgentSteps chips, RoomCards, MatchScoreCard, MessageBubble markdown-lite
- Booking form native: date picker, stepper khách, `POST /bookings` → VietQR QR + countdown + clipboard copy
- `ChatProvider` root context — booking screen gửi `__PAYMENT_SUCCESS__` sentinel để trigger itinerary
- Auto detect API URL: env var → Metro hostUri (LAN) → `10.0.2.2` (Android emulator) → localhost

### Deploy — **Production live** ✅
| Platform | URL | Trạng thái |
|----------|-----|-----------|
| Vercel (FE) | tripnesttravel.online | Live |
| Fly.io (BE) | tripnest-ai-backend.fly.dev | Live, region `sin` (Singapore) |
| ChromaDB | Volume `tripnest_chroma` / Fly.io | Persist trên volume mount |
| Supabase | PostgreSQL (bookings, profiles) | Connected |

Kiến trúc: Browser → Vercel (Next.js) → Fly.io (FastAPI) → Anthropic API + Supabase  
Backend URL **không expose** ra browser — đi qua Next.js API route server-side.

---

## Doing — Đang làm / Cần hoàn thiện

- ~~RAG eval 20 câu hỏi chuẩn~~ — **đã chạy 13/06**: `pytest tests/test_rag_retrieval.py` 20/20 pass; bổ sung `tests/test_e2e.py` (5 tests booking flow: VietQR + confirm payment)
- Verify VietQR end-to-end với tài khoản ngân hàng thật
- Test mobile trên device thật (iOS Safari / Android Chrome)

---

## Unblocked — Đã giải quyết so với báo cáo trước

| Vướng mắc cũ | Trạng thái |
|---|---|
| Chưa có URL public để demo | **Đã xong** — tripnesttravel.online + fly.dev live |
| Deploy Vercel + Fly.io chưa xong | **Đã deploy production** |

---

## Vướng mắc còn lại

- Tavily API key free tier giới hạn 1.000 req/tháng — nếu traffic tăng cần upgrade plan
- ChromaDB persist local trên Fly.io volume: nếu scale multi-machine cần migrate sang hosted vector DB (Pinecone/Weaviate); hiện tại single-machine đủ cho demo

---

## Kiến trúc tổng quan

```
Browser
  └─► Vercel (Next.js 14)                   tripnesttravel.online
        ├─ Pages: / hotels promotions trai-nghiem vinclub meetings news chat
        ├─ FloatingChat widget (toàn site) ⟷ /chat (full page)
        └─ /api/chat · /api/price-alerts     (proxy, server-side only)
              │
              ▼ BACKEND_URL (server-side, không expose ra browser)
        Fly.io (FastAPI)                     tripnest-ai-backend.fly.dev
          ├─ AgentService: Claude Haiku 4.5, 11 tools, SSE streaming
          ├─ RAG: ChromaDB + LangChain
          ├─ Services: match_score · profile · vietqr · email · reminder · weather
          ├─ KB: 96 phòng · 10 thành phố · attractions · packages · promotions · policies
          └─ Scheduler: daily reminders 08:00 VN
              │
              ├─► Anthropic API (Claude Haiku 4.5 + Prompt Caching)
              └─► Supabase (PostgreSQL — bookings, profiles)
```

---

## Chi phí ước tính (free tier)

| Dịch vụ | Tier | Ghi chú |
|---------|------|---------|
| Vercel | Hobby | 100 GB bandwidth/tháng |
| Fly.io | Free allowance | 3 shared VMs, 512 MB; `auto_stop = false` để không spin down |
| Supabase | Free | 500 MB DB |
| Anthropic API | Pay-as-you-go | < $30/tháng nhờ Haiku + Prompt Caching (tiết kiệm ~90% token hệ thống) |

---

## Câu hỏi cho coach

1. **RAG scoring:** Với 20 câu eval trong `agent_docs/testing.md`, coach dùng tiêu chí nào — exact match, semantic similarity, hay manual review? Để team chọn metric phù hợp trước khi chạy full eval.
2. **Vector DB scaling:** ChromaDB local trên Fly.io volume đủ cho demo hiện tại. Nếu production scale, khi nào nên migrate sang Pinecone/Weaviate — có ngưỡng cụ thể (số document, QPS) không?
3. **Mobile release:** Với Expo Go hiện tại đã test được trên device. Để build standalone APK/IPA (EAS Build) có cần account Expo paid tier không?
