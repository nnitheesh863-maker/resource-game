import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Individual simulated water droplet / parcel with pooled lifecycle.
 */
export class WaterParcel {
  constructor(id = 0) {
    this.id = id;
    this.reset(id, 0, 0, 0, 0);
  }

  reset(id, x, y, vx = 0, vy = 0, meta = {}) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = meta.radius ?? GAME_CONFIG.PARCEL_RADIUS;
    this.mass = meta.mass ?? GAME_CONFIG.PARCEL_MASS;
    this.state = meta.state ?? 'FREE'; // 'FREE' | 'IN_PUMP' | 'COLLECTED' | 'COLLECTED_TO_BASIN' | 'LOST'
    this.reboundCount = meta.reboundCount ?? 0;
    this.lastBumperId = meta.lastBumperId ?? null;
    this.reboundCooldown = 0;
    this.lastPumpId = meta.lastPumpId ?? null;
    this.lastPumpExitAge = meta.lastPumpExitAge ?? 0;
    this.age = 0;
    this.trail = [{ x, y }];
    return this;
  }

  recordTrail() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 5) {
      this.trail.shift();
    }
  }
}
