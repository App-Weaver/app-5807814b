"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTY_PRESETS,
  INITIAL_LIVES,
  INITIAL_TREATS,
  TOTAL_WAVES,
  type DifficultyLevel,
} from "@/game/config";
import { GameEngine, type HudSnapshot } from "@/game/engine";
import { authClient } from "@/lib/auth-client";
import { AccountModal } from "./AccountModal";
import { BuildDrawer } from "./BuildDrawer";
import { DifficultySlider } from "./DifficultySlider";
import { EndModal } from "./EndModal";
import { HudTop } from "./HudTop";
import { LaserButton } from "./LaserButton";
import { SpriteDebugView } from "./SpriteDebugView";
import { TowerPopover } from "./TowerPopover";

interface InitialUser {
  id: string;
  email: string;
  name: string | null;
}

interface GameShellProps {
  initialUser: InitialUser | null;
  initialDebugSprites: boolean;
}

const DEFAULT_HUD: HudSnapshot = {
  phase: "ready",
  wave: 0,
  totalWaves: TOTAL_WAVES,
  waveInProgress: false,
  nextWaveLabel: "5 Wind-Up Mice",
  autoWaveCountdown: null,
  autoWaveEnabled: true,
  treats: INITIAL_TREATS,
  lives: INITIAL_LIVES,
  maxLives: INITIAL_LIVES,
  speedMultiplier: 1,
  paused: false,
  muted: false,
  bestWave: 0,
  difficulty: DEFAULT_DIFFICULTY,
  difficultyLabel: DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY].label,
  laserActive: false,
  laserRemaining: 0,
  laserCooldownRemaining: 0,
  selectedPadId: null,
  previewTowerType: null,
  selectedTower: null,
  runSummary: {
    waveReached: 0,
    victory: false,
    remainingHp: INITIAL_LIVES,
    treatsEarned: INITIAL_TREATS,
    toysDefeated: 0,
    towerCounts: { tabby: 0, tuxedo: 0, calico: 0, black: 0 },
  },
};

