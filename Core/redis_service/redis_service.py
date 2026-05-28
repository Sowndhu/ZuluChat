import os
import redis
import json
from dotenv import load_dotenv
load_dotenv()

r = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", 6379)),
    db=int(os.getenv("REDIS_DB", 0)),
    decode_responses=True 
)

def get_history(chat_id: str) -> list:
    data = r.get(chat_id)
    if data is None:
        return []
    return json.loads(data)

def save_history(chat_id: str, messages: list) -> None:
    data = json.dumps(messages)
    r.set(chat_id, data)