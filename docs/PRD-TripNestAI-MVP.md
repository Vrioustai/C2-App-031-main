# PRD: TripNest AI — MVP
**Personalized Resort Booking & Vacation Planning Assistant**

> Version: 1.0 | Date: 2026-06-04 | Team: 3 người | Timeline: 4 tuần

> ⚠️ **TÀI LIỆU LỊCH SỬ (cập nhật 2026-06-11):** MVP trong PRD này đã hoàn thành.
> Dự án đã phát triển sang Gen2 — nhiều mục "Out of Scope V2" (lịch trình, combo, loyalty...) đã được build.
> Trạng thái hiện tại: xem **`Architecture-Current.md`** | Features hiện tại: `agent_docs/product_requirements.md`

---

## 1. PRODUCT OVERVIEW

**TripNest AI** là trợ lý đặt phòng thông minh dành cho khách du lịch nghỉ dưỡng Việt Nam. Thay vì bắt khách tự lọc hàng chục loại phòng và gói combo, TripNest AI hỏi nhu cầu, chấm điểm phù hợp (Match Score), tư vấn cá nhân hóa và dẫn khách hoàn tất đặt phòng qua VietQR — tất cả 24/7, không cần nhân viên.

**Vibe:** Thông minh – Tin cậy – Cá nhân hóa – Thuận tiện – Nhanh chóng – An tâm

---

## 2. TARGET USERS

### Primary Persona: "Minh Anh"
- **Tuổi:** 28–40, nhân viên văn phòng hoặc chuyên gia
- **Địa điểm:** Hà Nội, TP.HCM và các thành phố lớn
- **Hành vi:** Đặt phòng online qua mobile, desktop và tablet; cần quyết định nhanh, ngại đọc nhiều
- **Nhu cầu điển hình:** Gia đình 2 người lớn + 2 trẻ em, 3 ngày 2 đêm tại Đà Nẵng, ngân sách ~12 triệu VND
- **Pain point:** Mất 30–60 phút so sánh phòng, không biết gói nào phù hợp nhất, lo ngại chính sách hủy

### Secondary Persona: "Anh Tuấn"
- Cặp đôi trẻ, 25–35 tuổi, du lịch honeymoon hoặc anniversary
- Ngân sách linh hoạt hơn, quan tâm đến trải nghiệm đặc biệt và dịch vụ thêm

---

## 3. PROBLEM STATEMENT

Khách tìm gói nghỉ dưỡng đối mặt với:
1. **Quá tải lựa chọn** — hàng chục loại phòng, gói combo, ưu đãi theo mùa
2. **Thiếu tư vấn cá nhân** — không ai hỏi "bạn cần gì" để gợi ý đúng
3. **Thông tin chính sách rải rác** — hủy phòng, trẻ em, thú cưng khó tìm
4. **Không có hỗ trợ 24/7** — nhân viên tư vấn chỉ làm giờ hành chính
5. **Quy trình thanh toán phức tạp** — nhiều bước, thiếu tích hợp QR nội địa

**Hệ quả:** Tỷ lệ bỏ giỏ cao, resort mất revenue, khách mất thời gian.

---

## 4. USER JOURNEY (HAPPY PATH)

```
[1. Landing]
Minh Anh vào website TripNest AI trên điện thoại
↓
[2. Greeting]
TripNest AI chào và hỏi: "Bạn đang lên kế hoạch cho chuyến đi nào?"
↓
[3. Need Collection — 3–4 câu hỏi tự nhiên]
• Điểm đến + ngày đi/về
• Số người lớn + trẻ em (và độ tuổi trẻ em)
• Ngân sách tổng
• Mục đích: gia đình / cặp đôi / bạn bè / công tác
↓
[4. Match Score Results]
Hiển thị top 3 phòng/gói với điểm % phù hợp:
"🏆 Deluxe Family Suite — 94% phù hợp với bạn"
"🥈 Superior Garden View — 81% phù hợp"
"🥉 Premium Pool Access — 74% phù hợp"
↓
[5. Tư vấn & So sánh]
Minh Anh hỏi: "Phòng Deluxe có gì khác Superior không?"
AI giải thích rõ sự khác biệt, ưu/nhược điểm theo nhu cầu của cô
↓
[6. Policy Q&A]
"Nếu tôi cần hủy phòng trước 3 ngày thì sao?"
AI trả lời chính xác từ knowledge base
↓
[7. Quyết định]
Minh Anh chọn Deluxe Family Suite
↓
[8. Booking Form]
AI thu thập: họ tên, số điện thoại, email, yêu cầu đặc biệt
↓
[9. VietQR Payment]
Hiển thị mã QR với số tiền cụ thể, hướng dẫn quét qua app ngân hàng
(Khách tự nhập, TripNest AI không xử lý dữ liệu thẻ)
↓
[10. Confirmation]
Xác nhận đặt phòng, gửi email/summary với đầy đủ thông tin
```

