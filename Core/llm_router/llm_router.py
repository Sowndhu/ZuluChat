# import ollama
from langchain_ollama import ChatOllama
from service.chat_model import LLMProvider
from constants.llm_config import LLM_Mode, OLLAMA_VERSION
from redis_service.redis_service import get_history, save_history
from typing import Optional
from rag.rag_retrieval import retrieve_context_from_multiple_collections

def get_llm_response(
    provider: LLMProvider, 
    chat_id: str, 
    message: str, 
    collection_names: Optional[list[str]] = None, 
    rag_enabled: bool = False
    ):
    history = get_history(chat_id) or []
    runtime_messages = []
   
    if rag_enabled and collection_names:
        context = retrieve_context_from_multiple_collections(message, collection_names)
        runtime_messages.append({
            "role": "system",
            "content": f"Use the following retrieved context to answer the user question.\n\n{context}"
        })
    
    runtime_messages.extend(history)
    
    runtime_messages.append({
        "role": "user",
        "content": message
    })
          
    history.append({
        "role": "user",
        "content": message
    })
     
    if LLM_Mode[provider] == 'offline':
        llm = ChatOllama(model = OLLAMA_VERSION)
        response_text = ""
        for chunk in llm.stream(runtime_messages):
            content = chunk.content
            if content:
                response_text += content
                yield content

        history.append({
            "role": "assistant",
            "content": response_text
        })
        save_history(chat_id, history)
    else: 
        yield 'Not aplicable for now'

  
