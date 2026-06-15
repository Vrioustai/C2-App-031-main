"""
Smoke test nhanh — chạy trước khi start server để verify pipeline hoạt động.
Không cần server running. Cần: chroma_db đã build + .env có API keys.

Usage: cd backend && python scripts/smoke_test.py
"""
import asyncio
import os
import sys
from pathlib import Path

# Thêm backend/ vào sys.path để import services, models, v.v.
sys.path.insert(0, str(Path(__file__).parent.parent))

from dotenv import load_dotenv

load_dotenv()

CHROMA_DIR = Path(__file__).parent.parent / "chroma_db"


def check_env():
    print("1️⃣  Kiểm tra environment variables...")
    missing = []
    for key in ["ANTHROPIC_API_KEY", "OPENAI_API_KEY"]:
        if not os.getenv(key):
            missing.append(key)
    if missing:
        print(f"   ❌ Thiếu: {', '.join(missing)}")
        return False
    print("   ✅ API keys OK")
    return True


def check_chroma():
    print("2️⃣  Kiểm tra ChromaDB...")
    if not CHROMA_DIR.exists():
        print(f"   ❌ {CHROMA_DIR} chưa tồn tại")
        print("   → Chạy: python scripts/embed_knowledge_base.py")
        return False
    print(f"   ✅ ChromaDB tồn tại tại {CHROMA_DIR}")
    return True


def check_retrieval():
    print("3️⃣  Kiểm tra RAG retrieval...")
    try:
        from langchain_chroma import Chroma
        from langchain_openai import OpenAIEmbeddings

        embeddings = OpenAIEmbeddings(
            model="text-embedding-3-small",
            api_key=os.getenv("OPENAI_API_KEY"),
        )
        vectorstore = Chroma(
            persist_directory=str(CHROMA_DIR),
            embedding_function=embeddings,
        )
        retriever = vectorstore.as_retriever(search_kwargs={"k": 3})
        docs = retriever.invoke("phòng gia đình 4 người")

        if not docs:
            print("   ❌ Retriever trả về 0 documents — KB chưa được embed?")
            return False

        print(f"   ✅ Retrieval OK — {len(docs)} docs cho query 'phòng gia đình'")
        print(f"   Top result: {docs[0].page_content[:80]}...")
        return True
    except Exception as e:
        print(f"   ❌ Lỗi retrieval: {e}")
        return False


async def check_claude():
    print("4️⃣  Kiểm tra Claude API (1 message ngắn)...")
    try:
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        response = await client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=50,
            messages=[{"role": "user", "content": "Trả lời 'OK' bằng tiếng Việt"}],
        )
        text = response.content[0].text.strip()
        print(f"   ✅ Claude OK — Response: '{text}'")
        return True
    except Exception as e:
        print(f"   ❌ Lỗi Claude API: {e}")
        return False


def check_match_score():
    print("5️⃣  Kiểm tra Match Score...")
    try:
        from services.match_score import rank_rooms
        import json

        rooms = json.loads(
            (Path(__file__).parent.parent / "knowledge_base" / "rooms" / "rooms.json")
            .read_text(encoding="utf-8")
        )
        needs = {
            "adults": 2, "children": 2,
            "budget": 12_000_000, "nights": 3,
            "purpose": "family",
        }
        ranked = rank_rooms(rooms, needs)
        top = ranked[0]
        print(f"   ✅ Match Score OK — Top pick: '{top['room_id']}' ({top['match_score']}%)")
        print(f"   Lý do: {top['top_reasons']}")
        return True
    except Exception as e:
        print(f"   ❌ Lỗi Match Score: {e}")
        return False


async def main():
    print("=" * 55)
    print("  TripNest AI — Smoke Test")
    print("=" * 55)

    results = [
        check_env(),
        check_chroma(),
        check_retrieval(),
        await check_claude(),
        check_match_score(),
    ]

    passed = sum(results)
    total = len(results)

    print("=" * 55)
    if passed == total:
        print(f"✅ Tất cả {total}/{total} checks PASSED — sẵn sàng chạy server!")
        print("   → uvicorn main:app --reload")
    else:
        print(f"⚠️  {passed}/{total} checks passed — fix lỗi trên trước khi start server")
    print("=" * 55)


if __name__ == "__main__":
    asyncio.run(main())
