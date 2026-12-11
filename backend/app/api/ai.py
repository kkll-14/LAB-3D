import asyncio
import json
import logging
import re

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from app.common.exceptions import BusinessException
from app.common.response import Response
from app.config import settings
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.ai import ChatMessage, ChatRequest
from app.services import agent_reservation, agent_service, ai_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ai", tags=["AI相关的API"])


class StreamRequest(ChatRequest):
    confirmation_id: str | None = None


@router.post("/chat")
def chat(data: ChatRequest, current_user: User = Depends(get_current_user)):
    content = ai_service.chat(data)
    return Response.success(data=ChatMessage(role="assistant", content=content))


def frame(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def stream_events(data: StreamRequest, user_id: int):
    source = None
    task = None
    try:
        if data.confirmation_id is not None:
            yield frame("meta", {"status": "正在提交预约"})
            result = await asyncio.to_thread(agent_reservation.confirm_reservation, user_id, data.confirmation_id)
            note = "这条预约已提交" if result["already_confirmed"] else "预约已提交，等待审核"
            yield frame("delta", {"content": f"{note}。预约编号：{result['id']}。"})
            yield frame("done", {"reservation_id": result["id"]})
            return

        source = agent_service.generate(data.messages, user_id)
        while True:
            task = asyncio.create_task(anext(source))
            while not (await asyncio.wait({task}, timeout=12))[0]:
                yield ": ping\n\n"
            try:
                event, payload = task.result()
            except StopAsyncIteration:
                break
            yield frame(event, payload)
    except BusinessException as error:
        yield frame("error", {"message": error.message, "code": error.code})
    except Exception as error:
        logger.warning("AI 对话失败：%s", type(error).__name__)
        yield frame("error", {"message": "助手暂时未返回结果，请稍后重试。"})
    finally:
        if task is not None and not task.done():
            task.cancel()
            await asyncio.gather(task, return_exceptions=True)
        if source is not None:
            await source.aclose()


@router.post("/chat/stream")
async def chat_stream(data: StreamRequest, current_user: User = Depends(get_current_user)):
    if data.confirmation_id is not None:
        if not re.fullmatch(r"[a-f0-9]{32}", data.confirmation_id):
            raise HTTPException(422, "预约确认编号无效")
    else:
        if len(data.messages) > 50 or sum(len(item.content) for item in data.messages) > 24000:
            raise HTTPException(422, "对话内容过长，请开始新对话")
        if not any(item.role == "user" and item.content.strip() for item in data.messages):
            raise HTTPException(422, "请先输入要提问的内容")
        if not settings.LLM_API_KEY:
            raise HTTPException(503, "尚未配置 AI 模型密钥")

    return StreamingResponse(
        stream_events(data, current_user.id), media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )
