import os
import tempfile
import shutil
from collections import Counter
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from rag.rag_ingestion import ingest_document
from constants.rag_config import CHROMA_DB_CLIENT
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".docx", ".csv", ".json", ".xlsx"}


@router.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    collection_name: str = Form(default=None),
):
    if not collection_name:
        collection_name = os.getenv("CHROMA_DEFAULT_COLLECTION_NAME", "default_collection")

    _, ext = os.path.splitext(file.filename or "")
    ext = ext.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    tmp_dir = tempfile.mkdtemp()
    tmp_path = os.path.join(tmp_dir, file.filename or "upload")
    try:
        with open(tmp_path, "wb") as f:
            content = await file.read()
            f.write(content)

        collection = ingest_document(tmp_path, collection_name)
        chunks_count = collection.count()

        return {
            "success": True,
            "collection_name": collection_name,
            "filename": file.filename,
            "chunks_count": chunks_count,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@router.get("/collections")
def list_collections():
    client = CHROMA_DB_CLIENT
    collections = client.list_collections()
    result = []
    for col in collections:
        collection = client.get_collection(name=col.name)
        result.append({
            "name": col.name,
            "document_count": collection.count(),
        })
    return result


@router.get("/collections/{name}/documents")
def list_collection_documents(name: str):
    client = CHROMA_DB_CLIENT
    try:
        collection = client.get_collection(name=name)
    except Exception:
        raise HTTPException(status_code=404, detail=f"Collection '{name}' not found")

    data = collection.get(include=["metadatas"])
    metadatas = data.get("metadatas") or []

    source_counts: Counter = Counter()
    for meta in metadatas:
        source = (meta or {}).get("source", "unknown")
        source_counts[source] += 1

    return [
        {"filename": filename, "chunk_count": count}
        for filename, count in source_counts.items()
    ]
