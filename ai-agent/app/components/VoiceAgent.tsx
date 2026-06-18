"use client";
import { useEffect, useRef, useState } from "react";

type Phase = "choosing" | "greeting" | "listening" | "thinking" | "speaking";
type Lang = "en" | "si";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const GREETINGS: Record<Lang, string> = {
  en: "Hello! I'm your SLT-Mobitel voice assistant. I can help you with fibre internet, mobile plans, PEO TV packages, and all other SLT-Mobitel services. How can I help you today?",
  si: "ආයුබෝවන්! ඔබට  උදවු කළ හැක්කේ කෙසේද?",
};

const STT_LANG: Record<Lang, string> = { en: "en-US", si: "si-LK" };

// Browser Web Speech API is NOT used for Sinhala.
// All Sinhala TTS is handled by the MS Azure Neural API via /api/speak.

export function VoiceAgent({ isOpen, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>("choosing");
  const [lang, setLang] = useState<Lang | null>(null);
  const [transcript, setTranscript] = useState("");
  const [responseHint, setResponseHint] = useState("");


  const isActiveRef = useRef(false);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef("");
  const sessionIdRef = useRef("");
  const messagesRef = useRef<any[]>([]);
  const langRef = useRef<Lang>("en");



  /* reset when closed */
  useEffect(() => {
    if (!isOpen) {
      stopAll();
      setPhase("choosing");
      setLang(null);
      setTranscript("");
      setResponseHint("");
    }
  }, [isOpen]);

  const stopAll = () => {
    isActiveRef.current = false;
    if (stopAudioRef.current) stopAudioRef.current();
    if (recognitionRef.current) { try { recognitionRef.current.abort(); } catch { } }
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  };

  /* ── TTS ── */
  const speak = (text: string): Promise<void> =>
    new Promise(async (resolve) => {
      let settled = false;
      const done = () => { if (!settled) { settled = true; resolve(); } };
      stopAudioRef.current = done;

      const isSinhala = /[\u0D80-\u0DFF]/.test(text);

      // === SINHALA: Always use Azure Neural TTS via server (never browser voice) ===
      if (isSinhala) {
        console.log("[TTS] Sinhala → Azure Neural TTS via /api/speak");
        await serverTTS(text, done);
        return;
      }

      // === ENGLISH: Deepgram via server ===
      await serverTTS(text, done);
    });

  /* hit /api/speak (Deepgram for EN, Google Translate for SI) */
  const serverTTS = async (text: string, done: () => void) => {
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
        src.playbackRate.value = 1.0;  // Azure SSML controls pacing via prosody — do not alter
        src.connect(ctx.destination);
        src.onended = () => { try { ctx.close(); } catch { } done(); };
        stopAudioRef.current = () => { try { src.stop(); } catch { } };
        src.start(0);
        return;
      }
    } catch { }
    done();
  };

  /* ── Chunked TTS: split into sentences, prefetch next while current plays ── */
  const fetchAudioBuffer = async (text: string): Promise<ArrayBuffer | null> => {
    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (res.ok) return await res.arrayBuffer();
    } catch { }
    return null;
  };

  const playAudioBuffer = (ab: ArrayBuffer): Promise<void> =>
    new Promise((resolve) => {
      try {
        const ctx = new ((window as any).AudioContext || (window as any).webkitAudioContext)();
        ctx.decodeAudioData(ab.slice(0), (buf) => {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.onended = () => { try { ctx.close(); } catch { } resolve(); };
          stopAudioRef.current = () => { try { src.stop(); } catch { } resolve(); };
          src.start(0);
        }, () => resolve());
      } catch {
        resolve();
      }
    });

  const speakChunked = async (text: string): Promise<void> => {
    // Split on sentence-ending punctuation followed by a space
    const sentences = text
      .split(/(?<=[.!?])\s+/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0);

    // Single sentence or empty — fall back to regular speak
    if (sentences.length <= 1) {
      await speak(text);
      return;
    }

    // Start fetching first sentence audio immediately
    let nextFetch = fetchAudioBuffer(sentences[0]);

    for (let i = 0; i < sentences.length; i++) {
      if (!isActiveRef.current) break;

      const audio = await nextFetch;

      // Prefetch next sentence audio while current one plays
      if (i + 1 < sentences.length) {
        nextFetch = fetchAudioBuffer(sentences[i + 1]);
      }

      if (audio && isActiveRef.current) {
        await playAudioBuffer(audio);
      }
    }
  };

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
      r.lang = STT_LANG[langRef.current];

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
      body: JSON.stringify({
        messages: msgs,
        sessionId: sessionIdRef.current,
        mode: "voice",
        language: langRef.current,
      }),
    });

    if (!res.ok) return langRef.current === "si"
      ? "සේවාදායකයට ළඟා විය නොහැකි විය. නැවත උත්සාහ කරන්න."
      : "Sorry, I couldn't reach the server. Please try again.";

    const data = await res.json();
    if (!data.fullMessage) return langRef.current === "si"
      ? "ප්‍රතිචාරයක් ලැබුණේ නැත. කරුණාකර නැවත කියන්න."
      : "I didn't receive a response. Could you please repeat that?";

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

  /* ── Start session after language pick ── */
  const startSession = (chosen: Lang) => {
    langRef.current = chosen;
    setLang(chosen);
    isActiveRef.current = true;
    messagesRef.current = [];
    sessionIdRef.current = "voice-" + Math.random().toString(36).slice(2);
    setTranscript("");
    setResponseHint("");

    const run = async () => {
      setPhase("greeting");
      await speak(GREETINGS[chosen]);
      while (isActiveRef.current) {
        setPhase("listening");
        const userText = await listen();
        if (!isActiveRef.current) break;
        if (!userText) continue;
        setTranscript(userText);
        setResponseHint("");
        setPhase("thinking");
        let reply: string;
        try { reply = await fetchReply(userText); }
        catch {
          reply = chosen === "si"
            ? "සම්බන්ධ කිරීමේ ගැටලුවක් ඇත. නැවත උත්සාහ කරන්න."
            : "I had trouble connecting. Please try again.";
        }
        if (!isActiveRef.current) break;
        setResponseHint(reply);
        setPhase("speaking");
        await speakChunked(reply);
      }
    };
    run();
  };

  const handleClose = () => {
    stopAll();
    setPhase("choosing");
    setLang(null);
    setTranscript("");
    setResponseHint("");
    onClose();
  };

  if (!isOpen) return null;

  /* ── SCREEN 1: Language Picker ── */
  if (phase === "choosing") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/98 backdrop-blur-2xl">
        <style>{`
          @keyframes picker-fade { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
          .picker-in { animation: picker-fade 0.4s cubic-bezier(0.22,1,0.36,1) forwards; }
          .lang-card { transition: all 0.2s ease; cursor:pointer; }
          .lang-card:hover { transform: translateY(-4px) scale(1.04); }
          .lang-card:active { transform: scale(0.97); }
        `}</style>

        <button onClick={handleClose}
          className="absolute top-6 right-6 p-3 rounded-full bg-slate-800/80 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/50 transition-all">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="picker-in flex flex-col items-center gap-8 px-6 text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#005B9F] via-[#74A5D7] to-[#00AD53] flex items-center justify-center shadow-2xl" style={{ boxShadow: "0 0 50px rgba(0,91,159,0.4)" }}>
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                d="M19 10v2a7 7 0 01-14 0v-2m7 6v4m-3-4h6M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3z" />
            </svg>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">SLT-Mobitel</p>
            <h2 className="text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] to-[#00AD53] mb-2">
              Voice Assistant
            </h2>
            <p className="text-slate-400 text-sm">Choose your preferred language to begin</p>
            <p className="text-slate-500 text-xs mt-1">කතා කිරීමට භාෂාව තෝරන්න</p>
          </div>

          <div className="flex gap-4 w-full max-w-xs">
            <button id="pick-english-btn" onClick={() => startSession("en")}
              className="lang-card flex-1 flex flex-col items-center gap-3 py-6 px-4 rounded-2xl bg-slate-800/70 border-2 border-[#005B9F]/40 hover:border-[#005B9F] hover:bg-[#005B9F]/10 shadow-lg">
              <span className="text-3xl">🇬🇧</span>
              <div>
                <p className="text-white font-bold text-base">English</p>
                <p className="text-slate-400 text-xs mt-0.5">English</p>
              </div>
            </button>

            <button id="pick-sinhala-btn" onClick={() => startSession("si")}
              className="lang-card flex-1 flex flex-col items-center gap-3 py-6 px-4 rounded-2xl bg-slate-800/70 border-2 border-[#00AD53]/40 hover:border-[#00AD53] hover:bg-[#00AD53]/10 shadow-lg">
              <span className="text-3xl">🇱🇰</span>
              <div>
                <p className="text-white font-bold text-base">සිංහල</p>
                <p className="text-slate-400 text-xs mt-0.5">Sinhala
                  <span className="ml-1 text-[#00AD53]">✦ Azure Neural</span>
                </p>
              </div>
            </button>
          </div>

          <p className="text-xs text-[#00AD53]/70 -mt-4">
            Powered by MS Azure Thilini Neural
          </p>

          <p className="text-xs text-slate-600">Powered by SLT-Mobitel AI</p>
        </div>
      </div>
    );
  }

  /* ── SCREEN 2: Active Voice ── */
  const orbGradient: Record<string, string> = {
    greeting: "from-[#005B9F] via-[#74A5D7] to-[#00AD53]",
    listening: "from-[#00AD53] via-[#50B848] to-[#74A5D7]",
    thinking: "from-[#8B5CF6] via-[#005B9F] to-[#74A5D7]",
    speaking: "from-[#74A5D7] via-[#005B9F] to-[#00AD53]",
  };
  const statusLabel: Record<string, Record<Lang, string>> = {
    greeting: { en: "Speaking…", si: "කතා කරයි…" },
    listening: { en: "Listening…", si: "අසා සිටී…" },
    thinking: { en: "Thinking…", si: "සිතමින්…" },
    speaking: { en: "Speaking…", si: "කතා කරයි…" },
  };
  const statusColor: Record<string, string> = {
    greeting: "text-[#74A5D7]", listening: "text-[#00AD53]",
    thinking: "text-purple-400", speaking: "text-[#74A5D7]",
  };
  const activeLang = lang ?? "en";

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/98 backdrop-blur-2xl">
      <style>{`
        @keyframes ring-expand { 0% { transform:scale(1); opacity:0.5; } 100% { transform:scale(2.6); opacity:0; } }
        @keyframes orb-spin    { 0% { transform:rotate(0deg); } 100% { transform:rotate(360deg); } }
        @keyframes wave-bar    { 0%,100% { transform:scaleY(0.4); } 50% { transform:scaleY(1.6); } }
        @keyframes soft-pulse  { 0%,100% { transform:scale(1); opacity:0.9; } 50% { transform:scale(1.05); opacity:1; } }
        .ring         { position:absolute; inset:0; border-radius:9999px; animation: ring-expand 1.8s ease-out infinite; }
        .orb-spin-wrap{ animation: orb-spin 3s linear infinite; }
        .wave-bar     { animation: wave-bar 0.7s ease-in-out infinite; transform-origin: bottom; }
        .orb-pulse    { animation: soft-pulse 2s ease-in-out infinite; }
      `}</style>

      <button onClick={handleClose}
        className="absolute top-6 right-6 p-3 rounded-full bg-slate-800/80 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/50 transition-all">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* language badge */}
      <div className="absolute top-6 left-6 flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800/70 border border-slate-700 text-xs font-semibold text-slate-400">
        <span>{activeLang === "si" ? "🇱🇰" : "🇬🇧"}</span>
        <span>{activeLang === "si" ? "සිංහල" : "English"}</span>
        {activeLang === "si" && <span className="text-[#00AD53]">Azure Neural</span>}
      </div>

      <div className="text-center mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">SLT-Mobitel</p>
        <h2 className="text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] to-[#00AD53]">Voice Assistant</h2>
      </div>

      <div className="relative flex items-center justify-center w-52 h-52 mb-8">
        {phase === "listening" && (
          <>
            <div className="ring bg-[#00AD53]/20" style={{ animationDelay: "0s" }} />
            <div className="ring bg-[#00AD53]/15" style={{ animationDelay: "0.6s" }} />
            <div className="ring bg-[#00AD53]/10" style={{ animationDelay: "1.2s" }} />
          </>
        )}
        {phase === "thinking" && (
          <div className="orb-spin-wrap absolute inset-0 rounded-full"
            style={{ background: "conic-gradient(from 0deg, #8B5CF6, #005B9F, #74A5D7, #8B5CF6)" }} />
        )}
        <div
          className={`relative w-44 h-44 rounded-full bg-gradient-to-br ${orbGradient[phase]} flex items-center justify-center shadow-2xl ${phase === "listening" || phase === "greeting" || phase === "speaking" ? "orb-pulse" : ""
            }`}
          style={{ boxShadow: phase === "listening" ? "0 0 60px rgba(0,173,83,0.4)" : "0 0 40px rgba(0,91,159,0.3)" }}
        >
          {phase === "listening" && (
            <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                d="M19 10v2a7 7 0 01-14 0v-2m7 6v4m-3-4h6M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3z" />
            </svg>
          )}
          {phase === "thinking" && (
            <svg className="w-16 h-16 text-white animate-spin" style={{ animationDuration: "2s" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          )}
          {(phase === "speaking" || phase === "greeting") && (
            <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
                d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5 10v4a2 2 0 002 2h2l4 4V4L9 8H7a2 2 0 00-2 2z" />
            </svg>
          )}
        </div>
      </div>

      <div className="h-12 flex items-end justify-center gap-1.5 mb-6">
        {(phase === "speaking" || phase === "greeting")
          ? [0, 0.1, 0.2, 0.05, 0.15, 0.25, 0.1, 0.2, 0].map((delay, i) => (
            <div key={i} className="wave-bar w-1.5 rounded-full bg-gradient-to-t from-[#005B9F] to-[#00AD53]"
              style={{ height: `${20 + (i % 3) * 12}px`, animationDelay: `${delay}s` }} />
          ))
          : <div className="h-8" />
        }
      </div>

      <p className={`text-lg font-bold tracking-wide mb-4 ${statusColor[phase]}`}>
        {statusLabel[phase]?.[activeLang]}
      </p>

      <div className="w-full max-w-sm mx-auto px-6 text-center space-y-3 min-h-[80px]">
        {transcript && (
          <div className="bg-slate-800/60 border border-slate-700 rounded-2xl px-4 py-3">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">
              {activeLang === "si" ? "ඔබ පැවසූ දේ" : "You said"}
            </p>
            <p className="text-slate-200 text-sm leading-relaxed">{transcript}</p>
          </div>
        )}
        {responseHint && phase !== "listening" && (
          <div className="bg-[#005B9F]/10 border border-[#74A5D7]/20 rounded-2xl px-4 py-3">
            <p className="text-xs text-[#74A5D7] font-semibold uppercase tracking-wider mb-1">
              {activeLang === "si" ? "සහායකයා" : "Assistant"}
            </p>
            <p className="text-slate-300 text-sm leading-relaxed italic">{responseHint}</p>
          </div>
        )}
      </div>

      <p className="absolute bottom-8 text-xs text-slate-600">
        {phase === "listening"
          ? (activeLang === "si" ? "නිදහසේ කතා කරන්න" : "Speak freely — I'm listening")
          : "Powered by SLT-Mobitel AI"}
      </p>
    </div>
  );
}
