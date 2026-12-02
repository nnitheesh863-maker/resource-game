import { COLORS } from '../config/colors.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Manages 60 FPS ambient botanical sway, floating blossoms, golden sun motes,
 * and pooled water ripple rings without heavy filters or GC pressure.
 */
export class AnimationManager {
  constructor() {
    this.time = 0;
    this.reducedMotion = false;
    this.ambientLeaves = [];
    this.sunMotes = [];
    this.ripples = [];
    this._ripplePool = [];
    this._initLeaves();
    this._initSunMotes();
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  resetForLevel() {
    this.time = 0;
    this.ripples.length = 0;
    this._initLeaves();
    this._initSunMotes();
  }

  _initLeaves() {
    this.ambientLeaves = [];
    const count = 14;
    for (let i = 0; i < count; i++) {
      this.ambientLeaves.push({
        x: (i * 47 + 22) % GAME_CONFIG.WORLD_WIDTH,
        y: (i * 83 + 35) % GAME_CONFIG.WORLD_HEIGHT,
        vx: 7 + (i % 4) * 3.5,
        vy: 12 + (i % 5) * 3,
        phase: i * 0.72,
        size: 3.4 + (i % 3) * 1.15,
        color: i % 3 === 0 ? COLORS.lavender : i % 2 === 0 ? COLORS.peach : COLORS.sageLight
      });
    }
  }

  _initSunMotes() {
    this.sunMotes = [];
    for (let i = 0; i < 12; i++) {
      this.sunMotes.push({
        baseX: 40 + ((i * 43) % (GAME_CONFIG.WORLD_WIDTH - 80)),
        baseY: 50 + ((i * 71) % 420),
        phase: i * 1.1,
        radius: 1.6 + (i % 3) * 0.7
      });
    }
  }

  addRipple(x, y, color = COLORS.waterLight, maxRadius = 26) {
    if (this.reducedMotion || this.ripples.length >= 28) return;
    const r = this._ripplePool.pop() || {};
    r.x = x;
    r.y = y;
    r.life = 0;
    r.maxLife = 0.48;
    r.maxRadius = maxRadius;
    r.color = color;
    this.ripples.push(r);
  }

  update(dt) {
    this.time += dt;

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this._ripplePool.push(r);
        this.ripples.splice(i, 1);
      }
    }

    if (this.reducedMotion) return;

    for (const leaf of this.ambientLeaves) {
      leaf.phase += dt * 1.9;
      leaf.x += (leaf.vx + Math.sin(leaf.phase) * 11) * dt;
      leaf.y += leaf.vy * dt;
      if (leaf.y > GAME_CONFIG.WORLD_HEIGHT + 16) {
        leaf.y = -14;
        leaf.x = (leaf.x + 115) % GAME_CONFIG.WORLD_WIDTH;
      }
      if (leaf.x > GAME_CONFIG.WORLD_WIDTH + 16) {
        leaf.x = -12;
      }
    }
  }

  getSwayAngle(seed = 0, amplitude = 0.035) {
    if (this.reducedMotion) return 0;
    return Math.sin(this.time * 1.45 + seed) * amplitude;
  }

  getPulse(speed = 2.4, seed = 0) {
    if (this.reducedMotion) return 0.5;
    return (Math.sin(this.time * speed + seed) + 1) * 0.5;
  }

  renderSunMotes(ctx) {
    if (this.reducedMotion) return;
    for (const m of this.sunMotes) {
      const alpha = 0.25 + 0.4 * ((Math.sin(this.time * 1.7 + m.phase) + 1) * 0.5);
      const x = m.baseX + Math.sin(this.time * 0.7 + m.phase) * 12;
      const y = m.baseY + Math.cos(this.time * 0.6 + m.phase) * 9;
      ctx.fillStyle = COLORS.butter;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  renderRipples(ctx) {
    for (const r of this.ripples) {
      const t = r.life / r.maxLife;
      const easeOut = 1 - (1 - t) * (1 - t);
      const radius = 4 + (r.maxRadius - 4) * easeOut;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.72;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.2 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderAmbientLeaves(ctx) {
    if (this.reducedMotion) return;
    for (const leaf of this.ambientLeaves) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(leaf.phase) * 0.85);
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
