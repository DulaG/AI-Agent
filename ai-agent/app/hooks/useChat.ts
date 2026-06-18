"use client";
import { useState, useEffect, useCallback } from "react";
import type { Message, ChatSession } from "../types/chat";

const SUGGESTIONS = [
  "What are the unlimited 4G data plans?",
  "How do I apply for a new SLT Fibre connection?",
  "Can you explain the PEO TV packages?",
  "How do I check my Mobitel postpaid bill?",
];

export function useChat(userId: string = "") {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [savedSessions, setSavedSessions] = useState<ChatSession[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");

  // Filtered sessions based on search query
  const filteredSessions = savedSessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Storage key scoped by user ID
  const storageKey = userId ? `slt_chat_sessions_${userId}` : null;

  // Toggle theme and persist to localStorage
  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem("slt_theme", next ? "dark" : "light");
      return next;
    });
  };

  // Helper to generate a fresh chat
  const createNewSession = useCallback(() => {
    const newId = "session-" + Math.random().toString(36).substring(2, 15);
    setSessionId(newId);
    setMessages([]);
  }, []);

  const deleteSession = (idToDelete: string) => {
    if (!storageKey) return;
    setSavedSessions((prev) => {
      const updated = prev.filter((s) => s.id !== idToDelete);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      return updated;
    });
    // If the deleted session was active, start a fresh one
    if (idToDelete === sessionId) createNewSession();
  };

  const loadSession = (session: ChatSession) => {
    setSessionId(session.id);
    setMessages(session.history);
  };

  // Initialize and Load Saved Sessions + Theme
  useEffect(() => {
    // 1. Load theme (shared)
    const savedTheme = localStorage.getItem("slt_theme");
    if (savedTheme) setIsDarkMode(savedTheme === "dark");

    // 2. Clear state if no user (logged out)
    if (!userId || !storageKey) {
      console.log("[CHAT] No user detected. Clearing chat state.");
      setSavedSessions([]);
      setMessages([]);
      setSessionId("");
      return;
    }

    // 3. Load user-specific sessions
    console.log("[CHAT] Loading sessions for userId:", userId);
    console.log("[CHAT] Storage key:", storageKey);

    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsedSessions: ChatSession[] = JSON.parse(stored);
        setSavedSessions(parsedSessions);
        console.log("[CHAT] Loaded session count:", parsedSessions.length);
      } catch (err) {
        console.error("[CHAT] Failed to parse sessions:", err);
        setSavedSessions([]);
      }
    } else {
      console.log("[CHAT] No existing sessions for this user.");
      setSavedSessions([]);
    }

    // 4. Always start a fresh blank chat for the new user session
    createNewSession();
  }, [userId, storageKey, createNewSession]);

  const sendMessage = async (
    overrideText?: string | React.MouseEvent,
    baseHistory?: Message[]
  ) => {
    const textToSend =
      typeof overrideText === "string" ? overrideText : input;
    if (!textToSend.trim() || isLoading) return;

    const newMessages: Message[] = [
      ...(baseHistory ?? messages),
      { role: "user", content: [{ text: textToSend }] },
    ];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          sessionId: sessionId,
          userId: userId || undefined,
        }),
      });

      if (!res.ok)
        throw new Error(`Server rejected the request: ${res.status}`);

      const data = await res.json();

      if (data.fullMessage) {
        const finalMessages = [...newMessages, data.fullMessage];
        setMessages(finalMessages);

        // Save to local history automatically
        setSavedSessions((prev) => {
          const existingIndex = prev.findIndex((s) => s.id === sessionId);

          let sessionTitle = "New Chat";
          if (existingIndex >= 0) {
            sessionTitle = prev[existingIndex].title;
          } else if (newMessages.length > 0) {
            sessionTitle =
              newMessages[0].content[0].text.substring(0, 30) + "...";
          }

          const updatedSession: ChatSession = {
            id: sessionId,
            title: sessionTitle,
            history: finalMessages,
            updatedAt: Date.now(),
          };

          const filtered = prev.filter((s) => s.id !== sessionId);
          const newSavedList = [updatedSession, ...filtered].sort(
            (a, b) => b.updatedAt - a.updatedAt
          );

          if (storageKey) {
            localStorage.setItem(
              storageKey,
              JSON.stringify(newSavedList)
            );
          }
          return newSavedList;
        });
      }
    } catch (error) {
      console.error("Chat error:", error);
      alert(
        "Error: Ensure your Python AgentCore server (my_agent.py) is running on port 8080."
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Save an edited user message: truncate history to that turn and re-send
  const saveEdit = async (index: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    setEditingIndex(null);
    const truncated = messages.slice(0, index);
    setMessages(truncated);
    await sendMessage(trimmed, truncated);
  };

  return {
    input,
    setInput,
    messages,
    isLoading,
    sessionId,
    savedSessions,
    isDarkMode,
    searchQuery,
    setSearchQuery,
    editingIndex,
    setEditingIndex,
    editingText,
    setEditingText,
    suggestions: SUGGESTIONS,
    filteredSessions,
    toggleTheme,
    createNewSession,
    deleteSession,
    loadSession,
    sendMessage,
    saveEdit,
  };
}
