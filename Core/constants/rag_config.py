import os
from dotenv import load_dotenv
load_dotenv()

from sentence_transformers import SentenceTransformer
import chromadb
from langchain_community.document_loaders import (PyPDFLoader, TextLoader, Docx2txtLoader, CSVLoader, JSONLoader, UnstructuredExcelLoader)

DOCUMENT_LOADER = {
    ".pdf": PyPDFLoader,
    ".txt": TextLoader,
    ".docx": Docx2txtLoader,
    ".csv": CSVLoader,
    ".json": JSONLoader,
    ".xlsx": UnstructuredExcelLoader,
}

SENTENCE_TRANSFORMER_INSTANCE = SentenceTransformer(os.getenv("SENTENCE_TRANSFORMER_MODEL", "all-MiniLM-L6-v2"))
CHROMA_DB_CLIENT = chromadb.PersistentClient(path=os.getenv("CHROMA_DB_PATH", "./chroma_db"))
