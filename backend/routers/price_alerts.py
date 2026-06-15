import json
import logging
import secrets
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator
from datetime import datetime, timedelta, timezone

from routers.push import get_tokens_for_email, send_expo_push

logger = logging.getLogger(__name__)
router = APIRouter()

_ROOMS_PATH = Path(__file__).parent.parent / "knowledge_base" / "rooms" / "rooms.json"

# In-memory store — cleared on restart; production would use DB/Redis
_alerts: dict[str, dict] = {}  # alert_id → alert_data

_MAX_ALERTS_PER_EMAIL = 10
_ALERT_TTL_DAYS = 30


class PriceAlertCreate(BaseModel):
    room_id:      str
    room_name:    str
    current_price: int
    target_price: int
    email:        str

    @field_validator("target_price")
    @classmethod
    def target_must_be_lower(cls, v: int, info) -> int:
        current = info.data.get("current_price", 0)
        if current > 0 and v >= current:
            raise ValueError("Giá mục tiêu phải thấp hơn giá hiện tại")
        if v <= 0:
            raise ValueError("Giá mục tiêu phải lớn hơn 0")
        return v

    @field_validator("email")
    @classmethod
    def basic_email_check(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Email không hợp lệ")
        return v


class PriceAlertResponse(BaseModel):
    alert_id:     str
    room_id:      str
    room_name:    str
    current_price: int
    target_price: int
    email:        str
    created_at:   str
    expires_at:   str


@router.post("/price-alerts", response_model=PriceAlertResponse)
async def create_price_alert(body: PriceAlertCreate):
    """Register a price drop alert. Notifies user when room price drops to target."""
    # Limit alerts per email
    existing = [a for a in _alerts.values() if a["email"] == body.email]
    if len(existing) >= _MAX_ALERTS_PER_EMAIL:
        raise HTTPException(
            status_code=429,
            detail=f"Mỗi email chỉ có thể theo dõi tối đa {_MAX_ALERTS_PER_EMAIL} phòng",
        )

    # Check for duplicate alert for same room + email
    duplicate = next(
        (a for a in _alerts.values()
         if a["room_id"] == body.room_id and a["email"] == body.email),
        None,
    )
    if duplicate:
        return PriceAlertResponse(**duplicate)

    now = datetime.now(timezone.utc)
    alert_id = secrets.token_urlsafe(8)  # noqa: S311 — not security-sensitive
    alert = {
        "alert_id":     alert_id,
        "room_id":      body.room_id,
        "room_name":    body.room_name,
        "current_price": body.current_price,
        "target_price": body.target_price,
        "email":        body.email,
        "created_at":   now.isoformat(),
        "expires_at":   (now + timedelta(days=_ALERT_TTL_DAYS)).isoformat(),
        "triggered":    False,
    }
    _alerts[alert_id] = alert
    logger.info(
        f"[price_alert] New alert: {body.email} watching {body.room_name} "
        f"@ {body.target_price:,}₫ (current {body.current_price:,}₫)"
    )
    return PriceAlertResponse(**alert)


@router.get("/price-alerts")
async def list_alerts(email: str):
    """List active alerts for an email address."""
    email = email.strip().lower()
    result = [
        a for a in _alerts.values()
        if a["email"] == email and not a.get("triggered")
    ]
    return {"alerts": result, "count": len(result)}


@router.delete("/price-alerts/{alert_id}")
async def delete_alert(alert_id: str):
    """Cancel a price alert."""
    if alert_id not in _alerts:
        raise HTTPException(status_code=404, detail="Không tìm thấy alert")
    del _alerts[alert_id]
    return {"message": "Đã hủy theo dõi giá"}


# ── Price-drop detection → remote push ──────────────────────────────────────

def _load_room_prices() -> dict[str, int]:
    """room_id → current price_per_night from rooms.json. Empty dict on failure."""
    try:
        rooms = json.loads(_ROOMS_PATH.read_text(encoding="utf-8"))
        return {r["id"]: r["price_per_night"] for r in rooms if "price_per_night" in r}
    except Exception as e:  # noqa: BLE001 — never let a bad file crash the scheduler
        logger.warning(f"[price_alert] Could not load rooms.json: {e}")
        return {}


async def check_price_alerts(price_overrides: dict[str, int] | None = None) -> dict:
    """Trigger any alert whose room price has dropped to its target.

    Compares each active alert's target against the room's current price (live
    from rooms.json, or `price_overrides[room_id]` when provided — used to
    simulate a drop in testing). On trigger: send a push to every device
    registered under that email, mark the alert triggered. Returns a summary.
    """
    prices = _load_room_prices()
    if price_overrides:
        prices = {**prices, **price_overrides}

    checked = triggered = pushed = 0
    for alert in _alerts.values():
        if alert.get("triggered"):
            continue
        current = prices.get(alert["room_id"])
        if current is None:
            continue
        checked += 1
        if current > alert["target_price"]:
            continue

        triggered += 1
        alert["triggered"] = True
        alert["triggered_at"] = datetime.now(timezone.utc).isoformat()
        tokens = get_tokens_for_email(alert["email"])
        if tokens:
            result = await send_expo_push(
                tokens,
                "💸 Giá phòng đã giảm!",
                f'{alert["room_name"]} hiện còn {current:,}₫/đêm '
                f'(mục tiêu của bạn: {alert["target_price"]:,}₫). Đặt ngay nhé!',
                {"type": "price_drop", "room_id": alert["room_id"]},
            )
            pushed += result["sent"]
        logger.info(
            f'[price_alert] Triggered for {alert["email"]} — {alert["room_name"]} '
            f'@ {current:,}₫ (target {alert["target_price"]:,}₫), pushed to {len(tokens)} device(s)'
        )

    return {"checked": checked, "triggered": triggered, "pushed": pushed}


class PriceCheckRequest(BaseModel):
    # Optional simulated prices {room_id: price} to force-trigger in testing.
    price_overrides: dict[str, int] | None = None


@router.post("/price-alerts/check")
async def run_price_check(body: PriceCheckRequest | None = None):
    """Run a price-drop sweep now. Used by the daily scheduler and for testing
    (pass `price_overrides` to simulate a drop)."""
    overrides = body.price_overrides if body else None
    return await check_price_alerts(overrides)
