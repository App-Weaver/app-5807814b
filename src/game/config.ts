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
      { damage: 14, cooldown: 0.55, range: 82 },
      { damage: 20, cooldown: 0.48, range: 90 },
      { damage: 29, cooldown: 0.41, range: 98 },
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
      { damage: 18, cooldown: 1.25, range: 95, splashRadius: 42 },
      { damage: 27, cooldown: 1.15, range: 103, splashRadius: 52 },
      { damage: 40, cooldown: 1.05, range: 112, splashRadius: 64 },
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
      { damage: 0, cooldown: 0, range: 88, slowFactor: 0.35 },
      { damage: 0, cooldown: 0, range: 102, slowFactor: 0.42 },
      { damage: 0, cooldown: 0, range: 118, slowFactor: 0.5 },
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
      { damage: 55, cooldown: 2.1, range: 145 },
      { damage: 88, cooldown: 1.85, range: 158 },
      { damage: 138, cooldown: 1.6, range: 172 },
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
  speed: number; // logical px/s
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
    speed: 52,
    treats: 8,
    cushionDamage: 1,
    radius: 13,
  },
  crinkle: {
    type: "crinkle",
    name: "Crinkle Ball",
    archetype: "Swarm",
    maxHp: 18,
    speed: 82,
    treats: 4,
    cushionDamage: 1,
    radius: 10,
  },
  spring: {
    type: "spring",
    name: "Plastic Spring",
    archetype: "Sprinter",
    maxHp: 34,
    speed: 55,
    treats: 9,
    cushionDamage: 1,
    radius: 12,
  },
  banana: {
    type: "banana",
    name: "Catnip Banana",
    archetype: "Tank",
    maxHp: 195,
    speed: 34,
    treats: 20,
    cushionDamage: 1,
    radius: 17,
  },
  fish: {
    type: "fish",
    name: "Motorized Flopping Fish",
    archetype: "Wave 10 Boss",
    maxHp: 1450,
    speed: 28,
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
    groups: [{ type: "mouse", count: 5, interval: 1.45, delayBefore: 0.4 }],
  },
  {
    wave: 2,
    label: "9 Mice + 5 Crinkle Balls",
    groups: [
      { type: "mouse", count: 5, interval: 1.0, delayBefore: 0.25 },
      { type: "crinkle", count: 5, interval: 0.28, delayBefore: 1.0 },
      { type: "mouse", count: 4, interval: 0.85, delayBefore: 1.0 },
    ],
  },
  {
    wave: 3,
    label: "3×7 Crinkle Packs + 10 Mice + 3 Springs",
    groups: [
      { type: "crinkle", count: 7, interval: 0.2, delayBefore: 0.2 },
      { type: "mouse", count: 5, interval: 0.62, delayBefore: 0.7 },
      { type: "crinkle", count: 7, interval: 0.19, delayBefore: 0.75 },
      { type: "spring", count: 3, interval: 0.85, delayBefore: 0.8 },
      { type: "mouse", count: 5, interval: 0.58, delayBefore: 0.7 },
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

// Single-lane S-curve living room rug path from Toy Basket (top) to Nap Cushion (bottom)
// Kept cleanly between HUD top (~64px) and bottom controls (~112px).
export const RAW_PATH_POINTS: Point[] = [
  { x: 96, y: 74 },   // Toy Basket exit
  { x: 96, y: 126 },
  { x: 112, y: 146 },
  { x: 286, y: 146 }, // Upper right turn
  { x: 314, y: 168 },
  { x: 314, y: 242 },
  { x: 286, y: 266 },
  { x: 102, y: 266 }, // Middle left turn
  { x: 74, y: 290 },
  { x: 74, y: 374 },
  { x: 102, y: 398 },
  { x: 286, y: 398 }, // Lower right turn
  { x: 314, y: 422 },
  { x: 314, y: 500 },
  { x: 286, y: 522 },
  { x: 196, y: 522 }, // Approach Nap Cushion
  { x: 196, y: 582 }, // Nap Cushion center
];

export interface PathSegment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  length: number;
  startDist: number;
}

export interface CompiledPath {
  points: Point[];
  segments: PathSegment[];
  totalLength: number;
}

function buildCompiledPath(points: Point[]): CompiledPath {
  const segments: PathSegment[] = [];
  let acc = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    segments.push({
      ax: a.x,
      ay: a.y,
      bx: b.x,
      by: b.y,
      length,
      startDist: acc,
    });
    acc += length;
  }
  return { points, segments, totalLength: acc };
}

export const RUG_PATH: CompiledPath = buildCompiledPath(RAW_PATH_POINTS);

export function samplePath(dist: number): { x: number; y: number; angle: number } {
  const clamped = Math.max(0, Math.min(dist, RUG_PATH.totalLength));
  for (let i = 0; i < RUG_PATH.segments.length; i++) {
    const seg = RUG_PATH.segments[i];
    if (clamped <= seg.startDist + seg.length || i === RUG_PATH.segments.length - 1) {
      const t = seg.length > 0 ? (clamped - seg.startDist) / seg.length : 0;
      return {
        x: seg.ax + (seg.bx - seg.ax) * t,
        y: seg.ay + (seg.by - seg.ay) * t,
        angle: Math.atan2(seg.by - seg.ay, seg.bx - seg.ax),
      };
    }
  }
  const last = RUG_PATH.points[RUG_PATH.points.length - 1];
  return { x: last.x, y: last.y, angle: Math.PI / 2 };
}

export interface PadSlot {
  id: string;
  x: number;
  y: number;
  surface: "rug" | "sofa" | "shelf";
}

// 13 fixed placement pads — all positioned cleanly on the expanded center rug
export const PLACEMENT_PADS: PadSlot[] = [
  // First S-bend & left-upper rug flank
  { id: "pad-1", x: 58, y: 206, surface: "rug" },
  { id: "pad-2", x: 136, y: 206, surface: "rug" },
  { id: "pad-3", x: 204, y: 206, surface: "rug" },
  { id: "pad-4", x: 266, y: 206, surface: "rug" },
  // Second S-bend & right-middle rug flank
  { id: "pad-5", x: 128, y: 332, surface: "rug" },
  { id: "pad-6", x: 204, y: 332, surface: "rug" },
  { id: "pad-7", x: 278, y: 332, surface: "rug" },
  { id: "pad-8", x: 332, y: 332, surface: "rug" },
  // Third S-bend & left-lower rug flank
  { id: "pad-9", x: 64, y: 460, surface: "rug" },
  { id: "pad-10", x: 138, y: 460, surface: "rug" },
  { id: "pad-11", x: 206, y: 460, surface: "rug" },
  { id: "pad-12", x: 266, y: 460, surface: "rug" },
  // Lower-left rug guard near Nap Cushion
  { id: "pad-13", x: 100, y: 548, surface: "rug" },
];
