export interface ComponentInfo {
  id: string;
  name: string;
  whatItIs: string;
  whatItDoes: string;
  interactsWith: string;
  accentColor: string;
}

export interface CanvasHitRegion {
  id: string;
  kind: 'rect' | 'circle';
  /** CSS-pixel coordinates relative to the canvas element */
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}

/**
 * Maps a local rectangle inside the current Canvas2D transform into a
 * CSS-pixel bounding box using `baseInv` (the inverse of the canvas's initial DPR transform).
 */
export function registerRectHit(
  regions: CanvasHitRegion[] | undefined,
  baseInv: DOMMatrix,
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  if (!regions) return;
  const m = baseInv.multiply(ctx.getTransform());
  const corners = [
    m.transformPoint(new DOMPoint(x, y)),
    m.transformPoint(new DOMPoint(x + w, y)),
    m.transformPoint(new DOMPoint(x, y + h)),
    m.transformPoint(new DOMPoint(x + w, y + h)),
  ];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of corners) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  regions.push({
    id,
    kind: 'rect',
    x: minX,
    y: minY,
    w: Math.max(16, maxX - minX),
    h: Math.max(16, maxY - minY),
    r: 0,
  });
}

export function registerCircleHit(
  regions: CanvasHitRegion[] | undefined,
  baseInv: DOMMatrix,
  ctx: CanvasRenderingContext2D,
  id: string,
  cx: number,
  cy: number,
  r: number
): void {
  if (!regions) return;
  const m = baseInv.multiply(ctx.getTransform());
  const center = m.transformPoint(new DOMPoint(cx, cy));
  const edge = m.transformPoint(new DOMPoint(cx + r, cy));
  const scaledR = Math.max(14, Math.hypot(edge.x - center.x, edge.y - center.y));
  regions.push({
    id,
    kind: 'circle',
    x: center.x,
    y: center.y,
    w: scaledR * 2,
    h: scaledR * 2,
    r: scaledR,
  });
}

export function hitTestRegions(
  regions: CanvasHitRegion[],
  px: number,
  py: number
): string | null {
  // Search in reverse so front-most drawn components take priority
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (r.kind === 'circle') {
      if (Math.hypot(px - r.x, py - r.y) <= r.r) return r.id;
    } else {
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        return r.id;
      }
    }
  }
  return null;
}

export function drawSelectionHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  isSelected: boolean
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = isSelected ? 2.2 : 1.5;
  ctx.setLineDash(isSelected ? [] : [5, 4]);
  const pad = 5;
  const rx = x - pad;
  const ry = y - pad;
  const rw = w + pad * 2;
  const rh = h + pad * 2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 6);
  ctx.stroke();

  if (isSelected) {
    // Crisp CAD corner brackets
    const b = Math.min(10, rw * 0.25, rh * 0.25);
    ctx.lineWidth = 2.8;
    ctx.setLineDash([]);
    ctx.beginPath();
    // TL
    ctx.moveTo(rx, ry + b);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx + b, ry);
    // TR
    ctx.moveTo(rx + rw - b, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.lineTo(rx + rw, ry + b);
    // BR
    ctx.moveTo(rx + rw, ry + rh - b);
    ctx.lineTo(rx + rw, ry + rh);
    ctx.lineTo(rx + rw - b, ry + rh);
    // BL
    ctx.moveTo(rx + b, ry + rh);
    ctx.lineTo(rx, ry + rh);
    ctx.lineTo(rx, ry + rh - b);
    ctx.stroke();
  }
  ctx.restore();
}
