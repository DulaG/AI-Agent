"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  markdownComponents,
  sanitizeMessageText,
} from "../lib/markdownComponents";
import type { Message } from "../types/chat";

type ChatMessageProps = {
  msg: Message;
  index: number;
  isDarkMode: boolean;
  isLoading: boolean;
  editingIndex: number | null;
  setEditingIndex: (index: number | null) => void;
  editingText: string;
  setEditingText: (text: string) => void;
  saveEdit: (index: number) => void;
};

/** Bot face SVG icon shown next to assistant messages */
function BotAvatar() {
  return (
    <svg width="24" height="24" viewBox="0 0 100 100" fill="none">
      <circle cx="50" cy="50" r="45" fill="#005B9F" opacity="0.2" />
      <circle cx="35" cy="45" r="5" fill="#74A5D7" />
      <circle cx="65" cy="45" r="5" fill="#00AD53" />
      <path
        d="M 35 65 Q 50 75 65 65"
        stroke="#00AD53"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Renders a single user message bubble (with inline edit support) */
function UserBubble({
  msg,
  index,
  isLoading,
  editingIndex,
  setEditingIndex,
  editingText,
  setEditingText,
  saveEdit,
}: Omit<ChatMessageProps, "isDarkMode">) {
  const isEditing = editingIndex === index;

  if (isEditing) {
    return (
      <div className="rounded-2xl rounded-br-md border border-[#74A5D7]/40 shadow-lg overflow-hidden">
        <textarea
          autoFocus
          value={editingText}
          onChange={(e) => setEditingText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              saveEdit(index);
            }
            if (e.key === "Escape") setEditingIndex(null);
          }}
          rows={Math.min(8, editingText.split("\n").length + 1)}
          className="w-full bg-[#024285] text-white px-5 py-3 resize-none outline-none text-sm leading-relaxed min-w-[220px]"
        />
        <div className="flex items-center justify-end gap-2 px-4 py-2 bg-[#013066] border-t border-[#74A5D7]/20">
          <button
            onClick={() => setEditingIndex(null)}
            className="px-3 py-1.5 text-xs text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={() => saveEdit(index)}
            disabled={!editingText.trim() || isLoading}
            className="px-4 py-1.5 text-xs font-semibold bg-[#00AD53] hover:bg-[#008f44] disabled:bg-slate-600 text-white rounded-lg transition-all"
          >
            Save & Send
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-gradient-to-br from-[#005B9F] to-[#024285] text-white rounded-2xl rounded-br-md border border-[#74A5D7]/20 px-6 py-4 shadow-lg">
        <p className="text-white font-medium whitespace-pre-wrap">
          {msg.content[0]?.text}
        </p>
      </div>
      {/* Edit pencil — appears on hover */}
      <button
        onClick={() => {
          setEditingIndex(index);
          setEditingText(msg.content[0]?.text ?? "");
        }}
        disabled={isLoading}
        className="absolute -left-8 top-1/2 -translate-y-1/2 p-1.5 rounded-lg opacity-0 group-hover/msg:opacity-100 transition-all text-slate-500 hover:text-[#74A5D7] hover:bg-slate-800/60 disabled:pointer-events-none"
        title="Edit message"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
          />
        </svg>
      </button>
    </>
  );
}

/** Renders a single assistant message with markdown support */
function AssistantBubble({ msg }: { msg: Message }) {
  return (
    <div className="bg-slate-800/90 backdrop-blur-sm border border-slate-700 border-l-2 border-l-[#00AD53] text-slate-50 rounded-2xl rounded-bl-md max-w-[85%] sm:max-w-[80%] px-6 py-4 shadow-lg">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 mt-1">
          <BotAvatar />
        </div>
        <div className="flex-1 overflow-hidden min-w-[20px]">
          <div className="prose prose-invert max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={markdownComponents}
            >
              {sanitizeMessageText(msg.content?.[0]?.text)}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Single chat message — delegates to UserBubble or AssistantBubble */
export function ChatMessage(props: ChatMessageProps) {
  const { msg, index } = props;

  return (
    <div
      className={`flex ${
        msg.role === "user" ? "justify-end" : "justify-start"
      } animate-slide-up`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {msg.role === "user" ? (
        <div className="group/msg relative max-w-[85%] sm:max-w-[80%]">
          <UserBubble {...props} />
        </div>
      ) : (
        <AssistantBubble msg={msg} />
      )}
    </div>
  );
}
