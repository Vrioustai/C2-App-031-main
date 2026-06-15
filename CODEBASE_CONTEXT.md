# TripNest AI Codebase Context

Last updated: 2026-06-13

This file is a handoff document for future developers and AI assistants. It summarizes the current codebase, runtime behavior, data flow, known risks, and the files to read before making changes.

## Project In One Paragraph

TripNest AI is a Vietnamese resort booking assistant. It combines a Next.js frontend, a FastAPI backend, Claude-powered chat, agent tools, local knowledge-base retrieval, room recommendations, booking creation, VietQR display, email reminders, loyalty points, price alerts, and travel itinerary helpers. The original MVP goal was the end-to-end flow: greeting -> need collection -> Match Score -> booking -> VietQR. The current codebase has grown beyond that into a broader AI travel agent and Vinpearl-style marketing site.

## First Files To Read

Read these before refactoring:

- `AGENTS.md`: project rules for AI assistants, scope, security constraints, and workflow.
- `CODEBASE_CONTEXT.md`: this handoff.
- `agent_docs/project_brief.md`: concise product overview (problem, solution, constraints).
- `HOW_TO_RUN.md`: local setup and run guide.
- `backend/requirements.txt`: backend dependency source used by backend setup.
- `frontend/package.json`: frontend dependencies and scripts.
- `docs/Architecture-Current.md`: current architecture notes in Vietnamese.
- `docs/API-Reference.md`: backend API reference.
- `docs/KnowledgeBase-Guide.md`: knowledge-base schema and update process.
- `agent_docs/testing.md`: expected test and QA strategy.

## Current High-Level Architecture

```text
Browser
  -> Next.js 14 frontend on port 3000
      -> app pages, chat UI, content panel, booking UI
      -> Next.js API routes under /api/*
          -> FastAPI backend on port 8000
              -> routers for chat, rooms, bookings, payment, content, admin
              -> services for agent, RAG, matching, payment, email, weather, profiles
              -> knowledge_base JSON/Markdown files
              -> SQLite local fallback or Supabase/PostgreSQL in production
              -> ChromaDB local vector index
              -> Anthropic Claude Haiku for AI chat
              -> VietQR API for QR generation
              -> Resend for email
```

## Repository Map

```text
backend/
  main.py
  db/
  models/
  routers/
  services/
  scripts/
  tests/
  knowledge_base/

frontend/
  app/
  components/
  lib/
  public/

agent_docs/
docs/
scripts/
```

### Root Files

- `AGENTS.md`: active AI collaboration rules.
- `CLAUDE.md`: Claude-specific guidance.
- `README.md`: cohort starter-template scaffolding (hooks/logging). Has a TripNest header pointing to the real docs, but `AGENTS.md` + `agent_docs/` remain the source of project truth.
- `HOW_TO_RUN.md`: local run instructions.
- `WORKLOG.md`, `JOURNAL.md`: course/project logs.

## Backend Context

The backend is a FastAPI app.

### Entry Point

`backend/main.py`

- Loads `backend/.env`.
- Creates the FastAPI app.
- Sets CORS from `CORS_ORIGINS`.
- Initializes database tables through `profile_service.init_db()`.
- Creates `app.state.agent = AgentService()`.
- Starts a daily reminder scheduler at 08:00 Vietnam time.
- Registers routers:
  - `/chat`
  - `/bookings`
  - `/payment`
  - `/rooms`
  - `/admin`
  - `/promotions`
  - `/news`
  - `/meetings`
  - `/price-alerts`
- Exposes `GET /health`.

### Database Layer

`backend/db/database.py`

- Uses `DATABASE_URL` when present.
- Falls back to local SQLite: `sqlite+aiosqlite:///./tripnest_dev.db`.
- Provides `engine`, `AsyncSessionLocal`, `Base`, and `get_db()`.

`backend/models/booking_db.py`

- SQLAlchemy table `bookings`.
- Fields include guest info, room info, dates, total price, status, confirmation code, reminder flag, email flag, and created time.

