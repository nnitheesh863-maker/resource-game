import { clamp, degToRad } from '../physics/Reflection.js';

/**
 * Rotatable Archimedes screw-pump lifting water parcels from lower intake to upper outlet.
 */
export class ScrewPump {
  constructor(cfg) {
    this.id = cfg.id;
    this.type = 'pump';
    this.label = cfg.label ?? 'Screw Pump';
    this.x = cfg.x;
    this.y = cfg.y;
    this.length = cfg.length ?? 148;
    this.radius = cfg.radius ?? 16;
    this.angle = cfg.angle ?? -58; // degrees; -90 is straight up
    this.minAngle = cfg.minAngle ?? -155;
    this.maxAngle = cfg.maxAngle ?? -25;
    this.speed = cfg.speed ?? 1.0; // 0.7 | 1.0 | 1.35
    this.speedAdjustable = cfg.speedAdjustable ?? true;
    this.active = cfg.active ?? false;
    this.locked = cfg.locked ?? false;
    this.capacity = cfg.capacity ?? 4;
    this.intakeRate = cfg.intakeRate ?? 2.3; // parcels/sec
    this.liftRate = cfg.liftRate ?? 0.68; // shaft progress/sec at speed 1.0
    this.baseExitSpeed = cfg.baseExitSpeed ?? 305;
    this.energyPerSec = cfg.energyPerSec ?? 2.2;
    this.reservoirId = cfg.reservoirId ?? null;
    this.intakeRadius = cfg.intakeRadius ?? 34;

    this.helixPhase = 0;
    this.intakeCooldown = 0;
    this.carrying = []; // [{ progress, parcel }]
    this.selected = false;
    this.highlighted = false;
  }

  getDirection() {
    const rad = degToRad(this.angle);
    return { x: Math.cos(rad), y: Math.sin(rad) };
  }

  getIntakePosition() {
    const dir = this.getDirection();
    const half = this.length * 0.5;
    return { x: this.x - dir.x * half, y: this.y - dir.y * half };
  }

  getOutletPosition() {
    const dir = this.getDirection();
    const half = this.length * 0.5;
    return { x: this.x + dir.x * half, y: this.y + dir.y * half };
  }

  setAngle(newAngle) {
    if (this.locked) return this.angle;
    this.angle = clamp(Math.round(newAngle * 10) / 10, this.minAngle, this.maxAngle);
    return this.angle;
  }

  rotateBy(deltaDeg) {
    return this.setAngle(this.angle + deltaDeg);
  }

  setActive(isActive) {
    this.active = Boolean(isActive);
  }

  toggleActive() {
    this.active = !this.active;
    return this.active;
  }

  setSpeed(speedValue) {
    if (!this.speedAdjustable) return this.speed;
    this.speed = clamp(speedValue, 0.5, 1.6);
    return this.speed;
  }

  canCaptureParcel(parcel) {
    if (!this.active || this.carrying.length >= this.capacity) return false;
    const intake = this.getIntakePosition();
    const dist = Math.hypot(parcel.x - intake.x, parcel.y - intake.y);
    return dist <= this.intakeRadius + parcel.radius;
  }

  captureParcel(parcel) {
    parcel.state = 'IN_PUMP';
    parcel.vx = 0;
    parcel.vy = 0;
    this.carrying.push({ progress: 0.04, parcel });
  }

  hitTest(px, py) {
    const dir = this.getDirection();
    const dx = px - this.x;
    const dy = py - this.y;
    const along = dx * dir.x + dy * dir.y;
    const perp = Math.abs(-dx * dir.y + dy * dir.x);
    return Math.abs(along) <= this.length * 0.5 + 18 && perp <= this.radius + 20;
  }

  getHandlePosition() {
    const outlet = this.getOutletPosition();
    const dir = this.getDirection();
    return {
      x: outlet.x + dir.x * 26,
      y: outlet.y + dir.y * 26
    };
  }

  update(dt, state, spawnParcelFn) {
    const events = [];
    if (!this.active) {
      return events;
    }

    if (state.energy <= 0) {
      this.active = false;
      events.push({ type: 'energy_depleted', pumpId: this.id });
      return events;
    }

    // Consume energy proportional to operating speed and load
    const loadFactor = 0.72 + (this.carrying.length / Math.max(1, this.capacity)) * 0.28;
    const energyCost = this.energyPerSec * this.speed * loadFactor * dt;
    state.consumeEnergy(energyCost);

    // Rotate helical auger blades
    this.helixPhase = (this.helixPhase + dt * this.speed * 9.0) % (Math.PI * 2);

    // Pull parcel from linked reservoir if intake cooldown elapsed
    if (this.intakeCooldown > 0) {
      this.intakeCooldown -= dt;
    }

    if (this.intakeCooldown <= 0 && this.carrying.length < this.capacity && this.reservoirId) {
      const reservoir = state.reservoirs.find((r) => r.id === this.reservoirId);
      if (reservoir && reservoir.hasWater()) {
        const intake = this.getIntakePosition();
        const parcel = spawnParcelFn(intake.x, intake.y, 0, 0, { state: 'IN_PUMP' });
        if (parcel) {
          reservoir.consumeOne();
          this.carrying.push({ progress: 0, parcel });
          this.intakeCooldown = 1 / Math.max(0.4, this.intakeRate * this.speed);
          events.push({
            type: 'pump_intake',
            pumpId: this.id,
            x: intake.x,
            y: intake.y
          });
        }
      }
    }

    // Advance parcels along the helical shaft and eject from outlet
    const dir = this.getDirection();
    const intake = this.getIntakePosition();
    const outlet = this.getOutletPosition();
    const exitSpeed = this.baseExitSpeed * (0.78 + 0.22 * this.speed);

    const remaining = [];
    for (const item of this.carrying) {
      item.progress += this.liftRate * this.speed * dt;
      if (item.progress >= 1) {
        const p = item.parcel;
        p.x = outlet.x + dir.x * 4;
        p.y = outlet.y + dir.y * 4;
        p.vx = dir.x * exitSpeed;
        p.vy = dir.y * exitSpeed;
        p.state = 'FREE';
        // Reset reboundCount so each pump's discharge obeys the mandatory bumper rebound rule
        p.reboundCount = 0;
        p.lastBumperId = null;
        p.lastPumpId = this.id;
        p.lastPumpExitAge = p.age;
        p.trail = [{ x: p.x, y: p.y }];
        events.push({
          type: 'pump_eject',
          pumpId: this.id,
          x: p.x,
          y: p.y
        });
      } else {
        // Position parcel visibly riding along the helical flute
        const t = item.progress;
        const wobble = Math.sin(t * Math.PI * 6 + this.helixPhase) * (this.radius * 0.35);
        item.parcel.x = intake.x + (outlet.x - intake.x) * t - dir.y * wobble;
        item.parcel.y = intake.y + (outlet.y - intake.y) * t + dir.x * wobble;
        remaining.push(item);
      }
    }
    this.carrying = remaining;

    return events;
  }
}
