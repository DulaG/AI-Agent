"use client";
import { useState } from "react";
import { HeaderBot, FloatingBot } from "./components/AnimatedBots"; 
import ReactMarkdown from "react-markdown";

type Message = {
  role: "user" | "assistant";
  content: { text: string }[];
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // NEW: Our list of pre-prepared starter prompts!
  const suggestions = [
    "Explain Next.js API routes",
    "Explain something interesting about AWS Bedrock",
    "Suggest a good movie to watch",
    "What's the weather like in Colombo?",
  ];

  // UPGRADED: Now accepts an optional string so clicking a chip auto-sends the message
  const sendMessage = async (overrideText?: string | React.MouseEvent) => {
    // If we clicked a chip, use that text. Otherwise, use what is typed in the input box.
    const textToSend = typeof overrideText === "string" ? overrideText : input;
    
    if (!textToSend.trim() || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: [{ text: textToSend }] }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_AGENT_PASSWORD || "" 
        },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!res.ok) {
        throw new Error(`Server rejected the request: ${res.status}`);
      }

      const data = await res.json();
      
      if (data.fullMessage) {
        setMessages((prev) => [...prev, data.fullMessage]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      alert("Access Denied! Make sure your .env.local keys match.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 text-slate-50 font-sans selection:bg-indigo-400/20 relative overflow-hidden">
      
      {/* Animated Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 20px rgba(99, 102, 241, 0.3), 0 0 40px rgba(99, 102, 241, 0.1); }
          50% { box-shadow: 0 0 30px rgba(99, 102, 241, 0.5), 0 0 60px rgba(99, 102, 241, 0.2); }
        }
        .animate-slide-up { animation: slideUp 0.5s ease-out; }
        .animate-glow { animation: glow 3s ease-in-out infinite; }
        
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(30, 41, 59, 0.3); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #4f46e5, #6366f1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: linear-gradient(180deg, #6366f1, #818cf8); }
      `}} />

      <div className="max-w-5xl w-full mx-auto flex flex-col h-screen p-4 sm:p-8 relative z-10">
        
        <header className="flex items-center justify-center gap-5 mb-8 mt-4 animate-slide-up">
          <HeaderBot />
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-300 via-purple-300 to-cyan-300 tracking-tight drop-shadow-lg">
              AWS Bedrock Agent
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 font-medium">Powered by AI • Always Learning</p>
          </div>
        </header>
        
        {/* Chat History Window */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-800/30 backdrop-blur-xl rounded-3xl p-5 sm:p-7 mb-6 shadow-2xl border border-slate-600/30 flex flex-col gap-5 animate-glow">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-90 w-full">
              <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-cyan-300">System Secure & Online</p>
              
              {/* NEW: Render the Suggestion Chips on the empty screen */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => sendMessage(suggestion)}
                    className="px-5 py-4 bg-slate-800/60 hover:bg-slate-700/80 border border-slate-600/40 hover:border-indigo-500/50 rounded-2xl text-sm text-slate-200 transition-all duration-300 text-left flex items-center gap-3 shadow-lg hover:shadow-indigo-500/20 hover:-translate-y-1"
                  >
                    <span className="text-xl">✨</span>
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-slide-up`} style={{ animationDelay: `${i * 50}ms` }}>
              <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-6 py-4 shadow-lg leading-relaxed transition-all hover:scale-[1.01] ${
                msg.role === "user" 
                  ? "bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 text-white rounded-br-md shadow-indigo-500/30" 
                  : "bg-gradient-to-br from-slate-700/90 to-slate-800/90 backdrop-blur-sm border border-slate-600/50 text-slate-50 rounded-bl-md"
              }`}>
                <div className="flex items-start gap-4">
                  {msg.role === "assistant" && (
                    <div className="flex-shrink-0 mt-1">
                      <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="50" cy="50" r="45" fill="#4f46e5" opacity="0.3"/>
                        <circle cx="35" cy="45" r="5" fill="#60a5fa"/>
                        <circle cx="65" cy="45" r="5" fill="#60a5fa"/>
                        <path d="M 35 65 Q 50 75 65 65" stroke="#60a5fa" strokeWidth="4" fill="none" strokeLinecap="round"/>
                      </svg>
                    </div>
                  )}
                  
                  <div className="flex-1 overflow-hidden">
                    {msg.role === "user" ? (
                      msg.content[0].text
                    ) : (
                      <div className="space-y-3">
                        <ReactMarkdown 
                          components={{
                            p: ({node, ...props}) => <p className="text-slate-200" {...props} />,
                            strong: ({node, ...props}) => <strong className="font-semibold text-indigo-300" {...props} />,
                            ul: ({node, ...props}) => <ul className="list-disc pl-5 space-y-1 my-2 text-slate-300" {...props} />,
                            ol: ({node, ...props}) => <ol className="list-decimal pl-5 space-y-1 my-2 text-slate-300" {...props} />,
                            h3: ({node, ...props}) => <h3 className="text-lg font-bold text-white mt-4 mb-2" {...props} />,
                            li: ({node, ...props}) => <li className="marker:text-indigo-400" {...props} />
                          }}
                        >
                          {msg.content[0].text}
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
              <div className="bg-gradient-to-br from-slate-700/90 to-slate-800/90 backdrop-blur-sm border border-slate-600/50 rounded-2xl rounded-bl-md px-6 py-4 flex items-center gap-2 shadow-lg">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-indigo-400 rounded-full animate-[bounce-subtle_1s_infinite]" style={{ animationDelay: "0ms" }}></div>
                  <div className="w-2.5 h-2.5 bg-violet-400 rounded-full animate-[bounce-subtle_1s_infinite]" style={{ animationDelay: "150ms" }}></div>
                  <div className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-[bounce-subtle_1s_infinite]" style={{ animationDelay: "300ms" }}></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="relative flex items-center gap-3 bg-slate-800/50 backdrop-blur-xl p-2.5 rounded-full border border-slate-600/40 shadow-2xl hover:border-indigo-500/50 transition-all duration-300">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your message..."
            className="flex-1 bg-transparent border-none outline-none px-6 py-3.5 text-slate-50 placeholder-slate-500 focus:ring-0 text-base"
          />
          <button 
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white px-5 sm:px-7 py-3.5 rounded-full transition-all duration-300 flex items-center justify-center gap-2.5 font-semibold shadow-lg hover:shadow-indigo-500/50 hover:scale-105 active:scale-95"
          >
            <span className="hidden sm:block text-sm">Send</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>

      </div>

      <FloatingBot />
    </div>
  );
}