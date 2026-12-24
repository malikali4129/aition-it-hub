"use client";

import React, { useState } from "react";
import { Lock, Mail, User, Sun, Moon } from "lucide-react";
import { signInEmail, signUpEmail } from "@/lib/backend";
import { useItData } from "./ItDataContext";
import { useTheme } from "./ThemeProvider";
import { btnPrimary, inputClass, labelClass } from "./ui";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, authLoading, isCloud, setUser, showToast } = useItData();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F2EE] dark:bg-[#111214]">
        <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-widest text-[#6C6960] dark:text-[#8E8D86]">
          <span className="w-2 h-2 rounded-full bg-[#E85D04] animate-pulse" />
          Initializing session...
        </div>
      </div>
    );
  }

  if (user) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      if (mode === "signin") {
        const res = await signInEmail(email.trim(), password);
        if (res.error) setError(res.error);
        else if (res.user) {
          setUser(res.user);
          showToast("Signed in");
        }
      } else {
        const res = await signUpEmail(email.trim(), password, name.trim());
        if (res.error) setError(res.error);
        else if (res.needsVerification) {
          setInfo(
            "Account created. Check your email to verify your address, then sign in."
          );
          setMode("signin");
        } else if (res.user) {
          setUser(res.user);
          showToast("Account created");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#F3F2EE] dark:bg-[#111214] relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="absolute top-5 right-5 p-2 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C] text-[#6C6960] dark:text-[#8E8D86] hover:text-[#181816] dark:hover:text-[#ECEBE6] transition-colors cursor-pointer"
      >
        {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-md">
        <div className="mb-6">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E85D04] dark:bg-[#FF6B1A]" />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#6C6960] dark:text-[#8E8D86]">
              Aition IT Hub · v1.0
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#181816] dark:text-[#ECEBE6]">
            Personal IT Infrastructure Console
          </h1>
          <p className="text-sm text-[#6C6960] dark:text-[#8E8D86] mt-1">
            Websites, hosting map, domain renewals, recurring payments &amp; AES-256-GCM password vault.
          </p>
        </div>

        {!isCloud && (
          <div className="mb-4 px-3.5 py-2.5 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#EAE8E2] dark:bg-[#222428] text-xs text-[#4A4842] dark:text-[#B5B4AC]">
            <span className="font-mono uppercase text-[10px] font-semibold text-[#E85D04] dark:text-[#FF6B1A] mr-2">
              Local Preview
            </span>
            Enter any email &amp; password to test locally. Deploying to AWS Amplify Gen 3 connects Managed Postgres &amp; Auth automatically.
          </div>
        )}

        <div className="rounded-lg border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C] overflow-hidden">
          <div className="grid grid-cols-2 border-b border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214]">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`py-3 font-mono text-xs uppercase tracking-wider font-medium border-r border-[#D5D2C9] dark:border-[#2B2D32] transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-[#FAF9F6] dark:bg-[#18191C] text-[#181816] dark:text-[#ECEBE6]"
                  : "text-[#6C6960] dark:text-[#8E8D86] hover:text-[#181816] dark:hover:text-[#ECEBE6]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`py-3 font-mono text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-[#FAF9F6] dark:bg-[#18191C] text-[#181816] dark:text-[#ECEBE6]"
                  : "text-[#6C6960] dark:text-[#8E8D86] hover:text-[#181816] dark:hover:text-[#ECEBE6]"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 px-3 py-2 rounded border border-[#C1121F]/40 bg-[#C1121F]/10 text-xs text-[#C1121F] dark:text-[#FF6B6B]">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-4 px-3 py-2 rounded border border-[#2D6A4F]/40 bg-[#2D6A4F]/10 text-xs text-[#2D6A4F] dark:text-[#52B788]">
                {info}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className={labelClass}>Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8E8D86] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      required
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={labelClass}>Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8E8D86] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    required
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8E8D86] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`${btnPrimary} w-full py-2.5`}
              >
                {submitting
                  ? "Authenticating..."
                  : mode === "signin"
                  ? "Enter Console"
                  : "Create Personal Account"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
