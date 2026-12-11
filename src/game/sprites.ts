import { EnemyType, Point, TowerType } from "./config";
import { PALETTE } from "./palette";
import {
  drawContactShadow,
  RISO_OFFSET_X,
  RISO_OFFSET_Y,
  setMasterInk,
  withMultiply,
} from "./risograph";

export interface CatRenderState {
  type: TowerType;
  x: number;
  y: number;
  level: 1 | 2 | 3;
  time: number;
  attackProgress: number; // 0 = idle, 1 -> 0 during attack animation
  facingX: number; // -1 left, 1 right
  pounceOffset?: Point; // used by Black Cat during pounce
  pounceLift?: number; // 0..1 lift height
  laserTarget: Point | null;
  auraRadius?: number; // for Calico Loaf pulsing aura
}

export interface ToyRenderState {
  type: EnemyType;
  x: number;
  y: number;
  angle: number;
  time: number;
  hp: number;
  maxHp: number;
  hitFlash: number; // 0..1
  slowed: boolean;
  hopLift: number; // 0..1 for Plastic Spring hop
  compress: number; // 0..1 for Plastic Spring coil compression
  lungeBoost: number; // 0..1 for Flopping Fish lunge
}

function traceCatBodySilhouette(
  ctx: CanvasRenderingContext2D,
  type: TowerType
): void {
  if (type === "calico") {
    // Cozy loaf silhouette: rounded oval body + tucked head + ears
    ctx.moveTo(-18, 6);
    ctx.quadraticCurveTo(-20, -10, -8, -14);
    // Left ear
    ctx.lineTo(-10, -24);
    ctx.lineTo(-2, -17);
    // Crown
    ctx.quadraticCurveTo(4, -19, 9, -17);
    // Right ear
    ctx.lineTo(15, -24);
    ctx.lineTo(15, -13);
    // Loaf back
    ctx.quadraticCurveTo(22, -6, 20, 7);
    ctx.quadraticCurveTo(18, 14, 0, 14);
    ctx.quadraticCurveTo(-18, 14, -18, 6);
    ctx.closePath();
    return;
  }

  if (type === "black") {
    // Sleek crouched pouncer silhouette
    ctx.moveTo(-15, 11);
    ctx.quadraticCurveTo(-16, -2, -10, -9);
    // Left tall pointed ear
    ctx.lineTo(-12, -25);
    ctx.lineTo(-3, -15);
    // Head top
    ctx.quadraticCurveTo(2, -17, 6, -15);
    // Right tall pointed ear
    ctx.lineTo(13, -25);
    ctx.lineTo(13, -10);
    // Sleek chest & haunch
    ctx.quadraticCurveTo(18, -2, 16, 11);
    ctx.quadraticCurveTo(14, 15, 0, 15);
    ctx.quadraticCurveTo(-14, 15, -15, 11);
    ctx.closePath();
    return;
  }

  // Standard sitting cat (Tabby & Tuxedo)
  ctx.moveTo(-14, 12);
  ctx.quadraticCurveTo(-15, 0, -11, -8);
  // Left ear
  ctx.lineTo(-13, -22);
  ctx.lineTo(-4, -15);
  // Head crown
  ctx.quadraticCurveTo(0, -17, 4, -15);
  // Right ear
  ctx.lineTo(13, -22);
  ctx.lineTo(11, -8);
  // Right body
  ctx.quadraticCurveTo(15, 0, 14, 12);
  ctx.quadraticCurveTo(12, 16, 0, 16);
  ctx.quadraticCurveTo(-12, 16, -14, 12);
  ctx.closePath();
}

