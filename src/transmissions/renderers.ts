import { drawBlueprintBackground } from '../engines/renderers';
import { EV_FINAL_RATIO, MANUAL_RATIOS } from './catalog';
import { AMT_RATIOS, DCT_RATIOS, TransmissionSimState } from './kinematics';
import {
  CanvasHitRegion,
  drawSelectionHighlight,
  registerCircleHit,
  registerRectHit,
} from '../types/components';

export interface TransmissionRenderOptions {
  hitRegions?: CanvasHitRegion[];
  selectedComponentId?: string | null;
  hoveredComponentId?: string | null;
}

let activeBaseInv: DOMMatrix | null = null;
let activeHitRegions: CanvasHitRegion[] | undefined;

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

function drawTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color = '#94A3B8'
): void {
  ctx.save();
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(11, 16, 26, 0.92)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 10, w, 20, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawMachinedCasing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 14
): void {
  ctx.save();
  // Outer cast-aluminum bezel
  const outerGrad = ctx.createLinearGradient(x, y, x, y + h);
  outerGrad.addColorStop(0, '#273449');
  outerGrad.addColorStop(0.5, '#172031');
  outerGrad.addColorStop(1, '#111827');
  ctx.fillStyle = outerGrad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();

  // Cutaway section hatching along the casing rim
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, Math.max(4, radius - 2));
  ctx.clip();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let d = -h; d < w + h; d += 12) {
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h, y + h);
    ctx.stroke();
  }
  ctx.restore();

  // Recessed interior cavity
  const innerPad = 10;
  const innerGrad = ctx.createLinearGradient(x, y + innerPad, x, y + h - innerPad);
  innerGrad.addColorStop(0, '#0B101B');
  innerGrad.addColorStop(0.7, '#0D1422');
  innerGrad.addColorStop(1, '#111827');
  ctx.fillStyle = innerGrad;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(
    x + innerPad,
    y + innerPad,
    w - innerPad * 2,
    h - innerPad * 2,
    Math.max(4, radius - 6)
  );
  ctx.fill();
  ctx.stroke();

  // Oil bath floor hint at bottom of sump
  ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
  ctx.beginPath();
  ctx.roundRect(
    x + innerPad + 2,
    y + h - innerPad - 14,
    w - innerPad * 2 - 4,
    12,
    4
  );
  ctx.fill();

  // Perimeter flange bolts
  const boltOffsets = [
    [x + 6, y + 6],
    [x + w - 6, y + 6],
    [x + 6, y + h - 6],
    [x + w - 6, y + h - 6],
    [x + w / 2, y + 5.5],
    [x + w / 2, y + h - 5.5],
  ];
  for (const [bx, by] of boltOffsets) {
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(bx, by, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBearingRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  halfH: number,
  angleRad: number
): void {
  ctx.save();
  const w = 11;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - halfH, w, halfH * 2, 2);
  ctx.fill();
  ctx.stroke();

  // Upper & lower ball bearing race balls
  const ballShift = Math.sin(angleRad * 0.5) * 1.6;
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.arc(x, y - halfH + 4 + ballShift * 0.4, 2.5, 0, Math.PI * 2);
  ctx.arc(x, y + halfH - 4 - ballShift * 0.4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShaft3D(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  halfH: number,
  angleRad: number,
  accentColor = '#94A3B8',
  hollowOuter = false
): void {
  ctx.save();
  const len = x2 - x1;
  const g = ctx.createLinearGradient(0, y - halfH, 0, y + halfH);
  g.addColorStop(0, '#334155');
  g.addColorStop(0.35, '#CBD5E1');
  g.addColorStop(0.55, '#E2E8F0');
  g.addColorStop(1, '#1E293B');

  ctx.fillStyle = g;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = hollowOuter ? 1.8 : 1.1;
  ctx.beginPath();
  ctx.roundRect(x1, y - halfH, len, halfH * 2, 2);
  ctx.fill();
  ctx.stroke();

  // Animated spline/rotation ticks showing shaft rotation speed & direction
  ctx.save();
  ctx.beginPath();
  ctx.rect(x1 + 2, y - halfH + 1, len - 4, halfH * 2 - 2);
  ctx.clip();
  ctx.strokeStyle = accentColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.2;
  const phase = ((angleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  for (let sx = x1 + 8; sx < x2 - 6; sx += 18) {
    const offset = Math.sin(phase + sx * 0.05) * (halfH * 0.72);
    ctx.beginPath();
    ctx.moveTo(sx - 3, y + offset);
    ctx.lineTo(sx + 3, y + offset);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawGearWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  teeth: number,
  angleRad: number,
  fill: string,
  stroke: string,
  innerAccent?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);

  const toothDepth = Math.max(3.5, Math.min(6.5, radius * 0.14));
  const outerR = radius + toothDepth * 0.55;
  const rootR = radius - toothDepth * 0.45;

  // Metallic radial gradient for 2.5D gear face
  const g = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, radius * 0.1, 0, 0, outerR);
  g.addColorStop(0, '#475569');
  g.addColorStop(0.65, fill);
  g.addColorStop(1, '#0F172A');

  ctx.fillStyle = g;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const steps = teeth * 4;
  for (let i = 0; i < steps; i++) {
    const a = (i * Math.PI * 2) / steps;
    const mod = i % 4;
    const r = mod === 1 || mod === 2 ? outerR : rootR;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Recessed machined web + lightening holes
  if (radius >= 20) {
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, rootR * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    const holeCount = radius >= 48 ? 6 : 4;
    const holeOrbit = radius * 0.52;
    const holeR = Math.max(3, radius * 0.14);
    ctx.fillStyle = '#090D16';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 1;
    for (let h = 0; h < holeCount; h++) {
      const ha = (h * Math.PI * 2) / holeCount;
      ctx.beginPath();
      ctx.arc(Math.cos(ha) * holeOrbit, Math.sin(ha) * holeOrbit, holeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Small pinion cross spokes
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.55, 0);
    ctx.lineTo(radius * 0.55, 0);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(0, radius * 0.55);
    ctx.stroke();
  }

  // Rotation marker notch on rim so angular speed is obvious
  ctx.fillStyle = innerAccent ?? stroke;
  ctx.beginPath();
  ctx.arc(rootR * 0.85, 0, Math.max(2.2, radius * 0.08), 0, Math.PI * 2);
  ctx.fill();

  // Center shaft hub bore
  ctx.fillStyle = '#0B101A';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(5, radius * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHelicalGearSide(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  halfH: number,
  w: number,
  angleRad: number,
  active: boolean,
  accentColor = '#F59E0B',
  preselected = false
): void {
  ctx.save();
  // Shaded gear body gradient
  const g = ctx.createLinearGradient(x, y - halfH, x, y + halfH);
  if (active) {
    g.addColorStop(0, accentColor);
    g.addColorStop(0.35, 'rgba(245, 158, 11, 0.45)');
    g.addColorStop(0.7, 'rgba(30, 41, 59, 0.92)');
    g.addColorStop(1, '#0F172A');
  } else if (preselected) {
    g.addColorStop(0, 'rgba(52, 211, 153, 0.42)');
    g.addColorStop(0.5, '#1E293B');
    g.addColorStop(1, '#0F172A');
  } else {
    g.addColorStop(0, '#475569');
    g.addColorStop(0.4, '#273449');
    g.addColorStop(0.8, '#1E293B');
    g.addColorStop(1, '#0F172A');
  }

  ctx.fillStyle = g;
  ctx.strokeStyle = active ? accentColor : preselected ? '#34D399' : '#64748B';
  ctx.lineWidth = active ? 2 : preselected ? 1.8 : 1.3;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - halfH, w, halfH * 2, 3);
  ctx.fill();
  ctx.stroke();

  // Chamfered gear hub shoulders
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x - w / 2 + 2, y - halfH + 2, w - 4, 4);

  // Scrolling helical gear teeth across the face
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - w / 2 + 1, y - halfH + 1, w - 2, halfH * 2 - 2);
  ctx.clip();

  const toothSpacing = 11;
  const wrapSpan = halfH * 2 + toothSpacing * 2;
  const rawShift = ((angleRad * 18) % toothSpacing + toothSpacing) % toothSpacing;
  ctx.strokeStyle = active ? '#FEF3C7' : preselected ? '#6EE7B7' : '#94A3B8';
  ctx.globalAlpha = active ? 0.9 : 0.48;
  ctx.lineWidth = 1.6;
  for (let ty = -halfH - toothSpacing; ty < halfH + toothSpacing; ty += toothSpacing) {
    const sy = y + ((ty + rawShift + wrapSpan) % wrapSpan) - halfH - toothSpacing;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 2, sy - 3);
    ctx.lineTo(x + w / 2 - 2, sy + 3);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawRotationCueArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  clockwise: boolean,
  color: string,
  alpha = 0.8
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  const start = clockwise ? -Math.PI * 0.72 : -Math.PI * 0.28;
  const end = clockwise ? -Math.PI * 0.28 : -Math.PI * 0.72;
  ctx.beginPath();
  ctx.arc(x, y, r, start, end, !clockwise);
  ctx.stroke();

  const tipA = end;
  const tx = x + Math.cos(tipA) * r;
  const ty = y + Math.sin(tipA) * r;
  const tan = tipA + (clockwise ? Math.PI / 2 : -Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(tx + Math.cos(tan) * 5, ty + Math.sin(tan) * 5);
  ctx.lineTo(tx + Math.cos(tan + 2.4) * 5, ty + Math.sin(tan + 2.4) * 5);
  ctx.lineTo(tx + Math.cos(tan - 2.4) * 5, ty + Math.sin(tan - 2.4) * 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTorqueFlowPath(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  phaseOffset: number,
  color: string,
  active = true,
  reverse = false
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft glow under-ribbon
  ctx.strokeStyle = color;
  ctx.globalAlpha = active ? 0.22 : 0.08;
  ctx.lineWidth = 9;
  ctx.beginPath();
  points.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Animated dashed core stream
  ctx.globalAlpha = active ? 0.92 : 0.25;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 10]);
  ctx.lineDashOffset = active ? (reverse ? phaseOffset * 14 : -phaseOffset * 14) : 0;
  ctx.stroke();

  // Directional chevrons along segments when active
  if (active) {
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      const segLen = Math.hypot(x2 - x1, y2 - y1);
      if (segLen < 24) continue;
      const t = 0.5;
      const mx = x1 + (x2 - x1) * t;
      const my = y1 + (y2 - y1) * t;
      const a = Math.atan2(y2 - y1, x2 - x1) + (reverse ? Math.PI : 0);
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a) * 6, my + Math.sin(a) * 6);
      ctx.lineTo(mx + Math.cos(a + 2.35) * 5.5, my + Math.sin(a + 2.35) * 5.5);
      ctx.lineTo(mx + Math.cos(a - 2.35) * 5.5, my + Math.sin(a - 2.35) * 5.5);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/* ============================================================================
 * 1. MANUAL TRANSMISSION (5-SPEED + REVERSE SYNCHROMESH)
 * ========================================================================== */
function drawManualCutaway(
  ctx: CanvasRenderingContext2D,
  s: TransmissionSimState,
  showLabels: boolean
): void {
  drawMachinedCasing(ctx, -252, -138, 504, 276, 16);

  // Bellhousing taper flare on left
  ctx.save();
  ctx.fillStyle = '#172031';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-252, -104);
  ctx.lineTo(-206, -96);
  ctx.lineTo(-206, 96);
  ctx.lineTo(-252, 104);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Flywheel & Diaphragm Clutch Assembly (left side)
  const clutchGap = s.manualClutchEngaged ? 0 : 16;
  drawShaft3D(ctx, -280, -45, -142, 6, s.inputAngleRad, '#38BDF8');

  // Heavy Engine Flywheel with starter ring teeth
  drawHelicalGearSide(ctx, -190, -45, 52, 14, s.inputAngleRad, true, '#94A3B8');
  // Clutch friction plate & diaphragm fingers
  ctx.save();
  ctx.fillStyle = s.manualClutchEngaged ? '#38BDF8' : '#FB7185';
  ctx.strokeStyle = s.manualClutchEngaged ? '#BAE6FD' : '#FECDD3';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-168 - clutchGap, -84, 11, 78, 3);
  ctx.fill();
  ctx.stroke();

  // Diaphragm spring fingers flexing when clutch pressed
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-144, -76);
  ctx.lineTo(-157 - clutchGap, -54);
  ctx.moveTo(-144, -14);
  ctx.lineTo(-157 - clutchGap, -36);
  ctx.stroke();
  ctx.restore();
  hitRect(ctx, 'mt_clutch', -204, -102, 68, 114);

  // Input Shaft + Main Output Shaft (upper) & Countershaft (lower)
  const inputSpin = s.manualClutchEngaged ? s.inputAngleRad : s.inputAngleRad * 0.25;
  drawShaft3D(ctx, -142, -45, -86, 5.5, inputSpin, '#38BDF8');
  drawShaft3D(ctx, -84, -45, 265, 5.5, s.outputAngleRad, '#CBD5E1');
  drawShaft3D(ctx, -128, 62, 224, 5.5, s.counterAngleRad, '#64748B');

  // Support ball bearings in housing walls
  drawBearingRing(ctx, -126, -45, 13, inputSpin);
  drawBearingRing(ctx, 238, -45, 13, s.outputAngleRad);
  drawBearingRing(ctx, -118, 62, 13, s.counterAngleRad);
  drawBearingRing(ctx, 214, 62, 13, s.counterAngleRad);

  // Gear pairs along shafts
  const pairs = [
    { x: -92, hTop: 22, hBot: 34, label: 'IN', active: s.manualClutchEngaged, spinTop: inputSpin },
    { x: -30, hTop: 36, hBot: 20, label: '1', active: s.manualGear === '1', spinTop: s.outputAngleRad },
    { x: 35, hTop: 30, hBot: 26, label: '2', active: s.manualGear === '2', spinTop: s.outputAngleRad },
    { x: 100, hTop: 24, hBot: 32, label: '3', active: s.manualGear === '3', spinTop: s.outputAngleRad },
    { x: 162, hTop: 20, hBot: 36, label: '4', active: s.manualGear === '4', spinTop: s.outputAngleRad },
  ];

  pairs.forEach((p) => {
    drawHelicalGearSide(
      ctx,
      p.x,
      -45,
      p.hTop,
      21,
      p.spinTop,
      p.active,
      p.label === 'IN' ? '#38BDF8' : '#F59E0B'
    );
    drawHelicalGearSide(
      ctx,
      p.x,
      62,
      p.hBot,
      21,
      s.counterAngleRad,
      p.active,
      '#38BDF8'
    );
  });
  hitRect(ctx, 'mt_input', -138, -88, 60, 86);
  hitRect(ctx, 'mt_countershaft', -132, 22, 360, 82);

  // Reverse Gear Pair & Pivoting Idler Gear (right side)
  drawHelicalGearSide(ctx, 198, -45, 25, 16, s.outputAngleRad, s.manualGear === 'R', '#FB7185');
  drawHelicalGearSide(ctx, 198, 62, 18, 16, s.counterAngleRad, s.manualGear === 'R', '#FB7185');
  const idlerY = 12 - s.manualSyncRev * 10;
  drawGearWheel(
    ctx,
    218,
    idlerY,
    17,
    11,
    -s.outputAngleRad,
    s.manualGear === 'R' ? '#881337' : '#1E293B',
    s.manualGear === 'R' ? '#FB7185' : '#64748B'
  );
  hitRect(ctx, 'mt_reverse', 184, -76, 56, 158);

  // Sliding Brass Synchro Rings + Splined Dog Collars + Shift Forks
  const drawSynchroUnit = (centerX: number, slide: number, active: boolean) => {
    const sx = centerX + slide * 24;
    // Brass cone rings flanking sleeve
    ctx.fillStyle = '#D97706';
    ctx.fillRect(sx - 13, -55, 4, 20);
    ctx.fillRect(sx + 9, -55, 4, 20);
    // Splined sleeve
    ctx.fillStyle = active ? '#FBBF24' : '#94A3B8';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(sx - 9, -60, 18, 30, 3);
    ctx.fill();
    ctx.stroke();
    // Overhead Shift Fork & Rail
    ctx.strokeStyle = active ? '#FDE68A' : '#64748B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, -60);
    ctx.lineTo(sx, -94);
    ctx.lineTo(centerX, -94);
    ctx.stroke();
  };

  drawSynchroUnit(2.5, s.manualSync12, s.manualGear === '1' || s.manualGear === '2');
  drawSynchroUnit(131, s.manualSync34, s.manualGear === '3' || s.manualGear === '4');
  hitRect(ctx, 'mt_synchro', -36, -104, 206, 86);

  // Live Directional Torque Flow Path
  const activeGearPair = pairs.find((p) => p.label === s.manualGear);
  if (!s.manualClutchEngaged) {
    // Disconnected at clutch
    drawTorqueFlowPath(ctx, [[-272, -45], [-192, -45]], s.inputAngleRad, '#FB7185', true);
  } else if (s.manualGear === 'N') {
    // Spins countershaft only, no output drive
    drawTorqueFlowPath(
      ctx,
      [[-272, -45], [-92, -45], [-92, 62], [162, 62]],
      s.inputAngleRad,
      '#38BDF8',
      true
    );
  } else if (s.manualGear === 'R') {
    drawTorqueFlowPath(
      ctx,
      [[-272, -45], [-92, -45], [-92, 62], [198, 62], [218, idlerY], [198, -45], [262, -45]],
      s.inputAngleRad,
      '#FB7185',
      true
    );
  } else if (activeGearPair) {
    drawTorqueFlowPath(
      ctx,
      [
        [-272, -45],
        [-92, -45],
        [-92, 62],
        [activeGearPair.x, 62],
        [activeGearPair.x, -45],
        [262, -45],
      ],
      s.inputAngleRad,
      '#FBBF24',
      true
    );
  }

  // Rotation cues on input vs output
  drawRotationCueArc(ctx, -238, -45, 22, true, '#38BDF8', 0.85);
  if (s.manualClutchEngaged && s.manualGear !== 'N') {
    drawRotationCueArc(
      ctx,
      244,
      -45,
      22,
      s.manualGear !== 'R',
      s.manualGear === 'R' ? '#FB7185' : '#FBBF24',
      0.85
    );
  }

  if (showLabels) {
    drawTag(
      ctx,
      -175,
      -116,
      s.manualClutchEngaged ? 'CLUTCH CLOSED' : 'CLUTCH OPEN',
      s.manualClutchEngaged ? '#38BDF8' : '#FB7185'
    );
    drawTag(ctx, 2, -116, 'SYNCHRO 1-2', '#FBBF24');
    drawTag(ctx, 131, -116, 'SYNCHRO 3-4', '#FBBF24');
    drawTag(
      ctx,
      25,
      116,
      `COUNTERSHAFT · RATIO ${MANUAL_RATIOS[s.manualGear].toFixed(2)}:1`,
      '#94A3B8'
    );
  }
}

/* ============================================================================
 * 2. AUTOMATIC TRANSMISSION (TORQUE CONVERTER + PLANETARY GEARSET)
 * ========================================================================== */
function stateRangeLabel(r: string): string {
  if (r === 'P') return 'PARK';
  if (r === 'R') return 'REVERSE';
  if (r === 'N') return 'NEUTRAL';
  return 'DRIVE';
}

function drawAutomaticCutaway(
  ctx: CanvasRenderingContext2D,
  s: TransmissionSimState,
  showLabels: boolean
): void {
  drawMachinedCasing(ctx, -262, -152, 524, 304, 18);

  // Connecting drive shaft from converter turbine to planetary input
  drawShaft3D(ctx, -258, 0, -104, 5.5, s.inputAngleRad, '#38BDF8');
  drawShaft3D(ctx, -104, 0, 92, 5.5, s.autoSunAngleRad, '#FBBF24');
  drawShaft3D(ctx, 206, 0, 266, 5.5, s.outputAngleRad, '#CBD5E1');

  // Left: Fluid Torque Converter Cutaway
  ctx.save();
  ctx.translate(-162, 0);
  const convGrad = ctx.createRadialGradient(-10, -18, 12, 0, 0, 96);
  convGrad.addColorStop(0, '#1E293B');
  convGrad.addColorStop(0.75, '#0F172A');
  convGrad.addColorStop(1, '#090D16');
  ctx.fillStyle = convGrad;
  ctx.strokeStyle = s.autoConverterLockup ? '#34D399' : '#38BDF8';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 102, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ATF Oil vortex circulation arrows (between impeller and turbine)
  if (!s.autoConverterLockup && s.inputRpm > 100) {
    const flowPhase = (s.inputAngleRad * 0.8) % (Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -flowPhase * 10;
    ctx.beginPath();
    ctx.ellipse(0, -48, 30, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(0, 48, 30, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Impeller (Engine Side) & Turbine (Gearbox Side) + Central Stator
  drawGearWheel(ctx, -20, 0, 34, 14, s.inputAngleRad, '#1E293B', '#38BDF8');
  drawGearWheel(ctx, 20, 0, 31, 14, s.autoSunAngleRad, '#1E293B', '#F59E0B');

  // Central Stator hub
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-7, -24, 14, 48, 4);
  ctx.fill();
  ctx.stroke();

  // TCC Lockup Clutch Plate
  ctx.fillStyle = s.autoConverterLockup ? '#34D399' : 'rgba(100, 116, 139, 0.35)';
  ctx.strokeStyle = s.autoConverterLockup ? '#6EE7B7' : '#475569';
  ctx.lineWidth = 1.5;
  ctx.fillRect(s.autoConverterLockup ? -46 : -53, -64, 6, 128);
  ctx.strokeRect(s.autoConverterLockup ? -46 : -53, -64, 6, 128);

  if (showLabels) {
    drawTag(
      ctx,
      0,
      -122,
      s.autoConverterLockup ? 'TCC LOCKED (1:1)' : 'FLUID TORQUE CONVERTER',
      s.autoConverterLockup ? '#34D399' : '#38BDF8'
    );
  }
  ctx.restore();
  hitRect(ctx, 'at_converter', -228, -108, 132, 216);

  // Right: Planetary Gearset Cutaway + Hydraulic Clutches + Park Pawl
  ctx.save();
  ctx.translate(92, 0);

  // Hydraulic Brake Bands / Clutch Packs clamping Ring/Sun/Carrier
  const ringHeld = s.autoRange === 'D' && s.autoGear === 1;
  const sunHeld = s.autoRange === 'D' && (s.autoGear === 2 || s.autoGear === 4);
  const carrierHeld = s.autoRange === 'R';
  const directLock = s.autoRange === 'D' && s.autoGear === 3;

  // Top & bottom Hydraulic Band / Clutch Pack Servos
  const drawBandClamp = (by: number, active: boolean, label: string) => {
    ctx.fillStyle = active ? 'rgba(52, 211, 153, 0.25)' : '#1E293B';
    ctx.strokeStyle = active ? '#34D399' : '#475569';
    ctx.lineWidth = active ? 2 : 1.3;
    ctx.beginPath();
    ctx.roundRect(-52, by - 9, 104, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#A7F3D0' : '#64748B';
    ctx.font = '600 8.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, by);
  };

  drawBandClamp(
    -130,
    ringHeld || carrierHeld,
    ringHeld ? 'BAND: RING HELD' : carrierHeld ? 'BAND: CARRIER HELD' : 'BAND RELEASED'
  );
  drawBandClamp(
    130,
    sunHeld || directLock,
    directLock ? 'CLUTCH: DIRECT 1:1' : sunHeld ? 'CLUTCH: SUN HELD' : 'CLUTCH STANDBY'
  );
  hitRect(ctx, 'at_clutches', -64, -142, 128, 32);
  hitRect(ctx, 'at_clutches', -64, 110, 128, 32);

  // Outer Ring Gear (72T style internal teeth)
  ctx.save();
  ctx.rotate(s.autoRingAngleRad);
  const ringColor = ringHeld ? '#FB7185' : '#64748B';
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.stroke();

  // Internal teeth along inner perimeter of ring gear
  const internalTeeth = 48;
  ctx.fillStyle = ringHeld ? '#FECDD3' : '#CBD5E1';
  for (let i = 0; i < internalTeeth; i++) {
    const a = (i * Math.PI * 2) / internalTeeth;
    const tx = Math.cos(a) * 98;
    const ty = Math.sin(a) * 98;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(a);
    ctx.fillRect(-3.5, -2.1, 7, 4.2);
    ctx.restore();
  }
  ctx.restore();
  hitCircle(ctx, 'at_ring', 0, 0, 114);

  // Park Pawl locking into outer notch when P selected
  ctx.save();
  const pawlEngage = s.autoRange === 'P' ? 0 : -14;
  ctx.fillStyle = s.autoRange === 'P' ? '#FB7185' : '#475569';
  ctx.strokeStyle = s.autoRange === 'P' ? '#FECDD3' : '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(102 + (s.autoRange === 'P' ? -6 : 8), -12 + pawlEngage * 0.4, 24, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Carrier spider arms + 4 orbiting Planet Pinions
  const orbitR = 66;
  ctx.save();
  ctx.rotate(s.autoCarrierAngleRad);
  ctx.strokeStyle = carrierHeld ? '#FB7185' : 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-orbitR, 0);
  ctx.lineTo(orbitR, 0);
  ctx.moveTo(0, -orbitR);
  ctx.lineTo(0, orbitR);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < 4; i++) {
    const a = s.autoCarrierAngleRad + (i * Math.PI) / 2;
    const px = Math.cos(a) * orbitR;
    const py = Math.sin(a) * orbitR;
    drawGearWheel(ctx, px, py, 24, 14, s.autoPlanetSpinRad, '#334155', '#E2E8F0', '#38BDF8');
    if (i === 0) {
      hitCircle(ctx, 'at_planets', px, py, 30);
    }
  }
  hitCircle(ctx, 'at_planets', 0, 0, 74);

  // Central Sun Gear (24T)
  drawGearWheel(
    ctx,
    0,
    0,
    33,
    14,
    s.autoSunAngleRad,
    sunHeld ? '#881337' : '#475569',
    sunHeld ? '#FB7185' : '#FBBF24'
  );
  hitCircle(ctx, 'at_sun', 0, 0, 38);

  if (showLabels) {
    drawTag(
      ctx,
      0,
      -156,
      `PLANETARY GEARSET · ${s.autoRange === 'D' ? `GEAR ${s.autoGear}` : stateRangeLabel(s.autoRange)}`,
      '#FBBF24'
    );
    drawTag(ctx, 0, 156, 'SUN (24T) · 4 PLANETS · RING (72T)', '#94A3B8');
  }
  ctx.restore();

  // Live Torque Flow across Automatic
  if (s.autoRange !== 'P' && s.autoRange !== 'N') {
    drawTorqueFlowPath(
      ctx,
      [[-252, 0], [-162, 0], [92, 0], [258, 0]],
      s.inputAngleRad,
      s.autoRange === 'R' ? '#FB7185' : s.autoConverterLockup ? '#34D399' : '#38BDF8',
      true,
      s.autoRange === 'R'
    );
  }
}

/* ============================================================================
 * 3. DUAL-CLUTCH TRANSMISSION (DCT)
 * ========================================================================== */
function drawDctCutaway(
  ctx: CanvasRenderingContext2D,
  s: TransmissionSimState,
  showLabels: boolean
): void {
  drawMachinedCasing(ctx, -254, -142, 508, 284, 16);

  // Input Shaft & Concentric Dual Clutches
  drawShaft3D(ctx, -274, 0, -184, 6, s.inputAngleRad, '#CBD5E1');
  drawBearingRing(ctx, -206, 0, 14, s.inputAngleRad);

  // Clutch A (Odd: 1, 3, 5) - top
  ctx.save();
  ctx.fillStyle = `rgba(56, 189, 248, ${0.22 + s.dctClutchA * 0.72})`;
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-184, -80, 32, 62, 5);
  ctx.fill();
  ctx.stroke();
  // Clutch pack plates inside A
  for (let p = 0; p < 4; p++) {
    const px = -178 + p * 6 + (1 - s.dctClutchA) * 2;
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(px, -74, 2.5, 50);
  }
  ctx.restore();
  hitRect(ctx, 'dct_clutch_a', -192, -88, 46, 76);

  // Clutch B (Even: 2, 4, 6) - bottom
  ctx.save();
  ctx.fillStyle = `rgba(245, 158, 11, ${0.22 + s.dctClutchB * 0.72})`;
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-184, 18, 32, 62, 5);
  ctx.fill();
  ctx.stroke();
  for (let p = 0; p < 4; p++) {
    const px = -178 + p * 6 + (1 - s.dctClutchB) * 2;
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(px, 24, 2.5, 50);
  }
  ctx.restore();
  hitRect(ctx, 'dct_clutch_b', -192, 12, 46, 76);

  // Odd input shaft (top, cyan) and Even input shaft (bottom, amber) + Central Output
  const oddSpin = s.dctClutchA > 0.1 ? s.inputAngleRad : s.outputAngleRad * DCT_RATIOS[s.dctGear];
  const evenSpin = s.dctClutchB > 0.1 ? s.inputAngleRad : s.outputAngleRad * DCT_RATIOS[s.dctGear];
  drawShaft3D(ctx, -152, -50, 178, 5, oddSpin, '#38BDF8');
  drawShaft3D(ctx, -152, 50, 178, 5, evenSpin, '#F59E0B', true);
  drawShaft3D(ctx, 178, 0, 268, 6, s.outputAngleRad, '#CBD5E1');
  drawBearingRing(ctx, 232, 0, 14, s.outputAngleRad);

  // Output merge collector drum
  drawHelicalGearSide(ctx, 182, 0, 56, 20, s.outputAngleRad, true, '#CBD5E1');

  // Odd Gears 1, 3, 5
  ([1, 3, 5] as const).forEach((g, idx) => {
    const gx = -88 + idx * 88;
    const isActive = s.dctGear === g;
    const isPre = s.dctPreselectGear === g && !isActive;
    drawHelicalGearSide(
      ctx,
      gx,
      -50,
      27 - idx * 3,
      26,
      s.outputAngleRad,
      isActive,
      '#38BDF8',
      isPre
    );
    drawTag(
      ctx,
      gx,
      -96,
      `G${g}${isPre ? ' · PRE' : ''}`,
      isActive ? '#38BDF8' : isPre ? '#34D399' : '#64748B'
    );
  });

  // Even Gears 2, 4, 6
  ([2, 4, 6] as const).forEach((g, idx) => {
    const gx = -46 + idx * 88;
    const isActive = s.dctGear === g;
    const isPre = s.dctPreselectGear === g && !isActive;
    drawHelicalGearSide(
      ctx,
      gx,
      50,
      25 - idx * 3,
      26,
      s.outputAngleRad,
      isActive,
      '#F59E0B',
      isPre
    );
    drawTag(
      ctx,
      gx,
      96,
      `G${g}${isPre ? ' · PRE' : ''}`,
      isActive ? '#F59E0B' : isPre ? '#34D399' : '#64748B'
    );
  });
  hitRect(ctx, 'dct_shafts', -126, -86, 326, 172);

  // Cross-fading Torque Flow Streams
  if (s.dctClutchA > 0.08) {
    ctx.save();
    ctx.globalAlpha = s.dctClutchA;
    drawTorqueFlowPath(
      ctx,
      [[-268, 0], [-168, -50], [182, -50], [182, 0], [262, 0]],
      s.inputAngleRad,
      '#38BDF8',
      true
    );
    ctx.restore();
  }
  if (s.dctClutchB > 0.08) {
    ctx.save();
    ctx.globalAlpha = s.dctClutchB;
    drawTorqueFlowPath(
      ctx,
      [[-268, 0], [-168, 50], [182, 50], [182, 0], [262, 0]],
      s.inputAngleRad,
      '#F59E0B',
      true
    );
    ctx.restore();
  }

  if (showLabels) {
    drawTag(ctx, -168, -120, `CLUTCH A ${Math.round(s.dctClutchA * 100)}%`, '#38BDF8');
    drawTag(ctx, -168, 120, `CLUTCH B ${Math.round(s.dctClutchB * 100)}%`, '#F59E0B');
    drawTag(ctx, 185, -120, `RATIO ${DCT_RATIOS[s.dctGear].toFixed(2)}:1`, '#CBD5E1');
  }
}

/* ============================================================================
 * 4. CONTINUOUSLY VARIABLE TRANSMISSION (CVT WITH SLIDING V-CONE SHEAVES)
 * ========================================================================== */
function drawVariatorConeGauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  beltRadius: number,
  accentColor: string
): void {
  // Axial cross-section inset showing fixed sheave + sliding hydraulic sheave
  // Larger belt radius => sheaves squeeze closer together; smaller radius => sheaves spread apart
  const normR = Math.max(0, Math.min(1, (beltRadius - 22) / 50));
  const halfGap = 15 - normR * 10;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(11, 16, 26, 0.88)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-42, -20, 84, 40, 6);
  ctx.fill();
  ctx.stroke();

  // Left fixed V-cone wall
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-26, -15);
  ctx.lineTo(-halfGap - 1, -4);
  ctx.lineTo(-halfGap - 1, 12);
  ctx.lineTo(-26, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right hydraulic sliding V-cone wall
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(26, -15);
  ctx.lineTo(halfGap + 1, -4);
  ctx.lineTo(halfGap + 1, 12);
  ctx.lineTo(26, 12);
  ctx.closePath();
  ctx.fill();

  // Steel push-belt block sitting in the V-groove at height proportional to normR
  const beltY = 5 - normR * 11;
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(-halfGap - 1, beltY, (halfGap + 1) * 2, 5);
  ctx.restore();
}

