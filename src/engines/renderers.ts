import { EngineId, StrokePhase } from './catalog';
import {
  DEG_TO_RAD,
  getFlatFourCylinderStates,
  getFourStrokePhase,
  getFourStrokeValveLifts,
  getInline4CylinderStates,
  getRadialCylinderStates,
  getSliderCrankKinematics,
  getTwoStrokePhase,
  getV6CylinderStates,
  getV8CylinderStates,
  getVTwinCylinderStates,
  getWankelHousingPoint,
  getWankelKinematics,
  MultiCylinderState,
  normalizeAngle,
} from './kinematics';
import { ParticlePool } from './particles';

export interface RenderContextState {
  engineId: EngineId;
  angleDeg: number;
  rpm: number;
  showLabels: boolean;
  particles: ParticlePool;
  emitParticles: boolean;
}

const PHASE_COLORS: Record<StrokePhase, { fill: string; stroke: string; text: string }> = {
  intake: {
    fill: 'rgba(56, 189, 248, 0.25)',
    stroke: '#38BDF8',
    text: '#BAE6FD',
  },
  compression: {
    fill: 'rgba(251, 191, 36, 0.25)',
    stroke: '#FBBF24',
    text: '#FDE68A',
  },
  power: {
    fill: 'rgba(249, 115, 22, 0.38)',
    stroke: '#F97316',
    text: '#FED7AA',
  },
  exhaust: {
    fill: 'rgba(244, 63, 94, 0.24)',
    stroke: '#FB7185',
    text: '#FECDD3',
  },
};

export function drawBlueprintBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, 0, width, height);

  const minor = 24;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = (width / 2) % minor; x < width; x += minor) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height / 2) % minor; y < height; y += minor) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  const major = 96;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
  ctx.beginPath();
  for (let x = (width / 2) % major; x < width; x += major) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height / 2) % major; y < height; y += major) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  const grad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.12,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72
  );
  grad.addColorStop(0, 'rgba(30, 41, 59, 0.18)');
  grad.addColorStop(1, 'rgba(5, 8, 14, 0.65)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

/* ============================================================================
 * CAD CUTAWAY, FLOW ARROWS & HARDWARE PRIMITIVES
 * ========================================================================== */

function strokeSectionHatching(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  spacing = 8,
  alpha = 0.12
): void {
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = `rgba(226, 232, 240, ${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const h = maxY - minY;
  for (let x = minX - h; x <= maxX + h; x += spacing) {
    ctx.moveTo(x, minY);
    ctx.lineTo(x + h, maxY);
  }
  ctx.stroke();
  ctx.restore();
}

function drawMachinedWall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | number[] = 3,
  tone: 'aluminum' | 'head' | 'bronze' = 'aluminum'
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  if (tone === 'bronze') {
    g.addColorStop(0, '#9E834E');
    g.addColorStop(0.5, '#786237');
    g.addColorStop(1, '#524224');
  } else if (tone === 'head') {
    g.addColorStop(0, '#64748B');
    g.addColorStop(0.5, '#475569');
    g.addColorStop(1, '#334155');
  } else {
    g.addColorStop(0, '#5B6B82');
    g.addColorStop(0.5, '#435063');
    g.addColorStop(1, '#2E3847');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = tone === 'bronze' ? '#C7AF7A' : '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  strokeSectionHatching(ctx, x, y, x + w, y + h, 7, 0.11);
  ctx.restore();
}

/**
 * Bold glowing directional gas-flow arrow (cyan Intake or coral Exhaust)
 * so viewers immediately see where fresh charge enters and burnt gas exits.
 */
function drawFlowArrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  kind: 'intake' | 'exhaust',
  intensity: number,
  shaftWidth = 8
): void {
  const clamped = Math.max(0.22, Math.min(1, intensity));
  const color = kind === 'intake' ? '#38BDF8' : '#FB7185';
  const glowColor = kind === 'intake' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(244, 63, 94, 0.38)';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer glow halo when active
  if (clamped > 0.45) {
    ctx.strokeStyle = glowColor;
    ctx.globalAlpha = clamped * 0.7;
    ctx.lineWidth = shaftWidth + 7;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }

  // Main directional ribbon shaft
  ctx.globalAlpha = clamped;
  ctx.strokeStyle = color;
  ctx.lineWidth = shaftWidth;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();

  // Sharp arrowhead at tip pointing along final tangent (cx,cy -> x1,y1)
  const angle = Math.atan2(y1 - cy, x1 - cx);
  const headLen = shaftWidth * 1.95;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 + Math.cos(angle) * (headLen * 0.45), y1 + Math.sin(angle) * (headLen * 0.45));
  ctx.lineTo(
    x1 - Math.cos(angle - 0.58) * headLen,
    y1 - Math.sin(angle - 0.58) * headLen
  );
  ctx.lineTo(
    x1 - Math.cos(angle + 0.58) * headLen,
    y1 - Math.sin(angle + 0.58) * headLen
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHexBolt(ctx: CanvasRenderingContext2D, x: number, y: number, r = 4.0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#E2E8F0');
  g.addColorStop(1, '#64748B');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.restore();
}

function drawCalloutTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  accentColor = '#FBBF24',
  align: CanvasTextAlign = 'center',
  target?: { x: number; y: number }
): void {
  ctx.save();
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  const metrics = ctx.measureText(text);
  const padX = 8;
  const h = 20;
  const w = metrics.width + padX * 2;
  let rx = x - w / 2;
  if (align === 'left') rx = x;
  if (align === 'right') rx = x - w;
  const ry = y - h / 2;

  if (target) {
    const startX = target.x < rx ? rx : target.x > rx + w ? rx + w : x;
    const elbowX = startX + (target.x < startX ? -12 : target.x > startX ? 12 : 0);
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(elbowX, y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();

    ctx.globalAlpha = 0.98;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = 'rgba(9, 13, 22, 0.93)';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F1F5F9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + w / 2, y + 0.5);
  ctx.restore();
}

function drawPrecisionGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
  angleRad: number,
  fill: string,
  stroke: string,
  internal = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.beginPath();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.68;
    if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = internal ? 1.2 : 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawSparkArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  intensity: number
): void {
  if (intensity <= 0.05) return;
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 1.5, x, y, 38 * intensity);
  glow.addColorStop(0, `rgba(255, 251, 214, ${0.98 * intensity})`);
  glow.addColorStop(0.35, `rgba(251, 146, 60, ${0.72 * intensity})`);
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 38 * intensity, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, intensity * 1.2)})`;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dirX * 8 + dirY * 3.5, y + dirY * 8 - dirX * 3.5);
  ctx.lineTo(x + dirX * 15 - dirY * 2.5, y + dirY * 15 + dirX * 2.5);
  ctx.lineTo(x + dirX * 22, y + dirY * 22);
  ctx.stroke();
  ctx.restore();
}

function drawSparkPlugBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);

  ctx.fillStyle = '#475569';
  ctx.fillRect(-3.6, -7, 7.2, 7);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1;
  for (let ty = -5; ty <= -1; ty += 2) {
    ctx.beginPath();
    ctx.moveTo(-3.6, ty);
    ctx.lineTo(3.6, ty);
    ctx.stroke();
  }

  const hexGrad = ctx.createLinearGradient(-5.5, 0, 5.5, 0);
  hexGrad.addColorStop(0, '#64748B');
  hexGrad.addColorStop(0.45, '#CBD5E1');
  hexGrad.addColorStop(1, '#475569');
  ctx.fillStyle = hexGrad;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-5.5, -15, 11, 8, 1.5);
  ctx.fill();
  ctx.stroke();

  const cerGrad = ctx.createLinearGradient(-3.5, 0, 3.5, 0);
  cerGrad.addColorStop(0, '#CBD5E1');
  cerGrad.addColorStop(0.5, '#F8FAFC');
  cerGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = cerGrad;
  ctx.beginPath();
  ctx.roundRect(-3.5, -28, 7, 13, 1.5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3.5, -24);
  ctx.lineTo(3.5, -24);
  ctx.moveTo(-3.5, -20.5);
  ctx.lineTo(3.5, -20.5);
  ctx.stroke();

  ctx.fillStyle = '#EAB308';
  ctx.beginPath();
  ctx.arc(0, -29.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-1.2, 0, 2.4, 4.5);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.lineTo(3, 5.5);
  ctx.lineTo(-0.5, 5.5);
  ctx.stroke();

  ctx.restore();
}

function drawMachinedPiston(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  orientation: 'up' | 'left' | 'right' = 'up'
): void {
  ctx.save();
  ctx.translate(x, y);
  if (orientation === 'left') ctx.rotate(-Math.PI / 2);
  else if (orientation === 'right') ctx.rotate(Math.PI / 2);

  const hw = width / 2;
  const grad = ctx.createLinearGradient(-hw, 0, hw, 0);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(0.22, '#94A3B8');
  grad.addColorStop(0.5, '#E2E8F0');
  grad.addColorStop(0.78, '#94A3B8');
  grad.addColorStop(1, '#475569');

  ctx.beginPath();
  ctx.moveTo(-hw, 4);
  ctx.quadraticCurveTo(0, -2.5, hw, 4);
  ctx.lineTo(hw, height);
  ctx.lineTo(hw * 0.72, height);
  ctx.quadraticCurveTo(0, height - 9, -hw * 0.72, height);
  ctx.lineTo(-hw, height);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  const ringOffsets = [7.5, 12.5, 17.5];
  ringOffsets.forEach((ry, idx) => {
    if (ry + 3 > height) return;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-hw, ry - 1.1, width, 2.2);
    ctx.strokeStyle = idx === 2 ? '#F59E0B' : '#E2E8F0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-hw - 0.5, ry);
    ctx.lineTo(hw + 0.5, ry);
    ctx.stroke();
  });

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.arc(0, height * 0.56, Math.min(11, hw * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawIBeamRod(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  beamW = 11,
  bigEndR = 12,
  smallEndR = 8
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);

  const shankGrad = ctx.createLinearGradient(0, -beamW / 2, 0, beamW / 2);
  shankGrad.addColorStop(0, '#64748B');
  shankGrad.addColorStop(0.5, '#CBD5E1');
  shankGrad.addColorStop(1, '#475569');

  ctx.fillStyle = shankGrad;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(smallEndR * 0.5, -beamW * 0.38);
  ctx.lineTo(len - bigEndR * 0.6, -beamW * 0.55);
  ctx.lineTo(len - bigEndR * 0.6, beamW * 0.55);
  ctx.lineTo(smallEndR * 0.5, beamW * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(smallEndR + 4, -beamW * 0.2, Math.max(8, len - smallEndR - bigEndR - 8), beamW * 0.4, 2);
  ctx.fill();

  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(0, 0, smallEndR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(len, 0, bigEndR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderEngineCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderContextState
): void {
  drawBlueprintBackground(ctx, width, height);

  ctx.save();
  const scale = Math.min(width / 640, height / 490);
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);

  switch (state.engineId) {
    case 'wankel':
      drawWankelEngine(ctx, state);
      break;
    case 'four_stroke':
      drawFourStrokeEngine(ctx, state);
      break;
    case 'two_stroke':
      drawTwoStrokeEngine(ctx, state);
      break;
    case 'boxer':
      drawBoxerEngine(ctx, state);
      break;
    case 'radial':
      drawRadialEngine(ctx, state);
      break;
    case 'inline_4':
      drawInline4Engine(ctx, state);
      break;
    case 'v_twin':
      drawVTwinEngine(ctx, state);
      break;
    case 'flat_four':
      drawFlatFourEngine(ctx, state);
      break;
    case 'v6':
      drawVCylinderEngine(ctx, state, 6);
      break;
    case 'v8':
      drawVCylinderEngine(ctx, state, 8);
      break;
  }

  state.particles.draw(ctx);
  ctx.restore();
}

/* ============================================================================
 * 1. WANKEL ROTARY ENGINE
 * ========================================================================== */
function drawWankelEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const R = 114;
  const e = 17.5;
  const kin = getWankelKinematics(state.angleDeg, R, e);

  const baseGrad = ctx.createLinearGradient(-90, 134, 90, 182);
  baseGrad.addColorStop(0, '#1E293B');
  baseGrad.addColorStop(0.5, '#334155');
  baseGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-84, 134, 168, 44, [0, 0, 8, 8]);
  ctx.fill();
  ctx.stroke();
  drawHexBolt(ctx, -68, 164, 4);
  drawHexBolt(ctx, 68, 164, 4);

  const drawManifoldRunner = (
    pts: [number, number, number, number, number, number],
    boreColor: string,
    flangeX: number,
    flangeY: number,
    flangeAngle: number
  ) => {
    const [x0, y0, cx, cy, x1, y1] = pts;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 32;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = boreColor;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    ctx.translate(flangeX, flangeY);
    ctx.rotate(flangeAngle);
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-5, -21, 10, 42, 2);
    ctx.fill();
    ctx.stroke();
    drawHexBolt(ctx, 0, -15, 2.8);
    drawHexBolt(ctx, 0, 15, 2.8);
    ctx.restore();
  };

  drawManifoldRunner([-184, -116, -138, -92, -76, -58], '#0C1829', -178, -113, 0.52);
  drawManifoldRunner([-184, 114, -138, 90, -76, 56], '#181116', -178, 111, -0.52);

  const outerPts: { x: number; y: number }[] = [];
  const innerPts: { x: number; y: number }[] = [];
  const steps = 180;
  for (let i = 0; i < steps; i++) {
    const u = (i / steps) * Math.PI * 2;
    const p = getWankelHousingPoint(u, R, e);
    innerPts.push(p);
    const len = Math.hypot(p.x, p.y);
    const pad = 40;
    outerPts.push({
      x: p.x * ((len + pad) / len),
      y: p.y * ((len + pad) / len),
    });
  }

  ctx.save();
  ctx.beginPath();
  outerPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();

  const housingGrad = ctx.createLinearGradient(-155, -165, 155, 165);
  housingGrad.addColorStop(0, '#9E834E');
  housingGrad.addColorStop(0.35, '#7E673B');
  housingGrad.addColorStop(0.7, '#64512D');
  housingGrad.addColorStop(1, '#4A3B20');
  ctx.fillStyle = housingGrad;
  ctx.fill();
  ctx.strokeStyle = '#C7AF7A';
  ctx.lineWidth = 2;
  ctx.stroke();
  strokeSectionHatching(ctx, -175, -180, 175, 180, 8, 0.13);
  ctx.restore();

  const boltAngles = [0.0, 0.72, 1.57, 2.42, 3.14, 3.86, 4.71, 5.56];
  for (const ba of boltAngles) {
    const p = getWankelHousingPoint(ba, R, e);
    const len = Math.hypot(p.x, p.y);
    drawHexBolt(ctx, p.x * ((len + 32) / len), p.y * ((len + 32) / len), 3.6);
  }

  const jacketArcs: [number, number][] = [
    [0.14, 0.56],
    [0.86, 1.24],
    [1.88, 2.28],
    [2.58, 3.0],
    [3.28, 3.7],
    [4.42, 4.82],
    [5.64, 6.08],
  ];
  for (const [a0, a1] of jacketArcs) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const u = a0 + (s / 12) * (a1 - a0);
      const hp = getWankelHousingPoint(u, R, e);
      const l = Math.hypot(hp.x, hp.y);
      const px = hp.x * ((l + 19) / l);
      const py = hp.y * ((l + 19) / l);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#4B3C22';
    ctx.lineWidth = 15;
    ctx.stroke();
    ctx.strokeStyle = '#0B1220';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  innerPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0C1829';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(-124, -84);
  ctx.quadraticCurveTo(-102, -72, -74, -56);
  ctx.stroke();

  ctx.strokeStyle = '#181116';
  ctx.beginPath();
  ctx.moveTo(-124, 82);
  ctx.quadraticCurveTo(-102, 70, -74, 54);
  ctx.stroke();
  ctx.restore();

  // Prominent directional Intake IN & Exhaust OUT flow arrows
  const hasIntake = kin.chambers.some((c) => c.phase === 'intake');
  const hasExhaust = kin.chambers.some((c) => c.phase === 'exhaust');
  drawFlowArrow(ctx, -214, -132, -162, -104, -114, -78, 'intake', hasIntake ? 0.95 : 0.45, 7);
  drawFlowArrow(ctx, -114, 78, -164, 104, -220, 134, 'exhaust', hasExhaust ? 0.98 : 0.48, 7.5);

  for (let k = 0; k < 3; k++) {
    const aStart = kin.apexes[k].u;
    const aEnd = aStart + (Math.PI * 2) / 3;
    const chamber = kin.chambers[k];
    const pColor = PHASE_COLORS[chamber.phase];

    ctx.beginPath();
    const arcSteps = 28;
    for (let s = 0; s <= arcSteps; s++) {
      const u = aStart + (s / arcSteps) * (aEnd - aStart);
      const hp = getWankelHousingPoint(u, R, e);
      if (s === 0) ctx.moveTo(hp.x, hp.y);
      else ctx.lineTo(hp.x, hp.y);
    }
    const currApex = kin.apexes[k];
    const midFlankAngle = aStart + Math.PI / 3;
    const flankCtrlR = R * 0.68;
    const ctrlX = kin.center.x + Math.sin(midFlankAngle) * flankCtrlR;
    const ctrlY = kin.center.y - Math.cos(midFlankAngle) * flankCtrlR;
    ctx.quadraticCurveTo(ctrlX, ctrlY, currApex.x, currApex.y);
    ctx.closePath();
    ctx.fillStyle = pColor.fill;
    ctx.fill();

    if (state.emitParticles && Math.random() < Math.min(0.95, 0.25 + state.rpm / 6500)) {
      const midPt = getWankelHousingPoint(midFlankAngle, R, e);
      const cx = (midPt.x + ctrlX) * 0.5;
      const cy = (midPt.y + ctrlY) * 0.5;
      if (chamber.phase === 'intake') {
        state.particles.emit(-152, -98 + (Math.random() - 0.5) * 8, 98, 52, 'intake', 2.3, 0.55);
      } else if (chamber.phase === 'power') {
        state.particles.emit(cx + (Math.random() - 0.5) * 18, cy + (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 52, 42 + Math.random() * 40, 'spark', 2.5, 0.36);
      } else if (chamber.phase === 'exhaust') {
        state.particles.emit(-92, 63 + (Math.random() - 0.5) * 8, -112, 62, 'exhaust', 2.8, 0.58);
      }
    }

    if (state.showLabels) {
      const lp = getWankelHousingPoint(midFlankAngle, R, e);
      const lx = lp.x * 0.76 + ctrlX * 0.24;
      const ly = lp.y * 0.76 + ctrlY * 0.24;
      ctx.save();
      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pColor.text;
      ctx.fillText(chamber.phase.toUpperCase(), lx, ly);
      ctx.restore();
    }
  }

  drawSparkPlugBody(ctx, 114, -18, -Math.PI / 2);
  drawSparkPlugBody(ctx, 114, 18, -Math.PI / 2);
  const sparkChamber = kin.chambers.find((c) => {
    const d = Math.abs(normalizeAngle(c.midDeg - 95 + 180, 360) - 180);
    return d < 18;
  });
  if (sparkChamber) {
    const d = Math.abs(normalizeAngle(sparkChamber.midDeg - 95 + 180, 360) - 180);
    const intensity = 1 - d / 18;
    drawSparkArc(ctx, 97, -18, -1, 0, intensity);
    drawSparkArc(ctx, 97, 18, -1, 0, intensity * 0.9);
  }

  ctx.save();
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const curr = kin.apexes[k];
    const next = kin.apexes[(k + 1) % 3];
    const midAngle = curr.u + Math.PI / 3;
    const ctrlR = R * 0.78;
    const cx = kin.center.x + Math.sin(midAngle) * ctrlR;
    const cy = kin.center.y - Math.cos(midAngle) * ctrlR;
    if (k === 0) ctx.moveTo(curr.x, curr.y);
    ctx.quadraticCurveTo(cx, cy, next.x, next.y);
  }
  ctx.closePath();

  const rotorGrad = ctx.createRadialGradient(
    kin.center.x - 18,
    kin.center.y - 18,
    10,
    kin.center.x,
    kin.center.y,
    R * 1.05
  );
  rotorGrad.addColorStop(0, '#E2E8F0');
  rotorGrad.addColorStop(0.45, '#94A3B8');
  rotorGrad.addColorStop(0.85, '#64748B');
  rotorGrad.addColorStop(1, '#475569');
  ctx.fillStyle = rotorGrad;
  ctx.fill();
  ctx.strokeStyle = '#F1F5F9';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  for (let k = 0; k < 3; k++) {
    const midAngle = kin.rotorAngleRad + (k * 2 * Math.PI) / 3 + Math.PI / 3;
    const rx = kin.center.x + Math.sin(midAngle) * (R * 0.48);
    const ry = kin.center.y - Math.cos(midAngle) * (R * 0.48);
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(midAngle);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-22, -5.5, 44, 11, 5.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = k === 0 ? '#38BDF8' : k === 1 ? '#FB7185' : '#FBBF24';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(kin.center.x, kin.center.y, 44, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  for (const apex of kin.apexes) {
    const aAngle = Math.atan2(apex.y - kin.center.y, apex.x - kin.center.x);
    ctx.save();
    ctx.translate(apex.x, apex.y);
    ctx.rotate(aAngle);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-6.5, -3.2, 9, 6.4, 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(-4.5, -2.1, 6.5, 4.2, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(kin.center.x, kin.center.y, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawPrecisionGear(
    ctx,
    kin.center.x,
    kin.center.y,
    36,
    30,
    24,
    kin.rotorAngleRad,
    'rgba(100, 116, 139, 0.42)',
    '#94A3B8',
    true
  );
  ctx.restore();

  drawPrecisionGear(ctx, 0, 0, 21, 16, 16, 0, '#475569', '#CBD5E1');

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  const shaftGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 12.5);
  shaftGrad.addColorStop(0, '#F1F5F9');
  shaftGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = shaftGrad;
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.sin(kin.shaftAngleRad) * 9.5, -Math.cos(kin.shaftAngleRad) * 9.5);
  ctx.stroke();
  ctx.restore();

  if (state.showLabels) {
    drawCalloutTag(ctx, -196, -158, 'INTAKE PORT', '#38BDF8', 'center', { x: -158, y: -110 });
    drawCalloutTag(ctx, -196, 66, 'EXHAUST OUT', '#FB7185', 'center', { x: -162, y: 108 });
    drawCalloutTag(ctx, 206, -34, 'LEADING PLUG', '#FBBF24', 'center', { x: 140, y: -18 });
    drawCalloutTag(ctx, 206, 34, 'TRAILING PLUG', '#FBBF24', 'center', { x: 140, y: 18 });
    drawCalloutTag(ctx, 0, 196, 'ECCENTRIC SHAFT (3× ROTOR)', '#94A3B8');
  }
}

/* ============================================================================
 * 2. 4-STROKE INLINE PISTON ENGINE (Cool Machined Aluminum + Prominent Flow)
 * ========================================================================== */
function drawFourStrokeEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const phase = getFourStrokePhase(norm);
  const { intakeLift, exhaustLift } = getFourStrokeValveLifts(norm);
  const r = 38;
  const L = 114;
  const kin = getSliderCrankKinematics(norm, r, L);

  const crankCenterY = 122;
  const wristPinY = crankCenterY - kin.pistonDistance;
  const crankPinX = kin.crankX;
  const crankPinY = crankCenterY + kin.crankY;
  const boreHalfW = 58;
  const deckY = crankCenterY - (L + r) - 44;

  // Air-cooled/machined barrel exterior ribs + hatched cast aluminum walls
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.2;
  for (let fy = deckY - 12; fy < crankCenterY - 48; fy += 10) {
    ctx.beginPath();
    ctx.moveTo(-boreHalfW - 44, fy);
    ctx.lineTo(-boreHalfW - 34, fy);
    ctx.moveTo(boreHalfW + 34, fy);
    ctx.lineTo(boreHalfW + 44, fy);
    ctx.stroke();
  }

  drawMachinedWall(ctx, -boreHalfW - 34, deckY - 22, 34, crankCenterY - deckY + 42, 3, 'aluminum');
  drawMachinedWall(ctx, boreHalfW, deckY - 22, 34, crankCenterY - deckY + 42, 3, 'aluminum');

  // Coolant passages inside block walls
  for (const jx of [-boreHalfW - 23, boreHalfW + 11]) {
    ctx.fillStyle = '#09111E';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(jx, deckY + 6, 12, 108, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Extended left Intake & right Exhaust manifold flanges
  const drawPortPipe = (dir: -1 | 1, boreColor: string) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(dir * 160, deckY - 46);
    ctx.quadraticCurveTo(dir * 96, deckY - 44, dir * 28, deckY - 12);
    ctx.stroke();
    ctx.strokeStyle = boreColor;
    ctx.lineWidth = 19;
    ctx.beginPath();
    ctx.moveTo(dir * 160, deckY - 46);
    ctx.quadraticCurveTo(dir * 96, deckY - 44, dir * 28, deckY - 12);
    ctx.stroke();
    // Flange rim
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(dir * 160 - 4, deckY - 64, 8, 36, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawMachinedWall(ctx, -boreHalfW - 34, deckY - 64, (boreHalfW + 34) * 2, 42, [6, 6, 0, 0], 'head');
  drawPortPipe(-1, '#0C1829');
  drawPortPipe(1, '#191117');
  drawHexBolt(ctx, -boreHalfW - 18, deckY - 46, 3.5);
  drawHexBolt(ctx, boreHalfW + 18, deckY - 46, 3.5);

  // Bold glowing Intake IN & Exhaust OUT flow arrows (honoring reference cutaway)
  drawFlowArrow(
    ctx,
    -204,
    deckY - 48,
    -116,
    deckY - 46,
    -52,
    deckY - 22,
    'intake',
    phase === 'intake' ? 0.98 : 0.35,
    8
  );
  drawFlowArrow(
    ctx,
    52,
    deckY - 22,
    116,
    deckY - 46,
    208,
    deckY - 48,
    'exhaust',
    phase === 'exhaust' ? 0.98 : 0.38,
    8
  );

  // Crankcase bowl
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 74, 0, Math.PI * 2);
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Honed cylinder bore & active stroke glow
  const pistonCrownY = wristPinY - 24;
  ctx.fillStyle = '#090E17';
  ctx.fillRect(-boreHalfW, deckY, boreHalfW * 2, crankCenterY - deckY);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-boreHalfW, deckY);
  ctx.lineTo(-boreHalfW, crankCenterY - 20);
  ctx.moveTo(boreHalfW, deckY);
  ctx.lineTo(boreHalfW, crankCenterY - 20);
  ctx.stroke();

  const pColor = PHASE_COLORS[phase];
  ctx.fillStyle = pColor.fill;
  ctx.fillRect(-boreHalfW + 1, deckY, boreHalfW * 2 - 2, Math.max(4, pistonCrownY - deckY));

  if (state.emitParticles && Math.random() < Math.min(0.95, 0.25 + state.rpm / 6500)) {
    if (phase === 'intake') {
      state.particles.emit(-148, deckY - 46, 128, 36 + Math.random() * 18, 'intake', 2.4, 0.52);
    } else if (phase === 'power' && norm < 460) {
      state.particles.emit(
        (Math.random() - 0.5) * 70,
        deckY + 12 + Math.random() * Math.max(8, pistonCrownY - deckY - 14),
        (Math.random() - 0.5) * 60,
        48 + Math.random() * 40,
        'spark',
        2.7,
        0.35
      );
    } else if (phase === 'exhaust') {
      state.particles.emit(46, deckY - 24, 155, -24 + (Math.random() - 0.5) * 14, 'exhaust', 2.9, 0.56);
    }
  }

  // Valves + helical springs
  const drawValveWithSpring = (vx: number, lift: number, tint: string) => {
    const drop = lift * 14;
    ctx.save();
    ctx.fillStyle = '#927848';
    ctx.fillRect(vx - 4, deckY - 48, 8, 22);

    const springTop = deckY - 72 + drop;
    const springBot = deckY - 48;
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    const coils = 5;
    for (let c = 0; c < coils; c++) {
      const yA = springTop + (c / coils) * (springBot - springTop);
      const yB = springTop + ((c + 0.5) / coils) * (springBot - springTop);
      const yC = springTop + ((c + 1) / coils) * (springBot - springTop);
      ctx.beginPath();
      ctx.moveTo(vx - 8, yA);
      ctx.lineTo(vx + 8, yB);
      ctx.lineTo(vx - 8, yC);
      ctx.stroke();
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(vx - 9, springTop - 3, 18, 4);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(vx, springTop);
    ctx.lineTo(vx, deckY + drop);
    ctx.stroke();

    ctx.fillStyle = tint;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(vx - 15, deckY + drop + 2.5);
    ctx.lineTo(vx + 15, deckY + drop + 2.5);
    ctx.lineTo(vx + 7, deckY - 3 + drop);
    ctx.lineTo(vx - 7, deckY - 3 + drop);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawValveWithSpring(-26, intakeLift, intakeLift > 0.05 ? '#38BDF8' : '#CBD5E1');
  drawValveWithSpring(26, exhaustLift, exhaustLift > 0.05 ? '#FB7185' : '#CBD5E1');

  const drawCamLobe = (cx: number, cy: number, camAngleRad: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(camAngleRad);
    const cg = ctx.createRadialGradient(-2, -2, 2, 0, 0, 18);
    cg.addColorStop(0, '#CBD5E1');
    cg.addColorStop(1, '#475569');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI * 0.25, Math.PI * 1.75);
    ctx.lineTo(18.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const camRad = norm * 0.5 * DEG_TO_RAD;
  drawCamLobe(-26, deckY - 82, camRad + Math.PI * 0.25);
  drawCamLobe(26, deckY - 82, camRad - Math.PI * 0.75);

  drawSparkPlugBody(ctx, 0, deckY - 2, Math.PI);
  const sparkDist = Math.abs(norm - 360);
  if (sparkDist < 22) {
    drawSparkArc(ctx, 0, deckY + 4, 0, 1, 1 - sparkDist / 22);
  }

  drawMachinedPiston(ctx, 0, pistonCrownY, (boreHalfW - 2.5) * 2, 50, 'up');
  drawIBeamRod(ctx, 0, wristPinY, crankPinX, crankPinY, 12, 13, 8.5);

  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, wristPinY, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, crankCenterY);
  ctx.rotate(norm * DEG_TO_RAD);
  const cwGrad = ctx.createRadialGradient(0, 12, 6, 0, 0, 50);
  cwGrad.addColorStop(0, '#64748B');
  cwGrad.addColorStop(1, '#334155');
  ctx.fillStyle = cwGrad;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 49, 0.36, Math.PI - 0.36);
  ctx.lineTo(-10, -43);
  ctx.lineTo(10, -43);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8, 0, Math.PI * 2);
  ctx.fill();

  if (state.showLabels) {
    drawCalloutTag(ctx, -172, deckY - 84, 'INTAKE VALVE', '#38BDF8', 'center', { x: -34, y: deckY - 62 });
    drawCalloutTag(ctx, 172, deckY - 84, 'EXHAUST OUT', '#FB7185', 'center', { x: 162, y: deckY - 46 });
    drawCalloutTag(ctx, 0, deckY - 108, '2:1 DOHC CAMSHAFT', '#FBBF24');
    drawCalloutTag(ctx, -148, crankCenterY, 'CRANKSHAFT', '#F59E0B', 'center', { x: -48, y: crankCenterY });
  }
}

/* ============================================================================
 * 3. 2-STROKE SCAVENGED ENGINE (Curved Scavenging + Exhaust Pipe)
 * ========================================================================== */
function drawTwoStrokeEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 360);
  const phase = getTwoStrokePhase(norm);
  const r = 40;
  const L = 122;
  const kin = getSliderCrankKinematics(norm, r, L);

  const crankCenterY = 98;
  const wristPinY = crankCenterY - kin.pistonDistance;
  const pistonCrownY = wristPinY - 22;
  const pistonSkirtY = wristPinY + 26;
  const crankPinX = kin.crankX;
  const crankPinY = crankCenterY + kin.crankY;
  const boreHalfW = 54;
  const deckY = crankCenterY - (L + r) - 36;

  const exhaustPortTop = crankCenterY - (L - r) - 4;
  const transferPortTop = exhaustPortTop + 14;

  // Pressurized crankcase
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 74, 0, Math.PI * 2);
  ctx.fillStyle = '#0C121D';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const crankcaseAlpha = norm > 10 && norm < 180 ? 0.28 : 0.14;
  ctx.fillStyle = `rgba(56, 189, 248, ${crankcaseAlpha})`;
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 67, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.4;
  for (let fy = deckY - 12; fy < exhaustPortTop - 6; fy += 9) {
    ctx.beginPath();
    ctx.moveTo(-boreHalfW - 46, fy);
    ctx.lineTo(-boreHalfW - 34, fy);
    ctx.moveTo(boreHalfW + 34, fy);
    ctx.lineTo(boreHalfW + 46, fy);
    ctx.stroke();
  }

  drawMachinedWall(ctx, -boreHalfW - 36, deckY - 24, 36, crankCenterY - deckY - 10, 3, 'aluminum');
  drawMachinedWall(ctx, boreHalfW, deckY - 24, 36, crankCenterY - deckY - 10, 3, 'aluminum');
  drawMachinedWall(ctx, -boreHalfW - 36, deckY - 48, (boreHalfW + 36) * 2, 26, [6, 6, 0, 0], 'head');
  drawHexBolt(ctx, -boreHalfW - 22, deckY - 36, 3.3);
  drawHexBolt(ctx, boreHalfW + 22, deckY - 36, 3.3);

  // Curved transfer channel from crankcase into cylinder
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0C1829';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(-boreHalfW - 18, crankCenterY - 38);
  ctx.quadraticCurveTo(-boreHalfW - 22, transferPortTop + 14, -boreHalfW + 2, transferPortTop + 10);
  ctx.stroke();
  ctx.restore();

  // Exhaust port & flared pipe on right
  ctx.fillStyle = '#475569';
  ctx.fillRect(boreHalfW - 2, exhaustPortTop - 4, 84, 34);
  ctx.fillStyle = '#191117';
  ctx.fillRect(boreHalfW - 2, exhaustPortTop, 84, 26);
  ctx.fillStyle = '#64748B';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.fillRect(boreHalfW + 76, exhaustPortTop - 6, 7, 38);
  ctx.strokeRect(boreHalfW + 76, exhaustPortTop - 6, 7, 38);

  // Reed intake tract
  ctx.fillStyle = '#475569';
  ctx.fillRect(-140, crankCenterY - 18, 72, 36);
  ctx.fillStyle = '#0C1829';
  ctx.fillRect(-140, crankCenterY - 13, 72, 26);
  const reedOpen = norm > 185 && norm < 345 ? 1 : 0;
  ctx.save();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-72, crankCenterY - 10);
  ctx.lineTo(-72 + reedOpen * 13, crankCenterY - 2);
  ctx.moveTo(-72, crankCenterY + 10);
  ctx.lineTo(-72 + reedOpen * 13, crankCenterY + 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#090E17';
  ctx.fillRect(-boreHalfW, deckY - 2, boreHalfW * 2, crankCenterY - deckY);
  const pColor = PHASE_COLORS[phase];
  ctx.fillStyle = pColor.fill;
  ctx.fillRect(-boreHalfW, deckY - 2, boreHalfW * 2, Math.max(4, pistonCrownY - deckY));

  const transferUncovered = pistonCrownY > transferPortTop - 2;
  const exhaustUncovered = pistonCrownY > exhaustPortTop - 2;

  // Prominent curved flow arrows: Reed Intake -> Transfer Scavenge -> Exhaust Exit
  drawFlowArrow(ctx, -184, crankCenterY, -135, crankCenterY, -82, crankCenterY, 'intake', reedOpen ? 0.96 : 0.35, 7);
  drawFlowArrow(
    ctx,
    -boreHalfW - 18,
    crankCenterY - 32,
    -boreHalfW - 20,
    transferPortTop + 12,
    -18,
    transferPortTop - 16,
    'intake',
    transferUncovered ? 0.98 : 0.35,
    6.5
  );
  drawFlowArrow(
    ctx,
    boreHalfW + 12,
    exhaustPortTop + 13,
    boreHalfW + 84,
    exhaustPortTop + 13,
    boreHalfW + 150,
    exhaustPortTop + 13,
    'exhaust',
    exhaustUncovered ? 0.98 : 0.42,
    8
  );

  if (state.emitParticles && Math.random() < Math.min(0.95, 0.25 + state.rpm / 6500)) {
    if (reedOpen) {
      state.particles.emit(-125, crankCenterY, 95, (Math.random() - 0.5) * 24, 'intake', 2.4, 0.5);
    }
    if (transferUncovered) {
      state.particles.emit(-boreHalfW - 6, transferPortTop + 10, 75, -80, 'intake', 2.4, 0.44);
    }
    if (exhaustUncovered) {
      state.particles.emit(boreHalfW + 12, exhaustPortTop + 13, 135, (Math.random() - 0.5) * 18, 'exhaust', 2.8, 0.54);
    }
    if (phase === 'power' && norm < 95) {
      state.particles.emit((Math.random() - 0.5) * 60, deckY + 12, (Math.random() - 0.5) * 55, 55, 'spark', 2.6, 0.35);
    }
  }

  drawSparkPlugBody(ctx, 0, deckY - 2, Math.PI);
  const sparkDist = Math.min(norm, 360 - norm);
  if (sparkDist < 20) {
    drawSparkArc(ctx, 0, deckY + 4, 0, 1, 1 - sparkDist / 20);
  }

  drawMachinedPiston(ctx, 0, pistonCrownY, (boreHalfW - 2.5) * 2, pistonSkirtY - pistonCrownY, 'up');
  drawIBeamRod(ctx, 0, wristPinY, crankPinX, crankPinY, 10.5, 12, 8);

  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8, 0, Math.PI * 2);
  ctx.fill();

  if (state.showLabels) {
    drawCalloutTag(ctx, -172, transferPortTop + 8, 'TRANSFER PORT', '#38BDF8', 'center', { x: -boreHalfW - 14, y: transferPortTop + 8 });
    drawCalloutTag(ctx, 166, exhaustPortTop - 24, 'EXHAUST PORT', '#FB7185', 'center', { x: boreHalfW + 78, y: exhaustPortTop + 8 });
    drawCalloutTag(ctx, -172, crankCenterY - 34, 'REED INTAKE', '#38BDF8', 'center', { x: -102, y: crankCenterY - 8 });
  }
}

