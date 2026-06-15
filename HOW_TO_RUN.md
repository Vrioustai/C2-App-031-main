# How To Run TripNest AI

This quick guide is for local development and basic smoke checks.

## Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/embed_knowledge_base.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Health check:

```powershell
Invoke-RestMethod http://localhost:8000/health
```

Expected response:

```json
{"status":"ok","service":"tripnest-ai"}
```

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

## Simple Smoke Test

1. Open `http://localhost:3000/chat`.
2. Send: `Gia đình 4 người, 3 đêm, ngân sách 12 triệu`.
3. Confirm the assistant returns room suggestions and the content panel shows match cards.
4. Select a room and complete the booking form with test guest info.
5. Confirm the VietQR screen appears with the MVP demo mode label.
6. Click the simulated payment button and confirm the success state appears.

MVP note: payment confirmation is simulated for demos. Do not treat it as real bank reconciliation.