`backend/models/profile.py`

- SQLAlchemy table `user_profiles`.
- Stores session profile data, loyalty points, segment, travel style, price sensitivity, and mood signal.

### API Models

`backend/models/booking.py`

- `BookingCreate` validates guest name, Vietnamese phone pattern, email, room id, dates, guest counts, total price, and special request.
- `BookingResponse` returns id, guest name, room id, check-in/out, total price, status, and confirmation code.

`backend/models/chat.py`

- Request model for chat streaming.

`backend/models/room.py`

- Room-related Pydantic models.

### Routers

`backend/routers/chat.py`

- `POST /chat`.
- Reads `request.app.state.agent`.
- Streams plain text chunks from `AgentService.stream`.
- On exception, logs server-side and yields a Vietnamese system error.

`backend/routers/bookings.py`

- `POST /bookings` creates a booking id and confirmation code.
- Uses an in-memory `_bookings` dict and attempts to persist to DB.
- `GET /bookings/{booking_id}` loads from memory first, then DB.
- Current caveat: DB write failures are non-fatal, so a booking may be returned successfully but disappear after process restart if persistence failed.

`backend/routers/payment.py`

- `POST /payment/vietqr` generates QR data.
- `POST /payment/confirm/{booking_id}` marks a booking paid when confirmation code matches.
- `GET /payment/status/{booking_id}` returns payment status.
- Current caveat: confirmation is a demo-style flow and does not verify a real bank transaction.

`backend/routers/rooms.py`

- Loads `knowledge_base/rooms/rooms.json`.
- `GET /rooms` lists rooms.
- `GET /rooms/{room_id}` returns one room.

`backend/routers/promotions.py`

- Serves promotions and packages from knowledge-base JSON.

`backend/routers/news.py`

- Serves travel/news content.

`backend/routers/meetings.py`

- Serves meeting venues and event packages.

`backend/routers/price_alerts.py`

- Creates, lists, and deletes price alerts.

`backend/routers/admin.py`

- Exposes manual reminder execution.

### Services

`backend/services/agent_service.py`

This is the largest and most important backend file. It implements the current Claude agent loop.

Key responsibilities:

- Stores in-memory chat sessions with TTL eviction.
- Loads room/package/attraction data from knowledge-base files.
- Builds system prompts and dynamic context blocks.
- Detects some guest facts, such as names, from Vietnamese or unaccented Vietnamese text.
- Maintains conversation state labels.
- Handles hesitation detection.
- Streams Claude responses.
- Executes agent tools.
- Emits `[AGENT: ...]` markers that the frontend renders as progress chips.
- Emits structured JSON blocks that the frontend parses into right-panel views.

Current agent tools include:

- `search_rooms`
- `check_availability`
- `calculate_best_price`
- `get_policy`
- `trigger_booking_form`
- `suggest_itinerary`
- `check_weather`
- `suggest_packages`
- `save_preferences`
- `build_combo`
- `optimize_daily_budget`

Refactor note: this file mixes prompt construction, session memory, data loading, tool schema, tool execution, business rules, and UI JSON payload formatting. It is the main candidate for decomposition.

`backend/services/rag_service.py`

- Older RAG service using ChromaDB and Anthropic streaming.
- Defines `ChromaLocalEmbeddings`.
- Still imported by `agent_service.py` for embeddings.
- May be partially superseded by `AgentService`.

`backend/services/match_score.py`

- Calculates match scores for rooms.
- Scoring intent from docs: budget 30 percent, availability 25 percent, group size 20 percent, purpose 15 percent, amenities 10 percent.
- Covered by `backend/tests/test_match_score.py`.

`backend/services/vietqr_service.py`

- Calls VietQR API or returns a mock image URL when bank env vars are missing.
- Uses `VIETQR_BANK_ACCOUNT`, `VIETQR_ACCOUNT_NAME`, and `VIETQR_BANK_BIN`.
- Current caveat: QR addInfo uses the booking id prefix, while the UI tells users to transfer with the confirmation code.

