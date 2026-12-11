"use client";

import React, { useState } from "react";
import type { DifficultyLevel } from "@/game/config";
import type { HudSnapshot } from "@/game/engine";
import { DifficultySlider } from "./DifficultySlider";

interface EndModalProps {
  hud: HudSnapshot;
  signedInUser: { email: string; name: string | null } | null;
  cloudSaveStatus: "idle" | "saving" | "saved" | "error";
  onChangeDifficulty: (level: DifficultyLevel) => void;
  onPlayAgain: () => void;
  onOpenAccount: () => void;
}

export function EndModal({
  hud,
  signedInUser,
  cloudSaveStatus,
  onChangeDifficulty,
  onPlayAgain,
  onOpenAccount,
}: EndModalProps) {
  const isVictory = hud.phase === "victory";
  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  async function handleAskTactician() {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/tactician", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hud.runSummary),
      });
      const data = (await res.json()) as { output?: string; error?: string };
      if (!res.ok) {
        setAiError(data.error || "AI Cat Tactician is unavailable right now.");
      } else if (data.output) {
        setAiText(data.output);
      }
    } catch {
      setAiError("Could not reach AI Cat Tactician. Check your connection.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="riso-fade-in absolute inset-0 z-40 flex items-center justify-center bg-[#2B2344]/55 p-4 backdrop-blur-xs">
      <div className="riso-pop-in w-full max-w-[340px] rounded-3xl border-2 border-[#2B2344] bg-[#F4EFE6] p-5 text-[#2B2344] shadow-[6px_6px_0_#2B2344]">
        <div className="mb-3 text-center">
          <span
            className={`inline-block rounded-full border-2 border-[#2B2344] px-3 py-0.5 text-[11px] font-black uppercase tracking-wider ${
              isVictory ? "bg-[#88D44E]" : "bg-[#FF6B4A] text-[#FFFDF8]"
            }`}
          >
            {isVictory ? "Nap Cushion Saved!" : "Cushion Overrun!"}
          </span>
          <h2 className="mt-2 text-2xl font-black tracking-tight">
            {isVictory ? "Purr-fect Victory" : "Toy Box Jailbreak"}
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-[#2B2344]/75">
            {isVictory
              ? "All 10 waves & the Motorized Flopping Fish were defeated."
              : `Runaway toys breached the Nap Cushion on Wave ${hud.wave}.`}
          </p>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-2 rounded-2xl border-2 border-[#2B2344] bg-[#E7DEC8] p-2.5 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase opacity-70">Wave</div>
            <div className="text-base font-black tabular-nums">
              {hud.wave}/{hud.totalWaves}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase opacity-70">Defeated</div>
            <div className="text-base font-black tabular-nums">
              {hud.runSummary.toysDefeated}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase opacity-70">Best</div>
            <div className="text-base font-black tabular-nums">
              W{Math.max(hud.bestWave, hud.wave)}
            </div>
          </div>
        </div>

        {/* Cloud Save + AI Cat Tactician section */}
        <div className="mb-3 rounded-2xl border-2 border-[#2B2344]/30 bg-[#FFFDF8] p-2.5">
          {signedInUser ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="truncate opacity-80">{signedInUser.email}</span>
                <span className="shrink-0 rounded-md bg-[#E7DEC8] px-1.5 py-0.5 text-[10px] font-black">
                  {cloudSaveStatus === "saving"
                    ? "Saving…"
                    : cloudSaveStatus === "saved"
                      ? "Saved to Cloud"
                      : cloudSaveStatus === "error"
                        ? "Offline Save Only"
                        : "Signed In"}
                </span>
              </div>

              {aiText ? (
                <div className="rounded-xl border border-[#2B2344]/25 bg-[#F4EFE6] p-2 text-[11px] leading-relaxed font-medium text-[#2B2344] whitespace-pre-wrap">
                  {aiText}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAskTactician}
                  className="riso-press w-full rounded-xl border-2 border-[#2B2344] bg-[#E8B84B] px-3 py-1.5 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344] disabled:opacity-50"
                >
                  {aiLoading ? "Analyzing Match…" : "AI Cat Tactician Debrief"}
                </button>
              )}

              {aiError && (
                <p className="rounded-lg bg-[#FF1E2D]/10 px-2 py-1 text-[11px] font-bold text-[#B81420]">
                  {aiError}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#2B2344]/80">
                Sign in to sync run history & get AI Cat Tactician tips.
              </span>
              <button
                type="button"
                onClick={onOpenAccount}
                className="riso-press shrink-0 rounded-lg border-[1.8px] border-[#2B2344] bg-[#E7DEC8] px-2.5 py-1 text-[11px] font-black"
              >
                Sign In
              </button>
            </div>
          )}
        </div>

        <div className="mb-3">
          <DifficultySlider
            compact
            difficulty={hud.difficulty}
            onChange={onChangeDifficulty}
          />
        </div>

        <button
          type="button"
          onClick={onPlayAgain}
          className="riso-press w-full rounded-2xl border-2 border-[#2B2344] bg-[#1AB5A3] py-2.5 text-sm font-black text-[#2B2344] shadow-[3px_3px_0_#2B2344]"
        >
          Play Again
        </button>
      </div>
    </div>
  );
}
