from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
import os

# Supabase: dùng DATABASE_URL dạng postgresql+asyncpg://postgres:[password]@db.[ref].supabase.co:5432/postgres
# Dev fallback: SQLite local — dùng `or` để catch cả empty string từ .env
DATABASE_URL = os.getenv("DATABASE_URL") or "sqlite+aiosqlite:///./tripnest_dev.db"

engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session