`backend/services/email_service.py`

- Sends booking confirmation and reminders through Resend.
- Skips gracefully when `RESEND_API_KEY` is not configured.

`backend/services/reminder_service.py`

- Finds bookings needing reminders and sends check-in reminders.
- Called by the daily scheduler and admin route.

`backend/services/profile_service.py`

- Initializes database schema.
- Performs simple column-add migrations.
- Gets/saves user profile data.
- Adds loyalty points after confirmed payment.

`backend/services/weather_service.py`

- Gets forecast data for the resort city using env defaults.

### Knowledge Base

Location: `backend/knowledge_base/`

Current data areas:

- `rooms/rooms.json`: room inventory and mock pricing.
- `packages/packages.json`: combo packages.
- `promotions/promotions.json`: promotions.
- `policies/policies.md`: policy Q&A and resort rules.
- `news/news.json`: travel content.
- `meetings/venues.json`: event venues.
- `meetings/event_packages.json`: event packages.
- `attractions/attractions.json`: attractions and itinerary data.

`backend/scripts/embed_knowledge_base.py`

- Rebuilds the ChromaDB vector index from knowledge-base files.
- Uses local Chroma embeddings.
- Creates `backend/chroma_db`.

### Backend Tests

Existing backend tests (37 total, all passing):

- `backend/tests/test_rag_retrieval.py` — 20 RAG retrieval-quality questions.
- `backend/tests/test_match_score.py` — 12 match-score scoring tests.
- `backend/tests/test_e2e.py` — 5 end-to-end booking-flow tests (booking → VietQR → confirm, deterministic, no LLM call).
- `backend/tests/conftest.py` — shared fixtures.

Current test gap:

- `test_e2e.py` covers the deterministic booking/payment happy path + negative cases (wrong code 403, missing booking 404, amount ≤ 0 400, bad phone 422), but does **not** yet verify server-side price integrity (price is still client-trusted — see P1 below).
- No test verifies QR transfer content alignment with UI (see P1 QR mismatch below).
- No frontend test for the JSON payload parser variants.

## Frontend Context

The frontend is a Next.js 14 app with App Router, React 18, TypeScript, Tailwind CSS, and `ai/react`.

### App Routes

`frontend/app/page.tsx`

- Marketing home page.
- Renders Navbar, Hero, Search, Destinations, Featured Rooms, AI CTA, Footer.

`frontend/app/chat/page.tsx`

- Full chat experience using `AppLayout`.

Other pages:

- `/hotels`
- `/promotions`
- `/news`
- `/meetings`
- `/trai-nghiem`
- `/vinclub`
- `/login`
- `/itinerary/print`

### Frontend API Routes

`frontend/app/api/chat/route.ts`

- Server-side proxy to `POST {BACKEND_URL}/chat`.
- Requires `messages` and `session_id`.
- Sends only the latest message content to the backend.
- Streams backend response as `text/plain`.
- `maxDuration = 60` for long agent tool runs.

`frontend/app/api/price-alerts/route.ts`

- Proxies price-alert requests to backend.

### Shared Frontend Libraries

`frontend/lib/api.ts`

- Browser-side API client using `NEXT_PUBLIC_API_URL`.
- Provides fetchers for rooms, meetings, news, promotions, packages, bookings, VietQR, and payment confirmation.

Important note:

- Some frontend calls go directly to `NEXT_PUBLIC_API_URL`; chat goes through `/api/chat` using server-side `BACKEND_URL`.
- Deployment docs say backend URL should be server-side only. The current code still uses `NEXT_PUBLIC_API_URL` for browser-side calls, so this is a design inconsistency to resolve in a refactor.

`frontend/lib/session.ts`

- Creates or retrieves a persistent `session_id` from localStorage.

`frontend/lib/parse-room-data.ts`

