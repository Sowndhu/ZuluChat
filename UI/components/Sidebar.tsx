"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  loadPersistedState,
  titleFromMessages,
  type ChatMessage,
} from "@/lib/chatStorage";

function newChatId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [order, setOrder] = useState<string[]>([]);
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const { order: o, threads: t } = loadPersistedState();
    setOrder(o);
    setThreads(t);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const onStorage = () => {
      const { order: o, threads: t } = loadPersistedState();
      setOrder(o);
      setThreads(t);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("zuluchat-update", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("zuluchat-update", onStorage);
    };
  }, [hydrated]);

  const handleNewChat = () => {
    const id = newChatId();
    router.push(`/chat/${id}`);
  };

  const isFilesActive = pathname === "/files";

  return (
    <aside className="flex w-[272px] shrink-0 flex-col border-r border-[var(--zc-border)] bg-[var(--zc-sidebar)]">
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--zc-accent-soft)] text-sm font-semibold text-[var(--zc-accent)]">
          Z
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight">Zulu Chat</div>
          <div className="text-xs text-[var(--zc-muted)]">Local assistant</div>
        </div>
      </div>

      {/* New chat button */}
      <div className="px-3">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--zc-border)] bg-[var(--zc-surface)] px-3 py-2.5 text-sm font-medium text-[var(--zc-ink)] shadow-sm transition hover:bg-[var(--zc-hover)]"
        >
          <span className="text-lg leading-none">+</span>
          New chat
        </button>
      </div>

      {/* Chat list */}
      <div className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
        <div className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-[var(--zc-muted)]">
          Recent
        </div>
        <ul className="space-y-0.5">
          {order.map((id) => {
            const msgs = threads[id] ?? [];
            const title = titleFromMessages(msgs);
            const active = pathname === `/chat/${id}`;
            return (
              <li key={id}>
                <Link
                  href={`/chat/${id}`}
                  className={`flex w-full rounded-md px-3 py-2 text-left text-sm transition ${
                    active
                      ? "bg-[var(--zc-active)] text-[var(--zc-ink)]"
                      : "text-[var(--zc-ink)] hover:bg-[var(--zc-hover)]"
                  }`}
                >
                  <span className="line-clamp-2">{title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Files nav link */}
      <div className="border-t border-[var(--zc-border)] px-3 py-3">
        <Link
          href="/files"
          className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${
            isFilesActive
              ? "bg-[var(--zc-active)] text-[var(--zc-ink)]"
              : "text-[var(--zc-muted)] hover:bg-[var(--zc-hover)] hover:text-[var(--zc-ink)]"
          }`}
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
          Files
        </Link>
      </div>
    </aside>
  );
}
