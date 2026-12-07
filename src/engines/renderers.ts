import { EngineId, EngineTechId, StrokePhase } from './catalog';
import {
  DEG_TO_RAD,
  getFlatFourCylinderStates,
  getFlatSixCylinderStates,
  getFourStrokePhase,
  getFourStrokeValveLifts,
  getGasTurbineState,
  getHBlockCylinderStates,
  getInline3CylinderStates,
  getInline4CylinderStates,
  getInline5CylinderStates,
  getInline6CylinderStates,
  getOpposedPistonState,
  getRadialCylinderStates,
  getSliderCrankKinematics,
  getTwinRotorKinematics,
  getTwoStrokePhase,
  getV10CylinderStates,
  getV12CylinderStates,
  getV6CylinderStates,
  getV8CylinderStates,
  getVTwinCylinderStates,
  getWankelHousingPoint,
  getWankelKinematics,
  getWMultiCylinderStates,
  MultiCylinderState,
  normalizeAngle,
} from './kinematics';
import { ParticlePool } from './particles';
import { drawEngineTechOverlay } from './renderersTech';
import {
  CanvasHitRegion,
  drawSelectionHighlight,
  registerCircleHit,
  registerRectHit,
} from '../types/components';

import type { PresentationStep } from './presentationCatalog';

export interface PresentationRenderState {
  step: PresentationStep;
  progress: number;
  techId: EngineTechId;
  isDiesel: boolean;
}

export interface RenderContextState {
  engineId: EngineId;
  techId?: EngineTechId;
  angleDeg: number;
  rpm: number;
  throttle?: number;
  showLabels: boolean;
  particles: ParticlePool;
  emitParticles: boolean;
  hitRegions?: CanvasHitRegion[];
  selectedComponentId?: string | null;
  hoveredComponentId?: string | null;
  presentation?: PresentationRenderState | null;
}

let activeBaseInv: DOMMatrix | null = null;
let activeHitRegions: CanvasHitRegion[] | undefined;
let activeTechId: EngineTechId = 'na';

function hitRect(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  if (activeBaseInv && activeHitRegions) {
    registerRectHit(activeHitRegions, activeBaseInv, ctx, id, x, y, w, h);
  }
}

function hitCircle(
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number,
  r: number
): void {
  if (activeBaseInv && activeHitRegions) {
    registerCircleHit(activeHitRegions, activeBaseInv, ctx, id, cx, cy, r);
  }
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

  if (activeTechId === 'diesel') {
    // Compression auto-ignition: pressurized atomized diesel mist fan + thermal flash (no spark arc)
    const bloom = ctx.createRadialGradient(x + dirX * 12, y + dirY * 12, 2, x + dirX * 14, y + dirY * 14, 40 * intensity);
    bloom.addColorStop(0, `rgba(254, 243, 199, ${0.95 * intensity})`);
    bloom.addColorStop(0.4, `rgba(245, 158, 11, ${0.72 * intensity})`);
    bloom.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(x + dirX * 12, y + dirY * 12, 40 * intensity, 0, Math.PI * 2);
    ctx.fill();

    const baseAng = Math.atan2(dirY, dirX);
    for (let i = -2; i <= 2; i++) {
      const a = baseAng + i * 0.22;
      const len = (20 + (i % 2 === 0 ? 7 : 3)) * Math.max(0.55, intensity);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.88 * intensity})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();

      ctx.fillStyle = `rgba(251, 146, 60, ${0.95 * intensity})`;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * (len + 2.5), y + Math.sin(a) * (len + 2.5), 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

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

  if (activeTechId === 'diesel') {
    // CRDI Common-Rail Diesel Fuel Injector
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3.8, -8, 7.6, 8);

    const bodyGrad = ctx.createLinearGradient(-5.5, 0, 5.5, 0);
    bodyGrad.addColorStop(0, '#475569');
    bodyGrad.addColorStop(0.5, '#94A3B8');
    bodyGrad.addColorStop(1, '#334155');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-5.2, -17, 10.4, 9, 1.5);
    ctx.fill();
    ctx.stroke();

    // Amber piezo solenoid & high-pressure rail cap
    const capGrad = ctx.createLinearGradient(-4.5, 0, 4.5, 0);
    capGrad.addColorStop(0, '#B45309');
    capGrad.addColorStop(0.5, '#FBBF24');
    capGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.roundRect(-4.5, -28, 9, 11, 2);
    ctx.fill();
    ctx.stroke();

    // High-pressure rail union nut
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-2, -31.5, 4, 3.5);

    // Tapered multi-hole diesel injector tip (no ground electrode)
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(-2.4, 0);
    ctx.lineTo(2.4, 0);
    ctx.lineTo(1.0, 5.5);
    ctx.lineTo(-1.0, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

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

  // Oiled bronze bearing rings on big & small ends
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, smallEndR * 0.56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(len, 0, bigEndR * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRotatingCue(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startRad: number,
  sweepRad: number,
  color = 'rgba(251, 191, 36, 0.72)',
  ccw = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const endRad = ccw ? startRad - sweepRad : startRad + sweepRad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, startRad, endRad, ccw);
  ctx.stroke();

  const tipX = Math.cos(endRad) * radius;
  const tipY = Math.sin(endRad) * radius;
  const tangent = endRad + (ccw ? -Math.PI / 2 : Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(tipX + Math.cos(tangent) * 4, tipY + Math.sin(tangent) * 4);
  ctx.lineTo(tipX - Math.cos(tangent - 0.65) * 6, tipY - Math.sin(tangent - 0.65) * 6);
  ctx.lineTo(tipX - Math.cos(tangent + 0.65) * 6, tipY - Math.sin(tangent + 0.65) * 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTransparentCover(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | number[] = 6
): void {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
  g.addColorStop(0.5, 'rgba(30, 41, 59, 0.06)');
  g.addColorStop(1, 'rgba(15, 23, 42, 0.18)');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();

  // Glass specular glint line
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.22)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 4);
  ctx.lineTo(x + w - 10, y + 4);
  ctx.stroke();
  ctx.restore();
}

function drawOilSump(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  crankDeg: number
): void {
  ctx.save();
  const panGrad = ctx.createLinearGradient(x, y, x, y + h);
  panGrad.addColorStop(0, '#1E293B');
  panGrad.addColorStop(1, '#0B101A');
  ctx.fillStyle = panGrad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [0, 0, 12, 12]);
  ctx.fill();
  ctx.stroke();

  // Warm engine oil bath meniscus near sump bottom
  const wave = Math.sin(crankDeg * DEG_TO_RAD * 2) * 1.8;
  const oilY = y + h * 0.56 + wave;
  const oilGrad = ctx.createLinearGradient(x, oilY, x, y + h);
  oilGrad.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
  oilGrad.addColorStop(1, 'rgba(180, 83, 9, 0.42)');
  ctx.fillStyle = oilGrad;
  ctx.beginPath();
  ctx.roundRect(x + 2, oilY, w - 4, y + h - oilY - 2, [0, 0, 10, 10]);
  ctx.fill();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x + 4, oilY);
  ctx.quadraticCurveTo(x + w * 0.5, oilY - wave * 1.5, x + w - 4, oilY);
  ctx.stroke();
  ctx.restore();
}

function drawToothedBeltDrive(
  ctx: CanvasRenderingContext2D,
  x: number,
  camY: number,
  crankY: number,
  crankDeg: number,
  camR = 20,
  crankR = 12
): void {
  ctx.save();
  // Outer rubber belt belt-runs
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - camR + 2, camY);
  ctx.lineTo(x - crankR + 1, crankY);
  ctx.moveTo(x + camR - 2, camY);
  ctx.lineTo(x + crankR - 1, crankY);
  ctx.stroke();

  // Moving cogged belt notches driven linearly by crank angle
  const dashOffset = -(crankDeg / 360) * 18;
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([4, 8]);
  ctx.lineDashOffset = dashOffset;
  ctx.beginPath();
  ctx.moveTo(x - camR + 2, camY);
  ctx.lineTo(x - crankR + 1, crankY);
  ctx.stroke();

  ctx.lineDashOffset = -dashOffset;
  ctx.beginPath();
  ctx.moveTo(x + camR - 2, camY);
  ctx.lineTo(x + crankR - 1, crankY);
  ctx.stroke();
  ctx.setLineDash([]);

  drawPrecisionGear(ctx, x, camY, camR + 2, camR - 3, 18, crankDeg * 0.5 * DEG_TO_RAD, '#475569', '#CBD5E1');
  drawPrecisionGear(ctx, x, crankY, crankR + 2, crankR - 2, 12, crankDeg * DEG_TO_RAD, '#64748B', '#F59E0B');

  // Belt tensioner pulley
  drawPrecisionGear(ctx, x + camR + 2, (camY + crankY) * 0.5, 8, 7, 10, -crankDeg * 1.4 * DEG_TO_RAD, '#334155', '#94A3B8');
  ctx.restore();
}

