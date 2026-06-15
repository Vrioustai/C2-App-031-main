"""Remote push notifications via Expo Push Service.

Mobile dev/preview/production builds register their Expo push token here (bound
to the email the user already uses for price alerts). When a watched room's
price drops to the target, `price_alerts` looks up the tokens for that email and
calls `send_expo_push` to deliver a notification.

Note: Expo Go (SDK 53+) cannot obtain a push token — a development build is
required. Local notifications still work everywhere; this is the remote path.
"""
import logging
import re
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator

logger = logging.getLogger(__name__)
router = APIRouter()

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
_EXPO_TOKEN_RE = re.compile(r"^Expo(nent)?PushToken\[[^\]]+\]$")

# In-memory store — cleared on restart; production would use DB/Redis.
# token → {email, platform, registered_at}
_tokens: dict[str, dict] = {}


class PushRegister(BaseModel):
    token: str
    email: str | None = None
    platform: str | None = None  # "ios" | "android"

    @field_validator("token")
    @classmethod
    def valid_expo_token(cls, v: str) -> str:
        v = v.strip()
        if not _EXPO_TOKEN_RE.match(v):
            raise ValueError("Token không phải Expo push token hợp lệ")
        return v

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip().lower()
        return v or None


def get_tokens_for_email(email: str) -> list[str]:
    """All Expo push tokens registered under `email` (case-insensitive)."""
    email = email.strip().lower()
    return [t for t, info in _tokens.items() if info.get("email") == email]


async def send_expo_push(
    tokens: list[str],
    title: str,
    body: str,
    data: dict | None = None,
) -> dict:
    """Send a notification to one or more Expo push tokens.

    Returns {sent, failed}. Never raises — push is a best-effort side channel.
    Expo accepts up to 100 messages per request; we batch accordingly.
    """
    valid = [t for t in tokens if _EXPO_TOKEN_RE.match(t)]
    if not valid:
        return {"sent": 0, "failed": 0}

    messages = [
        {"to": t, "sound": "default", "title": title, "body": body, "data": data or {}}
        for t in valid
    ]
    sent = failed = 0
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            for i in range(0, len(messages), 100):
                batch = messages[i : i + 100]
                resp = await client.post(
                    EXPO_PUSH_URL,
                    json=batch,
                    headers={
                        "Accept": "application/json",
                        "Content-Type": "application/json",
                    },
                )
                resp.raise_for_status()
                receipts = resp.json().get("data", [])
                for r in receipts:
                    if r.get("status") == "ok":
                        sent += 1
                    else:
                        failed += 1
                        # DeviceNotRegistered → token is dead, drop it
                        if r.get("details", {}).get("error") == "DeviceNotRegistered":
                            _drop_token_by_receipt(batch, receipts, r)
                        logger.warning(f"[push] Expo rejected a message: {r}")
    except Exception as e:
        logger.error(f"[push] send failed: {e}")
        failed = len(valid) - sent
    return {"sent": sent, "failed": failed}


def _drop_token_by_receipt(batch: list[dict], receipts: list[dict], receipt: dict) -> None:
    """Best-effort removal of a token Expo reported as DeviceNotRegistered."""
    try:
        idx = receipts.index(receipt)
        dead = batch[idx]["to"]
        _tokens.pop(dead, None)
        logger.info(f"[push] Dropped unregistered token {dead[:24]}…")
    except (ValueError, IndexError, KeyError):
        pass


@router.post("/push/register")
async def register_push_token(body: PushRegister):
    """Register (or re-bind) an Expo push token for remote notifications."""
    _tokens[body.token] = {
        "email": body.email,
        "platform": body.platform,
        "registered_at": datetime.now(timezone.utc).isoformat(),
    }
    logger.info(
        f"[push] Registered {body.platform or '?'} token {body.token[:24]}… "
        f"for {body.email or '(no email)'}"
    )
    return {"ok": True}


@router.post("/push/test")
async def test_push(email: str):
    """Send a test push to every token registered under `email`. Dev convenience."""
    tokens = get_tokens_for_email(email)
    if not tokens:
        raise HTTPException(status_code=404, detail="Không có thiết bị nào đăng ký cho email này")
    result = await send_expo_push(
        tokens,
        "🔔 TripNest AI",
        "Thông báo đẩy đang hoạt động! Bạn sẽ nhận được tin khi giá phòng giảm.",
        {"type": "test"},
    )
    return result