---

## 5. MVP FEATURES

### F1 — Conversational Need Collection ✅ MUST
- Chat UI với streaming response (cảm giác real-time)
- Thu thập có cấu trúc: ngày, số người, ngân sách, mục đích
- Xử lý tiếng Việt tự nhiên (viết tắt, không dấu)
- Nhớ context trong suốt cuộc hội thoại

### F2 — Match Score Engine ✅ MUST
- Thuật toán chấm điểm theo 5 tiêu chí:
  - Budget fit (30%)
  - Date availability (25%)
  - Group size fit (20%)
  - Purpose fit (15%) — honeymoon, family, business
  - Amenity match (10%)
- Hiển thị % và lý do ngắn gọn

### F3 — Room & Package Comparison ✅ MUST
- So sánh 2–3 phòng side-by-side theo yêu cầu
- Highlight điểm khác biệt quan trọng theo nhu cầu user
- Hiển thị ảnh, giá, tiện nghi, included services

### F4 — Policy Q&A via RAG ✅ MUST
- Trả lời câu hỏi về: hủy phòng, check-in/out, trẻ em, thú cưng, ăn sáng, bãi xe
- Knowledge base: JSON/Markdown, dễ cập nhật
- Fallback rõ ràng khi không có thông tin

### F5 — Booking Flow ✅ MUST
- Thu thập thông tin khách: tên, SĐT, email, yêu cầu đặc biệt
- Tạo booking record với mã xác nhận
- Gửi confirmation summary trong chat

### F6 — VietQR Payment Display ✅ MUST
- Generate QR code với đúng số tiền + nội dung chuyển khoản
- Hướng dẫn khách quét qua app ngân hàng
- Hiển thị trạng thái "chờ thanh toán" → "đã thanh toán"
- Không lưu hoặc xử lý dữ liệu thẻ

### F7 — Mock Resort Data ✅ MUST (cho MVP)
- 5–10 loại phòng với đầy đủ attributes
- 3–5 gói combo (honeymoon, family, weekend)
- Seasonal promotions
- Full policy document

---

## 6. OUT OF SCOPE (V2)

- Gợi ý lịch trình nghỉ dưỡng chi tiết
- Upsell / add-on suggestions tự động
- Multi-resort / multi-property
- Admin dashboard cho resort
- Tích hợp PMS thật (Opera, RoomMaster)
- Multi-language (EN, KO, ZH)
- Mobile app native (iOS/Android)
- Loyalty program

---

## 7. SUCCESS METRICS

### Primary KPI
- **Booking Conversion Rate:** % visitor hoàn tất đặt phòng ≥ 15%
  _(baseline trung bình industry: 2–5% cho website thông thường)_

### Secondary KPIs
- **Time to Decision:** Khách chọn phòng trong < 5 phút
- **Chat Completion Rate:** % conversation đi đến bước chọn phòng ≥ 60%
- **Policy Answer Accuracy:** RAG trả lời đúng ≥ 90% câu hỏi test
- **API Cost:** < $30/tháng tại lượng test MVP

### Demo Success (4 tuần)
- [ ] End-to-end flow hoạt động từ greeting → VietQR
- [ ] Match Score hoạt động và giải thích được
- [ ] RAG trả lời đúng ≥ 10 câu hỏi policy test
- [ ] Giao diện responsive trên mobile, tablet và desktop, load < 3s

---

## 8. DESIGN DIRECTION