function drawMiniValveAndCam(
  ctx: CanvasRenderingContext2D,
  vx: number,
  deckY: number,
  lift: number,
  camRad: number,
  activeTint: string
): void {
  const drop = lift * 9;
  ctx.save();
  // Helical valve spring
  const topY = deckY - 34 + drop;
  const botY = deckY - 14;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.2;
  for (let c = 0; c < 4; c++) {
    const y0 = topY + (c / 4) * (botY - topY);
    const y1 = topY + ((c + 0.5) / 4) * (botY - topY);
    const y2 = topY + ((c + 1) / 4) * (botY - topY);
    ctx.beginPath();
    ctx.moveTo(vx - 4.5, y0);
    ctx.lineTo(vx + 4.5, y1);
    ctx.lineTo(vx - 4.5, y2);
    ctx.stroke();
  }
  // Valve stem & tulip head
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(vx, topY - 2);
  ctx.lineTo(vx, deckY + drop);
  ctx.stroke();

  ctx.fillStyle = lift > 0.08 ? activeTint : '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(vx - 8.5, deckY + drop + 1.5);
  ctx.lineTo(vx + 8.5, deckY + drop + 1.5);
  ctx.lineTo(vx + 3.5, deckY - 2 + drop);
  ctx.lineTo(vx - 3.5, deckY - 2 + drop);
  ctx.closePath();
  ctx.fill();

  // Cam lobe above spring retainer
  ctx.translate(vx, deckY - 40);
  ctx.rotate(camRad);
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, Math.PI * 0.25, Math.PI * 1.75);
  ctx.lineTo(10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function regionCenter(r: CanvasHitRegion): { x: number; y: number } {
  if (r.kind === 'circle') return { x: r.x, y: r.y };
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function findBestRegion(
  regions: CanvasHitRegion[],
  ids: string[],
  canvasWidth: number
): CanvasHitRegion | null {
  for (const id of ids) {
    const matches = regions.filter((r) => r.id === id);
    if (matches.length === 0) continue;
    if (matches.length === 1) return matches[0];
    // For multi-cylinder engines, prefer the cylinder closest to horizontal center
    return matches.reduce((best, cur) =>
      Math.abs(regionCenter(cur).x - canvasWidth / 2) <
      Math.abs(regionCenter(best).x - canvasWidth / 2)
        ? cur
        : best
    );
  }
  return null;
}

function drawPresentationStageOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  regions: CanvasHitRegion[],
  pres: PresentationRenderState
): void {
  const { step, progress, isDiesel } = pres;
  const phaseColor = PHASE_COLORS[step.phase];
  const pulse = 0.55 + 0.45 * Math.sin(progress * Math.PI * 2);

  // 1. Highlight every active mechanical component for the current step
  const highlightSet = new Set(step.highlightComponents);
  for (const r of regions) {
    if (!highlightSet.has(r.id)) continue;
    const bx = r.kind === 'circle' ? r.x - r.r : r.x;
    const by = r.kind === 'circle' ? r.y - r.r : r.y;

    ctx.save();
    ctx.fillStyle = phaseColor.fill;
    ctx.globalAlpha = 0.28 + 0.16 * pulse;
    ctx.beginPath();
    ctx.roundRect(bx - 3, by - 3, r.w + 6, r.h + 6, 7);
    ctx.fill();
    ctx.restore();

    drawSelectionHighlight(ctx, bx, by, r.w, r.h, phaseColor.stroke, true);
  }

  // 2. Dynamic directional flow & mechanical force overlays
  const cues = new Set(step.flowCues);

  if (cues.has('intake_air')) {
    const anchor = findBestRegion(
      regions,
      ['intake_port', 'intake_valve', 'reed_valve', 'inlet_fan'],
      width
    );
    if (anchor) {
      const c = regionCenter(anchor);
      const fromLeft = c.x <= width / 2;
      const sx = fromLeft ? Math.max(16, c.x - 56) : Math.min(width - 16, c.x + 56);
      const sy = c.y - 12;
      drawFlowArrow(ctx, sx, sy, (sx + c.x) / 2, sy, c.x, c.y + 4, 'intake', 0.85, 5.5);

      // Animated airflow pulse dots
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const t = (progress * 2.4 + i / 3) % 1;
        const px = sx + (c.x - sx) * t;
        const py = sy + (c.y + 4 - sy) * t;
        ctx.fillStyle = '#7DD3FC';
        ctx.globalAlpha = 0.9 * (1 - Math.abs(t - 0.5) * 1.4);
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (cues.has('fuel_spray')) {
    const anchor = isDiesel
      ? findBestRegion(regions, ['spark_plug', 'uniflow_chamber', 'piston'], width)
      : findBestRegion(
          regions,
          ['combustor', 'intake_port', 'reed_valve', 'intake_valve', 'spark_plug'],
          width
        );
    if (anchor) {
      const c = regionCenter(anchor);
      ctx.save();
      const baseAngle = isDiesel ? Math.PI / 2 : c.x < width / 2 ? 0.35 : Math.PI - 0.35;
      for (let i = -2; i <= 2; i++) {
        const a = baseAngle + i * 0.16;
        const travel = 14 + ((progress * 22 + Math.abs(i) * 4) % 20);
        ctx.fillStyle = isDiesel ? '#FBBF24' : '#38BDF8';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(c.x + Math.cos(a) * travel, c.y + Math.sin(a) * travel, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (cues.has('compression_squeeze')) {
    const anchor = findBestRegion(
      regions,
      ['piston', 'rotor', 'compressor', 'uniflow_chamber'],
      width
    );
    if (anchor) {
      const c = regionCenter(anchor);
      const offset = 28 - progress * 11;
      ctx.save();
      ctx.strokeStyle = '#FBBF24';
      ctx.fillStyle = '#FBBF24';
      ctx.lineWidth = 2;
      // Top downward chevron + bottom upward chevron squeezing the chamber
      for (const dir of [-1, 1]) {
        const yTip = c.y - dir * 10;
        const yTail = yTip - dir * offset;
        ctx.beginPath();
        ctx.moveTo(c.x, yTail);
        ctx.lineTo(c.x, yTip);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(c.x - 5, yTip - dir * 5);
        ctx.lineTo(c.x, yTip);
        ctx.lineTo(c.x + 5, yTip - dir * 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (cues.has('combustion_push')) {
    const source = findBestRegion(regions, ['spark_plug', 'combustor', 'uniflow_chamber'], width);
    const target = findBestRegion(regions, ['piston', 'rotor', 'turbine'], width);
    if (source && target) {
      const sc = regionCenter(source);
      const tc = regionCenter(target);
      ctx.save();
      const waveR = 14 + progress * 26;
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.85 * (1 - progress * 0.6)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y + 8, waveR, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      // Force push arrow toward piston/rotor
      ctx.strokeStyle = '#F97316';
      ctx.fillStyle = '#F97316';
      ctx.lineWidth = 2.4;
      const midX = (sc.x + tc.x) / 2;
      const y0 = sc.y + 12;
      const y1 = Math.max(y0 + 18, tc.y - 6);
      ctx.beginPath();
      ctx.moveTo(midX, y0);
      ctx.lineTo(midX, y1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(midX - 5, y1 - 6);
      ctx.lineTo(midX, y1 + 2);
      ctx.lineTo(midX + 5, y1 - 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  if (cues.has('exhaust_exit')) {
    const anchor = findBestRegion(
      regions,
      ['exhaust_port', 'exhaust_valve', 'turbine'],
      width
    );
    if (anchor) {
      const c = regionCenter(anchor);
      const toLeft = c.x < width / 2;
      const ex = toLeft ? Math.max(16, c.x - 58) : Math.min(width - 16, c.x + 58);
      drawFlowArrow(ctx, c.x, c.y, (c.x + ex) / 2, c.y - 8, ex, c.y - 14, 'exhaust', 0.88, 5.5);
    }
  }

  if (cues.has('scavenge_loop')) {
    const transfer = findBestRegion(regions, ['transfer_port'], width);
    const exhaust = findBestRegion(regions, ['exhaust_port'], width);
    if (transfer && exhaust) {
      const tc = regionCenter(transfer);
      const ec = regionCenter(exhaust);
      const peakX = (tc.x + ec.x) / 2;
      const peakY = Math.min(tc.y, ec.y) - 42;
      drawFlowArrow(ctx, tc.x, tc.y, peakX, peakY, ec.x, ec.y, 'intake', 0.85, 4.5);
    }
  }

  if (cues.has('crank_spin')) {
    const shaft = findBestRegion(regions, ['crankshaft', 'eccentric_shaft', 'turbine'], width);
    if (shaft) {
      const sc = regionCenter(shaft);
      const r = Math.min(34, Math.max(20, (shaft.w + shaft.h) * 0.25));
      const startA = progress * Math.PI * 1.4;
      const endA = startA + Math.PI * 1.15;
      ctx.save();
      ctx.strokeStyle = '#FBBF24';
      ctx.fillStyle = '#FBBF24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, r, startA, endA);
      ctx.stroke();
      const tipX = sc.x + Math.cos(endA) * r;
      const tipY = sc.y + Math.sin(endA) * r;
      const tangent = endA + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(tipX + Math.cos(tangent) * 5, tipY + Math.sin(tangent) * 5);
      ctx.lineTo(tipX - Math.cos(tangent - 0.65) * 6, tipY - Math.sin(tangent - 0.65) * 6);
      ctx.lineTo(tipX - Math.cos(tangent + 0.65) * 6, tipY - Math.sin(tangent + 0.65) * 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Context-sensitive non-overlapping callout tags pointing to active components
  const placedRects: { x: number; y: number; w: number; h: number }[] = [];
  ctx.save();
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';

  for (const callout of step.callouts.slice(0, 3)) {
    const targetRegion = findBestRegion(regions, [callout.componentId], width);
    if (!targetRegion) continue;
    const tc = regionCenter(targetRegion);

    const tagW = ctx.measureText(callout.label).width + 16;
    const tagH = 22;
    const placeLeft = tc.x < width * 0.5;
    let tagX = placeLeft
      ? Math.max(12, Math.min(width - tagW - 12, tc.x - tagW - 44))
      : Math.min(width - tagW - 12, Math.max(12, tc.x + 44));
    let align: CanvasTextAlign = 'left';
    if (placeLeft && tc.x - tagW - 44 < 12) {
      // Not enough margin on left; shift toward right if safer
      if (tc.x + 44 + tagW < width - 12) {
        tagX = tc.x + 44;
      } else {
        tagX = 12;
      }
    }

    let tagY = Math.max(88, Math.min(height - 34, tc.y - 12));
    // De-collide vertically against previously placed tags
    for (let attempt = 0; attempt < 5; attempt++) {
      const collides = placedRects.some(
        (b) =>
          Math.abs(tagY - b.y) < tagH + 6 &&
          tagX < b.x + b.w + 8 &&
          tagX + tagW + 8 > b.x
      );
      if (!collides) break;
      tagY = tagY + tagH + 8;
      if (tagY > height - 34) {
        tagY = Math.max(88, tc.y - (attempt + 1) * (tagH + 8));
      }
    }

    placedRects.push({ x: tagX, y: tagY, w: tagW, h: tagH });
    drawCalloutTag(ctx, tagX, tagY, callout.label, callout.color, align, tc);
  }
  ctx.restore();
}

export function renderEngineCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderContextState
): void {
  drawBlueprintBackground(ctx, width, height);

  if (state.hitRegions) {
    state.hitRegions.length = 0;
  }
  const baseTransform = ctx.getTransform();
  activeBaseInv = baseTransform.inverse();
  activeHitRegions = state.hitRegions;
  activeTechId = state.techId ?? 'na';

  try {
    ctx.save();
    const scale = Math.min(width / 640, height / 490);
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);

    switch (state.engineId) {
      case 'wankel':
        drawWankelEngine(ctx, state);
        break;
      case 'twin_rotor':
        drawTwinRotorEngine(ctx, state);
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
      case 'inline_3':
        drawInlineMultiEngine(ctx, state, 3);
        break;
      case 'inline_4':
        drawInline4Engine(ctx, state);
        break;
      case 'inline_5':
        drawInlineMultiEngine(ctx, state, 5);
        break;
      case 'inline_6':
        drawInlineMultiEngine(ctx, state, 6);
        break;
      case 'v_twin':
        drawVTwinEngine(ctx, state);
        break;
      case 'flat_four':
        drawFlatFourEngine(ctx, state);
        break;
      case 'flat_six':
        drawFlatSixEngine(ctx, state);
        break;
      case 'v6':
        drawVCylinderEngine(ctx, state, 6);
        break;
      case 'v8':
        drawVCylinderEngine(ctx, state, 8);
        break;
      case 'v10':
        drawVMultiCylinderEngine(ctx, state, 10);
        break;
      case 'v12':
        drawVMultiCylinderEngine(ctx, state, 12);
        break;
      case 'w12':
        drawWCylinderEngine(ctx, state, 12);
        break;
      case 'w16':
        drawWCylinderEngine(ctx, state, 16);
        break;
      case 'h_block':
        drawHBlockEngine(ctx, state);
        break;
      case 'opposed_piston':
        drawOpposedPistonEngine(ctx, state);
        break;
      case 'gas_turbine':
        drawGasTurbineEngine(ctx, state);
        break;
    }

    drawEngineTechOverlay(
      ctx,
      width,
      height,
      state.techId,
      state.throttle ?? 0,
      state.rpm,
      state.angleDeg
    );
    state.particles.draw(ctx);
    ctx.restore();

    // Presentation dynamic overlays (highlighted parts, directional cues, context-sensitive callouts)
    if (activeHitRegions && state.presentation) {
      drawPresentationStageOverlay(
        ctx,
        width,
        height,
        activeHitRegions,
        state.presentation
      );
    }

    // Draw hover / selection highlight brackets in CSS pixel space
    if (activeHitRegions && (state.hoveredComponentId || state.selectedComponentId)) {
      for (const r of activeHitRegions) {
        const isSel = r.id === state.selectedComponentId;
        const isHov = r.id === state.hoveredComponentId && !isSel;
        if (!isSel && !isHov) continue;
        const bx = r.kind === 'circle' ? r.x - r.r : r.x;
        const by = r.kind === 'circle' ? r.y - r.r : r.y;
        drawSelectionHighlight(
          ctx,
          bx,
          by,
          r.w,
          r.h,
          isSel ? '#FBBF24' : 'rgba(56, 189, 248, 0.85)',
          isSel
        );
      }
    }
  } finally {
    activeBaseInv = null;
    activeHitRegions = undefined;
    activeTechId = 'na';
  }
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
  hitRect(ctx, 'intake_port', -192, -136, 98, 68);
  hitRect(ctx, 'exhaust_port', -192, 68, 98, 68);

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
  hitRect(ctx, 'spark_plug', 94, -32, 50, 64);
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
  hitCircle(ctx, 'rotor', kin.center.x, kin.center.y, R * 0.68);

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
  drawRotatingCue(ctx, kin.center.x, kin.center.y, 49, kin.rotorAngleRad - 0.5, 1.1, 'rgba(56, 189, 248, 0.7)');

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
    hitCircle(ctx, 'apex_seals', apex.x, apex.y, 13);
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
  hitCircle(ctx, 'stationary_gear', 0, 0, 24);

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
  drawRotatingCue(ctx, 0, 0, 16, kin.shaftAngleRad - 0.8, 1.4, 'rgba(245, 158, 11, 0.85)');
  hitCircle(ctx, 'eccentric_shaft', 0, 0, 15);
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
  drawTransparentCover(ctx, -56, deckY - 102, 112, 40, [8, 8, 2, 2]);
  drawPortPipe(-1, '#0C1829');
  drawPortPipe(1, '#191117');
  hitRect(ctx, 'intake_port', -165, deckY - 65, 118, 46);
  hitRect(ctx, 'exhaust_port', 47, deckY - 65, 118, 46);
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

  // Oil Sump + Crankcase bowl
  drawOilSump(ctx, -78, crankCenterY + 34, 156, 56, norm);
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
  hitRect(ctx, 'intake_valve', -42, deckY - 72, 32, 74);
  hitRect(ctx, 'exhaust_valve', 10, deckY - 72, 32, 74);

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
  hitRect(ctx, 'camshaft', -46, deckY - 102, 92, 32);

  drawSparkPlugBody(ctx, 0, deckY - 2, Math.PI);
  hitRect(ctx, 'spark_plug', -10, deckY - 28, 20, 36);
  const sparkDist = Math.abs(norm - 360);
  if (sparkDist < 22) {
    drawSparkArc(ctx, 0, deckY + 4, 0, 1, 1 - sparkDist / 22);
  }

  drawMachinedPiston(ctx, 0, pistonCrownY, (boreHalfW - 2.5) * 2, 50, 'up');
  hitRect(ctx, 'piston', -(boreHalfW - 2), pistonCrownY, (boreHalfW - 2) * 2, 50);
  drawIBeamRod(ctx, 0, wristPinY, crankPinX, crankPinY, 12, 13, 8.5);
  hitRect(ctx, 'connecting_rod', Math.min(0, crankPinX) - 12, Math.min(wristPinY, crankPinY), Math.abs(crankPinX) + 24, Math.abs(crankPinY - wristPinY) + 12);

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

  drawRotatingCue(ctx, 0, crankCenterY, 56, norm * DEG_TO_RAD - 0.9, 1.35, 'rgba(245, 158, 11, 0.8)');
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, crankCenterY, 50);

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
  hitRect(ctx, 'transfer_port', -boreHalfW - 36, transferPortTop - 6, 36, crankCenterY - transferPortTop - 20);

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
  hitRect(ctx, 'exhaust_port', boreHalfW, exhaustPortTop - 8, 86, 42);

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
  hitRect(ctx, 'reed_valve', -140, crankCenterY - 20, 82, 40);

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
  hitRect(ctx, 'spark_plug', -10, deckY - 28, 20, 36);
  const sparkDist = Math.min(norm, 360 - norm);
  if (sparkDist < 20) {
    drawSparkArc(ctx, 0, deckY + 4, 0, 1, 1 - sparkDist / 20);
  }

  drawMachinedPiston(ctx, 0, pistonCrownY, (boreHalfW - 2.5) * 2, pistonSkirtY - pistonCrownY, 'up');
  hitRect(ctx, 'piston', -(boreHalfW - 2), pistonCrownY, (boreHalfW - 2) * 2, pistonSkirtY - pistonCrownY);
  drawIBeamRod(ctx, 0, wristPinY, crankPinX, crankPinY, 10.5, 12, 8);
  hitRect(ctx, 'connecting_rod', Math.min(0, crankPinX) - 12, Math.min(wristPinY, crankPinY), Math.abs(crankPinX) + 24, Math.abs(crankPinY - wristPinY) + 12);

  // Rotating counterweight web inside crankcase
  ctx.save();
  ctx.translate(0, crankCenterY);
  ctx.rotate(norm * DEG_TO_RAD);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0.35, Math.PI - 0.35);
  ctx.lineTo(-9, -40);
  ctx.lineTo(9, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawRotatingCue(ctx, 0, crankCenterY, 54, norm * DEG_TO_RAD - 0.8, 1.3, 'rgba(245, 158, 11, 0.8)');
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, crankCenterY, 48);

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
    hitRect(ctx, 'intake_port', headOuterX + (dir === -1 ? -40 : 0), -36, 40, 26);
    hitRect(ctx, 'exhaust_port', headOuterX + (dir === -1 ? -40 : 0), 10, 40, 26);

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

    // Animated intake (top) & exhaust (bottom) poppet valves inside Boxer cylinder head
    const bankDeg = dir === -1 ? norm : normalizeAngle(norm + 360, 720);
    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(bankDeg);
    ctx.save();
    ctx.rotate(dir === -1 ? -Math.PI / 2 : Math.PI / 2);
    drawMiniValveAndCam(ctx, dir === -1 ? 18 : -18, -headDist, intakeLift, bankDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, dir === -1 ? -18 : 18, -headDist, exhaustLift, bankDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    ctx.restore();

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
    hitCircle(ctx, 'spark_plug', dir * headDist, 0, 14);
    if (sparkIntensity > 0.05) {
      drawSparkArc(ctx, dir * (headDist - 4), 0, -dir, 0, sparkIntensity);
    }

    drawMachinedPiston(ctx, crownX, 0, (boreHalfH - 2.5) * 2, 40, dir === -1 ? 'left' : 'right');
    hitCircle(ctx, 'piston', wristX, 0, boreHalfH * 0.85);

    const pinX = dir * (r * Math.cos(norm * DEG_TO_RAD));
    const pinY = dir === -1 ? r * Math.sin(norm * DEG_TO_RAD) : -r * Math.sin(norm * DEG_TO_RAD);
    drawIBeamRod(ctx, wristX, 0, pinX, pinY, 10, 11, 7.5);
    hitRect(ctx, 'connecting_rod', Math.min(wristX, pinX) - 8, Math.min(0, pinY) - 8, Math.abs(pinX - wristX) + 16, Math.abs(pinY) + 16);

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

  drawRotatingCue(ctx, 0, 0, 44, norm * DEG_TO_RAD - 0.8, 1.35, 'rgba(245, 158, 11, 0.78)');
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, 0, 40);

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

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    drawMiniValveAndCam(ctx, -13, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, 13, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    hitCircle(ctx, 'spark_plug', 0, -headDist - 4, 11);
    const sparkDist = Math.abs(cyl.cycleDeg - 360);
    if (sparkDist < 20) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, 1 - sparkDist / 20);
    }

    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2) * 2, 30, 'up');
    hitCircle(ctx, 'piston', 0, wristY, boreHalfW * 0.9);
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
  hitCircle(ctx, 'master_rod', crankPinX, crankPinY, knuckleR + 12);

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

  drawRotatingCue(ctx, 0, 0, 44, norm * DEG_TO_RAD - 0.7, 1.25, 'rgba(245, 158, 11, 0.8)');
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, 0, 22);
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

  // Cylinder block cutaway frame + transparent DOHC valve cover + oil sump
  drawMachinedWall(ctx, -182, deckY - 42, 364, 42, [6, 6, 0, 0], 'head');
  drawTransparentCover(ctx, -178, deckY - 76, 356, 36, [8, 8, 2, 2]);
  drawMachinedWall(ctx, -182, deckY, 364, crankCenterY - deckY + 40, [0, 0, 8, 8], 'aluminum');
  drawOilSump(ctx, -172, crankCenterY + 34, 344, 40, norm);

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
  hitRect(ctx, 'crankshaft', -168, crankCenterY - 26, 336, 52);

  // Left-side Toothed Timing Belt with animated teeth + Cam Gear + Crank Pulley
  const camGearY = deckY - 58;
  const beltX = -194;
  drawToothedBeltDrive(ctx, beltX, camGearY, crankCenterY, norm, 20, 12);
  hitRect(ctx, 'timing_belt', beltX - 24, camGearY - 22, 48, crankCenterY - camGearY + 38);

  // Right-side Spinning Flywheel with ring gear teeth
  ctx.save();
  ctx.translate(186, crankCenterY);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Animated starter ring teeth along rim
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  for (let t = -3; t <= 3; t++) {
    const ty = Math.sin(norm * DEG_TO_RAD + t * 0.45) * 40;
    ctx.beginPath();
    ctx.moveTo(-10, ty);
    ctx.lineTo(-14, ty);
    ctx.stroke();
  }
  hitRect(ctx, 'flywheel', -14, -48, 28, 96);
  ctx.restore();

  // Overhead camshaft spanning all 4 cylinders
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-194, camGearY);
  ctx.lineTo(160, camGearY);
  ctx.stroke();
  hitRect(ctx, 'camshaft', -164, camGearY - 14, 324, 28);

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

    // Animated intake & exhaust valves per cylinder
    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    const camRad = (cyl.cycleDeg * 0.5) * DEG_TO_RAD;
    drawMiniValveAndCam(ctx, cx - 15, deckY, intakeLift, camRad, '#38BDF8');
    drawMiniValveAndCam(ctx, cx + 15, deckY, exhaustLift, camRad - Math.PI * 0.5, '#FB7185');
    if (idx === 0) {
      hitRect(ctx, 'intake_valve', cx - 24, deckY - 40, 18, 42);
      hitRect(ctx, 'exhaust_valve', cx + 6, deckY - 40, 18, 42);
    }

    drawSparkPlugBody(ctx, cx, deckY - 2, Math.PI);
    if (idx === 0) hitRect(ctx, 'spark_plug', cx - 8, deckY - 24, 16, 30);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, cx, deckY + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, cx, crownY, (boreHalfW - 2.5) * 2, 34, 'up');
    hitRect(ctx, 'piston', cx - boreHalfW + 2, crownY, (boreHalfW - 2) * 2, 34);

    const pinX = cx + (kin.crankX * 0.25);
    const pinY = crankCenterY + kin.crankY;
    drawIBeamRod(ctx, cx, wristY, pinX, pinY, 8, 9, 6);
    hitRect(ctx, 'connecting_rod', Math.min(cx, pinX) - 8, wristY, Math.abs(pinX - cx) + 16, Math.max(18, pinY - wristY));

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
      const labelY = idx % 2 === 0 ? deckY - 92 : deckY - 116;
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

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    drawMiniValveAndCam(ctx, -18, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, 18, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    if (idx === 0) hitRect(ctx, 'camshaft', -30, -headDist - 46, 60, 26);

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    hitCircle(ctx, 'spark_plug', 0, -headDist - 4, 12);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2.5) * 2, 38, 'up');
    hitCircle(ctx, 'piston', 0, wristY, boreHalfW * 0.85);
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
  hitRect(ctx, 'intake_port', -24, -112, 48, 42);

  // Connecting rods meeting on single shared crankpin
  wristPts.forEach((w) => {
    drawIBeamRod(ctx, w.x, w.y, crankPinX, crankPinY, 10, 11, 7.5);
    hitCircle(ctx, 'connecting_rod', (w.x + crankPinX) * 0.5, (w.y + crankPinY) * 0.5, 18);
  });

  drawRotatingCue(ctx, 0, crankCenterY, 48, norm * DEG_TO_RAD - 0.8, 1.35, 'rgba(245, 158, 11, 0.8)');
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 10, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, crankCenterY, 42);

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

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(dir === -1 ? -Math.PI / 2 : Math.PI / 2);
    drawMiniValveAndCam(ctx, dir === -1 ? 11 : -11, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, dir === -1 ? -11 : 11, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    ctx.restore();

    drawSparkPlugBody(ctx, dir * headDist, cy, dir === -1 ? Math.PI / 2 : -Math.PI / 2);
    hitCircle(ctx, 'spark_plug', dir * headDist, cy, 12);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, dir * (headDist - 4), cy, -dir, 0, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, crownX, cy, (boreHalfH - 2) * 2, 28, dir === -1 ? 'left' : 'right');
    hitCircle(ctx, 'piston', wristX, cy, boreHalfH * 0.8);

    const pinX = dir * kin.crankX;
    const pinY = cy + kin.crankY * 0.25;
    drawIBeamRod(ctx, wristX, cy, pinX, pinY, 7.5, 8, 5.5);
    hitCircle(ctx, 'connecting_rod', (wristX + pinX) * 0.5, (cy + pinY) * 0.5, 14);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (state.showLabels) {
      drawCalloutTag(ctx, dir * 102, cy - boreHalfH - 28, `#${cyl.cylinderNumber} ${cyl.phase.toUpperCase()}`, pColor.stroke);
    }
  });

  hitRect(ctx, 'crankshaft', -24, -120, 48, 240);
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

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    drawMiniValveAndCam(ctx, -16, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, 16, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    if (dir === -1) {
      hitRect(ctx, 'camshaft', -28, -headDist - 44, 56, 26);
      hitRect(ctx, 'exhaust_port', -boreHalfW - 48, -headDist + 8, 38, 34);
    } else {
      hitRect(ctx, 'exhaust_port', boreHalfW + 10, -headDist + 8, 38, 34);
    }

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    hitCircle(ctx, 'spark_plug', 0, -headDist - 4, 12);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2) * 2, 34, 'up');
    hitCircle(ctx, 'piston', 0, wristY, boreHalfW * 0.85);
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
  hitRect(ctx, 'intake_port', -34, -114, 68, 40);

  // Connecting rods onto crank throws
  const crankPinX = r * Math.sin(norm * DEG_TO_RAD);
  const crankPinY = crankCenterY - r * Math.cos(norm * DEG_TO_RAD);
  const secondPinX = cylCount === 8 ? r * Math.sin((norm + 90) * DEG_TO_RAD) : crankPinX;
  const secondPinY = cylCount === 8 ? crankCenterY - r * Math.cos((norm + 90) * DEG_TO_RAD) : crankPinY;

  drawIBeamRod(ctx, wristPts[0].x, wristPts[0].y, crankPinX, crankPinY, 9, 10, 7);
  drawIBeamRod(ctx, wristPts[1].x, wristPts[1].y, secondPinX, secondPinY, 9, 10, 7);
  hitCircle(ctx, 'connecting_rod', (wristPts[0].x + crankPinX) * 0.5, (wristPts[0].y + crankPinY) * 0.5, 16);

  drawOilSump(ctx, -56, crankCenterY + 34, 112, 34, norm);
  drawRotatingCue(ctx, 0, crankCenterY, 44, norm * DEG_TO_RAD - 0.8, 1.35, 'rgba(245, 158, 11, 0.8)');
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
  hitCircle(ctx, 'crankshaft', 0, crankCenterY, 38);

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

/* ============================================================================
 * 11. TWIN-ROTOR WANKEL (13B)
 * ========================================================================== */
function drawRotorUnit(
  ctx: CanvasRenderingContext2D,
  kin: ReturnType<typeof getWankelKinematics>,
  R: number,
  e: number,
  label: string,
  state: RenderContextState,
  isPrimary: boolean
): void {
  const outerPts: { x: number; y: number }[] = [];
  const innerPts: { x: number; y: number }[] = [];
  const steps = 120;
  for (let i = 0; i < steps; i++) {
    const u = (i / steps) * Math.PI * 2;
    const pt = getWankelHousingPoint(u, R, e);
    innerPts.push(pt);
    const len = Math.hypot(pt.x, pt.y);
    outerPts.push({
      x: pt.x * ((len + 22) / len),
      y: pt.y * ((len + 22) / len),
    });
  }

  // Bronze cast epitrochoid housing with hatched cutaway + coolant jackets
  ctx.save();
  ctx.beginPath();
  outerPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  const hg = ctx.createLinearGradient(-R, -R, R, R);
  hg.addColorStop(0, '#9E834E');
  hg.addColorStop(0.5, '#6F5A32');
  hg.addColorStop(1, '#46381D');
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = '#C7AF7A';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  strokeSectionHatching(ctx, -R - 26, -R - 26, R + 26, R + 26, 7, 0.12);
  ctx.restore();

  // Housing perimeter bolts & water cooling passages
  for (let b = 0; b < 6; b++) {
    const u = (b * Math.PI) / 3 + 0.25;
    const hp = getWankelHousingPoint(u, R, e);
    const l = Math.hypot(hp.x, hp.y);
    drawHexBolt(ctx, hp.x * ((l + 15) / l), hp.y * ((l + 15) / l), 2.8);
  }

  // Inner chamber bore
  ctx.beginPath();
  innerPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Intake / Exhaust flow arrows on each rotor housing
  const hasIntake = kin.chambers.some((c) => c.phase === 'intake');
  const hasExhaust = kin.chambers.some((c) => c.phase === 'exhaust');
  drawFlowArrow(ctx, -R - 30, -R * 0.72, -R * 0.9, -R * 0.56, -R * 0.62, -R * 0.42, 'intake', hasIntake ? 0.94 : 0.4, 5.5);
  drawFlowArrow(ctx, -R * 0.62, R * 0.42, -R * 0.9, R * 0.56, -R - 32, R * 0.72, 'exhaust', hasExhaust ? 0.94 : 0.4, 5.5);
  if (isPrimary) {
    hitRect(ctx, 'intake_port', -R - 34, -R * 0.88, 56, 44);
    hitRect(ctx, 'exhaust_port', -R - 34, R * 0.42, 56, 44);
  }

  // Chamber phase highlights
  kin.chambers.forEach((ch, idx) => {
    const a1 = kin.apexes[idx];
    const a2 = kin.apexes[(idx + 1) % 3];
    const pColor = PHASE_COLORS[ch.phase];
    ctx.fillStyle = pColor.fill;
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    const arcSteps = 18;
    const u1 = a1.u;
    const u2 = a2.u > u1 ? a2.u : a2.u + Math.PI * 2;
    for (let s = 1; s <= arcSteps; s++) {
      const pt = getWankelHousingPoint(u1 + ((u2 - u1) * s) / arcSteps, R, e);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fill();
  });

  // Dual spark plugs on hot combustion wall + ignition arc
  drawSparkPlugBody(ctx, R - 2, -13, -Math.PI / 2);
  drawSparkPlugBody(ctx, R - 2, 13, -Math.PI / 2);
  if (isPrimary) hitRect(ctx, 'spark_plug', R - 16, -24, 34, 48);
  const sparkChamber = kin.chambers.find((c) => {
    const d = Math.abs(normalizeAngle(c.midDeg - 95 + 180, 360) - 180);
    return d < 18;
  });
  if (sparkChamber) {
    const d = Math.abs(normalizeAngle(sparkChamber.midDeg - 95 + 180, 360) - 180);
    const intensity = 1 - d / 18;
    drawSparkArc(ctx, R - 14, -13, -1, 0, intensity);
    drawSparkArc(ctx, R - 14, 13, -1, 0, intensity * 0.85);
  }

  // Triangular Reuleaux rotor body with metallic radial gradient & combustion pockets
  ctx.beginPath();
  kin.apexes.forEach((ap, i) => {
    const next = kin.apexes[(i + 1) % 3];
    const midAngle = ap.u + Math.PI / 3;
    const ctrlR = R * 0.78;
    const cx = kin.center.x + Math.sin(midAngle) * ctrlR;
    const cy = kin.center.y - Math.cos(midAngle) * ctrlR;
    if (i === 0) ctx.moveTo(ap.x, ap.y);
    ctx.quadraticCurveTo(cx, cy, next.x, next.y);
  });
  ctx.closePath();
  const rg = ctx.createRadialGradient(kin.center.x - 10, kin.center.y - 10, 6, kin.center.x, kin.center.y, R * 0.95);
  rg.addColorStop(0, '#E2E8F0');
  rg.addColorStop(0.55, '#94A3B8');
  rg.addColorStop(1, '#475569');
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.strokeStyle = '#F1F5F9';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (isPrimary) hitCircle(ctx, 'rotor', kin.center.x, kin.center.y, R * 0.62);

  // Apex seals
  kin.apexes.forEach((ap) => {
    const aAngle = Math.atan2(ap.y - kin.center.y, ap.x - kin.center.x);
    ctx.save();
    ctx.translate(ap.x, ap.y);
    ctx.rotate(aAngle);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(-4, -1.8, 5.5, 3.6, 1.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (isPrimary) hitCircle(ctx, 'apex_seals', ap.x, ap.y, 10);
  });

  // Internal phasing gear + stationary gear + eccentric lobe
  drawPrecisionGear(ctx, kin.center.x, kin.center.y, 26, 21, 20, kin.rotorAngleRad, 'rgba(100,116,139,0.4)', '#94A3B8', true);
  drawPrecisionGear(ctx, 0, 0, 15, 11, 14, 0, '#475569', '#CBD5E1');
  if (isPrimary) hitCircle(ctx, 'stationary_gear', 0, 0, 18);

  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  drawRotatingCue(ctx, 0, 0, 13, kin.shaftAngleRad - 0.7, 1.3, 'rgba(245, 158, 11, 0.85)');
  if (isPrimary) hitCircle(ctx, 'eccentric_shaft', 0, 0, 12);

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, R + 34, label, '#FBBF24');
  }
}

function drawTwinRotorEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const R = 76;
  const e = 11.5;
  const { rotor1, rotor2 } = getTwinRotorKinematics(state.angleDeg, R, e);

  ctx.save();
  ctx.translate(-22, -6);

  // Common eccentric shaft + center iron intermediate plate
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-148, 0);
  ctx.lineTo(148, 0);
  ctx.stroke();

  drawMachinedWall(ctx, -10, -84, 20, 168, 4, 'head');
  drawHexBolt(ctx, 0, -72, 2.8);
  drawHexBolt(ctx, 0, 72, 2.8);

  ctx.save();
  ctx.translate(-132, 0);
  drawRotorUnit(ctx, rotor1, R, e, 'ROTOR 1 (0°)', state, true);
  ctx.restore();

  ctx.save();
  ctx.translate(132, 0);
  drawRotorUnit(ctx, rotor2, R, e, 'ROTOR 2 (180°)', state, false);
  ctx.restore();

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, -124, 'SHARED ECCENTRIC SHAFT · 180° PHASED', '#38BDF8');
  }
  ctx.restore();
}

