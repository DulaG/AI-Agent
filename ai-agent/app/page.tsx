"use client";
import { useState, useEffect } from "react";
import { HeaderBot, FloatingBot } from "./components/AnimatedBots";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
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

  // Memory, Voice & UI State
  const [sessionId, setSessionId] = useState("");
  const [savedSessions, setSavedSessions] = useState<ChatSession[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isVoiceAgentOpen, setIsVoiceAgentOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");

  // Filtered sessions based on search query
  const filteredSessions = savedSessions.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Toggle theme and persist to localStorage
  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem("slt_theme", next ? "dark" : "light");
      return next;
    });
  };

  // Initialize and Load Saved Sessions + Theme
  useEffect(() => {
    const stored = localStorage.getItem("slt_chat_sessions");
    if (stored) {
      const parsedSessions: ChatSession[] = JSON.parse(stored);
      setSavedSessions(parsedSessions);
    }
    const savedTheme = localStorage.getItem("slt_theme");
    if (savedTheme) setIsDarkMode(savedTheme === "dark");
    // Always open a new blank chat on page load/refresh
    createNewSession();
  }, []);

  // Save an edited user message: truncate history to that turn and re-send
  const saveEdit = async (index: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    setEditingIndex(null);
    // Keep all messages up to (not including) the edited message
    const truncated = messages.slice(0, index);
    setMessages(truncated);
    await sendMessage(trimmed, truncated);
  };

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

  const sendMessage = async (overrideText?: string | React.MouseEvent, baseHistory?: Message[]) => {
    const textToSend = typeof overrideText === "string" ? overrideText : input;
    if (!textToSend.trim() || isLoading) return;

    const newMessages: Message[] = [...(baseHistory ?? messages), { role: "user", content: [{ text: textToSend }] }];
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
    <div className={`h-screen flex font-sans selection:bg-[#00AD53]/30 overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-slate-950 text-slate-50' : 'bg-gray-100 text-gray-900'}`}>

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

      <div className={`shrink-0 transition-all duration-300 ease-in-out flex flex-col border-r z-20 overflow-hidden ${isSidebarOpen ? 'w-64 sm:w-72' : 'w-0'} ${isDarkMode ? 'border-slate-800 bg-slate-900/80 backdrop-blur-md' : 'border-gray-300 bg-white/90 backdrop-blur-md'}`}>
        <div className="p-4 flex flex-col h-full w-64 sm:w-72">

          {/* NEW CHAT BUTTON */}
          <button
            onClick={createNewSession}
            className={`flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-[#005B9F]/20 to-transparent hover:bg-[#00AD53]/10 border border-[#74A5D7]/30 hover:border-[#00AD53]/50 rounded-xl transition-all text-sm font-semibold mb-4 shadow-sm mt-12 sm:mt-0 hover:text-[#00AD53] ${isDarkMode ? 'text-white' : 'text-gray-800'}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            New chat
          </button>

          {/* SEARCH BAR */}
          <div className="relative mb-3">
            <svg className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-slate-400' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl text-sm outline-none border transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500 focus:border-[#74A5D7]/60' : 'bg-gray-100 border-gray-300 text-gray-800 placeholder-gray-400 focus:border-[#005B9F]/50'}`}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-gray-400 hover:text-gray-700'}`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
          </div>

          {/* DARK / LIGHT MODE TOGGLE */}
          {/* <button
            onClick={toggleTheme}
            className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl border text-sm font-medium transition-all mb-4 ${isDarkMode ? 'bg-slate-800/60 border-slate-700 text-slate-300 hover:border-[#74A5D7]/50 hover:text-white' : 'bg-gray-100 border-gray-300 text-gray-700 hover:border-[#005B9F]/40 hover:text-gray-900'}`}
          >
            <span className="flex items-center gap-2">
              {isDarkMode ? (
                <svg className="w-4 h-4 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              ) : (
                <svg className="w-4 h-4 text-[#005B9F]" fill="currentColor" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" /></svg>
              )}
              {isDarkMode ? 'Light Mode' : 'Dark Mode'}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-slate-700 text-slate-400' : 'bg-gray-200 text-gray-500'}`}>
              {isDarkMode ? 'ON' : 'OFF'}
            </span>
          </button>*/}

          <div className={`text-xs font-semibold uppercase tracking-wider mb-3 px-2 ${isDarkMode ? 'text-slate-500' : 'text-gray-400'}`}>
            {searchQuery ? `Results (${filteredSessions.length})` : 'Recent'}
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2">

            {/* RENDER FILTERED SAVED SESSIONS */}
            {filteredSessions.length === 0 ? (
              <div className={`text-xs px-2 italic ${isDarkMode ? 'text-slate-600' : 'text-gray-400'}`}>
                {searchQuery ? `No chats matching "${searchQuery}"` : 'No recent chats.'}
              </div>
            ) : (
              filteredSessions.map((session) => (
                <div key={session.id} className="relative group/item">
                  <button
                    onClick={() => {
                      setSessionId(session.id);
                      setMessages(session.history);
                      if (window.innerWidth < 640) setIsSidebarOpen(false);
                    }}
                    className={`w-full text-left px-3 py-3 pr-8 rounded-xl transition-all flex flex-col gap-1 group ${sessionId === session.id
                      ? isDarkMode ? 'bg-slate-800 border border-slate-700 shadow-md text-white' : 'bg-blue-50 border border-blue-200 shadow-md text-gray-900'
                      : isDarkMode ? 'hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 border border-transparent' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-800 border border-transparent'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <svg className={`w-4 h-4 shrink-0 transition-colors ${sessionId === session.id ? 'text-[#00AD53]' : isDarkMode ? 'text-slate-500 group-hover:text-[#74A5D7]' : 'text-gray-400 group-hover:text-[#005B9F]'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                      <span className="truncate text-sm font-medium">{session.title}</span>
                    </div>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }}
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

      <div className={`flex-1 flex flex-col h-full relative z-10 transition-all duration-300 ${isDarkMode ? '' : ''}`}>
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
            {/*<button
              onClick={() => setIsVoiceAgentOpen(true)}
              className="flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-[#005B9F]/80 to-[#8B5CF6]/80 hover:from-[#005B9F] hover:to-[#8B5CF6] text-white rounded-full text-sm font-semibold shadow-lg hover:shadow-[#8B5CF6]/30 hover:scale-105 active:scale-95 transition-all border border-white/10 backdrop-blur-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5 10v4a2 2 0 002 2h2l4 4V4L9 8H7a2 2 0 00-2 2z" />
              </svg>
              Voice Agent
              <span className="inline-flex h-2 w-2 rounded-full bg-[#00AD53] animate-pulse" />
            </button>*/}
          </header>

          <div className={`flex-1 overflow-y-auto custom-scrollbar backdrop-blur-xl rounded-3xl p-5 sm:p-7 mb-6 shadow-2xl flex flex-col gap-5 ${isDarkMode ? 'bg-slate-900/50 border border-slate-700/50' : 'bg-white/80 border border-gray-200'}`}>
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

                {/* USER MESSAGE */}
                {msg.role === "user" ? (
                  <div className="group/msg relative max-w-[85%] sm:max-w-[80%]">
                    {editingIndex === i ? (
                      /* ── EDIT MODE ── */
                      <div className={`rounded-2xl rounded-br-md border border-[#74A5D7]/40 shadow-lg overflow-hidden`}>
                        <textarea
                          autoFocus
                          value={editingText}
                          onChange={e => setEditingText(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveEdit(i); }
                            if (e.key === 'Escape') { setEditingIndex(null); }
                          }}
                          rows={Math.min(8, editingText.split('\n').length + 1)}
                          className="w-full bg-[#024285] text-white px-5 py-3 resize-none outline-none text-sm leading-relaxed min-w-[220px]"
                        />
                        <div className="flex items-center justify-end gap-2 px-4 py-2 bg-[#013066] border-t border-[#74A5D7]/20">
                          <button
                            onClick={() => setEditingIndex(null)}
                            className="px-3 py-1.5 text-xs text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-all"
                          >Cancel</button>
                          <button
                            onClick={() => saveEdit(i)}
                            disabled={!editingText.trim() || isLoading}
                            className="px-4 py-1.5 text-xs font-semibold bg-[#00AD53] hover:bg-[#008f44] disabled:bg-slate-600 text-white rounded-lg transition-all"
                          >Save & Send</button>
                        </div>
                      </div>
                    ) : (
                      /* ── READ MODE ── */
                      <>
                        <div className="bg-gradient-to-br from-[#005B9F] to-[#024285] text-white rounded-2xl rounded-br-md border border-[#74A5D7]/20 px-6 py-4 shadow-lg">
                          <p className="text-white font-medium whitespace-pre-wrap">{msg.content[0]?.text}</p>
                        </div>
                        {/* Edit pencil — appears on hover */}
                        <button
                          onClick={() => { setEditingIndex(i); setEditingText(msg.content[0]?.text ?? ""); }}
                          disabled={isLoading}
                          className="absolute -left-8 top-1/2 -translate-y-1/2 p-1.5 rounded-lg opacity-0 group-hover/msg:opacity-100 transition-all text-slate-500 hover:text-[#74A5D7] hover:bg-slate-800/60 disabled:pointer-events-none"
                          title="Edit message"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  /* ASSISTANT MESSAGE */
                  <div className="bg-slate-800/90 backdrop-blur-sm border border-slate-700 border-l-2 border-l-[#00AD53] text-slate-50 rounded-2xl rounded-bl-md max-w-[85%] sm:max-w-[80%] px-6 py-4 shadow-lg">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 mt-1">
                        <svg width="24" height="24" viewBox="0 0 100 100" fill="none">
                          <circle cx="50" cy="50" r="45" fill="#005B9F" opacity="0.2" />
                          <circle cx="35" cy="45" r="5" fill="#74A5D7" />
                          <circle cx="65" cy="45" r="5" fill="#00AD53" />
                          <path d="M 35 65 Q 50 75 65 65" stroke="#00AD53" strokeWidth="4" fill="none" strokeLinecap="round" />
                        </svg>
                      </div>
                      <div className="flex-1 overflow-hidden min-w-[20px]">
                        <div className="prose prose-invert max-w-none">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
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
                      </div>
                    </div>
                  </div>
                )}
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

          <div className={`relative flex items-center gap-2 backdrop-blur-xl p-2.5 rounded-full border shadow-2xl transition-all duration-300 ${isDarkMode ? 'bg-slate-800/80 border-slate-700 hover:border-[#74A5D7]/50' : 'bg-white border-gray-300 hover:border-[#005B9F]/40'}`}>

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
              className={`flex-1 bg-transparent border-none outline-none px-3 py-3.5 focus:ring-0 text-base ${isDarkMode ? 'text-slate-50 placeholder-slate-400' : 'text-gray-900 placeholder-gray-400'}`}
            />

            <button
              onClick={startListening}
              disabled={isLoading || isListening}
              className={`p-3 rounded-full transition-all flex items-center justify-center gap-1.5 ${isListening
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