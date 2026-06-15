# CLAUDE.md — TripNest AI

## Dự án này là gì

AI trợ lý đặt phòng nghỉ dưỡng B2C cho thị trường Việt Nam.
Stack: Next.js 14 + FastAPI + Claude Haiku 4.5 + LangChain/ChromaDB + VietQR + Supabase.

Đọc `AGENTS.md` để hiểu toàn bộ context trước khi làm việc.

## Quy tắc bắt buộc

- **Không bao giờ** xử lý, lưu hoặc log dữ liệu thẻ tín dụng/CVV
- **Không bao giờ** hardcode API key — luôn dùng `os.environ` hoặc `.env`
- **Luôn** dùng feature branch, không commit trực tiếp vào `main`
- **Luôn** validate input từ user trước khi gọi external API

## Cấu trúc thư mục

```
frontend/   → Next.js 14 (TypeScript)
backend/    → FastAPI (Python 3.11+)
agent_docs/ → Context cho AI assistants
docs/       → PRD, TechDesign, Research
```

## Khi làm việc với RAG

1. Knowledge base nằm ở `backend/knowledge_base/`
2. Chunk size: 300 tokens, overlap: 50 tokens
3. Policies viết dạng Q&A để retrieval tốt hơn
4. Luôn test với `pytest tests/test_rag_retrieval.py` sau khi thay đổi KB
5. Xem `agent_docs/testing.md` để biết 20 câu hỏi eval chuẩn

## Khi làm việc với AI/Claude API

- Model: `claude-haiku-4-5-20251001`
- Bật Prompt Caching cho system prompt (tiết kiệm 90% cost)
- Max tokens: 1024 cho chat response thông thường
- Xem `agent_docs/code_patterns.md` để biết pattern chuẩn

## Conventions

- Tiếng Việt cho user-facing text, English cho code/logs
- VND: luôn là integer (không dùng float), hiển thị với `Intl.NumberFormat`
- Dates: `YYYY-MM-DD` cho API, `DD/MM/YYYY` cho display
- Commit message: English, imperative mood

## Files quan trọng

| File | Nội dung |
|------|---------|
| `agent_docs/project_brief.md` | Tóm tắt dự án |
| `agent_docs/tech_stack.md` | Kiến trúc + endpoints |
| `agent_docs/code_patterns.md` | Code examples chuẩn |
| `agent_docs/product_requirements.md` | Features + user journey |
| `agent_docs/testing.md` | RAG eval + test checklist |
| `docs/Architecture-Current.md` | **Kiến trúc Gen2 thực tế — đọc trước tiên** |
| `docs/API-Reference.md` | Toàn bộ endpoints + 11 agent tools |
| `docs/KnowledgeBase-Guide.md` | Schema KB + quy trình cập nhật |
| `docs/Deployment-Guide.md` | Deploy Vercel + Fly.io |
| `docs/TechDesign-TripNestAI-MVP.md` | Tech design gốc (lịch sử) |
