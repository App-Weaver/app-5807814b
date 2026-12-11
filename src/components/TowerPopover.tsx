"use client";

import React from "react";
import { TOWER_CONFIGS } from "@/game/config";
import type { SelectedTowerInfo } from "@/game/engine";

interface TowerPopoverProps {
  tower: SelectedTowerInfo;
  treats: number;
  onUpgrade: () => void;
  onShoo: () => void;
  onClose: () => void;
}

export function TowerPopover({
  tower,
  treats,
  onUpgrade,
  onShoo,
  onClose,
}: TowerPopoverProps) {
  const cfg = TOWER_CONFIGS[tower.type];
  const canUpgrade = tower.upgradeCost !== null && treats >= tower.upgradeCost;

  return (
    <div className="riso-slide-up pointer-events-auto absolute inset-x-2.5 bottom-2 z-30 rounded-2xl border-2 border-[#2B2344] bg-[#F4EFE6] p-3 shadow-[4px_4px_0_#2B2344]">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-black text-[#2B2344]">
              {cfg.name} · {cfg.subtitle}
            </span>
            <span className="rounded-md border border-[#2B2344] bg-[#E8B84B] px-1.5 py-0.5 text-[10px] font-black text-[#2B2344]">
              L{tower.level}/3
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-2 text-[11px] font-bold text-[#2B2344]/80">
            {tower.type === "calico" ? (
              <span>Slow: {Math.round((tower.slowFactor ?? 0) * 100)}%</span>
            ) : (
              <>
                <span>Dmg: {tower.damage}</span>
                <span>CD: {tower.cooldown.toFixed(2)}s</span>
              </>
            )}
            <span>Range: {tower.range}px</span>
            {tower.splashRadius ? <span>Splash: {tower.splashRadius}px</span> : null}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close cat inspector"
          className="riso-press flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-[1.6px] border-[#2B2344] bg-[#E7DEC8] text-xs font-black text-[#2B2344]"
        >
          ×
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {tower.upgradeCost !== null ? (
          <button
            type="button"
            disabled={!canUpgrade}
            onClick={onUpgrade}
            className="riso-press flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#2B2344] bg-[#E8B84B] px-3 py-2 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344] disabled:opacity-45"
          >
            <span>Upgrade L{tower.level + 1}</span>
            <span className="tabular-nums">({tower.upgradeCost})</span>
          </button>
        ) : (
          <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-[#2B2344]/40 bg-[#E7DEC8]/70 px-3 py-2 text-xs font-black text-[#2B2344]/70">
            Max Level (L3)
          </div>
        )}

        <button
          type="button"
          onClick={onShoo}
          className="riso-press flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#2B2344] bg-[#E7DEC8] px-3 py-2 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344]"
        >
          <span>Shoo</span>
          <span className="tabular-nums text-[#2B2344]/80">+{tower.sellRefund}</span>
        </button>
      </div>
    </div>
  );
}
