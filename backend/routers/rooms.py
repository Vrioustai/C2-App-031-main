from fastapi import APIRouter, HTTPException
from pathlib import Path
import json

router = APIRouter()

_ROOMS_FILE = Path(__file__).parent.parent / "knowledge_base" / "rooms" / "rooms.json"
_rooms_cache: list[dict] | None = None


def _load_rooms() -> list[dict]:
    global _rooms_cache
    if _rooms_cache is None:
        _rooms_cache = json.loads(_ROOMS_FILE.read_text(encoding="utf-8"))
    return _rooms_cache


@router.get("")
async def list_rooms():
    return _load_rooms()


@router.get("/{room_id}")
async def get_room(room_id: str):
    room = next((r for r in _load_rooms() if r["id"] == room_id), None)
    if not room:
        raise HTTPException(status_code=404, detail="Phòng không tồn tại")
    return room
