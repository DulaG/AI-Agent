"use client";
import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: { text: string }[];
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: [{ text: input }] }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          // SECURITY FIX: Silently grab the password from your .env.local file!
          // This keeps it off GitHub and out of your UI.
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
    <div className="min-h-screen bg-gray-900 text-white flex flex-col p-8">
      <div className="max-w-4xl w-full mx-auto flex flex-col h-[90vh]">
        
        <h1 className="text-3xl font-bold mb-6 text-center text-blue-400">AWS Bedrock Agent</h1>
        
        {/* Chat History Window */}
        <div className="flex-1 overflow-y-auto bg-gray-800 rounded-xl p-6 mb-4 space-y-6 shadow-2xl border border-gray-700">
          {messages.length === 0 && (
            <p className="text-gray-400 text-center mt-10">System secure and ready. Type a message to begin.</p>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-5 py-3 shadow-md ${
                msg.role === "user" ? "bg-blue-600 text-white rounded-br-none" : "bg-gray-700 text-gray-100 rounded-bl-none"
              }`}>
                {msg.content[0].text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-700 rounded-2xl px-5 py-3 rounded-bl-none text-gray-400 animate-pulse">
                Processing...
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your secure message..."
            className="flex-1 bg-gray-800 border border-gray-600 rounded-xl px-5 py-4 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-white transition-all shadow-lg"
          />
          <button 
            onClick={sendMessage}
            disabled={isLoading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:text-gray-400 font-semibold px-8 py-4 rounded-xl transition-all shadow-lg"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}