import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Integrates water parcel kinematics under deterministic fixed timesteps.
 */
export class WaterPhysics {
  constructor(options = {}) {
    this.gravity = options.gravity ?? GAME_CONFIG.GRAVITY;
    this.airDrag = options.airDrag ?? GAME_CONFIG.AIR_DRAG;
    this.maxSpeed = options.maxSpeed ?? GAME_CONFIG.MAX_PARCEL_SPEED;
  }

  integrate(parcel, dt) {
    if (parcel.state !== 'FREE') return;

    parcel.age += dt;
    parcel.prevX = parcel.x;
    parcel.prevY = parcel.y;

    // Update bumper cooldown timers
    if (parcel.reboundCooldown > 0) {
      parcel.reboundCooldown = Math.max(0, parcel.reboundCooldown - dt);
    }

    // Apply gravity and subtle linear air drag
    const dragFactor = Math.max(0, 1 - this.airDrag * dt);
    parcel.vx *= dragFactor;
    parcel.vy = (parcel.vy + this.gravity * dt) * dragFactor;

    const speed = Math.hypot(parcel.vx, parcel.vy);
    if (speed > this.maxSpeed) {
      const scale = this.maxSpeed / speed;
      parcel.vx *= scale;
      parcel.vy *= scale;
    }

    parcel.x += parcel.vx * dt;
    parcel.y += parcel.vy * dt;

    parcel.recordTrail();
  }
}