/* ============================================================================
 * 4. FLAT-TWIN BOXER ENGINE (With Head Intake & Exhaust Exit Ports)
 * ========================================================================== */
function drawBoxerEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const leftPhase = getFourStrokePhase(norm);
  const rightPhase = getFourStrokePhase(norm + 360);

  const r = 34;
  const L = 98;
  const leftKin = getSliderCrankKinematics(norm, r, L);
  const rightKin = getSliderCrankKinematics(norm, r, L);

  const boreHalfH = 40;
  const headDist = L + r + 32;

  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#0B101A';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawHexBolt(ctx, 0, -58, 3.5);
  drawHexBolt(ctx, 0, 58, 3.5);

  const drawHorizontalBank = (
    dir: -1 | 1,
    pistonDist: number,
    phase: StrokePhase,
    sparkIntensity: number
  ) => {
    const wallLen = headDist - 48;
    const xStart = dir === -1 ? -headDist : 48;

    // Intake (top) & Exhaust (bottom) port stubs on outer head
    const headOuterX = dir * (headDist + 24);
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headOuterX, -20);
    ctx.lineTo(headOuterX + dir * 28, -28);
    ctx.moveTo(headOuterX, 20);
    ctx.lineTo(headOuterX + dir * 28, 28);
    ctx.stroke();
    ctx.strokeStyle = '#0C1829';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(headOuterX, -20);
    ctx.lineTo(headOuterX + dir * 28, -28);
    ctx.stroke();
    ctx.strokeStyle = '#191117';
    ctx.beginPath();
    ctx.moveTo(headOuterX, 20);
    ctx.lineTo(headOuterX + dir * 28, 28);
    ctx.stroke();
    ctx.restore();

    // Directional flow arrows on head ports
    drawFlowArrow(
      ctx,
      headOuterX + dir * 56,
      -34,
      headOuterX + dir * 26,
      -26,
      headOuterX - dir * 4,
      -18,
      'intake',
      phase === 'intake' ? 0.98 : 0.3,
      6.5
    );
    drawFlowArrow(
      ctx,
      headOuterX - dir * 4,
      18,
      headOuterX + dir * 28,
      26,
      headOuterX + dir * 60,
      36,
      'exhaust',
      phase === 'exhaust' ? 0.98 : 0.34,
      6.5
    );

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    for (let fx = xStart + 10; fx < xStart + wallLen - 6; fx += 9) {
      ctx.beginPath();
      ctx.moveTo(fx, -boreHalfH - 28);
      ctx.lineTo(fx, -boreHalfH - 20);
      ctx.moveTo(fx, boreHalfH + 20);
      ctx.lineTo(fx, boreHalfH + 28);
      ctx.stroke();
    }

    drawMachinedWall(ctx, xStart, -boreHalfH - 20, wallLen, 20, 2.5, 'aluminum');
    drawMachinedWall(ctx, xStart, boreHalfH, wallLen, 20, 2.5, 'aluminum');

    const headX = dir === -1 ? -headDist - 26 : headDist;
    drawMachinedWall(ctx, headX, -boreHalfH - 20, 26, (boreHalfH + 20) * 2, 4, 'head');
    drawHexBolt(ctx, headX + 13, -boreHalfH - 11, 3.1);
    drawHexBolt(ctx, headX + 13, boreHalfH + 11, 3.1);

    ctx.fillStyle = '#090E17';
    ctx.fillRect(xStart, -boreHalfH, wallLen, boreHalfH * 2);

    const wristX = dir * pistonDist;
    const crownX = wristX + dir * 18;
    const pColor = PHASE_COLORS[phase];
    ctx.fillStyle = pColor.fill;
    if (dir === -1) {
      ctx.fillRect(-headDist, -boreHalfH, Math.max(4, crownX + headDist), boreHalfH * 2);
    } else {
      ctx.fillRect(crownX, -boreHalfH, Math.max(4, headDist - crownX), boreHalfH * 2);
    }

    if (state.emitParticles && Math.random() < Math.min(0.9, 0.25 + state.rpm / 6500)) {
      if (phase === 'intake') {
        state.particles.emit(headOuterX + dir * 24, -26, -dir * 85, 16, 'intake', 2.2, 0.42);
      } else if (phase === 'power') {
        state.particles.emit(dir * (headDist - 18), (Math.random() - 0.5) * 40, -dir * 65, (Math.random() - 0.5) * 35, 'spark', 2.6, 0.35);
      } else if (phase === 'exhaust') {
        state.particles.emit(headOuterX + dir * 6, 22, dir * 105, 18 + (Math.random() - 0.5) * 14, 'exhaust', 2.6, 0.48);
      }
    }

    drawSparkPlugBody(ctx, dir * headDist, 0, dir === -1 ? Math.PI / 2 : -Math.PI / 2);
    if (sparkIntensity > 0.05) {
      drawSparkArc(ctx, dir * (headDist - 4), 0, -dir, 0, sparkIntensity);
    }

    drawMachinedPiston(ctx, crownX, 0, (boreHalfH - 2.5) * 2, 40, dir === -1 ? 'left' : 'right');

    const pinX = dir * (r * Math.cos(norm * DEG_TO_RAD));
    const pinY = dir === -1 ? r * Math.sin(norm * DEG_TO_RAD) : -r * Math.sin(norm * DEG_TO_RAD);
    drawIBeamRod(ctx, wristX, 0, pinX, pinY, 10, 11, 7.5);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wristX, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    if (state.showLabels) {
      drawCalloutTag(ctx, dir * 124, -boreHalfH - 46, `${dir === -1 ? 'L' : 'R'}: ${phase.toUpperCase()}`, pColor.stroke);
    }
  };

  const leftSpark = Math.abs(norm - 360) < 22 ? 1 - Math.abs(norm - 360) / 22 : 0;
  const rightSpark = Math.min(norm, 720 - norm) < 22 ? 1 - Math.min(norm, 720 - norm) / 22 : 0;

  drawHorizontalBank(-1, leftKin.pistonDistance, leftPhase, leftSpark);
  drawHorizontalBank(1, rightKin.pistonDistance, rightPhase, rightSpark);

  const lx = -(r * Math.cos(norm * DEG_TO_RAD));
  const ly = r * Math.sin(norm * DEG_TO_RAD);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(-lx, -ly);
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, 90, '180° OPPOSED BALANCE', '#F59E0B');
  }
}