### UI/UX Principles
- **Responsive** — hỗ trợ đầy đủ mobile, tablet và desktop; layout tối ưu cho từng breakpoint
- **Chat-centric** — giao diện chủ đạo là chat, không phải form
- **Progressive disclosure** — không dump hết thông tin, hỏi từng bước
- **Visual Match Score** — badge % nổi bật, màu sắc theo tier (xanh/vàng/cam)
- **Trust signals** — hiển thị review, chính sách hoàn tiền, bảo mật thanh toán

### Color & Tone
- Palette: Xanh biển sâu + trắng + sand (gợi cảm giác resort biển)
- Typography: Sạch, dễ đọc trên mọi thiết bị
- Tone of voice: Thân thiện nhưng chuyên nghiệp, như một tư vấn viên thật

---

## 9. TECHNICAL CONSIDERATIONS

### Stack
| Layer | Technology | Lý do |
|-------|-----------|-------|
| Frontend | Next.js 14 + Tailwind | SSR, streaming chat, responsive (mobile/tablet/desktop) |
| Backend | FastAPI (Python) | Async, RAG-ready, type-safe |
| AI | Claude Haiku 4.5 + Prompt Caching | <$30/tháng, chất lượng cao |
| RAG | LangChain + ChromaDB | Free, embedded, dễ setup |
| Embeddings | OpenAI text-embedding-3-small | Rẻ ($0.02/1M tokens) — *thực tế đã đổi sang local `all-MiniLM-L6-v2` (no API key); xem Architecture-Current.md* |
| Payment | VietQR API (api.vietqr.vn) | 55+ ngân hàng VN, không cần thẻ |
| Database | PostgreSQL (Supabase free tier) | Booking records, session history |
| Hosting | Vercel (FE) + Fly.io (BE) | Free tier cho MVP — Fly.io không spin down |

### AI Cost Estimate (MVP)
```
Claude Haiku 4.5:
- Input: $0.80/1M tokens (với caching: ~$0.08/1M cho cached tokens)
- Output: $4.00/1M tokens
- Avg conversation: 2,000 input + 500 output tokens
- Cost/conversation: ~$0.0036 (không cache) → ~$0.0012 (có cache 80%)
- Budget $30/tháng → ~8,300–25,000 conversations ✅
```

### Data Architecture
```
knowledge_base/
├── rooms/          # JSON: id, name, capacity, price, amenities, images
├── packages/       # JSON: id, name, includes, price, validity
├── policies/       # Markdown: cancellation, children, pets, check-in
└── promotions/     # JSON: current offers, expiry dates
```

---

## 10. CONSTRAINTS

| Constraint | Chi tiết |
|-----------|---------|
| Team | 3 người — phân chia: 1 BE+RAG, 1 FE+UI, 1 AI+data+QA |
| Timeline | 4 tuần — Week 1: setup+RAG, Week 2: core chat+match, Week 3: booking+VietQR, Week 4: polish+deploy |
| API Budget | <$30/tháng — bắt buộc dùng Haiku + Prompt Caching |
| Payment | Không xử lý dữ liệu thẻ — chỉ hiển thị VietQR, khách tự nhập |
| Data | MVP dùng mock data — thiết kế API-ready để swap real data sau |
| Compliance | Không lưu CVV/card number, tuân thủ PDPA cơ bản cho dữ liệu khách |

---

## 11. DEFINITION OF DONE (MVP)

- [ ] Khách có thể hoàn tất full flow: greeting → needs → match score → chọn phòng → booking → VietQR → confirmation
- [ ] RAG trả lời đúng ít nhất 10 câu hỏi policy chuẩn
- [ ] Match Score hiển thị và có thể giải thích lý do
- [ ] UI hoạt động tốt trên mobile (iOS Safari + Android Chrome), tablet và desktop (Chrome, Firefox, Edge)
- [ ] Deployed online, có URL public để demo
- [ ] API cost ≤ $30 trong tháng đầu với lượng test thực tế
- [ ] Không có lỗ hổng bảo mật rõ ràng (không log card data, không expose API key)

---

*Bước tiếp theo: `/vibe-techdesign` — Lập kế hoạch kiến trúc kỹ thuật chi tiết*
