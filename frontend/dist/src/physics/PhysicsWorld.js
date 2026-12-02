import { GAME_CONFIG } from '../config/gameConfig.js';
import { CollisionSystem } from './CollisionSystem.js';
import { WaterPhysics } from './WaterPhysics.js';

/**
 * Deterministic fixed-timestep 2D physics world orchestrating parcels, pumps, bumpers,
 * branches, terraces, reservoirs, and cisterns.
 */
export class PhysicsWorld {
  constructor(options = {}) {
    this.width = options.width ?? GAME_CONFIG.WORLD_WIDTH;
    this.height = options.height ?? GAME_CONFIG.WORLD_HEIGHT;
    this.waterPhysics = new WaterPhysics(options);
    this.collisionSystem = new CollisionSystem(options.maxSpeed ?? GAME_CONFIG.MAX_PARCEL_SPEED);
    this.events = [];
  }

  consumeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  step(dt, state) {
    // 1. Update reservoirs (emit ambient or feed intake)
    for (const reservoir of state.reservoirs) {
      reservoir.update(dt);
    }

    // 2. Update branch obstacles (deterministic growth FSM & rotation)
    for (const branch of state.branches) {
      const branchEvents = branch.update(dt);
      for (const evt of branchEvents) {
        this.events.push(evt);
      }
    }

    // 3. Update screw pumps (intake, helical lift, outlet ejection, energy usage)
    for (const pump of state.pumps) {
      const pumpEvents = pump.update(dt, state, (x, y, vx, vy, meta) => {
        return state.spawnParcel(x, y, vx, vy, meta);
      });
      for (const evt of pumpEvents) {
        this.events.push(evt);
      }
    }

    // 4. Update cisterns (ripple animation)
    for (const cistern of state.cisterns) {
      cistern.update(dt);
    }

    // 5. Integrate free water parcels & resolve collisions (2 substeps for fast droplets)
    const subSteps = 2;
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      for (const parcel of state.parcels) {
        if (parcel.state !== 'FREE') continue;

        this.waterPhysics.integrate(parcel, subDt);

        // Check intake capture into active screw pumps (for multi-terrace transfer)
        if (this._tryPumpCapture(parcel, state)) {
          continue;
        }

        // Check cistern entry BEFORE wall bounce
        if (this._tryCisternCollection(parcel, state)) {
          continue;
        }

        // Check terrace catch-basin collection (e.g., secondary reservoir / terrace basin)
        if (this._tryReservoirReturn(parcel, state)) {
          continue;
        }

        // Check angled bumper walls (primary rebound rule!)
        for (const bumper of state.bumpers) {
          const hit = this.collisionSystem.resolveCircleOBB(parcel, bumper, {
            restitution: bumper.restitution,
            friction: bumper.friction
          });
          if (hit.hit && hit.bounced) {
            if (parcel.lastBumperId !== bumper.id || parcel.reboundCooldown <= 0) {
              parcel.reboundCount += 1;
              parcel.lastBumperId = bumper.id;
              parcel.reboundCooldown = 0.08;
              bumper.triggerFlash();
              this.events.push({
                type: 'bumper_hit',
                bumperId: bumper.id,
                x: hit.contactX,
                y: hit.contactY,
                impactSpeed: hit.impactSpeed,
                reboundCount: parcel.reboundCount
              });
            }
          }
        }

        // Check branch obstacles (if active / not pruned)
        for (const branch of state.branches) {
          if (branch.isPruned || !branch.isSolid()) continue;
          const seg = branch.getWorldSegment();
          const hit = this.collisionSystem.resolveCircleSegment(
            parcel,
            seg.x1,
            seg.y1,
            seg.x2,
            seg.y2,
            branch.thickness,
            0.48,
            0.12
          );
          if (hit.hit && hit.bounced) {
            this.events.push({
              type: 'branch_hit',
              branchId: branch.id,
              x: hit.contactX,
              y: hit.contactY,
              impactSpeed: hit.impactSpeed
            });
          }
        }

        // Check static stone terraces / wooden channels
        for (const terrace of state.terraces) {
          const hit = this.collisionSystem.resolveCircleOBB(parcel, terrace, {
            restitution: terrace.restitution ?? 0.35,
            friction: terrace.friction ?? 0.06
          });
          if (hit.hit && hit.bounced && hit.impactSpeed > 90) {
            this.events.push({
              type: 'terrace_splash',
              x: hit.contactX,
              y: hit.contactY
            });
          }
        }

        // World side wall reflections (keep droplets within diorama frame)
        if (parcel.x - parcel.radius < 10) {
          parcel.x = 10 + parcel.radius;
          parcel.vx = Math.abs(parcel.vx) * 0.65;
        } else if (parcel.x + parcel.radius > this.width - 10) {
          parcel.x = this.width - 10 - parcel.radius;
          parcel.vx = -Math.abs(parcel.vx) * 0.65;
        }

        // Top ceiling guard
        if (parcel.y - parcel.radius < 12) {
          parcel.y = 12 + parcel.radius;
          parcel.vy = Math.abs(parcel.vy) * 0.45;
        }

        // Bottom out-of-bounds -> Water lost
        if (parcel.y - parcel.radius > this.height + 16 || parcel.age > 24) {
          parcel.state = 'LOST';
          state.waterLost += 1;
          this.events.push({
            type: 'water_lost',
            x: parcel.x,
            y: Math.min(this.height - 8, parcel.y)
          });
        }
      }
    }
  }

  _tryPumpCapture(parcel, state) {
    // Allow a parcel that has already exited a different pump (or dropped into a basin)
    // to be captured by another pump's lower intake if it wasn't just ejected by that pump.
    for (const pump of state.pumps) {
      if (!pump.active) continue;
      if (parcel.lastPumpId === pump.id && parcel.age - parcel.lastPumpExitAge < 0.35) {
        continue;
      }
      if (pump.canCaptureParcel(parcel)) {
        pump.captureParcel(parcel);
        this.events.push({
          type: 'pump_capture',
          pumpId: pump.id,
          x: parcel.x,
          y: parcel.y
        });
        return true;
      }
    }
    return false;
  }

  _tryCisternCollection(parcel, state) {
    for (const cistern of state.cisterns) {
      const result = cistern.tryCollect(parcel);
      if (result === 'COLLECTED') {
        parcel.state = 'COLLECTED';
        this.events.push({
          type: 'cistern_collect',
          cisternId: cistern.id,
          x: parcel.x,
          y: cistern.y - cistern.height * 0.35,
          justCompleted: cistern.justCompleted
        });
        return true;
      }
      if (result === 'OVERFLOW') {
        parcel.state = 'LOST';
        state.waterLost += 1;
        state.overflowCount += 1;
        this.events.push({
          type: 'cistern_overflow',
          cisternId: cistern.id,
          x: parcel.x,
          y: cistern.y - cistern.height * 0.45
        });
        return true;
      }
      if (result === 'REJECTED_DIRECT') {
        this.events.push({
          type: 'direct_reject',
          cisternId: cistern.id,
          x: parcel.x,
          y: cistern.y - cistern.height * 0.5
        });
        return false;
      }
    }
    return false;
  }

  _tryReservoirReturn(parcel, state) {
    for (const reservoir of state.reservoirs) {
      if (reservoir.acceptsReturn && reservoir.containsPoint(parcel.x, parcel.y)) {
        // Only capture downward-moving parcels returning into a secondary basin
        if (parcel.vy > 0 && parcel.age > 0.25) {
          parcel.state = 'COLLECTED_TO_BASIN';
          reservoir.addWater(1);
          this.events.push({
            type: 'basin_collect',
            reservoirId: reservoir.id,
            x: parcel.x,
            y: reservoir.y - reservoir.height * 0.4
          });
          return true;
        }
      }
    }
    return false;
  }
}
