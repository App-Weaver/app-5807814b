"use client";

import React, { useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { RunSummary } from "@/game/engine";

interface SavedRunRow {
  id: number;
  wave_reached: number;
  victory: boolean;
  remaining_hp: number;
  treats_earned: number;
  toys_defeated: number;
  tower_summary: string;
  created_at: string;
}

interface AccountModalProps {
  signedInUser: { email: string; name: string | null } | null;
  currentRunSummary: RunSummary;
  onAuthChanged: () => void;
  onClose: () => void;
}

export function AccountModal({
  signedInUser,
  currentRunSummary,
  onAuthChanged,
  onClose,
}: AccountModalProps) {
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [runs, setRuns] = useState<SavedRunRow[]>([]);
  const [cloudBest, setCloudBest] = useState<number>(0);
  const [runsLoading, setRunsLoading] = useState(false);

  const [aiNote, setAiNote] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    if (!signedInUser) return;
    setRunsLoading(true);
    try {
      const res = await fetch("/api/runs");
      if (res.ok) {
        const data = (await res.json()) as {
          bestWave?: number;
          runs?: SavedRunRow[];
        };
        setCloudBest(data.bestWave ?? 0);
        setRuns(data.runs ?? []);
      }
    } finally {
      setRunsLoading(false);
    }
  }, [signedInUser]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      if (authTab === "signup") {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.split("@")[0] || "Cat Commander",
        });
        if (res.error) {
          setErrorMsg(res.error.message || "Sign-up failed.");
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setErrorMsg(res.error.message || "Invalid email or password.");
          return;
        }
      }
      onAuthChanged();
    } catch {
      setErrorMsg("Could not reach authentication service.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const callbackURL = `${window.location.origin}/`;
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });
      if (res?.error) {
        setErrorMsg(res.error.message || "Google sign-in failed.");
      }
    } catch {
      setErrorMsg("Could not start Google sign-in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      await authClient.signOut();
      setRuns([]);
      setAiOutput(null);
      onAuthChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleAskCoach(e: React.FormEvent) {
    e.preventDefault();
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/tactician", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...currentRunSummary,
          playerNote: aiNote,
        }),
      });
      const data = (await res.json()) as { output?: string; error?: string };
      if (!res.ok) {
        setAiError(data.error || "AI Cat Tactician is unavailable right now.");
      } else if (data.output) {
        setAiOutput(data.output);
      }
    } catch {
      setAiError("Could not reach AI Cat Tactician.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="riso-fade-in absolute inset-0 z-50 flex items-center justify-center bg-[#2B2344]/60 p-3 backdrop-blur-xs">
      <div className="riso-pop-in max-h-[90dvh] w-full max-w-[356px] overflow-y-auto rounded-3xl border-2 border-[#2B2344] bg-[#F4EFE6] p-4 text-[#2B2344] shadow-[6px_6px_0_#2B2344]">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-black">Cat Commander Profile</h2>
            <p className="text-[11px] font-semibold opacity-75">
              Optional cloud run history & AI Cat Tactician
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="riso-press flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#2B2344] bg-[#E7DEC8] text-sm font-black"
          >
            ×
          </button>
        </div>

        {!signedInUser ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#2B2344] bg-[#E7DEC8] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signin");
                  setErrorMsg(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-black transition-colors ${
                  authTab === "signin" ? "bg-[#F4EFE6]" : "opacity-70"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signup");
                  setErrorMsg(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-black transition-colors ${
                  authTab === "signup" ? "bg-[#F4EFE6]" : "opacity-70"
                }`}
              >
                Create Account
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="riso-press flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#2B2344] bg-[#FFFDF8] py-2 text-xs font-black shadow-[2px_2px_0_#2B2344] disabled:opacity-50"
            >
              <svg viewBox="0 0 18 18" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
                />
                <path
                  fill="#34A853"
                  d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18Z"
                />
                <path
                  fill="#FBBC05"
                  d="M3.96 10.71a5.41 5.41 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3-2.33Z"
                />
                <path
                  fill="#EA4335"
                  d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-2 text-[10px] font-bold uppercase opacity-60">
              <div className="h-px flex-1 bg-[#2B2344]/30" />
              <span>or email</span>
              <div className="h-px flex-1 bg-[#2B2344]/30" />
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-2">
              {authTab === "signup" && (
                <input
                  type="text"
                  placeholder="Display name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#2B2344] bg-[#FFFDF8] px-3 py-2 text-xs font-semibold outline-none focus:bg-white"
                />
              )}
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border-2 border-[#2B2344] bg-[#FFFDF8] px-3 py-2 text-xs font-semibold outline-none focus:bg-white"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password (8+ characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border-2 border-[#2B2344] bg-[#FFFDF8] px-3 py-2 text-xs font-semibold outline-none focus:bg-white"
              />

              {errorMsg && (
                <p className="rounded-xl bg-[#FF1E2D]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#B81420]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="riso-press w-full rounded-xl border-2 border-[#2B2344] bg-[#E68A4C] py-2 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344] disabled:opacity-50"
              >
                {busy
                  ? "Working…"
                  : authTab === "signup"
                    ? "Sign Up with Email"
                    : "Sign In with Email"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl border-2 border-[#2B2344] bg-[#E7DEC8] px-3 py-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-black">
                  {signedInUser.name || "Cat Commander"}
                </div>
                <div className="truncate text-[11px] font-semibold opacity-75">
                  {signedInUser.email}
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="riso-press shrink-0 rounded-lg border-[1.8px] border-[#2B2344] bg-[#F4EFE6] px-2.5 py-1 text-[11px] font-black"
              >
                Sign Out
              </button>
            </div>

            {/* AI Cat Tactician Coach */}
            <form
              onSubmit={handleAskCoach}
              className="space-y-2 rounded-2xl border-2 border-[#2B2344] bg-[#FFFDF8] p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black">AI Cat Tactician</span>
                <span className="rounded-md bg-[#E8B84B]/50 px-1.5 py-0.5 text-[10px] font-black">
                  Live Strategy
                </span>
              </div>
              <input
                type="text"
                maxLength={240}
                placeholder="Ask about your squad (e.g., stopping Springs)…"
                value={aiNote}
                onChange={(e) => setAiNote(e.target.value)}
                className="w-full rounded-xl border-[1.8px] border-[#2B2344]/60 bg-[#F4EFE6] px-2.5 py-1.5 text-xs font-semibold outline-none"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="riso-press w-full rounded-xl border-2 border-[#2B2344] bg-[#E8B84B] py-1.5 text-xs font-black shadow-[2px_2px_0_#2B2344] disabled:opacity-50"
              >
                {aiLoading ? "Consulting Tactician…" : "Get Tactical Tip"}
              </button>
              {aiOutput && (
                <div className="rounded-xl border border-[#2B2344]/25 bg-[#F4EFE6] p-2 text-[11px] leading-relaxed font-medium whitespace-pre-wrap">
                  {aiOutput}
                </div>
              )}
              {aiError && (
                <p className="rounded-lg bg-[#FF1E2D]/10 px-2 py-1 text-[11px] font-bold text-[#B81420]">
                  {aiError}
                </p>
              )}
            </form>

            {/* Cloud Run History */}
            <div className="rounded-2xl border-2 border-[#2B2344] bg-[#FFFDF8] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-black">Cloud Run History</span>
                <span className="rounded-md bg-[#1AB5A3]/30 px-2 py-0.5 text-[10px] font-black">
                  Best: Wave {cloudBest}/10
                </span>
              </div>
              {runsLoading ? (
                <p className="text-[11px] font-semibold opacity-70">
                  Loading runs…
                </p>
              ) : runs.length === 0 ? (
                <p className="text-[11px] font-semibold opacity-70">
                  Finish a game to record your first cloud run.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {runs.slice(0, 6).map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between rounded-xl bg-[#F4EFE6] px-2.5 py-1.5 text-[11px] font-bold"
                    >
                      <span>
                        {r.victory ? "Victory" : `Wave ${r.wave_reached}/10`} ·{" "}
                        {r.toys_defeated} toys
                      </span>
                      <span className="tabular-nums opacity-75">
                        HP {r.remaining_hp}/10
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
