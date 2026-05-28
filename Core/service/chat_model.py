from uuid import UUID 
from pydantic import BaseModel, ConfigDict
from enum import Enum
from typing import Optional

def to_camel(string: str) -> str:
    parts = string.split('_')
    return parts[0] + ''.join(word.capitalize() for word in parts[1:])

class LLMProvider(str, Enum):
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    OLLAMA = "ollama"


class ChatModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True
    )
    chat_id: UUID
    user_message: str
    llm_model: LLMProvider
    collection_names: Optional[list[str]] = []
    rag_enabled: bool = False
