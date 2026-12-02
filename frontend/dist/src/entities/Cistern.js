import { clamp } from '../physics/Reflection.js';

/**
 * Upper stone receiving cistern with rebound enforcement and fill/overflow tracking.
 */
export class Cistern {
  constructor(cfg) {
    this.id = cfg.id;
    this.label = cfg.label ?? 'Stone Cistern';
    this.x = cfg.x;
    this.y = cfg.y;
    this.width = cfg.width ?? 94;
    this.height = cfg.height ?? 62;
    this.requiredWater = cfg.requiredWater ?? 12;
    this.maxCapacity = cfg.maxCapacity ?? Math.round(this.requiredWater * 1.5);
    this.currentWater = 0;
    this.overflowCount = 0;
    this.rippleIntensity = 0;
    this.ripplePhase = 0;
    this.completed = false;
    this.justCompleted = false;
    this.directRejectTimer = 0;
  }

  get fillRatio() {
    return this.requiredWater > 0 ? clamp(this.currentWater / this.requiredWater, 0, 1) : 1;
  }

  get capacityRatio() {
    return this.maxCapacity > 0 ? clamp(this.currentWater / this.maxCapacity, 0, 1) : 1;
  }

  tryCollect(parcel) {
    this.justCompleted = false;
    const hw = this.width * 0.5;
    const hh = this.height * 0.5;
    const rimTop = this.y - hh - 4;
    const rimBottom = this.y + hh * 0.35;

    const insideMouth =
      parcel.x >= this.x - hw + 4 &&
      parcel.x <= this.x + hw - 4 &&
      parcel.y >= rimTop &&
      parcel.y <= rimBottom;

    if (!insideMouth) {
      return 'MISS';
    }

    // Special core rule: water must rebound off at least one angled bumper before entering cistern
    if (parcel.reboundCount < 1) {
      parcel.y = rimTop - parcel.radius - 2;
      parcel.vy = -Math.max(105, Math.abs(parcel.vy) * 0.45);
      parcel.vx = parcel.x < this.x ? -115 : 115;
      this.directRejectTimer = 0.8;
      return 'REJECTED_DIRECT';
    }

    if (this.currentWater >= this.maxCapacity) {
      this.overflowCount += 1;
      parcel.y = rimTop - parcel.radius - 2;
      parcel.vy = -75;
      parcel.vx = parcel.x < this.x ? -90 : 90;
      return 'OVERFLOW';
    }

    this.currentWater += 1;
    this.rippleIntensity = 1;

    if (!this.completed && this.currentWater >= this.requiredWater) {
      this.completed = true;
      this.justCompleted = true;
    }

    return 'COLLECTED';
  }

  update(dt) {
    this.ripplePhase += dt * 3.5;
    if (this.rippleIntensity > 0) {
      this.rippleIntensity = Math.max(0, this.rippleIntensity - dt * 1.8);
    }
    if (this.directRejectTimer > 0) {
      this.directRejectTimer = Math.max(0, this.directRejectTimer - dt);
    }
  }
}
