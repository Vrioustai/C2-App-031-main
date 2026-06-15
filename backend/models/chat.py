from pydantic import BaseModel, Field
from typing import Optional


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str = Field(..., min_length=1)


class UserNeeds(BaseModel):
    checkin: Optional[str] = None       # YYYY-MM-DD
    checkout: Optional[str] = None      # YYYY-MM-DD
    adults: int = 2
    children: int = 0
    children_ages: list[int] = []
    budget: Optional[int] = None        # VND tổng chuyến
    purpose: Optional[str] = None       # family/couple/friends/business
    amenities: list[str] = []
