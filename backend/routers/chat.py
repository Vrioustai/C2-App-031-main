import logging

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from models.chat import ChatRequest

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("")
async def chat(request: Request, body: ChatRequest):
    agent = request.app.state.agent

    async def generate():
        try:
            async for chunk in agent.stream(body.message, body.session_id):
                yield chunk
        except Exception as e:
            logger.error(f"[chat] stream error session={body.session_id}: {e}", exc_info=True)
            yield "\n\n[Lỗi hệ thống. Vui lòng thử lại.]"

    return StreamingResponse(generate(), media_type="text/plain; charset=utf-8")
