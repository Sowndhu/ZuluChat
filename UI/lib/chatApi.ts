export type LLMModel = "openai" | "anthropic" | "ollama";

export interface StreamChatOptions {
  baseUrl: string;
  chatId: string;
  userMessage: string;
  llmModel: LLMModel;
  ragEnabled?: boolean;
  collectionNames?: string[];
  onChunk: (text: string) => void;
}

export async function streamChat(opts: StreamChatOptions): Promise<void> {
  const {
    baseUrl,
    chatId,
    userMessage,
    llmModel,
    ragEnabled = false,
    collectionNames = [],
    onChunk,
  } = opts;

  const url = `${baseUrl.replace(/\/$/, "")}/chat`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chatId,
      userMessage,
      llmModel,
      ragEnabled,
      collectionNames,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(errText || `Request failed: ${res.status}`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error("No response body to read");
  }

  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    const chunk = decoder.decode(value, { stream: !done });
    if (chunk) onChunk(chunk);
    if (done) break;
  }
}
