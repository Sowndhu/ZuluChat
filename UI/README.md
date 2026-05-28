# Zulu Chat (UI)

Next.js front end for **Zulu Chat**: a Claude-style chat shell with sidebar, local conversation history (browser `localStorage`), and streaming replies from the Core API.

## Prerequisites

- **Node.js** 18+ recommended (Next.js 13.5 may warn on older Node).
- **Redis** (for Core chat history). From the repo root:

  ```bash
  docker compose up -d
  ```

- **Core (FastAPI)** running with CORS enabled for this app (see `Core/main.py`). Example:

  ```bash
  cd Core
  uvicorn main:app --reload --host 127.0.0.1 --port 8000
  ```

- **Ollama** with the model configured in `Core/constants/llm_config.py` (default `llama3.2`). The UI sends `llmModel: "ollama"`; other providers are placeholders in Core today.

## Setup

```bash
cd UI
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | FastAPI base URL (default in code: `http://127.0.0.1:8000`) |

## API contract

The UI calls `POST /chat` with JSON `{ chatId, userMessage, llmModel }` and reads a **`text/plain`** streamed body. See `Core/routes/chat_routes.py` and `Core/service/chat_model.py`.
