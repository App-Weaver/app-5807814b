import { SoundEngine } from "./audio";
import {
  AUTO_WAVE_DELAY,
  DEFAULT_DIFFICULTY,
  DIFFICULTY_PRESETS,
  DifficultyLevel,
  ENEMY_CONFIGS,
  EnemyType,
  GRID_CONFIG,
  INITIAL_LIVES,
  INITIAL_TREATS,
  LASER_COOLDOWN,
  LASER_DURATION,
  LASER_FOCUS_RADIUS,
  LASER_SPEED_BONUS,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  NAP_ZONE,
  PLACEMENT_PADS,
  Point,
  samplePerimeterSpawn,
  SELL_REFUND_RATIO,
  TOTAL_WAVES,
  TOWER_CONFIGS,
  TowerType,
  WAVE_SCHEDULE,
  waveClearBonus,
  waveEnemyHpMultiplier,
  waveEnemySpeedMultiplier,
} from "./config";
import { PALETTE } from "./palette";
import {
  bakeLivingRoomBackdrop,
  createPaperGrainTile,
  setMasterInk,
  withMultiply,
} from "./risograph";
import { drawCatTower, drawToyEnemy } from "./sprites";

const BEST_WAVE_STORAGE_KEY = "tbj_best_wave_v1";
const DIFFICULTY_STORAGE_KEY = "tbj_difficulty_v1";

export type GamePhase = "ready" | "playing" | "victory" | "defeat";

export interface SelectedTowerInfo {
  id: string;
  padId: string;
  type: TowerType;
  level: 1 | 2 | 3;
  x: number;
  y: number;
  range: number;
  damage: number;
  cooldown: number;
  splashRadius?: number;
  slowFactor?: number;
  upgradeCost: number | null;
  sellRefund: number;
}

export interface RunSummary {
  waveReached: number;
  victory: boolean;
  remainingHp: number;
  treatsEarned: number;
  toysDefeated: number;
  towerCounts: Record<TowerType, number>;
}

export interface HudSnapshot {
  phase: GamePhase;
  wave: number;
  totalWaves: number;
  waveInProgress: boolean;
  nextWaveLabel: string;
  autoWaveCountdown: number | null;
  autoWaveEnabled: boolean;
  treats: number;
  lives: number;
  maxLives: number;
  speedMultiplier: 1 | 2;
  paused: boolean;
  muted: boolean;
  bestWave: number;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  laserActive: boolean;
  laserRemaining: number;
  laserCooldownRemaining: number;
  selectedPadId: string | null;
  previewTowerType: TowerType | null;
  selectedTower: SelectedTowerInfo | null;
  runSummary: RunSummary;
}

interface TowerEntity {
  id: string;
  padId: string;
  type: TowerType;
  level: 1 | 2 | 3;
  x: number;
  y: number;
  totalSpent: number;
  cooldownTimer: number;
  attackAnim: number; // 1 -> 0
  facingX: number;
  pounceTargetOffset: Point;
}

interface EnemyEntity {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  slowed: boolean;
  // Spring behavior
  springTimer: number;
  springPhase: "walk" | "compress" | "hop";
  springPhaseTimer: number;
  hopStartX: number;
  hopStartY: number;
  hopTargetX: number;
  hopTargetY: number;
  hopLift: number;
  compressAmt: number;
  // Boss Fish behavior
  lungeTimer: number;
  lungeBoost: number;
  bossSwarmStage: number; // 0 -> 1 (at 70% HP) -> 2 (at 35% HP)
  speedScale: number;
}

interface ProjectileEntity {
  id: string;
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  damage: number;
  splashRadius: number;
}

interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  kind: "dot" | "ring" | "text";
  text?: string;
  maxRadius?: number;
}

interface SpawnEvent {
  timeOffset: number;
  type: EnemyType;
  anchor?: Point;
}

interface LaserTrailPoint {
  x: number;
  y: number;
  life: number;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr: number = 1;
  private backdropCanvas: HTMLCanvasElement | null = null;
  private grainPattern: CanvasPattern | null = null;
  private sound: SoundEngine;

  private rafId: number | null = null;
  private lastTimestamp: number = 0;
  private elapsedTime: number = 0;

  // Game state
  private phase: GamePhase = "ready";
  private wave: number = 0;
  private waveInProgress: boolean = false;
  private spawnQueue: SpawnEvent[] = [];
  private waveElapsed: number = 0;
  private autoWaveEnabled: boolean = true;
  private autoWaveCountdown: number | null = null;

  private treats: number = INITIAL_TREATS;
  private totalTreatsEarned: number = INITIAL_TREATS;
  private toysDefeated: number = 0;
  private lives: number = INITIAL_LIVES;
  private speedMultiplier: 1 | 2 = 1;
  private paused: boolean = false;
  private bestWave: number = 0;
  private difficulty: DifficultyLevel = DEFAULT_DIFFICULTY;
  private maxLives: number = INITIAL_LIVES;

  // Laser Pointer state
  private laserActive: boolean = false;
  private laserRemaining: number = 0;
  private laserCooldownRemaining: number = 0;
  private laserPos: Point | null = null;
  private laserPointerDown: boolean = false;
  private laserTrail: LaserTrailPoint[] = [];

  // Selection state
  private selectedPadId: string | null = null;
  private previewTowerType: TowerType | null = null;
  private selectedTowerId: string | null = null;

