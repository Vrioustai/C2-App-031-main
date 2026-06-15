"""
Chạy một lần để embed knowledge base vào ChromaDB.
Usage: cd backend && python scripts/embed_knowledge_base.py
"""
import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from chromadb.utils.embedding_functions import DefaultEmbeddingFunction as _ChromaEF

class ChromaLocalEmbeddings(Embeddings):
    """Wrapper dùng ChromaDB's built-in all-MiniLM-L6-v2 — không cần API key."""
    def __init__(self):
        self._ef = _ChromaEF()
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [[float(x) for x in vec] for vec in self._ef(texts)]
    def embed_query(self, text: str) -> list[float]:
        return [float(x) for x in self._ef([text])[0]]

load_dotenv()

KB_DIR = Path(__file__).parent.parent / "knowledge_base"
CHROMA_DIR = Path(__file__).parent.parent / "chroma_db"


def load_rooms() -> list[Document]:
    rooms_path = KB_DIR / "rooms" / "rooms.json"
    if not rooms_path.exists():
        print("⚠️  rooms.json không tồn tại — bỏ qua")
        return []

    rooms = json.loads(rooms_path.read_text(encoding="utf-8"))
    docs = []
    for room in rooms:
        amenities = room.get("amenities", [])
        tags = room.get("tags", [])
        price_m = room["price_per_night"] // 1_000_000

        # Build natural-language search hints so Vietnamese queries match better
        hints: list[str] = [f"giá {price_m} triệu mỗi đêm", f"phòng {room['type']}"]
        if "private pool" in amenities or "private-pool" in amenities:
            hints += ["hồ bơi riêng", "private pool", "có hồ bơi riêng"]
        if "pool" in amenities or "infinity pool" in amenities:
            hints += ["hồ bơi", "bơi lội"]
        if "ocean view" in amenities or "sea view" in amenities:
            hints += ["view biển", "nhìn ra biển"]
        if "family" in tags or "kids-friendly" in tags:
            hints += ["phòng gia đình", "cho trẻ em", "gia đình 4 người", "phù hợp gia đình"]
        if "honeymoon" in tags or "couple" in tags or "romantic" in tags:
            hints += ["honeymoon", "lãng mạn", "cặp đôi", "trăng mật"]
        if "business" in tags:
            hints += ["công tác", "business", "làm việc"]
        if "budget-friendly" in tags or price_m <= 2:
            hints += ["phòng rẻ nhất", "giá rẻ", "tiết kiệm", "phòng giá thấp nhất"]

        # Build Vietnamese FAQ lines that mirror natural user queries
        faq: list[str] = []
        if "private pool" in amenities or "private-pool" in amenities:
            faq.append("Phòng nào có hồ bơi riêng? " + room["name"] + " có hồ bơi riêng (private pool).")
            faq.append("Phòng có bể bơi riêng không? Có, " + room["name"] + " có hồ bơi riêng.")
        if "family" in tags or "kids-friendly" in tags:
            cap = room["capacity"]
            faq.append(f"Phòng nào phù hợp cho gia đình? {room['name']} phù hợp cho gia đình {cap['max']} người.")
            faq.append(f"Phòng gia đình 4 người ngân sách 10 triệu: {room['name']} giá {price_m} triệu mỗi đêm.")
            faq.append(f"Phòng cho 2 người lớn 2 trẻ em: {room['name']}.")
        if "budget-friendly" in tags or price_m <= 1.5:
            faq.append(f"Phòng rẻ nhất là {room['name']}, giá {price_m} triệu mỗi đêm.")
            faq.append(f"Phòng giá thấp nhất: {room['name']} — {price_m} triệu/đêm.")
            faq.append(f"Phòng rẻ nhất còn trống cuối tuần này là phòng nào? {room['name']} là phòng có giá rẻ nhất, còn trống cuối tuần, phù hợp tiết kiệm.")
            faq.append(f"Phòng nào rẻ nhất còn trống? {room['name']} giá {price_m} triệu — rẻ nhất resort, thường còn phòng.")

        content = (
            f"ID: {room['id']}\n"
            f"Phòng: {room['name']}\n"
            f"Loại: {room['type']}\n"
            f"Sức chứa: {room['capacity']['adults']} người lớn, {room['capacity']['children']} trẻ em (tối đa {room['capacity']['max']})\n"
            f"Giá: {room['price_per_night']:,} VND/đêm\n"
            f"Tiện nghi: {', '.join(amenities)}\n"
            f"Bao gồm: {', '.join(room['included'])}\n"
            f"Mô tả: {room['description']}\n"
            f"Tags: {', '.join(tags)}\n"
            f"Từ khóa: {', '.join(hints)}"
        )
        docs.append(Document(
            page_content=content,
            metadata={"source": "rooms", "room_id": room["id"], "category": "room"},
        ))
        # FAQ as separate doc so each Q&A gets its own embedding vector
        if faq:
            docs.append(Document(
                page_content=f"Phòng: {room['name']}\n" + "\n".join(faq),
                metadata={"source": "rooms", "room_id": room["id"], "category": "room"},
            ))
    print(f"✅ Loaded {len(docs)} rooms")
    return docs


