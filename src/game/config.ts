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
    maxHp: 165,
    speed: 32,
    treats: 20,
    cushionDamage: 1,
    radius: 17,
  },
  fish: {
    type: "fish",
    name: "Motorized Flopping Fish",
    archetype: "Wave 10 Boss",
    maxHp: 950,
    speed: 26,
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
    label: "8 Wind-Up Mice",
    groups: [{ type: "mouse", count: 8, interval: 1.05, delayBefore: 0.3 }],
  },
  {
    wave: 2,
    label: "10 Mice + 5 Crinkle Balls",
    groups: [
      { type: "mouse", count: 6, interval: 0.95, delayBefore: 0.2 },
      { type: "crinkle", count: 5, interval: 0.28, delayBefore: 1.1 },
      { type: "mouse", count: 4, interval: 0.85, delayBefore: 1.2 },
    ],
  },
  {
    wave: 3,
    label: "2×6 Crinkle Packs + 6 Mice",
    groups: [
      { type: "crinkle", count: 6, interval: 0.26, delayBefore: 0.2 },
      { type: "mouse", count: 6, interval: 0.8, delayBefore: 1.0 },
      { type: "crinkle", count: 6, interval: 0.24, delayBefore: 1.1 },
    ],
  },
  {
    wave: 4,
    label: "6 Mice + 5 Plastic Springs",
    groups: [
      { type: "mouse", count: 6, interval: 0.85, delayBefore: 0.2 },
      { type: "spring", count: 5, interval: 1.1, delayBefore: 1.0 },
    ],
  },
  {
    wave: 5,
    label: "2 Catnip Bananas + 8 Mice",
    groups: [
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.3 },
      { type: "mouse", count: 4, interval: 0.75, delayBefore: 0.8 },
      { type: "banana", count: 1, interval: 1.0, delayBefore: 1.2 },
      { type: "mouse", count: 4, interval: 0.72, delayBefore: 0.8 },
    ],
  },
  {
    wave: 6,
    label: "3×6 Crinkle Packs + 6 Springs",
    groups: [
      { type: "crinkle", count: 6, interval: 0.22, delayBefore: 0.2 },
      { type: "spring", count: 3, interval: 0.95, delayBefore: 1.0 },
      { type: "crinkle", count: 6, interval: 0.22, delayBefore: 1.0 },
      { type: "spring", count: 3, interval: 0.9, delayBefore: 0.9 },
      { type: "crinkle", count: 6, interval: 0.2, delayBefore: 1.0 },
    ],
  },
  {
    wave: 7,
    label: "3 Bananas + 2×6 Crinkle Packs",
    groups: [
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.2 },
      { type: "crinkle", count: 6, interval: 0.22, delayBefore: 0.9 },
      { type: "banana", count: 2, interval: 2.2, delayBefore: 1.1 },
      { type: "crinkle", count: 6, interval: 0.2, delayBefore: 1.0 },
    ],
  },
  {
    wave: 8,
    label: "10 Plastic Springs + 3 Bananas",
    groups: [
      { type: "banana", count: 1, interval: 1.0, delayBefore: 0.2 },
      { type: "spring", count: 5, interval: 0.8, delayBefore: 0.7 },
      { type: "banana", count: 2, interval: 2.0, delayBefore: 1.2 },
      { type: "spring", count: 5, interval: 0.72, delayBefore: 0.8 },
    ],
  },
  {
    wave: 9,
    label: "4 Bananas + 10 Springs + 3×7 Crinkles",
    groups: [
      { type: "banana", count: 2, interval: 1.8, delayBefore: 0.2 },
      { type: "crinkle", count: 7, interval: 0.2, delayBefore: 0.8 },
      { type: "spring", count: 5, interval: 0.72, delayBefore: 0.9 },
      { type: "banana", count: 2, interval: 1.7, delayBefore: 1.0 },
      { type: "crinkle", count: 7, interval: 0.2, delayBefore: 0.7 },
      { type: "spring", count: 5, interval: 0.68, delayBefore: 0.8 },
      { type: "crinkle", count: 7, interval: 0.18, delayBefore: 0.8 },
    ],
  },
  {
    wave: 10,
    label: "BOSS: Flopping Fish + Escorts",
    groups: [
      { type: "crinkle", count: 6, interval: 0.22, delayBefore: 0.3 },
      { type: "banana", count: 1, interval: 1.0, delayBefore: 1.1 },
      { type: "fish", count: 1, interval: 1.0, delayBefore: 1.4 },
      { type: "banana", count: 1, interval: 1.0, delayBefore: 1.5 },
      { type: "crinkle", count: 6, interval: 0.2, delayBefore: 1.0 },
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

// 13 fixed placement pads along rug corners, sofa edges, and bookshelf ledges
export const PLACEMENT_PADS: PadSlot[] = [
  // Top shelf & upper rug
  { id: "pad-1", x: 184, y: 100, surface: "shelf" },
  { id: "pad-2", x: 276, y: 100, surface: "shelf" },
  // Inside first S-bend
  { id: "pad-3", x: 146, y: 206, surface: "rug" },
  { id: "pad-4", x: 238, y: 206, surface: "rug" },
  // Left sofa edge
  { id: "pad-5", x: 40, y: 208, surface: "sofa" },
  { id: "pad-6", x: 356, y: 206, surface: "shelf" },
  // Inside second S-bend
  { id: "pad-7", x: 152, y: 332, surface: "rug" },
  { id: "pad-8", x: 242, y: 332, surface: "rug" },
  { id: "pad-9", x: 356, y: 334, surface: "sofa" },
  // Inside third S-bend
  { id: "pad-10", x: 146, y: 460, surface: "rug" },
  { id: "pad-11", x: 238, y: 460, surface: "rug" },
  // Lower flanks near Nap Cushion
  { id: "pad-12", x: 74, y: 492, surface: "sofa" },
  { id: "pad-13", x: 118, y: 562, surface: "rug" },
];
