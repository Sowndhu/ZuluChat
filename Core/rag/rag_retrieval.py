import chromadb
from sentence_transformers import SentenceTransformer
from dotenv import load_dotenv
from constants.rag_config import CHROMA_DB_CLIENT, SENTENCE_TRANSFORMER_INSTANCE

client = CHROMA_DB_CLIENT
model = SENTENCE_TRANSFORMER_INSTANCE

def retrieve_context(query: str, collection_name: str) -> str:
    collection = client.get_collection(name=collection_name)
    query_embedding = model.encode(query).tolist()

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=5,
    )
    documents = results.get("documents", [[]])[0]
    if not documents:
        return ""
    context = "\n".join(documents)
    return context

def retrieve_context_from_multiple_collections(query: str, collection_names: list[str]) -> str:
    context = ""
    for collection_name in collection_names:
        context += retrieve_context(query, collection_name) + "\n"
    return context


    