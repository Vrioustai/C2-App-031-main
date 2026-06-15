# API Reference — TripNest AI Backend

> Cập nhật: 2026-06-11 | Base URL dev: `http://localhost:8000` | Prod: `https://tripnest-ai-backend.fly.dev`

FastAPI app (`backend/main.py`), docs tự động tại `/docs` (Swagger UI).

---

## Health

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/health` | Health check — `{"status": "ok", "service": "tripnest-ai"}` |

---

## Chat (`/chat`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/chat` | Streaming chat với AI agent (SSE). Body: `{messages, session_id}` |

AI agent (Claude Haiku 4.5) có **11 tools**:

| Tool | Chức năng |
|------|-----------|
| `search_rooms` | Tìm phòng theo city, budget, capacity, tags (có city filter chống hallucination) |
| `check_availability` | Kiểm tra phòng trống theo ngày |
| `calculate_best_price` | Tính giá tốt nhất (áp promotions) |
| `get_policy` | RAG Q&A chính sách (hủy phòng, trẻ em, thú cưng, check-in/out) |
| `trigger_booking_form` | Kích hoạt form đặt phòng trong UI |
| `suggest_itinerary` | Gợi ý lịch trình theo điểm đến + số ngày (dùng attractions KB) |
| `check_weather` | Thời tiết điểm đến (weather_service) |
| `suggest_packages` | Gợi ý gói combo (honeymoon, family, weekend) |
| `save_preferences` | Lưu Guest DNA Profile (sở thích khách) |
| `build_combo` | Smart Combo Builder — phòng + vé + ăn uống |
| `optimize_daily_budget` | Phân bổ ngân sách theo ngày |

> **External augmentation:** `suggest_itinerary` có thể gọi thêm **Tavily web search** (`api.tavily.com/search`) để bổ sung thông tin động khi `TAVILY_API_KEY` được set. Optional — thiếu key thì chỉ dùng attractions KB nội bộ.

**Response stream conventions:**
- `[AGENT: <label>]` — step chip hiển thị tiến trình tool
- ` ```json ... ``` ` block — structured data (rooms, booking_ready, itinerary_context, packages_context, combo_context) được frontend parse, không hiển thị raw

---

## Bookings (`/bookings`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/bookings` | Tạo booking mới — trả về mã xác nhận |
| GET | `/bookings/{booking_id}` | Chi tiết booking (`BookingResponse`) |

---

## Payment (`/payment`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/payment/vietqr` | Generate VietQR code với số tiền + nội dung CK (`VietQRResponse`) |
| POST | `/payment/confirm/{booking_id}` | Xác nhận đã thanh toán (demo flow) |
| GET | `/payment/status/{booking_id}` | Trạng thái thanh toán |

> ⚠️ Không bao giờ xử lý/lưu dữ liệu thẻ. Chỉ hiển thị QR, khách tự quét qua app ngân hàng.

---

## Rooms (`/rooms`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/rooms` | Danh sách toàn bộ phòng từ KB |
| GET | `/rooms/{room_id}` | Chi tiết 1 phòng từ KB |

---

## Promotions & Packages

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/promotions` | Danh sách ưu đãi hiện hành |
| GET | `/packages` | Danh sách gói combo |

---

## News (`/news`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/news` | Danh sách bài cẩm nang du lịch |
| GET | `/news/{article_id}` | Chi tiết bài viết |

---

## Meetings & Events

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/meetings/venues` | Danh sách venue hội họp/sự kiện |
| GET | `/meetings/packages` | Gói sự kiện (event_packages.json) |

---

## Price Alerts

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/price-alerts` | Đăng ký theo dõi giá phòng (`PriceAlertResponse`) |
| GET | `/price-alerts` | Danh sách alert theo session/email |
| DELETE | `/price-alerts/{alert_id}` | Hủy alert |

---

## Admin (`/admin`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/admin/run-reminders` | Chạy reminder thủ công (gửi email nhắc check-in) |

> Scheduler tự động chạy reminders mỗi ngày lúc **08:00 giờ VN** (xem `main.py:_reminder_scheduler`).

---

## Frontend API Routes (Next.js proxy)

Frontend không gọi backend trực tiếp từ browser — đi qua Next.js API routes (giấu `BACKEND_URL`):

| Route | Proxy đến |
|-------|-----------|
| `POST /api/chat` | `POST {BACKEND_URL}/chat` (streaming) |
| `* /api/price-alerts` | `{BACKEND_URL}/price-alerts` |

---

## CORS

Cấu hình qua env `CORS_ORIGINS` (comma-separated). Mặc định: `http://localhost:3000`.
