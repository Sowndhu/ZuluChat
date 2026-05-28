"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { streamChat, type LLMModel } from "@/lib/chatApi";
import { getCollections, type CollectionInfo } from "@/lib/documentsApi";
import {
  loadPersistedState,
  savePersistedState,
  titleFromMessages,
  type ChatMessage,
} from "@/lib/chatStorage";

const DEFAULT_MODEL: LLMModel = "ollama";

interface Props {
  chatId: string;
}

export default function ChatPanel({ chatId }: Props) {
  const apiBase = useMemo(
    () =>
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
      "http://127.0.0.1:8000",
    []
  );

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // RAG state
  const [ragEnabled, setRagEnabled] = useState(false);
  const [collections, setCollections] = useState<CollectionInfo[]>([]);
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);

  useEffect(() => {
    const { threads } = loadPersistedState();
    setMessages(threads[chatId] ?? []);
    setHydrated(true);
  }, [chatId]);

  const persistThread = useCallback(
    (msgs: ChatMessage[]) => {
      const state = loadPersistedState();
      state.threads[chatId] = msgs;
      if (!state.order.includes(chatId)) {
        state.order = [chatId, ...state.order];
      }
      savePersistedState(state);
      window.dispatchEvent(new Event("zuluchat-update"));
    },
    [chatId]
  );

  useEffect(() => {
    if (ragEnabled) {
      getCollections(apiBase)
        .then(setCollections)
        .catch(() => {});
    }
  }, [ragEnabled, apiBase]);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, streaming]);

  const toggleCollection = useCallback((name: string) => {
    setSelectedCollections((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  }, []);

  const send = useCallback(async () => {
    if (streaming) return;
    const text = draft.trim();
    if (!text) return;

    setDraft("");
    setError(null);
    setStreaming(true);

    const userMsg: ChatMessage = { role: "user", content: text };
    const withUser = [...messages, userMsg, { role: "assistant" as const, content: "" }];
    setMessages(withUser);

    // Move to top of order
    const state = loadPersistedState();
    state.order = [chatId, ...state.order.filter((id) => id !== chatId)];
    state.threads[chatId] = [...messages, userMsg];
    savePersistedState(state);
    window.dispatchEvent(new Event("zuluchat-update"));

    let assistantContent = "";

    try {
      await streamChat({
        baseUrl: apiBase,
        chatId,
        userMessage: text,
        llmModel: DEFAULT_MODEL,
        ragEnabled,
        collectionNames: ragEnabled ? selectedCollections : [],
        onChunk: (chunk) => {
          assistantContent += chunk;
          setMessages((prev) => {
            if (prev.length === 0) return prev;
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last?.role === "assistant") {
              copy[copy.length - 1] = { role: "assistant", content: assistantContent };
            }
            return copy;
          });
        },
      });

      setMessages((prev) => {
        persistThread(prev);
        return prev;
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      setError(msg);
      setMessages((prev) => {
        const trimmed = prev.filter((m, i) => {
          if (i !== prev.length - 1) return true;
          if (m.role !== "assistant") return true;
          return m.content.length > 0;
        });
        persistThread(trimmed);
        return trimmed;
      });
    } finally {
      setStreaming(false);
    }
  }, [apiBase, chatId, draft, messages, streaming, ragEnabled, selectedCollections, persistThread]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  const title = useMemo(() => titleFromMessages(messages), [messages]);

  if (!hydrated) {
    return (
      <div className="flex flex-1 items-center justify-center text-[var(--zc-muted)]">
        Loading…
      </div>
    );
  }

  return (
    <main className="relative flex min-w-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center border-b border-[var(--zc-border)] bg-[var(--zc-canvas)] px-6">
        <h1 className="text-sm font-medium text-[var(--zc-muted)]">{title}</h1>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-10">
        <div className="mx-auto max-w-3xl space-y-6">
          {messages.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[var(--zc-border)] bg-[var(--zc-surface)] px-6 py-16 text-center">
              <p className="text-lg font-medium text-[var(--zc-ink)]">
                Start a conversation
              </p>
              <p className="mt-2 text-sm text-[var(--zc-muted)]">
                Messages stream from your FastAPI{" "}
                <code className="rounded bg-[var(--zc-hover)] px-1.5 py-0.5 text-xs">
                  POST /chat
                </code>{" "}
                endpoint. Toggle RAG below to search your documents.
              </p>
            </div>
          )}

          {messages.map((m, i) => (
            <div
              key={`${m.role}-${i}`}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                  m.role === "user"
                    ? "bg-[var(--zc-user)] text-[var(--zc-ink)] shadow-sm"
                    : "bg-transparent text-[var(--zc-ink)]"
                }`}
              >
                {m.role === "assistant" && m.content === "" && streaming ? (
                  <span className="inline-flex gap-1 text-[var(--zc-muted)]">
                    <span className="animate-pulse">Thinking</span>
                    <span className="animate-pulse delay-75">…</span>
                  </span>
                ) : (
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-[var(--zc-border)] bg-[var(--zc-canvas)] px-4 py-4 md:px-10">
        <div className="mx-auto max-w-3xl">
          {error && (
            <div className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* RAG controls */}
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <button
                type="button"
                role="switch"
                aria-checked={ragEnabled}
                onClick={() => setRagEnabled((v) => !v)}
                className={`relative h-5 w-9 rounded-full transition ${
                  ragEnabled ? "bg-[var(--zc-accent)]" : "bg-[var(--zc-border)]"
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                    ragEnabled ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
              <span className="text-xs font-medium text-[var(--zc-ink)]">
                RAG Search
              </span>
            </label>

            {ragEnabled && collections.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {collections.map((col) => {
                  const selected = selectedCollections.includes(col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => toggleCollection(col.name)}
                      className={`rounded-full border px-2.5 py-1 text-xs transition ${
                        selected
                          ? "border-[var(--zc-accent)] bg-[var(--zc-accent-soft)] text-[var(--zc-accent)]"
                          : "border-[var(--zc-border)] text-[var(--zc-muted)] hover:border-[var(--zc-accent)] hover:text-[var(--zc-ink)]"
                      }`}
                    >
                      {col.name}
                    </button>
                  );
                })}
              </div>
            )}

            {ragEnabled && collections.length === 0 && (
              <span className="text-xs text-[var(--zc-muted)]">
                No collections — upload documents first
              </span>
            )}
          </div>

          <div className="flex items-end gap-2 rounded-2xl border border-[var(--zc-border)] bg-[var(--zc-surface)] p-2 shadow-sm">
            <textarea
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Message Zulu Chat…"
              disabled={streaming}
              className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none placeholder:text-[var(--zc-muted)] disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => void send()}
              disabled={streaming || !draft.trim()}
              className="mb-0.5 rounded-xl bg-[var(--zc-accent)] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Send
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-[var(--zc-muted)]">
            Enter to send · Shift+Enter for newline
          </p>
        </div>
      </div>
    </main>
  );
}
