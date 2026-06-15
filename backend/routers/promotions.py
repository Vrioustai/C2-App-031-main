from fastapi import APIRouter
from pathlib import Path
import json

router = APIRouter()

_KB = Path(__file__).parent.parent / "knowledge_base"
_promos_cache: list[dict] | None = None
_packages_cache: list[dict] | None = None


def _load_promos() -> list[dict]:
    global _promos_cache
    if _promos_cache is None:
        _promos_cache = json.loads((_KB / "promotions" / "promotions.json").read_text(encoding="utf-8"))
    return _promos_cache


def _load_packages() -> list[dict]:
    global _packages_cache
    if _packages_cache is None:
        _packages_cache = json.loads((_KB / "packages" / "packages.json").read_text(encoding="utf-8"))
    return _packages_cache


@router.get("/promotions")
async def list_promotions():
    return _load_promos()


@router.get("/packages")
async def list_packages():
    pkgs = _load_packages()
    enriched = []
    for pkg in pkgs:
        price = pkg.get("price", 0)
        original = pkg.get("original_price", price)
        savings = max(0, original - price) if original > 0 else 0
        savings_pct = round(savings / original * 100) if original > 0 else 0
        enriched.append({**pkg, "savings": savings, "savings_pct": savings_pct})
    return enriched
