"use client";

export function LoadingDots() {
  return (
    <div className="flex justify-start animate-slide-up">
      <div className="bg-slate-800/90 backdrop-blur-sm border border-slate-700 border-l-2 border-l-[#00AD53] rounded-2xl rounded-bl-md px-6 py-4 flex items-center gap-2 shadow-lg">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 bg-[#005B9F] rounded-full animate-bounce"
            style={{ animationDelay: "0ms" }}
          />
          <div
            className="w-2.5 h-2.5 bg-[#74A5D7] rounded-full animate-bounce"
            style={{ animationDelay: "150ms" }}
          />
          <div
            className="w-2.5 h-2.5 bg-[#00AD53] rounded-full animate-bounce"
            style={{ animationDelay: "300ms" }}
          />
        </div>
      </div>
    </div>
  );
}
