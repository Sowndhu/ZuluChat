"use client";

import { useMemo } from "react";
import Sidebar from "@/components/Sidebar";
import DocumentsPanel from "@/components/DocumentsPanel";

export default function FilesPage() {
  const apiBase = useMemo(
    () =>
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
      "http://127.0.0.1:8000",
    []
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--zc-canvas)] text-[var(--zc-ink)]">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center border-b border-[var(--zc-border)] bg-[var(--zc-canvas)] px-6">
          <h1 className="text-sm font-medium text-[var(--zc-muted)]">
            Documents & Collections
          </h1>
        </header>
        <div className="flex-1 overflow-y-auto p-6 md:p-10">
          <div className="mx-auto max-w-3xl">
            <DocumentsPanel apiBase={apiBase} />
          </div>
        </div>
      </main>
    </div>
  );
}
