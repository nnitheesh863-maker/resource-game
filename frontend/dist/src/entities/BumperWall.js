import { GAME_CONFIG } from '../config/gameConfig.js';
import { clamp, degToRad } from '../physics/Reflection.js';

/**
 * Angled mechanical bumper wall that reflects water parcels into upper channels/cisterns.
 */
export class BumperWall {
  constructor(cfg) {
    this.id = cfg.id;
    this.type = 'bumper';
    this.label = cfg.label ?? 'Bumper Wall';
    this.x = cfg.x;
    this.y = cfg.y;
    this.width = cfg.width ?? 112;
    this.height = cfg.height ?? 16;
    this.angle = cfg.angle ?? 25; // degrees
    this.minAngle = cfg.minAngle ?? -85;
    this.maxAngle = cfg.maxAngle ?? 85;
    this.restitution = cfg.restitution ?? GAME_CONFIG.DEFAULT_BUMPER_RESTITUTION;
    this.friction = cfg.friction ?? GAME_CONFIG.DEFAULT_BUMPER_FRICTION;
    this.locked = cfg.locked ?? false;

    this.selected = false;
    this.highlighted = false;
    this.flashTimer = 0;
  }

  setAngle(newAngle) {
    if (this.locked) return this.angle;
    this.angle = clamp(Math.round(newAngle * 10) / 10, this.minAngle, this.maxAngle);
    return this.angle;
  }

  rotateBy(deltaDeg) {
    return this.setAngle(this.angle + deltaDeg);
  }

  triggerFlash() {
    this.flashTimer = 0.22;
  }

  update(dt) {
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }
  }

  getHandlePosition() {
    const rad = degToRad(this.angle);
    const offset = this.width * 0.5 + 22;
    return {
      x: this.x + Math.cos(rad) * offset,
      y: this.y + Math.sin(rad) * offset
    };
  }

  hitTest(px, py) {
    const rad = degToRad(this.angle);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = px - this.x;
    const dy = py - this.y;
    const lx = dx * cos + dy * sin;
    const ly = -dx * sin + dy * cos;
    return Math.abs(lx) <= this.width * 0.5 + 18 && Math.abs(ly) <= this.height * 0.5 + 22;
  }
}
