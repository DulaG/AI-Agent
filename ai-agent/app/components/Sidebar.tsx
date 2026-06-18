"use client";
import type { ChatSession } from "../types/chat";
import { SltLogo } from "./SltLogo";

type SidebarProps = {
  isDarkMode: boolean;
  isSidebarOpen: boolean;
  sessionId: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filteredSessions: ChatSession[];
  createNewSession: () => void;
  loadSession: (session: ChatSession) => void;
  deleteSession: (id: string) => void;
  onCloseMobile: () => void;
};

export function Sidebar({
  isDarkMode,
  isSidebarOpen,
  sessionId,
  searchQuery,
  setSearchQuery,
  filteredSessions,
  createNewSession,
  loadSession,
  deleteSession,
  onCloseMobile,
}: SidebarProps) {
  return (
    <div
      className={`shrink-0 transition-all duration-300 ease-in-out flex flex-col border-r z-20 overflow-hidden ${
        isSidebarOpen ? "w-64 sm:w-72" : "w-0"
      } ${
        isDarkMode
          ? "border-slate-800 bg-slate-900/80 backdrop-blur-md"
          : "border-gray-300 bg-white/90 backdrop-blur-md"
      }`}
    >
      <div className="p-4 flex flex-col h-full w-64 sm:w-72">
        {/* BRANDING */}
        <div className="mb-6 mt-12 sm:mt-2 px-2">
          <SltLogo size={32} showText={true} />
        </div>

        {/* NEW CHAT BUTTON */}
        <button
          onClick={createNewSession}
          className={`flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-[#005B9F]/20 to-transparent hover:bg-[#00AD53]/10 border border-[#74A5D7]/30 hover:border-[#00AD53]/50 rounded-xl transition-all text-sm font-semibold mb-4 shadow-sm hover:text-[#00AD53] ${
            isDarkMode ? "text-white" : "text-gray-800"
          }`}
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
              d="M12 4v16m8-8H4"
            />
          </svg>
          New chat
        </button>

        {/* SEARCH BAR */}
        <div className="relative mb-3">
          <svg
            className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${
              isDarkMode ? "text-slate-400" : "text-gray-400"
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className={`w-full pl-9 pr-3 py-2 rounded-xl text-sm outline-none border transition-all ${
              isDarkMode
                ? "bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-500 focus:border-[#74A5D7]/60"
                : "bg-gray-100 border-gray-300 text-gray-800 placeholder-gray-400 focus:border-[#005B9F]/50"
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${
                isDarkMode
                  ? "text-slate-400 hover:text-white"
                  : "text-gray-400 hover:text-gray-700"
              }`}
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>

        {/* SECTION LABEL */}
        <div
          className={`text-xs font-semibold uppercase tracking-wider mb-3 px-2 ${
            isDarkMode ? "text-slate-500" : "text-gray-400"
          }`}
        >
          {searchQuery
            ? `Results (${filteredSessions.length})`
            : "Recent"}
        </div>

        {/* SESSION LIST */}
        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2">
          {filteredSessions.length === 0 ? (
            <div
              className={`text-xs px-2 italic ${
                isDarkMode ? "text-slate-600" : "text-gray-400"
              }`}
            >
              {searchQuery
                ? `No chats matching "${searchQuery}"`
                : "No recent chats."}
            </div>
          ) : (
            filteredSessions.map((session) => (
              <div key={session.id} className="relative group/item">
                <button
                  onClick={() => {
                    loadSession(session);
                    if (window.innerWidth < 640) onCloseMobile();
                  }}
                  className={`w-full text-left px-3 py-3 pr-8 rounded-xl transition-all flex flex-col gap-1 group ${
                    sessionId === session.id
                      ? isDarkMode
                        ? "bg-slate-800 border border-slate-700 shadow-md text-white"
                        : "bg-blue-50 border border-blue-200 shadow-md text-gray-900"
                      : isDarkMode
                      ? "hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 border border-transparent"
                      : "hover:bg-gray-100 text-gray-500 hover:text-gray-800 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <svg
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        sessionId === session.id
                          ? "text-[#00AD53]"
                          : isDarkMode
                          ? "text-slate-500 group-hover:text-[#74A5D7]"
                          : "text-gray-400 group-hover:text-[#005B9F]"
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                      />
                    </svg>
                    <span className="truncate text-sm font-medium">
                      {session.title}
                    </span>
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSession(session.id);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg opacity-0 group-hover/item:opacity-100 transition-all text-slate-500 hover:text-red-400 hover:bg-red-500/10"
                  title="Delete chat"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
