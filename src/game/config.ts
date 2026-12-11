export const LOGICAL_WIDTH = 390;
export const LOGICAL_HEIGHT = 700;

export const INITIAL_TREATS = 120;
export const INITIAL_LIVES = 10;
export const TOTAL_WAVES = 10;
export const SELL_REFUND_RATIO = 0.7;

export const LASER_COOLDOWN = 20; // seconds
export const LASER_DURATION = 4; // seconds
export const LASER_FOCUS_RADIUS = 60; // logical px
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
    upgradeCosts: [Math.round(50 * 0.75), Math.round(50 * 1.25)], // 38, 63
    tiers: [
      { damage: 14, cooldown: 0.55, range: 104 },
      { damage: 20, cooldown: 0.48, range: 114 },
      { damage: 29, cooldown: 0.41, range: 124 },
    ],
    description: "Fast single-target paw swipes.",
  },
  tuxedo: {
    type: "tuxedo",
    name: "Tuxedo",
    subtitle: "Pusher",
    role: "AoE Splash",
    baseCost: 80,
    upgradeCosts: [Math.round(80 * 0.75), Math.round(80 * 1.25)], // 60, 100
    tiers: [
      { damage: 18, cooldown: 1.25, range: 114, splashRadius: 46 },
      { damage: 27, cooldown: 1.15, range: 124, splashRadius: 56 },
      { damage: 40, cooldown: 1.05, range: 134, splashRadius: 68 },
    ],
    description: "Bats a rolling marble for splash damage.",
  },
  calico: {
    type: "calico",
    name: "Calico",
    subtitle: "Loaf",
    role: "Slow Aura",
    baseCost: 70,
    upgradeCosts: [Math.round(70 * 0.75), Math.round(70 * 1.25)], // 53, 88
    tiers: [
      { damage: 0, cooldown: 0, range: 108, slowFactor: 0.35 },
      { damage: 0, cooldown: 0, range: 122, slowFactor: 0.42 },
      { damage: 0, cooldown: 0, range: 138, slowFactor: 0.5 },
    ],
    description: "Pulsing loaf aura slows nearby toys.",
  },
  black: {
    type: "black",
    name: "Black Cat",
    subtitle: "Pouncer",
    role: "Sniper",
    baseCost: 110,
    upgradeCosts: [Math.round(110 * 0.75), Math.round(110 * 1.25)], // 83, 138
    tiers: [
      { damage: 55, cooldown: 2.1, range: 168 },
      { damage: 88, cooldown: 1.85, range: 182 },
      { damage: 138, cooldown: 1.6, range: 198 },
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
    maxHp: 40,
    speed: 30,
    treats: 8,
    cushionDamage: 1,
    radius: 13,
  },
  crinkle: {
    type: "crinkle",
    name: "Crinkle Ball",
    archetype: "Swarm",
    maxHp: 18,
    speed: 48,
    treats: 4,
    cushionDamage: 1,
    radius: 10,
  },
  spring: {
    type: "spring",
    name: "Plastic Spring",
    archetype: "Sprinter",
    maxHp: 34,
    speed: 32,
    treats: 9,
    cushionDamage: 1,
    radius: 12,
  },
  banana: {
    type: "banana",
    name: "Catnip Banana",
    archetype: "Tank",
    maxHp: 195,
    speed: 20,
    treats: 20,
    cushionDamage: 1,
    radius: 17,
  },
  fish: {
    type: "fish",
    name: "Motorized Flopping Fish",
    archetype: "Wave 10 Boss",
    maxHp: 1450,
    speed: 17,
    treats: 100,
    cushionDamage: 5,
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
    groups: [{ type: "mouse", count: 5, interval: 1.55, delayBefore: 0.4 }],
  },
  {
    wave: 2,
    label: "9 Mice + 5 Crinkle Balls",
    groups: [
      { type: "mouse", count: 5, interval: 1.05, delayBefore: 0.25 },
      { type: "crinkle", count: 5, interval: 0.28, delayBefore: 1.0 },
      { type: "mouse", count: 4, interval: 0.9, delayBefore: 1.0 },
    ],
  },
  {
    wave: 3,
    label: "3×7 Crinkle Packs + 10 Mice + 3 Springs",
    groups: [
      { type: "crinkle", count: 7, interval: 0.2, delayBefore: 0.2 },
      { type: "mouse", count: 5, interval: 0.65, delayBefore: 0.7 },
      { type: "crinkle", count: 7, interval: 0.19, delayBefore: 0.75 },
      { type: "spring", count: 3, interval: 0.85, delayBefore: 0.8 },
      { type: "mouse", count: 5, interval: 0.6, delayBefore: 0.7 },
      { type: "crinkle", count: 7, interval: 0.18, delayBefore: 0.7 },
    ],
  },
  {
    wave: 4,
    label: "10 Springs + 10 Mice + 2 Bananas",
    groups: [
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.2 },
      { type: "mouse", count: 5, interval: 0.55, delayBefore: 0.6 },
      { type: "spring", count: 5, interval: 0.75, delayBefore: 0.7 },
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.9 },
      { type: "spring", count: 5, interval: 0.7, delayBefore: 0.65 },
      { type: "mouse", count: 5, interval: 0.5, delayBefore: 0.6 },
    ],
  },
  {
    wave: 5,
    label: "4 Bananas + 12 Mice + 2×8 Crinkles",
    groups: [
      { type: "banana", count: 2, interval: 1.4, delayBefore: 0.2 },
      { type: "crinkle", count: 8, interval: 0.18, delayBefore: 0.65 },
      { type: "mouse", count: 6, interval: 0.48, delayBefore: 0.6 },
      { type: "banana", count: 2, interval: 1.35, delayBefore: 0.8 },
      { type: "crinkle", count: 8, interval: 0.17, delayBefore: 0.6 },
      { type: "mouse", count: 6, interval: 0.45, delayBefore: 0.55 },
    ],
  },
  {
    wave: 6,
    label: "4×8 Crinkles + 12 Springs + 3 Bananas",
    groups: [
      { type: "crinkle", count: 8, interval: 0.16, delayBefore: 0.2 },
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.6 },
      { type: "spring", count: 6, interval: 0.62, delayBefore: 0.6 },
      { type: "crinkle", count: 8, interval: 0.16, delayBefore: 0.65 },
      { type: "banana", count: 2, interval: 1.3, delayBefore: 0.7 },
      { type: "spring", count: 6, interval: 0.58, delayBefore: 0.55 },
      { type: "crinkle", count: 16, interval: 0.15, delayBefore: 0.65 },
    ],
  },
  {
    wave: 7,
    label: "6 Bananas + 3×9 Crinkles + 10 Springs",
    groups: [
      { type: "banana", count: 2, interval: 1.3, delayBefore: 0.2 },
      { type: "crinkle", count: 9, interval: 0.15, delayBefore: 0.55 },
      { type: "spring", count: 5, interval: 0.58, delayBefore: 0.6 },
      { type: "banana", count: 2, interval: 1.25, delayBefore: 0.65 },
      { type: "crinkle", count: 9, interval: 0.15, delayBefore: 0.55 },
      { type: "banana", count: 2, interval: 1.2, delayBefore: 0.65 },
      { type: "spring", count: 5, interval: 0.54, delayBefore: 0.5 },
      { type: "crinkle", count: 9, interval: 0.14, delayBefore: 0.55 },
    ],
  },
  {
    wave: 8,
    label: "16 Springs + 6 Bananas + 3×9 Crinkles",
    groups: [
      { type: "banana", count: 2, interval: 1.2, delayBefore: 0.2 },
      { type: "spring", count: 8, interval: 0.52, delayBefore: 0.5 },
      { type: "crinkle", count: 9, interval: 0.14, delayBefore: 0.55 },
      { type: "banana", count: 2, interval: 1.15, delayBefore: 0.6 },
      { type: "spring", count: 8, interval: 0.48, delayBefore: 0.5 },
      { type: "banana", count: 2, interval: 1.1, delayBefore: 0.6 },
      { type: "crinkle", count: 18, interval: 0.14, delayBefore: 0.5 },
    ],
  },
  {
    wave: 9,
    label: "8 Bananas + 18 Springs + 4×10 Crinkles",
    groups: [
      { type: "banana", count: 3, interval: 1.1, delayBefore: 0.2 },
      { type: "crinkle", count: 10, interval: 0.14, delayBefore: 0.5 },
      { type: "spring", count: 9, interval: 0.46, delayBefore: 0.5 },
      { type: "banana", count: 3, interval: 1.05, delayBefore: 0.55 },
      { type: "crinkle", count: 10, interval: 0.13, delayBefore: 0.45 },
      { type: "spring", count: 9, interval: 0.44, delayBefore: 0.5 },
      { type: "banana", count: 2, interval: 1.0, delayBefore: 0.5 },
      { type: "crinkle", count: 20, interval: 0.13, delayBefore: 0.45 },
    ],
  },
  {
    wave: 10,
    label: "BOSS: Flopping Fish + Heavy Escort",
    groups: [
      { type: "crinkle", count: 10, interval: 0.15, delayBefore: 0.2 },
      { type: "banana", count: 2, interval: 1.1, delayBefore: 0.6 },
      { type: "spring", count: 6, interval: 0.5, delayBefore: 0.55 },
      { type: "fish", count: 1, interval: 1.0, delayBefore: 0.9 },
      { type: "banana", count: 3, interval: 1.15, delayBefore: 0.7 },
      { type: "crinkle", count: 12, interval: 0.14, delayBefore: 0.6 },
      { type: "spring", count: 6, interval: 0.48, delayBefore: 0.6 },
      { type: "banana", count: 2, interval: 1.0, delayBefore: 0.65 },
      { type: "crinkle", count: 10, interval: 0.13, delayBefore: 0.5 },
    ],
  },
];

export function waveClearBonus(wave: number): number {
  return 20 + wave * 5;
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
