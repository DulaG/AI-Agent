"use client";

type ChatInputProps = {
  input: string;
  setInput: (text: string) => void;
  isLoading: boolean;
  isListening: boolean;
  isDarkMode: boolean;
  sendMessage: () => void;
  startListening: () => void;
};

export function ChatInput({
  input,
  setInput,
  isLoading,
  isListening,
  isDarkMode,
  sendMessage,
  startListening,
}: ChatInputProps) {
  return (
    <div
      className={`relative flex items-center gap-2 backdrop-blur-xl p-2.5 rounded-full border shadow-2xl transition-all duration-300 ${
        isDarkMode
          ? "bg-slate-800/80 border-slate-700 hover:border-[#74A5D7]/50"
          : "bg-white border-gray-300 hover:border-[#005B9F]/40"
      }`}
    >
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !isLoading && input.trim()) {
            sendMessage();
          }
        }}
        placeholder={
          isListening ? "Listening..." : "Ask about SLT-Mobitel services..."
        }
        className={`flex-1 bg-transparent border-none outline-none px-3 py-3.5 focus:ring-0 text-base ${
          isDarkMode
            ? "text-slate-50 placeholder-slate-400"
            : "text-gray-900 placeholder-gray-400"
        }`}
      />

      {/* Voice Button */}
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
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 10v2a7 7 0 01-14 0v-2m7 6v4m-3-4h6M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3z"
          />
        </svg>
        {isListening && (
          <span className="text-xs font-semibold pr-1">Speak now</span>
        )}
      </button>

      {/* Send Button */}
      <button
        onClick={sendMessage}
        disabled={isLoading || !input.trim()}
        className="bg-gradient-to-r from-[#50B848] to-[#00AD53] hover:from-[#00AD53] hover:to-[#008f44] disabled:from-slate-700 disabled:to-slate-700 text-white px-5 sm:px-7 py-3 rounded-full transition-all flex items-center justify-center gap-2.5 font-bold shadow-lg hover:scale-105 active:scale-95"
      >
        <span className="hidden sm:block text-sm">Send</span>
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
          />
        </svg>
      </button>
    </div>
  );
}
