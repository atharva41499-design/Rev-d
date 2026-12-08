import { DIFF_CATALOG, getDrivetrainSpec, SURFACE_LABEL, SurfaceType } from './catalog';
import { DrivetrainSimState, getDifferentialActionSummary } from './kinematics';
import { CanvasHitRegion } from '../types/components';

export type WheelCorner = 'FL' | 'FR' | 'RL' | 'RR';

export interface WheelSurfaceHitRegion {
  corner: WheelCorner;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DrivetrainRenderOptions {
  hitRegions?: CanvasHitRegion[];
  surfaceRegions?: WheelSurfaceHitRegion[];
  selectedComponentId?: string | null;
  hoveredComponentId?: string | null;
  hoveredCorner?: WheelCorner | null;
}

const C_BG = '#0B101A';
const C_GRID = 'rgba(148, 163, 184, 0.045)';
const C_FRAME = 'rgba(148, 163, 184, 0.2)';
const C_AMBER = '#E5A93C';
const C_BLUE = '#38BDF8';
const C_MINT = '#34D399';
const C_ROSE = '#FB7185';
const C_STEEL = '#94A3B8';
const C_STEEL_DARK = '#1E293B';

function drawBlueprintGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chassisCx: number,
  roadTravelDist: number
) {
  ctx.fillStyle = C_BG;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = C_GRID;
  ctx.lineWidth = 1;
  const step = 32;
  ctx.beginPath();
  for (let x = step / 2; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = step / 2; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Moving road dashed center markings scrolling DOWNWARD (+Y) as the car drives FORWARD (-Y / UP)
  const dashPeriod = 56;
  const offset = ((roadTravelDist * 3.4) % dashPeriod + dashPeriod) % dashPeriod;
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  ctx.setLineDash([22, 34]);
  ctx.lineDashOffset = -offset;
  ctx.beginPath();
  ctx.moveTo(chassisCx - 115, 24);
  ctx.lineTo(chassisCx - 115, h - 24);
  ctx.moveTo(chassisCx + 115, 24);
  ctx.lineTo(chassisCx + 115, h - 24);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawSurfacePatch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  corner: WheelCorner,
  surface: SurfaceType,
  slip: number,
  bind: number,
  roadTravelDist: number,
  isHovered: boolean
): WheelSurfaceHitRegion {
  const pw = 76;
  const ph = 104;
  const x = cx - pw / 2;
  const y = cy - ph / 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, pw, ph, 11);

  if (surface === 'ice') {
    const grad = ctx.createLinearGradient(x, y, x + pw, y + ph);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
    grad.addColorStop(0.5, 'rgba(125, 211, 252, 0.12)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0.28)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = isHovered ? '#BAE6FD' : 'rgba(125, 211, 252, 0.65)';
  } else if (surface === 'wet') {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.13)';
    ctx.strokeStyle = isHovered ? '#38BDF8' : 'rgba(56, 189, 248, 0.45)';
  } else {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.58)';
    ctx.strokeStyle = isHovered ? C_AMBER : 'rgba(71, 85, 105, 0.48)';
  }

  ctx.lineWidth = isHovered ? 2 : 1.2;
  ctx.fill();
  ctx.stroke();

  // Animated ground streaks scrolling backward (+Y) relative to car
  ctx.save();
  ctx.clip();
  const streakStep = 24;
  const scroll = ((roadTravelDist * 3.4) % streakStep + streakStep) % streakStep;
  ctx.strokeStyle =
    surface === 'ice'
      ? 'rgba(224, 242, 254, 0.32)'
      : surface === 'wet'
        ? 'rgba(56, 189, 248, 0.28)'
        : 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1.2;
  for (let ry = y - streakStep + scroll; ry < y + ph + streakStep; ry += streakStep) {
    ctx.beginPath();
    ctx.moveTo(x + 8, ry);
    ctx.lineTo(x + pw - 8, ry + (surface === 'ice' ? -5 : 0));
    ctx.stroke();
  }
  ctx.restore();

  if (slip > 0.25 || bind > 0.3) {
    ctx.strokeStyle = bind > 0.3 ? C_ROSE : '#7DD3FC';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, pw - 4, ph - 4);
  }

  ctx.restore();
  return { corner, x, y, w: pw, h: ph };
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  steerDeg: number,
  angleRad: number,
  rpm: number,
  torquePct: number,
  slip: number,
  bind: number,
  driven: boolean,
  surface: SurfaceType,
  isRightSide: boolean,
  showLabels: boolean
) {
  const tw = 32;
  const th = 68;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((steerDeg * Math.PI) / 180);

  // Tire carcass
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -th / 2, tw, th, 7);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.lineWidth = driven ? 2 : 1.5;
  ctx.strokeStyle =
    bind > 0.32
      ? C_ROSE
      : slip > 0.28
        ? '#7DD3FC'
        : driven && torquePct > 1
          ? C_AMBER
          : '#475569';
  ctx.stroke();

  // Animated forward-pointing V-treads scrolling UPWARD (-Y) as wheel spins forward!
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-tw / 2 + 2, -th / 2 + 2, tw - 4, th - 4, 5);
  ctx.clip();

  const treadSpacing = 13;
  // Negative phase shifts top tire surface upward (-Y = toward the front of the vehicle)
  const phasePx =
    ((-((angleRad / (Math.PI * 2)) * treadSpacing * 2.4)) % treadSpacing + treadSpacing) %
    treadSpacing;
  ctx.strokeStyle = slip > 0.3 ? 'rgba(125, 211, 252, 0.85)' : 'rgba(148, 163, 184, 0.48)';
  ctx.lineWidth = 2.2;
  for (let y = -th / 2 - treadSpacing + phasePx; y <= th / 2 + treadSpacing; y += treadSpacing) {
    ctx.beginPath();
    ctx.moveTo(-tw / 2 + 4, y + 3);
    ctx.lineTo(0, y - 2);
    ctx.lineTo(tw / 2 - 4, y + 3);
    ctx.stroke();
  }
  ctx.restore();

  // Axle hub flange
  ctx.fillStyle = driven ? 'rgba(229, 169, 60, 0.3)' : 'rgba(100, 116, 139, 0.25)';
  ctx.fillRect(-tw / 2 - 2, -4, tw + 4, 8);

  ctx.restore();

  // Outer telemetry beside tire
  const sideDir = isRightSide ? 1 : -1;
  const labelX = cx + sideDir * 48;
  ctx.save();
  ctx.textAlign = isRightSide ? 'left' : 'right';
  ctx.font = '600 10.5px ui-monospace, SFMono-Regular, monospace';

  if (driven) {
    ctx.fillStyle = torquePct > 32 ? '#FCD34D' : C_STEEL;
    ctx.fillText(`${Math.round(torquePct)}% TRQ`, labelX, cy - 15);
  } else {
    ctx.fillStyle = '#64748B';
    ctx.fillText('FREE ROLL', labelX, cy - 15);
  }

  ctx.fillStyle = slip > 0.3 ? '#7DD3FC' : '#E2E8F0';
  ctx.fillText(`${Math.round(rpm)} RPM`, labelX, cy);

  const surfColor =
    surface === 'ice' ? '#7DD3FC' : surface === 'wet' ? '#38BDF8' : '#94A3B8';
  ctx.fillStyle = surfColor;
  ctx.fillText(SURFACE_LABEL[surface].toUpperCase(), labelX, cy + 15);

  if (bind > 0.32) {
    ctx.fillStyle = C_ROSE;
    ctx.fillText('SCRUB!', labelX, cy + 30);
  } else if (slip > 0.3) {
    ctx.fillStyle = '#7DD3FC';
    ctx.fillText('SLIPPING', labelX, cy + 30);
  } else if (showLabels) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 9.5px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('Click: surface', labelX, cy + 30);
  }
  ctx.restore();
}

