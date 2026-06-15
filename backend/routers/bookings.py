import logging
import secrets
from fastapi import APIRouter, HTTPException
from models.booking import BookingCreate, BookingResponse
from models.booking_db import BookingRecord
from db.database import AsyncSessionLocal
from sqlalchemy import select
import uuid

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory store — còn dùng bởi payment.py
_bookings: dict[str, dict] = {}


async def _load_booking_from_db(booking_id: str) -> dict | None:
    """Fetch booking from DB and repopulate in-memory cache (used after restart)."""
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(BookingRecord).where(BookingRecord.id == booking_id)
            )
            row = result.scalar_one_or_none()
            if row is None:
                return None
            record = {
                "id": row.id,
                "guest_name": row.guest_name,
                "guest_email": row.guest_email,
                "guest_phone": row.guest_phone,
                "room_id": row.room_id,
                "room_name": row.room_name,
                "checkin": row.checkin,
                "checkout": row.checkout,
                "adults": row.adults,
                "children": row.children,
                "total_price": row.total_price,
                "status": row.status,
                "confirmation_code": row.confirmation_code,
                "special_req": row.special_req,
                "email_sent": row.email_sent or 0,
            }
            _bookings[booking_id] = record
            return record
    except Exception as e:
        logger.warning(f"[booking] DB lookup failed for {booking_id}: {e}")
        return None


async def _persist_booking(record: dict) -> None:
    """Write booking to DB (fire-and-forget, never raises)."""
    try:
        async with AsyncSessionLocal() as db:
            db.add(BookingRecord(**{k: v for k, v in record.items()
                                   if k in BookingRecord.__table__.columns.keys()}))
            await db.commit()
    except Exception as e:
        logger.warning(f"[booking] DB write failed (non-fatal): {e}")


@router.post("", response_model=BookingResponse)
async def create_booking(body: BookingCreate):
    booking_id = str(uuid.uuid4())
    confirmation_code = "TN" + secrets.token_urlsafe(6).upper()[:8]

    record = {
        "id": booking_id,
        "guest_name": body.guest_name,
        "guest_email": body.guest_email,
        "guest_phone": body.guest_phone,
        "room_id": body.room_id,
        "checkin": body.checkin,
        "checkout": body.checkout,
        "adults": body.adults,
        "children": body.children,
        "total_price": body.total_price,
        "special_req": body.special_req,
        "status": "pending",
        "confirmation_code": confirmation_code,
        "email_sent": 0,
    }
    _bookings[booking_id] = record
    await _persist_booking(record)
    return BookingResponse(**record)


@router.get("/{booking_id}", response_model=BookingResponse)
async def get_booking(booking_id: str):
    record = _bookings.get(booking_id) or await _load_booking_from_db(booking_id)
    if not record:
        raise HTTPException(status_code=404, detail="Booking không tồn tại")
    return BookingResponse(**record)
