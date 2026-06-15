# Product Requirements — TripNest AI

> Cập nhật: 2026-06-11. MVP (F1–F6) đã hoàn thành; phần Gen2 bên dưới là tính năng đã build thêm.

## Must-Have Features (MVP — ✅ hoàn thành)

### F1 — Conversational Need Collection
- Thu thập: ngày checkin/checkout, số người lớn + trẻ em, ngân sách (VND), mục đích
- Xử lý tiếng Việt tự nhiên (viết tắt, không dấu, cách nói thông thường)
- Nhớ context suốt conversation (không hỏi lại thông tin đã có)

### F2 — Match Score Engine
- Chấm điểm 0–100 cho mỗi phòng dựa trên: budget fit (30%), availability (25%), group size (20%), purpose (15%), amenities (10%)
- Hiển thị top 3 phòng với % và 2 lý do ngắn gọn
- Giải thích được tại sao phòng này được score cao

### F3 — Room & Package Comparison
- So sánh 2–3 phòng theo yêu cầu
- Highlight sự khác biệt quan trọng theo nhu cầu cụ thể của user
- Hiển thị giá, tiện nghi, included services

### F4 — Policy Q&A via RAG
- Trả lời đúng câu hỏi về: hủy phòng, check-in/out, trẻ em, thú cưng, ăn sáng
- Fallback rõ ràng khi không có thông tin: "Tôi chưa có thông tin về điều này"
- Không hallucinate ngoài knowledge base

### F5 — Booking Flow
- Thu thập: họ tên, SĐT, email, yêu cầu đặc biệt
- Tạo booking với mã xác nhận unique
- Hiển thị booking summary đầy đủ

### F6 — VietQR Payment Display
- Generate QR với đúng số tiền và nội dung chuyển khoản
- Hướng dẫn rõ cách quét
- KHÔNG xử lý, lưu, hoặc log dữ liệu thẻ

## User Journey (10 bước)

1. Vào website → greeting
2. AI hỏi thông tin chuyến đi (3–4 câu tự nhiên)
3. Hiển thị Match Score top 3
4. User hỏi thêm / so sánh
5. Trả lời câu hỏi chính sách
6. User chọn phòng
7. AI thu thập thông tin đặt phòng
8. Hiển thị VietQR
9. Xác nhận booking pending
10. Email confirmation (mock cho MVP)

## Success Metrics

- Conversion rate ≥ 15% (visitor → booking)
- Time to decision < 5 phút
- RAG accuracy ≥ 90% trên 20 câu test
- API cost ≤ $30/tháng

## Gen2 Features (✅ đã build — vốn là "Out of Scope V2")

| Feature | Mô tả |
|---------|-------|
| AI Itinerary | `suggest_itinerary` tool — lịch trình theo điểm đến, dùng attractions KB; export PDF qua `/itinerary/print` |
| Smart Combo Builder | `build_combo` — gói phòng + vé + ăn uống; `optimize_daily_budget` phân bổ ngân sách |
| Guest DNA Profile | `save_preferences` — nhớ sở thích khách qua session (Supabase) |
| Price Alerts | Theo dõi giá phòng, thông báo khi giảm |
| VinClub Loyalty | 1pt/2M VND chi tiêu; 1pt = 10.000đ |
| Email Reminders | Tự động 08:00 VN hàng ngày (nhắc check-in) |
| Weather Check | `check_weather` — thời tiết điểm đến khi tư vấn |
| Marketing Site | hotels / promotions / trai-nghiem / vinclub / meetings / news (UI kiểu Vinpearl) |
| Floating Chat Widget | Toàn site, persist history khi expand sang `/chat` |
| Multi-resort KB | 96 phòng / 10 thành phố (Vinpearl + Hòn Tằm) |

## Out of Scope (V3)

- Tích hợp PMS thật (Opera, RoomMaster)
- Admin dashboard cho resort
- Mobile app native, multi-language (EN, KO, ZH)
- Payment gateway tự động xác nhận (hiện tại confirm thủ công/demo)