/* ============================================================================
 * 12, 13, 14. INLINE-3, INLINE-5 & INLINE-6 (Full DOHC + Timing + Sump)
 * ========================================================================== */
function drawInlineMultiEngine(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  cylCount: 3 | 5 | 6
): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const cyls =
    cylCount === 3
      ? getInline3CylinderStates(norm)
      : cylCount === 5
        ? getInline5CylinderStates(norm)
        : getInline6CylinderStates(norm);
  const r = 24;
  const L = 78;
  const crankCenterY = 98;
  const deckY = crankCenterY - (L + r) - 30;
  const xSpacing = cylCount === 6 ? 68 : cylCount === 5 ? 78 : 104;
  const totalSpan = (cylCount - 1) * xSpacing;
  const startX = -totalSpan / 2;
  const boreHalfW = cylCount === 6 ? 23 : cylCount === 5 ? 26 : 32;
  const blockW = totalSpan + boreHalfW * 2 + 44;

  ctx.save();
  ctx.translate(cylCount >= 5 ? -44 : -24, -14);
  ctx.scale(cylCount === 6 ? 0.86 : 0.92, cylCount === 6 ? 0.86 : 0.92);

  // Head + transparent DOHC valve cover + cylinder block + oil sump
  drawMachinedWall(ctx, -blockW / 2, deckY - 40, blockW, 40, [6, 6, 0, 0], 'head');
  drawTransparentCover(ctx, -blockW / 2 + 6, deckY - 72, blockW - 12, 34, [8, 8, 2, 2]);
  drawMachinedWall(ctx, -blockW / 2, deckY, blockW, crankCenterY - deckY + 38, [0, 0, 8, 8], 'aluminum');
  drawOilSump(ctx, -blockW / 2 + 12, crankCenterY + 32, blockW - 24, 36, norm);

  // Exhaust manifold collector exiting right
  const anyIntake = cyls.some((c) => c.phase === 'intake');
  const anyExhaust = cyls.some((c) => c.phase === 'exhaust');
  ctx.save();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(blockW / 2 - 12, deckY - 20);
  ctx.quadraticCurveTo(blockW / 2 + 44, deckY - 18, blockW / 2 + 58, deckY + 30);
  ctx.stroke();
  ctx.strokeStyle = '#191117';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(blockW / 2 - 12, deckY - 20);
  ctx.quadraticCurveTo(blockW / 2 + 44, deckY - 18, blockW / 2 + 58, deckY + 30);
  ctx.stroke();
  ctx.restore();
  drawFlowArrow(ctx, -blockW / 2 - 42, deckY - 24, -blockW / 2 - 16, deckY - 22, -blockW / 2 + 14, deckY - 20, 'intake', anyIntake ? 0.96 : 0.4, 6.5);
  drawFlowArrow(ctx, blockW / 2 + 10, deckY - 18, blockW / 2 + 44, deckY - 10, blockW / 2 + 64, deckY + 46, 'exhaust', anyExhaust ? 0.96 : 0.4, 6.5);

  // Crankcase cavity & shaft
  ctx.fillStyle = '#090E17';
  ctx.fillRect(-blockW / 2 + 10, crankCenterY - 28, blockW - 20, 56);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-blockW / 2 - 14, crankCenterY);
  ctx.lineTo(blockW / 2 + 18, crankCenterY);
  ctx.stroke();
  hitRect(ctx, 'crankshaft', -blockW / 2 + 10, crankCenterY - 24, blockW - 20, 48);

  // Left toothed timing belt drive
  const camGearY = deckY - 56;
  const beltX = -blockW / 2 - 14;
  drawToothedBeltDrive(ctx, beltX, camGearY, crankCenterY, norm, 18, 11);
  hitRect(ctx, 'timing_belt', beltX - 20, camGearY - 20, 40, crankCenterY - camGearY + 36);

  // Right flywheel
  ctx.save();
  ctx.translate(blockW / 2 + 12, crankCenterY);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  hitRect(ctx, 'flywheel', -12, -42, 24, 84);
  ctx.restore();

  // Overhead camshaft rail
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(beltX, camGearY);
  ctx.lineTo(blockW / 2 - 10, camGearY);
  ctx.stroke();
  hitRect(ctx, 'camshaft', -blockW / 2 + 6, camGearY - 12, blockW - 16, 24);

  cyls.forEach((cyl, idx) => {
    const cx = startX + idx * xSpacing;
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const wristY = crankCenterY - kin.pistonDistance;
    const crownY = wristY - 14;
    const pColor = PHASE_COLORS[cyl.phase];

    ctx.fillStyle = '#090E17';
    ctx.fillRect(cx - boreHalfW, deckY, boreHalfW * 2, crankCenterY - deckY - 10);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(cx - boreHalfW, deckY, boreHalfW * 2, crankCenterY - deckY - 10);

    ctx.fillStyle = pColor.fill;
    ctx.fillRect(cx - boreHalfW + 1, deckY + 1, boreHalfW * 2 - 2, Math.max(4, crownY - deckY));

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    const camRad = cyl.cycleDeg * 0.5 * DEG_TO_RAD;
    drawMiniValveAndCam(ctx, cx - boreHalfW * 0.48, deckY, intakeLift, camRad, '#38BDF8');
    drawMiniValveAndCam(ctx, cx + boreHalfW * 0.48, deckY, exhaustLift, camRad - Math.PI * 0.5, '#FB7185');
    if (idx === 0) {
      hitRect(ctx, 'intake_valve', cx - boreHalfW * 0.7, deckY - 38, 16, 40);
      hitRect(ctx, 'exhaust_valve', cx + boreHalfW * 0.2, deckY - 38, 16, 40);
    }

    drawSparkPlugBody(ctx, cx, deckY - 2, Math.PI);
    if (idx === 0) hitRect(ctx, 'spark_plug', cx - 8, deckY - 24, 16, 30);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, cx, deckY + 4, 0, 1, cyl.sparkIntensity);
    }

    drawMachinedPiston(ctx, cx, crownY, (boreHalfW - 2) * 2, 30, 'up');
    hitRect(ctx, 'piston', cx - boreHalfW + 2, crownY, (boreHalfW - 2) * 2, 30);

    const pinX = cx + kin.crankX * 0.22;
    const pinY = crankCenterY + kin.crankY;
    drawIBeamRod(ctx, cx, wristY, pinX, pinY, 7, 8, 5.5);
    hitRect(ctx, 'connecting_rod', Math.min(cx, pinX) - 7, wristY, Math.abs(pinX - cx) + 14, Math.max(16, pinY - wristY));

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (state.emitParticles && Math.random() < 0.25) {
      if (cyl.phase === 'power' && cyl.cycleDeg < 430) {
        state.particles.emit(cx - 24, deckY + 8, (Math.random() - 0.5) * 22, 36, 'spark', 2.1, 0.3);
      } else if (cyl.phase === 'exhaust') {
        state.particles.emit(blockW / 2 + 24, deckY - 12, 75, 42, 'exhaust', 2.2, 0.42);
      }
    }

    if (state.showLabels) {
      const labelY = idx % 2 === 0 ? deckY - 90 : deckY - 114;
      drawCalloutTag(ctx, cx, labelY, `#${cyl.cylinderNumber} ${cyl.phase.toUpperCase()}`, pColor.stroke, 'center', {
        x: cx,
        y: deckY - 42,
      });
    }
  });

  if (state.showLabels) {
    const order =
      cylCount === 3 ? '1-2-3' : cylCount === 5 ? '1-2-4-5-3' : '1-5-3-6-2-4';
    drawCalloutTag(ctx, 0, crankCenterY + 84, `INLINE-${cylCount} · FIRING ${order}`, '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 15. FLAT-SIX BOXER ENGINE
 * ========================================================================== */
function drawFlatSixEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const cyls = getFlatSixCylinderStates(norm);
  const r = 22;
  const L = 70;
  const boreHalfH = 22;
  const headDist = L + r + 22;

  ctx.save();
  ctx.translate(-24, -8);
  ctx.scale(0.9, 0.9);

  drawMachinedWall(ctx, -40, -138, 80, 276, 8, 'head');
  ctx.fillStyle = '#090E17';
  ctx.fillRect(-30, -130, 60, 260);

  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -142);
  ctx.lineTo(0, 142);
  ctx.stroke();
  hitRect(ctx, 'crankshaft', -24, -132, 48, 264);

  const pairY = [-84, 0, 84];
  const rightBank = [cyls[0], cyls[2], cyls[4]]; // #1, #3, #5
  const leftBank = [cyls[1], cyls[3], cyls[5]]; // #2, #4, #6

  const banks: { cyl: MultiCylinderState; dir: -1 | 1; cy: number }[] = [
    { cyl: leftBank[0], dir: -1, cy: pairY[0] },
    { cyl: rightBank[0], dir: 1, cy: pairY[0] },
    { cyl: leftBank[1], dir: -1, cy: pairY[1] },
    { cyl: rightBank[1], dir: 1, cy: pairY[1] },
    { cyl: leftBank[2], dir: -1, cy: pairY[2] },
    { cyl: rightBank[2], dir: 1, cy: pairY[2] },
  ];

  banks.forEach(({ cyl, dir, cy }) => {
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];
    const xStart = dir === -1 ? -headDist : 36;
    const wallLen = headDist - 36;

    drawMachinedWall(ctx, xStart, cy - boreHalfH - 12, wallLen, 12, 2, 'aluminum');
    drawMachinedWall(ctx, xStart, cy + boreHalfH, wallLen, 12, 2, 'aluminum');
    const headX = dir === -1 ? -headDist - 18 : headDist;
    drawMachinedWall(ctx, headX, cy - boreHalfH - 12, 18, (boreHalfH + 12) * 2, 3, 'head');

    drawFlowArrow(ctx, headX + dir * 48, cy - 15, headX + dir * 24, cy - 12, headX + dir * 6, cy - 8, 'intake', cyl.phase === 'intake' ? 0.95 : 0.3, 4.5);
    drawFlowArrow(ctx, headX + dir * 4, cy + 8, headX + dir * 24, cy + 12, headX + dir * 50, cy + 16, 'exhaust', cyl.phase === 'exhaust' ? 0.95 : 0.3, 4.5);
    if (cy === 0 && dir === -1) hitRect(ctx, 'intake_port', headX - 42, cy - 22, 42, 20);
    if (cy === 0 && dir === 1) hitRect(ctx, 'exhaust_port', headX, cy + 2, 42, 20);

    ctx.fillStyle = '#090E17';
    ctx.fillRect(xStart, cy - boreHalfH, wallLen, boreHalfH * 2);

    const wristX = dir * kin.pistonDistance;
    const crownX = wristX + dir * 12;
    ctx.fillStyle = pColor.fill;
    if (dir === -1) {
      ctx.fillRect(-headDist, cy - boreHalfH, Math.max(3, crownX + headDist), boreHalfH * 2);
    } else {
      ctx.fillRect(crownX, cy - boreHalfH, Math.max(3, headDist - crownX), boreHalfH * 2);
    }

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(dir === -1 ? -Math.PI / 2 : Math.PI / 2);
    drawMiniValveAndCam(ctx, dir === -1 ? 9 : -9, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, dir === -1 ? -9 : 9, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    ctx.restore();

    drawSparkPlugBody(ctx, dir * headDist, cy, dir === -1 ? Math.PI / 2 : -Math.PI / 2);
    if (cy === 0) hitCircle(ctx, 'spark_plug', dir * headDist, cy, 11);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, dir * (headDist - 4), cy, -dir, 0, cyl.sparkIntensity);
    }
    drawMachinedPiston(ctx, crownX, cy, (boreHalfH - 2) * 2, 26, dir === -1 ? 'left' : 'right');
    hitCircle(ctx, 'piston', wristX, cy, boreHalfH * 0.8);

    const pinX = dir * kin.crankX;
    const pinY = cy + kin.crankY * 0.22;
    drawIBeamRod(ctx, wristX, cy, pinX, pinY, 7, 7, 5);
    hitCircle(ctx, 'connecting_rod', (wristX + pinX) * 0.5, (cy + pinY) * 0.5, 13);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 5, 0, Math.PI * 2);
    ctx.fill();

    if (state.showLabels) {
      drawCalloutTag(ctx, dir * (headDist + 62), cy, `#${cyl.cylinderNumber} ${cyl.phase.toUpperCase()}`, pColor.stroke);
    }
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, 162, 'FLAT-SIX · FIRING 1-6-2-4-3-5', '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 16 & 17. V10 & V12
 * ========================================================================== */
