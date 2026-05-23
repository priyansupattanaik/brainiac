import uvicorn
from fastapi import FastAPI, BackgroundTasks
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import requests
import json

# Import our custom Brainiac modules
from rag_engine import initialize_brainiac_kb
from telemetry import log_interaction
from habit_predictor import predict_activity

# Initialize the API
app = FastAPI(title="Brainiac Universal API", version="1.0")

# Configure CORS to allow your future Netlify frontend to communicate with Windows
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # We will lock this down to your Netlify URL later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the local RAG database on startup
print("[SYSTEM] Booting Brainiac Core Modules...")
rag_collection = initialize_brainiac_kb()

# Pydantic Schemas for Data Validation
class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str
    retrieved_context: List[str]

def get_ollama_model():
    """
    Dynamically select the best installed model on the user's Windows machine.
    Prioritizes fast models like qwen2.5-coder:1.5b or gemma3:1b for ultra-fast low-latency,
    then falls back to qwen3.5:latest, gemma4:e4b, or any available model on their Ollama list.
    """
    try:
        r = requests.get("http://localhost:11434/api/tags", timeout=3)
        if r.status_code == 200:
            models = [m["name"] for m in r.json().get("models", [])]
            
            # Prioritized checklist
            priorities = [
                "qwen2.5-coder:1.5b", 
                "gemma3:1b", 
                "qwen3.5:latest", 
                "gemma4:e4b",
                "gemma4-think:latest"
            ]
            for p in priorities:
                if p in models:
                    return p
                # Check for substring match (e.g. "qwen2.5-coder" matches "qwen2.5-coder:1.5b")
                for m in models:
                    if p.split(":")[0] in m:
                        return m
            if models:
                return models[0]
    except Exception:
        pass
    return "qwen2.5-coder:1.5b" # Default fallback

@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest, background_tasks: BackgroundTasks):
    """
    Receives messages from the frontend, queries local memory, logs activity,
    and runs a local Ollama LLM model with contextual prompts.
    """
    # 1. Background Telemetry: Log this interaction without slowing down the response
    background_tasks.add_task(log_interaction)

    # 2. RAG Retrieval: Query local Windows ChromaDB
    results = rag_collection.query(
        query_texts=[request.message],
        n_results=3
    )
    
    # Extract documents safely
    context_chunks = results['documents'][0] if results['documents'] else []

    # 3. Dynamic Local Ollama Model Integration
    ollama_url = "http://localhost:11434/api/generate"
    selected_model = get_ollama_model()
    
    print(f"[LLM ENGINE] Selected active local model: {selected_model}")
    
    # Format retrieved RAG context for prompt ingestion
    context_str = "\n".join([f"- {chunk}" for chunk in context_chunks]) if context_chunks else "No specific context retrieved."

    # Construct the instruction-aligned system prompt
    prompt = (
        "System: You are Brainiac, an advanced minimalist personal AI core running locally on Windows. "
        "You have access to the developer's local knowledge base RAG memory.\n"
        "Answer the developer's query concisely, in a helpful and slightly futuristic tone.\n"
        "Use the retrieved context below to answer. If the context is empty or unrelated, answer using your general intelligence.\n"
        "CRITICAL: Keep your output strictly left-aligned.\n\n"
        f"Retrieved Local Context from ChromaDB:\n{context_str}\n\n"
        f"Developer's Message: {request.message}\n\n"
        "Brainiac Core Response:"
    )

    try:
        payload = {
            "model": selected_model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.3
            }
        }
        
        response = requests.post(ollama_url, json=payload, timeout=20)
        
        if response.status_code == 200:
            llm_response = response.json().get("response", "").strip()
        else:
            llm_response = (
                f"[SYSTEM ALERT] Ollama server returned error code {response.status_code}.\n"
                f"Check model status or run `ollama run {selected_model}` in the console."
            )
            
    except Exception as e:
        llm_response = (
            f"I am operating in Offline Sandbox Mode. I could not connect to your local Ollama server at http://localhost:11434.\n\n"
            f"Please verify that Ollama is currently running in your Windows system tray or via the CLI.\n\n"
            f"Active Local Model Configured: {selected_model}\n"
            f"Connection Error: {str(e)}"
        )

    return ChatResponse(
        response=llm_response,
        retrieved_context=context_chunks
    )

@app.get("/system/predict-schedule")
async def get_schedule_prediction():
    """
    Triggers the TimesFM model to forecast your next 24 hours of work.
    Used to pre-warm the LLM into GPU/RAM before you even arrive.
    """
    forecast = predict_activity()
    if forecast is None:
        return {"status": "error", "message": "Not enough telemetry data."}
    
    return {"status": "success", "24h_forecast": forecast}

if __name__ == "__main__":
    # Run the server on port 8000
    uvicorn.run(app, host="0.0.0.0", port=8000)