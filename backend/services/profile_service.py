import logging
from sqlalchemy import select, text
from models.profile import UserProfile
from db.database import AsyncSessionLocal, engine, Base

logger = logging.getLogger(__name__)


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    # Add new columns to existing tables; silently ignored if column already exists
    migrations = [
        ("bookings",      "ALTER TABLE bookings ADD COLUMN email_sent INTEGER DEFAULT 0"),
        ("user_profiles", "ALTER TABLE user_profiles ADD COLUMN loyalty_points INTEGER DEFAULT 0"),
        ("user_profiles", "ALTER TABLE user_profiles ADD COLUMN segment TEXT"),
        ("user_profiles", "ALTER TABLE user_profiles ADD COLUMN travel_style TEXT"),
        ("user_profiles", "ALTER TABLE user_profiles ADD COLUMN price_sensitivity TEXT"),
        ("user_profiles", "ALTER TABLE user_profiles ADD COLUMN mood_signal TEXT"),
    ]
    async with engine.begin() as conn:
        for table, sql in migrations:
            try:
                await conn.execute(text(sql))
            except Exception as e:
                err = str(e).lower()
                if not any(kw in err for kw in ("already exists", "duplicate column", "42701")):
                    logger.error(f"[init_db] Migration failed ({table}): {e}")


async def get_profile(session_id: str) -> dict | None:
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(UserProfile).where(UserProfile.session_id == session_id)
            )
            p = result.scalar_one_or_none()
            if not p:
                return None
            return {
                "name": p.name,
                "budget_per_night": p.budget_per_night,
                "preferred_tags": p.preferred_tags or [],
                "adults": p.adults,
                "children": p.children,
                "visit_count": p.visit_count or 1,
                "loyalty_points": p.loyalty_points or 0,
                "segment": p.segment,
                "travel_style": p.travel_style,
                "price_sensitivity": p.price_sensitivity,
                "mood_signal": p.mood_signal,
            }
    except Exception as e:
        logger.warning(f"[profile] get_profile failed: {e}")
        return None


async def save_profile(session_id: str, data: dict) -> bool:
    """Upsert profile. Increments visit_count on update."""
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(UserProfile).where(UserProfile.session_id == session_id)
            )
            p = result.scalar_one_or_none()

            if p is None:
                p = UserProfile(session_id=session_id, visit_count=1)
                for key, val in data.items():
                    if val is not None:
                        setattr(p, key, val)
                db.add(p)
            else:
                for key, val in data.items():
                    if val is not None:
                        setattr(p, key, val)

            await db.commit()
            return True
    except Exception as e:
        logger.warning(f"[profile] save_profile failed: {e}")
        return False


# Points formula: 1 pt per 2,000,000 VND spent. Redemption: 1 pt = 10,000 VND.
# Example: 20,000,000 VND → 10 pts → 100,000 VND discount.
_POINTS_PER_VND = 2_000_000
_VND_PER_POINT  = 10_000

async def add_booking_points(session_id: str, total_price: int) -> int:
    """Award points and increment visit_count for a completed booking. Returns points earned."""
    earned = total_price // _POINTS_PER_VND
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(UserProfile).where(UserProfile.session_id == session_id)
            )
            p = result.scalar_one_or_none()
            if p is None:
                p = UserProfile(session_id=session_id, loyalty_points=max(earned, 0), visit_count=1)
                db.add(p)
            else:
                if earned > 0:
                    p.loyalty_points = (p.loyalty_points or 0) + earned
                p.visit_count = (p.visit_count or 0) + 1
            await db.commit()
            return earned  # trả về điểm vừa kiếm (không phải tổng tích lũy)
    except Exception as e:
        logger.warning(f"[profile] add_booking_points failed: {e}")
        return 0


def points_to_vnd(points: int) -> int:
    """Convert loyalty points to VND discount value."""
    return points * _VND_PER_POINT