/* ============================================================================
 * 5. 5-CYLINDER RADIAL ENGINE (With Dynamic Intake / Exhaust Flow Arrows)
 * ========================================================================== */
function drawRadialEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const states = getRadialCylinderStates(norm);
  const r = 28;
  const L = 86;
  const boreHalfW = 25;
  const headDist = L + r + 24;

  ctx.save();
  ctx.translate(-34, 8);

  const crankPinX = r * Math.sin(norm * DEG_TO_RAD);
  const crankPinY = -r * Math.cos(norm * DEG_TO_RAD);

  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#0B101A';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (let i = 0; i < 10; i++) {
    const ba = (i * Math.PI * 2) / 10 + Math.PI / 10;
    drawHexBolt(ctx, Math.cos(ba) * 58, Math.sin(ba) * 58, 2.7);
  }

  const wristPositions: { x: number; y: number }[] = [];

  for (const cyl of states) {
    const cylRad = cyl.cylinderAngleDeg * DEG_TO_RAD;
    const kin = getSliderCrankKinematics(cyl.localCrankDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];

    ctx.save();
    ctx.rotate(cylRad);

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.7;
    for (let fy = -headDist + 6; fy < -62; fy += 7.5) {
      const finSpan = fy < -headDist + 30 ? 18 : 15;
      ctx.beginPath();
      ctx.moveTo(-boreHalfW - finSpan, fy);
      ctx.lineTo(-boreHalfW - 11, fy);
      ctx.moveTo(boreHalfW + 11, fy);
      ctx.lineTo(boreHalfW + finSpan, fy);
      ctx.stroke();
    }

    drawMachinedWall(ctx, -boreHalfW - 12, -headDist, 12, headDist - 52, 2, 'aluminum');
    drawMachinedWall(ctx, boreHalfW, -headDist, 12, headDist - 52, 2, 'aluminum');
    drawMachinedWall(ctx, -boreHalfW - 14, -headDist - 18, (boreHalfW + 14) * 2, 18, [5, 5, 0, 0], 'head');

    // Dynamic Intake / Exhaust arrow directly on active cylinders
    if (cyl.phase === 'intake') {
      drawFlowArrow(ctx, -16, -headDist - 42, -14, -headDist - 24, -10, -headDist + 2, 'intake', 0.92, 5.5);
    } else if (cyl.phase === 'exhaust') {
      drawFlowArrow(ctx, 10, -headDist + 2, 14, -headDist - 24, 18, -headDist - 46, 'exhaust', 0.94, 5.5);
    }

    ctx.fillStyle = '#090E17';
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, headDist - 50);

    const wristY = -kin.pistonDistance;
    const crownY = wristY - 14;
    ctx.fillStyle = pColor.fill;
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, Math.max(3, crownY + headDist));

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    const sparkDist = Math.abs(cyl.cycleDeg - 360);
    if (sparkDist < 20) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, 1 - sparkDist / 20);
    }

    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2) * 2, 30, 'up');
    ctx.restore();

    const wx = kin.pistonDistance * Math.sin(cylRad);
    const wy = -kin.pistonDistance * Math.cos(cylRad);
    wristPositions.push({ x: wx, y: wy });

    if (state.emitParticles && Math.random() < Math.min(0.65, 0.15 + state.rpm / 5000)) {
      const chamberR = headDist - 14;
      const px = chamberR * Math.sin(cylRad);
      const py = -chamberR * Math.cos(cylRad);
      if (cyl.phase === 'power' && cyl.cycleDeg < 430) {
        state.particles.emit(px, py, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 'spark', 2.4, 0.3);
      } else if (cyl.phase === 'exhaust' && Math.random() < 0.45) {
        state.particles.emit(px, py, Math.sin(cylRad) * 45, -Math.cos(cylRad) * 45, 'exhaust', 2.3, 0.4);
      }
    }

    if (state.showLabels) {
      const labelR = headDist + 36;
      let lx = labelR * Math.sin(cylRad);
      const ly = -labelR * Math.cos(cylRad);
      if (cyl.cylinderNumber === 3) lx -= 28;
      drawCalloutTag(ctx, lx, ly, `#${cyl.cylinderNumber} ${cyl.phase.toUpperCase()}`, pColor.stroke);
    }
  }

  const masterWrist = wristPositions[0];
  const masterAngle = Math.atan2(masterWrist.y - crankPinY, masterWrist.x - crankPinX);
  const knuckleR = 16;

  for (let i = 1; i < 5; i++) {
    const linkAngle = masterAngle + (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const kx = crankPinX + Math.cos(linkAngle) * knuckleR;
    const ky = crankPinY + Math.sin(linkAngle) * knuckleR;
    drawIBeamRod(ctx, wristPositions[i].x, wristPositions[i].y, kx, ky, 6.2, 5, 5);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(kx, ky, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawIBeamRod(ctx, masterWrist.x, masterWrist.y, crankPinX, crankPinY, 9.2, 18, 6.5);

  const hubGrad = ctx.createRadialGradient(crankPinX - 4, crankPinY - 4, 2, crankPinX, crankPinY, knuckleR + 3);
  hubGrad.addColorStop(0, '#94A3B8');
  hubGrad.addColorStop(1, '#334155');
  ctx.fillStyle = hubGrad;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, knuckleR + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ============================================================================
 * 6. INLINE-4 DOHC ENGINE (Timing Belt + Flat-Plane Crank + 4-into-1 Exhaust)
 * ========================================================================== */
function drawInline4Engine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const cyls = getInline4CylinderStates(norm);
  const r = 26;
  const L = 82;
  const crankCenterY = 104;
  const deckY = crankCenterY - (L + r) - 34;

  // Frame comfortably left and clear of bottom-right tachometer
  ctx.save();
  ctx.translate(-64, -18);
  ctx.scale(0.92, 0.92);

  // Cylinder block cutaway frame
  drawMachinedWall(ctx, -182, deckY - 42, 364, 42, [6, 6, 0, 0], 'head');
  drawMachinedWall(ctx, -182, deckY, 364, crankCenterY - deckY + 40, [0, 0, 8, 8], 'aluminum');

  // Exhaust collector header along right/rear exit
  ctx.save();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(156, deckY - 22);
  ctx.quadraticCurveTo(212, deckY - 20, 224, deckY + 28);
  ctx.stroke();
  ctx.strokeStyle = '#191117';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(156, deckY - 22);
  ctx.quadraticCurveTo(212, deckY - 20, 224, deckY + 28);
  ctx.stroke();
  ctx.restore();

  const anyExhaust = cyls.some((c) => c.phase === 'exhaust');
  const anyIntake = cyls.some((c) => c.phase === 'intake');
  drawFlowArrow(ctx, -220, deckY - 26, -196, deckY - 24, -158, deckY - 22, 'intake', anyIntake ? 0.95 : 0.45, 7);
  drawFlowArrow(ctx, 180, deckY - 20, 214, deckY - 12, 232, deckY + 46, 'exhaust', anyExhaust ? 0.98 : 0.48, 7.5);

  // Crankshaft main shaft axis
  ctx.fillStyle = '#090E17';
  ctx.fillRect(-168, crankCenterY - 32, 336, 64);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-194, crankCenterY);
  ctx.lineTo(192, crankCenterY);
  ctx.stroke();

  // Left-side Toothed Timing Belt + Cam Gear + Crank Pulley (honoring Image 2!)
  const camGearY = deckY - 58;
  const beltX = -194;
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(beltX - 18, camGearY);
  ctx.lineTo(beltX - 10, crankCenterY);
  ctx.moveTo(beltX + 18, camGearY);
  ctx.lineTo(beltX + 10, crankCenterY);
  ctx.stroke();

  drawPrecisionGear(ctx, beltX, camGearY, 22, 17, 18, (norm * 0.5) * DEG_TO_RAD, '#475569', '#CBD5E1');
  drawPrecisionGear(ctx, beltX, crankCenterY, 13, 10, 12, norm * DEG_TO_RAD, '#64748B', '#F59E0B');
  ctx.restore();

  // Right-side Spinning Flywheel
  ctx.save();
  ctx.translate(186, crankCenterY);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const fwMarkerY = Math.sin(norm * DEG_TO_RAD) * 36;
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(0, fwMarkerY, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Overhead camshaft spanning all 4 cylinders
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-194, camGearY);
  ctx.lineTo(160, camGearY);
  ctx.stroke();

  const xSpacing = 92;
  const startX = -138;
  const boreHalfW = 30;

  cyls.forEach((cyl, idx) => {
    const cx = startX + idx * xSpacing;
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const wristY = crankCenterY - kin.pistonDistance;
    const crownY = wristY - 16;
    const pColor = PHASE_COLORS[cyl.phase];

    // Cylinder bore
    ctx.fillStyle = '#090E17';
    ctx.fillRect(cx - boreHalfW, deckY, boreHalfW * 2, crankCenterY - deckY - 12);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - boreHalfW, deckY, boreHalfW * 2, crankCenterY - deckY - 12);

    ctx.fillStyle = pColor.fill;
    ctx.fillRect(cx - boreHalfW + 1, deckY + 1, boreHalfW * 2 - 2, Math.max(4, crownY - deckY));

    // Cam lobe above cylinder
    const camRad = (cyl.cycleDeg * 0.5) * DEG_TO_RAD;
    ctx.save();
    ctx.translate(cx, camGearY);
    ctx.rotate(camRad);
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.ellipse(0, 3, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawSparkPlugBody(ctx, cx, deckY - 2, Math.PI);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, cx, deckY + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, cx, crownY, (boreHalfW - 2.5) * 2, 34, 'up');

    const pinX = cx + (kin.crankX * 0.25);
    const pinY = crankCenterY + kin.crankY;
    drawIBeamRod(ctx, cx, wristY, pinX, pinY, 8, 9, 6);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 6.5, 0, Math.PI * 2);
    ctx.fill();

    if (state.emitParticles && Math.random() < 0.32) {
      if (cyl.phase === 'power' && cyl.cycleDeg < 430) {
        state.particles.emit(cx - 30 + (Math.random() - 0.5) * 28, deckY + 14 - 8, 0, 42, 'spark', 2.2, 0.32);
      } else if (cyl.phase === 'exhaust') {
        state.particles.emit(185, deckY - 12, 85, 45, 'exhaust', 2.4, 0.45);
      }
    }

    if (state.showLabels) {
      const labelY = idx % 2 === 0 ? deckY - 82 : deckY - 108;
      const anchorY = deckY - 46;
      drawCalloutTag(ctx, cx, labelY, `#${cyl.cylinderNumber} ${cyl.phase.toUpperCase()}`, pColor.stroke, 'center', {
        x: cx,
        y: anchorY,
      });
    }
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, -188, crankCenterY + 54, 'TIMING BELT', '#FBBF24', 'center', {
      x: -194,
      y: crankCenterY + 14,
    });
    drawCalloutTag(ctx, 194, crankCenterY - 58, 'FLYWHEEL', '#94A3B8', 'center', {
      x: 186,
      y: crankCenterY - 34,
    });
  }
  ctx.restore();
}

