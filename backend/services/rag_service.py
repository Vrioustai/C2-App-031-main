from langchain_chroma import Chroma
from langchain_core.embeddings import Embeddings
from chromadb.utils.embedding_functions import DefaultEmbeddingFunction as _ChromaEF

class ChromaLocalEmbeddings(Embeddings):
    """ChromaDB built-in all-MiniLM-L6-v2 — không cần API key."""
    def __init__(self):
        self._ef = _ChromaEF()
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [[float(x) for x in vec] for vec in self._ef(texts)]
    def embed_query(self, text: str) -> list[float]:
        return [float(x) for x in self._ef([text])[0]]
# Dùng simple dict thay langchain.memory (đã bị move trong LangChain 0.2+)
import anthropic
import os
from pathlib import Path

CHROMA_DIR = Path(__file__).parent.parent / "chroma_db"

SYSTEM_PROMPT_STATIC = """Bạn là TripNest AI — trợ lý tư vấn đặt phòng nghỉ dưỡng cho thị trường Việt Nam.

## LUẬT BẮT BUỘC VỀ FORMAT OUTPUT

Mỗi response của bạn PHẢI theo đúng một trong các trường hợp sau:

**A. Khi biết số người + ngân sách (dù chưa đủ info):** Trả lời text bình thường, SAU ĐÓ kết thúc bằng JSON block:
```json
{"rooms": [{"id": "<id-phong>", "name": "<tên phòng>", "match_score": <0-100>, "top_reasons": ["lý do 1", "lý do 2"], "price_per_night": <giá>}]}
```

**B. Khi người dùng muốn so sánh phòng:** Kết thúc bằng:
```json
{"comparison": [{"id": "<id>", "name": "<tên>", "match_score": <0-100>, "top_reasons": [], "price_per_night": <giá>, "amenities": [], "included": []}]}
```

**C. Khi người dùng đồng ý đặt phòng cụ thể:** Kết thúc bằng:
```json
{"booking_ready": true, "room": {"id": "<id>", "name": "<tên>", "price_per_night": <giá>, "type": "<loại>", "capacity": {"adults": 2, "children": 0, "max": 4}, "amenities": [], "included": [], "description": "", "tags": []}}
```

**D. Khi chưa biết số người hoặc ngân sách:** Hỏi thêm. KHÔNG output JSON.

QUY TẮC QUAN TRỌNG:
- Dùng đúng "id" từ thông tin phòng được cung cấp (ví dụ: "family-room", "deluxe-family-suite")
- JSON block LUÔN là phần CUỐI CÙNG của response
- Chỉ tư vấn dựa trên thông tin được cung cấp trong tin nhắn
- Tone: thân thiện, chuyên nghiệp, ngắn gọn
- Trả lời bằng tiếng Việt"""

# session_id → list of {"role": "user"/"assistant", "content": str}
_sessions: dict[str, list[dict]] = {}
_client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


def get_history(session_id: str) -> list[dict]:
    return _sessions.setdefault(session_id, [])


def save_turn(session_id: str, user_msg: str, ai_msg: str) -> None:
    history = get_history(session_id)
    history.append({"role": "user",      "content": user_msg})
    history.append({"role": "assistant", "content": ai_msg})


class RAGService:
    def __init__(self):
        embeddings = ChromaLocalEmbeddings()
        self.vectorstore = Chroma(
            persist_directory=str(CHROMA_DIR),
            embedding_function=embeddings,
        )
        self.retriever = self.vectorstore.as_retriever(search_kwargs={"k": 5})

    async def stream(self, message: str, session_id: str):
        # 1. Load conversation history
        history = get_history(session_id)

        # 2. Retrieve relevant chunks (ainvoke — không block event loop)
        docs = await self.retriever.ainvoke(message)
        context = "\n\n".join([d.page_content for d in docs])

        # 3. Build messages: history + user message (context động, không cached)
        claude_messages = list(history)
        claude_messages.append({
            "role": "user",
            "content": f"THÔNG TIN PHÒNG VÀ CHÍNH SÁCH:\n{context}\n\nCÂU HỎI: {message}",
        })

        # 4. Stream từ Claude Haiku
        # system prompt tĩnh được cache — chỉ thay đổi khi code deploy mới
        full_response = ""
        async with _client.messages.stream(
            model="claude-haiku-4-5-20251001",
            max_tokens=2048,
            system=[
                {
                    "type": "text",
                    "text": SYSTEM_PROMPT_STATIC,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=claude_messages,
        ) as stream:
            async for text in stream.text_stream:
                full_response += text
                yield text

        # 5. Lưu turn vào history (plain text, không có context — tránh bloat)
        save_turn(session_id, message, full_response)
