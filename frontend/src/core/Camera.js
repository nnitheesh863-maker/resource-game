import { GAME_CONFIG } from '../config/gameConfig.js';
import { clamp } from '../physics/Reflection.js';

/**
 * Subtle camera parallax and gentle celebration/impact micro-sway.
 */
export class Camera {
  constructor() {
    this.worldWidth = GAME_CONFIG.WORLD_WIDTH;
    this.worldHeight = GAME_CONFIG.WORLD_HEIGHT;
    this.shakeTime = 0;
    this.shakeMagnitude = 0;
    this.pointerX = 0; // normalized -1..1
    this.pointerY = 0;
    this.smoothParallaxX = 0;
    this.smoothParallaxY = 0;
  }

  setPointerNormalized(nx, ny) {
    this.pointerX = clamp(nx, -1, 1);
    this.pointerY = clamp(ny, -1, 1);
  }

  triggerImpulse(magnitude = 3, duration = 0.18) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt, reducedMotion = false) {
    if (reducedMotion) {
      this.shakeTime = 0;
      this.smoothParallaxX = 0;
      this.smoothParallaxY = 0;
      return;
    }

    const lerp = 1 - Math.exp(-5 * dt);
    this.smoothParallaxX += (this.pointerX * 8 - this.smoothParallaxX) * lerp;
    this.smoothParallaxY += (this.pointerY * 5 - this.smoothParallaxY) * lerp;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMagnitude = 0;
    }
  }

  getShakeOffset() {
    if (this.shakeTime <= 0 || this.shakeMagnitude <= 0) {
      return { x: 0, y: 0 };
    }
    const factor = this.shakeTime * 5;
    return {
      x: Math.sin(factor * 27) * this.shakeMagnitude,
      y: Math.cos(factor * 31) * this.shakeMagnitude
    };
  }
}