export function drawCatTower(
  ctx: CanvasRenderingContext2D,
  cat: CatRenderState
): void {
  const lift = cat.pounceLift ?? 0;
  const px = cat.x + (cat.pounceOffset?.x ?? 0);
  const py = cat.y + (cat.pounceOffset?.y ?? 0) - lift * 22;

  // Calico Loaf pulsing slow aura drawn underneath
  if (cat.type === "calico" && cat.auraRadius) {
    const pulse = (cat.time * 0.7) % 1;
    ctx.save();
    ctx.strokeStyle = PALETTE.calicoCoral;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(cat.x, cat.y, cat.auraRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Expanding dotted pulse ring
    ctx.globalAlpha = (1 - pulse) * 0.35;
    ctx.beginPath();
    ctx.arc(cat.x, cat.y, 18 + pulse * (cat.auraRadius - 18), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Translucent indigo contact shadow (shrinks/fades during Black Cat pounce)
  const shadowScale = 1 - lift * 0.45;
  drawContactShadow(
    ctx,
    px,
    cat.y + 13 + (cat.pounceOffset?.y ?? 0) * 0.2,
    (cat.type === "calico" ? 21 : 17) * shadowScale,
    7 * shadowScale,
    1 - lift * 0.45
  );

  // Puppet squash-and-stretch math
  const breath = Math.sin(cat.time * (cat.type === "calico" ? 2.4 : 3.2) + cat.x) * 0.035;
  const atk = cat.attackProgress;
  let scaleX = 1 - breath;
  let scaleY = 1 + breath;
  let tilt = 0;

  if (atk > 0) {
    const kick = Math.sin(atk * Math.PI);
    scaleX += kick * 0.16;
    scaleY -= kick * 0.12;
    tilt = kick * 0.18 * (cat.facingX >= 0 ? 1 : -1);
  }

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);

  // Curled tail behind silhouette
  const tailWag = Math.sin(cat.time * 4.2 + cat.y) * 3.5;
  ctx.save();
  setMasterInk(ctx, 5.5);
  ctx.beginPath();
  if (cat.type === "calico") {
    ctx.moveTo(16, 8);
    ctx.quadraticCurveTo(26, 4 + tailWag * 0.6, 23, -4 + tailWag);
  } else {
    ctx.moveTo(11, 10);
    ctx.quadraticCurveTo(23, 6 + tailWag, 21, -8 + tailWag * 0.7);
  }
  ctx.stroke();
  ctx.strokeStyle =
    cat.type === "tabby"
      ? PALETTE.tabbyBody
      : cat.type === "tuxedo"
        ? PALETTE.tuxedoBody
        : cat.type === "calico"
          ? PALETTE.calicoMustard
          : PALETTE.blackCatBody;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // === PASS 1: Two-pass silhouette outlining (outer ink stroke first) ===
  ctx.save();
  setMasterInk(ctx, 6); // 6px centered = 3px crisp outer outline around entire silhouette
  ctx.beginPath();
  traceCatBodySilhouette(ctx, cat.type);
  ctx.stroke();
  ctx.restore();

  // === PASS 2: Misregistered (+2, +2) soy-ink body fill ===
  const baseFill =
    cat.type === "tabby"
      ? PALETTE.tabbyBody
      : cat.type === "tuxedo"
        ? PALETTE.tuxedoBody
        : cat.type === "calico"
          ? PALETTE.calicoBase
          : PALETTE.blackCatBody;

  // Crisp silhouette base mask so Pass 1 interior ink stays hidden
  ctx.save();
  ctx.fillStyle = PALETTE.paperCream;
  ctx.beginPath();
  traceCatBodySilhouette(ctx, cat.type);
  ctx.fill();
  ctx.restore();

  // Offset soy-ink fill (+2, +2)
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.fillStyle = baseFill;
  ctx.beginPath();
  traceCatBodySilhouette(ctx, cat.type);
  ctx.fill();
  ctx.restore();

  // Multiply-blended coat markings clipped softly to cat body
  ctx.save();
  ctx.beginPath();
  traceCatBodySilhouette(ctx, cat.type);
  ctx.clip();

  if (cat.type === "tabby") {
    withMultiply(ctx, () => {
      ctx.fillStyle = PALETTE.tabbyStripe;
      // Forehead M-stripes
      ctx.fillRect(-5, -15, 2.5, 6);
      ctx.fillRect(-1, -16, 2.5, 7);
      ctx.fillRect(3, -15, 2.5, 6);
      // Side tabby stripes
      ctx.beginPath();
      ctx.ellipse(-11, 2, 7, 3, 0.2, 0, Math.PI * 2);
      ctx.ellipse(11, 4, 7, 3, -0.2, 0, Math.PI * 2);
      ctx.ellipse(-10, 9, 6, 2.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cat.type === "tuxedo") {
    // Crisp cream tuxedo bib & paws
    ctx.fillStyle = PALETTE.tuxedoBib;
    ctx.beginPath();
    ctx.ellipse(0, 8, 7.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little bow-tie on L2/L3
    if (cat.level >= 2) {
      ctx.fillStyle = PALETTE.calicoCoral;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.lineTo(-5, -2);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.moveTo(0, 1);
      ctx.lineTo(5, -2);
      ctx.lineTo(5, 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cat.type === "calico") {
    withMultiply(ctx, () => {
      // Coral ear/back patch
      ctx.fillStyle = PALETTE.calicoCoral;
      ctx.beginPath();
      ctx.ellipse(-9, -12, 9, 8, -0.3, 0, Math.PI * 2);
      ctx.ellipse(11, 5, 10, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Mustard patch
      ctx.fillStyle = PALETTE.calicoMustard;
      ctx.beginPath();
      ctx.ellipse(9, -10, 8, 7, 0.3, 0, Math.PI * 2);
      ctx.ellipse(-11, 7, 8, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (cat.type === "black") {
    // Subtle plum highlight sheen
    ctx.fillStyle = "rgba(244, 239, 230, 0.12)";
    ctx.beginPath();
    ctx.ellipse(-5, -10, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Re-stroke clean 2.6px outer silhouette for crisp riso print edge
  ctx.save();
  setMasterInk(ctx, 2.8);
  ctx.beginPath();
  traceCatBodySilhouette(ctx, cat.type);
  ctx.stroke();
  ctx.restore();

  // Facial details (eyes, laser-tracking pupils, :3 mouth, whiskers)
  drawCatFace(ctx, cat, px, py);

  // Swiping paw animation for Tabby & Tuxedo
  if ((cat.type === "tabby" || cat.type === "tuxedo") && atk > 0.05) {
    const dir = cat.facingX >= 0 ? 1 : -1;
    const reach = Math.sin(atk * Math.PI) * 14;
    ctx.save();
    ctx.translate(dir * (9 + reach), 2 - reach * 0.25);
    ctx.fillStyle = cat.type === "tuxedo" ? PALETTE.tuxedoBib : PALETTE.tabbyBody;
    setMasterInk(ctx, 2.4);
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Upgrade tier stars / collar dots (L2 = 1 gold pip, L3 = 2 gold pips)
  if (cat.level > 1) {
    const count = cat.level - 1;
    for (let i = 0; i < count; i++) {
      const sx = (i - (count - 1) / 2) * 9;
      const sy = -24;
      ctx.save();
      ctx.fillStyle = PALETTE.treatGold;
      setMasterInk(ctx, 1.8);
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawCatFace(
  ctx: CanvasRenderingContext2D,
  cat: CatRenderState,
  worldX: number,
  worldY: number
): void {
  const eyeY = cat.type === "calico" ? -7 : -6;
  const eyeSpacing = cat.type === "calico" ? 5.5 : 5;
  const isLaser = cat.laserTarget !== null;

  // Periodic natural blink (disabled when laser-tracking!)
  const blinkCycle = (cat.time + cat.x * 0.07) % 4.6;
  const isBlinking = !isLaser && blinkCycle > 4.44;

  // Eye tracking angle via Math.atan2 when laser is active
  let lookX = 0;
  let lookY = 0;
  if (cat.laserTarget) {
    const angle = Math.atan2(
      cat.laserTarget.y - (worldY + eyeY),
      cat.laserTarget.x - worldX
    );
    lookX = Math.cos(angle) * 2.1;
    lookY = Math.sin(angle) * 1.8;
  }

  const eyeCenters = [-eyeSpacing, eyeSpacing];
  for (const ex of eyeCenters) {
    if (isBlinking || (cat.type === "calico" && !isLaser && Math.sin(cat.time * 1.4) > 0.6)) {
      // Cozy closed ^ ^ or - - eyes
      ctx.save();
      ctx.strokeStyle = cat.type === "black" || cat.type === "tuxedo" ? PALETTE.paperCream : PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, eyeY);
      ctx.quadraticCurveTo(ex, eyeY - 2, ex + 2.6, eyeY);
      ctx.stroke();
      ctx.restore();
    } else {
      // Sclera / iris
      const eyeR = isLaser ? 4.0 : 3.2;
      ctx.save();
      ctx.fillStyle =
        cat.type === "black"
          ? PALETTE.blackCatEyes
          : cat.type === "tuxedo"
            ? PALETTE.paperCream
            : PALETTE.paperWhite;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Dilated pupil tracking laser or normal pupil
      const pupilR = isLaser ? 2.7 : 1.7;
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(ex + lookX, eyeY + lookY, pupilR, 0, Math.PI * 2);
      ctx.fill();

      // Tiny specular highlight
      ctx.fillStyle = PALETTE.paperWhite;
      ctx.beginPath();
      ctx.arc(ex + lookX - 0.8, eyeY + lookY - 0.8, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // :3 cat mouth
  const mouthY = eyeY + 5;
  ctx.save();
  ctx.strokeStyle =
    cat.type === "black" || cat.type === "tuxedo" ? PALETTE.paperCream : PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-2, mouthY, 2, 0, Math.PI);
  ctx.arc(2, mouthY, 2, 0, Math.PI);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-10, mouthY - 1);
  ctx.lineTo(-17, mouthY - 2.5);
  ctx.moveTo(-10, mouthY + 1.5);
  ctx.lineTo(-16.5, mouthY + 2.5);
  ctx.moveTo(10, mouthY - 1);
  ctx.lineTo(17, mouthY - 2.5);
  ctx.moveTo(10, mouthY + 1.5);
  ctx.lineTo(16.5, mouthY + 2.5);
  ctx.stroke();
  ctx.restore();
}

export function drawToyEnemy(
  ctx: CanvasRenderingContext2D,
  toy: ToyRenderState
): void {
  const liftY = toy.hopLift * 24;
  const shadowScale = 1 - toy.hopLift * 0.48;
  const baseShadowR =
    toy.type === "fish" ? 22 : toy.type === "banana" ? 16 : toy.type === "crinkle" ? 10 : 12;

  drawContactShadow(
    ctx,
    toy.x,
    toy.y + 8,
    baseShadowR * shadowScale,
    baseShadowR * 0.45 * shadowScale,
    shadowScale
  );

  // Slow aura frost-dot indicator under toy
  if (toy.slowed) {
    ctx.save();
    ctx.strokeStyle = PALETTE.calicoCoral;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(toy.x, toy.y + 8, baseShadowR + 3, baseShadowR * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(toy.x, toy.y - liftY);

  const facingLeft = Math.cos(toy.angle) < -0.15;
  if (facingLeft && toy.type !== "crinkle") {
    ctx.scale(-1, 1);
  }

  switch (toy.type) {
    case "mouse":
      drawWindUpMouse(ctx, toy);
      break;
    case "crinkle":
      drawCrinkleBall(ctx, toy);
      break;
    case "spring":
      drawPlasticSpring(ctx, toy);
      break;
    case "banana":
      drawCatnipBanana(ctx, toy);
      break;
    case "fish":
      drawFloppingFish(ctx, toy);
      break;
  }

  ctx.restore();

  // Compact HP bar only when damaged or for Boss
  if (toy.hp < toy.maxHp || toy.type === "fish") {
    const barW = toy.type === "fish" ? 42 : 24;
    const barH = toy.type === "fish" ? 5 : 3.5;
    const bx = toy.x - barW / 2;
    const by = toy.y - liftY - (toy.type === "fish" ? 28 : 19);
    const ratio = Math.max(0, toy.hp / toy.maxHp);

    ctx.save();
    ctx.fillStyle = PALETTE.paperCream;
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = toy.type === "fish" ? PALETTE.fishCoral : PALETTE.crinklePink;
    ctx.fillRect(bx, by, barW * ratio, barH);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(bx, by, barW, barH);
    ctx.restore();
  }
}

function drawWindUpMouse(ctx: CanvasRenderingContext2D, toy: ToyRenderState): void {
  const bob = Math.sin(toy.time * 11) * 1.4;
  ctx.translate(0, bob);

  const flash = toy.hitFlash > 0.05;
  // Spinning wind-up key on back
  const keySpin = Math.cos(toy.time * 12);
  ctx.save();
  ctx.translate(-3, -10);
  setMasterInk(ctx, 2.2);
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, -3);
  ctx.stroke();
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.mouseKey;
  ctx.beginPath();
  ctx.ellipse(-4 * Math.abs(keySpin), -5, Math.max(1.5, 4.5 * Math.abs(keySpin)), 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(4 * Math.abs(keySpin), -5, Math.max(1.5, 4.5 * Math.abs(keySpin)), 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Tail
  ctx.save();
  setMasterInk(ctx, 2);
  ctx.beginPath();
  ctx.moveTo(-11, 2);
  ctx.quadraticCurveTo(-18, -2 + Math.sin(toy.time * 10) * 3, -20, 4);
  ctx.stroke();
  ctx.restore();

  // Mouse body (misregistered fill + ink outline)
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.mouseBody;
  ctx.beginPath();
  ctx.ellipse(0, 1, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  setMasterInk(ctx, 2.8);
  ctx.beginPath();
  ctx.ellipse(0, 1, 12, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pink round ear
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.mouseEar;
  ctx.beginPath();
  ctx.arc(4, -6, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eye & nose
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(7, -1, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.crinklePink;
  ctx.beginPath();
  ctx.arc(12, 1, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrinkleBall(ctx: CanvasRenderingContext2D, toy: ToyRenderState): void {
  const flash = toy.hitFlash > 0.05;
  ctx.rotate(toy.time * 9);

  // Faceted crinkle star polygon
  const spikes = 7;
  const traceStar = (rOut: number, rIn: number) => {
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // Misregistered Teal & Pink overprint
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.crinkleTeal;
  ctx.beginPath();
  traceStar(11, 6.2);
  ctx.fill();
  ctx.restore();

  if (!flash) {
    withMultiply(ctx, () => {
      ctx.fillStyle = PALETTE.crinklePink;
      ctx.beginPath();
      ctx.arc(-2, -1, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  setMasterInk(ctx, 2.5);
  ctx.beginPath();
  traceStar(11, 6.2);
  ctx.stroke();
}

function drawPlasticSpring(ctx: CanvasRenderingContext2D, toy: ToyRenderState): void {
  const flash = toy.hitFlash > 0.05;
  // Compress horizontally during coil charge, stretch during hop
  const scaleX = 1 - toy.compress * 0.36 + toy.hopLift * 0.25;
  const scaleY = 1 + toy.compress * 0.28 - toy.hopLift * 0.12;
  ctx.scale(scaleX, scaleY);

  const traceCoil = () => {
    const coils = 4;
    const width = 22;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const px = -width / 2 + t * width;
      const py = Math.sin(t * coils * Math.PI * 2) * 7.5;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  };

  // Misregistered Lime & Cobalt coil
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.strokeStyle = flash ? PALETTE.paperWhite : PALETTE.springLime;
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  traceCoil();
  ctx.stroke();
  ctx.restore();

  if (!flash) {
    withMultiply(ctx, () => {
      ctx.strokeStyle = PALETTE.springCobalt;
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      traceCoil();
      ctx.stroke();
    });
  }

  setMasterInk(ctx, 2.2);
  ctx.beginPath();
  traceCoil();
  ctx.stroke();
}

function drawCatnipBanana(ctx: CanvasRenderingContext2D, toy: ToyRenderState): void {
  const flash = toy.hitFlash > 0.05;
  const waddle = Math.sin(toy.time * 4.5) * 0.1;
  ctx.rotate(waddle);

  const traceBanana = () => {
    ctx.moveTo(-16, -6);
    ctx.quadraticCurveTo(0, -14, 16, -4);
    ctx.quadraticCurveTo(18, 4, 11, 10);
    ctx.quadraticCurveTo(0, 4, -12, 10);
    ctx.quadraticCurveTo(-19, 4, -16, -6);
    ctx.closePath();
  };

  // Misregistered plush yellow fill
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.bananaYellow;
  ctx.beginPath();
  traceBanana();
  ctx.fill();
  ctx.restore();

  // Stem tip
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.bananaStem;
  setMasterInk(ctx, 2.2);
  ctx.beginPath();
  ctx.rect(-18, -9, 5, 5);
  ctx.fill();
  ctx.stroke();

  // Master outline
  setMasterInk(ctx, 3);
  ctx.beginPath();
  traceBanana();
  ctx.stroke();

  // Plush stitched seam
  ctx.save();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(-10, -1);
  ctx.quadraticCurveTo(0, -5, 11, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFloppingFish(ctx: CanvasRenderingContext2D, toy: ToyRenderState): void {
  const flash = toy.hitFlash > 0.05;
  // Frantic rocking motion + lunge burst
  const rock = Math.sin(toy.time * (toy.lungeBoost > 0 ? 28 : 15)) * (0.18 + toy.lungeBoost * 0.14);
  ctx.rotate(rock);

  const traceFish = () => {
    // Plush fish body
    ctx.moveTo(22, 0);
    ctx.quadraticCurveTo(12, -16, -8, -11);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-22, 16);
    ctx.lineTo(-8, 11);
    ctx.quadraticCurveTo(12, 16, 22, 0);
    ctx.closePath();
  };

  // Misregistered Coral fill
  ctx.save();
  ctx.translate(RISO_OFFSET_X, RISO_OFFSET_Y);
  ctx.fillStyle = flash ? PALETTE.paperWhite : PALETTE.fishCoral;
  ctx.beginPath();
  traceFish();
  ctx.fill();
  ctx.restore();

  // Multiply fin accent
  if (!flash) {
    withMultiply(ctx, () => {
      ctx.fillStyle = PALETTE.fishFin;
      ctx.beginPath();
      ctx.ellipse(-2, -9, 8, 5, -0.25, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Master outline
  setMasterInk(ctx, 3.2);
  ctx.beginPath();
  traceFish();
  ctx.stroke();

  // Scale arcs
  ctx.save();
  setMasterInk(ctx, 1.8);
  for (let sx = -4; sx <= 6; sx += 5) {
    ctx.beginPath();
    ctx.arc(sx, -2, 3, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx - 2, 4, 3, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  ctx.restore();

  // Wide googly toy eye
  ctx.fillStyle = PALETTE.paperWhite;
  setMasterInk(ctx, 2);
  ctx.beginPath();
  ctx.arc(11, -3, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(12.2, -3, 2, 0, Math.PI * 2);
  ctx.fill();

  // Frantic sweat drops
  const dropPhase = (toy.time * 3.5) % 1;
  ctx.save();
  ctx.fillStyle = PALETTE.crinkleTeal;
  ctx.globalAlpha = 1 - dropPhase;
  ctx.beginPath();
  ctx.arc(16 + dropPhase * 8, -14 - dropPhase * 8, 2.4, 0, Math.PI * 2);
  ctx.arc(-12 - dropPhase * 6, -16 - dropPhase * 7, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
