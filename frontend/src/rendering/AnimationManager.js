import { COLORS } from '../config/colors.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Manages ambient botanical sway, floating blossoms, and subtle lighting motion.
 */
export class AnimationManager {
  constructor() {
    this.time = 0;
    this.reducedMotion = false;
    this.ambientLeaves = [];
    this._initLeaves();
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  resetForLevel() {
    this.time = 0;
    this._initLeaves();
  }

  _initLeaves() {
    this.ambientLeaves = [];
    const count = 10;
    for (let i = 0; i < count; i++) {
      this.ambientLeaves.push({
        x: (i * 59 + 30) % GAME_CONFIG.WORLD_WIDTH,
        y: (i * 97 + 40) % GAME_CONFIG.WORLD_HEIGHT,
        vx: 8 + (i % 3) * 4,
        vy: 14 + (i % 4) * 3,
        phase: i * 0.85,
        size: 3.5 + (i % 3) * 1.1,
        color: i % 3 === 0 ? COLORS.lavender : i % 2 === 0 ? COLORS.peach : COLORS.sageLight
      });
    }
  }

  update(dt) {
    if (this.reducedMotion) return;
    this.time += dt;

    for (const leaf of this.ambientLeaves) {
      leaf.phase += dt * 1.8;
      leaf.x += (leaf.vx + Math.sin(leaf.phase) * 10) * dt;
      leaf.y += leaf.vy * dt;
      if (leaf.y > GAME_CONFIG.WORLD_HEIGHT + 16) {
        leaf.y = -14;
        leaf.x = (leaf.x + 110) % GAME_CONFIG.WORLD_WIDTH;
      }
      if (leaf.x > GAME_CONFIG.WORLD_WIDTH + 16) {
        leaf.x = -12;
      }
    }
  }

  getSwayAngle(seed = 0, amplitude = 0.03) {
    if (this.reducedMotion) return 0;
    return Math.sin(this.time * 1.35 + seed) * amplitude;
  }

  renderAmbientLeaves(ctx) {
    if (this.reducedMotion) return;
    for (const leaf of this.ambientLeaves) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(leaf.phase) * 0.8);
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
