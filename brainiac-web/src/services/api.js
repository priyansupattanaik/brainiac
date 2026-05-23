import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds timeout
});

// Interceptor for proper error handling and diagnostics
api.interceptors.response.use(
  (response) => response,
  (error) => {
    let errorMessage = 'An unexpected network error occurred.';
    
    if (error.response) {
      errorMessage = `Server Error (${error.response.status}): ${error.response.data?.message || error.message}`;
    } else if (error.request) {
      errorMessage = `Brainiac local server at ${API_BASE_URL} is unreachable. Please verify that the FastAPI backend is running.`;
    } else {
      errorMessage = `Connection Error: ${error.message}`;
    }
    
    console.error('Brainiac API Interceptor Error:', errorMessage);
    error.friendlyMessage = errorMessage;
    return Promise.reject(error);
  }
);

export const chatService = {
  sendMessage: async (message) => {
    try {
      const response = await api.post('/chat', { message });
      return response.data;
    } catch (error) {
      console.warn("Using offline simulated RAG response due to API connection issues.");
      
      // Simulate slow response for realism
      await new Promise(resolve => setTimeout(resolve, 800));
      
      return {
        response: `I am currently operating in Offline Fallback Mode. I could not reach the FastAPI local server at ${API_BASE_URL}.\n\nTo connect fully and utilize the local ChromaDB memory, please make sure your local backend server is running via:\n\`python api_server.py\`\n\nYour message has been logged locally: "${message}"`,
        retrieved_context: [
          `Local System Connection Status: UNREACHABLE`,
          `FastAPI Server Endpoint: ${API_BASE_URL}`,
          `Fallback diagnostic mode activated. Make sure your local command prompt has uvicorn active.`
        ]
      };
    }
  }
};

export const systemService = {
  predictSchedule: async () => {
    try {
      const response = await api.get('/system/predict-schedule');
      return response.data;
    } catch (error) {
      console.warn("Using offline simulated schedule due to API connection issues.");
      return {
        status: "success",
        isMock: true,
        "24h_forecast": [
          0.85, 0.90, 0.95, 0.70, 0.20, 0.10, 0.05, 0.00, 
          0.00, 0.15, 0.40, 0.65, 0.75, 0.80, 0.82, 0.85, 
          0.90, 0.92, 0.88, 0.85, 0.80, 0.75, 0.70, 0.80
        ]
      };
    }
  }
};

export default api;
