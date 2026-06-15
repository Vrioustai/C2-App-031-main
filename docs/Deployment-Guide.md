# Deployment Guide — TripNest AI

> Cập nhật: 2026-06-11 | FE: Vercel | BE: Fly.io (region `sin` — Singapore)

## Kiến trúc deploy

```
Browser ──► Vercel (Next.js)  ──► Fly.io (FastAPI)  ──► Anthropic API
            tripnesttravel.online  tripnest-ai-backend     Supabase (PostgreSQL)
                                   .fly.dev                ChromaDB (volume mount)
```

Frontend **không expose** backend URL ra browser — mọi request đi qua Next.js API routes (`/api/chat`, `/api/price-alerts`) với env `BACKEND_URL` server-side.

---

## Backend — Fly.io

### File cấu hình

- `backend/Dockerfile` — Python 3.11+ image
- `backend/fly.toml` — app `tripnest-ai-backend`, region `sin`, 512MB shared CPU
- `backend/.dockerignore`

### Điểm quan trọng trong fly.toml

```toml
auto_stop_machines = false    # KHÔNG spin down (lý do chọn Fly.io thay Render)
min_machines_running = 1

[mounts]
source = "tripnest_chroma"    # Volume persist ChromaDB index
destination = "/app/chroma_db"
```

### Deploy lần đầu

```bash
cd backend
fly auth login
fly launch --no-deploy          # đã có fly.toml, chỉ tạo app
fly volumes create tripnest_chroma --region sin --size 1

# Set secrets (KHÔNG hardcode — quy tắc CLAUDE.md)
fly secrets set ANTHROPIC_API_KEY=sk-ant-...                # bắt buộc — chat
fly secrets set SUPABASE_URL=https://....supabase.co        # bookings/profiles
fly secrets set SUPABASE_KEY=...
fly secrets set DATABASE_URL=postgresql+asyncpg://postgres:...@db....supabase.co:5432/postgres
fly secrets set VIETQR_BANK_ACCOUNT=... VIETQR_BANK_BIN=... VIETQR_ACCOUNT_NAME=...
fly secrets set RESEND_API_KEY=re_...                       # email reminders (bỏ qua nếu không gửi mail)
fly secrets set RESEND_FROM=no-reply@yourdomain.com
fly secrets set TAVILY_API_KEY=tvly-...                     # web search bổ sung cho itinerary (optional)
fly secrets set CORS_ORIGINS=https://tripnesttravel.online,https://www.tripnesttravel.online,https://tripnest-ai-pearl.vercel.app

# Lưu ý: KHÔNG cần OPENAI_API_KEY — RAG dùng local embeddings (all-MiniLM-L6-v2),
# không gọi OpenAI ở runtime.

fly deploy
```

### Deploy cập nhật

```bash
cd backend
fly deploy
```

### Kiểm tra sau deploy

```bash
curl https://tripnest-ai-backend.fly.dev/health
# → {"status":"ok","service":"tripnest-ai"}
fly logs            # xem log realtime
fly status          # trạng thái machines
```

> **Lưu ý KB:** Khi cập nhật `knowledge_base/*.json`, deploy lại để ChromaDB re-index (index nằm trên volume, rebuild khi app khởi động nếu cần).

---

## Frontend — Vercel

### Env vars (Vercel Dashboard → Settings → Environment Variables)

| Biến | Giá trị | Scope |
|------|--------|-------|
| `BACKEND_URL` | `https://tripnest-ai-backend.fly.dev` | Production (server-side only) |

> Tham khảo `frontend/.env.local.example`. Không dùng prefix `NEXT_PUBLIC_` cho backend URL — giữ server-side.

### Deploy

```bash
cd frontend
vercel link        # lần đầu — link với project
vercel --prod      # hoặc push lên GitHub, Vercel auto-deploy
```

**Auto-deploy qua GitHub:** Vercel deploy mỗi khi push lên branch đã cấu hình (khuyến nghị: production track theo `main`, preview theo `dev`).

---

## Checklist trước khi deploy

- [ ] `pytest tests/test_rag_retrieval.py` pass (nếu có thay đổi KB)
- [ ] `npm run build` thành công local (frontend)
- [ ] Không có API key hardcode trong code (`git grep -i "sk-ant"` phải rỗng)
- [ ] `CORS_ORIGINS` trên Fly.io chứa domain Vercel production
- [ ] Test end-to-end: chat → search rooms → booking → VietQR trên preview URL

## Rollback

```bash
# Backend
fly releases                    # xem danh sách release
fly deploy --image <image-ref>  # rollback về image cũ

# Frontend: Vercel Dashboard → Deployments → ⋯ → "Promote to Production"
```

---

## Chi phí (free tier)

| Dịch vụ | Tier | Giới hạn |
|---------|------|---------|
| Vercel | Hobby | 100GB bandwidth/tháng |
| Fly.io | Free allowance | 3 shared VMs, 512MB |
| Supabase | Free | 500MB DB, 2 projects |
| Anthropic API | Pay-as-you-go | Budget < $30/tháng (Haiku + Prompt Caching) |
