import React from "react";

/**
 * Custom ReactMarkdown component overrides for the SLT-Mobitel chat theme.
 * Keeps all markdown rendering config in one place.
 */
export const markdownComponents = {
  h1: ({ node, ...props }: any) => (
    <h1
      className="text-xl font-bold text-white mb-2 border-b border-slate-700 pb-2"
      {...props}
    />
  ),
  h2: ({ node, ...props }: any) => (
    <h2
      className="text-lg font-bold text-[#00AD53] mt-4 mb-2"
      {...props}
    />
  ),
  h3: ({ node, ...props }: any) => (
    <h3
      className="text-md font-bold text-[#74A5D7] mt-3 mb-1"
      {...props}
    />
  ),
  p: ({ node, ...props }: any) => (
    <p
      className="text-slate-200 leading-relaxed mb-3 last:mb-0"
      {...props}
    />
  ),
  strong: ({ node, ...props }: any) => (
    <strong className="font-bold text-[#50B848]" {...props} />
  ),
  ul: ({ node, ...props }: any) => (
    <ul
      className="list-disc pl-5 space-y-1 mb-3 text-slate-300"
      {...props}
    />
  ),
  li: ({ node, ...props }: any) => (
    <li className="marker:text-[#00AD53]" {...props} />
  ),
  table: ({ node, ...props }: any) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-slate-700 bg-slate-900/60 shadow-inner">
      <table className="min-w-full divide-y divide-slate-700" {...props} />
    </div>
  ),
  th: ({ node, ...props }: any) => (
    <th
      className="px-4 py-3 bg-slate-800 text-left text-xs font-bold text-[#74A5D7] uppercase tracking-wider"
      {...props}
    />
  ),
  td: ({ node, ...props }: any) => (
    <td
      className="px-4 py-3 text-sm border-t border-slate-700 text-slate-300"
      {...props}
    />
  ),
};

/**
 * Cleans raw assistant message text by stripping internal XML tool tags
 * that should never be shown to the user.
 */
export function sanitizeMessageText(rawText: any): string {
  if (!rawText) return "Connecting to SLT-Mobitel secure network...";
  let text =
    typeof rawText === "string"
      ? rawText
      : (rawText as any)?.text || JSON.stringify(rawText);
  text = text.replace(/<function_calls>[\s\S]*?<\/function_result>/g, "");
  text = text.replace(/<invoke[\s\S]*?<\/invoke>/g, "");
  return text.trim();
}
