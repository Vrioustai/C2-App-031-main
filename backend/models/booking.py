from pydantic import BaseModel, EmailStr, Field
from typing import Optional


class BookingCreate(BaseModel):
    session_id: str
    guest_name: str = Field(..., min_length=2, max_length=200)
    guest_phone: str = Field(..., pattern=r"^(\+84|0)[0-9]{9,10}$")
    guest_email: EmailStr
    room_id: str
    checkin: str        # YYYY-MM-DD
    checkout: str       # YYYY-MM-DD
    adults: int = Field(..., ge=1)
    children: int = Field(0, ge=0)
    total_price: int    # VND
    special_req: Optional[str] = None


class BookingResponse(BaseModel):
    id: str
    guest_name: str
    room_id: str
    checkin: str
    checkout: str
    total_price: int
    status: str
    confirmation_code: str
