import os
from pathlib import Path
import chromadb
from chromadb.utils import embedding_functions

def initialize_brainiac_kb():
    """
    Initializes the local vector database for the Brainiac agent on Windows.
    Uses sentence-transformers for local, free, zero-hallucination embeddings.
    """
    # Define absolute paths using pathlib for Windows compatibility
    base_dir = Path(__file__).parent.absolute()
    db_path = base_dir / "chroma_db"
    data_dir = base_dir / "data"
    
    # Ensure directories exist
    data_dir.mkdir(parents=True, exist_ok=True)
    
    # Initialize ChromaDB persistent client
    client = chromadb.PersistentClient(path=str(db_path))
    
    # Utilize a lightweight, highly efficient open-source embedding model
    ef = embedding_functions.SentenceTransformerEmbeddingFunction(
        model_name="all-MiniLM-L6-v2"
    )
    
    # Create or connect to the Brainiac memory collection
    collection = client.get_or_create_collection(
        name="brainiac_core_memory",
        embedding_function=ef
    )
    
    print(f"[SYSTEM] Brainiac RAG Engine initialized successfully.")
    print(f"[SYSTEM] Database persistent path: {db_path}")
    print(f"[SYSTEM] Awaiting ingestion of documents from: {data_dir}")
    
    return collection

if __name__ == "__main__":
    initialize_brainiac_kb()