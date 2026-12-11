import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PLACEMENT_PADS,
  RAW_PATH_POINTS,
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
  // Deterministic PRNG for consistent riso texture
  let seed = 133742;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < data.length; i += 4) {
    const r = nextRand();
    if (r > 0.56) {
      // Subtle indigo ink speck
      data[i] = 43;
      data[i + 1] = 35;
      data[i + 2] = 68;
      data[i + 3] = Math.floor(8 + nextRand() * 8); // ~3-6% alpha
    } else if (r < 0.18) {
      // Warm cream fiber speck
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

function traceRugPolyline(ctx: CanvasRenderingContext2D): void {
  const pts = RAW_PATH_POINTS;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
}

/**
 * Bakes the static living room diorama once at startup onto an offscreen canvas.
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

  // 2. Floorboards (vertical warm muted planks)
  const plankWidth = 39;
  for (let x = 0; x < LOGICAL_WIDTH; x += plankWidth) {
    ctx.fillStyle = x % (plankWidth * 2) === 0 ? PALETTE.floorboards : PALETTE.paperCream;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x, 0, plankWidth, LOGICAL_HEIGHT);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = PALETTE.floorGrain;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LOGICAL_HEIGHT);
    ctx.stroke();

    // Plank seam joints
    const jointY = ((x * 7) % 210) + 80;
    ctx.beginPath();
    ctx.moveTo(x, jointY);
    ctx.lineTo(x + plankWidth, jointY);
    ctx.moveTo(x, jointY + 290);
    ctx.lineTo(x + plankWidth, jointY + 290);
    ctx.stroke();
  }

  // 3. Living room furniture edges (bookshelf top-right, sofa left/right)
  // Top-right bookshelf ledge
  fillMisregistered(ctx, PALETTE.shelfBase, () =>
    traceRoundedRect(ctx, 148, 66, 224, 58, 12)
  );
  strokeInk(ctx, () => traceRoundedRect(ctx, 148, 66, 224, 58, 12), 2.5);
  // Subtle wood grain lines on shelf
  ctx.save();
  ctx.strokeStyle = PALETTE.padInk;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(160, 82);
  ctx.lineTo(240, 82);
  ctx.moveTo(270, 114);
  ctx.lineTo(356, 114);
  ctx.stroke();
  ctx.restore();

  // Left sofa armrest
  fillMisregistered(ctx, PALETTE.sofaBase, () =>
    traceRoundedRect(ctx, 6, 166, 56, 376, 16)
  );
  strokeInk(ctx, () => traceRoundedRect(ctx, 6, 166, 56, 376, 16), 2.5);
  // Sofa tufting stitches
  ctx.save();
  ctx.strokeStyle = PALETTE.padInk;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(22, 184);
  ctx.lineTo(22, 524);
  ctx.stroke();
  ctx.restore();

  // Right accent sideboard / ottoman edge
  fillMisregistered(ctx, PALETTE.sofaBase, () =>
    traceRoundedRect(ctx, 332, 166, 52, 212, 14)
  );
  strokeInk(ctx, () => traceRoundedRect(ctx, 332, 166, 52, 212, 14), 2.5);

  // 4. Main living room woven rug area
  const rugX = 48;
  const rugY = 122;
  const rugW = 294;
  const rugH = 472;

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
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.55;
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

  // 5. S-curve Toy Track Lane on the rug
  // Track under-fill (misregistered warm cream-sand)
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.strokeStyle = PALETTE.paperCream;
  ctx.lineWidth = 42;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  traceRugPolyline(ctx);
  ctx.stroke();
  ctx.restore();

  // Track subtle edge ink
  ctx.save();
  ctx.strokeStyle = PALETTE.rugBorder;
  ctx.lineWidth = 44;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  traceRugPolyline(ctx);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.paperCream;
  ctx.lineWidth = 36;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  traceRugPolyline(ctx);
  ctx.stroke();

  // Center stitched guide line
  ctx.strokeStyle = PALETTE.padInk;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 8]);
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  traceRugPolyline(ctx);
  ctx.stroke();
  ctx.restore();

  // Direction chevrons subtly printed on the track
  const chevrons = [
    { x: 196, y: 146, angle: 0 },
    { x: 196, y: 266, angle: Math.PI },
    { x: 196, y: 398, angle: 0 },
    { x: 196, y: 552, angle: Math.PI / 2 },
  ];
  ctx.save();
  ctx.strokeStyle = PALETTE.padInk;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const c of chevrons) {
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

  // 6. Placement Pads (13 pads)
  for (const pad of PLACEMENT_PADS) {
    ctx.save();
    // Misregistered soft pad fill
    ctx.fillStyle = PALETTE.paperCream;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(pad.x + 1.5, pad.y + 1.5, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dotted pad ring
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.padInk;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y, 19, 14, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Small paw/plus dot in center
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.padInk;
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. Toy Basket (top spawn at x=96, y=76)
  drawToyBasket(ctx, 96, 76);

  // 8. Sacred Nap Cushion (bottom goal at x=196, y=584)
  drawNapCushion(ctx, 196, 584);

  return canvas;
}

function drawToyBasket(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  drawContactShadow(ctx, x, y + 12, 34, 10, 1.1);

  // Basket body fill
  fillMisregistered(ctx, PALETTE.basketBase, () => {
    ctx.moveTo(x - 30, y - 12);
    ctx.lineTo(x + 30, y - 12);
    ctx.lineTo(x + 23, y + 14);
    ctx.lineTo(x - 23, y + 14);
    ctx.closePath();
  });

  // Woven horizontal stripes (multiply)
  withMultiply(ctx, () => {
    ctx.strokeStyle = PALETTE.rugBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 3);
    ctx.lineTo(x + 26, y - 3);
    ctx.moveTo(x - 23, y + 5);
    ctx.lineTo(x + 23, y + 5);
    ctx.stroke();
  });

  // Basket rim & handles
  strokeInk(ctx, () => {
    ctx.moveTo(x - 30, y - 12);
    ctx.lineTo(x + 30, y - 12);
    ctx.lineTo(x + 23, y + 14);
    ctx.lineTo(x - 23, y + 14);
    ctx.closePath();
    // Rim ellipse
    ctx.moveTo(x + 31, y - 12);
    ctx.ellipse(x, y - 12, 31, 6, 0, 0, Math.PI * 2);
  }, 2.8);

  // Small label badge
  ctx.save();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "700 8px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TOYS", x, y + 6);
  ctx.restore();
}

function drawNapCushion(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  drawContactShadow(ctx, x, y + 16, 46, 13, 1.2);

  // Outer plush pillow fill
  fillMisregistered(ctx, PALETTE.cushionBase, () => {
    ctx.ellipse(x, y, 44, 24, 0, 0, Math.PI * 2);
  });

  // Inner tufted ring (multiply)
  withMultiply(ctx, () => {
    ctx.fillStyle = PALETTE.cushionTrim;
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 1, 29, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Corner tassels
  const tassels = [
    [x - 42, y - 12],
    [x + 42, y - 12],
    [x - 42, y + 12],
    [x + 42, y + 12],
  ];
  for (const [tx, ty] of tassels) {
    fillMisregistered(ctx, PALETTE.calicoMustard, () => {
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
    });
    strokeInk(ctx, () => {
      ctx.arc(tx, ty, 4, 0, Math.PI * 2);
    }, 2);
  }

  // Master outline + center tuft
  strokeInk(ctx, () => {
    ctx.ellipse(x, y, 44, 24, 0, 0, Math.PI * 2);
  }, 3);

  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.ellipse(x, y, 33, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "700 9px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NAP ZONE", x, y + 3);
  ctx.restore();
}