- Parses structured JSON blocks from AI responses.
- Converts JSON blocks into `ContentView`.
- Recognized view payloads:
  - `booking_ready`
  - `comparison`
  - `rooms`
  - `itinerary_context`
  - `packages_context`
  - `combo_context`

`frontend/lib/types.ts`

- Defines main frontend domain types and `ContentView`.

`frontend/lib/extract-guest-info.ts`

- Extracts guest name, phone, and email from chat messages to prefill booking forms.

`frontend/lib/quick-replies.ts`

- Generates chips/quick replies based on assistant output.

`frontend/lib/utils.ts`

- Utility functions such as currency formatting.

### Core Layout And Chat Components

`frontend/components/Layout/AppLayout.tsx`

- Main chat page layout.
- Uses `useChat` from Vercel AI SDK.
- Manages `contentView`, previous view, saved booking form data, session id, proactive nudges, and query-param search handoff.
- Parses assistant JSON blocks after streaming finishes.
- Renders desktop content panel and mobile/tablet bottom sheet.
- On payment success, appends a hidden `__PAYMENT_SUCCESS__...` user message to trigger itinerary follow-up.

`frontend/components/Layout/ContentPanel.tsx`

- Renders the right-side content based on `ContentView`.
- View types:
  - match scores
  - comparison
  - booking form
  - VietQR
  - itinerary
  - packages
  - combo

`frontend/components/Layout/BottomSheet.tsx`

- Mobile/tablet version of the content panel.

`frontend/components/Chat/MessageBubble.tsx`

- Displays chat messages.
- Strips JSON blocks and agent markers from user-visible text.
- Renders `[AGENT: ...]` markers as progress/status chips.

`frontend/components/Chat/InputBar.tsx`

- Chat input UI.

### Booking And Payment UI

`frontend/components/Booking/BookingForm.tsx`

- Multi-step booking form.
- Validates name, phone, email, check-in, check-out, adults, and children on the client.
- Calculates nights and total price client-side.
- Calls `createBooking`.
- Then calls `createVietQR`.
- Switches content view to VietQR display.

Current caveat:

- The backend currently trusts the client-sent `total_price`, so refactor should move authoritative price calculation to backend.

`frontend/components/Booking/VietQRDisplay.tsx`

- Shows QR code, amount, confirmation code, payment instructions, countdown, print button, and simulated payment button.
- Calls `confirmPayment`.
- Current caveat:
  - UI transfer content uses confirmation code.
  - Backend QR addInfo uses booking id prefix.
  - The payment success button is a demo mechanism and should be gated before production.

### Room, Package, Combo, Itinerary Components

- `RoomCard/MatchScoreList.tsx`
- `RoomCard/MatchScoreCard.tsx`
- `RoomCard/CompareTable.tsx`
- `Package/PackagePanel.tsx`
- `Combo/ComboPanel.tsx`
- `Itinerary/ItineraryPanel.tsx`
- `PriceAlert/PriceAlertModal.tsx`

These are driven by backend JSON payloads or API fetches.

### Static Assets

`frontend/public/` contains:

- Intentional public images and video assets.
- Many scraped Vinpearl HTML pages and asset folders.

Refactor note:

- The scraped static assets make the repository very large. Consider moving unused scraped files out of the app if they are only source references.

## Main End-To-End Flows

### Chat And Recommendation Flow

1. User sends chat message in `/chat` or floating widget.
2. Frontend posts to `/api/chat` with `session_id`.
3. Next.js route proxies latest message to FastAPI `/chat`.
4. FastAPI streams from `AgentService.stream`.
5. Agent may call tools such as room search or policy retrieval.
6. Backend emits:
   - regular assistant text
   - `[AGENT: ...]` markers
   - fenced JSON blocks
7. `MessageBubble` hides raw markers/JSON from text.
8. `AppLayout` parses the final assistant message.
9. `ContentPanel` or `BottomSheet` renders room cards, comparison, booking form, itinerary, packages, or combo UI.