def load_packages() -> list[Document]:
    packages_path = KB_DIR / "packages" / "packages.json"
    if not packages_path.exists():
        print("⚠️  packages.json không tồn tại — bỏ qua")
        return []

    packages = json.loads(packages_path.read_text(encoding="utf-8"))
    docs = []
    for pkg in packages:
        price_str = pkg.get("price_note") or f"{pkg['price']:,} VND"
        content = (
            f"Gói: {pkg['name']}\n"
            f"Bao gồm: {', '.join(pkg['includes'])}\n"
            f"Giá: {price_str}\n"
            f"Thời hạn: {pkg.get('validity', 'Liên hệ')}\n"
            f"Tags: {', '.join(pkg.get('tags', []))}"
        )
        docs.append(Document(
            page_content=content,
            metadata={"source": "packages", "package_id": pkg["id"], "category": "package"},
        ))
    print(f"✅ Loaded {len(docs)} packages")
    return docs


def load_policies() -> list[Document]:
    policies_path = KB_DIR / "policies" / "policies.md"
    if not policies_path.exists():
        print("⚠️  policies.md không tồn tại — bỏ qua")
        return []

    text = policies_path.read_text(encoding="utf-8")
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=300,
        chunk_overlap=50,
        separators=["\n## ", "\n\n", "\n"],
    )
    chunks = splitter.split_text(text)
    docs = [
        Document(
            page_content=chunk,
            metadata={"source": "policies", "category": "policy"},
        )
        for chunk in chunks
    ]
    print(f"✅ Loaded {len(docs)} policy chunks")
    return docs


def load_promotions() -> list[Document]:
    promos_path = KB_DIR / "promotions" / "promotions.json"
    if not promos_path.exists():
        print("⚠️  promotions.json không tồn tại — bỏ qua")
        return []

    promos = json.loads(promos_path.read_text(encoding="utf-8"))
    docs = []
    for promo in promos:
        content = (
            f"Ưu đãi: {promo['name']}\n"
            f"Giảm: {promo['discount']}\n"
            f"Áp dụng: {promo.get('applies_to', 'Tất cả phòng')}\n"
            f"Hết hạn: {promo.get('expires', 'Liên hệ')}\n"
            f"Điều kiện: {promo.get('conditions', 'Không có')}"
        )
        docs.append(Document(
            page_content=content,
            metadata={"source": "promotions", "category": "promotion"},
        ))
    print(f"✅ Loaded {len(docs)} promotions")
    return docs


def main():
    print("🔄 Bắt đầu embed knowledge base...")

    all_docs = []
    all_docs.extend(load_rooms())
    all_docs.extend(load_packages())
    all_docs.extend(load_policies())
    all_docs.extend(load_promotions())

    if not all_docs:
        print("❌ Không có document nào để embed — kiểm tra knowledge_base/")
        sys.exit(1)

    print(f"\n📦 Tổng: {len(all_docs)} documents → embedding...")

    embeddings = ChromaLocalEmbeddings()

    # Xoá index cũ nếu có
    if CHROMA_DIR.exists():
        import shutil
        shutil.rmtree(CHROMA_DIR)
        print("🗑️  Đã xoá ChromaDB cũ")

    vectorstore = Chroma.from_documents(
        documents=all_docs,
        embedding=embeddings,
        persist_directory=str(CHROMA_DIR),
    )

    print(f"✅ Đã embed {len(all_docs)} documents vào ChromaDB tại {CHROMA_DIR}")
    print("🚀 Chạy 'uvicorn main:app --reload' để khởi động server")


if __name__ == "__main__":
    main()
