import pytest
import json
from pathlib import Path

KB_DIR = Path(__file__).parent.parent / "knowledge_base"
CHROMA_DIR = Path(__file__).parent.parent / "chroma_db"


@pytest.fixture(scope="session")
def rooms_data() -> list[dict]:
    return json.loads((KB_DIR / "rooms" / "rooms.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="session")
def retriever():
    """Khởi tạo retriever một lần cho toàn session test."""
    if not CHROMA_DIR.exists():
        pytest.skip("chroma_db chưa được tạo — chạy scripts/embed_knowledge_base.py trước")

    from langchain_chroma import Chroma
    from langchain_core.embeddings import Embeddings
    from chromadb.utils.embedding_functions import DefaultEmbeddingFunction as _ChromaEF

    class ChromaLocalEmbeddings(Embeddings):
        def __init__(self):
            self._ef = _ChromaEF()
        def embed_documents(self, texts: list[str]) -> list[list[float]]:
            return [[float(x) for x in vec] for vec in self._ef(texts)]
        def embed_query(self, text: str) -> list[float]:
            return [float(x) for x in self._ef([text])[0]]

    vectorstore = Chroma(
        persist_directory=str(CHROMA_DIR),
        embedding_function=ChromaLocalEmbeddings(),
    )
    return vectorstore.as_retriever(search_kwargs={"k": 10})
