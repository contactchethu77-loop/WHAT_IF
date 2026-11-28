from fastapi import APIRouter, HTTPException
from app.services.chatbot_service import (
    ChatRequest,
    ChatResponse,
    generate_chat_reply,
)

router = APIRouter(prefix="/api", tags=["Multilingual AI Chatbot"])


@router.post("/chat", response_model=ChatResponse)
async def endpoint_chat(req: ChatRequest) -> ChatResponse:
    if not req.message.strip():
        raise HTTPException(status_code=422, detail="Message cannot be empty")
    return await generate_chat_reply(req)