function drawCvtCutaway(
  ctx: CanvasRenderingContext2D,
  s: TransmissionSimState,
  showLabels: boolean
): void {
  drawMachinedCasing(ctx, -264, -148, 528, 296, 18);

  const r1 = s.cvtPrimaryRadius * 1.45;
  const r2 = s.cvtSecondaryRadius * 1.45;
  const x1 = -132;
  const x2 = 132;

  // Input & Output shafts extending from pulley centers
  drawShaft3D(ctx, -278, 0, x1, 6, s.inputAngleRad, '#38BDF8');
  drawShaft3D(ctx, x2, 0, 278, 6, s.outputAngleRad, '#F59E0B');

  // Outer conical housing flanges behind pulleys (max radius reference)
  [
    { x: x1, color: 'rgba(56, 189, 248, 0.25)' },
    { x: x2, color: 'rgba(245, 158, 11, 0.25)' },
  ].forEach((rim) => {
    ctx.save();
    ctx.strokeStyle = rim.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(rim.x, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Segmented Steel Push-Belt riding on exact tangent radii
  ctx.save();
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x1, -r1);
  ctx.lineTo(x2, -r2);
  ctx.arc(x2, 0, r2, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x1, r1);
  ctx.arc(x1, 0, r1, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.stroke();

  // Metallic compression elements marching smoothly
  ctx.strokeStyle = '#FEF3C7';
  ctx.lineWidth = 7;
  ctx.setLineDash([5, 7]);
  ctx.lineDashOffset = -s.cvtBeltOffset * 2.2;
  ctx.stroke();

  // Outer maraging steel bands
  ctx.setLineDash([]);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  hitRect(ctx, 'cvt_belt', -82, -72, 164, 144);

  // Primary & Secondary V-Cone Pulley Wheels
  drawGearWheel(ctx, x1, 0, r1, 18, s.inputAngleRad, '#1E293B', '#38BDF8', '#BAE6FD');
  drawGearWheel(ctx, x2, 0, r2, 18, s.outputAngleRad, '#1E293B', '#F59E0B', '#FDE68A');
  hitCircle(ctx, 'cvt_primary', x1, 0, Math.max(48, r1 + 10));
  hitCircle(ctx, 'cvt_secondary', x2, 0, Math.max(48, r2 + 10));

  // Axial Sliding V-Sheave Piston Cutaway Insets directly under each pulley
  drawVariatorConeGauge(ctx, x1, 108, s.cvtPrimaryRadius, '#38BDF8');
  drawVariatorConeGauge(ctx, x2, 108, s.cvtSecondaryRadius, '#F59E0B');

  // Torque Flow along driven belt span
  drawTorqueFlowPath(
    ctx,
    [[-272, 0], [x1, 0], [x1, -r1 - 14], [x2, -r2 - 14], [x2, 0], [272, 0]],
    s.inputAngleRad,
    '#FBBF24',
    true
  );

  if (showLabels) {
    drawTag(ctx, x1, -124, `PRIMARY SHEAVE (R=${Math.round(s.cvtPrimaryRadius)})`, '#38BDF8');
    drawTag(ctx, x2, -124, `SECONDARY SHEAVE (R=${Math.round(s.cvtSecondaryRadius)})`, '#F59E0B');
    drawTag(ctx, 0, 126, `STEEL PUSH-BELT · ${s.cvtRatio.toFixed(2)}:1`, '#CBD5E1');
  }
}

/* ============================================================================
 * 5. AUTOMATED MANUAL TRANSMISSION (AMT WITH ROBOTIC ACTUATORS)
 * ========================================================================== */
function drawAmtCutaway(
  ctx: CanvasRenderingContext2D,
  s: TransmissionSimState,
  showLabels: boolean
): void {
  drawMachinedCasing(ctx, -252, -138, 504, 276, 16);

  // Electro-Hydraulic Clutch Actuator + Fork (lower left)
  const clutchGap = (1 - s.amtClutchClamp) * 18;
  drawShaft3D(ctx, -276, -30, -142, 6, s.inputAngleRad, '#38BDF8');
  drawHelicalGearSide(ctx, -188, -30, 48, 13, s.inputAngleRad, true, '#94A3B8');

  ctx.save();
  ctx.fillStyle = s.amtClutchClamp > 0.5 ? '#38BDF8' : '#FB7185';
  ctx.strokeStyle = s.amtClutchClamp > 0.5 ? '#BAE6FD' : '#FECDD3';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-168 - clutchGap, -66, 10, 72, 3);
  ctx.fill();
  ctx.stroke();

  // Hydraulic Slave Cylinder + Fork pushing release bearing
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-222, 64, 52, 24, 5);
  ctx.fill();
  ctx.stroke();

  // Extending actuator piston rod
  const rodExtend = (1 - s.amtClutchClamp) * 16;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-170, 76);
  ctx.lineTo(-148 + rodExtend, 76);
  ctx.lineTo(-152 - clutchGap, -24);
  ctx.stroke();
  ctx.restore();
  hitRect(ctx, 'amt_clutch_actuator', -226, -74, 92, 168);

  // Robotic X-Y Shift Actuator Tower above gearbox
  ctx.save();
  const shifting = s.amtPhase !== 'engaged';
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = shifting ? '#F59E0B' : '#38BDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-36, -124, 186, 40, 8);
  ctx.fill();
  ctx.stroke();

  // Animated robotic actuator linkage rod sliding across gears
  const gearPositions: Record<string, number> = {
    R: 204,
    N: 50,
    '1': -70,
    '2': -10,
    '3': 50,
    '4': 110,
    '5': 170,
  };
  const activeX = gearPositions[s.amtGear] ?? 50;
  const targetX = gearPositions[s.amtTargetGear] ?? activeX;
  const forkX = activeX + (targetX - activeX) * s.amtSyncPos;
  ctx.strokeStyle = shifting ? '#FBBF24' : '#94A3B8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(57, -84);
  ctx.lineTo(forkX, -84);
  ctx.lineTo(forkX, -56);
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`ACTUATOR: ${s.amtPhase.toUpperCase()}`, 57, -104);
  ctx.restore();
  hitRect(ctx, 'amt_shift_tower', -42, -130, 198, 56);

  // Mainshaft & Countershaft
  const inputSpin = s.amtClutchClamp > 0.2 ? s.inputAngleRad : s.inputAngleRad * 0.25;
  drawShaft3D(ctx, -142, -30, -96, 5.5, inputSpin, '#38BDF8');
  drawShaft3D(ctx, -96, -30, 265, 5.5, s.outputAngleRad, '#CBD5E1');
  drawShaft3D(ctx, -120, 64, 218, 5.5, s.counterAngleRad, '#64748B');
  drawBearingRing(ctx, -122, -30, 13, inputSpin);
  drawBearingRing(ctx, 236, -30, 13, s.outputAngleRad);

  const gears: { x: number; h: number; label: string }[] = [
    { x: -70, h: 34, label: '1' },
    { x: -10, h: 29, label: '2' },
    { x: 50, h: 25, label: '3' },
    { x: 110, h: 21, label: '4' },
    { x: 170, h: 18, label: '5' },
  ];
  gears.forEach((g) => {
    const active = s.amtGear === g.label;
    drawHelicalGearSide(ctx, g.x, -30, g.h, 22, s.outputAngleRad, active, '#F59E0B');
    drawHelicalGearSide(ctx, g.x, 64, 46 - g.h, 22, s.counterAngleRad, active, '#38BDF8');
  });

  // Reverse idler indicator
  drawHelicalGearSide(ctx, 204, 18, 16, 16, -s.outputAngleRad, s.amtGear === 'R', '#FB7185');
  hitRect(ctx, 'amt_gearset', -96, -72, 324, 174);

  // Sliding synchronizer collar on forkX
  if (s.amtGear !== 'N') {
    ctx.fillStyle = shifting ? '#F97316' : '#FBBF24';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(forkX - 10, -56, 20, 22, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Torque Flow Path (interrupts during shift)
  const flowActive = s.amtClutchClamp > 0.25 && s.amtGear !== 'N';
  drawTorqueFlowPath(
    ctx,
    [[-272, -30], [-142, -30], [-110, 64], [activeX, 64], [activeX, -30], [262, -30]],
    s.inputAngleRad,
    flowActive ? '#FBBF24' : '#FB7185',
    flowActive,
    s.amtGear === 'R'
  );

  if (showLabels) {
    drawTag(
      ctx,
      -175,
      -114,
      `CLUTCH ${Math.round(s.amtClutchClamp * 100)}%`,
      s.amtClutchClamp > 0.5 ? '#38BDF8' : '#FB7185'
    );
    drawTag(ctx, 56, 118, `GEAR ${s.amtGear} · RATIO ${AMT_RATIOS[s.amtGear].toFixed(2)}:1`, '#FBBF24');
  }
}

/* ============================================================================
 * 6. ELECTRIC VEHICLE SINGLE-SPEED REDUCTION DRIVE
 * ========================================================================== */
function drawEvDriveCutaway(
  ctx: CanvasRenderingContext2D,
  s: TransmissionSimState,
  showLabels: boolean
): void {
  drawMachinedCasing(ctx, -264, -148, 528, 296, 20);

  const accent = s.evRegen ? '#34D399' : '#38BDF8';
  const motorX = -168;
  const motorY = -28;
  const stage1X = -46;
  const stage1Y = -28;
  const interX = 32;
  const interY = 20;
  const diffX = 160;
  const diffY = 36;

  // Motor-to-pinion high-speed rotor shaft
  drawShaft3D(ctx, motorX, motorY, stage1X, 7, s.inputAngleRad, accent);

  // Electric Traction Motor Cutaway (Copper Stator + PM Rotor)
  ctx.save();
  ctx.translate(motorX, motorY);

  // Finned outer stator jacket
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 12 Copper Stator Windings around inner bore
  const coils = 12;
  for (let i = 0; i < coils; i++) {
    const a = (i * Math.PI * 2) / coils;
    const cx = Math.cos(a) * 57;
    const cy = Math.sin(a) * 57;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-8, -5, 16, 10, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Pulsing electromagnetic flux ring in air gap
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  ctx.lineDashOffset = (s.evRegen ? 1 : -1) * s.inputAngleRad * 12;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Permanent-Magnet Rotor with alternating N/S segments
  ctx.save();
  ctx.rotate(s.inputAngleRad);
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let p = 0; p < 8; p++) {
    const pa = (p * Math.PI * 2) / 8;
    ctx.fillStyle = p % 2 === 0 ? '#38BDF8' : '#F43F5E';
    ctx.beginPath();
    ctx.arc(Math.cos(pa) * 26, Math.sin(pa) * 26, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
  hitCircle(ctx, 'ev_motor', motorX, motorY, 76);

  // Stage 1: Motor Pinion (12T) -> Large Intermediate Helical Gear (36T) = 3.0:1
  drawGearWheel(ctx, stage1X, stage1Y, 22, 12, s.inputAngleRad, '#334155', '#38BDF8');
  drawGearWheel(ctx, interX, interY, 58, 26, s.evInterAngleRad, '#1E293B', '#CBD5E1');
  hitRect(ctx, 'ev_stage1', -72, -62, 152, 134);

  // Stage 2: Intermediate Pinion (12T) -> Differential Bull Gear (36T) = 3.0:1 -> 9.0:1 total
  drawGearWheel(ctx, interX, interY, 22, 12, s.evInterAngleRad, '#475569', '#F59E0B');
  drawGearWheel(ctx, diffX, diffY, 82, 34, s.outputAngleRad, '#0F172A', '#FBBF24');

  // Differential Bevel Spider Cage inside Bull Gear + Axle Output Flange
  ctx.save();
  ctx.translate(diffX, diffY);
  ctx.rotate(s.outputAngleRad);
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Differential spider bevels
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-16, -4, 8, 8);
  ctx.fillRect(8, -4, 8, 8);
  ctx.fillRect(-4, -16, 8, 8);
  ctx.fillRect(-4, 8, 8, 8);
  ctx.restore();
  hitCircle(ctx, 'ev_diff', diffX, diffY, 84);

  // Bidirectional Electrical/Mechanical Power Flow
  drawTorqueFlowPath(
    ctx,
    [[motorX, motorY], [stage1X, stage1Y], [interX, interY], [diffX, diffY], [256, diffY]],
    s.inputAngleRad,
    accent,
    true,
    s.evRegen
  );

  // Rotation direction cues on all three axes
  drawRotationCueArc(ctx, stage1X, stage1Y, 32, true, '#38BDF8', 0.8);
  drawRotationCueArc(ctx, interX, interY, 68, false, '#CBD5E1', 0.7);
  drawRotationCueArc(ctx, diffX, diffY, 92, true, '#FBBF24', 0.85);

  if (showLabels) {
    drawTag(ctx, motorX, -120, s.evRegen ? 'GENERATOR (REGEN)' : 'PM TRACTION MOTOR', accent);
    drawTag(ctx, interX, -88, 'STAGE 1 (3.0:1)', '#CBD5E1');
    drawTag(ctx, diffX, -88, `DIFF & STAGE 2 (${EV_FINAL_RATIO.toFixed(1)}:1)`, '#FBBF24');
  }
}

export function renderTransmissionCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TransmissionSimState,
  showLabels: boolean,
  options?: TransmissionRenderOptions
): void {
  drawBlueprintBackground(ctx, width, height);

  if (options?.hitRegions) {
    options.hitRegions.length = 0;
  }
  const baseTransform = ctx.getTransform();
  activeBaseInv = baseTransform.inverse();
  activeHitRegions = options?.hitRegions;

  try {
    ctx.save();
    const scale = Math.min(width / 620, height / 390);
    ctx.translate(width / 2, height / 2 + 12);
    ctx.scale(scale, scale);

    switch (state.id) {
      case 'manual':
        drawManualCutaway(ctx, state, showLabels);
        break;
      case 'automatic':
        drawAutomaticCutaway(ctx, state, showLabels);
        break;
      case 'dct':
        drawDctCutaway(ctx, state, showLabels);
        break;
      case 'cvt':
        drawCvtCutaway(ctx, state, showLabels);
        break;
      case 'amt':
        drawAmtCutaway(ctx, state, showLabels);
        break;
      case 'ev_drive':
        drawEvDriveCutaway(ctx, state, showLabels);
        break;
    }

    ctx.restore();

    // Draw hover / selection CAD bracket highlight in CSS pixel space
    if (
      activeHitRegions &&
      (options?.hoveredComponentId || options?.selectedComponentId)
    ) {
      for (const r of activeHitRegions) {
        const isSel = r.id === options.selectedComponentId;
        const isHov = r.id === options.hoveredComponentId && !isSel;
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
  }
}
