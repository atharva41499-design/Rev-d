export type ParticleKind = 'intake' | 'spark' | 'exhaust';

export interface SimParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  kind: ParticleKind;
}

export class ParticlePool {
  particles: SimParticle[] = [];
  private readonly maxParticles = 240;

  clear(): void {
    this.particles.length = 0;
  }

  emit(
    x: number,
    y: number,
    vx: number,
    vy: number,
    kind: ParticleKind,
    size = 2.6,
    maxLife = 0.75
  ): void {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }
    this.particles.push({
      x,
      y,
      vx,
      vy,
      life: 0,
      maxLife,
      size,
      kind,
    });
  }

  step(dtScaled: number): void {
    if (dtScaled <= 0) return;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtScaled;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtScaled;
      p.y += p.vy * dtScaled;
      // Slight aerodynamic damping
      p.vx *= 1 - Math.min(0.4, dtScaled * 1.4);
      p.vy *= 1 - Math.min(0.4, dtScaled * 1.4);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t * t);
      if (p.kind === 'intake') {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.85 * alpha})`;
      } else if (p.kind === 'spark') {
        ctx.fillStyle = t < 0.35
          ? `rgba(253, 224, 71, ${alpha})`
          : `rgba(249, 115, 22, ${0.9 * alpha})`;
      } else {
        ctx.fillStyle = t < 0.3
          ? `rgba(251, 113, 133, ${0.85 * alpha})`
          : `rgba(148, 163, 184, ${0.65 * alpha})`;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.kind === 'exhaust' ? 1 + t * 0.7 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