function drawVMultiCylinderEngine(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  cylCount: 10 | 12
): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const allCyls = cylCount === 10 ? getV10CylinderStates(norm) : getV12CylinderStates(norm);
  const halfV = cylCount === 10 ? 45 : 30;
  const r = 28;
  const L = 90;
  const boreHalfW = 32;
  const headDist = L + r + 24;
  const crankCenterY = 66;

  ctx.save();
  ctx.translate(-32, -16);

  drawOilSump(ctx, -52, crankCenterY + 32, 104, 30, norm);
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 10;
  ctx.stroke();

  const frontPair = [allCyls[0], allCyls[1]];
  const wristPts: { x: number; y: number }[] = [];

  frontPair.forEach((cyl, idx) => {
    const bankDeg = idx === 0 ? -halfV : halfV;
    const bankRad = bankDeg * DEG_TO_RAD;
    const dir = idx === 0 ? -1 : 1;
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];

    ctx.save();
    ctx.translate(0, crankCenterY);
    ctx.rotate(bankRad);

    // Outer exhaust header + flow arrow
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(dir * (boreHalfW + 10), -headDist + 16);
    ctx.quadraticCurveTo(dir * (boreHalfW + 46), -headDist + 24, dir * (boreHalfW + 64), -headDist + 68);
    ctx.stroke();
    ctx.strokeStyle = '#191117';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(dir * (boreHalfW + 10), -headDist + 16);
    ctx.quadraticCurveTo(dir * (boreHalfW + 46), -headDist + 24, dir * (boreHalfW + 64), -headDist + 68);
    ctx.stroke();
    ctx.restore();

    const bankHasExhaust = allCyls.some((c) => c.bank === cyl.bank && c.phase === 'exhaust');
    drawFlowArrow(ctx, dir * (boreHalfW + 12), -headDist + 18, dir * (boreHalfW + 48), -headDist + 28, dir * (boreHalfW + 72), -headDist + 82, 'exhaust', bankHasExhaust ? 0.96 : 0.4, 6);
    hitRect(ctx, 'exhaust_port', dir === -1 ? -boreHalfW - 46 : boreHalfW + 8, -headDist + 6, 38, 36);

    drawMachinedWall(ctx, -boreHalfW - 14, -headDist, 14, headDist - 48, 2, 'aluminum');
    drawMachinedWall(ctx, boreHalfW, -headDist, 14, headDist - 48, 2, 'aluminum');
    drawMachinedWall(ctx, -boreHalfW - 16, -headDist - 20, (boreHalfW + 16) * 2, 20, [5, 5, 0, 0], 'head');

    ctx.fillStyle = '#090E17';
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, headDist - 46);

    const wristY = -kin.pistonDistance;
    const crownY = wristY - 16;
    ctx.fillStyle = pColor.fill;
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, Math.max(4, crownY + headDist));

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    drawMiniValveAndCam(ctx, -15, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, 15, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    if (idx === 0) hitRect(ctx, 'camshaft', -28, -headDist - 44, 56, 26);

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    hitCircle(ctx, 'spark_plug', 0, -headDist - 4, 12);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, cyl.sparkIntensity);
    }
    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2) * 2, 34, 'up');
    hitCircle(ctx, 'piston', 0, wristY, boreHalfW * 0.85);
    ctx.restore();

    wristPts.push({
      x: kin.pistonDistance * Math.sin(bankRad),
      y: crankCenterY - kin.pistonDistance * Math.cos(bankRad),
    });
  });

  // Central valley intake plenum
  const anyIntake = allCyls.some((c) => c.phase === 'intake');
  drawMachinedWall(ctx, -32, -104, 64, 26, 6, 'head');
  drawFlowArrow(ctx, 0, -142, 0, -108, -22, -62, 'intake', anyIntake ? 0.94 : 0.42, 5.5);
  drawFlowArrow(ctx, 0, -142, 0, -108, 22, -62, 'intake', anyIntake ? 0.94 : 0.42, 5.5);
  hitRect(ctx, 'intake_port', -34, -110, 68, 36);

  const crankPinX = r * Math.sin(norm * DEG_TO_RAD);
  const crankPinY = crankCenterY - r * Math.cos(norm * DEG_TO_RAD);
  wristPts.forEach((w, idx) => {
    drawIBeamRod(ctx, w.x, w.y, crankPinX, crankPinY, 8, 9, 6.5);
    if (idx === 0) hitCircle(ctx, 'connecting_rod', (w.x + crankPinX) * 0.5, (w.y + crankPinY) * 0.5, 16);
  });

  drawRotatingCue(ctx, 0, crankCenterY, 42, norm * DEG_TO_RAD - 0.8, 1.35, 'rgba(245, 158, 11, 0.8)');
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(crankPinX, crankPinY, 7, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, crankCenterY, 36);

  // Live firing strip across all 10 or 12 cylinders
  const cellW = cylCount === 12 ? 25 : 29;
  const gap = 4;
  const totalW = cylCount * cellW + (cylCount - 1) * gap;
  const startX = -totalW / 2;
  const stripY = 152;
  allCyls.forEach((c, idx) => {
    const bx = startX + idx * (cellW + gap);
    const pc = PHASE_COLORS[c.phase];
    ctx.fillStyle = pc.fill;
    ctx.strokeStyle = pc.stroke;
    ctx.lineWidth = c.phase === 'power' ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(bx, stripY, cellW, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F1F5F9';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${c.cylinderNumber}`, bx + cellW / 2, stripY + 12);
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, -162, cylCount === 10 ? '90° V10 · FIRING EVERY 72°' : '60° V12 · FIRING EVERY 60°', '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 18 & 19. W12 & W16 STAGGERED VR-BANK CUTAWAY
 * ========================================================================== */
function drawWCylinderEngine(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  cylCount: 12 | 16
): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const allCyls = getWMultiCylinderStates(norm, cylCount);
  const r = 24;
  const L = 82;
  const boreHalfW = 24;
  const headDist = L + r + 20;
  const crankCenterY = 74;

  ctx.save();
  ctx.translate(-34, -14);

  drawOilSump(ctx, -48, crankCenterY + 30, 96, 28, norm);
  ctx.beginPath();
  ctx.arc(0, crankCenterY, 54, 0, Math.PI * 2);
  ctx.fillStyle = '#090E17';
  ctx.fill();
  ctx.strokeStyle = '#5B6B82';
  ctx.lineWidth = 9;
  ctx.stroke();

  const bankDegs = [-44, -26, 26, 44];
  const pinX = r * Math.sin(norm * DEG_TO_RAD);
  const pinY = crankCenterY - r * Math.cos(norm * DEG_TO_RAD);

  bankDegs.forEach((deg, idx) => {
    const cyl = allCyls[idx];
    const rad = deg * DEG_TO_RAD;
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];

    ctx.save();
    ctx.translate(0, crankCenterY);
    ctx.rotate(rad);

    drawMachinedWall(ctx, -boreHalfW - 10, -headDist, 10, headDist - 42, 2, 'aluminum');
    drawMachinedWall(ctx, boreHalfW, -headDist, 10, headDist - 42, 2, 'aluminum');
    drawMachinedWall(ctx, -boreHalfW - 12, -headDist - 16, (boreHalfW + 12) * 2, 16, [4, 4, 0, 0], 'head');

    ctx.fillStyle = '#090E17';
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, headDist - 40);

    const wristY = -kin.pistonDistance;
    const crownY = wristY - 14;
    ctx.fillStyle = pColor.fill;
    ctx.fillRect(-boreHalfW, -headDist, boreHalfW * 2, Math.max(4, crownY + headDist));

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    drawMiniValveAndCam(ctx, -11, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, 11, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    if (idx === 0) hitRect(ctx, 'camshaft', -22, -headDist - 42, 44, 24);

    drawSparkPlugBody(ctx, 0, -headDist, Math.PI);
    if (idx === 0) hitCircle(ctx, 'spark_plug', 0, -headDist - 4, 11);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, 0, -headDist + 4, 0, 1, cyl.sparkIntensity);
    }
    drawMachinedPiston(ctx, 0, crownY, (boreHalfW - 2) * 2, 28, 'up');
    hitCircle(ctx, 'piston', 0, wristY, boreHalfW * 0.85);
    ctx.restore();

    const wx = kin.pistonDistance * Math.sin(rad);
    const wy = crankCenterY - kin.pistonDistance * Math.cos(rad);
    drawIBeamRod(ctx, wx, wy, pinX, pinY, 6, 7, 5);
    if (idx === 0) hitCircle(ctx, 'connecting_rod', (wx + pinX) * 0.5, (wy + pinY) * 0.5, 14);
  });

  // Central intake + outer exhaust directional arrows
  const anyIntake = allCyls.some((c) => c.phase === 'intake');
  const anyExhaust = allCyls.some((c) => c.phase === 'exhaust');
  drawFlowArrow(ctx, 0, -142, 0, -112, 0, -68, 'intake', anyIntake ? 0.94 : 0.4, 5.5);
  drawFlowArrow(ctx, -124, -46, -158, -56, -190, -34, 'exhaust', anyExhaust ? 0.92 : 0.36, 5.5);
  drawFlowArrow(ctx, 124, -46, 158, -56, 190, -34, 'exhaust', anyExhaust ? 0.92 : 0.36, 5.5);
  hitRect(ctx, 'intake_port', -24, -122, 48, 38);
  hitRect(ctx, 'exhaust_port', 124, -68, 56, 40);

  drawRotatingCue(ctx, 0, crankCenterY, 38, norm * DEG_TO_RAD - 0.8, 1.35, 'rgba(245, 158, 11, 0.8)');
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(pinX, pinY, 6.5, 0, Math.PI * 2);
  ctx.fill();
  hitCircle(ctx, 'crankshaft', 0, crankCenterY, 34);

  // Live firing strip
  const cellW = cylCount === 16 ? 22 : 26;
  const gap = 3;
  const totalW = cylCount * cellW + (cylCount - 1) * gap;
  const startX = -totalW / 2;
  const stripY = 154;
  allCyls.forEach((c, idx) => {
    const bx = startX + idx * (cellW + gap);
    const pc = PHASE_COLORS[c.phase];
    ctx.fillStyle = pc.fill;
    ctx.strokeStyle = pc.stroke;
    ctx.lineWidth = c.phase === 'power' ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(bx, stripY, cellW, 22, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F1F5F9';
    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${c.cylinderNumber}`, bx + cellW / 2, stripY + 11);
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, -158, cylCount === 12 ? 'W12 · TWIN STAGGERED VR6' : 'W16 · TWIN STAGGERED VR8', '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 20. TWIN-CRANK H-4 ENGINE
 * ========================================================================== */
function drawHBlockEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const norm = normalizeAngle(state.angleDeg, 720);
  const cyls = getHBlockCylinderStates(norm);
  const r = 24;
  const L = 74;
  const boreHalfH = 24;
  const headDist = L + r + 22;
  const bankY = [-66, 66];

  ctx.save();
  ctx.translate(-22, -6);

  // Shared vertical housing + central coupling gears
  drawMachinedWall(ctx, -46, -124, 92, 248, 8, 'head');
  ctx.fillStyle = '#090E17';
  ctx.fillRect(-36, -116, 72, 232);

  drawPrecisionGear(ctx, 0, -66, 22, 16, 18, norm * DEG_TO_RAD, '#475569', '#CBD5E1');
  drawPrecisionGear(ctx, 0, 0, 26, 18, 22, -norm * DEG_TO_RAD, '#64748B', '#F59E0B');
  drawPrecisionGear(ctx, 0, 66, 22, 16, 18, norm * DEG_TO_RAD, '#475569', '#CBD5E1');
  drawRotatingCue(ctx, 0, -66, 26, norm * DEG_TO_RAD - 0.6, 1.2, 'rgba(56, 189, 248, 0.8)');
  drawRotatingCue(ctx, 0, 0, 30, -norm * DEG_TO_RAD + 0.6, 1.2, 'rgba(245, 158, 11, 0.85)', true);
  drawRotatingCue(ctx, 0, 66, 26, norm * DEG_TO_RAD - 0.6, 1.2, 'rgba(56, 189, 248, 0.8)');
  hitRect(ctx, 'crank_gears', -30, -90, 60, 180);

  const layout: { cyl: MultiCylinderState; dir: -1 | 1; cy: number }[] = [
    { cyl: cyls[1], dir: -1, cy: bankY[0] },
    { cyl: cyls[0], dir: 1, cy: bankY[0] },
    { cyl: cyls[3], dir: -1, cy: bankY[1] },
    { cyl: cyls[2], dir: 1, cy: bankY[1] },
  ];

  layout.forEach(({ cyl, dir, cy }) => {
    const kin = getSliderCrankKinematics(cyl.cycleDeg, r, L);
    const pColor = PHASE_COLORS[cyl.phase];
    const xStart = dir === -1 ? -headDist : 40;
    const wallLen = headDist - 40;

    drawMachinedWall(ctx, xStart, cy - boreHalfH - 12, wallLen, 12, 2, 'aluminum');
    drawMachinedWall(ctx, xStart, cy + boreHalfH, wallLen, 12, 2, 'aluminum');
    const headX = dir === -1 ? -headDist - 18 : headDist;
    drawMachinedWall(ctx, headX, cy - boreHalfH - 12, 18, (boreHalfH + 12) * 2, 3, 'head');

    drawFlowArrow(ctx, headX + dir * 48, cy - 16, headX + dir * 24, cy - 12, headX + dir * 6, cy - 8, 'intake', cyl.phase === 'intake' ? 0.95 : 0.3, 4.8);
    drawFlowArrow(ctx, headX + dir * 4, cy + 8, headX + dir * 24, cy + 12, headX + dir * 50, cy + 18, 'exhaust', cyl.phase === 'exhaust' ? 0.95 : 0.3, 4.8);
    if (cy < 0 && dir === -1) hitRect(ctx, 'intake_port', headX - 44, cy - 22, 44, 22);
    if (cy > 0 && dir === 1) hitRect(ctx, 'exhaust_port', headX, cy + 2, 44, 22);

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

    const { intakeLift, exhaustLift } = getFourStrokeValveLifts(cyl.cycleDeg);
    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(dir === -1 ? -Math.PI / 2 : Math.PI / 2);
    drawMiniValveAndCam(ctx, dir === -1 ? 10 : -10, -headDist, intakeLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD, '#38BDF8');
    drawMiniValveAndCam(ctx, dir === -1 ? -10 : 10, -headDist, exhaustLift, cyl.cycleDeg * 0.5 * DEG_TO_RAD - Math.PI * 0.5, '#FB7185');
    ctx.restore();

    drawSparkPlugBody(ctx, dir * headDist, cy, dir === -1 ? Math.PI / 2 : -Math.PI / 2);
    if (cy < 0 && dir === 1) hitCircle(ctx, 'spark_plug', dir * headDist, cy, 12);
    if (cyl.sparkIntensity > 0.05) {
      drawSparkArc(ctx, dir * (headDist - 4), cy, -dir, 0, cyl.sparkIntensity);
    }
    drawMachinedPiston(ctx, crownX, cy, (boreHalfH - 2) * 2, 28, dir === -1 ? 'left' : 'right');
    hitCircle(ctx, 'piston', wristX, cy, boreHalfH * 0.8);

    const pinX = dir * kin.crankX;
    const pinY = cy + kin.crankY;
    drawIBeamRod(ctx, wristX, cy, pinX, pinY, 7, 8, 5);
    if (cy < 0 && dir === -1) hitCircle(ctx, 'connecting_rod', (wristX + pinX) * 0.5, (cy + pinY) * 0.5, 14);
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, 0, -148, 'TWIN GEARED CRANKS · CENTRAL OUTPUT', '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 21. OPPOSED-PISTON 2-STROKE ENGINE
 * ========================================================================== */
function drawOpposedPistonEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const op = getOpposedPistonState(state.angleDeg);
  const r = 30;
  const L = 86;
  const boreHalfH = 34;
  const crankX = 166;

  const leftKin = getSliderCrankKinematics(op.leftCrankDeg, r, L);
  const rightKin = getSliderCrankKinematics(op.rightCrankDeg, r, L);
  const pColor = PHASE_COLORS[op.phase];

  ctx.save();
  ctx.translate(-14, -12);

  // Intake airbox plenum (left) & Exhaust collector manifold (right)
  drawMachinedWall(ctx, -112, -boreHalfH - 36, 48, 18, 4, 'head');
  drawMachinedWall(ctx, 64, boreHalfH + 18, 48, 18, 4, 'head');

  // Long headless cylinder liner
  drawMachinedWall(ctx, -120, -boreHalfH - 18, 240, 18, 3, 'aluminum');
  drawMachinedWall(ctx, -120, boreHalfH, 240, 18, 3, 'aluminum');

  // Intake (left) & Exhaust (right) uniflow scavenging ports
  drawFlowArrow(ctx, -104, -boreHalfH - 52, -96, -boreHalfH - 22, -74, -boreHalfH + 18, 'intake', op.phase === 'intake' ? 0.96 : 0.35, 6.5);
  drawFlowArrow(ctx, 74, boreHalfH - 18, 96, boreHalfH + 22, 108, boreHalfH + 54, 'exhaust', op.phase === 'exhaust' ? 0.96 : 0.35, 6.5);
  hitRect(ctx, 'intake_port', -116, -boreHalfH - 42, 54, 42);
  hitRect(ctx, 'exhaust_port', 62, boreHalfH, 54, 42);

  ctx.fillStyle = '#090E17';
  ctx.fillRect(-120, -boreHalfH, 240, boreHalfH * 2);

  const leftWristX = -crankX + leftKin.pistonDistance;
  const leftCrownX = leftWristX + 16;
  const rightWristX = crankX - rightKin.pistonDistance;
  const rightCrownX = rightWristX - 16;

  // Combustion dome directly between the two piston crowns
  ctx.fillStyle = pColor.fill;
  ctx.fillRect(leftCrownX, -boreHalfH, Math.max(6, rightCrownX - leftCrownX), boreHalfH * 2);
  hitRect(ctx, 'uniflow_chamber', -28, -boreHalfH, 56, boreHalfH * 2);

  if (state.emitParticles && Math.random() < Math.min(0.85, 0.2 + state.rpm / 6000)) {
    if (op.phase === 'intake') {
      state.particles.emit(-86, -boreHalfH + 6, 85, 22, 'intake', 2.3, 0.48);
    } else if (op.phase === 'power' && op.sparkIntensity > 0.1) {
      state.particles.emit((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 28, (Math.random() - 0.5) * 55, (Math.random() - 0.5) * 40, 'spark', 2.4, 0.32);
    } else if (op.phase === 'exhaust') {
      state.particles.emit(84, boreHalfH - 8, 55, 65, 'exhaust', 2.6, 0.5);
    }
  }

  // Central side spark/injector
  drawSparkPlugBody(ctx, 0, -boreHalfH, Math.PI);
  hitCircle(ctx, 'spark_plug', 0, -boreHalfH - 4, 13);
  if (op.sparkIntensity > 0.05) {
    drawSparkArc(ctx, 0, -boreHalfH + 4, 0, 1, op.sparkIntensity);
  }

  drawMachinedPiston(ctx, leftCrownX, 0, (boreHalfH - 2) * 2, 34, 'right');
  drawMachinedPiston(ctx, rightCrownX, 0, (boreHalfH - 2) * 2, 34, 'left');
  hitCircle(ctx, 'piston', leftWristX, 0, boreHalfH * 0.85);
  hitCircle(ctx, 'piston', rightWristX, 0, boreHalfH * 0.85);

  // Left & Right Crankshafts with counterweights and rotation cues
  [
    { cx: -crankX, kin: leftKin, deg: op.leftCrankDeg, wx: leftWristX, dir: 1 },
    { cx: crankX, kin: rightKin, deg: op.rightCrankDeg, wx: rightWristX, dir: -1 },
  ].forEach(({ cx, kin, deg, wx, dir }, idx) => {
    ctx.beginPath();
    ctx.arc(cx, 0, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#090E17';
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, 0);
    ctx.rotate(dir * deg * DEG_TO_RAD);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0.4, Math.PI - 0.4);
    ctx.lineTo(-7, -28);
    ctx.lineTo(7, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawRotatingCue(ctx, cx, 0, 48, dir * deg * DEG_TO_RAD - 0.6, 1.2, 'rgba(245, 158, 11, 0.8)', dir < 0);

    const pinX = cx + dir * kin.crankX;
    const pinY = kin.crankY;
    drawIBeamRod(ctx, wx, 0, pinX, pinY, 9, 10, 7);
    if (idx === 0) hitCircle(ctx, 'connecting_rod', (wx + pinX) * 0.5, pinY * 0.5, 16);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(pinX, pinY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(cx, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    hitCircle(ctx, 'crankshaft', cx, 0, 38);
  });

  if (state.showLabels) {
    drawCalloutTag(ctx, -166, 68, 'INTAKE CRANK (0°)', '#38BDF8');
    drawCalloutTag(ctx, 166, 68, 'EXHAUST CRANK (+12°)', '#FB7185');
    drawCalloutTag(ctx, 0, -96, 'HEADLESS UNIFLOW CHAMBER', '#FBBF24');
  }
  ctx.restore();
}

/* ============================================================================
 * 22. BRAYTON GAS TURBINE ENGINE (Multi-Stage Airfoils + Annular Combustor)
 * ========================================================================== */
function drawGasTurbineEngine(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const gt = getGasTurbineState(state.angleDeg);
  const spin = gt.rotorAngleDeg * DEG_TO_RAD;
  const throttle = state.throttle ?? 0;

  ctx.save();
  ctx.translate(-16, -14);

  // Outer nacelle cutaway casing with metallic bevel
  const nacelleGrad = ctx.createLinearGradient(0, -102, 0, 102);
  nacelleGrad.addColorStop(0, '#334155');
  nacelleGrad.addColorStop(0.5, '#0B1220');
  nacelleGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = nacelleGrad;
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-214, -92);
  ctx.quadraticCurveTo(-130, -100, -40, -68);
  ctx.lineTo(66, -78);
  ctx.lineTo(154, -58);
  ctx.lineTo(214, -36);
  ctx.lineTo(214, 36);
  ctx.lineTo(154, 58);
  ctx.lineTo(66, 78);
  ctx.lineTo(-40, 68);
  ctx.quadraticCurveTo(-130, 100, -214, 92);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner gas duct core
  ctx.fillStyle = '#090D16';
  ctx.beginPath();
  ctx.moveTo(-206, -80);
  ctx.quadraticCurveTo(-128, -86, -40, -56);
  ctx.lineTo(64, -66);
  ctx.lineTo(148, -48);
  ctx.lineTo(206, -28);
  ctx.lineTo(206, 28);
  ctx.lineTo(148, 48);
  ctx.lineTo(64, 66);
  ctx.lineTo(-40, 56);
  ctx.quadraticCurveTo(-128, 86, -206, 80);
  ctx.closePath();
  ctx.fill();

  // Thermodynamic zone glows
  const drawZoneGlow = (x: number, w: number, h: number, phase: StrokePhase) => {
    ctx.fillStyle = PHASE_COLORS[phase].fill;
    ctx.fillRect(x, -h, w, h * 2);
  };
  drawZoneGlow(-200, 68, 72, 'intake');
  drawZoneGlow(-132, 108, 54, 'compression');
  drawZoneGlow(-24, 114, 58, 'power');
  drawZoneGlow(90, 110, 42, 'exhaust');

  // Central spinning spool shaft + nose spinner cone
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-228, 0);
  ctx.quadraticCurveTo(-206, -18, -184, -18);
  ctx.lineTo(-184, 18);
  ctx.quadraticCurveTo(-206, 18, -228, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const shaftGrad = ctx.createLinearGradient(0, -10, 0, 10);
  shaftGrad.addColorStop(0, '#64748B');
  shaftGrad.addColorStop(0.5, '#E2E8F0');
  shaftGrad.addColorStop(1, '#334155');
  ctx.fillStyle = shaftGrad;
  ctx.fillRect(-186, -9, 344, 18);

  // Exhaust center plug cone
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(156, -18);
  ctx.lineTo(222, 0);
  ctx.lineTo(156, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Alternating Rotor Airfoils + Stationary Stator Guide Vanes
  const compressorStages = [
    { x: -176, h: 74, color: '#38BDF8', isFan: true },
    { x: -136, h: 64, color: '#38BDF8', isFan: false },
    { x: -102, h: 56, color: '#7DD3FC', isFan: false },
    { x: -70, h: 48, color: '#FBBF24', isFan: false },
    { x: -40, h: 42, color: '#FBBF24', isFan: false },
  ];
  compressorStages.forEach((st, idx) => {
    // Rotating airfoil blades
    ctx.save();
    for (let b = -3; b <= 3; b++) {
      const yOff = Math.sin(spin + idx * 0.55 + b * 0.9) * (st.h - 14);
      ctx.fillStyle = st.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(st.x, yOff, st.isFan ? 6 : 4, 9, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Stationary stator guide vane row right after rotor stage
    if (idx < compressorStages.length - 1) {
      const sx = st.x + 16;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 2;
      for (let sy = -st.h + 10; sy <= st.h - 10; sy += 16) {
        if (Math.abs(sy) < 12) continue;
        ctx.beginPath();
        ctx.moveTo(sx - 3, sy - 2);
        ctx.lineTo(sx + 3, sy + 2);
        ctx.stroke();
      }
    }
  });
  hitRect(ctx, 'inlet_fan', -210, -82, 54, 164);
  hitRect(ctx, 'compressor', -144, -68, 114, 136);

  // Annular Combustor liner + fuel nozzles + flame plasma
  const flameIntensity = 0.68 + throttle * 0.32;
  [-36, 36].forEach((cy) => {
    // Fuel spray injector nozzle
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-16, cy - 3, 16, 6);
    const fg = ctx.createRadialGradient(22, cy, 4, 28, cy, 48);
    fg.addColorStop(0, `rgba(255, 251, 214, ${0.9 * flameIntensity})`);
    fg.addColorStop(0.4, `rgba(249, 115, 22, ${0.72 * flameIntensity})`);
    fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(26, cy, 46, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  hitRect(ctx, 'combustor', -24, -62, 108, 124);

  // Multi-stage power turbine wheels
  const turbineStages = [
    { x: 96, h: 52, color: '#F97316' },
    { x: 126, h: 56, color: '#FB7185' },
    { x: 152, h: 52, color: '#FB7185' },
  ];
  turbineStages.forEach((st, idx) => {
    for (let b = -3; b <= 3; b++) {
      const yOff = Math.sin(spin + idx * 0.7 + b * 0.9) * (st.h - 14);
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.ellipse(st.x, yOff, 4.5, 9, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  hitRect(ctx, 'turbine', 88, -62, 118, 124);

  // Continuous airflow & jet exhaust particles
  if (state.emitParticles && Math.random() < Math.min(0.95, 0.35 + throttle * 0.6)) {
    state.particles.emit(-222, (Math.random() - 0.5) * 90, 180 + throttle * 90, 0, 'intake', 2.2, 0.45);
    state.particles.emit(12, Math.random() < 0.5 ? -36 : 36, 140 + throttle * 80, (Math.random() - 0.5) * 18, 'spark', 2.4, 0.34);
    state.particles.emit(168, (Math.random() - 0.5) * 34, 210 + throttle * 110, (Math.random() - 0.5) * 18, 'exhaust', 2.7, 0.42);
  }

  drawFlowArrow(ctx, -252, -26, -216, -20, -184, -14, 'intake', 0.95, 7);
  drawFlowArrow(ctx, -252, 26, -216, 20, -184, 14, 'intake', 0.95, 7);
  drawFlowArrow(ctx, 174, 0, 216, 0, 256, 0, 'exhaust', 0.98, 8.5);

  if (state.showLabels) {
    drawCalloutTag(ctx, -176, -110, 'INLET FAN', '#38BDF8');
    drawCalloutTag(ctx, -84, -90, 'AXIAL COMPRESSOR', '#FBBF24');
    drawCalloutTag(ctx, 26, -98, 'COMBUSTOR', '#F97316');
    drawCalloutTag(ctx, 134, -84, 'TURBINE & NOZZLE', '#FB7185');
  }
  ctx.restore();
}
