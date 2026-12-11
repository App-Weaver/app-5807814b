"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ENEMY_CONFIGS,
  EnemyType,
  Point,
  TOWER_CONFIGS,
  TOWER_ORDER,
  TowerType,
} from "@/game/config";
import { PALETTE } from "@/game/palette";
import { createPaperGrainTile } from "@/game/risograph";
import { drawCatTower, drawToyEnemy } from "@/game/sprites";

type DebugMode = "idle" | "attack" | "laser";

const ENEMY_ORDER: EnemyType[] = ["mouse", "crinkle", "spring", "banana", "fish"];

interface SpriteDebugViewProps {
  onExitDebug: () => void;
}

export function SpriteDebugView({ onExitDebug }: SpriteDebugViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<DebugMode>("idle");
  const modeRef = useRef<DebugMode>("idle");
  const pointerRef = useRef<Point>({ x: 195, y: 190 });

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 390;
    const height = 610;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const grainTile = createPaperGrainTile();
    const grainPattern = ctx.createPattern(grainTile, "repeat");

    let raf = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const t = (now - startTime) / 1000;
      const curMode = modeRef.current;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Paper cream background
      ctx.fillStyle = PALETTE.paperCream;
      ctx.fillRect(0, 0, width, height);

      // Section 1: 4 Cat Towers
      ctx.fillStyle = PALETTE.ink;
      ctx.font = "900 12px ui-rounded, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("CAT TOWERS (2-PASS SILHOUETTE + RISO OFFSET)", 16, 26);

      const laserPt =
        curMode === "laser"
          ? pointerRef.current
          : null;

      TOWER_ORDER.forEach((type: TowerType, idx: number) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = 102 + col * 186;
        const cy = 96 + row * 124;
        const cfg = TOWER_CONFIGS[type];

        // Specimen card frame
        ctx.fillStyle = PALETTE.rugBase;
        ctx.fillRect(cx - 80, cy - 52, 160, 108);
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 80, cy - 52, 160, 108);

        const atk = curMode === "attack" ? Math.max(0, 1 - ((t * 1.6) % 1) * 1.4) : 0;
        const pounceLift = type === "black" ? Math.sin(atk * Math.PI) : 0;

        drawCatTower(ctx, {
          type,
          x: cx,
          y: cy - 2,
          level: (idx % 3 + 1) as 1 | 2 | 3,
          time: t,
          attackProgress: atk,
          facingX: 1,
          pounceOffset:
            type === "black"
              ? { x: Math.sin(atk * Math.PI) * 16, y: -Math.sin(atk * Math.PI) * 8 }
              : undefined,
          pounceLift,
          laserTarget: laserPt,
          auraRadius: type === "calico" ? 42 : undefined,
        });

        ctx.fillStyle = PALETTE.ink;
        ctx.font = "800 11px ui-rounded, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${cfg.name} (${cfg.subtitle})`, cx, cy + 44);
      });

      // Section 2: 5 Cat Toy Enemies
      ctx.fillStyle = PALETTE.ink;
      ctx.font = "900 12px ui-rounded, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("RUNAWAY TOYS (ANIMATED IN PLACE)", 16, 314);

      ENEMY_ORDER.forEach((type: EnemyType, idx: number) => {
        const isBoss = type === "fish";
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = isBoss ? 195 : 102 + col * 186;
        const cy = isBoss ? 548 : 374 + row * 92;
        const boxW = isBoss ? 346 : 160;
        const boxH = isBoss ? 92 : 76;
        const cfg = ENEMY_CONFIGS[type];

        ctx.fillStyle = PALETTE.rugBase;
        ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);

        const springCycle = (t % 2.4) / 2.4;
        const compress =
          type === "spring" && springCycle > 0.65 && springCycle < 0.78
            ? (springCycle - 0.65) / 0.13
            : 0;
        const hopLift =
          type === "spring" && springCycle >= 0.78
            ? Math.sin(((springCycle - 0.78) / 0.22) * Math.PI)
            : 0;

        drawToyEnemy(ctx, {
          type,
          x: cx,
          y: cy - 4,
          angle: 0,
          time: t,
          hp: curMode === "attack" ? cfg.maxHp * 0.65 : cfg.maxHp,
          maxHp: cfg.maxHp,
          hitFlash: curMode === "attack" && Math.sin(t * 10) > 0.85 ? 1 : 0,
          slowed: type === "banana",
          hopLift,
          compress,
          lungeBoost: type === "fish" && Math.sin(t * 2.5) > 0.7 ? 1 : 0,
        });

        ctx.fillStyle = PALETTE.ink;
        ctx.font = "800 11px ui-rounded, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${cfg.name} · ${cfg.maxHp} HP`, cx, cy + boxH / 2 - 8);
      });

      // Laser dot cursor in laser mode
      if (laserPt) {
        ctx.fillStyle = PALETTE.laserGlow;
        ctx.beginPath();
        ctx.arc(laserPt.x, laserPt.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.laserCrimson;
        ctx.beginPath();
        ctx.arc(laserPt.x, laserPt.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (grainPattern) {
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  function updatePointer(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width) * 390,
      y: ((e.clientY - rect.top) / rect.height) * 610,
    };
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#2B2344] p-3">
      <div className="w-full max-w-[396px] overflow-hidden rounded-3xl border-2 border-[#2B2344] bg-[#F4EFE6] shadow-[0_14px_40px_rgba(0,0,0,0.35)]">
        <div className="flex items-center justify-between border-b-2 border-[#2B2344] bg-[#E7DEC8] px-3 py-2.5">
          <div>
            <h1 className="text-sm font-black text-[#2B2344]">
              Risograph Specimen Sheet
            </h1>
            <p className="text-[11px] font-semibold text-[#2B2344]/75">
              ?debug=sprites · Move pointer in Laser mode
            </p>
          </div>
          <button
            type="button"
            onClick={onExitDebug}
            className="riso-press rounded-xl border-2 border-[#2B2344] bg-[#F4EFE6] px-2.5 py-1 text-xs font-black text-[#2B2344]"
          >
            Back to Game
          </button>
        </div>

        <div className="flex gap-1.5 border-b-2 border-[#2B2344] bg-[#F4EFE6] p-2">
          {(["idle", "attack", "laser"] as DebugMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`riso-press flex-1 rounded-xl border-2 border-[#2B2344] py-1.5 text-xs font-black capitalize transition-colors ${
                mode === m
                  ? m === "laser"
                    ? "bg-[#FF1E2D] text-[#FFFDF8]"
                    : "bg-[#E68A4C] text-[#2B2344]"
                  : "bg-[#E7DEC8] text-[#2B2344]"
              }`}
            >
              {m === "laser" ? "Laser-Tracking" : m}
            </button>
          ))}
        </div>

        <canvas
          ref={canvasRef}
          onPointerMove={updatePointer}
          onPointerDown={updatePointer}
          className="block w-full touch-none select-none"
          style={{ aspectRatio: "390 / 610" }}
        />
      </div>
    </div>
  );
}
