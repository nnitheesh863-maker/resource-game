import { clamp, degToRad } from '../physics/Reflection.js';

export const BRANCH_STATE = Object.freeze({
  DORMANT: 'DORMANT',
  WARNING: 'WARNING',
  EXTENDING: 'EXTENDING',
  EXTENDED: 'EXTENDED',
  PRUNED: 'PRUNED'
});

/**
 * Deterministic bonsai branch / knot obstacle supporting static, growing (with warning),
 * knot, and rotating hazard modes, plus player pruning.
 */
export class BranchObstacle {
  constructor(cfg) {
    this.id = cfg.id;
    this.type = 'branch';
    this.label = cfg.label ?? 'Branch Knot';
    this.variant = cfg.variant ?? 'static'; // 'static' | 'growing' | 'knot' | 'rotating'
    this.x = cfg.x;
    this.y = cfg.y;
    this.angle = cfg.angle ?? 0;
    this.initialAngle = this.angle;
    this.thickness = cfg.thickness ?? 14;
    this.initialLength = cfg.initialLength ?? (cfg.length ?? 96);
    this.targetLength = cfg.targetLength ?? this.initialLength;
    this.currentLength = this.initialLength;
    this.prunedLength = cfg.prunedLength ?? 20;

    // Growth FSM settings (deterministic)
    this.growStartTime = cfg.growStartTime ?? 8;
    this.warningDuration = cfg.warningDuration ?? 3.5;
    this.growRate = cfg.growRate ?? 28; // px/sec

    // Rotating hazard settings
    this.angularSpeed = cfg.angularSpeed ?? 32; // deg/sec
    this.swingMinAngle = cfg.swingMinAngle ?? null;
    this.swingMaxAngle = cfg.swingMaxAngle ?? null;
    this._swingDir = 1;

    this.prunable = cfg.prunable ?? (this.variant !== 'static');
    this.isPruned = false;
    this.state = this.variant === 'growing' ? BRANCH_STATE.DORMANT : BRANCH_STATE.EXTENDED;
    this.elapsed = 0;
    this.warningPulse = 0;
    this.selected = false;
    this.highlighted = false;
  }

  isSolid() {
    if (this.isPruned) return false;
    return this.currentLength > 10;
  }

  getWorldSegment() {
    const rad = degToRad(this.angle);
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    return {
      x1: this.x,
      y1: this.y,
      x2: this.x + dx * this.currentLength,
      y2: this.y + dy * this.currentLength
    };
  }

  prune() {
    if (!this.prunable || this.isPruned) return false;
    this.isPruned = true;
    this.state = BRANCH_STATE.PRUNED;
    this.currentLength = Math.min(this.currentLength, this.prunedLength);
    return true;
  }

  hitTest(px, py) {
    const seg = this.getWorldSegment();
    const abx = seg.x2 - seg.x1;
    const aby = seg.y2 - seg.y1;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 1e-5 ? clamp(((px - seg.x1) * abx + (py - seg.y1) * aby) / lenSq, 0, 1) : 0;
    const cx = seg.x1 + abx * t;
    const cy = seg.y1 + aby * t;
    return Math.hypot(px - cx, py - cy) <= this.thickness * 0.5 + 22;
  }

  update(dt) {
    const events = [];
    this.elapsed += dt;

    if (this.isPruned) {
      return events;
    }

    if (this.variant === 'rotating') {
      if (this.swingMinAngle !== null && this.swingMaxAngle !== null) {
        this.angle += this.angularSpeed * this._swingDir * dt;
        if (this.angle >= this.swingMaxAngle) {
          this.angle = this.swingMaxAngle;
          this._swingDir = -1;
        } else if (this.angle <= this.swingMinAngle) {
          this.angle = this.swingMinAngle;
          this._swingDir = 1;
        }
      } else {
        this.angle = (this.angle + this.angularSpeed * dt) % 360;
      }
      return events;
    }

    if (this.variant !== 'growing') {
      return events;
    }

    const warnStart = Math.max(0, this.growStartTime - this.warningDuration);

    if (this.state === BRANCH_STATE.DORMANT && this.elapsed >= warnStart) {
      this.state = BRANCH_STATE.WARNING;
      events.push({ type: 'branch_warning', branchId: this.id, x: this.x, y: this.y });
    }

    if (this.state === BRANCH_STATE.WARNING) {
      this.warningPulse = (Math.sin(this.elapsed * 9) + 1) * 0.5;
      if (this.elapsed >= this.growStartTime) {
        this.state = BRANCH_STATE.EXTENDING;
        this.warningPulse = 0;
        events.push({ type: 'branch_growing', branchId: this.id, x: this.x, y: this.y });
      }
    }

    if (this.state === BRANCH_STATE.EXTENDING) {
      this.currentLength += this.growRate * dt;
      if (this.currentLength >= this.targetLength) {
        this.currentLength = this.targetLength;
        this.state = BRANCH_STATE.EXTENDED;
        events.push({ type: 'branch_extended', branchId: this.id, x: this.x, y: this.y });
      }
    }

    return events;
  }
}
