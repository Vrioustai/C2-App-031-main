import asyncio
import logging
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from pathlib import Path
import os

from routers import chat, bookings, payment, rooms, admin, promotions, news, meetings, price_alerts, push

load_dotenv(Path(__file__).parent / ".env")

logger = logging.getLogger(__name__)

VN_TZ = timezone(timedelta(hours=7))
REMINDER_HOUR = 8  # 08:00 Vietnam time


async def _reminder_scheduler():
    """Daily background task: runs run_reminders() every day at REMINDER_HOUR (VN time)."""
    from services.reminder_service import run_reminders
    while True:
        now = datetime.now(VN_TZ)
        next_run = now.replace(hour=REMINDER_HOUR, minute=0, second=0, microsecond=0)
        if next_run <= now:
            next_run += timedelta(days=1)
        wait_secs = (next_run - now).total_seconds()
        logger.info(f"[scheduler] Next reminder run in {wait_secs/3600:.1f}h at {next_run.strftime('%H:%M %d/%m')}")
        await asyncio.sleep(wait_secs)
        try:
            result = await run_reminders()
            logger.info(f"[scheduler] Reminders done: {result}")
        except Exception as e:
            logger.error(f"[scheduler] Reminder run failed: {e}")
        try:
            from routers.price_alerts import check_price_alerts
            alert_result = await check_price_alerts()
            logger.info(f"[scheduler] Price-alert sweep done: {alert_result}")
        except Exception as e:
            logger.error(f"[scheduler] Price-alert sweep failed: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    from services.profile_service import init_db
    await init_db()
    from services.agent_service import AgentService
    app.state.agent = AgentService()
    task = asyncio.create_task(_reminder_scheduler())
    yield
    task.cancel()


app = FastAPI(
    title="TripNest AI API",
    description="AI Resort Booking & Advisory Assistant",
    version="1.0.0",
    lifespan=lifespan,
)

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router,     prefix="/chat",     tags=["chat"])
app.include_router(bookings.router, prefix="/bookings", tags=["bookings"])
app.include_router(payment.router,  prefix="/payment",  tags=["payment"])
app.include_router(rooms.router,       prefix="/rooms",       tags=["rooms"])
app.include_router(admin.router,       prefix="/admin",       tags=["admin"])
app.include_router(promotions.router,  prefix="",             tags=["promotions"])
app.include_router(news.router,        prefix="",             tags=["news"])
app.include_router(meetings.router,       prefix="",             tags=["meetings"])
app.include_router(price_alerts.router,  prefix="",             tags=["price-alerts"])
app.include_router(push.router,          prefix="",             tags=["push"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "tripnest-ai"}