### Booking And VietQR Flow

1. Agent emits `booking_ready` JSON or user selects a room card.
2. Frontend opens `BookingForm`.
3. User enters guest info, dates, guest counts, and special request.
4. Frontend calculates total price.
5. Frontend calls `POST /bookings`.
6. Backend creates `booking_id` and `confirmation_code`.
7. Frontend calls `POST /payment/vietqr`.
8. Backend returns QR data URL.
9. Frontend shows `VietQRDisplay`.
10. Demo button calls `POST /payment/confirm/{booking_id}`.
11. Backend marks booking paid, sends email if configured, and awards loyalty points.

Refactor target:

- Backend should own price calculation and QR amount.
- QR transfer content should use one canonical reference across backend and UI.
- Real payment confirmation should be separate from demo confirmation.

### Booking / Payment TODO Notes

Payment simulation is accepted for the MVP demo, but the code should keep that boundary obvious:

- Keep the payment confirmation button labeled as simulated/demo-only.
- Do not present simulated confirmation as real bank reconciliation.
- Before production, replace or gate `/payment/confirm/{booking_id}` with a real verification path.
- Move price calculation from the browser to the backend before accepting real payments.
- Generate VietQR from the stored booking amount, not from a client-submitted amount.
- Use one canonical transfer reference across backend QR payloads, frontend instructions, email, and admin/reconciliation notes.

### RAG / Policy Flow

1. Agent calls `get_policy`.
2. ChromaDB retriever fetches relevant policy chunks.
3. Agent summarizes answer.
4. Prompt tells agent to admit when the knowledge base has no answer.

### Itinerary Flow

1. Agent calls `suggest_itinerary`.
2. Service combines internal attraction data with optional Tavily web search.
3. Backend emits itinerary text and `itinerary_context` JSON.
4. Frontend renders `ItineraryPanel`.
5. Print route can export/print itinerary.

### Reminder Flow

1. `main.py` starts `_reminder_scheduler`.
2. Scheduler runs daily at 08:00 Vietnam time.
3. `reminder_service` finds eligible bookings.
4. `email_service` sends reminders if Resend is configured.

## Environment Variables

### Backend

`backend/.env`

```env
ANTHROPIC_API_KEY=
TAVILY_API_KEY=
OPENAI_API_KEY=
SUPABASE_URL=
SUPABASE_KEY=
DATABASE_URL=
VIETQR_BANK_ACCOUNT=
VIETQR_BANK_BIN=
VIETQR_ACCOUNT_NAME=
RESEND_API_KEY=
RESEND_FROM=
CORS_ORIGINS=http://localhost:3000
```

Notes:

- `ANTHROPIC_API_KEY` is required for real chat.
- `DATABASE_URL` can be blank for local SQLite fallback.
- `VIETQR_*` is required for real VietQR account data.
- `RESEND_API_KEY` is required for real email.
- `TAVILY_API_KEY` is optional and used by itinerary/search helper features.

### Frontend

`frontend/.env.local`