  // Entities
  private towers: TowerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private particles: ParticleEntity[] = [];
  private nextEntityId: number = 1;

  // Snapshot subscriber
  private onSnapshot: (snap: HudSnapshot) => void;
  private lastSnapshotKey: string = "";

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context.");
    }
    this.ctx = ctx;
    this.onSnapshot = onSnapshot;
    this.sound = new SoundEngine();

    this.loadBestWave();
    this.loadDifficulty();
    this.applyDifficultyStartingValues();
    this.setupCanvasResources();
    this.emitSnapshot(true);
  }

  private loadDifficulty(): void {
    if (typeof window === "undefined") return;
    try {
      const saved = Number(window.localStorage.getItem(DIFFICULTY_STORAGE_KEY) || "");
      if (saved >= 1 && saved <= 5 && Number.isInteger(saved)) {
        this.difficulty = saved as DifficultyLevel;
      }
    } catch {
      this.difficulty = DEFAULT_DIFFICULTY;
    }
  }

  private saveDifficulty(level: DifficultyLevel): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DIFFICULTY_STORAGE_KEY, String(level));
    } catch {
      // Ignore storage errors
    }
  }

  private applyDifficultyStartingValues(): void {
    const preset = DIFFICULTY_PRESETS[this.difficulty];
    this.treats = preset.startingTreats;
    this.totalTreatsEarned = preset.startingTreats;
    this.lives = preset.startingLives;
    this.maxLives = preset.startingLives;
  }

  public setDifficulty(level: DifficultyLevel): void {
    const clamped = Math.max(1, Math.min(5, Math.round(level))) as DifficultyLevel;
    this.difficulty = clamped;
    this.saveDifficulty(clamped);

    // If the run hasn't started yet and no cats have been placed, update starting Treats & HP live
    if (this.phase === "ready" && this.wave === 0 && this.towers.length === 0) {
      this.applyDifficultyStartingValues();
    }
    this.emitSnapshot(true);
  }

  private loadBestWave(): void {
    if (typeof window === "undefined") return;
    try {
      const saved = Number(window.localStorage.getItem(BEST_WAVE_STORAGE_KEY) || "0");
      if (Number.isFinite(saved) && saved >= 0 && saved <= TOTAL_WAVES) {
        this.bestWave = saved;
      }
    } catch {
      this.bestWave = 0;
    }
  }

  private saveBestWave(w: number): void {
    if (w <= this.bestWave) return;
    this.bestWave = w;
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(BEST_WAVE_STORAGE_KEY, String(w));
    } catch {
      // Ignore storage errors
    }
  }

  private setupCanvasResources(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(LOGICAL_WIDTH * this.dpr);
    this.canvas.height = Math.round(LOGICAL_HEIGHT * this.dpr);

    this.backdropCanvas = bakeLivingRoomBackdrop(this.dpr);
    const grainTile = createPaperGrainTile();
    this.grainPattern = this.ctx.createPattern(grainTile, "repeat");
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      // Clamp dt to 0.05s max for mobile stability
      const clampedDt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(clampedDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public reset(): void {
    this.phase = "ready";
    this.wave = 0;
    this.waveInProgress = false;
    this.spawnQueue = [];
    this.waveElapsed = 0;
    this.autoWaveCountdown = null;

    this.applyDifficultyStartingValues();
    this.toysDefeated = 0;
    this.paused = false;

    this.laserActive = false;
    this.laserRemaining = 0;
    this.laserCooldownRemaining = 0;
    this.laserPos = null;
    this.laserPointerDown = false;
    this.laserTrail = [];

    this.selectedPadId = null;
    this.previewTowerType = null;
    this.selectedTowerId = null;

    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];

    this.emitSnapshot(true);
  }

  // === User Interaction Controls ===

  public mapPointerToLogical(clientX: number, clientY: number): Point {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / (rect.width || LOGICAL_WIDTH);
    const scaleY = LOGICAL_HEIGHT / (rect.height || LOGICAL_HEIGHT);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  public handlePointerDown(clientX: number, clientY: number): void {
    this.sound.unlock();
    const pt = this.mapPointerToLogical(clientX, clientY);

    if (this.laserActive) {
      this.laserPointerDown = true;
      this.laserPos = pt;
      this.laserTrail.push({ x: pt.x, y: pt.y, life: 0.25 });
      return;
    }

    if (this.phase === "victory" || this.phase === "defeat") return;

    // Check if tapping an existing tower first
    for (const tower of this.towers) {
      if (Math.hypot(pt.x - tower.x, pt.y - tower.y) <= 26) {
        this.selectedTowerId = tower.id;
        this.selectedPadId = null;
        this.previewTowerType = null;
        this.emitSnapshot(true);
        return;
      }
    }

    // Check if tapping an empty placement grid spot on the rug
    const halfW = GRID_CONFIG.cellW / 2;
    const halfH = GRID_CONFIG.cellH / 2;
    for (const pad of PLACEMENT_PADS) {
      if (Math.abs(pt.x - pad.x) <= halfW && Math.abs(pt.y - pad.y) <= halfH) {
        const occupied = this.towers.some((t) => t.padId === pad.id);
        if (!occupied) {
          this.selectedPadId = pad.id;
          this.selectedTowerId = null;
          this.previewTowerType = "tabby";
          this.emitSnapshot(true);
          return;
        }
      }
    }

    // Tapped empty room -> clear selection
    if (this.selectedPadId || this.selectedTowerId) {
      this.selectedPadId = null;
      this.selectedTowerId = null;
      this.previewTowerType = null;
      this.emitSnapshot(true);
    }
  }

  public handlePointerMove(clientX: number, clientY: number): void {
    if (!this.laserActive || !this.laserPointerDown) return;
    const pt = this.mapPointerToLogical(clientX, clientY);
    this.laserPos = pt;
    this.laserTrail.push({ x: pt.x, y: pt.y, life: 0.25 });
    if (this.laserTrail.length > 26) {
      this.laserTrail.shift();
    }
  }

  public handlePointerUp(): void {
    this.laserPointerDown = false;
  }

  public setPreviewTower(type: TowerType | null): void {
    this.previewTowerType = type;
    this.emitSnapshot(true);
  }

  public clearSelection(): void {
    this.selectedPadId = null;
    this.selectedTowerId = null;
    this.previewTowerType = null;
    this.emitSnapshot(true);
  }

  public buildTower(type: TowerType): boolean {
    this.sound.unlock();
    if (!this.selectedPadId) return false;
    const pad = PLACEMENT_PADS.find((p) => p.id === this.selectedPadId);
    if (!pad) return false;
    if (this.towers.some((t) => t.padId === pad.id)) return false;

    const cfg = TOWER_CONFIGS[type];
    if (this.treats < cfg.baseCost) return false;

    this.treats -= cfg.baseCost;
    const tower: TowerEntity = {
      id: `tower-${this.nextEntityId++}`,
      padId: pad.id,
      type,
      level: 1,
      x: pad.x,
      y: pad.y,
      totalSpent: cfg.baseCost,
      cooldownTimer: 0,
      attackAnim: 0,
      facingX: 1,
      pounceTargetOffset: { x: 0, y: 0 },
    };
    this.towers.push(tower);
    this.selectedPadId = null;
    this.previewTowerType = null;
    this.selectedTowerId = null;

    this.sound.playPurrChime();
    this.spawnRing(pad.x, pad.y, 26, PALETTE.calicoMustard);
    this.emitSnapshot(true);
    return true;
  }

  public upgradeSelectedTower(): boolean {
    this.sound.unlock();
    if (!this.selectedTowerId) return false;
    const tower = this.towers.find((t) => t.id === this.selectedTowerId);
    if (!tower || tower.level >= 3) return false;

    const cfg = TOWER_CONFIGS[tower.type];
    const cost = cfg.upgradeCosts[tower.level - 1];
    if (this.treats < cost) return false;

    this.treats -= cost;
    tower.totalSpent += cost;
    tower.level = (tower.level + 1) as 2 | 3;

    this.sound.playPurrChime();
    this.spawnRing(tower.x, tower.y, 34, PALETTE.treatGold);
    this.spawnText(tower.x, tower.y - 22, `L${tower.level}!`, PALETTE.ink);
    this.emitSnapshot(true);
    return true;
  }

  public shooSelectedTower(): boolean {
    this.sound.unlock();
    if (!this.selectedTowerId) return false;
    const idx = this.towers.findIndex((t) => t.id === this.selectedTowerId);
    if (idx === -1) return false;

    const tower = this.towers[idx];
    const refund = Math.round(tower.totalSpent * SELL_REFUND_RATIO);
    this.treats += refund;
    this.towers.splice(idx, 1);
    this.selectedTowerId = null;

    this.sound.playTreatChime();
    this.spawnText(tower.x, tower.y - 14, `+${refund}`, PALETTE.treatGold);
    this.emitSnapshot(true);
    return true;
  }

  public startNextWave(): void {
    this.sound.unlock();
    if (this.phase === "victory" || this.phase === "defeat") return;
    if (this.waveInProgress) return;
    if (this.wave >= TOTAL_WAVES) return;

    this.phase = "playing";
    this.wave += 1;
    this.waveInProgress = true;
    this.waveElapsed = 0;
    this.autoWaveCountdown = null;

    const def = WAVE_SCHEDULE[this.wave - 1];
    const queue: SpawnEvent[] = [];
    let cursor = 0;
    for (const group of def.groups) {
      cursor += group.delayBefore;
      // Cluster Crinkle Ball packs near a shared random perimeter entry spot
      const packAnchor =
        group.type === "crinkle" ? samplePerimeterSpawn() : undefined;
      for (let i = 0; i < group.count; i++) {
        queue.push({ timeOffset: cursor, type: group.type, anchor: packAnchor });
        cursor += group.interval;
      }
    }
    this.spawnQueue = queue;
    this.emitSnapshot(true);
  }

  public activateLaser(): boolean {
    this.sound.unlock();
    if (this.phase === "victory" || this.phase === "defeat") return false;
    if (this.laserActive || this.laserCooldownRemaining > 0) return false;

    this.laserActive = true;
    this.laserRemaining = LASER_DURATION;
    this.laserCooldownRemaining = LASER_COOLDOWN;
    this.selectedPadId = null;
    this.selectedTowerId = null;
    this.previewTowerType = null;

    // Default laser dot near lead enemy or rug center until user drags
    const lead = this.getLeadEnemy();
    this.laserPos = lead
      ? { x: lead.x, y: lead.y }
      : { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2 };
    this.laserTrail = [{ x: this.laserPos.x, y: this.laserPos.y, life: 0.25 }];

    this.sound.playLaserChirp();
    this.emitSnapshot(true);
    return true;
  }

  public toggleSpeed(): void {
    this.sound.unlock();
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
    this.emitSnapshot(true);
  }

  public togglePause(): void {
    this.sound.unlock();
    this.paused = !this.paused;
    this.emitSnapshot(true);
  }

  public toggleMute(): void {
    this.sound.toggleMute();
    this.emitSnapshot(true);
  }

  public toggleAutoWave(): void {
    this.autoWaveEnabled = !this.autoWaveEnabled;
    if (!this.autoWaveEnabled) {
      this.autoWaveCountdown = null;
    } else if (!this.waveInProgress && this.wave > 0 && this.wave < TOTAL_WAVES && this.phase === "playing") {
      this.autoWaveCountdown = AUTO_WAVE_DELAY;
    }
    this.emitSnapshot(true);
  }

  // === Simulation Update ===

  private update(realDt: number): void {
    if (this.paused || this.phase === "victory" || this.phase === "defeat") {
      return;
    }

    const dt = realDt * this.speedMultiplier;
    this.elapsedTime += dt;

    // Update Laser Pointer timers
    if (this.laserActive) {
      this.laserRemaining -= realDt; // Active duration runs in real-time so aiming feels great
      if (this.laserRemaining <= 0) {
        this.laserActive = false;
        this.laserRemaining = 0;
        this.laserPos = null;
        this.laserPointerDown = false;
      }
    }
    if (this.laserCooldownRemaining > 0) {
      this.laserCooldownRemaining = Math.max(0, this.laserCooldownRemaining - realDt);
    }

    for (let i = this.laserTrail.length - 1; i >= 0; i--) {
      this.laserTrail[i].life -= realDt;
      if (this.laserTrail[i].life <= 0) {
        this.laserTrail.splice(i, 1);
      }
    }

    // Auto-wave countdown between waves (after wave 1)
    if (!this.waveInProgress && this.autoWaveCountdown !== null) {
      this.autoWaveCountdown -= realDt;
      if (this.autoWaveCountdown <= 0) {
        this.startNextWave();
      }
    }

    // Wave spawning
    if (this.waveInProgress) {
      this.waveElapsed += dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].timeOffset <= this.waveElapsed) {
        const next = this.spawnQueue.shift()!;
        const spawnPt = next.anchor
          ? {
              x: Math.max(8, Math.min(LOGICAL_WIDTH - 8, next.anchor.x + (Math.random() - 0.5) * 34)),
              y: Math.max(66, Math.min(626, next.anchor.y + (Math.random() - 0.5) * 34)),
            }
          : samplePerimeterSpawn();
        this.spawnEnemy(next.type, spawnPt);
      }
    }

    // Update enemies
    this.updateEnemies(dt);

    // Update towers
    this.updateTowers(dt);

    // Update projectiles
    this.updateProjectiles(dt);

    // Update particles
    this.updateParticles(dt);

    // Check wave completion
    if (this.waveInProgress && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.waveInProgress = false;
      const bonus = waveClearBonus(this.wave);
      this.treats += bonus;
      this.totalTreatsEarned += bonus;
      this.saveBestWave(this.wave);
      this.sound.playTreatChime();
      this.spawnText(LOGICAL_WIDTH / 2, 120, `Wave ${this.wave} Clear! +${bonus}`, PALETTE.ink);

      if (this.wave >= TOTAL_WAVES) {
        this.phase = "victory";
      } else if (this.autoWaveEnabled) {
        this.autoWaveCountdown = AUTO_WAVE_DELAY;
      }
    }

    this.emitSnapshot(false);
  }

  private spawnEnemy(type: EnemyType, spawnPt: Point): void {
    const cfg = ENEMY_CONFIGS[type];
    const preset = DIFFICULTY_PRESETS[this.difficulty];
    const angle = Math.atan2(NAP_ZONE.y - spawnPt.y, NAP_ZONE.x - spawnPt.x);
    const waveHpMult = type === "fish" ? 1 : waveEnemyHpMultiplier(this.wave);
    const scaledMaxHp = Math.max(1, Math.round(cfg.maxHp * waveHpMult * preset.enemyHpMult));
    const waveSpeedMult = type === "fish" ? 1 : waveEnemySpeedMultiplier(this.wave);
    const speedScale = waveSpeedMult * preset.enemySpeedMult;
    this.enemies.push({
      id: `enemy-${this.nextEntityId++}`,
      type,
      x: spawnPt.x,
      y: spawnPt.y,
      angle,
      hp: scaledMaxHp,
      maxHp: scaledMaxHp,
      hitFlash: 0,
      slowed: false,
      springTimer: 1.0 + Math.random() * 0.55,
      springPhase: "walk",
      springPhaseTimer: 0,
      hopStartX: spawnPt.x,
      hopStartY: spawnPt.y,
      hopTargetX: spawnPt.x,
      hopTargetY: spawnPt.y,
      hopLift: 0,
      compressAmt: 0,
      lungeTimer: 2.2,
      lungeBoost: 0,
      bossSwarmStage: 0,
      speedScale,
    });
  }

  private updateEnemies(dt: number): void {
    const calicos = this.towers.filter((t) => t.type === "calico");

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const cfg = ENEMY_CONFIGS[e.type];

      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt * 7);
      }

      // Compute strongest Calico slow aura covering this toy
      let maxSlow = 0;
      for (const c of calicos) {
        const stats = TOWER_CONFIGS.calico.tiers[c.level - 1];
        if (Math.hypot(e.x - c.x, e.y - c.y) <= stats.range) {
          maxSlow = Math.max(maxSlow, stats.slowFactor ?? 0);
        }
      }
      e.slowed = maxSlow > 0;
      const speedMult = 1 - maxSlow;

      const dxToCenter = NAP_ZONE.x - e.x;
      const dyToCenter = NAP_ZONE.y - e.y;
      const distToCenter = Math.hypot(dxToCenter, dyToCenter) || 1;
      const dirX = dxToCenter / distToCenter;
      const dirY = dyToCenter / distToCenter;
      e.angle = Math.atan2(dyToCenter, dxToCenter);

      if (e.type === "spring") {
        if (e.springPhase === "walk") {
          const step = cfg.speed * e.speedScale * speedMult * dt;
          e.x += dirX * step;
          e.y += dirY * step;
          e.springTimer -= dt;
          e.compressAmt = 0;
          e.hopLift = 0;
          if (e.springTimer <= 0) {
            e.springPhase = "compress";
            e.springPhaseTimer = 0.22;
          }
        } else if (e.springPhase === "compress") {
          e.springPhaseTimer -= dt;
          e.compressAmt = Math.min(1, 1 - e.springPhaseTimer / 0.22);
          if (e.springPhaseTimer <= 0) {
            e.springPhase = "hop";
            e.springPhaseTimer = 0.25;
            e.hopStartX = e.x;
            e.hopStartY = e.y;
            const hopDist = Math.min(
              distToCenter,
              48 * (0.72 + 0.28 * speedMult)
            );
            e.hopTargetX = e.x + dirX * hopDist;
            e.hopTargetY = e.y + dirY * hopDist;
            e.compressAmt = 0;
            this.sound.playSpringBoing();
          }
        } else if (e.springPhase === "hop") {
          e.springPhaseTimer -= dt;
          const t = Math.min(1, 1 - e.springPhaseTimer / 0.25);
          e.x = e.hopStartX + (e.hopTargetX - e.hopStartX) * t;
          e.y = e.hopStartY + (e.hopTargetY - e.hopStartY) * t;
          e.hopLift = Math.sin(t * Math.PI);
          if (e.springPhaseTimer <= 0) {
            e.springPhase = "walk";
            e.springTimer = 1.7;
            e.hopLift = 0;
          }
        }
      } else if (e.type === "fish") {
        // Boss periodic lunge toward center Nap Cushion
        e.lungeTimer -= dt;
        if (e.lungeTimer <= 0) {
          e.lungeBoost = 1;
          e.lungeTimer = 2.4;
        }
        if (e.lungeBoost > 0) {
          e.lungeBoost = Math.max(0, e.lungeBoost - dt * 2.0);
        }
        const lungeMult = 1 + e.lungeBoost * 2.4;
        const step = cfg.speed * e.speedScale * speedMult * lungeMult * dt;
        e.x += dirX * step;
        e.y += dirY * step;
      } else {
        const step = cfg.speed * e.speedScale * speedMult * dt;
        e.x += dirX * step;
        e.y += dirY * step;
      }

      // Reached center Nap Cushion!
      if (Math.hypot(e.x - NAP_ZONE.x, e.y - NAP_ZONE.y) <= NAP_ZONE.hitRadius) {
        this.lives = Math.max(0, this.lives - cfg.cushionDamage);
        this.enemies.splice(i, 1);
        this.sound.playCushionHit();
        this.spawnRing(NAP_ZONE.x, NAP_ZONE.y, 42, PALETTE.laserCrimson);
        this.spawnText(
          NAP_ZONE.x,
          NAP_ZONE.y - 26,
          `-${cfg.cushionDamage} HP`,
          PALETTE.laserCrimson
        );

        if (this.lives <= 0) {
          this.phase = "defeat";
          this.waveInProgress = false;
          this.autoWaveCountdown = null;
        }
      }
    }
  }

  private updateTowers(dt: number): void {
    const laser = this.laserActive ? this.laserPos : null;

    for (const tower of this.towers) {
      if (tower.attackAnim > 0) {
        tower.attackAnim = Math.max(0, tower.attackAnim - dt * 4.5);
        if (tower.attackAnim === 0) {
          tower.pounceTargetOffset = { x: 0, y: 0 };
        }
      }

      if (tower.type === "calico") continue; // Passive aura

      const stats = TOWER_CONFIGS[tower.type].tiers[tower.level - 1];

      // Determine if Laser Pointer boosts & overrides this tower
      let laserOverrideTarget: EnemyEntity | null = null;
      let laserBoosted = false;

      if (laser) {
        const dotInTowerRange = Math.hypot(laser.x - tower.x, laser.y - tower.y) <= stats.range + 10;
        let closestToDot: EnemyEntity | null = null;
        let bestDotDist = Infinity;

        for (const e of this.enemies) {
          const distToTower = Math.hypot(e.x - tower.x, e.y - tower.y);
          if (distToTower > stats.range) continue;
          const distToDot = Math.hypot(e.x - laser.x, e.y - laser.y);
          if ((dotInTowerRange || distToDot <= LASER_FOCUS_RADIUS) && distToDot < bestDotDist) {
            bestDotDist = distToDot;
            closestToDot = e;
          }
        }

        if (closestToDot) {
          laserOverrideTarget = closestToDot;
          laserBoosted = true;
        }
      }

      const tickRate = laserBoosted ? LASER_SPEED_BONUS : 1;
      if (tower.cooldownTimer > 0) {
        tower.cooldownTimer = Math.max(0, tower.cooldownTimer - dt * tickRate);
      }

      if (tower.cooldownTimer > 0) continue;

      const target = laserOverrideTarget ?? this.pickTarget(tower, stats.range);
      if (!target) continue;

      tower.facingX = target.x >= tower.x ? 1 : -1;
      tower.attackAnim = 1;
      tower.cooldownTimer = stats.cooldown;

      if (tower.type === "tabby") {
        this.sound.playPawThump();
        this.damageEnemy(target, stats.damage);
        this.spawnSwipeSparks(target.x, target.y, PALETTE.tabbyBody);
      } else if (tower.type === "tuxedo") {
        this.projectiles.push({
          id: `proj-${this.nextEntityId++}`,
          fromX: tower.x,
          fromY: tower.y,
          x: tower.x,
          y: tower.y,
          targetX: target.x,
          targetY: target.y,
          progress: 0,
          duration: 0.22,
          damage: stats.damage,
          splashRadius: stats.splashRadius ?? 42,
        });
      } else if (tower.type === "black") {
        this.sound.playBlackCatPounce();
        // Brief visual pounce lunge partway toward the target
        const dx = target.x - tower.x;
        const dy = target.y - tower.y;
        const len = Math.hypot(dx, dy) || 1;
        const lungeDist = Math.min(26, len * 0.35);
        tower.pounceTargetOffset = {
          x: (dx / len) * lungeDist,
          y: (dy / len) * lungeDist,
        };
        this.damageEnemy(target, stats.damage);
        this.spawnRing(target.x, target.y, 24, PALETTE.blackCatEyes);
        this.spawnSwipeSparks(target.x, target.y, PALETTE.blackCatEyes);
      }
    }
  }

  private pickTarget(tower: TowerEntity, range: number): EnemyEntity | null {
    let chosen: EnemyEntity | null = null;
    let chosenCenterDist = Infinity;
    for (const e of this.enemies) {
      if (Math.hypot(e.x - tower.x, e.y - tower.y) > range) continue;
      const distToNap = Math.hypot(e.x - NAP_ZONE.x, e.y - NAP_ZONE.y);
      if (!chosen) {
        chosen = e;
        chosenCenterDist = distToNap;
        continue;
      }
      if (tower.type === "black") {
        // Sniper prioritizes highest HP (tiebreak by closest to Nap Cushion)
        if (e.hp > chosen.hp || (e.hp === chosen.hp && distToNap < chosenCenterDist)) {
          chosen = e;
          chosenCenterDist = distToNap;
        }
      } else {
        // Standard: closest to the center Nap Cushion
        if (distToNap < chosenCenterDist) {
          chosen = e;
          chosenCenterDist = distToNap;
        }
      }
    }
    return chosen;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.progress += dt / p.duration;
      const t = Math.min(1, p.progress);
      p.x = p.fromX + (p.targetX - p.fromX) * t;
      p.y = p.fromY + (p.targetY - p.fromY) * t;

      if (p.progress >= 1) {
        this.sound.playMarbleSplash();
        this.spawnRing(p.targetX, p.targetY, p.splashRadius, PALETTE.crinkleTeal);
        // Apply AoE splash damage to all enemies in splashRadius
        const hitTargets = this.enemies.filter(
          (e) => Math.hypot(e.x - p.targetX, e.y - p.targetY) <= p.splashRadius
        );
        for (const enemy of hitTargets) {
          this.damageEnemy(enemy, p.damage);
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  private damageEnemy(enemy: EnemyEntity, amount: number): void {
    if (enemy.hp <= 0) return;
    enemy.hp -= amount;
    enemy.hitFlash = 1;

    // Wave 10 Boss spawns two Crinkle swarms: 6 at 70% HP and 6 more at 35% HP
    if (enemy.type === "fish" && enemy.hp > 0) {
      const hpRatio = enemy.hp / enemy.maxHp;
      if (enemy.bossSwarmStage === 0 && hpRatio <= 0.7) {
        enemy.bossSwarmStage = 1;
        this.spawnText(enemy.x, enemy.y - 30, "CRINKLE SWARM!", PALETTE.crinklePink);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          this.spawnEnemy("crinkle", {
            x: enemy.x + Math.cos(a) * 20,
            y: enemy.y + Math.sin(a) * 20,
          });
        }
      } else if (enemy.bossSwarmStage === 1 && hpRatio <= 0.35) {
        enemy.bossSwarmStage = 2;
        this.spawnText(enemy.x, enemy.y - 30, "FINAL SWARM!", PALETTE.laserCrimson);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.3;
          this.spawnEnemy("crinkle", {
            x: enemy.x + Math.cos(a) * 22,
            y: enemy.y + Math.sin(a) * 22,
          });
        }
      }
    }

    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) {
        this.enemies.splice(idx, 1);
      }
      const cfg = ENEMY_CONFIGS[enemy.type];
      this.treats += cfg.treats;
      this.totalTreatsEarned += cfg.treats;
      this.toysDefeated += 1;

      if (enemy.type === "crinkle") {
        this.sound.playCrinklePop();
      } else {
        this.sound.playTreatChime();
      }

      this.spawnText(enemy.x, enemy.y - 10, `+${cfg.treats}`, PALETTE.treatGold);
      this.spawnPopParticles(
        enemy.x,
        enemy.y,
        enemy.type === "crinkle"
          ? PALETTE.crinklePink
          : enemy.type === "banana"
            ? PALETTE.bananaYellow
            : enemy.type === "fish"
              ? PALETTE.fishCoral
              : PALETTE.crinkleTeal
      );
    }
  }

  private spawnSwipeSparks(x: number, y: number, color: string): void {
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 34;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        size: 3.2,
        life: 0.22,
        maxLife: 0.22,
        kind: "dot",
      });
    }
  }

  private spawnPopParticles(x: number, y: number, color: string): void {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 35 + Math.random() * 48;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        size: 4,
        life: 0.34,
        maxLife: 0.34,
        kind: "dot",
      });
    }
  }

  private spawnRing(x: number, y: number, maxRadius: number, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      color,
      size: 2.5,
      life: 0.28,
      maxLife: 0.28,
      kind: "ring",
      maxRadius,
    });
  }

  private spawnText(x: number, y: number, text: string, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: -28,
      color,
      size: 12,
      life: 0.72,
      maxLife: 0.72,
      kind: "text",
      text,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private getLeadEnemy(): EnemyEntity | null {
    let lead: EnemyEntity | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - NAP_ZONE.x, e.y - NAP_ZONE.y);
      if (!lead || d < bestDist) {
        lead = e;
        bestDist = d;
      }
    }
    return lead;
  }

  // === Rendering ===

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Stamp baked living room diorama
    if (this.backdropCanvas) {
      ctx.drawImage(this.backdropCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    } else {
      ctx.fillStyle = PALETTE.paperCream;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    // 2. Highlight selected grid spot + live range preview
    if (this.selectedPadId) {
      const pad = PLACEMENT_PADS.find((p) => p.id === this.selectedPadId);
      if (pad) {
        const previewType = this.previewTowerType ?? "tabby";
        const previewRange = TOWER_CONFIGS[previewType].tiers[0].range;
        this.drawRangeRing(ctx, pad.x, pad.y, previewRange, PALETTE.ink);

        const tileW = GRID_CONFIG.cellW - 8;
        const tileH = GRID_CONFIG.cellH - 8;
        ctx.save();
        ctx.strokeStyle = PALETTE.tabbyBody;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(
          pad.x - tileW / 2,
          pad.y - tileH / 2,
          tileW,
          tileH,
          9
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Highlight selected existing tower range ring
    if (this.selectedTowerId) {
      const tower = this.towers.find((t) => t.id === this.selectedTowerId);
      if (tower) {
        const stats = TOWER_CONFIGS[tower.type].tiers[tower.level - 1];
        this.drawRangeRing(ctx, tower.x, tower.y, stats.range, PALETTE.ink);
      }
    }

    // 4. Y-sorted entities (cats & toys)
    const renderItems: Array<{ y: number; draw: () => void }> = [];
    const laserTarget = this.laserActive ? this.laserPos : null;

    for (const tower of this.towers) {
      const stats = TOWER_CONFIGS[tower.type].tiers[tower.level - 1];
      renderItems.push({
        y: tower.y,
        draw: () => {
          const pounceLift =
            tower.type === "black" ? Math.sin(tower.attackAnim * Math.PI) : 0;
          const pounceScale = Math.sin(tower.attackAnim * Math.PI);
          drawCatTower(ctx, {
            type: tower.type,
            x: tower.x,
            y: tower.y,
            level: tower.level,
            time: this.elapsedTime,
            attackProgress: tower.attackAnim,
            facingX: tower.facingX,
            pounceOffset:
              tower.type === "black"
                ? {
                    x: tower.pounceTargetOffset.x * pounceScale,
                    y: tower.pounceTargetOffset.y * pounceScale,
                  }
                : undefined,
            pounceLift,
            laserTarget,
            auraRadius: tower.type === "calico" ? stats.range : undefined,
          });
        },
      });
    }

    for (const enemy of this.enemies) {
      renderItems.push({
        y: enemy.y,
        draw: () => {
          drawToyEnemy(ctx, {
            type: enemy.type,
            x: enemy.x,
            y: enemy.y,
            angle: enemy.angle,
            time: this.elapsedTime,
            hp: enemy.hp,
            maxHp: enemy.maxHp,
            hitFlash: enemy.hitFlash,
            slowed: enemy.slowed,
            hopLift: enemy.hopLift,
            compress: enemy.compressAmt,
            lungeBoost: enemy.lungeBoost,
          });
        },
      });
    }

    renderItems.sort((a, b) => a.y - b.y);
    for (const item of renderItems) {
      item.draw();
    }

    // 5. Rolling marble projectiles (Tuxedo)
    for (const p of this.projectiles) {
      ctx.save();
      ctx.fillStyle = PALETTE.crinkleTeal;
      setMasterInk(ctx, 2.2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.paperWhite;
      ctx.beginPath();
      ctx.arc(p.x - 1.5, p.y - 1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Particles (multiply-blended pops, rings, floating treat popups)
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === "dot") {
        withMultiply(ctx, () => {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      } else if (p.kind === "ring" && p.maxRadius) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.maxRadius * (1 - alpha * 0.65), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === "text" && p.text) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha * 1.4);
        ctx.font = "800 13px ui-rounded, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = PALETTE.paperCream;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
    }

    // 7. Crimson Laser Pointer dot & fading glow trail
    if (this.laserActive && this.laserPos) {
      // Focus radius ring
      ctx.save();
      ctx.strokeStyle = PALETTE.laserCrimson;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.laserPos.x, this.laserPos.y, LASER_FOCUS_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Fading glow trail
      for (const tp of this.laserTrail) {
        const a = Math.max(0, tp.life / 0.25);
        ctx.save();
        ctx.fillStyle = PALETTE.laserCrimson;
        ctx.globalAlpha = a * 0.38;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 4 + a * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Main crimson dot + bright core
      ctx.save();
      ctx.fillStyle = PALETTE.laserGlow;
      ctx.beginPath();
      ctx.arc(this.laserPos.x, this.laserPos.y, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.laserCrimson;
      ctx.beginPath();
      ctx.arc(this.laserPos.x, this.laserPos.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.paperWhite;
      ctx.beginPath();
      ctx.arc(this.laserPos.x, this.laserPos.y, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Subtle repeating Risograph paper grain overlay
    if (this.grainPattern) {
      ctx.save();
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawRangeRing(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string
  ): void {
    ctx.save();
    ctx.fillStyle = PALETTE.inkRange;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // === Throttled HUD Snapshot Emission ===

  private buildSelectedTowerInfo(): SelectedTowerInfo | null {
    if (!this.selectedTowerId) return null;
    const t = this.towers.find((tw) => tw.id === this.selectedTowerId);
    if (!t) return null;
    const cfg = TOWER_CONFIGS[t.type];
    const stats = cfg.tiers[t.level - 1];
    return {
      id: t.id,
      padId: t.padId,
      type: t.type,
      level: t.level,
      x: t.x,
      y: t.y,
      range: stats.range,
      damage: stats.damage,
      cooldown: stats.cooldown,
      splashRadius: stats.splashRadius,
      slowFactor: stats.slowFactor,
      upgradeCost: t.level < 3 ? cfg.upgradeCosts[t.level - 1] : null,
      sellRefund: Math.round(t.totalSpent * SELL_REFUND_RATIO),
    };
  }

  private buildRunSummary(): RunSummary {
    const towerCounts: Record<TowerType, number> = {
      tabby: 0,
      tuxedo: 0,
      calico: 0,
      black: 0,
    };
    for (const t of this.towers) {
      towerCounts[t.type] += 1;
    }
    return {
      waveReached: this.wave,
      victory: this.phase === "victory",
      remainingHp: this.lives,
      treatsEarned: this.totalTreatsEarned,
      toysDefeated: this.toysDefeated,
      towerCounts,
    };
  }

  private emitSnapshot(force: boolean): void {
    const laserRemRounded = Math.ceil(this.laserRemaining * 10) / 10;
    const laserCdRounded = Math.ceil(this.laserCooldownRemaining);
    const autoCdRounded =
      this.autoWaveCountdown !== null ? Math.ceil(this.autoWaveCountdown) : null;

    const key = [
      this.phase,
      this.wave,
      this.waveInProgress ? 1 : 0,
      autoCdRounded,
      this.autoWaveEnabled ? 1 : 0,
      this.treats,
      this.lives,
      this.speedMultiplier,
      this.paused ? 1 : 0,
      this.sound.isMuted() ? 1 : 0,
      this.bestWave,
      this.difficulty,
      this.laserActive ? 1 : 0,
      laserRemRounded,
      laserCdRounded,
      this.selectedPadId ?? "",
      this.previewTowerType ?? "",
      this.selectedTowerId ?? "",
      this.towers.length,
    ].join("|");

    if (!force && key === this.lastSnapshotKey) return;
    this.lastSnapshotKey = key;

    const nextIdx = Math.min(this.wave, TOTAL_WAVES - 1);
    const nextWaveLabel =
      this.wave >= TOTAL_WAVES ? "Final Wave" : WAVE_SCHEDULE[nextIdx].label;

    this.onSnapshot({
      phase: this.phase,
      wave: this.wave,
      totalWaves: TOTAL_WAVES,
      waveInProgress: this.waveInProgress,
      nextWaveLabel,
      autoWaveCountdown: autoCdRounded,
      autoWaveEnabled: this.autoWaveEnabled,
      treats: this.treats,
      lives: this.lives,
      maxLives: this.maxLives,
      speedMultiplier: this.speedMultiplier,
      paused: this.paused,
      muted: this.sound.isMuted(),
      bestWave: this.bestWave,
      difficulty: this.difficulty,
      difficultyLabel: DIFFICULTY_PRESETS[this.difficulty].label,
      laserActive: this.laserActive,
      laserRemaining: laserRemRounded,
      laserCooldownRemaining: laserCdRounded,
      selectedPadId: this.selectedPadId,
      previewTowerType: this.previewTowerType,
      selectedTower: this.buildSelectedTowerInfo(),
      runSummary: this.buildRunSummary(),
    });
  }
}