function drawTorqueShaft(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  angleRad: number,
  torqueStrength: number,
  color: string,
  width = 8
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = C_STEEL_DARK;
  ctx.lineWidth = width + 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = torqueStrength > 0.03 ? '#334155' : '#1E293B';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (torqueStrength > 0.02) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = Math.min(1, 0.35 + torqueStrength * 0.65);
    ctx.lineWidth = Math.max(2, width * (0.38 + torqueStrength * 0.45));
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -((angleRad * 18) % 20);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawCutawayDiff(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ringAngleRad: number,
  spiderAngleRad: number,
  spiderRpm: number,
  diffType: DrivetrainSimState['diffType'],
  active: boolean,
  isSelected: boolean,
  isHovered: boolean,
  label: string,
  showLabels: boolean
) {
  const r = 25;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.beginPath();
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.lineWidth = isSelected || isHovered ? 2.4 : 1.6;
  ctx.strokeStyle = isSelected || isHovered ? C_AMBER : active ? '#475569' : '#334155';
  ctx.stroke();

  ctx.save();
  ctx.rotate(ringAngleRad);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = active ? C_AMBER : '#475569';
  ctx.lineWidth = 4;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.save();
  ctx.rotate(spiderAngleRad);
  const spiderColor =
    diffType === 'locked' ? C_ROSE : Math.abs(spiderRpm) > 4 ? C_BLUE : '#94A3B8';
  ctx.strokeStyle = spiderColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 13);
  ctx.moveTo(-13, 0);
  ctx.lineTo(13, 0);
  ctx.stroke();
  for (const sy of [-11, 11]) {
    ctx.beginPath();
    ctx.arc(0, sy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = spiderColor;
    ctx.fill();
  }
  ctx.restore();

  if (diffType === 'locked') {
    ctx.fillStyle = C_ROSE;
    ctx.fillRect(-15, -2.5, 30, 5);
  } else if (diffType === 'lsd' || diffType === 'torque_vectoring') {
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.strokeStyle = diffType === 'torque_vectoring' ? C_MINT : C_AMBER;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();

  if (showLabels) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = isSelected ? C_AMBER : '#CBD5E1';
    ctx.fillText(label, cx, cy - r - 10);
    ctx.restore();
  }
}

/**
 * Draws an enlarged live Differential & Torque Routing Cross-Section Panel on the right side
 * of the 2D canvas so Open vs LSD vs Locked vs Vectoring hardware differences are crystal clear.
 */
function drawDiffZoomPanel(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pw: number,
  ph: number,
  state: DrivetrainSimState
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.fillStyle = 'rgba(13, 19, 31, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const cx = px + pw / 2;
  const diagCy = py + 116;

  // Header
  ctx.fillStyle = C_AMBER;
  ctx.font = '600 10.5px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LIVE DIFFERENTIAL CROSS-SECTION', cx, py + 24);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(DIFF_CATALOG[state.diffType].label, cx, py + 43);

  const isRearPrimary = state.id !== 'fwd';
  const leftRpm = isRearPrimary ? state.rpmRL : state.rpmFL;
  const rightRpm = isRearPrimary ? state.rpmRR : state.rpmFR;
  const leftTrq = isRearPrimary ? state.torqueRL : state.torqueFL;
  const rightTrq = isRearPrimary ? state.torqueRR : state.torqueFR;
  const spiderAngle = isRearPrimary ? state.rearSpiderAngleRad : state.frontSpiderAngleRad;
  const spiderRpm = isRearPrimary ? state.rearSpiderRpm : state.frontSpiderRpm;

  // Input pinion stem entering from top
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 10, diagCy - 56, 20, 26);
  ctx.strokeStyle = C_AMBER;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 10, diagCy - 56, 20, 26);

  // Left & Right outgoing axle shafts
  const leftStrength = leftTrq / Math.max(1, leftTrq + rightTrq);
  const rightStrength = rightTrq / Math.max(1, leftTrq + rightTrq);
  drawTorqueShaft(ctx, cx - 34, diagCy, px + 22, diagCy, leftRpm * 0.04, leftStrength, C_BLUE, 9);
  drawTorqueShaft(ctx, cx + 34, diagCy, px + pw - 22, diagCy, rightRpm * 0.04, rightStrength, C_AMBER, 9);

  // Carrier & Ring Crown housing
  ctx.beginPath();
  ctx.arc(cx, diagCy, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.strokeStyle = C_AMBER;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Mode-specific internal hardware
  if (state.diffType === 'lsd') {
    // Twin multi-plate bronze clutch packs flanking the side gears!
    const clampGlow = state.maxSlip > 0.12 ? 1 : 0.45;
    for (const side of [-25, 21]) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = `rgba(245, 158, 11, ${clampGlow})`;
        ctx.fillRect(cx + side + i * 2.5 - 2, diagCy - 16, 2, 32);
      }
    }
  } else if (state.diffType === 'locked') {
    // Solid splined steel locking dog collar bridging L & R shafts
    ctx.fillStyle = C_ROSE;
    ctx.fillRect(cx - 32, diagCy - 8, 64, 16);
    ctx.strokeStyle = '#FECDD3';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 32, diagCy - 8, 64, 16);
  } else if (state.diffType === 'torque_vectoring') {
    // Dual outer active planetary overdrive clutch rings
    for (const sideX of [cx - 52, cx + 52]) {
      ctx.beginPath();
      ctx.roundRect(sideX - 8, diagCy - 20, 16, 40, 4);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.25)';
      ctx.fill();
      ctx.strokeStyle = C_MINT;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  // Internal rotating spider bevel gears
  ctx.save();
  ctx.translate(cx, diagCy);
  ctx.rotate(spiderAngle);
  const spCol =
    state.diffType === 'locked'
      ? '#FCA5A5'
      : Math.abs(spiderRpm) > 5
        ? C_BLUE
        : '#CBD5E1';
  ctx.strokeStyle = spCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 22);
  ctx.stroke();
  for (const sy of [-18, 18]) {
    ctx.beginPath();
    ctx.arc(0, sy, 7, 0, Math.PI * 2);
    ctx.fillStyle = spCol;
    ctx.fill();
  }
  ctx.restore();

  // Left vs Right live bars under zoom graphic
  ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = C_BLUE;
  ctx.fillText(`L: ${Math.round(leftRpm)} RPM`, px + 18, diagCy + 60);
  ctx.textAlign = 'right';
  ctx.fillStyle = C_AMBER;
  ctx.fillText(`R: ${Math.round(rightRpm)} RPM`, px + pw - 18, diagCy + 60);

  // Split balance meter
  const barX = px + 18;
  const barY = diagCy + 70;
  const barW = pw - 36;
  const lFrac = leftTrq / Math.max(1, leftTrq + rightTrq);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(barX, barY, barW, 8);
  ctx.fillStyle = C_BLUE;
  ctx.fillRect(barX, barY, barW * lFrac, 8);
  ctx.fillStyle = C_AMBER;
  ctx.fillRect(barX + barW * lFrac, barY, barW * (1 - lFrac), 8);

  // Live Mechanical Cause-and-Effect Explanation
  const summary = getDifferentialActionSummary(state);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(summary.title, px + 18, barY + 28);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 11px ui-sans-serif, system-ui, sans-serif';
  const words = summary.detail.split(' ');
  let line = '';
  let ly = barY + 46;
  const maxTextW = pw - 36;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxTextW) {
      ctx.fillText(line, px + 18, ly);
      line = word;
      ly += 15;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, px + 18, ly);

  // Power Routing Summary at bottom of inset
  const spec = getDrivetrainSpec(state.id);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`WEIGHT: ${spec.weightBias}`, px + 18, py + ph - 26);
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    `AXLE SPLIT: ${Math.round(state.frontAxleShare)}% FRONT / ${Math.round(state.rearAxleShare)}% REAR`,
    px + 18,
    py + ph - 12
  );

  ctx.restore();
}

