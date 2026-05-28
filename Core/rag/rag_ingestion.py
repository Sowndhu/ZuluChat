from constants.rag_config import DOCUMENT_LOADER, SENTENCE_TRANSFORMER_INSTANCE, CHROMA_DB_CLIENT
from langchain_text_splitters import RecursiveCharacterTextSplitter
from sentence_transformers import SentenceTransformer
import chromadb
import os
from dotenv import load_dotenv
load_dotenv()

client = CHROMA_DB_CLIENT

text_splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)

model = SENTENCE_TRANSFORMER_INSTANCE

def get_loader(file_path: str):
    _, extension = os.path.splitext(file_path) 
    extension = extension.lower()
    if extension in DOCUMENT_LOADER:
        return DOCUMENT_LOADER[extension](file_path)   # eg: PDFLoader(file_path)
    else:
        raise ValueError(f"Unsupported file type: {extension}")
   

def ingest_document(
    file_path: str, 
    collection_name:str = os.getenv("CHROMA_DEFAULT_COLLECTION_NAME", "default_collection"), 
    metadata: dict = None
    ):

    collection = client.get_or_create_collection(name=collection_name)

    loader = get_loader(file_path)
    documents = loader.load()
    full_text = ""
    for doc in documents: 
        full_text += doc.page_content + "\n"

    chunks = text_splitter.split_text(full_text)
    embeddings = model.encode(chunks)
    file_name = os.path.basename(file_path)
    ids = [f"{file_name}_{i}" for i in range(len(chunks))]
    metadatas = []

    for _ in chunks:
        chunk_metadata = {"source": file_name}
        if metadata:
            chunk_metadata.update(metadata)
        metadatas.append(chunk_metadata)
    
    collection.add(
        documents=chunks,
        embeddings=embeddings.tolist(),
        ids=ids,
        metadatas=metadatas,
    )
    print(f"Ingested {len(chunks)} chunks from {file_path}")
    return collection

def ingest_multiple_documents(document_list: list[str]):
    for document_path in document_list:
        ingest_document(document_path)