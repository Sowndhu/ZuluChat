from service.chat_model import LLMProvider

LLM_Mode = {
    LLMProvider.ANTHROPIC : 'online',
    LLMProvider.OPENAI : 'online',
    LLMProvider.OLLAMA : 'offline'
}

OLLAMA_VERSION = 'llama3.2'