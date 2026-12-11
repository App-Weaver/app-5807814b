import {
  GRID_CONFIG,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  NAP_ZONE,
  PLACEMENT_PADS,
  RUG_RECT,
} from "./config";
import { PALETTE } from "./palette";

export const RISO_OFFSET_X = 2;
export const RISO_OFFSET_Y = 2;

export function setMasterInk(ctx: CanvasRenderingContext2D, lineWidth = 3): void {
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

export function withMultiply(
  ctx: CanvasRenderingContext2D,
  draw: () => void
): void {
  const prev = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = "multiply";
  try {
    draw();
  } finally {
    ctx.globalCompositeOperation = prev === "multiply" ? "source-over" : prev;
  }
}

export function fillMisregistered(
  ctx: CanvasRenderingContext2D,
  color: string,
  pathFn: () => void,
  useMultiply = false
): void {
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  if (useMultiply) {
    ctx.globalCompositeOperation = "multiply";
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  pathFn();
  ctx.fill();
  ctx.restore();
  if (useMultiply) {
    ctx.globalCompositeOperation = "source-over";
  }
}

export function strokeInk(
  ctx: CanvasRenderingContext2D,
  pathFn: () => void,
  lineWidth = 3
): void {
  ctx.save();
  setMasterInk(ctx, lineWidth);
  ctx.beginPath();
  pathFn();
  ctx.stroke();
  ctx.restore();
}

export function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alphaScale = 1
): void {
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.globalAlpha = 0.18 * alphaScale;
  ctx.beginPath();
  ctx.ellipse(x + 1, y + 2, Math.max(2, rx), Math.max(1.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a 128x128 offscreen paper-grain noise tile (4-6% alpha).
 */
export function createPaperGrainTile(): HTMLCanvasElement {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 133742;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < data.length; i += 4) {
    const r = nextRand();
    if (r > 0.56) {
      data[i] = 43;
      data[i + 1] = 35;
      data[i + 2] = 68;
      data[i + 3] = Math.floor(8 + nextRand() * 8);
    } else if (r < 0.18) {
      data[i] = 255;
      data[i + 1] = 250;
      data[i + 2] = 240;
      data[i + 3] = Math.floor(10 + nextRand() * 6);
    } else {
      data[i + 3] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Bakes the static open-field living room diorama once at startup onto an offscreen canvas.
 * Center Nap Cushion sits in the middle of a full-grid woven rug; toys enter from any outside edge.
 */
export function bakeLivingRoomBackdrop(dpr: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(LOGICAL_WIDTH * dpr);
  canvas.height = Math.round(LOGICAL_HEIGHT * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.scale(dpr, dpr);

  // 1. Paper cream base
  ctx.fillStyle = PALETTE.paperCream;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // 2. Floorboards around the room (open perimeter where runaway toys emerge)
  const plankWidth = 39;
  for (let x = 0; x < LOGICAL_WIDTH; x += plankWidth) {
    ctx.fillStyle = x % (plankWidth * 2) === 0 ? PALETTE.floorboards : PALETTE.paperCream;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(x, 0, plankWidth, LOGICAL_HEIGHT);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = PALETTE.floorGrain;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LOGICAL_HEIGHT);
    ctx.stroke();

    const jointY = ((x * 7) % 210) + 80;
    ctx.beginPath();
    ctx.moveTo(x, jointY);
    ctx.lineTo(x + plankWidth, jointY);
    ctx.moveTo(x, jointY + 290);
    ctx.lineTo(x + plankWidth, jointY + 290);
    ctx.stroke();
  }

  // Subtle inward perimeter entry chevrons along the floorboard edges
  const perimeterChevrons = [
    { x: 195, y: 88, angle: Math.PI / 2 },
    { x: 195, y: 604, angle: -Math.PI / 2 },
    { x: 17, y: 344, angle: 0 },
    { x: 373, y: 344, angle: Math.PI },
  ];
  ctx.save();
  ctx.strokeStyle = PALETTE.padInk;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.7;
  for (const c of perimeterChevrons) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(3, 0);
    ctx.lineTo(-4, 5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3. Main Center Woven Rug
  const { x: rugX, y: rugY, w: rugW, h: rugH } = RUG_RECT;

  // Rug fringe tassels top & bottom
  ctx.save();
  setMasterInk(ctx, 1.8);
  for (let fx = rugX + 10; fx <= rugX + rugW - 10; fx += 12) {
    ctx.beginPath();
    ctx.moveTo(fx, rugY);
    ctx.lineTo(fx, rugY - 9);
    ctx.moveTo(fx, rugY + rugH);
    ctx.lineTo(fx, rugY + rugH + 9);
    ctx.stroke();
  }
  ctx.restore();

  // Rug outer border fill (misregistered)
  fillMisregistered(ctx, PALETTE.rugBorder, () =>
    traceRoundedRect(ctx, rugX, rugY, rugW, rugH, 16)
  );
  // Rug inner cream-beige base
  fillMisregistered(ctx, PALETTE.rugBase, () =>
    traceRoundedRect(ctx, rugX + 10, rugY + 10, rugW - 20, rugH - 20, 10)
  );

  // Multiply-blended woven rug geometric pattern
  withMultiply(ctx, () => {
    ctx.save();
    ctx.beginPath();
    traceRoundedRect(ctx, rugX + 12, rugY + 12, rugW - 24, rugH - 24, 8);
    ctx.clip();

    ctx.strokeStyle = PALETTE.rugBorder;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.48;
    for (let y = rugY + 24; y < rugY + rugH; y += 28) {
      ctx.beginPath();
      for (let x = rugX + 12; x < rugX + rugW; x += 24) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 12, y - 6);
        ctx.lineTo(x + 24, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  });

  // Rug master ink outline
  strokeInk(ctx, () => traceRoundedRect(ctx, rugX, rugY, rugW, rugH, 16), 2.5);

  // 4. Full-Rug Playable Grid (5x7 cells)
  const tileW = GRID_CONFIG.cellW - 8;
  const tileH = GRID_CONFIG.cellH - 8;

  for (const pad of PLACEMENT_PADS) {
    const tx = pad.x - tileW / 2;
    const ty = pad.y - tileH / 2;

    ctx.save();
    // Subtle warm paper tile tint
    ctx.fillStyle = PALETTE.paperCream;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    traceRoundedRect(ctx, tx + 1, ty + 1, tileW, tileH, 9);
    ctx.fill();

    // Dotted grid spot border
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = PALETTE.padInk;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    traceRoundedRect(ctx, tx, ty, tileW, tileH, 9);
    ctx.stroke();

    // Subtle center dot
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.padInk;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. Sacred Nap Cushion in the center of the rug
  drawNapCushion(ctx, NAP_ZONE.x, NAP_ZONE.y);

  return canvas;
}

function drawNapCushion(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  drawContactShadow(ctx, x, y + 14, 34, 11, 1.15);

  // Outer plush pillow fill
  fillMisregistered(ctx, PALETTE.cushionBase, () => {
    ctx.ellipse(x, y, 33, 22, 0, 0, Math.PI * 2);
  });

  // Inner tufted ring (multiply)
  withMultiply(ctx, () => {
    ctx.fillStyle = PALETTE.cushionTrim;
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 1, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Corner tassels
  const tassels = [
    [x - 31, y - 11],
    [x + 31, y - 11],
    [x - 31, y + 11],
    [x + 31, y + 11],
  ];
  for (const [tx, ty] of tassels) {
    fillMisregistered(ctx, PALETTE.calicoMustard, () => {
      ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
    });
    strokeInk(ctx, () => {
      ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
    }, 1.8);
  }

  // Master outline + center tuft
  strokeInk(ctx, () => {
    ctx.ellipse(x, y, 33, 22, 0, 0, Math.PI * 2);
  }, 2.8);

  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 3.5]);
  ctx.beginPath();
  ctx.ellipse(x, y, 24, 15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "800 8px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NAP", x, y - 1);
  ctx.fillText("ZONE", x, y + 8);
  ctx.restore();
}
