"use client";

type EmptyStateProps = {
  suggestions: string[];
  onSend: (text: string) => void;
};

export function EmptyState({ suggestions, onSend }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-90 w-full animate-glow rounded-2xl p-8">
      <p className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#74A5D7] to-[#00AD53] mb-2">
        How can I help you today?
      </p>
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onSend(suggestion)}
            className="px-5 py-4 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-[#00AD53]/50 rounded-2xl text-sm text-slate-200 transition-all text-left flex items-center gap-3 shadow-lg hover:-translate-y-1"
          >
            <span className="text-xl">💬</span> {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
