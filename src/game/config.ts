export const LOGICAL_WIDTH = 390;
export const LOGICAL_HEIGHT = 700;

export const INITIAL_TREATS = 165;
export const INITIAL_LIVES = 8;
export const TOTAL_WAVES = 10;
export const SELL_REFUND_RATIO = 0.65;

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface DifficultyPreset {
  level: DifficultyLevel;
  label: string;
  startingTreats: number;
  startingLives: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  badgeBg: string;
  badgeText: string;
}

export const DEFAULT_DIFFICULTY: DifficultyLevel = 3;

export const DIFFICULTY_PRESETS: Record<DifficultyLevel, DifficultyPreset> = {
  1: {
    level: 1,
    label: "Cozy Nap",
    startingTreats: 240,
    startingLives: 12,
    enemyHpMult: 0.6,
    enemySpeedMult: 0.55,
    badgeBg: "#88D44E",
    badgeText: "#2B2344",
  },
  2: {
    level: 2,
    label: "Playful",
    startingTreats: 200,
    startingLives: 10,
    enemyHpMult: 0.78,
    enemySpeedMult: 0.7,
    badgeBg: "#1AB5A3",
    badgeText: "#2B2344",
  },
  3: {
    level: 3,
    label: "Fierce",
    startingTreats: 165,
    startingLives: 8,
    enemyHpMult: 0.95,
    enemySpeedMult: 0.82,
    badgeBg: "#E68A4C",
    badgeText: "#2B2344",
  },
  4: {
    level: 4,
    label: "Chaos",
    startingTreats: 140,
    startingLives: 7,
    enemyHpMult: 1.2,
    enemySpeedMult: 0.95,
    badgeBg: "#FF6B4A",
    badgeText: "#FFFDF8",
  },
  5: {
    level: 5,
    label: "Cat-astrophe",
    startingTreats: 120,
    startingLives: 6,
    enemyHpMult: 1.45,
    enemySpeedMult: 1.08,
    badgeBg: "#FF1E2D",
    badgeText: "#FFFDF8",
  },
};

export const LASER_COOLDOWN = 24; // seconds
export const LASER_DURATION = 3.5; // seconds
export const LASER_FOCUS_RADIUS = 56; // logical px
export const LASER_SPEED_BONUS = 1.3; // +30% attack speed

export const AUTO_WAVE_DELAY = 9; // seconds between waves (optional auto-start)

export type TowerType = "tabby" | "tuxedo" | "calico" | "black";
export type EnemyType = "mouse" | "crinkle" | "spring" | "banana" | "fish";

export interface Point {
  x: number;
  y: number;
}

// Center Nap Cushion & Full-Rug Playable Grid
export const RUG_RECT = {
  x: 35,
  y: 112,
  w: 320,
  h: 464,
} as const;

export const GRID_CONFIG = {
  cols: 5,
  rows: 7,
  cellW: 58,
  cellH: 60,
  originX: 50,
  originY: 134,
  centerCol: 2,
  centerRow: 3,
} as const;

export const NAP_ZONE = {
  x:
    GRID_CONFIG.originX +
    GRID_CONFIG.centerCol * GRID_CONFIG.cellW +
    GRID_CONFIG.cellW / 2, // 195
  y:
    GRID_CONFIG.originY +
    GRID_CONFIG.centerRow * GRID_CONFIG.cellH +
    GRID_CONFIG.cellH / 2, // 344
  hitRadius: 28,
} as const;

export interface TowerTierStats {
  damage: number;
  cooldown: number; // 0 for passive
  range: number;
  splashRadius?: number;
  slowFactor?: number; // e.g., 0.35 means 35% slower
}

export interface TowerConfig {
  type: TowerType;
  name: string;
  subtitle: string;
  role: string;
  baseCost: number;
  upgradeCosts: [number, number]; // L1->L2 (75%), L2->L3 (125%)
  tiers: [TowerTierStats, TowerTierStats, TowerTierStats];
  description: string;
}

