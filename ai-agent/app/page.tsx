"use client";
import { useState } from "react";
import { useChat } from "./hooks/useChat";
import { useSpeechRecognition } from "./hooks/useSpeechRecognition";
import { Sidebar } from "./components/Sidebar";
import { ChatMessage } from "./components/ChatMessage";
import { ChatInput } from "./components/ChatInput";
import { EmptyState } from "./components/EmptyState";
import { LoadingDots } from "./components/LoadingDots";
import { HeaderBot, FloatingBot } from "./components/AnimatedBots";
import { VoiceAgent } from "./components/VoiceAgent";
import { useAuth } from "./hooks/useAuth";
import { LoginModal } from "./components/LoginModal";
import { SltLogo } from "./components/SltLogo";

export default function Home() {
  const { user, step, isLoading: authLoading, error: authError, login, verifyOtp, logout, backToLogin, isAuthenticated } = useAuth();
  
  const chat = useChat(user?.id);
  const { isListening, startListening } = useSpeechRecognition(
    chat.setInput,
    chat.sendMessage
  );

  // UI-only layout state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isVoiceAgentOpen, setIsVoiceAgentOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950 text-white">
        <LoadingDots />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginModal
        step={step}
        isLoading={authLoading}
        error={authError}
        onLogin={login}
        onVerifyOtp={verifyOtp}
        onBack={backToLogin}
      />
    );
  }

  return (
    <div
      className={`h-screen flex font-sans selection:bg-[#00AD53]/30 overflow-hidden transition-colors duration-300 ${chat.isDarkMode
          ? "bg-slate-950 text-slate-50"
          : "bg-gray-100 text-gray-900"
        }`}
    >
      {/* Background decorative blurs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-20 left-10 w-96 h-96 bg-[#005B9F]/10 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-20 right-10 w-96 h-96 bg-[#00AD53]/10 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "2s" }}
        />
      </div>

      {/* ── Sidebar ── */}
      <Sidebar
        isDarkMode={chat.isDarkMode}
        isSidebarOpen={isSidebarOpen}
        sessionId={chat.sessionId}
        searchQuery={chat.searchQuery}
        setSearchQuery={chat.setSearchQuery}
        filteredSessions={chat.filteredSessions}
        createNewSession={chat.createNewSession}
        loadSession={chat.loadSession}
        deleteSession={chat.deleteSession}
        onCloseMobile={() => setIsSidebarOpen(false)}
      />

      {/* ── Main Chat Area ── */}
      <div className="flex-1 flex flex-col h-full relative z-10 transition-all duration-300">
        {/* Sidebar toggle */}
        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-30">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all border border-transparent hover:border-slate-700"
            title="Toggle Sidebar"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>

        {/* User profile / Logout */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{user?.username}</span>
            <span className="text-[10px] text-slate-500 font-mono">{user?.maskedPhone}</span>
          </div>
          <button
            onClick={logout}
            className="p-2.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all border border-slate-800 hover:border-red-500/30 group"
            title="Sign Out"
          >
            <svg className="w-5 h-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>

        <div className="max-w-4xl w-full mx-auto flex flex-col h-full p-4 sm:p-8">
          {/* Header */}
          <header className="flex flex-col items-center justify-center gap-3 mb-6 mt-4 animate-slide-up">
            <div className="flex items-center gap-5">
              <SltLogo size={64} />
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] via-[#50B848] to-[#00AD53] tracking-tight drop-shadow-lg">
                  SLT-Mobitel Agent
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 font-medium">
                  The Connection • Enterprise AI
                </p>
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

          {/* Chat Messages Area */}
          <div
            className={`flex-1 overflow-y-auto custom-scrollbar backdrop-blur-xl rounded-3xl p-5 sm:p-7 mb-6 shadow-2xl flex flex-col gap-5 ${chat.isDarkMode
                ? "bg-slate-900/50 border border-slate-700/50"
                : "bg-white/80 border border-gray-200"
              }`}
          >
            {chat.messages.length === 0 && (
              <EmptyState
                suggestions={chat.suggestions}
                onSend={chat.sendMessage}
              />
            )}

            {chat.messages.map((msg, i) => (
              <ChatMessage
                key={i}
                msg={msg}
                index={i}
                isDarkMode={chat.isDarkMode}
                isLoading={chat.isLoading}
                editingIndex={chat.editingIndex}
                setEditingIndex={chat.setEditingIndex}
                editingText={chat.editingText}
                setEditingText={chat.setEditingText}
                saveEdit={chat.saveEdit}
              />
            ))}

            {chat.isLoading && <LoadingDots />}
          </div>

          {/* Input Bar */}
          <ChatInput
            input={chat.input}
            setInput={chat.setInput}
            isLoading={chat.isLoading}
            isListening={isListening}
            isDarkMode={chat.isDarkMode}
            sendMessage={chat.sendMessage}
            startListening={startListening}
          />
        </div>
      </div>

      <FloatingBot />
      <VoiceAgent
        isOpen={isVoiceAgentOpen}
        onClose={() => setIsVoiceAgentOpen(false)}
      />
    </div>
  );
}