export function GameShell({ initialUser, initialDebugSprites }: GameShellProps) {
  const [debugSprites, setDebugSprites] = useState(initialDebugSprites);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(DEFAULT_HUD);

  const [signedInUser, setSignedInUser] = useState<InitialUser | null>(initialUser);
  const [accountOpen, setAccountOpen] = useState(false);
  const [cloudSaveStatus, setCloudSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const savedRunFlagRef = useRef(false);

  const refreshSession = useCallback(async () => {
    try {
      const res = await authClient.getSession();
      const u = res?.data?.user;
      if (u && u.id) {
        setSignedInUser({
          id: String(u.id),
          email: String(u.email ?? ""),
          name: u.name ? String(u.name) : null,
        });
      } else {
        setSignedInUser(null);
      }
    } catch {
      // Offline or auth not configured: continue cleanly in offline mode
    }
  }, []);

  // Initialize decoupled Canvas 2D GameEngine
  useEffect(() => {
    if (debugSprites) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [debugSprites]);

  // Automatically sync completed run to Neon Postgres when signed in
  useEffect(() => {
    if (hud.phase !== "victory" && hud.phase !== "defeat") {
      savedRunFlagRef.current = false;
      setCloudSaveStatus("idle");
      return;
    }

    if (!signedInUser || savedRunFlagRef.current) return;
    savedRunFlagRef.current = true;
    setCloudSaveStatus("saving");

    const counts = hud.runSummary.towerCounts;
    const towerSummary = `Tabby:${counts.tabby}, Tuxedo:${counts.tuxedo}, Calico:${counts.calico}, Black:${counts.black}`;

    fetch("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        waveReached: hud.runSummary.waveReached,
        victory: hud.runSummary.victory,
        remainingHp: hud.runSummary.remainingHp,
        treatsEarned: hud.runSummary.treatsEarned,
        toysDefeated: hud.runSummary.toysDefeated,
        towerSummary,
      }),
    })
      .then((res) => {
        setCloudSaveStatus(res.ok ? "saved" : "error");
      })
      .catch(() => {
        setCloudSaveStatus("error");
      });
  }, [hud.phase, hud.runSummary, signedInUser]);

  if (debugSprites) {
    return (
      <SpriteDebugView
        onExitDebug={() => {
          setDebugSprites(false);
          if (typeof window !== "undefined") {
            const url = new URL(window.location.href);
            url.searchParams.delete("debug");
            window.history.replaceState({}, "", url.toString());
          }
        }}
      />
    );
  }

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#2B2344] sm:p-3">
      {/* Portrait Playfield Container (fixed logical 390x700 aspect ratio) */}
      <div
        className="relative flex h-dvh w-full max-w-[430px] items-center justify-center overflow-hidden bg-[#F4EFE6] sm:h-auto sm:max-h-[92dvh] sm:rounded-[30px] sm:border-[3px] sm:border-[#2B2344] sm:shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
        style={{ aspectRatio: "390 / 700" }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            engineRef.current?.handlePointerDown(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            engineRef.current?.handlePointerMove(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            engineRef.current?.handlePointerUp();
          }}
          onPointerCancel={() => {
            engineRef.current?.handlePointerUp();
          }}
          className={`block h-full w-full touch-none select-none ${
            hud.laserActive ? "cursor-crosshair" : "cursor-pointer"
          }`}
        />

        {/* Top One-Thumb HUD */}
        <HudTop
          hud={hud}
          signedInUser={signedInUser}
          onToggleSpeed={() => engineRef.current?.toggleSpeed()}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenAccount={() => setAccountOpen(true)}
        />

        {/* Pre-Wave-1 Difficulty Picker & Onboarding Tip */}
        {hud.phase === "ready" &&
          hud.wave === 0 &&
          !hud.selectedPadId &&
          !hud.selectedTower && (
            <div className="riso-fade-in pointer-events-none absolute inset-x-3 top-14 z-10">
              <div className="pointer-events-auto">
                <DifficultySlider
                  difficulty={hud.difficulty}
                  onChange={(level: DifficultyLevel) =>
                    engineRef.current?.setDifficulty(level)
                  }
                  hint={`Tap any rug tile to place a cat · Best: W${hud.bestWave}/10`}
                />
              </div>
            </div>
          )}

        {/* Laser Active Aim Banner */}
        {hud.laserActive && (
          <div className="pointer-events-none absolute inset-x-4 top-16 z-10 flex justify-center">
            <div className="rounded-xl border-2 border-[#2B2344] bg-[#FF1E2D] px-3 py-1 text-[11px] font-black text-[#FFFDF8] shadow-[2px_2px_0_#2B2344]">
              Drag across the rug to focus-fire (+30% speed)!
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.paused && hud.phase !== "victory" && hud.phase !== "defeat" && (
          <div className="riso-fade-in absolute inset-0 z-30 flex items-center justify-center bg-[#2B2344]/45 p-4 backdrop-blur-xs">
            <div className="riso-pop-in w-full max-w-[320px] rounded-3xl border-2 border-[#2B2344] bg-[#F4EFE6] px-5 py-5 text-center shadow-[5px_5px_0_#2B2344]">
              <h2 className="text-lg font-black text-[#2B2344]">Catnap Paused</h2>
              <p className="mt-0.5 text-xs font-semibold text-[#2B2344]/75">
                Wave {Math.max(1, hud.wave)}/{hud.totalWaves} · Best W{hud.bestWave}
              </p>
              <div className="mt-3 text-left">
                <DifficultySlider
                  compact
                  difficulty={hud.difficulty}
                  onChange={(level: DifficultyLevel) =>
                    engineRef.current?.setDifficulty(level)
                  }
                  hint="New wave spawns scale immediately; Restart applies starting Treats & HP."
                />
              </div>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="riso-press flex-1 rounded-xl border-2 border-[#2B2344] bg-[#1AB5A3] px-4 py-2 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344]"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.reset()}
                  className="riso-press flex-1 rounded-xl border-2 border-[#2B2344] bg-[#E7DEC8] px-4 py-2 text-xs font-black text-[#2B2344] shadow-[2px_2px_0_#2B2344]"
                >
                  Restart
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Build Drawer (when empty pad tapped) */}
        {hud.selectedPadId && !hud.laserActive && (
          <BuildDrawer
            treats={hud.treats}
            previewType={hud.previewTowerType}
            onPreview={(type) => engineRef.current?.setPreviewTower(type)}
            onBuild={(type) => engineRef.current?.buildTower(type)}
            onClose={() => engineRef.current?.clearSelection()}
          />
        )}

        {/* Bottom Existing Tower Upgrade / Shoo Popover */}
        {hud.selectedTower && !hud.laserActive && (
          <TowerPopover
            tower={hud.selectedTower}
            treats={hud.treats}
            onUpgrade={() => engineRef.current?.upgradeSelectedTower()}
            onShoo={() => engineRef.current?.shooSelectedTower()}
            onClose={() => engineRef.current?.clearSelection()}
          />
        )}

        {/* Bottom Thumb Bar: Laser Pointer + Next Wave */}
        {!hud.selectedPadId && !hud.selectedTower && (
          <LaserButton
            hud={hud}
            onActivateLaser={() => engineRef.current?.activateLaser()}
            onStartNextWave={() => engineRef.current?.startNextWave()}
          />
        )}

        {/* Victory / Defeat End Modal */}
        {(hud.phase === "victory" || hud.phase === "defeat") && (
          <EndModal
            hud={hud}
            signedInUser={signedInUser}
            cloudSaveStatus={cloudSaveStatus}
            onChangeDifficulty={(level: DifficultyLevel) =>
              engineRef.current?.setDifficulty(level)
            }
            onPlayAgain={() => engineRef.current?.reset()}
            onOpenAccount={() => setAccountOpen(true)}
          />
        )}

        {/* Account, Cloud History & AI Cat Tactician Modal */}
        {accountOpen && (
          <AccountModal
            signedInUser={signedInUser}
            currentRunSummary={hud.runSummary}
            onAuthChanged={refreshSession}
            onClose={() => setAccountOpen(false)}
          />
        )}
      </div>
    </main>
  );
}
