from fastapi import APIRouter
from pathlib import Path
import json

router = APIRouter()

_KB = Path(__file__).parent.parent / "knowledge_base" / "meetings"
_venues_cache: list[dict] | None = None
_packages_cache: list[dict] | None = None


def _load_venues() -> list[dict]:
    global _venues_cache
    if _venues_cache is None:
        _venues_cache = json.loads((_KB / "venues.json").read_text(encoding="utf-8"))
    return _venues_cache


def _load_event_packages() -> list[dict]:
    global _packages_cache
    if _packages_cache is None:
        _packages_cache = json.loads((_KB / "event_packages.json").read_text(encoding="utf-8"))
    return _packages_cache


@router.get("/meetings/venues")
async def list_venues():
    return _load_venues()


@router.get("/meetings/packages")
async def list_event_packages():
    return _load_event_packages()
