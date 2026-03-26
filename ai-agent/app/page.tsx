"use client";
import { useState, useEffect } from "react";
import { HeaderBot, FloatingBot } from "./components/AnimatedBots";
import ReactMarkdown from "react-markdown";
import { VoiceAgent } from "./components/VoiceAgent";

type Message = {
  role: "user" | "assistant";
  content: { text: string }[];
};

// NEW: Define what a saved chat session looks like
type ChatSession = {
  id: string;
  title: string;
  history: Message[];
  updatedAt: number;
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Memory & Voice State
  const [sessionId, setSessionId] = useState("");
  const [savedSessions, setSavedSessions] = useState<ChatSession[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isVoiceAgentOpen, setIsVoiceAgentOpen] = useState(false);

  // Initialize and Load Saved Sessions
  useEffect(() => {
    // 🟢 Pull real history from the browser's local storage
    const stored = localStorage.getItem("slt_chat_sessions");

    if (stored) {
      const parsedSessions: ChatSession[] = JSON.parse(stored);
      setSavedSessions(parsedSessions);

      // Load the most recent chat automatically
      if (parsedSessions.length > 0) {
        setSessionId(parsedSessions[0].id);
        setMessages(parsedSessions[0].history);
      } else {
        createNewSession();
      }
    } else {
      createNewSession();
    }

    return () => {
      // cleanup
    };
  }, []);

  // 🟢 Helper to generate a fresh chat
  const createNewSession = () => {
    const newId = "session-" + Math.random().toString(36).substring(2, 15);
    setSessionId(newId);
    setMessages([]);
  };

  const deleteSession = (idToDelete: string) => {
    setSavedSessions((prev) => {
      const updated = prev.filter(s => s.id !== idToDelete);
      localStorage.setItem("slt_chat_sessions", JSON.stringify(updated));
      return updated;
    });
    // If the deleted session was active, start a fresh one
    if (idToDelete === sessionId) createNewSession();
  };

  const suggestions = [
    "What are the unlimited 4G data plans?",
    "How do I apply for a new SLT Fibre connection?",
    "Can you explain the PEO TV packages?",
    "How do I check my Mobitel postpaid bill?",
  ];



  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support voice input. Please use Google Chrome.");
      return;
    }



    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event: any) => {
      const currentTranscript = event.results[0][0].transcript;
      setInput(currentTranscript);
      sendMessage(currentTranscript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error === 'network') {
        alert(
          "Voice input failed in Brave.\n\nBrave blocks Google's speech service by default.\n\nFix: Go to brave://settings/privacy and enable 'Use Google services for push messaging', or use the text input instead."
        );
      }
    };

    recognition.start();
  };

  const sendMessage = async (overrideText?: string | React.MouseEvent) => {
    const textToSend = typeof overrideText === "string" ? overrideText : input;
    if (!textToSend.trim() || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: [{ text: textToSend }] }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          sessionId: sessionId
        }),
      });

      if (!res.ok) throw new Error(`Server rejected the request: ${res.status}`);

      const data = await res.json();

      if (data.fullMessage) {
        const finalMessages = [...newMessages, data.fullMessage];
        setMessages(finalMessages);

        // 🟢 SAVE TO LOCAL HISTORY: Automatically save the conversation to the sidebar
        setSavedSessions((prev) => {
          const existingIndex = prev.findIndex(s => s.id === sessionId);

          // Auto-generate a title based on the first message if it's a new chat
          let sessionTitle = "New Chat";
          if (existingIndex >= 0) {
            sessionTitle = prev[existingIndex].title;
          } else if (newMessages.length > 0) {
            sessionTitle = newMessages[0].content[0].text.substring(0, 30) + "...";
          }

          const updatedSession: ChatSession = {
            id: sessionId,
            title: sessionTitle,
            history: finalMessages,
            updatedAt: Date.now()
          };

          // Filter out the old version of this session and put the updated one at the top
          const filtered = prev.filter(s => s.id !== sessionId);
          const newSavedList = [updatedSession, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);

          // Save to browser
          localStorage.setItem("slt_chat_sessions", JSON.stringify(newSavedList));
          return newSavedList;
        });

        const replyText = typeof data.fullMessage.content[0].text === 'string'
          ? data.fullMessage.content[0].text
          : (data.fullMessage.content[0].text as any)?.text || "";

      }
    } catch (error) {
      console.error("Chat error:", error);
      alert("Error: Ensure your Python AgentCore server (my_agent.py) is running on port 8080.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-screen flex bg-slate-950 text-slate-50 font-sans selection:bg-[#00AD53]/30 overflow-hidden">

      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-20 left-10 w-96 h-96 bg-[#005B9F]/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#00AD53]/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes bounce-subtle { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes glow { 0%, 100% { box-shadow: 0 0 20px rgba(0, 173, 83, 0.2); } 50% { box-shadow: 0 0 30px rgba(0, 173, 83, 0.4); } }
        .animate-slide-up { animation: slideUp 0.5s ease-out; }
        .animate-glow { animation: glow 3s ease-in-out infinite; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #74A5D7; border-radius: 10px; opacity: 0.5; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #00AD53; }
      `}} />

      <div className={`shrink-0 transition-all duration-300 ease-in-out flex flex-col border-r border-slate-800 bg-slate-900/80 backdrop-blur-md z-20 overflow-hidden ${isSidebarOpen ? 'w-64 sm:w-72' : 'w-0'
        }`}>
        <div className="p-4 flex flex-col h-full w-64 sm:w-72">

          {/* 🟢 NEW CHAT BUTTON */}
          <button
            onClick={createNewSession}
            className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-[#005B9F]/20 to-transparent hover:bg-[#00AD53]/10 border border-[#74A5D7]/30 hover:border-[#00AD53]/50 rounded-xl transition-all text-sm font-semibold mb-6 shadow-sm mt-12 sm:mt-0 text-white hover:text-[#00AD53]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            New chat
          </button>

          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-2">Recent</div>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2">

            {/* 🟢 RENDER REAL SAVED SESSIONS */}
            {savedSessions.length === 0 ? (
              <div className="text-slate-600 text-xs px-2 italic">No recent chats.</div>
            ) : (
              savedSessions.map((session) => (
                <div key={session.id} className="relative group/item">
                  <button
                    onClick={() => {
                      setSessionId(session.id);
                      setMessages(session.history);
                      if (window.innerWidth < 640) setIsSidebarOpen(false);
                    }}
                    className={`w-full text-left px-3 py-3 pr-8 rounded-xl transition-all flex flex-col gap-1 group ${sessionId === session.id
                      ? "bg-slate-800 border border-slate-700 shadow-md text-white"
                      : "hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 border border-transparent"
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <svg className={`w-4 h-4 shrink-0 transition-colors ${sessionId === session.id ? "text-[#00AD53]" : "text-slate-500 group-hover:text-[#74A5D7]"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                      <span className="truncate text-sm font-medium">{session.title}</span>
                    </div>
                  </button>
                  {/* Delete button — appears on row hover */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg opacity-0 group-hover/item:opacity-100 transition-all text-slate-500 hover:text-red-400 hover:bg-red-500/10"
                    title="Delete chat"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col h-full relative z-10 transition-all duration-300">
        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-30">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all border border-transparent hover:border-slate-700"
            title="Toggle Sidebar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
        </div>

        <div className="max-w-4xl w-full mx-auto flex flex-col h-full p-4 sm:p-8">

          <header className="flex flex-col items-center justify-center gap-3 mb-6 mt-4 animate-slide-up">
            <div className="flex items-center gap-5">
              <HeaderBot />
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] via-[#50B848] to-[#00AD53] tracking-tight drop-shadow-lg">
                  SLT-Mobitel Agent
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 font-medium">The Connection • Enterprise AI</p>
              </div>
            </div>

            {/* Voice Agent launch button */}
            <button
              onClick={() => setIsVoiceAgentOpen(true)}
              className="flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-[#005B9F]/80 to-[#8B5CF6]/80 hover:from-[#005B9F] hover:to-[#8B5CF6] text-white rounded-full text-sm font-semibold shadow-lg hover:shadow-[#8B5CF6]/30 hover:scale-105 active:scale-95 transition-all border border-white/10 backdrop-blur-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5 10v4a2 2 0 002 2h2l4 4V4L9 8H7a2 2 0 00-2 2z" />
              </svg>
              Voice Agent
              <span className="inline-flex h-2 w-2 rounded-full bg-[#00AD53] animate-pulse" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-900/50 backdrop-blur-xl rounded-3xl p-5 sm:p-7 mb-6 shadow-2xl border border-slate-700/50 flex flex-col gap-5">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-90 w-full animate-glow rounded-2xl p-8">
                <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#74A5D7] to-[#00AD53] mb-2">How can I help you today?</p>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
                  {suggestions.map((suggestion, index) => (
                    <button key={index} onClick={() => sendMessage(suggestion)} className="px-5 py-4 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-[#00AD53]/50 rounded-2xl text-sm text-slate-200 transition-all text-left flex items-center gap-3 shadow-lg hover:-translate-y-1">
                      <span className="text-xl">💬</span> {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-slide-up`} style={{ animationDelay: `${i * 50}ms` }}>
                <div className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-6 py-4 shadow-lg ${msg.role === "user"
                  ? "bg-gradient-to-br from-[#005B9F] to-[#024285] text-white rounded-br-md border border-[#74A5D7]/20"
                  : "bg-slate-800/90 backdrop-blur-sm border border-slate-700 border-l-2 border-l-[#00AD53] text-slate-50 rounded-bl-md"
                  }`}>
                  <div className="flex items-start gap-4">
                    {msg.role === "assistant" && (
                      <div className="flex-shrink-0 mt-1">
                        <svg width="24" height="24" viewBox="0 0 100 100" fill="none">
                          <circle cx="50" cy="50" r="45" fill="#005B9F" opacity="0.2" />
                          <circle cx="35" cy="45" r="5" fill="#74A5D7" />
                          <circle cx="65" cy="45" r="5" fill="#00AD53" />
                          <path d="M 35 65 Q 50 75 65 65" stroke="#00AD53" strokeWidth="4" fill="none" strokeLinecap="round" />
                        </svg>
                      </div>
                    )}

                    <div className="flex-1 overflow-hidden min-w-[20px]">
                      {msg.role === "user" ? (
                        <p className="text-white font-medium">{msg.content[0]?.text}</p>
                      ) : (
                        <div className="prose prose-invert max-w-none">
                          <ReactMarkdown
                            components={{
                              h1: ({ node, ...props }) => <h1 className="text-xl font-bold text-white mb-2 border-b border-slate-700 pb-2" {...props} />,
                              h2: ({ node, ...props }) => <h2 className="text-lg font-bold text-[#00AD53] mt-4 mb-2" {...props} />,
                              h3: ({ node, ...props }) => <h3 className="text-md font-bold text-[#74A5D7] mt-3 mb-1" {...props} />,
                              p: ({ node, ...props }) => <p className="text-slate-200 leading-relaxed mb-3 last:mb-0" {...props} />,
                              strong: ({ node, ...props }) => <strong className="font-bold text-[#50B848]" {...props} />,
                              ul: ({ node, ...props }) => <ul className="list-disc pl-5 space-y-1 mb-3 text-slate-300" {...props} />,
                              li: ({ node, ...props }) => <li className="marker:text-[#00AD53]" {...props} />,
                              table: ({ node, ...props }) => (
                                <div className="my-4 overflow-x-auto rounded-xl border border-slate-700 bg-slate-900/60 shadow-inner">
                                  <table className="min-w-full divide-y divide-slate-700" {...props} />
                                </div>
                              ),
                              th: ({ node, ...props }) => <th className="px-4 py-3 bg-slate-800 text-left text-xs font-bold text-[#74A5D7] uppercase tracking-wider" {...props} />,
                              td: ({ node, ...props }) => <td className="px-4 py-3 text-sm border-t border-slate-700 text-slate-300" {...props} />,
                            }}
                          >
                            {(() => {
                              const rawText = msg.content?.[0]?.text;
                              if (!rawText) return "Connecting to SLT-Mobitel secure network...";

                              let textToRender = typeof rawText === 'string' ? rawText : (rawText as any)?.text || JSON.stringify(rawText);
                              textToRender = textToRender.replace(/<function_calls>[\s\S]*?<\/function_result>/g, "");
                              textToRender = textToRender.replace(/<invoke[\s\S]*?<\/invoke>/g, "");

                              return textToRender.trim();
                            })()}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start animate-slide-up">
                <div className="bg-slate-800/90 backdrop-blur-sm border border-slate-700 border-l-2 border-l-[#00AD53] rounded-2xl rounded-bl-md px-6 py-4 flex items-center gap-2 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 bg-[#005B9F] rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                    <div className="w-2.5 h-2.5 bg-[#74A5D7] rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                    <div className="w-2.5 h-2.5 bg-[#00AD53] rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="relative flex items-center gap-2 bg-slate-800/80 backdrop-blur-xl p-2.5 rounded-full border border-slate-700 shadow-2xl hover:border-[#74A5D7]/50 transition-all duration-300">

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isLoading && input.trim()) {
                  sendMessage();
                }
              }}
              placeholder={isListening ? "Listening..." : "Ask about SLT-Mobitel services..."}
              className="flex-1 bg-transparent border-none outline-none px-3 py-3.5 text-slate-50 placeholder-slate-400 focus:ring-0 text-base"
            />

            <button
              onClick={startListening}
              disabled={isLoading || isListening}
              className={`p-3 rounded-full transition-all flex items-center justify-center gap-1.5 ${
                isListening
                  ? "bg-red-500/20 text-red-400 animate-pulse border border-red-500/50 px-4"
                  : "bg-slate-700/50 text-slate-400 hover:text-[#00AD53] hover:bg-[#00AD53]/10 border border-transparent hover:border-[#00AD53]/40"
              }`}
              title={isListening ? "Listening..." : "Voice Input — mic reply only"}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 10v2a7 7 0 01-14 0v-2m7 6v4m-3-4h6M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3z" />
              </svg>
              {isListening && <span className="text-xs font-semibold pr-1">Speak now</span>}
            </button>

            <button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              className="bg-gradient-to-r from-[#50B848] to-[#00AD53] hover:from-[#00AD53] hover:to-[#008f44] disabled:from-slate-700 disabled:to-slate-700 text-white px-5 sm:px-7 py-3 rounded-full transition-all flex items-center justify-center gap-2.5 font-bold shadow-lg hover:scale-105 active:scale-95"
            >
              <span className="hidden sm:block text-sm">Send</span>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
            </button>
          </div>
        </div>
      </div>

      <FloatingBot />
      <VoiceAgent isOpen={isVoiceAgentOpen} onClose={() => setIsVoiceAgentOpen(false)} />
    </div>
  );
}