import { clamp } from '../physics/Reflection.js';

/**
 * Lower reservoir or intermediate terrace catch-basin supplying water parcels.
 */
export class Reservoir {
  constructor(cfg) {
    this.id = cfg.id;
    this.x = cfg.x;
    this.y = cfg.y;
    this.width = cfg.width ?? 150;
    this.height = cfg.height ?? 56;
    this.maxWater = cfg.maxWater ?? 40;
    this.initialWater = cfg.initialWater ?? this.maxWater;
    this.currentWater = this.initialWater;
    this.acceptsReturn = Boolean(cfg.acceptsReturn);
    this.label = cfg.label ?? 'Reservoir';
    this.ripplePhase = 0;
    this.pulseTimer = 0;
  }

  get fillRatio() {
    return this.maxWater > 0 ? clamp(this.currentWater / this.maxWater, 0, 1) : 0;
  }

  hasWater() {
    return this.currentWater > 0;
  }

  consumeOne() {
    if (this.currentWater <= 0) return false;
    this.currentWater -= 1;
    this.pulseTimer = 0.2;
    return true;
  }

  addWater(amount = 1) {
    this.currentWater = Math.min(this.maxWater, this.currentWater + amount);
    this.pulseTimer = 0.25;
  }

  containsPoint(px, py) {
    const hw = this.width * 0.5;
    const hh = this.height * 0.5;
    return px >= this.x - hw && px <= this.x + hw && py >= this.y - hh && py <= this.y + hh;
  }

  update(dt) {
    this.ripplePhase += dt * 2.4;
    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
    }
  }
}
