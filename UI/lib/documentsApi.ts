export interface CollectionInfo {
  name: string;
  document_count: number;
}

export interface DocumentInfo {
  filename: string;
  chunk_count: number;
}

export interface UploadResult {
  success: boolean;
  collection_name: string;
  filename: string;
  chunks_count: number;
}

export async function getCollections(baseUrl: string): Promise<CollectionInfo[]> {
  const url = `${baseUrl.replace(/\/$/, "")}/collections`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch collections: ${res.status}`);
  }
  return res.json();
}

export async function getCollectionDocuments(
  baseUrl: string,
  collectionName: string
): Promise<DocumentInfo[]> {
  const url = `${baseUrl.replace(/\/$/, "")}/collections/${encodeURIComponent(collectionName)}/documents`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch documents: ${res.status}`);
  }
  return res.json();
}

export async function uploadDocument(
  baseUrl: string,
  file: File,
  collectionName: string
): Promise<UploadResult> {
  const url = `${baseUrl.replace(/\/$/, "")}/documents/upload`;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("collection_name", collectionName);

  const res = await fetch(url, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(errText || `Upload failed: ${res.status}`);
  }
  return res.json();
}
