export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type ChatThreadMeta = {
  id: string;
  title: string;
  updatedAt: number;
};

const STORAGE_KEY = "zuluchat_v1";

export type PersistedState = {
  order: string[];
  threads: Record<string, ChatMessage[]>;
};

export function loadPersistedState(): PersistedState {
  if (typeof window === "undefined") {
    return { order: [], threads: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { order: [], threads: {} };
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed || typeof parsed !== "object") {
      return { order: [], threads: {} };
    }
    return {
      order: Array.isArray(parsed.order) ? parsed.order : [],
      threads:
        parsed.threads && typeof parsed.threads === "object"
          ? parsed.threads
          : {},
    };
  } catch {
    return { order: [], threads: {} };
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function titleFromMessages(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  const text = firstUser?.content?.trim() || "New chat";
  return text.length > 48 ? `${text.slice(0, 45)}…` : text;
}