export const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
  tabby: {
    type: "tabby",
    name: "Tabby",
    subtitle: "Swatter",
    role: "All-Rounder",
    baseCost: 50,
    upgradeCosts: [Math.round(50 * 0.8), Math.round(50 * 1.35)], // 40, 68
    tiers: [
      { damage: 14, cooldown: 0.56, range: 88 },
      { damage: 20, cooldown: 0.49, range: 95 },
      { damage: 28, cooldown: 0.43, range: 102 },
    ],
    description: "Fast single-target paw swipes.",
  },
  tuxedo: {
    type: "tuxedo",
    name: "Tuxedo",
    subtitle: "Pusher",
    role: "AoE Splash",
    baseCost: 80,
    upgradeCosts: [Math.round(80 * 0.8), Math.round(80 * 1.35)], // 64, 108
    tiers: [
      { damage: 17, cooldown: 1.3, range: 98, splashRadius: 40 },
      { damage: 25, cooldown: 1.2, range: 106, splashRadius: 48 },
      { damage: 37, cooldown: 1.1, range: 114, splashRadius: 56 },
    ],
    description: "Bats a rolling marble for splash damage.",
  },
  calico: {
    type: "calico",
    name: "Calico",
    subtitle: "Loaf",
    role: "Slow Aura",
    baseCost: 70,
    upgradeCosts: [Math.round(70 * 0.8), Math.round(70 * 1.35)], // 56, 95
    tiers: [
      { damage: 0, cooldown: 0, range: 92, slowFactor: 0.32 },
      { damage: 0, cooldown: 0, range: 104, slowFactor: 0.39 },
      { damage: 0, cooldown: 0, range: 116, slowFactor: 0.46 },
    ],
    description: "Pulsing loaf aura slows nearby toys.",
  },
  black: {
    type: "black",
    name: "Black Cat",
    subtitle: "Pouncer",
    role: "Sniper",
    baseCost: 110,
    upgradeCosts: [Math.round(110 * 0.8), Math.round(110 * 1.35)], // 88, 149
    tiers: [
      { damage: 52, cooldown: 2.2, range: 150 },
      { damage: 84, cooldown: 1.95, range: 162 },
      { damage: 132, cooldown: 1.7, range: 176 },
    ],
    description: "Long-range pounce targeting highest-HP toys.",
  },
};

export const TOWER_ORDER: TowerType[] = ["tabby", "tuxedo", "calico", "black"];

export interface EnemyConfig {
  type: EnemyType;
  name: string;
  archetype: string;
  maxHp: number;
  speed: number; // logical px/s (tuned for open-field perimeter -> center distance)
  treats: number;
  cushionDamage: number;
  radius: number;
}

export const ENEMY_CONFIGS: Record<EnemyType, EnemyConfig> = {
  mouse: {
    type: "mouse",
    name: "Wind-Up Mouse",
    archetype: "Standard",
    maxHp: 52,
    speed: 32,
    treats: 6,
    cushionDamage: 1,
    radius: 13,
  },
  crinkle: {
    type: "crinkle",
    name: "Crinkle Ball",
    archetype: "Swarm",
    maxHp: 26,
    speed: 48,
    treats: 3,
    cushionDamage: 1,
    radius: 10,
  },
  spring: {
    type: "spring",
    name: "Plastic Spring",
    archetype: "Sprinter",
    maxHp: 48,
    speed: 33,
    treats: 7,
    cushionDamage: 1,
    radius: 12,
  },
  banana: {
    type: "banana",
    name: "Catnip Banana",
    archetype: "Tank",
    maxHp: 290,
    speed: 20,
    treats: 14,
    cushionDamage: 2,
    radius: 17,
  },
  fish: {
    type: "fish",
    name: "Motorized Flopping Fish",
    archetype: "Wave 10 Boss",
    maxHp: 2600,
    speed: 17,
    treats: 100,
    cushionDamage: 6,
    radius: 23,
  },
};

export interface WaveSpawnGroup {
  type: EnemyType;
  count: number;
  interval: number; // seconds between spawns in group
  delayBefore: number; // seconds before group starts
}

export interface WaveDefinition {
  wave: number;
  label: string;
  groups: WaveSpawnGroup[];
}

