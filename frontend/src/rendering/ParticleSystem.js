import { COLORS } from '../config/colors.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Object-pooled 60 FPS particle emitter for splashes, cistern blooms, mist, and pruned leaves.
 */
export class ParticleSystem {
  constructor() {
    this.active = [];
    this.pool = [];
    this.reducedMotion = false;
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  clear() {
    while (this.active.length > 0) {
      this.pool.push(this.active.pop());
    }
  }

  _spawn(cfg) {
    if (this.active.length >= GAME_CONFIG.MAX_PARTICLES) return;
    const p = this.pool.pop() || {};
    p.x = cfg.x;
    p.y = cfg.y;
    p.vx = cfg.vx;
    p.vy = cfg.vy;
    p.life = 0;
    p.maxLife = cfg.maxLife;
    p.size = cfg.size;
    p.color = cfg.color;
    p.gravity = cfg.gravity ?? 260;
    p.kind = cfg.kind ?? 'circle';
    p.angle = cfg.angle ?? 0;
    p.spin = cfg.spin ?? 0;
    this.active.push(p);
  }

  emitSplash(x, y, count = 6) {
    const n = this.reducedMotion ? Math.min(2, count) : count;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.12 + Math.random() * 0.76);
      const sp = 60 + Math.random() * 105;
      this._spawn({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        maxLife: 0.34 + Math.random() * 0.22,
        size: 2.4 + Math.random() * 2.2,
        color: i % 2 === 0 ? COLORS.waterLight : COLORS.waterCore,
        gravity: 340,
        kind: 'circle'
      });
    }
  }

  emitMist(x, y, vx = 0, vy = 0) {
    if (this.reducedMotion) return;
    this._spawn({
      x,
      y,
      vx: vx * 0.15 + (Math.random() - 0.5) * 28,
      vy: vy * 0.15 + (Math.random() - 0.5) * 24,
      maxLife: 0.32,
      size: 4.5,
      color: COLORS.waterLight,
      gravity: 40,
      kind: 'circle'
    });
  }

  emitCollect(x, y, count = 7) {
    const n = this.reducedMotion ? 2 : count;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * Math.random();
      const sp = 42 + Math.random() * 88;
      this._spawn({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 18,
        maxLife: 0.55 + Math.random() * 0.28,
        size: 3.2 + Math.random() * 2.6,
        color: i % 3 === 0 ? COLORS.butter : i % 2 === 0 ? COLORS.waterLight : COLORS.peach,
        gravity: 85,
        kind: i % 3 === 0 ? 'star' : 'circle'
      });
    }
  }

  emitLeaves(x, y, count = 12) {
    const n = this.reducedMotion ? 3 : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 98;
      this._spawn({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 42,
        maxLife: 0.72 + Math.random() * 0.48,
        size: 4.6 + Math.random() * 2.6,
        color: i % 3 === 0 ? COLORS.lavender : i % 2 === 0 ? COLORS.sage : COLORS.moss,
        gravity: 115,
        kind: 'leaf',
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 6.5
      });
    }
  }

  emitCelebration(x, y) {
    if (this.reducedMotion) {
      this.emitCollect(x, y, 4);
      return;
    }
    const palette = [COLORS.butter, COLORS.peach, COLORS.lavender, COLORS.waterLight];
    for (let i = 0; i < 20; i++) {
      const a = -Math.PI * (0.08 + Math.random() * 0.84);
      const sp = 85 + Math.random() * 145;
      this._spawn({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 35,
        maxLife: 0.95 + Math.random() * 0.55,
        size: 4.5 + Math.random() * 3.2,
        color: palette[i % palette.length],
        gravity: 130,
        kind: i % 4 === 0 ? 'star' : 'leaf',
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 8.5
      });
    }
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.pool.push(p);
        this.active.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
  }

  render(ctx) {
    for (const p of this.active) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'leaf') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const s = p.size * (0.6 + 0.4 * alpha);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.35, -s * 0.35);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.35, s * 0.35);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.35, s * 0.35);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.35, -s * 0.35);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
