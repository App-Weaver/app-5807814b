"use client";

import React from "react";
import type { HudSnapshot } from "@/game/engine";

interface HudTopProps {
  hud: HudSnapshot;
  signedInUser: { email: string; name: string | null } | null;
  onToggleSpeed: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onOpenAccount: () => void;
}

export function HudTop({
  hud,
  signedInUser,
  onToggleSpeed,
  onTogglePause,
  onToggleMute,
  onOpenAccount,
}: HudTopProps) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 px-2.5 pt-2">
      <div className="pointer-events-auto flex items-center justify-between gap-1.5 rounded-2xl border-2 border-[#2B2344] bg-[#F4EFE6]/95 px-2.5 py-1.5 shadow-[3px_3px_0_#2B2344] backdrop-blur-xs">
        {/* Left: Wave, Treats, Nap Cushion HP */}
        <div className="flex items-center gap-2 text-xs font-extrabold tracking-tight text-[#2B2344]">
          <div
            className="flex items-center gap-1 rounded-lg bg-[#E7DEC8] px-2 py-1"
            title="Current Wave"
          >
            <span className="text-[10px] font-bold uppercase opacity-75">W</span>
            <span className="tabular-nums">
              {Math.max(1, hud.wave)}/{hud.totalWaves}
            </span>
          </div>

          <div
            className="flex items-center gap-1 rounded-lg bg-[#F2B63D]/30 px-2 py-1"
            title="Treats"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M2.5 8c2-3.5 6.5-4 9.5-1.5L14.5 5v6L12 9.5C9 12 4.5 11.5 2.5 8Z"
                fill="#F2B63D"
                stroke="#2B2344"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            <span className="tabular-nums">{hud.treats}</span>
          </div>

          <div
            className={`flex items-center gap-1 rounded-lg px-2 py-1 transition-colors ${
              hud.lives <= 3 ? "bg-[#FF1E2D]/20 text-[#B81420]" : "bg-[#E26D5A]/20"
            }`}
            title="Nap Cushion HP"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M8 13.5S2.5 10 2.5 5.8A3 3 0 0 1 8 4.2a3 3 0 0 1 5.5 1.6C13.5 10 8 13.5 8 13.5Z"
                fill="#E26D5A"
                stroke="#2B2344"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <span className="tabular-nums">{hud.lives}</span>
          </div>
        </div>

        {/* Right: Speed, Pause, Mute, Account */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleSpeed}
            aria-label={`Toggle speed, currently ${hud.speedMultiplier}x`}
            className={`riso-press flex h-7 min-w-[30px] items-center justify-center rounded-lg border-[1.8px] border-[#2B2344] px-1.5 text-[11px] font-black transition-colors ${
              hud.speedMultiplier === 2
                ? "bg-[#E68A4C] text-[#2B2344]"
                : "bg-[#F4EFE6] text-[#2B2344]"
            }`}
          >
            {hud.speedMultiplier}×
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label={hud.paused ? "Resume game" : "Pause game"}
            className={`riso-press flex h-7 w-7 items-center justify-center rounded-lg border-[1.8px] border-[#2B2344] transition-colors ${
              hud.paused ? "bg-[#E8B84B]" : "bg-[#F4EFE6]"
            }`}
          >
            {hud.paused ? (
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M5 3.5 12.5 8 5 12.5Z" fill="#2B2344" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                <rect x="4" y="3.5" width="2.6" height="9" rx="1" fill="#2B2344" />
                <rect x="9.4" y="3.5" width="2.6" height="9" rx="1" fill="#2B2344" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? "Unmute audio" : "Mute audio"}
            className={`riso-press flex h-7 w-7 items-center justify-center rounded-lg border-[1.8px] border-[#2B2344] transition-colors ${
              hud.muted ? "bg-[#D6C8AE]" : "bg-[#F4EFE6]"
            }`}
          >
            {hud.muted ? (
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                <path
                  d="M2.5 6.5h2.5l3.5-3v9l-3.5-3H2.5Z"
                  fill="#2B2344"
                />
                <path
                  d="M11 6l3 4m0-4-3 4"
                  stroke="#2B2344"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                <path
                  d="M2.5 6.5h2.5l3.5-3v9l-3.5-3H2.5Z"
                  fill="#2B2344"
                />
                <path
                  d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.8a6 6 0 0 1 0 8.4"
                  fill="none"
                  stroke="#2B2344"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Account, cloud saves & AI Tactician"
            title={signedInUser ? `Signed in: ${signedInUser.email}` : "Sign in for Cloud Saves & AI Tactician"}
            className={`riso-press flex h-7 w-7 items-center justify-center rounded-lg border-[1.8px] border-[#2B2344] transition-colors ${
              signedInUser ? "bg-[#1AB5A3]/30" : "bg-[#F4EFE6]"
            }`}
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
              <circle cx="8" cy="5.5" r="2.6" fill="#2B2344" />
              <path
                d="M3.2 13a4.8 4.8 0 0 1 9.6 0"
                fill="none"
                stroke="#2B2344"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
