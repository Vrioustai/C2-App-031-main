from fastapi import APIRouter
from services.reminder_service import run_reminders

router = APIRouter()


@router.post("/run-reminders")
async def trigger_reminders(days: int = 3):
    """Manually trigger reminder emails for check-ins `days` days from now. For demo/testing."""
    result = await run_reminders(days_ahead=days)
    return result
