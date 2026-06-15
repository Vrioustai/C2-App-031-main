from fastapi import APIRouter, Query
from pathlib import Path
import json

router = APIRouter()

_KB = Path(__file__).parent.parent / "knowledge_base"
_news_cache: list[dict] | None = None


def _load_news() -> list[dict]:
    global _news_cache
    if _news_cache is None:
        _news_cache = json.loads((_KB / "news" / "news.json").read_text(encoding="utf-8"))
    return _news_cache


@router.get("/news")
async def list_news(
    category: str | None = Query(None),
    tag: str | None = Query(None),
    limit: int = Query(20, ge=1, le=50),
    offset: int = Query(0, ge=0),
):
    articles = _load_news()
    if category and category != "all":
        articles = [a for a in articles if a.get("category") == category]
    if tag:
        articles = [a for a in articles if tag in a.get("tags", [])]
    total = len(articles)
    return {"total": total, "articles": articles[offset : offset + limit]}


@router.get("/news/{article_id}")
async def get_article(article_id: str):
    articles = _load_news()
    for a in articles:
        if a["id"] == article_id or a.get("slug") == article_id:
            return a
    from fastapi import HTTPException
    raise HTTPException(status_code=404, detail="Article not found")