export function renderDrivetrainCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: DrivetrainSimState,
  showLabels: boolean,
  options: DrivetrainRenderOptions = {}
) {
  const hitRegions = options.hitRegions ?? [];
  const surfaceRegions = options.surfaceRegions ?? [];
  hitRegions.length = 0;
  surfaceRegions.length = 0;

  const showZoomPanel = w >= 660;
  const panelW = showZoomPanel ? Math.min(278, Math.floor(w * 0.36)) : 0;
  const stageW = showZoomPanel ? w - panelW - 18 : w;
  const cx = stageW * 0.5;

  drawBlueprintGrid(ctx, w, h, cx, state.roadTravelDist);
  if (w < 60 || h < 60) return;

  const spec = getDrivetrainSpec(state.id);
  const frontY = h * 0.25;
  const rearY = h * 0.77;
  const centerY = (frontY + rearY) * 0.5;
  const trackHalf = Math.min(stageW * 0.27, 146);

  const leftX = cx - trackHalf;
  const rightX = cx + trackHalf;

  // Chassis frame outline (differentiate heavy 4WD ladder rails vs EV battery skate vs standard unibody)
  ctx.save();
  if (state.id === 'part_time_4wd') {
    // Rugged twin ladder frame rails + crossmembers
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - trackHalf + 34, frontY - 38);
    ctx.lineTo(cx - trackHalf + 34, rearY + 38);
    ctx.moveTo(cx + trackHalf - 34, frontY - 38);
    ctx.lineTo(cx + trackHalf - 34, rearY + 38);
    ctx.stroke();
  } else if (state.id === 'ev_dual_awd') {
    // Skateboard HV Battery Pack
    ctx.beginPath();
    ctx.roundRect(cx - trackHalf + 38, frontY + 28, trackHalf * 2 - 76, rearY - frontY - 56, 10);
    ctx.fillStyle = state.evRegen ? 'rgba(16, 185, 129, 0.14)' : 'rgba(14, 165, 233, 0.12)';
    ctx.fill();
    ctx.strokeStyle = state.evRegen ? C_MINT : C_BLUE;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = state.evRegen ? '#6EE7B7' : '#7DD3FC';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      state.evRegen ? 'HV BATTERY · CHARGING' : 'UNDERBODY HV BATTERY',
      cx,
      centerY + 3
    );
  } else {
    ctx.strokeStyle = C_FRAME;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - trackHalf + 26, frontY - 36, trackHalf * 2 - 52, rearY - frontY + 72, 26);
    ctx.stroke();
  }

  // Forward direction arrow at top
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('▲ FORWARD TRAVEL', cx, 20);
  ctx.restore();

  // 1. Road Surface Patches under all 4 corners
  const corners: Array<{
    corner: WheelCorner;
    x: number;
    y: number;
    surface: SurfaceType;
    slip: number;
    bind: number;
  }> = [
    { corner: 'FL', x: leftX, y: frontY, surface: state.surfaceFL, slip: state.slipFL, bind: state.bindIntensity },
    { corner: 'FR', x: rightX, y: frontY, surface: state.surfaceFR, slip: state.slipFR, bind: state.bindIntensity },
    { corner: 'RL', x: leftX, y: rearY, surface: state.surfaceRL, slip: state.slipRL, bind: state.bindIntensity },
    { corner: 'RR', x: rightX, y: rearY, surface: state.surfaceRR, slip: state.slipRR, bind: state.bindIntensity },
  ];

  for (const c of corners) {
    surfaceRegions.push(
      drawSurfacePatch(
        ctx,
        c.x,
        c.y,
        c.corner,
        c.surface,
        c.slip,
        c.bind,
        state.roadTravelDist,
        options.hoveredCorner === c.corner
      )
    );
  }

  const frontDriven = state.frontAxleShare > 0.5;
  const rearDriven = state.rearAxleShare > 0.5;
  const hasPropshaft = state.id === 'rwd' || state.id === 'awd' || state.id === 'part_time_4wd';

  // 2. Half-Shafts or Pure Front Steering Tie-Rod (for RWD!) / Rear Torsion Beam (for FWD!)
  if (frontDriven) {
    drawTorqueShaft(ctx, cx, frontY, leftX, frontY, state.angleFL, state.torqueFL / 50, state.evRegen ? C_MINT : C_BLUE, 8);
    drawTorqueShaft(ctx, cx, frontY, rightX, frontY, state.angleFR, state.torqueFR / 50, state.evRegen ? C_MINT : C_BLUE, 8);
    hitRegions.push(
      { id: 'half_shafts', kind: 'rect', x: leftX + 22, y: frontY - 12, w: trackHalf - 54, h: 24, r: 0 },
      { id: 'half_shafts', kind: 'rect', x: cx + 32, y: frontY - 12, w: trackHalf - 54, h: 24, r: 0 }
    );
  } else {
    // Pure Front Steering Tie-Rod & Knuckles (no drive axles up front!)
    ctx.save();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftX + 18, frontY);
    ctx.lineTo(rightX - 18, frontY);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 22, frontY - 5, 44, 10);
    if (showLabels) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 9px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PURE STEER RACK (UNDRIVEN)', cx, frontY + 18);
    }
    ctx.restore();
  }

  if (rearDriven) {
    drawTorqueShaft(ctx, cx, rearY, leftX, rearY, state.angleRL, state.torqueRL / 50, state.evRegen ? C_MINT : C_AMBER, 8);
    drawTorqueShaft(ctx, cx, rearY, rightX, rearY, state.angleRR, state.torqueRR / 50, state.evRegen ? C_MINT : C_AMBER, 8);
    hitRegions.push(
      { id: 'half_shafts', kind: 'rect', x: leftX + 22, y: rearY - 12, w: trackHalf - 54, h: 24, r: 0 },
      { id: 'half_shafts', kind: 'rect', x: cx + 32, y: rearY - 12, w: trackHalf - 54, h: 24, r: 0 }
    );
  } else {
    // FWD empty trailing rear beam axle (no diff, no shafts)
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftX + 18, rearY);
    ctx.lineTo(rightX - 18, rearY);
    ctx.stroke();
    if (showLabels) {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 9px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TRAILING BEAM (NO REAR DRIVE)', cx, rearY - 14);
    }
    ctx.restore();
  }

  // 3. Central Propshaft or EV HV Busbars
  if (hasPropshaft) {
    const startY = state.id === 'rwd' ? frontY - 18 : frontY + 30;
    const endY = rearY - 30;
    const activeRear = state.rearAxleShare > 0.5;
    drawTorqueShaft(ctx, cx, startY, cx, endY, state.propshaftAngleRad, activeRear ? state.rearAxleShare / 100 : 0, C_AMBER, 10);
    hitRegions.push({ id: 'propshaft', kind: 'rect', x: cx - 18, y: startY, w: 36, h: endY - startY, r: 0 });
  }

  // 4. Layout-specific Power Unit (Transverse FWD vs Longitudinal RWD/AWD/4WD vs Twin e-Motors)
  const puSelected = options.selectedComponentId === 'power_unit';
  const puHovered = options.hoveredComponentId === 'power_unit';
  ctx.save();
  if (state.id === 'fwd') {
    // Transverse sideways block + transaxle offset beside front diff
    ctx.beginPath();
    ctx.roundRect(cx - 56, frontY - 56, 112, 28, 7);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.lineWidth = puSelected || puHovered ? 2.2 : 1.5;
    ctx.strokeStyle = puSelected || puHovered ? C_AMBER : C_BLUE;
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TRANSVERSE ENGINE + TRANSAXLE', cx, frontY - 39);
    hitRegions.push({ id: 'power_unit', kind: 'rect', x: cx - 56, y: frontY - 56, w: 112, h: 28, r: 0 });
  } else if (state.id === 'ev_dual_awd') {
    // Front e-Motor directly ahead of front axle
    ctx.beginPath();
    ctx.roundRect(cx - 42, frontY - 54, 84, 24, 8);
    ctx.fillStyle = '#172554';
    ctx.fill();
    ctx.lineWidth = puSelected || puHovered ? 2.2 : 1.5;
    ctx.strokeStyle = puSelected || puHovered ? C_AMBER : C_BLUE;
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FRONT e-MOTOR', cx, frontY - 39);
    hitRegions.push({ id: 'power_unit', kind: 'rect', x: cx - 42, y: frontY - 54, w: 84, h: 24, r: 0 });
  } else {
    // Longitudinal engine block mounted North-South ahead of center shaft
    const puY = frontY - 32;
    ctx.beginPath();
    ctx.roundRect(cx - 28, puY - 34, 56, 62, 9);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.lineWidth = puSelected || puHovered ? 2.2 : 1.5;
    ctx.strokeStyle = puSelected || puHovered ? C_AMBER : C_BLUE;
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 9px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LONGIT.', cx, puY - 6);
    ctx.fillText('ENGINE', cx, puY + 8);
    hitRegions.push({ id: 'power_unit', kind: 'rect', x: cx - 28, y: puY - 34, w: 56, h: 62, r: 0 });
  }
  ctx.restore();

  // 5. Center Differential (AWD) or Transfer Case (4WD)
  if (state.id === 'awd') {
    const sel = options.selectedComponentId === 'center_diff';
    const hov = options.hoveredComponentId === 'center_diff';
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 46, centerY - 22, 92, 44, 11);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = sel || hov ? 2.4 : 1.6;
    ctx.strokeStyle = sel || hov ? C_AMBER : '#F59E0B';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCD34D';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('CENTER DIFF', cx, centerY - 3);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(`${Math.round(state.frontAxleShare)}F / ${Math.round(state.rearAxleShare)}R`, cx, centerY + 12);
    ctx.restore();
    hitRegions.push({ id: 'center_diff', kind: 'rect', x: cx - 46, y: centerY - 22, w: 92, h: 44, r: 0 });
  } else if (state.id === 'part_time_4wd') {
    const sel = options.selectedComponentId === 'transfer_case';
    const hov = options.hoveredComponentId === 'transfer_case';
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 52, centerY - 24, 104, 48, 11);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = sel || hov ? 2.4 : 1.6;
    ctx.strokeStyle = state.bindIntensity > 0.32 ? C_ROSE : sel || hov ? C_AMBER : '#FB923C';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDBA74';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText('TRANSFER CASE', cx, centerY - 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(
      state.transferMode === '4L' ? '4L · 2.72:1 LOW' : `${state.transferMode} · ${state.transferMode === '2H' ? 'RWD' : '4X4 LOCK'}`,
      cx,
      centerY + 12
    );
    ctx.restore();
    hitRegions.push({ id: 'transfer_case', kind: 'rect', x: cx - 52, y: centerY - 24, w: 104, h: 48, r: 0 });
  }

  // 6. Front & Rear Axle Differentials
  if (spec.hasFrontDrive) {
    drawCutawayDiff(
      ctx,
      cx,
      frontY,
      state.angleFL * 0.5 + state.angleFR * 0.5,
      state.frontSpiderAngleRad,
      state.frontSpiderRpm,
      state.diffType,
      frontDriven,
      options.selectedComponentId === 'front_diff',
      options.hoveredComponentId === 'front_diff',
      spec.isElectric ? 'FRONT e-DIFF' : 'FRONT DIFF',
      showLabels
    );
    hitRegions.push({ id: 'front_diff', kind: 'rect', x: cx - 30, y: frontY - 30, w: 60, h: 60, r: 0 });
  }

  if (spec.hasRearDrive) {
    drawCutawayDiff(
      ctx,
      cx,
      rearY,
      state.angleRL * 0.5 + state.angleRR * 0.5,
      state.rearSpiderAngleRad,
      state.rearSpiderRpm,
      state.diffType,
      rearDriven,
      options.selectedComponentId === 'rear_diff',
      options.hoveredComponentId === 'rear_diff',
      spec.isElectric ? 'REAR e-AXLE' : 'REAR HYPOID DIFF',
      showLabels
    );
    hitRegions.push({ id: 'rear_diff', kind: 'rect', x: cx - 30, y: rearY - 30, w: 60, h: 60, r: 0 });
  }

  // 7. Four Wheels
  drawWheel(ctx, leftX, frontY, state.steeringDeg, state.angleFL, state.rpmFL, state.torqueFL, state.slipFL, state.bindIntensity, frontDriven, state.surfaceFL, false, showLabels);
  drawWheel(ctx, rightX, frontY, state.steeringDeg, state.angleFR, state.rpmFR, state.torqueFR, state.slipFR, state.bindIntensity, frontDriven, state.surfaceFR, true, showLabels);
  drawWheel(ctx, leftX, rearY, 0, state.angleRL, state.rpmRL, state.torqueRL, state.slipRL, state.bindIntensity, rearDriven, state.surfaceRL, false, showLabels);
  drawWheel(ctx, rightX, rearY, 0, state.angleRR, state.rpmRR, state.torqueRR, state.slipRR, state.bindIntensity, rearDriven, state.surfaceRR, true, showLabels);

  // 8. Live Differential Zoom Cross-Section Panel (on right side)
  if (showZoomPanel) {
    drawDiffZoomPanel(ctx, stageW + 4, 16, panelW, h - 42, state);
  }

  ctx.save();
  ctx.font = '500 10.5px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = '#64748B';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Click any tire patch to cycle Dry / Wet / Ice · Click diffs or shafts to inspect',
    cx,
    h - 12
  );
  ctx.restore();
}
