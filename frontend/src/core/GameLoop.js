import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Fixed-timestep requestAnimationFrame loop keeping physics independent of monitor Hz.
 */
export class GameLoop {
  constructor({ onFixedUpdate, onRender, fixedDt = GAME_CONFIG.FIXED_DT }) {
    this.onFixedUpdate = onFixedUpdate;
    this.onRender = onRender;
    this.fixedDt = fixedDt;
    this.running = false;
    this.rafId = null;
    this._lastTs = 0;
    this._accumulator = 0;
    this._boundTick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._lastTs = performance.now();
    this._accumulator = 0;
    this.rafId = requestAnimationFrame(this._boundTick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(timestamp) {
    if (!this.running) return;

    const rawDt = Math.max(0, (timestamp - this._lastTs) / 1000);
    this._lastTs = timestamp;
    const frameDt = Math.min(rawDt, GAME_CONFIG.MAX_FRAME_DT);
    this._accumulator += frameDt;

    let steps = 0;
    while (this._accumulator >= this.fixedDt && steps < GAME_CONFIG.MAX_SUBSTEPS_PER_FRAME) {
      this.onFixedUpdate(this.fixedDt);
      this._accumulator -= this.fixedDt;
      steps += 1;
    }

    // Clamp lingering accumulator if device severely throttled
    if (steps >= GAME_CONFIG.MAX_SUBSTEPS_PER_FRAME) {
      this._accumulator = 0;
    }

    this.onRender(frameDt, this._accumulator / this.fixedDt);
    this.rafId = requestAnimationFrame(this._boundTick);
  }
}
