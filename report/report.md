# Báo cáo tuần 2 — Team 031 (TripNest AI)

## Done — Đã hoàn thành

- Ship toàn bộ AI Agent core: 11 tools (`search_rooms`, `check_availability`, `suggest_itinerary`, `build_combo`, `optimize_daily_budget`, `save_preferences`...)
- Conversation State Machine + Hesitation Detector + Guest DNA Profile (`segment` / `travel_style` / `mood_signal`)
- Floating chat widget → full `/chat` handoff với content panel tự restore
- VietQR payment flow + Loyalty Points + Email confirmation (Resend)
- Marketing website: Home, Hotels, Promotions, Trải nghiệm, VinClub
- Gen2 upgrades: Price Anchor Strategy, Crowd Heatmap, Multi-Turn Compression, A/B Prompt Testing, Price Drop Alert, Proactive Check-in, PDF Itinerary export

## Doing — Đang làm

- Chuẩn bị deploy: Vercel (frontend) + Fly.io (backend)
- Chạy RAG eval 20 câu hỏi chuẩn (`pytest tests/test_rag_quality.py`)
- Test end-to-end mobile (iOS Safari + Android Chrome)

## Blocked — Vướng mắc

- Chưa có URL public để demo (deploy chưa xong)
- Tavily API key free tier giới hạn 1000 req/tháng — cần plan nếu traffic tăng

## Link

- Repo: https://github.com/AI20K-Build-Cohort-2/C2-App-031
- Branch: `main` (latest commit: `41ff9eb`)

## Questions — Câu hỏi cho coach

- Với RAG eval, ngoài 20 câu chuẩn trong `agent_docs/testing.md` thì coach có tiêu chí scoring cụ thể không (exact match, semantic similarity, hay manual review)?
- Khi deploy Fly.io, ChromaDB persist local có cần migrate sang hosted vector DB (Pinecone/Weaviate) không, hay SQLite + Chroma local đủ cho demo?