```env
BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Notes:

- `BACKEND_URL` is server-side for Next.js API routes.
- `NEXT_PUBLIC_API_URL` is exposed to the browser and currently used by `frontend/lib/api.ts`.

## Local Run Summary

Backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/embed_knowledge_base.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

Health check:

```powershell
Invoke-RestMethod http://localhost:8000/health
```

Expected:

```json
{"status":"ok","service":"tripnest-ai"}
```

## Test And Verification

Backend:

```powershell
cd backend
pytest
```

Frontend:

```powershell
cd frontend
npm run lint
npm run build
```

Manual QA before demo:

- Chat can greet and collect needs.
- Room recommendations render in content panel.
- Policy Q&A uses knowledge base and does not invent unsupported policy details.
- Booking form validates phone/email/date.
- VietQR displays the correct amount.
- Confirmation flow works in demo mode.
- No card/CVV data is requested, stored, or logged.

## Current Known Risks Before Refactor

These came from the latest code review pass.

### P1: QR Transfer Content Mismatch

`backend/services/vietqr_service.py` uses:

```text
TRIPNEST {booking_id_prefix}
```

The frontend UI uses:

```text
TRIPNEST {confirmation_code}
```

This can break payment reconciliation. Pick one canonical transfer reference and use it everywhere.

### P1: Client-Trusted Booking Price

`BookingForm.tsx` calculates `total_price` and sends it to `/bookings`. The backend accepts it as-is. `/payment/vietqr` also accepts arbitrary amount. A malicious or buggy client can create underpriced bookings or QR codes.

Recommended fix:

- Backend loads room by `room_id`.
- Backend validates check-in/check-out.
- Backend calculates nights and total price.
- Backend stores price.
- QR endpoint uses stored booking amount, not a request amount.

### P1: Demo Payment Confirmation

`/payment/confirm/{booking_id}` marks a booking paid if confirmation code matches. This does not verify real payment status. Keep this for demo only behind an environment flag, or replace with real reconciliation/webhook/manual admin flow.

### P2: Hidden Booking Persistence Failure

`bookings.py` catches DB write failures and still returns success because the booking exists in memory. If the backend restarts, that booking can disappear.

Recommended fix:

- In production, fail booking creation if DB persistence fails.
- Allow in-memory fallback only in explicit dev mode.

### P2: Tracked AI Logs — RESOLVED

`.gitignore` now ignores `**/.ai-log/` (covers nested log folders), and no nested `.ai-log/*.jsonl` files are tracked in git anymore. Kept here for history; re-check `git ls-files | grep .ai-log` if logs reappear.

### P2: Oversized Generated/Static Artifacts — PARTIALLY RESOLVED

- `repomix-output.xml` — removed and now gitignored (no longer in the repo).
- `frontend/tsconfig.tsbuildinfo` — gitignored.
- Remaining: scraped HTML/static asset folders in `frontend/public` still bulk up the repo.

Recommended fix for the remainder:

- Keep only runtime-needed public assets.
- Move source scrape references to external storage or a separate data folder if needed.

## Refactor Suggestions

Refactor in this order:

1. Booking and payment integrity
   - Server-owned pricing.
   - Canonical transfer reference.
   - Explicit demo payment mode.
   - Booking persistence should be reliable.

2. Split `agent_service.py`
   - `agent/prompt.py`
   - `agent/session_memory.py`
   - `agent/tools/schema.py`
   - `agent/tools/executors.py`
   - `agent/ui_payloads.py`
   - `agent/service.py`

3. Normalize API access
   - Decide whether browser calls backend directly or always through Next.js API routes.
   - Deployment docs currently prefer server-side proxy.

4. Add missing tests
   - Booking price calculation.
   - VietQR amount and transfer content.
   - Payment confirmation mode.
   - Booking DB persistence failure behavior.
   - Frontend parser for all JSON payload variants.

5. Repository cleanup
   - Remove tracked logs.
   - Ignore generated files.
   - Reduce public scraped assets.

## Rules For Future AI Assistants

- Read `AGENTS.md` and this file before refactoring.
- Do not hardcode API keys.
- Do not request or store CVV/card data.
- Do not add out-of-scope features while refactoring.
- Prefer small changes with tests around risky flows.
- Preserve Vietnamese user-facing behavior unless asked otherwise.
- Treat booking/payment as high-risk code.
- Keep environment-specific behavior behind explicit env flags.
- When changing agent JSON payloads, update `frontend/lib/parse-room-data.ts` and affected `ContentView` types.

## Useful Search Terms

When navigating the repo, these are helpful:

```text
AgentService
TOOLS
tool_use
booking_ready
combo_context
itinerary_context
create_booking
create_vietqr
confirm_payment
total_price
confirmation_code
ChromaLocalEmbeddings
getOrCreateSessionId
tryParseRoomData
ContentView
```
