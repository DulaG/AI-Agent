"use client";
import { useEffect, useRef, useState } from "react";

type Phase = "greeting" | "listening" | "thinking" | "speaking";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const GREETING =
  "Hello! I'm your SLT-Mobitel voice assistant. I can help you with fibre internet, mobile plans, PEO TV packages, and all other SLT-Mobitel services. How can I help you today?";

export function VoiceAgent({ isOpen, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>("greeting");
  const [transcript, setTranscript] = useState("");
  const [responseHint, setResponseHint] = useState("");

  const isActiveRef = useRef(false);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef("");
  const sessionIdRef = useRef("");
  const messagesRef = useRef<any[]>([]);

  /* ── TTS ── */
  const speak = (text: string): Promise<void> =>
    new Promise(async (resolve) => {
      let settled = false;
      const done = () => { if (!settled) { settled = true; resolve(); } };
      stopAudioRef.current = done;

      try {
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (res.ok) {
          const ab = await res.arrayBuffer();
          const ctx = new ((window as any).AudioContext || (window as any).webkitAudioContext)();
          const buf = await ctx.decodeAudioData(ab);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          // onended is the single place that closes the context
          src.onended = () => { try { ctx.close(); } catch {} done(); };
          // stopAudioRef only stops the source; onended will fire and clean up
          stopAudioRef.current = () => { try { src.stop(); } catch {} };
          src.start(0);
          return;
        }
      } catch {}

      // Browser TTS fallback
      if (window.speechSynthesis) {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.05;
        u.pitch = 1.0;
        u.onend = done;
        u.onerror = done;
        stopAudioRef.current = () => { window.speechSynthesis.cancel(); done(); };
        const voices = window.speechSynthesis.getVoices();
        const nice = voices.find(
          (v) => v.name.includes("Google") || v.lang.startsWith("en")
        );
        if (nice) u.voice = nice;
        window.speechSynthesis.speak(u);
      } else {
        done();
      }
    });

  /* ── STT ── */
  const listen = (): Promise<string> =>
    new Promise((resolve) => {
      const SR =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      if (!SR) { resolve(""); return; }

      transcriptRef.current = "";
      setTranscript("");

      const r = new SR();
      recognitionRef.current = r;
      r.continuous = false;
      r.interimResults = true;
      r.lang = "en-US";

      r.onresult = (e: any) => {
        const t = Array.from(e.results)
          .map((res: any) => res[0].transcript)
          .join("");
        transcriptRef.current = t;
        setTranscript(t);
      };
      r.onend = () => resolve(transcriptRef.current.trim());
      r.onerror = () => resolve("");
      r.start();
    });

  /* ── Chat API ── */
  const fetchReply = async (userText: string): Promise<string> => {
    const msgs = [
      ...messagesRef.current,
      { role: "user", content: [{ text: userText }] },
    ];
    messagesRef.current = msgs;

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: msgs, sessionId: sessionIdRef.current }),
    });
    if (!res.ok)
      return "Sorry, I couldn't reach the server. Please try again.";

    const data = await res.json();
    if (!data.fullMessage)
      return "I didn't receive a response. Could you please repeat that?";

    messagesRef.current = [...msgs, data.fullMessage];
    const raw = data.fullMessage.content[0].text;
    const text = typeof raw === "string" ? raw : raw?.text || "";

    return text
      .replace(/<function_calls>[\s\S]*?<\/function_result>/g, "")
      .replace(/<invoke[\s\S]*?<\/invoke>/g, "")
      .replace(/<[^>]*>?/gm, "")
      .replace(/[*#_~`]/g, "")
      .replace(/\[.*?\]\(.*?\)/g, "")
      .replace(/\n+/g, " ")
      .trim();
  };

  /* ── Main loop ── */
  useEffect(() => {
    if (!isOpen) return;

    isActiveRef.current = true;
    messagesRef.current = [];
    sessionIdRef.current = "voice-" + Math.random().toString(36).slice(2);
    setTranscript("");
    setResponseHint("");

    const run = async () => {
      setPhase("greeting");
      await speak(GREETING);

      while (isActiveRef.current) {
        setPhase("listening");
        const userText = await listen();
        if (!isActiveRef.current) break;
        if (!userText) continue; // silence → listen again

        setTranscript(userText);
        setResponseHint("");
        setPhase("thinking");

        let reply: string;
        try {
          reply = await fetchReply(userText);
        } catch {
          reply = "I had trouble connecting. Please try again.";
        }
        if (!isActiveRef.current) break;

        setResponseHint(reply.slice(0, 100) + (reply.length > 100 ? "…" : ""));
        setPhase("speaking");
        await speak(reply);
      }
    };

    run();

    return () => {
      isActiveRef.current = false;
      if (stopAudioRef.current) stopAudioRef.current();
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, [isOpen]);

  const handleClose = () => {
    isActiveRef.current = false;
    if (stopAudioRef.current) stopAudioRef.current();
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setPhase("greeting");
    setTranscript("");
    setResponseHint("");
    onClose();
  };

  if (!isOpen) return null;

  const orbGradient: Record<Phase, string> = {
    greeting: "from-[#005B9F] via-[#74A5D7] to-[#00AD53]",
    listening: "from-[#00AD53] via-[#50B848] to-[#74A5D7]",
    thinking:  "from-[#8B5CF6] via-[#005B9F] to-[#74A5D7]",
    speaking:  "from-[#74A5D7] via-[#005B9F] to-[#00AD53]",
  };

  const statusLabel: Record<Phase, string> = {
    greeting:  "Speaking…",
    listening: "Listening…",
    thinking:  "Thinking…",
    speaking:  "Speaking…",
  };

  const statusColor: Record<Phase, string> = {
    greeting:  "text-[#74A5D7]",
    listening: "text-[#00AD53]",
    thinking:  "text-purple-400",
    speaking:  "text-[#74A5D7]",
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/98 backdrop-blur-2xl">
      <style>{`
        @keyframes ring-expand {
          0%   { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes orb-spin {
          0%   { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes wave-bar {
          0%, 100% { transform: scaleY(0.4); }
          50%       { transform: scaleY(1.6); }
        }
        @keyframes soft-pulse {
          0%, 100% { transform: scale(1);    opacity: 0.9; }
          50%       { transform: scale(1.05); opacity: 1; }
        }
        .ring { position:absolute; inset:0; border-radius:9999px; animation: ring-expand 1.8s ease-out infinite; }
        .orb-spin-wrap { animation: orb-spin 3s linear infinite; }
        .wave-bar { animation: wave-bar 0.7s ease-in-out infinite; transform-origin: bottom; }
        .orb-pulse { animation: soft-pulse 2s ease-in-out infinite; }
      `}</style>

      {/* ── Close button ── */}
      <button
        onClick={handleClose}
        className="absolute top-6 right-6 p-3 rounded-full bg-slate-800/80 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/50 transition-all"
        title="Close Voice Agent"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* ── Title ── */}
      <div className="text-center mb-10">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">SLT-Mobitel</p>
        <h2 className="text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] to-[#00AD53]">
          Voice Assistant
        </h2>
      </div>

      {/* ── Orb ── */}
      <div className="relative flex items-center justify-center w-52 h-52 mb-8">

        {/* Listening rings */}
        {phase === "listening" && (
          <>
            <div className="ring bg-[#00AD53]/20" style={{ animationDelay: "0s" }} />
            <div className="ring bg-[#00AD53]/15" style={{ animationDelay: "0.6s" }} />
            <div className="ring bg-[#00AD53]/10" style={{ animationDelay: "1.2s" }} />
          </>
        )}

        {/* Thinking spin border */}
        {phase === "thinking" && (
          <div className="orb-spin-wrap absolute inset-0 rounded-full"
            style={{ background: "conic-gradient(from 0deg, #8B5CF6, #005B9F, #74A5D7, #8B5CF6)" }}
          />
        )}

        {/* Core orb */}
        <div
          className={`relative w-44 h-44 rounded-full bg-gradient-to-br ${orbGradient[phase]} flex items-center justify-center shadow-2xl ${
            phase === "listening" || phase === "greeting" || phase === "speaking" ? "orb-pulse" : ""
          }`}
          style={{ boxShadow: phase === "listening" ? "0 0 60px rgba(0,173,83,0.4)" : "0 0 40px rgba(0,91,159,0.3)" }}
        >
          {/* Mic icon (listening) */}
          {phase === "listening" && (
            <svg className="w-16 h-16 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                d="M19 10v2a7 7 0 01-14 0v-2m7 6v4m-3-4h6M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3z" />
            </svg>
          )}
          {/* Brain/think icon (thinking) */}
          {phase === "thinking" && (
            <svg className="w-16 h-16 text-white drop-shadow-lg animate-spin" style={{ animationDuration: "2s" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          )}
          {/* Speaker icon (speaking/greeting) */}
          {(phase === "speaking" || phase === "greeting") && (
            <svg className="w-16 h-16 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5 10v4a2 2 0 002 2h2l4 4V4L9 8H7a2 2 0 00-2 2z" />
            </svg>
          )}
        </div>
      </div>

      {/* ── Wave bars (speaking) ── */}
      <div className="h-12 flex items-end justify-center gap-1.5 mb-6">
        {(phase === "speaking" || phase === "greeting")
          ? [0, 0.1, 0.2, 0.05, 0.15, 0.25, 0.1, 0.2, 0].map((delay, i) => (
              <div
                key={i}
                className="wave-bar w-1.5 rounded-full bg-gradient-to-t from-[#005B9F] to-[#00AD53]"
                style={{ height: `${20 + (i % 3) * 12}px`, animationDelay: `${delay}s` }}
              />
            ))
          : <div className="h-8" /> /* spacer */
        }
      </div>

      {/* ── Status ── */}
      <p className={`text-lg font-bold tracking-wide mb-4 ${statusColor[phase]}`}>
        {statusLabel[phase]}
      </p>

      {/* ── Transcript / response ── */}
      <div className="w-full max-w-sm mx-auto px-6 text-center space-y-3 min-h-[80px]">
        {transcript && (
          <div className="bg-slate-800/60 border border-slate-700 rounded-2xl px-4 py-3">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">You said</p>
            <p className="text-slate-200 text-sm leading-relaxed">{transcript}</p>
          </div>
        )}
        {responseHint && phase !== "listening" && (
          <div className="bg-[#005B9F]/10 border border-[#74A5D7]/20 rounded-2xl px-4 py-3">
            <p className="text-xs text-[#74A5D7] font-semibold uppercase tracking-wider mb-1">Assistant</p>
            <p className="text-slate-300 text-sm leading-relaxed italic">{responseHint}</p>
          </div>
        )}
      </div>

      {/* ── Bottom hint ── */}
      <p className="absolute bottom-8 text-xs text-slate-600">
        {phase === "listening" ? "Speak freely — I'm listening" : "Powered by SLT-Mobitel AI"}
      </p>
    </div>
  );
}
