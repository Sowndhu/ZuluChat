from service.chat_model import ChatModel
from fastapi import APIRouter
from llm_router.llm_router import get_llm_response
from fastapi.responses import StreamingResponse

router = APIRouter()

@router.post('/chat')
def chat_request(data: ChatModel):
    response = get_llm_response(
        provider=data.llm_model,
        chat_id=str(data.chat_id),
        message=data.user_message,
        collection_names=data.collection_names,
        rag_enabled=data.rag_enabled
    )

    return StreamingResponse(
        response,
        media_type="text/plain"
    )