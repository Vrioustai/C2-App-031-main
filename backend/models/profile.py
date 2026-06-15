from sqlalchemy import Column, String, Integer, JSON, DateTime, func
from db.database import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    session_id = Column(String, primary_key=True)
    name = Column(String, nullable=True)
    budget_per_night = Column(Integer, nullable=True)
    preferred_tags = Column(JSON, default=list)   # ["ocean view", "family", ...]
    adults = Column(Integer, default=2)
    children = Column(Integer, default=0)
    visit_count = Column(Integer, default=1)
    loyalty_points = Column(Integer, default=0)
    last_seen = Column(DateTime, server_default=func.now(), onupdate=func.now())

    # Guest DNA — inferred from conversation, drives hyper-personalization
    segment = Column(String, nullable=True)          # family | couple | honeymoon | group | solo | business
    travel_style = Column(String, nullable=True)     # luxury | mid-range | budget
    price_sensitivity = Column(String, nullable=True) # low | medium | high
    mood_signal = Column(String, nullable=True)      # stress_relief | celebration | adventure | romantic | family_fun