/* ============================================================================
 * 7. 45° V-TWIN ENGINE (Shared Crankpin + Central V-Intake + Dual Exhausts)
 * ========================================================================== */
function drawVTwinEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const vCyls = getVTwinCylinderStates(norm, 45);
  const r = 34;
  const L = 104;
  const boreHalfW = 38;
  const headDist = L + r + 28;
  const crankCenterY = 104;

  const crankPinX = r * Math.sin(norm * DEG_TO_RAD);
  const crankPinY = crankCenterY - r * Math.cos(norm * DEG_TO_RAD);

  // Crankcase housing
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 68, 0, Math.PI * 2);
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const bankAngles = [-22.5, 22.5];
  const wristPts: { x: number; y: number }[] = [];

  vCyls.forEach((cyl, idx) => {
    const bankDeg = bankAngles[idx];
    const bankRad = bankDeg * DEG_TO_RAD;
    const kin = getSliderCrankKinematics(cyl.crankDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];

    ctx.save();
    ctx.translate(0, crankCenterY);
    ctx.rotate(bankRad);

    // Exhaust header pipe on outer flank of each cylinder
    const outDir = idx === 0 ? -1 : 1;
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(outDir * (boreHalfW + 8), -headDist + 20);
    ctx.quadraticCurveTo(outDir * (boreHalfW + 52), -headDist + 26, outDir * (boreHalfW + 74), -headDist + 76);
    ctx.stroke();
    ctx.strokeStyle = '#191117';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(outDir * (boreHalfW + 8), -headDist + 20);
    ctx.quadraticCurveTo(outDir * (boreHalfW + 52), -headDist + 26, outDir * (boreHalfW + 74), -headDist + 76);
    ctx.stroke();
    ctx.restore();

    drawFlowArrow(
      ctx,
      outDir * (boreHalfW + 16),
      -headDist + 22,
      outDir * (boreHalfW + 56),
      -headDist + 30,
      outDir * (boreHalfW + 84),
      -headDist + 94,
      'exhaust',
      cyl.phase === 'exhaust' ? 0.98 : 0.36,
      7
    );

    // Cooling fins
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    for (let fy = -headDist + 8; fy < -66; fy += 8.5) {
      ctx.beginPath();
      ctx.moveTo(-boreHalfW - 24, fy);
      ctx.lineTo(-boreHalfW - 14, fy);
      ctx.moveTo(boreHalfW + 14, fy);
      ctx.lineTo(boreHalfW + 24, fy);
      ctx.stroke();
    }

    drawMachinedWall(ctx, -boreHalfW - 16, -headDist, 16, headDist - 54, 2.5, 'aluminum');
    drawMachinedWall(ctx, boreHalfW, -headDist, 16, headDist - 54, 2.5, 'aluminum');
    drawMachinedWall(ctx, -boreHalfW - 18, -headDist - 22, (boreHalfW + 18) * 2, 22, [5, 5, 0, 0], 'head');

    ctx.fillStyle = '#090E17';
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, headDist - 52);

    const wristY = -kin.pistonDistance;
    const crownY = wristY - 18;
    ctx.fillStyle = pColor.fill;
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, Math.max(4, crownY + headDist));

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2.5) * 2, 38, 'up');
    ctx.restore();

    const wx = kin.pistonDistance * Math.sin(bankRad);
    const wy = crankCenterY - kin.pistonDistance * Math.cos(bankRad);
    wristPts.push({ x: wx, y: wy });

    if (state.showLabels) {
      const tx = idx === 0 ? -158 : 158;
      drawCalloutTag(ctx, tx, -138, `CYL #${cyl.cylinderNumber}: ${cyl.phase.toUpperCase()}`, pColor.stroke);
    }
  });

  // Central Intake Carburetor / Throttle body feeding down into the V valley
  const intakeActive = vCyls.some((c) => c.phase === 'intake');
  drawMachinedWall(ctx, -20, -104, 40, 28, 4, 'head');
  drawFlowArrow(ctx, 0, -142, 0, -104, 0, -56, 'intake', intakeActive ? 0.96 : 0.42, 7.5);

  // Connecting rods meeting on single shared crankpin
  wristPts.forEach((w) => {
    drawIBeamRod(ctx, w.x, w.y, crankPinX, crankPinY, 10, 11, 7.5);
  });

  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 10, 0, Math.PI * 2);
  ctx.fill();

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, -162, 'CENTRAL INTAKE', '#38BDF8');
    drawCalloutTag(ctx, -182, 48, 'SHARED CRANKPIN', '#F59E0B', 'center', { x: crankPinX, y: crankPinY });
  }
}

