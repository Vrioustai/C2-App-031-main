import json
import logging
from datetime import date, timedelta
from pathlib import Path

from sqlalchemy import select, update

from db.database import AsyncSessionLocal
from models.booking_db import BookingRecord
from services.weather_service import get_forecast
from services.email_service import send_checkin_reminder

logger = logging.getLogger(__name__)

_ROOMS_PATH = Path(__file__).parent.parent / "knowledge_base" / "rooms" / "rooms.json"


def _load_room_locations() -> dict[str, dict]:
    """Load room_id → location mapping from rooms.json. Returns empty dict on failure."""
    try:
        rooms = json.loads(_ROOMS_PATH.read_text(encoding="utf-8"))
        return {r["id"]: r.get("location", {}) for r in rooms}
    except Exception as e:
        logger.warning(f"[reminder] Could not load rooms.json: {e}")
        return {}


async def run_reminders(days_ahead: int = 3) -> dict:
    """
    Find paid bookings with check-in in `days_ahead` days that haven't
    received a reminder yet, fetch weather per booking location, send email,
    mark as sent. Returns summary dict.
    """
    target = date.today() + timedelta(days=days_ahead)
    target_str = target.isoformat()
    logger.info(f"[reminder] Running for check-in date {target_str}")

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(BookingRecord).where(
                BookingRecord.checkin == target_str,
                BookingRecord.status == "paid",
                BookingRecord.reminder_sent == 0,
            )
        )
        bookings = [
            {
                "id": b.id,
                "guest_name": b.guest_name,
                "guest_email": b.guest_email,
                "room_id": b.room_id,
                "room_name": b.room_name,
                "checkin": b.checkin,
                "checkout": b.checkout,
                "confirmation_code": b.confirmation_code,
            }
            for b in result.scalars().all()
        ]

    if not bookings:
        logger.info("[reminder] No bookings to remind today")
        return {"target_date": target_str, "found": 0, "sent": 0, "failed": 0}

    room_locations = _load_room_locations()

    sent = failed = 0
    for b in bookings:
        loc = room_locations.get(b["room_id"], {})
        weather = await get_forecast(
            target,
            lat=loc.get("lat"),
            lon=loc.get("lon"),
            city=loc.get("city"),
        )
        logger.info(f"[reminder] Weather for {b['room_id']} ({weather.get('city')}): {weather}")

        ok = await send_checkin_reminder(b, weather, days_ahead)
        if ok:
            async with AsyncSessionLocal() as db:
                await db.execute(
                    update(BookingRecord)
                    .where(BookingRecord.id == b["id"])
                    .values(reminder_sent=1)
                )
                await db.commit()
            sent += 1
            logger.info(f"[reminder] Sent to {b['guest_email']} (booking {b['id']})")
        else:
            failed += 1

    return {"target_date": target_str, "found": len(bookings), "sent": sent, "failed": failed}
