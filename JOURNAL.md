# JOURNAL

Nhật ký hành trình sản phẩm và học tập. Cập nhật cuối mỗi tuần, **bắt buộc** trước mỗi PR.

---

## Tuần 1 — 2026-06-03 → 2026-06-09

### Features đã ship

- [x] **Setup & infrastructure**: Khởi tạo repo từ cohort 2 starter, cấu hình AI logging hooks (Claude Code), setup môi trường dev (Next.js 14 + FastAPI + ChromaDB)
- [x] **AI Agent architecture (F1+F2+F3)**: Thay thế RAGService thuần túy bằng AgentService dùng Claude Haiku 4.5 `tool_use` API — 5 tools: `search_rooms`, `check_availability`, `calculate_best_price`, `get_policy`, `trigger_booking_form`
- [x] **Match Score Engine (F2)**: Thuật toán chấm điểm 5 tiêu chí — budget fit (30%), date availability (25%), group size (20%), purpose fit (15%), amenity match (10%); hiển thị badge % và 2 lý do ngắn gọn
- [x] **Policy Q&A via RAG (F4)**: ChromaDB + LangChain, knowledge base Q&A markdown, fallback rõ ràng "Tôi chưa có thông tin về điều này", không hallucinate ngoài KB
- [x] **Booking Flow (F5)**: BookingForm thu thập tên, SĐT, email, yêu cầu đặc biệt; tạo mã xác nhận unique; confirmation summary trong chat
- [x] **VietQR Payment Display (F6)**: Generate QR đúng số tiền + nội dung chuyển khoản; hướng dẫn quét qua app ngân hàng; trạng thái "chờ thanh toán"; không lưu dữ liệu thẻ
- [x] **Email confirmation (mock)**: EmailService dùng Resend API, template xác nhận đặt phòng với đầy đủ chi tiết booking
- [x] **Weather advisory**: Tool `check_weather` dùng Open-Meteo free API (không cần API key), AI tự gọi khi user đề cập ngày cụ thể, cảnh báo mưa/bão
- [x] **Package suggestions**: Tool `suggest_packages` với savings calculation, hiển thị PackagePanel, top 3 gói theo tag overlap
- [x] **Post-payment itinerary**: Sau khi VietQR confirm, AI tự động gợi ý lịch trình cho chuyến đi
- [x] **Marketing website**: Home page (hero + search + destinations + rooms + AI CTA), Hotels page (filter + sort), Trai nghiệm page, Promotions page — UI matched Vinpearl (navy `#0a1f3d`, gold `#c9a84c`, EB Garamond typography)
- [x] **Navbar**: Scroll-aware transparency (trong suốt → trắng khi scroll), centered logo tuyệt đối (`absolute left-1/2 -translate-x-1/2`), responsive mobile drawer
- [x] **VinClub + Login pages**: Membership tiers (Pearl/Ruby/Emerald/Diamond), mock auth form
- [x] **Floating chat widget**: Real-time AI streaming (`useChat` từ `ai/react`), session persistence (`useRef` session ID), tool-progress indicators (`[AGENT: label]` markers), `cleanAiText()` strip JSON blocks
- [x] **Cross-component chat trigger**: `window.dispatchEvent(new CustomEvent('tripnest:openchat', { detail: { msg } }))` — tất cả CTA trên toàn site đều mở chat widget thay vì route sang `/chat`

### AI tools đã dùng

| Tool | Dùng để làm gì | Hiệu quả |
|---|---|---|
| Claude Code | Toàn bộ development: setup repo, implement features, debug CSS/TypeScript, refactor navigation | Rất cao — viết code nhanh, giải thích root cause lỗi, gợi ý pattern chính xác |
| Claude Haiku 4.5 (in-app) | AI agent: search_rooms, get_policy, trigger_booking_form, check_weather, suggest_packages | Cao — tool_use chính xác, response chất lượng, chi phí thấp |

### Bài toán khó nhất tuần này

**Chat widget button bị float lên đầu trang sau khi thêm pulse badge**

*Vấn đề:* Sau khi thêm class `relative` vào toggle button để position pulse badge, button tự dịch chuyển lên đầu trang, không còn fixed ở góc dưới phải.

*Nguyên nhân gốc rễ:* Cả `fixed` và `relative` đều set CSS property `position`. Trong className string Tailwind, class nào đứng sau sẽ thắng — `relative` ở cuối chuỗi đã override `fixed`, đưa button về normal document flow, khiến nó "float" theo layout thay vì viewport.

*Giải pháp:* Xóa `relative`. Element `fixed` đã tạo positioning context cho absolute children — không cần thêm `relative`.

*Bài học rút ra:* Khi debug CSS position bug, đọc toàn bộ className string chứ không chỉ nhìn một class. Hai utility class Tailwind có thể conflict ngầm mà không báo lỗi.

### Nếu làm lại, tôi sẽ...

- **Define cross-component event bus từ đầu**: Pattern `window.dispatchEvent(new CustomEvent('tripnest:openchat'))` là đúng nhưng tôi chỉ nhận ra sau khi đã build xong marketing pages. Phải refactor toàn bộ `<Link href="/chat">` → button + dispatchEvent. Lần sau sẽ thiết kế event API trước.
- **Build floating widget trước marketing pages**: Widget là core UX — tất cả pages đều phụ thuộc vào nó. Nên hoàn thiện widget + event contract trước rồi mới build các pages.
- **Mobile test sớm hơn**: Nhiều CSS issue (z-index, position, overflow) chỉ rõ ràng khi test trực tiếp trên mobile, không phải qua DevTools responsive mode.

### Kế hoạch tuần tới

- [ ] Deploy frontend lên Vercel, backend lên Fly.io — có URL public để demo
- [x] Chạy 20 câu hỏi RAG eval chuẩn (`pytest tests/test_rag_retrieval.py`) — 20/20 pass (2026-06-13)
- [ ] Test end-to-end full flow trên mobile thực tế (iOS Safari + Android Chrome)
- [ ] Đo load time với Lighthouse (target < 3s), tối ưu images nếu cần
- [ ] Viết test coverage cho match_score.py và agent_service.py

---

## Template cho entry mới

```
## Tuần N — YYYY-MM-DD

### Features đã ship

### AI tools đã dùng

| Tool | Dùng để làm gì | Hiệu quả |
|---|---|---|

### Bài toán khó nhất tuần này

### Nếu làm lại, tôi sẽ...

### Kế hoạch tuần tới
```
