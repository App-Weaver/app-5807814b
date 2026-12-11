"use client";

import React from "react";
import { LASER_COOLDOWN } from "@/game/config";
import type { HudSnapshot } from "@/game/engine";

interface LaserButtonProps {
  hud: HudSnapshot;
  onActivateLaser: () => void;
  onStartNextWave: () => void;
}

export function LaserButton({
  hud,
  onActivateLaser,
  onStartNextWave,
}: LaserButtonProps) {
  const laserReady = !hud.laserActive && hud.laserCooldownRemaining <= 0;
  const cdRatio = Math.max(
    0,
    Math.min(1, 1 - hud.laserCooldownRemaining / LASER_COOLDOWN)
  );
  const canLaunchWave =
    !hud.waveInProgress &&
    hud.wave < hud.totalWaves &&
    hud.phase !== "victory" &&
    hud.phase !== "defeat";

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-2.5 pt-1"
      style={{ paddingBottom: "max(0.6rem, env(safe-area-inset-bottom))" }}
    >
      <div className="pointer-events-auto flex items-center gap-2">
        {/* Laser Pointer Active Ability Button */}
        <button
          type="button"
          onClick={onActivateLaser}
          disabled={!laserReady}
          aria-label="Activate Laser Pointer"
          className={`riso-press relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-[#2B2344] px-3 py-2.5 text-xs font-black shadow-[3px_3px_0_#2B2344] transition-all ${
            hud.laserActive
              ? "animate-pulse bg-[#FF1E2D] text-[#FFFDF8]"
              : laserReady
                ? "bg-[#F4EFE6] text-[#2B2344]"
                : "bg-[#E7DEC8] text-[#2B2344]/70"
          }`}
        >
          {/* Cooldown fill bar */}
          {!laserReady && !hud.laserActive && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-[#FF1E2D]/15 transition-all"
              style={{ width: `${Math.round(cdRatio * 100)}%` }}
            />
          )}

          <span
            className={`relative h-3 w-3 shrink-0 rounded-full border-[1.8px] border-[#2B2344] ${
              hud.laserActive
                ? "bg-[#FFFDF8]"
                : laserReady
                  ? "bg-[#FF1E2D]"
                  : "bg-[#B9AC96]"
            }`}
          />
          <span className="relative truncate">
            {hud.laserActive
              ? `LASER ACTIVE · ${hud.laserRemaining.toFixed(1)}s`
              : laserReady
                ? "Laser Pointer"
                : `Laser (${hud.laserCooldownRemaining}s)`}
          </span>
        </button>

        {/* Manual Next Wave Button */}
        <button
          type="button"
          onClick={onStartNextWave}
          disabled={!canLaunchWave}
          className={`riso-press flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-[#2B2344] px-3 py-2 text-center shadow-[3px_3px_0_#2B2344] transition-all ${
            canLaunchWave
              ? "bg-[#1AB5A3] text-[#2B2344]"
              : "bg-[#E7DEC8]/90 text-[#2B2344]/60"
          }`}
        >
          <span className="text-xs font-black leading-tight">
            {hud.wave === 0
              ? "Start Wave 1"
              : hud.waveInProgress
                ? `Wave ${hud.wave} Active`
                : hud.wave >= hud.totalWaves
                  ? "Final Wave"
                  : hud.autoWaveCountdown !== null
                    ? `Next Wave (${hud.autoWaveCountdown}s)`
                    : `Next Wave (${hud.wave + 1})`}
          </span>
          <span className="max-w-full truncate text-[10px] font-bold opacity-80">
            {hud.nextWaveLabel}
          </span>
        </button>
      </div>
    </div>
  );
}
