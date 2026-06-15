# GitHub Copilot Instructions — TripNest AI

## Project Context

TripNest AI is a Vietnamese resort booking assistant chatbot.
Stack: Next.js 14 (TypeScript) + FastAPI (Python) + Claude AI + RAG + VietQR.

## Key Rules

- NEVER store, log, or process credit card data or CVV
- NEVER hardcode API keys — use environment variables only
- All user-facing text in Vietnamese, code/logs in English
- VND amounts are always integers (no decimals)

## Tech Stack Hints

**Frontend:** Next.js 14 App Router, Tailwind CSS, shadcn/ui, Vercel AI SDK (`useChat`)
**Backend:** FastAPI with async endpoints, Pydantic v2 models, SQLAlchemy 2.x async
**AI:** Anthropic SDK, `claude-haiku-4-5-20251001`, streaming via `anthropic.messages.stream`
**RAG:** LangChain, ChromaDB embedded, local embeddings `all-MiniLM-L6-v2` (ChromaLocalEmbeddings — no API key, no OpenAI)
**Payment:** VietQR API v2 at `api.vietqr.vn/v2/generate` — display only, no card processing

## Code Patterns to Follow

### FastAPI Streaming
```python
from fastapi.responses import StreamingResponse

@router.post("/chat")
async def chat(request: ChatRequest):
    async def generate():
        async with anthropic.messages.stream(...) as stream:
            async for text in stream.text_stream:
                yield f"data: {text}\n\n"
        yield "data: [DONE]\n\n"
    return StreamingResponse(generate(), media_type="text/event-stream")
```

### Next.js Chat
```typescript
import { useChat } from 'ai/react'
const { messages, input, handleInputChange, handleSubmit } = useChat({ api: '/api/chat' })
```

### VND Formatting
```typescript
const formatVND = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
```

## What NOT to suggest

- Do not suggest GraphQL — use REST
- Do not suggest Redux — use React state + server state
- Do not suggest processing payment data on client
- Do not suggest `any` type in TypeScript
