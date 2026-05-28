"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getCollections,
  getCollectionDocuments,
  uploadDocument,
  type CollectionInfo,
  type DocumentInfo,
} from "@/lib/documentsApi";

interface Props {
  apiBase: string;
}

export default function DocumentsPanel({ apiBase }: Props) {
  const [collections, setCollections] = useState<CollectionInfo[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [documents, setDocuments] = useState<Record<string, DocumentInfo[]>>({});
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [selectedCollection, setSelectedCollection] = useState("");
  const [newCollectionName, setNewCollectionName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchCollections = useCallback(async () => {
    setLoading(true);
    try {
      const cols = await getCollections(apiBase);
      setCollections(cols);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load collections");
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const toggleExpand = useCallback(
    async (name: string) => {
      if (expanded === name) {
        setExpanded(null);
        return;
      }
      setExpanded(name);
      if (!documents[name]) {
        try {
          const docs = await getCollectionDocuments(apiBase, name);
          setDocuments((prev) => ({ ...prev, [name]: docs }));
        } catch (e) {
          setError(e instanceof Error ? e.message : "Failed to load documents");
        }
      }
    },
    [apiBase, documents, expanded]
  );

  const resolvedCollection = useMemo(() => {
    if (newCollectionName.trim()) return newCollectionName.trim();
    if (selectedCollection) return selectedCollection;
    return "";
  }, [newCollectionName, selectedCollection]);

  const handleUpload = useCallback(async () => {
    const files = fileInputRef.current?.files;
    if (!files || files.length === 0) {
      setError("Please select a file");
      return;
    }
    if (!resolvedCollection) {
      setError("Please select or enter a collection name");
      return;
    }

    setUploading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const result = await uploadDocument(apiBase, files[0], resolvedCollection);
      setSuccessMsg(
        `Uploaded "${result.filename}" to "${result.collection_name}" (${result.chunks_count} chunks)`
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      setNewCollectionName("");

      await fetchCollections();
      if (expanded === resolvedCollection) {
        const docs = await getCollectionDocuments(apiBase, resolvedCollection);
        setDocuments((prev) => ({ ...prev, [resolvedCollection]: docs }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }, [apiBase, resolvedCollection, fetchCollections, expanded]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--zc-border)] px-3 py-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--zc-muted)]">
          Upload Document
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.docx,.csv,.json,.xlsx"
          className="mb-2 w-full text-xs file:mr-2 file:rounded file:border-0 file:bg-[var(--zc-hover)] file:px-2 file:py-1 file:text-xs file:text-[var(--zc-ink)]"
        />

        <select
          value={selectedCollection}
          onChange={(e) => {
            setSelectedCollection(e.target.value);
            if (e.target.value) setNewCollectionName("");
          }}
          className="mb-1.5 w-full rounded border border-[var(--zc-border)] bg-[var(--zc-surface)] px-2 py-1.5 text-xs text-[var(--zc-ink)]"
        >
          <option value="">-- Select collection --</option>
          {collections.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.document_count} chunks)
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Or type new collection name…"
          value={newCollectionName}
          onChange={(e) => {
            setNewCollectionName(e.target.value);
            if (e.target.value) setSelectedCollection("");
          }}
          className="mb-2 w-full rounded border border-[var(--zc-border)] bg-[var(--zc-surface)] px-2 py-1.5 text-xs text-[var(--zc-ink)] placeholder:text-[var(--zc-muted)]"
        />

        <button
          type="button"
          onClick={() => void handleUpload()}
          disabled={uploading}
          className="w-full rounded-lg bg-[var(--zc-accent)] px-3 py-2 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>

        {error && (
          <p className="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">
            {error}
          </p>
        )}
        {successMsg && (
          <p className="mt-2 rounded bg-green-50 px-2 py-1 text-xs text-green-700">
            {successMsg}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3">
        <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-[var(--zc-muted)]">
          Collections
        </p>

        {loading && collections.length === 0 && (
          <p className="px-2 text-xs text-[var(--zc-muted)]">Loading…</p>
        )}

        {!loading && collections.length === 0 && (
          <p className="px-2 text-xs text-[var(--zc-muted)]">No collections yet</p>
        )}

        <ul className="space-y-0.5">
          {collections.map((col) => (
            <li key={col.name}>
              <button
                type="button"
                onClick={() => void toggleExpand(col.name)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition ${
                  expanded === col.name
                    ? "bg-[var(--zc-active)] text-[var(--zc-ink)]"
                    : "text-[var(--zc-ink)] hover:bg-[var(--zc-hover)]"
                }`}
              >
                <span className="font-medium">{col.name}</span>
                <span className="text-[var(--zc-muted)]">{col.document_count}</span>
              </button>

              {expanded === col.name && (
                <ul className="ml-4 mt-1 space-y-0.5 border-l border-[var(--zc-border)] pl-3">
                  {(documents[col.name] ?? []).length === 0 ? (
                    <li className="py-1 text-xs text-[var(--zc-muted)]">
                      No files found
                    </li>
                  ) : (
                    (documents[col.name] ?? []).map((doc) => (
                      <li
                        key={doc.filename}
                        className="flex items-center justify-between py-1 text-xs"
                      >
                        <span className="truncate text-[var(--zc-ink)]">
                          {doc.filename}
                        </span>
                        <span className="ml-2 shrink-0 text-[var(--zc-muted)]">
                          {doc.chunk_count} chunks
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
