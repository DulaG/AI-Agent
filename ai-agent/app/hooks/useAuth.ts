"use client";
import { useState, useEffect, useCallback } from "react";
import type { PublicUser } from "../types/auth";

type AuthStep = "idle" | "otp" | "authenticated";

export function useAuth() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [step, setStep] = useState<AuthStep>("idle");
  const [pendingUserId, setPendingUserId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true); // checking existing session on mount
  const [error, setError] = useState<string>("");

  /* ── On mount: check if a valid cookie session already exists ── */
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setStep("authenticated");
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  /* ── Step 1: Submit username + phone → receive OTP ── */
  const login = useCallback(async (username: string, phoneNumber: string) => {
    setError("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, phoneNumber }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed.");
        return;
      }
      setPendingUserId(data.userId);
      setStep("otp");

      // In dev, show the OTP hint in the console
      if (data.devOtp) {
        console.log(`[AUTH DEV] Your OTP is: ${data.devOtp}`);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  /* ── Step 2: Submit OTP → set cookie, get authenticated user ── */
  const verifyOtp = useCallback(
    async (otp: string) => {
      setError("");
      setIsLoading(true);
      try {
        const res = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: pendingUserId, otp }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "OTP verification failed.");
          return;
        }
        setUser(data.user);
        setStep("authenticated");
        setPendingUserId("");
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [pendingUserId]
  );

  /* ── Logout ── */
  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setStep("idle");
    setPendingUserId("");
    setError("");
  }, []);

  /* ── Go back from OTP step ── */
  const backToLogin = useCallback(() => {
    setStep("idle");
    setPendingUserId("");
    setError("");
  }, []);

  return {
    user,
    step,
    isLoading,
    error,
    login,
    verifyOtp,
    logout,
    backToLogin,
    isAuthenticated: step === "authenticated" && !!user,
  };
}