/* ============================================================================
 * 8. FLAT-FOUR BOXER ENGINE (4 Opposed Cylinders in Top-Down Cutaway)
 * ========================================================================== */
function drawFlatFourEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const cyls = getFlatFourCylinderStates(norm);
  const r = 24;
  const L = 76;
  const boreHalfH = 26;
  const headDist = L + r + 24;

  ctx.save();
  ctx.translate(-22, -4);

  // Central split crankcase housing
  drawMachinedWall(ctx, -44, -124, 88, 248, 8, 'head');
  ctx.fillStyle = '#090E17';
  ctx.fillRect(-34, -116, 68, 232);

  // Main crankshaft centerline
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -128);
  ctx.lineTo(0, 128);
  ctx.stroke();

  const pairY = [-58, 58];
  const banks: { cyl: MultiCylinderState; dir: -1 | 1; cy: number }[] = [
    { cyl: cyls[1], dir: -1, cy: pairY[0] }, // #2 top-left
    { cyl: cyls[0], dir: 1, cy: pairY[0] },  // #1 top-right
    { cyl: cyls[3], dir: -1, cy: pairY[1] }, // #4 bottom-left
    { cyl: cyls[2], dir: 1, cy: pairY[1] },  // #3 bottom-right
  ];

  banks.forEach(({ cyl, dir, cy }) => {
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];
    const xStart = dir === -1 ? -headDist : 40;
    const wallLen = headDist - 40;

    // Cylinder walls & head
    drawMachinedWall(ctx, xStart, cy - boreHalfH - 14, wallLen, 14, 2, 'aluminum');
    drawMachinedWall(ctx, xStart, cy + boreHalfH, wallLen, 14, 2, 'aluminum');
    const headX = dir === -1 ? -headDist - 20 : headDist;
    drawMachinedWall(ctx, headX, cy - boreHalfH - 14, 20, (boreHalfH + 14) * 2, 3, 'head');

    // Outer exhaust pipe & intake arrow
    drawFlowArrow(
      ctx,
      headX + dir * 24 + dir * 32,
      cy - 18,
      headX + dir * 24,
      cy - 14,
      headX + dir * 6,
      cy - 10,
      'intake',
      cyl.phase === 'intake' ? 0.96 : 0.3,
      5.5
    );
    drawFlowArrow(
      ctx,
      headX + dir * 4,
      cy + 10,
      headX + dir * 28,
      cy + 14,
      headX + dir * 56,
      cy + 20,
      'exhaust',
      cyl.phase === 'exhaust' ? 0.96 : 0.34,
      5.5
    );

    ctx.fillStyle = '#090E17';
    ctx.fillRect(xStart, cy - boreHalfH, wallLen, boreHalfH * 2);

    const wristX = dir * kin.pistonDistance;
    const crownX = wristX + dir * 13;
    ctx.fillStyle = pColor.fill;
    if (dir === -1) {
      ctx.fillRect(-headDist, cy - boreHalfH, Math.max(3, crownX + headDist), boreHalfH * 2);
    } else {
      ctx.fillRect(crownX, cy - boreHalfH, Math.max(3, headDist - crownX), boreHalfH * 2);
    }

    drawSparkPlugBody(ctx, dir * headDist, cy, dir === -1 ? Math.PI / 2 : -Math.PI / 2);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, dir * (headDist - 4), cy, -dir, 0, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, crownX, cy, (boreHalfH - 2) * 2, 28, dir === -1 ? 'left' : 'right');

    const pinX = dir * kin.crankX;
    const pinY = cy + kin.crankY * 0.25;
    drawIBeamRod(ctx, wristX, cy, pinX, pinY, 7.5, 8, 5.5);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (state.showLabels) {
      drawCalloutTag(ctx, dir * 102, cy - boreHalfH - 28, `#${cyl.cylinderNumber} ${cyl.phase.toUpperCase()}`, pColor.stroke);
    }
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, 152, 'FIRING ORDER 1-3-2-4', '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 9 & 10. 60° V6 & 90° CROSS-PLANE V8 (Front V-Cutaway + Live Firing Strip)
 * ========================================================================== */
