from sqlalchemy import Column, String, Integer, DateTime, func
from db.database import Base


class BookingRecord(Base):
    __tablename__ = "bookings"

    id = Column(String, primary_key=True)
    guest_name = Column(String)
    guest_email = Column(String)
    guest_phone = Column(String, nullable=True)
    room_id = Column(String)
    room_name = Column(String, nullable=True)
    checkin = Column(String)   # YYYY-MM-DD
    checkout = Column(String)  # YYYY-MM-DD
    adults = Column(Integer, default=2)
    children = Column(Integer, default=0)
    total_price = Column(Integer)
    status = Column(String, default="pending")
    confirmation_code = Column(String)
    special_req = Column(String, nullable=True)
    reminder_sent = Column(Integer, default=0)  # 0 = not sent, 1 = sent
    email_sent = Column(Integer, default=0, server_default="0")  # 0 = not sent, 1 = sent
    created_at = Column(DateTime, server_default=func.now())