export const WAVE_SCHEDULE: WaveDefinition[] = [
  {
    wave: 1,
    label: "5 Wind-Up Mice",
    groups: [{ type: "mouse", count: 5, interval: 1.4, delayBefore: 0.35 }],
  },
  {
    wave: 2,
    label: "11 Mice + 8 Crinkles + 2 Springs",
    groups: [
      { type: "mouse", count: 6, interval: 0.82, delayBefore: 0.2 },
      { type: "crinkle", count: 8, interval: 0.22, delayBefore: 0.75 },
      { type: "spring", count: 2, interval: 0.9, delayBefore: 0.75 },
      { type: "mouse", count: 5, interval: 0.7, delayBefore: 0.7 },
    ],
  },
  {
    wave: 3,
    label: "3×8 Crinkles + 12 Mice + 5 Springs + 1 Banana",
    groups: [
      { type: "crinkle", count: 8, interval: 0.17, delayBefore: 0.2 },
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.5 },
      { type: "mouse", count: 6, interval: 0.5, delayBefore: 0.5 },
      { type: "crinkle", count: 8, interval: 0.16, delayBefore: 0.55 },
      { type: "spring", count: 5, interval: 0.68, delayBefore: 0.55 },
      { type: "mouse", count: 6, interval: 0.46, delayBefore: 0.5 },
      { type: "crinkle", count: 8, interval: 0.15, delayBefore: 0.55 },
    ],
  },
  {
    wave: 4,
    label: "12 Springs + 12 Mice + 3 Bananas + 10 Crinkles",
    groups: [
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.2 },
      { type: "spring", count: 6, interval: 0.58, delayBefore: 0.45 },
      { type: "crinkle", count: 10, interval: 0.15, delayBefore: 0.5 },
      { type: "banana", count: 2, interval: 1.15, delayBefore: 0.6 },
      { type: "mouse", count: 6, interval: 0.42, delayBefore: 0.45 },
      { type: "spring", count: 6, interval: 0.52, delayBefore: 0.5 },
      { type: "mouse", count: 6, interval: 0.4, delayBefore: 0.45 },
    ],
  },
  {
    wave: 5,
    label: "5 Bananas + 14 Mice + 3×9 Crinkles + 6 Springs",
    groups: [
      { type: "banana", count: 2, interval: 1.1, delayBefore: 0.2 },
      { type: "crinkle", count: 9, interval: 0.15, delayBefore: 0.45 },
      { type: "spring", count: 6, interval: 0.52, delayBefore: 0.45 },
      { type: "mouse", count: 7, interval: 0.38, delayBefore: 0.45 },
      { type: "banana", count: 3, interval: 1.05, delayBefore: 0.55 },
      { type: "crinkle", count: 18, interval: 0.14, delayBefore: 0.45 },
      { type: "mouse", count: 7, interval: 0.36, delayBefore: 0.45 },
    ],
  },
  {
    wave: 6,
    label: "4×10 Crinkles + 16 Springs + 5 Bananas",
    groups: [
      { type: "crinkle", count: 10, interval: 0.14, delayBefore: 0.2 },
      { type: "banana", count: 2, interval: 1.0, delayBefore: 0.45 },
      { type: "spring", count: 8, interval: 0.48, delayBefore: 0.45 },
      { type: "crinkle", count: 10, interval: 0.13, delayBefore: 0.5 },
      { type: "banana", count: 3, interval: 0.95, delayBefore: 0.5 },
      { type: "spring", count: 8, interval: 0.44, delayBefore: 0.45 },
      { type: "crinkle", count: 20, interval: 0.13, delayBefore: 0.5 },
    ],
  },
  {
    wave: 7,
    label: "8 Bananas + 4×10 Crinkles + 14 Springs",
    groups: [
      { type: "banana", count: 3, interval: 0.95, delayBefore: 0.2 },
      { type: "crinkle", count: 10, interval: 0.13, delayBefore: 0.4 },
      { type: "spring", count: 7, interval: 0.45, delayBefore: 0.45 },
      { type: "banana", count: 3, interval: 0.9, delayBefore: 0.5 },
      { type: "crinkle", count: 10, interval: 0.12, delayBefore: 0.4 },
      { type: "banana", count: 2, interval: 0.9, delayBefore: 0.45 },
      { type: "spring", count: 7, interval: 0.42, delayBefore: 0.4 },
      { type: "crinkle", count: 20, interval: 0.12, delayBefore: 0.4 },
    ],
  },
  {
    wave: 8,
    label: "20 Springs + 8 Bananas + 4×11 Crinkles",
    groups: [
      { type: "banana", count: 3, interval: 0.9, delayBefore: 0.2 },
      { type: "spring", count: 10, interval: 0.42, delayBefore: 0.4 },
      { type: "crinkle", count: 11, interval: 0.12, delayBefore: 0.4 },
      { type: "banana", count: 3, interval: 0.85, delayBefore: 0.45 },
      { type: "spring", count: 10, interval: 0.38, delayBefore: 0.4 },
      { type: "banana", count: 2, interval: 0.85, delayBefore: 0.45 },
      { type: "crinkle", count: 33, interval: 0.11, delayBefore: 0.4 },
    ],
  },
  {
    wave: 9,
    label: "10 Bananas + 22 Springs + 5×11 Crinkles",
    groups: [
      { type: "banana", count: 4, interval: 0.85, delayBefore: 0.2 },
      { type: "crinkle", count: 11, interval: 0.11, delayBefore: 0.35 },
      { type: "spring", count: 11, interval: 0.38, delayBefore: 0.4 },
      { type: "banana", count: 3, interval: 0.8, delayBefore: 0.4 },
      { type: "crinkle", count: 22, interval: 0.11, delayBefore: 0.35 },
      { type: "spring", count: 11, interval: 0.36, delayBefore: 0.4 },
      { type: "banana", count: 3, interval: 0.8, delayBefore: 0.4 },
      { type: "crinkle", count: 22, interval: 0.11, delayBefore: 0.35 },
    ],
  },
  {
    wave: 10,
    label: "BOSS: Flopping Fish + Full Siege",
    groups: [
      { type: "crinkle", count: 14, interval: 0.12, delayBefore: 0.2 },
      { type: "banana", count: 3, interval: 0.85, delayBefore: 0.4 },
      { type: "spring", count: 8, interval: 0.4, delayBefore: 0.4 },
      { type: "fish", count: 1, interval: 1.0, delayBefore: 0.6 },
      { type: "banana", count: 4, interval: 0.85, delayBefore: 0.5 },
      { type: "crinkle", count: 16, interval: 0.11, delayBefore: 0.4 },
      { type: "spring", count: 10, interval: 0.36, delayBefore: 0.4 },
      { type: "banana", count: 3, interval: 0.8, delayBefore: 0.45 },
      { type: "crinkle", count: 16, interval: 0.11, delayBefore: 0.4 },
    ],
  },
];

