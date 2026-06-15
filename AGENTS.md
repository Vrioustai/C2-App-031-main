# AGENTS.md — TripNest AI

## Project Overview

| | |
|---|---|
| **Tên** | TripNest AI |
| **Mô tả** | AI trợ lý đặt phòng & tư vấn gói nghỉ dưỡng cá nhân hóa cho thị trường Việt Nam |
| **Stack** | Next.js 14 + FastAPI + Claude Haiku 4.5 + LangChain + ChromaDB + VietQR + Supabase |
| **Phase hiện tại** | Gen2 — MVP hoàn thành, đang mở rộng & chuẩn bị deploy production |
| **Goal** | AI Travel Agent đầy đủ: tư vấn → Match Score → itinerary/combo → booking → VietQR |

---

## Cách AI Assistant Nên Làm Việc

### 1. Hiểu trước, code sau
Trước khi viết code, đọc `agent_docs/project_brief.md` và file liên quan.
Nếu yêu cầu không rõ, hỏi lại thay vì đoán.

### 2. Workflow: Plan → Execute → Verify
```
[Plan]   Tóm tắt việc cần làm trong 2-3 dòng
[Execute] Viết code theo từng bước nhỏ
[Verify] Giải thích cách test để confirm hoạt động đúng
```

### 3. Nguyên tắc code
- Không thêm feature ngoài yêu cầu
- Không xử lý dữ liệu thẻ/CVV bất kỳ chỗ nào
- Luôn validate input từ user
- Comment bằng tiếng Việt nếu logic phức tạp
- Mọi API key phải lấy từ environment variable

### 4. Khi không chắc
Nói rõ "Tôi không chắc về X, đây là 2 cách tiếp cận..." thay vì tự quyết định.

---

## Context Files

| File | Mục đích |
|------|---------|
| `agent_docs/project_brief.md` | Tóm tắt dự án, vấn đề, mục tiêu |
| `agent_docs/product_requirements.md` | MVP features, user journey, success metrics |
| `agent_docs/tech_stack.md` | Stack, kiến trúc, cấu trúc thư mục |
| `agent_docs/code_patterns.md` | Patterns, conventions, ví dụ code |
| `agent_docs/testing.md` | Test strategy, eval suite RAG |
| `docs/Architecture-Current.md` | **Trạng thái Gen2 thực tế** — đọc file này trước |
| `docs/API-Reference.md` | Toàn bộ endpoints + 11 agent tools |
| `docs/KnowledgeBase-Guide.md` | Schema KB + quy trình cập nhật |
| `docs/Deployment-Guide.md` | Deploy Vercel + Fly.io |

---

## Current State (cập nhật 2026-06-11)

### MVP — hoàn thành ✅
- [x] Week 1–4: Foundation, Core AI, Booking + VietQR, Polish
- [x] End-to-end flow: greeting → needs → Match Score → booking → VietQR → confirmation
- [x] RAG pipeline (ChromaDB + LangChain), Match Score 5 tiêu chí
- [x] Deploy config sẵn sàng: `backend/Dockerfile` + `fly.toml` (Fly.io), Vercel (FE)

### Gen2 — đã build (vượt scope MVP gốc)
- [x] AgentService với **11 tools** (search_rooms, suggest_itinerary, build_combo, check_weather, save_preferences, optimize_daily_budget...)
- [x] Floating chat widget toàn site + persist history khi expand sang `/chat`
- [x] Marketing site kiểu Vinpearl: hotels, promotions, trai-nghiem, vinclub, meetings, news
- [x] Guest DNA Profile, Smart Combo Builder, PDF Itinerary export
- [x] Price Alerts, loyalty points (VinClub), email reminders (scheduler 08:00 VN)
- [x] KB mở rộng: **96 phòng / 10 thành phố**, attractions 12 thành phố có giá vé verify
- [x] Chống hallucination 5 lớp (city filter, JSON strip, unaccented matching...)

### Đang làm / tiếp theo
- [ ] Deploy production: backend lên Fly.io, frontend lên Vercel
- [x] RAG eval đầy đủ sau đợt mở rộng KB (`pytest tests/test_rag_retrieval.py` — 20/20 pass 2026-06-13, kèm 5 e2e booking tests mới trong `tests/test_e2e.py`)
- [ ] Verify VietQR với tài khoản ngân hàng thật

> Chi tiết kiến trúc hiện tại: `docs/Architecture-Current.md`

---

## KHÔNG được làm

- ❌ Lưu hoặc log CVV, số thẻ, thông tin thanh toán nhạy cảm
- ❌ Hardcode API keys vào source code
- ❌ Thêm feature lớn khi chưa thống nhất với team (scope hiện tại: xem Current State)
- ❌ Gọi LLM khi có thể dùng rule-based (validation, formatting)
- ❌ Skip error handling cho external API calls (Claude, VietQR)
- ❌ Commit trực tiếp vào `main` — luôn dùng feature branch + PR
