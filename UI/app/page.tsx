"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { loadPersistedState } from "@/lib/chatStorage";

function newChatId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const { order } = loadPersistedState();
    if (order.length > 0) {
      router.replace(`/chat/${order[0]}`);
    } else {
      router.replace(`/chat/${newChatId()}`);
    }
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center bg-[var(--zc-canvas)] text-[var(--zc-muted)]">
      Loading…
    </div>
  );
}
