import asyncio
import logging

from fastapi import APIRouter, HTTPException, Path
from pydantic import BaseModel, Field
from sqlalchemy import update
from services.vietqr_service import generate_qr, VietQRError
from services.email_service import send_booking_confirmation
from services.profile_service import add_booking_points
from routers.bookings import _bookings, _load_booking_from_db
from routers.rooms import _load_rooms
from models.booking_db import BookingRecord
from db.database import AsyncSessionLocal

logger = logging.getLogger(__name__)

router = APIRouter()
_confirm_lock = asyncio.Lock()


class VietQRRequest(BaseModel):
    booking_id: str = Field(..., max_length=64, pattern=r"^[A-Za-z0-9\-]{1,64}$")
    amount: int     # VND


class ConfirmPaymentRequest(BaseModel):
    confirmation_code: str
    session_id: str | None = None


class VietQRResponse(BaseModel):
    qr_data_url: str
    booking_id: str
    amount: int


@router.post("/vietqr", response_model=VietQRResponse)
async def create_vietqr(body: VietQRRequest):
    if body.amount <= 0:
        raise HTTPException(status_code=400, detail="Số tiền không hợp lệ")
    try:
        result = await generate_qr(body.booking_id, body.amount)
        return VietQRResponse(**result)
    except VietQRError as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/confirm/{booking_id}")
async def confirm_payment(
    booking_id: str = Path(..., pattern=r"^[A-Za-z0-9\-]{1,64}$"),
    body: ConfirmPaymentRequest = ...,
):
    rooms = _load_rooms()  # pre-warm outside lock — avoids blocking event loop while holding lock
    async with _confirm_lock:
        record = _bookings.get(booking_id) or await _load_booking_from_db(booking_id)
        if not record:
            raise HTTPException(status_code=404, detail="Booking không tồn tại")
        if record.get("confirmation_code") != body.confirmation_code:
            raise HTTPException(status_code=403, detail="Mã xác nhận không đúng")
        # Skip only if both paid AND email already sent (allows retry if email failed after crash)
        if record.get("status") == "paid" and record.get("email_sent", 0) == 1:
            return {"booking_id": booking_id, "status": "paid", "email_sent": False}

        try:
            async with AsyncSessionLocal() as db:
                result = await db.execute(
                    update(BookingRecord)
                    .where(BookingRecord.id == booking_id, BookingRecord.status == "pending")
                    .values(status="paid")
                )
                await db.commit()
                if result.rowcount == 0:
                    # Another process already confirmed — treat as success
                    if record.get("status") != "paid":
                        record["status"] = "paid"
                    return {"booking_id": booking_id, "status": "paid", "email_sent": False, "points_earned": 0}
        except Exception as e:
            logger.error(f"[payment] DB update failed for booking {booking_id!r}: {e}")
            raise HTTPException(status_code=503, detail="Không thể xác nhận thanh toán, vui lòng thử lại")

        record["status"] = "paid"

        room = next((r for r in rooms if r["id"] == record["room_id"]), {})
        record["room_name"] = room.get("name", record["room_id"])

        try:
            email_sent = await asyncio.wait_for(
                send_booking_confirmation(record, room), timeout=10.0
            )
        except asyncio.TimeoutError:
            logger.error(f"[payment] Email send timed out for booking {booking_id!r}")
            email_sent = False

        if email_sent:
            try:
                async with AsyncSessionLocal() as db:
                    await db.execute(
                        update(BookingRecord)
                        .where(BookingRecord.id == booking_id)
                        .values(email_sent=1)
                    )
                    await db.commit()
            except Exception as e:
                logger.warning(f"[payment] Failed to persist email_sent for {booking_id!r}: {e}")
            record["email_sent"] = 1

    # Award loyalty points outside the lock (non-critical, fire-and-forget)
    points_earned = 0
    if body.session_id and record.get("total_price"):
        points_earned = await add_booking_points(body.session_id, record["total_price"])

    return {"booking_id": booking_id, "status": "paid", "email_sent": email_sent, "points_earned": points_earned}


@router.get("/status/{booking_id}")
async def payment_status(booking_id: str = Path(..., pattern=r"^[A-Za-z0-9\-]{1,64}$")):
    record = _bookings.get(booking_id) or await _load_booking_from_db(booking_id)
    if not record:
        raise HTTPException(status_code=404, detail="Booking không tồn tại")
    return {"booking_id": booking_id, "status": record["status"]}
