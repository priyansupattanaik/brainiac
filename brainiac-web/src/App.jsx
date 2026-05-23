import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Cpu, Database, Activity, ChevronRight, 
  ChevronLeft, Terminal, X, Server, Clock, 
  Sparkles, RefreshCw, BarChart2, Shield, CircleDot
} from 'lucide-react';
import { chatService, systemService } from './services/api';

function App() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "System initiated. I am Brainiac, your universal system core. I am connected to your local ChromaDB memory database.",
      sender: 'bot',
      timestamp: new Date(),
      context: [
        "Core Module loaded: rag_engine.py v1.0.4",
        "Memory store initialized: /chroma_db",
        "Connection status: Active secure connection to local API server."
      ]
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  // RAG Context Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [retrievedContexts, setRetrievedContexts] = useState([
    "Core Module loaded: rag_engine.py v1.0.4",
    "Memory store initialized: /chroma_db",
    "Connection status: Active secure connection to local API server."
  ]);

  // Forecast state
  const [forecastOpen, setForecastOpen] = useState(false);
  const [forecastData, setForecastData] = useState([]);
  const [isPredicting, setIsPredicting] = useState(false);
  const [forecastStatus, setForecastStatus] = useState('idle'); // 'idle' | 'retrieved' | 'error'
  const [hasNewForecast, setHasNewForecast] = useState(false);
  
  // Backend server online verification
  const [serverOnline, setServerOnline] = useState(false);
  const [serverLatency, setServerLatency] = useState(null);

  const chatEndRef = useRef(null);

  // Auto scroll to chat end
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Ping backend on load to check status
  useEffect(() => {
    const checkServerStatus = async () => {
      const startTime = performance.now();
      try {
        // Run quick check via predict schedule
        await systemService.predictSchedule();
        const endTime = performance.now();
        setServerOnline(true);
        setServerLatency(Math.round(endTime - startTime));
      } catch (err) {
        setServerOnline(false);
        setServerLatency(null);
      }
    };
    checkServerStatus();
    const interval = setInterval(checkServerStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMessageText = inputText;
    const userMsg = {
      id: Date.now(),
      text: userMessageText,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const data = await chatService.sendMessage(userMessageText);
      const botMsg = {
        id: Date.now() + 1,
        text: data.response,
        sender: 'bot',
        timestamp: new Date(),
        context: data.retrieved_context || []
      };

      setMessages(prev => [...prev, botMsg]);

      // If response contains RAG database chunks, push to retrieved context and notify/open drawer
      if (data.retrieved_context && data.retrieved_context.length > 0) {
        setRetrievedContexts(data.retrieved_context);
        setDrawerOpen(true);
      }
    } catch (error) {
      console.error("Chat dispatch error:", error);
    } finally {
      setIsTyping(false);
    }
  };

  const handlePredictSchedule = async () => {
    setIsPredicting(true);
    setForecastStatus('idle');
    try {
      const data = await systemService.predictSchedule();
      if (data.status === 'success' || data["24h_forecast"]) {
        setForecastData(data["24h_forecast"]);
        setForecastStatus('retrieved');
        setForecastOpen(true);
        setHasNewForecast(true);
        // Clear forecast alert pulse after 4s
        setTimeout(() => setHasNewForecast(false), 4000);
      } else {
        setForecastStatus('error');
      }
    } catch (err) {
      setForecastStatus('error');
    } finally {
      setIsPredicting(false);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090b] text-[#ffffff] font-sans selection:bg-white selection:text-black antialiased">
      
      {/* Main Workspace Frame */}
      <div className="flex flex-1 flex-col relative h-full w-full">
        
        {/* Apple-style Premium Header */}
        <header className="flex h-16 w-full items-center justify-between border-b border-zinc-800/80 px-6 backdrop-blur-md bg-zinc-950/60 z-20">
          <div className="flex items-center space-x-3">
            <div className="relative flex items-center justify-center h-7 w-7 rounded-lg bg-white/10 text-white border border-white/20">
              <Cpu className="h-4 w-4" />
              {serverOnline && (
                <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-zinc-950" />
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-semibold tracking-wider text-zinc-400 font-mono">BRAINIAC // CORE</span>
              <div className="flex items-center space-x-1.5">
                <span className="text-[10px] text-zinc-500 font-mono">
                  {serverOnline ? `LOCAL SERVER ACTIVE (PORT 8000)` : 'STANDALONE OFFLINE SIMULATION'}
                </span>
                {serverOnline && (
                  <>
                    <span className="h-1 w-1 rounded-full bg-zinc-700" />
                    <span className="text-[10px] text-emerald-400 font-mono">{serverLatency ? `${serverLatency}ms` : 'online'}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Context Sidebar Trigger Toggle */}
            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg border text-xs font-medium font-mono transition-all duration-200 ${
                drawerOpen 
                  ? 'bg-white text-black border-white' 
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">RAG Memory ({retrievedContexts.length})</span>
            </button>

            {/* PREDICT SCHEDULE SYSTEM PRE-WARM BUTTON */}
            <button
              onClick={handlePredictSchedule}
              disabled={isPredicting}
              className={`relative flex items-center space-x-2 px-4 py-1.5 rounded-lg text-xs font-semibold font-mono tracking-wide transition-all duration-300 ${
                isPredicting 
                  ? 'bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed' 
                  : 'bg-white hover:bg-zinc-200 text-black border border-white active:scale-95 shadow-md shadow-white/5'
              }`}
            >
              {isPredicting ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Activity className={`h-3.5 w-3.5 ${hasNewForecast ? 'pulse-indicator text-emerald-600' : ''}`} />
              )}
              <span>{isPredicting ? 'PREDICTING...' : 'PREDICT SCHEDULE'}</span>
              
              {/* Highlight state if fresh forecast arrived */}
              {hasNewForecast && (
                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Workspace Body: contains main chat feed */}
        <main className="flex flex-1 flex-col overflow-y-auto px-4 md:px-8 py-6 chat-container relative">
          
          <div className="max-w-3xl w-full mx-auto space-y-6 flex-1 pb-24">
            
            {/* Welcome card */}
            <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 backdrop-blur-sm space-y-3">
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-zinc-400" />
                <span className="text-xs font-semibold tracking-wider uppercase text-zinc-400 font-mono">System Integrity Report</span>
              </div>
              <h2 className="text-lg font-semibold tracking-tight font-mono">APPLE MINIMALIST INTERFACE</h2>
              <p className="text-xs text-zinc-400 leading-relaxed font-sans text-left">
                Brainiac is configured as a high-fidelity local RAG assistant. Below you can chat directly with your universal database. Clicking the <strong className="text-white font-mono">PREDICT SCHEDULE</strong> core action executes forecasting to optimize and pre-warm virtual resources.
              </p>
              <div className="flex flex-wrap gap-2 pt-1.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-400 border border-zinc-700">
                  POST /chat
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-400 border border-zinc-700">
                  GET /system/predict-schedule
                </span>
              </div>
            </div>

            {/* Message Stack */}
            <div className="space-y-6">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center space-x-2 mb-1.5">
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      {msg.sender === 'user' ? 'DEVELOPER' : 'BRAINIAC SYSTEM'}
                    </span>
                    <span className="text-[9px] text-zinc-600 font-mono">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>

                  {/* Bubble Container: STRICTLY LEFT ALIGNED */}
                  <div 
                    onClick={() => {
                      if (msg.context && msg.context.length > 0) {
                        setRetrievedContexts(msg.context);
                        setDrawerOpen(true);
                      }
                    }}
                    className={`max-w-[85%] rounded-xl px-5 py-3.5 shadow-sm text-left align-left border cursor-pointer hover:border-zinc-700 transition-all duration-200 ${
                      msg.sender === 'user'
                        ? 'bg-zinc-800/80 border-zinc-700/60 text-[#ffffff]'
                        : 'bg-zinc-900 border-zinc-800 text-[#f4f4f5]'
                    }`}
                  >
                    {/* Strictly Left-aligned typography */}
                    <div className="text-sm leading-relaxed whitespace-pre-wrap text-left select-text font-sans break-words">
                      {msg.text}
                    </div>

                    {msg.context && msg.context.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-400 hover:text-white transition-colors duration-150">
                        <span className="flex items-center space-x-1 font-mono">
                          <Database className="h-3 w-3" />
                          <span>Retrieved context chunks ({msg.context.length})</span>
                        </span>
                        <span className="flex items-center space-x-0.5 text-zinc-500">
                          <span className="text-[9px] font-mono">VIEW DETAILS</span>
                          <ChevronRight className="h-3 w-3" />
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <div className="flex flex-col items-start">
                  <span className="text-[10px] font-mono text-zinc-500 mb-1">BRAINIAC RETRIEVING MEMORIES...</span>
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-3.5 flex items-center space-x-2">
                    <div className="h-2 w-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="h-2 w-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="h-2 w-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              
              <div ref={chatEndRef} />
            </div>
          </div>
        </main>

        {/* Anchored Input Area */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-[#09090b] via-[#09090b]/90 to-transparent z-10">
          <div className="max-w-3xl w-full mx-auto">
            <form onSubmit={handleSendMessage} className="relative flex items-center">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Query system knowledge database or prompt operations..."
                className="w-full h-12 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 focus:border-white pl-4 pr-12 text-sm text-[#ffffff] focus:outline-none focus:ring-0 placeholder-zinc-500 transition-all duration-200 text-left"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className={`absolute right-2.5 h-7 w-7 rounded-lg flex items-center justify-center transition-all duration-200 ${
                  inputText.trim() 
                    ? 'bg-white text-black hover:bg-zinc-200 active:scale-95' 
                    : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
            <div className="mt-2.5 flex items-center justify-between text-[9px] font-mono text-zinc-500 tracking-wider">
              <span>SECURITY PROTOCOL: SHA-256</span>
              <span>INPUT TEXT IS STRICTLY LEFT-ALIGNED</span>
            </div>
          </div>
        </div>
      </div>

      {/* RAG Retrieved Context Side Panel Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ translateX: '100%' }}
            animate={{ translateX: 0 }}
            exit={{ translateX: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="w-full max-w-sm sm:w-80 md:w-96 border-l border-zinc-800 glass-panel h-full flex flex-col z-30 relative"
          >
            {/* Drawer Header */}
            <div className="flex h-16 items-center justify-between px-6 border-b border-zinc-800 bg-zinc-950/40">
              <div className="flex items-center space-x-2">
                <Database className="h-4 w-4 text-zinc-400" />
                <span className="text-xs font-semibold font-mono tracking-wider">RETRIEVED RAG CONTEXT</span>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded-lg text-zinc-500 hover:text-white transition-colors duration-150 hover:bg-zinc-800/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="space-y-1.5 pb-2">
                <p className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest">Database Information</p>
                <h3 className="text-xs font-semibold text-white leading-normal">
                  ChromaDB vector query matched {retrievedContexts.length} chunks relative to the user query.
                </h3>
              </div>

              {retrievedContexts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-zinc-500 border border-zinc-800/55 rounded-xl bg-zinc-950/40">
                  <Database className="h-8 w-8 mb-2 opacity-30" />
                  <span className="text-xs font-mono">NO CONTEXT LOADED</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {retrievedContexts.map((contextStr, idx) => (
                    <div 
                      key={idx} 
                      className="p-4 rounded-lg bg-zinc-950/60 border border-zinc-800/80 space-y-2 hover:border-zinc-700/60 transition-colors duration-150"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[8px] font-mono bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded border border-zinc-700">
                          CHUNK 0{idx + 1}
                        </span>
                        <span className="text-[9px] text-zinc-500 font-mono">Similarity: High</span>
                      </div>
                      <p className="text-xs text-zinc-300 font-mono leading-relaxed text-left whitespace-pre-wrap break-words select-all bg-zinc-900/40 p-2 border border-zinc-800 rounded">
                        {contextStr}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-zinc-800 bg-zinc-950/20 text-center">
              <span className="text-[9px] text-zinc-500 font-mono tracking-widest">BRAINIAC VECTOR DB ENGINE</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 24-hour Forecast Dashboard Overlay Modal */}
      <AnimatePresence>
        {forecastOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl border border-zinc-800 rounded-xl bg-zinc-900/90 shadow-2xl p-6 relative overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div className="flex items-center space-x-2.5">
                  <BarChart2 className="h-5 w-5 text-white" />
                  <div>
                    <h3 className="text-sm font-semibold font-mono text-white tracking-wider">SYSTEM SCHEDULE PRE-WARM FORECAST</h3>
                    <p className="text-[10px] font-mono text-zinc-500 uppercase">TimesFM AI Predictive Allocation Model</p>
                  </div>
                </div>
                <button
                  onClick={() => setForecastOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-white transition-colors duration-150 hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Forecast graph details */}
              <div className="py-6 space-y-6">
                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3 border border-zinc-800 bg-zinc-950/50 rounded-lg">
                    <span className="text-[9px] text-zinc-500 block">SCHEDULER STATUS</span>
                    <span className="text-emerald-400 font-semibold flex items-center space-x-1.5 mt-0.5">
                      <CircleDot className="h-3 w-3 pulse-indicator" />
                      <span>OPTIMIZATION WARMED</span>
                    </span>
                  </div>
                  <div className="p-3 border border-zinc-800 bg-zinc-950/50 rounded-lg">
                    <span className="text-[9px] text-zinc-500 block">FORECAST TARGET</span>
                    <span className="text-white font-semibold mt-0.5 block">NEXT 24 HOURS (WORKLOAD)</span>
                  </div>
                </div>

                {/* Graph Visualization */}
                <div className="space-y-2">
                  <div className="flex items-end justify-between h-40 bg-zinc-950/80 border border-zinc-800 rounded-xl px-4 pt-8 pb-3 relative">
                    {/* Background Grid Lines */}
                    <div className="absolute inset-x-0 top-1/4 border-b border-zinc-900/60 pointer-events-none" />
                    <div className="absolute inset-x-0 top-2/4 border-b border-zinc-900/60 pointer-events-none" />
                    <div className="absolute inset-x-0 top-3/4 border-b border-zinc-900/60 pointer-events-none" />

                    {/* Chart Bars */}
                    {forecastData.map((val, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center h-full group relative mx-0.5 sm:mx-1">
                        {/* Tooltip on hover */}
                        <div className="absolute -top-6 scale-0 group-hover:scale-100 bg-white text-black text-[9px] font-semibold py-0.5 px-1.5 rounded transition-all duration-150 pointer-events-none z-10 font-mono shadow">
                          {Math.round(val * 100)}%
                        </div>
                        
                        {/* Bar fill */}
                        <div className="w-full flex items-end h-full">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${Math.max(val * 100, 4)}%` }}
                            transition={{ duration: 0.8, delay: idx * 0.015, ease: 'easeOut' }}
                            className={`w-full rounded-t-sm transition-all duration-300 ${
                              val > 0.8 
                                ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.4)]' 
                                : val > 0.4
                                ? 'bg-zinc-400'
                                : 'bg-zinc-700'
                            }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Horizontal axis time scale labels */}
                  <div className="flex justify-between px-2 text-[9px] font-mono text-zinc-500 pt-1">
                    <span>NOW</span>
                    <span>+6h</span>
                    <span>+12h (Peak)</span>
                    <span>+18h</span>
                    <span>+24h</span>
                  </div>
                </div>

                <div className="p-4 border border-zinc-800 bg-zinc-950/30 rounded-lg text-xs leading-relaxed text-zinc-400 space-y-1">
                  <p className="font-semibold text-white font-mono flex items-center space-x-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-zinc-300" />
                    <span>How it works: Pre-Warming RAM & GPU</span>
                  </p>
                  <p className="font-sans text-left">
                    The TimesFM predictive model evaluates keyboard activity telemetry. By detecting upcoming high-workload slots (indicated in bright bars), the core system automatically locks key vector embeddings into RAM and spins up Ollama/Llama modules, preventing latency spikes upon user return.
                  </p>
                </div>
              </div>

              {/* Footer action */}
              <div className="flex justify-end pt-3 border-t border-zinc-800">
                <button
                  onClick={() => setForecastOpen(false)}
                  className="bg-white hover:bg-zinc-200 text-black text-xs font-semibold px-4 py-2 rounded-lg font-mono tracking-wide transition-all duration-150 active:scale-95"
                >
                  DISMISS DIAGNOSTICS
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
