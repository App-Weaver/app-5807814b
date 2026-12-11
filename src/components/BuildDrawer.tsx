"use client";

import React from "react";
import { TOWER_CONFIGS, TOWER_ORDER, TowerType } from "@/game/config";
import { PALETTE } from "@/game/palette";

interface BuildDrawerProps {
  treats: number;
  previewType: TowerType | null;
  onPreview: (type: TowerType) => void;
  onBuild: (type: TowerType) => void;
  onClose: () => void;
}

const CAT_SWATCHES: Record<TowerType, { primary: string; accent: string }> = {
  tabby: { primary: PALETTE.tabbyBody, accent: PALETTE.tabbyStripe },
  tuxedo: { primary: PALETTE.tuxedoBody, accent: PALETTE.tuxedoBib },
  calico: { primary: PALETTE.calicoBase, accent: PALETTE.calicoCoral },
  black: { primary: PALETTE.blackCatBody, accent: PALETTE.blackCatEyes },
};

export function BuildDrawer({
  treats,
  previewType,
  onPreview,
  onBuild,
  onClose,
}: BuildDrawerProps) {
  const activeType = previewType ?? "tabby";
  const activeCfg = TOWER_CONFIGS[activeType];

  return (
    <div className="riso-slide-up pointer-events-auto absolute inset-x-2.5 bottom-2 z-30 rounded-2xl border-2 border-[#2B2344] bg-[#F4EFE6] p-2.5 shadow-[4px_4px_0_#2B2344]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black text-[#2B2344]">
              Place Cat: {activeCfg.name}
            </span>
            <span className="rounded-md bg-[#E7DEC8] px-1.5 py-0.5 text-[10px] font-bold text-[#2B2344]">
              {activeCfg.role}
            </span>
          </div>
          <p className="truncate text-[11px] font-medium text-[#2B2344]/75">
            {activeCfg.description}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close build drawer"
          className="riso-press flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-[1.6px] border-[#2B2344] bg-[#E7DEC8] text-xs font-black text-[#2B2344]"
        >
          ×
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {TOWER_ORDER.map((type) => {
          const cfg = TOWER_CONFIGS[type];
          const canAfford = treats >= cfg.baseCost;
          const selected = activeType === type;
          const swatch = CAT_SWATCHES[type];

          return (
            <button
              key={type}
              type="button"
              onMouseEnter={() => onPreview(type)}
              onFocus={() => onPreview(type)}
              onClick={() => {
                if (selected && canAfford) {
                  onBuild(type);
                } else {
                  onPreview(type);
                }
              }}
              className={`riso-press flex flex-col items-center rounded-xl border-2 p-1.5 text-center transition-all ${
                selected
                  ? "border-[#2B2344] bg-[#E7DEC8] shadow-[2px_2px_0_#2B2344]"
                  : "border-[#2B2344]/35 bg-[#F4EFE6]"
              } ${canAfford ? "" : "opacity-50"}`}
            >
              {/* Mini Risograph Cat Badge */}
              <svg viewBox="0 0 32 32" className="mb-0.5 h-8 w-8" aria-hidden="true">
                <path
                  d="M7 25c0-6 1-10 3-13L9 5l5 4h4l5-4-1 7c2 3 3 7 3 13 0 2-4 3-9 3s-9-1-9-3Z"
                  fill={swatch.primary}
                  transform="translate(1.5, 1.5)"
                />
                <path
                  d="M7 25c0-6 1-10 3-13L9 5l5 4h4l5-4-1 7c2 3 3 7 3 13 0 2-4 3-9 3s-9-1-9-3Z"
                  fill="none"
                  stroke="#2B2344"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <circle cx="13" cy="15" r="1.8" fill={swatch.accent} />
                <circle cx="19" cy="15" r="1.8" fill={swatch.accent} />
              </svg>
              <span className="text-[11px] font-black leading-tight text-[#2B2344]">
                {cfg.name}
              </span>
              <span
                className={`mt-0.5 text-[10px] font-extrabold tabular-nums ${
                  canAfford ? "text-[#2B2344]" : "text-[#B81420]"
                }`}
              >
                {cfg.baseCost} 🐟
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={treats < activeCfg.baseCost}
        onClick={() => onBuild(activeType)}
        className="riso-press mt-2 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#2B2344] bg-[#E68A4C] py-2 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344] transition-opacity disabled:opacity-45"
      >
        <span>
          Deploy {activeCfg.name} ({activeCfg.baseCost} Treats)
        </span>
      </button>
    </div>
  );
}
