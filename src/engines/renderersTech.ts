import { EngineId, EngineTechId } from './catalog';

export function getTechBadgeLine(
  engineId: EngineId,
  techId: EngineTechId,
  throttle: number,
  rpm: number
): string | null {
  if (techId === 'na') return null;

  const clampedThrottle = Math.max(0, Math.min(1, throttle));
  if (techId === 'turbo') {
    const spool = Math.min(1, (rpm / 5500) * 0.65 + clampedThrottle * 0.45);
    const psi = (spool * 18.5).toFixed(1);
    return `TURBO BOOST +${psi} PSI · INTERCOOLED`;
  }
  if (techId === 'supercharger') {
    const psi = (3.5 + clampedThrottle * 11.5).toFixed(1);
    return `BELT SUPERCHARGER +${psi} PSI · INSTANT TORQUE`;
  }
  if (techId === 'diesel') {
    return engineId === 'opposed_piston'
      ? 'COMPRESSION-IGNITION DIESEL · 19:1 UNIFLOW'
      : 'COMPRESSION-IGNITION DIESEL · DIRECT INJECTION';
  }
  if (techId === 'hybrid') {
    const kw = Math.round(12 + clampedThrottle * 88);
    return clampedThrottle > 0.12
      ? `HYBRID E-MOTOR ASSIST +${kw} kW`
      : 'HYBRID MGU STANDBY · REGEN READY';
  }
  return null;
}

export function drawEngineTechOverlay(
  ctx: CanvasRenderingContext2D,
  _width: number,
  _height: number,
  techId: EngineTechId | undefined,
  throttle: number,
  rpm: number,
  angleDeg: number
): void {
  if (!techId || techId === 'na') return;

  ctx.save();
  if (techId === 'turbo' || techId === 'supercharger') {
    // Draw spinning compressor impeller schematic in upper-left corner of blueprint
    const cx = -258;
    const cy = -168;
    const spin = (angleDeg * (techId === 'turbo' ? 3.2 : 1.8) * Math.PI) / 180;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a + 0.4) * 11, Math.sin(a + 0.4) * 11, Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#7DD3FC';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(techId === 'turbo' ? 'TURBO' : 'BLOWER', cx, cy + 34);
  } else if (techId === 'hybrid') {
    const cx = -258;
    const cy = -168;
    const active = throttle > 0.12;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = active ? '#34D399' : '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = active ? '#6EE7B7' : '#BAE6FD';
    ctx.font = '700 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MGU', cx, cy);
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.fillText(active ? 'ASSIST' : 'E-READY', cx, cy + 32);
  } else if (techId === 'diesel') {
    const cx = -258;
    const cy = -168;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(cx - 28, cy - 16, 56, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CRDI 18:1', cx, cy);
  }
  void rpm;
  ctx.restore();
}
