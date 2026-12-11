"use client";

import React from "react";
import { DIFFICULTY_PRESETS, type DifficultyLevel } from "@/game/config";

interface DifficultySliderProps {
  difficulty: DifficultyLevel;
  onChange: (level: DifficultyLevel) => void;
  compact?: boolean;
  hint?: string;
}

export function DifficultySlider({
  difficulty,
  onChange,
  compact = false,
  hint,
}: DifficultySliderProps) {
  const preset = DIFFICULTY_PRESETS[difficulty];
  const hpPercent = Math.round(preset.enemyHpMult * 100);
  const spdPercent = Math.round(preset.enemySpeedMult * 100);

  return (
    <div
      className={`rounded-2xl border-2 border-[#2B2344] bg-[#F4EFE6]/95 text-[#2B2344] shadow-[3px_3px_0_#2B2344] backdrop-blur-xs ${
        compact ? "p-2.5" : "px-3 py-2"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={compact ? "difficulty-slider-modal" : "difficulty-slider-hud"}
          className="text-[11px] font-black tracking-tight uppercase"
        >
          Difficulty
        </label>
        <span
          className="rounded-full border-[1.6px] border-[#2B2344] px-2 py-0.5 text-[10px] font-black transition-colors duration-150"
          style={{
            backgroundColor: preset.badgeBg,
            color: preset.badgeText,
          }}
        >
          {preset.label} ({difficulty}/5)
        </span>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <span className="text-[10px] font-extrabold opacity-65">Cozy</span>
        <input
          id={compact ? "difficulty-slider-modal" : "difficulty-slider-hud"}
          type="range"
          min={1}
          max={5}
          step={1}
          value={difficulty}
          aria-label="Game difficulty"
          aria-valuetext={`${preset.label} (${difficulty} of 5)`}
          onChange={(e) => {
            const val = Number(e.target.value) as DifficultyLevel;
            onChange(val);
          }}
          className="riso-slider flex-1"
        />
        <span className="text-[10px] font-extrabold opacity-65">Chaos</span>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-[#2B2344]/80">
        <span>
          {preset.startingTreats} Treats · {preset.startingLives} HP
        </span>
        <span className="tabular-nums">
          Toys {hpPercent}% HP · {spdPercent}% Spd
        </span>
      </div>

      {hint ? (
        <p className="mt-1 text-[10px] font-semibold text-[#2B2344]/65">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
