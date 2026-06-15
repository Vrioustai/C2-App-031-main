from pydantic import BaseModel


class RoomCapacity(BaseModel):
    adults: int
    children: int
    max: int


class Room(BaseModel):
    id: str
    name: str
    type: str
    capacity: RoomCapacity
    price_per_night: int            # VND
    amenities: list[str]
    included: list[str]
    description: str
    tags: list[str]


class RoomWithScore(BaseModel):
    id: str
    name: str
    match_score: int                # 0–100
    top_reasons: list[str]
    price_per_night: int
    amenities: list[str]
    included: list[str]
