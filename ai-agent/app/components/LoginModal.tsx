import { useState } from "react";
import { SltLogo } from "./SltLogo";

interface Props {
  step: "idle" | "otp" | "authenticated";
  isLoading: boolean;
  error: string;
  onLogin: (username: string, phone: string) => void;
  onVerifyOtp: (otp: string) => void;
  onBack: () => void;
}

export function LoginModal({ step, isLoading, error, onLogin, onVerifyOtp, onBack }: Props) {
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !phone.trim()) return;
    onLogin(username.trim(), phone.trim());
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length !== 6) return;
    onVerifyOtp(otp.trim());
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#005B9F]/15 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00AD53]/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md mx-4">
        {/* Card */}
        <div className="bg-slate-900/90 border border-slate-700/60 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
          {/* Logo / Brand */}
          <div className="flex flex-col items-center text-center mb-8">
            <div className="mb-4 drop-shadow-2xl">
              <SltLogo size={80} />
            </div>
            <h1 className="text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#74A5D7] to-[#00AD53]">
              SLT-Mobitel AI
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {step === "otp"
                ? "Enter the verification code"
                : "Sign in to continue"}
            </p>
          </div>

          {/* ── Step 1: Username + Phone ── */}
          {step === "idle" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your name or username"
                  autoComplete="username"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-600/50 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#005B9F] focus:ring-1 focus:ring-[#005B9F]/50 transition-all text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <input
                  id="login-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="07XXXXXXXX or +94XXXXXXXXX"
                  autoComplete="tel"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-600/50 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#005B9F] focus:ring-1 focus:ring-[#005B9F]/50 transition-all text-sm"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Sri Lankan numbers only — used to identify your account.
                </p>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <button
                id="login-submit-btn"
                type="submit"
                disabled={isLoading || !username.trim() || !phone.trim()}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#005B9F] to-[#00AD53] text-white font-bold text-sm tracking-wide hover:opacity-90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg"
              >
                {isLoading ? "Sending OTP…" : "Continue →"}
              </button>

              <p className="text-center text-xs text-slate-500 mt-4">
                First time? A new account will be created automatically.
              </p>
            </form>
          )}

          {/* ── Step 2: OTP ── */}
          {step === "otp" && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="bg-[#005B9F]/10 border border-[#74A5D7]/20 rounded-xl px-4 py-3 text-sm text-slate-300">
                A 6-digit code has been sent to your phone.{" "}
                <span className="text-[#74A5D7] font-semibold">
                  (Check server console in dev mode)
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  OTP Code
                </label>
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit code"
                  autoComplete="one-time-code"
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-600/50 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#00AD53] focus:ring-1 focus:ring-[#00AD53]/50 transition-all text-sm text-center tracking-[0.4em] text-lg font-bold"
                />
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <button
                id="otp-submit-btn"
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00AD53] to-[#005B9F] text-white font-bold text-sm tracking-wide hover:opacity-90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg"
              >
                {isLoading ? "Verifying…" : "Verify & Sign In"}
              </button>

              <button
                id="otp-back-btn"
                type="button"
                onClick={onBack}
                className="w-full py-2 text-slate-500 hover:text-slate-300 text-sm transition-colors"
              >
                ← Back
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-600 mt-6">
          SLT-Mobitel AI Assistant • Private & Secure
        </p>
      </div>
    </div>
  );
}