export function waveClearBonus(wave: number): number {
  return 15 + wave * 4;
}

export function waveEnemyHpMultiplier(wave: number): number {
  return 1 + Math.max(0, wave - 1) * 0.12;
}

export function waveEnemySpeedMultiplier(wave: number): number {
  return 1 + Math.max(0, wave - 1) * 0.025;
}

export interface PadSlot {
  id: string;
  col: number;
  row: number;
  x: number;
  y: number;
  surface: "rug";
}

function buildRugGridPads(): PadSlot[] {
  const pads: PadSlot[] = [];
  for (let row = 0; row < GRID_CONFIG.rows; row++) {
    for (let col = 0; col < GRID_CONFIG.cols; col++) {
      // Reserve center cell for the Sacred Nap Cushion
      if (col === GRID_CONFIG.centerCol && row === GRID_CONFIG.centerRow) {
        continue;
      }
      pads.push({
        id: `pad-${col}-${row}`,
        col,
        row,
        x: GRID_CONFIG.originX + col * GRID_CONFIG.cellW + GRID_CONFIG.cellW / 2,
        y: GRID_CONFIG.originY + row * GRID_CONFIG.cellH + GRID_CONFIG.cellH / 2,
        surface: "rug",
      });
    }
  }
  return pads;
}

// 34 grid spots covering the entire center rug around the Nap Cushion
export const PLACEMENT_PADS: PadSlot[] = buildRugGridPads();

/**
 * Picks a random spawn location outside the rug along any of the 4 living-room edges.
 */
export function samplePerimeterSpawn(): Point {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) {
    // Top edge (above rug, below top HUD)
    return { x: 18 + Math.random() * (LOGICAL_WIDTH - 36), y: 66 };
  }
  if (side === 1) {
    // Bottom edge (below rug, above bottom HUD)
    return { x: 18 + Math.random() * (LOGICAL_WIDTH - 36), y: 626 };
  }
  if (side === 2) {
    // Left edge (outside rug)
    return { x: 8, y: 78 + Math.random() * (614 - 78) };
  }
  // Right edge (outside rug)
  return { x: LOGICAL_WIDTH - 8, y: 78 + Math.random() * (614 - 78) };
}