function drawVCylinderEngine(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  cylCount: 6 | 8
): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const allCyls = cylCount === 6 ? getV6CylinderStates(norm) : getV8CylinderStates(norm);
  const halfV = cylCount === 6 ? 30 : 45;
  const r = 30;
  const L = 92;
  const boreHalfW = 33;
  const headDist = L + r + 24;
  const crankCenterY = 74;

  ctx.save();
  ctx.translate(cylCount === 8 ? -58 : -38, -14);

  // Crankcase bowl
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Representative front-pair cylinders (#1 Left, #2 Right) for the V cross-section
  const repLeft = allCyls.find((c) => c.cylinderNumber === 1) ?? allCyls[0];
  const repRight = allCyls.find((c) => c.cylinderNumber === 2) ?? allCyls[1];
  const banks: { cyl: MultiCylinderState; deg: number; dir: -1 | 1 }[] = [
    { cyl: repLeft, deg: -halfV, dir: -1 },
    { cyl: repRight, deg: halfV, dir: 1 },
  ];

  const wristPts: { x: number; y: number; cyl: MultiCylinderState }[] = [];

  banks.forEach(({ cyl, deg, dir }) => {
    const bankRad = deg * DEG_TO_RAD;
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];

    ctx.save();
    ctx.translate(0, crankCenterY);
    ctx.rotate(bankRad);

    // Exhaust manifold header exiting outward from each V-bank
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dir * (boreHalfW + 10), -headDist + 16);
    ctx.quadraticCurveTo(dir * (boreHalfW + 48), -headDist + 24, dir * (boreHalfW + 66), -headDist + 70);
    ctx.stroke();
    ctx.strokeStyle = '#191117';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(dir * (boreHalfW + 10), -headDist + 16);
    ctx.quadraticCurveTo(dir * (boreHalfW + 48), -headDist + 24, dir * (boreHalfW + 66), -headDist + 70);
    ctx.stroke();
    ctx.restore();

    const bankHasExhaust = allCyls.some((c) => c.bank === cyl.bank && c.phase === 'exhaust');
    drawFlowArrow(
      ctx,
      dir * (boreHalfW + 14),
      -headDist + 18,
      dir * (boreHalfW + 52),
      -headDist + 28,
      dir * (boreHalfW + 76),
      -headDist + 88,
      'exhaust',
      bankHasExhaust ? 0.98 : 0.42,
      6.8
    );

    drawMachinedWall(ctx, -boreHalfW - 14, -headDist, 14, headDist - 48, 2, 'aluminum');
    drawMachinedWall(ctx, boreHalfW, -headDist, 14, headDist - 48, 2, 'aluminum');
    drawMachinedWall(ctx, -boreHalfW - 16, -headDist - 20, (boreHalfW + 16) * 2, 20, [5, 5, 0, 0], 'head');

    ctx.fillStyle = '#090E17';
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, headDist - 46);

    const wristY = -kin.pistonDistance;
    const crownY = wristY - 16;
    ctx.fillStyle = pColor.fill;
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, Math.max(4, crownY + headDist));

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2) * 2, 34, 'up');
    ctx.restore();

    wristPts.push({
      x: kin.pistonDistance * Math.sin(bankRad),
      y: crankCenterY - kin.pistonDistance * Math.cos(bankRad),
      cyl,
    });
  });

  // Central valley intake plenum feeding cool air-fuel down to both banks
  const anyIntake = allCyls.some((c) => c.phase === 'intake');
  drawMachinedWall(ctx, -34, -104, 68, 28, 6, 'head');
  drawFlowArrow(ctx, 0, -144, 0, -110, -24, -58, 'intake', anyIntake ? 0.94 : 0.45, 6);
  drawFlowArrow(ctx, 0, -144, 0, -110, 24, -58, 'intake', anyIntake ? 0.94 : 0.45, 6);

  // Connecting rods onto crank throws
  const crankPinX = r * Math.sin(norm * DEG_TO_RAD);
  const crankPinY = crankCenterY - r * Math.cos(norm * DEG_TO_RAD);
  const secondPinX = cylCount === 8 ? r * Math.sin((norm + 90) * DEG_TO_RAD) : crankPinX;
  const secondPinY = cylCount === 8 ? crankCenterY - r * Math.cos((norm + 90) * DEG_TO_RAD) : crankPinY;

  drawIBeamRod(ctx, wristPts[0].x, wristPts[0].y, crankPinX, crankPinY, 9, 10, 7);
  drawIBeamRod(ctx, wristPts[1].x, wristPts[1].y, secondPinX, secondPinY, 9, 10, 7);

  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 7.5, 0, Math.PI * 2);
  ctx.fill();
  if (cylCount === 8) {
    ctx.beginPath();
    ctx.arc(secondPinX, secondPinY, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Live Firing-Order Bank Schematic (all 6 or 8 cylinders synced in real time, clear of tachometer)
  const leftBank = allCyls.filter((c) => c.bank === 'left');
  const rightBank = allCyls.filter((c) => c.bank === 'right');
  const stripY = 166;
  const stripCenterX = cylCount === 8 ? -16 : -6;
  const cellW = cylCount === 8 ? 30 : 34;
  const gap = 4;
  const bankGap = 16;
  const totalBankW = leftBank.length * cellW + (leftBank.length - 1) * gap;
  const leftStartX = stripCenterX - bankGap / 2 - totalBankW;
  const rightStartX = stripCenterX + bankGap / 2;

  const drawBankCell = (c: MultiCylinderState, bx: number, by: number) => {
    const pc = PHASE_COLORS[c.phase];
    ctx.fillStyle = pc.fill;
    ctx.strokeStyle = pc.stroke;
    ctx.lineWidth = c.phase === 'power' ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.roundRect(bx, by, cellW, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F1F5F9';
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${c.cylinderNumber}`, bx + cellW / 2, by + 12);
  };

  leftBank.forEach((c, idx) => drawBankCell(c, leftStartX + idx * (cellW + gap), stripY));
  rightBank.forEach((c, idx) => drawBankCell(c, rightStartX + idx * (cellW + gap), stripY));

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, -162, `CENTRAL INTAKE PLENUM`, '#38BDF8');
    drawCalloutTag(ctx, -172, -44, 'LEFT EXHAUST', '#FB7185');
    drawCalloutTag(ctx, 172, -44, 'RIGHT EXHAUST', '#FB7185');
    drawCalloutTag(
      ctx,
      stripCenterX,
      stripY + 38,
      cylCount === 6 ? '60° V6 · FIRING 1-2-3-4-5-6' : '90° V8 · FIRING 1-8-4-3-6-5-7-2',
      '#FBBF24'
    );
  }
  ctx.restore();
}
