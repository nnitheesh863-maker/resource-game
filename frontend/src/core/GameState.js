import { GAME_CONFIG } from '../config/gameConfig.js';
import { BranchObstacle } from '../entities/BranchObstacle.js';
import { BumperWall } from '../entities/BumperWall.js';
import { Cistern } from '../entities/Cistern.js';
import { Reservoir } from '../entities/Reservoir.js';
import { ScrewPump } from '../entities/ScrewPump.js';
import { WaterParcel } from '../entities/WaterParcel.js';

/**
 * Holds active level runtime state, entities, pooled water parcels, and resources.
 */
export class GameState {
  constructor() {
    this._parcelPool = [];
    this._nextParcelId = 1;
    this.resetEmpty();
  }

  resetEmpty() {
    this.levelConfig = null;
    this.status = 'IDLE'; // 'IDLE' | 'PLAYING' | 'PAUSED' | 'WON' | 'LOST'
    this.failReason = null;
    this.elapsedTime = 0;
    this.timeLimit = 0;

    this.reservoirs = [];
    this.pumps = [];
    this.bumpers = [];
    this.branches = [];
    this.cisterns = [];
    this.terraces = [];
    this.decorations = [];

    this.parcels = [];
    this.waterTotal = 0;
    this.waterLost = 0;
    this.overflowCount = 0;
    this.maxOverflow = Infinity;

    this.energy = 100;
    this.maxEnergy = 100;
    this.pruningCharges = 0;
    this.maxPruningCharges = 0;
    this.prunesUsed = 0;

    this.selectedId = null;
    this.tutorialStep = 0;
    this.directRejectCount = 0;
    this.lastResult = null;
  }

  loadLevel(levelConfig) {
    this.resetEmpty();
    this.levelConfig = levelConfig;
    this.status = 'PLAYING';
    this.timeLimit = levelConfig.resources.timeLimit ?? 0;

    this.reservoirs = (levelConfig.reservoirs || []).map((r) => new Reservoir(r));
    this.pumps = (levelConfig.pumps || []).map((p) => new ScrewPump(p));
    this.bumpers = (levelConfig.bumpers || []).map((b) => new BumperWall(b));
    this.branches = (levelConfig.branches || []).map((br) => new BranchObstacle(br));
    this.cisterns = (levelConfig.cisterns || []).map((c) => new Cistern(c));
    this.terraces = (levelConfig.terraces || []).map((t) => ({ ...t }));
    this.decorations = (levelConfig.decorations || []).map((d) => ({ ...d }));

    this.waterTotal = this.reservoirs.reduce((sum, r) => sum + r.initialWater, 0);
    this.energy = levelConfig.resources.energy;
    this.maxEnergy = levelConfig.resources.energy;
    this.pruningCharges = levelConfig.resources.pruningCharges ?? 0;
    this.maxPruningCharges = this.pruningCharges;
    this.maxOverflow = levelConfig.resources.maxOverflow ?? Infinity;

    // Select first interactive pump by default so controls are immediately clear
    if (this.pumps.length > 0) {
      this.selectById(this.pumps[0].id);
    }
  }

  spawnParcel(x, y, vx = 0, vy = 0, meta = {}) {
    // Reclaim inactive parcels first to keep memory bounded
    let parcel = this._parcelPool.pop();
    if (!parcel) {
      if (this.parcels.length >= GAME_CONFIG.MAX_PARTICLES * 2) {
        this._recycleFinishedParcels();
        parcel = this._parcelPool.pop();
      }
      if (!parcel) {
        parcel = new WaterParcel(this._nextParcelId++);
      }
    }
    parcel.reset(this._nextParcelId++, x, y, vx, vy, meta);
    this.parcels.push(parcel);
    return parcel;
  }

  _recycleFinishedParcels() {
    const active = [];
    for (const p of this.parcels) {
      if (p.state === 'FREE' || p.state === 'IN_PUMP') {
        active.push(p);
      } else {
        this._parcelPool.push(p);
      }
    }
    this.parcels = active;
  }

  cleanupParcels() {
    if (this.parcels.length > 40) {
      this._recycleFinishedParcels();
    }
  }

  consumeEnergy(amount) {
    this.energy = Math.max(0, this.energy - amount);
  }

  getTotalCollectedWater() {
    return this.cisterns.reduce((sum, c) => sum + c.currentWater, 0);
  }

  getTotalRequiredWater() {
    return this.cisterns.reduce((sum, c) => sum + c.requiredWater, 0);
  }

  getRemainingWaterInSystem() {
    const inReservoirs = this.reservoirs.reduce((sum, r) => sum + r.currentWater, 0);
    const inMotion = this.parcels.reduce(
      (sum, p) => (p.state === 'FREE' || p.state === 'IN_PUMP' ? sum + 1 : sum),
      0
    );
    return inReservoirs + inMotion;
  }

  getSelectedEntity() {
    if (!this.selectedId) return null;
    return (
      this.pumps.find((p) => p.id === this.selectedId) ||
      this.bumpers.find((b) => b.id === this.selectedId) ||
      this.branches.find((br) => br.id === this.selectedId) ||
      null
    );
  }

  selectById(id) {
    this.selectedId = id;
    for (const p of this.pumps) p.selected = p.id === id;
    for (const b of this.bumpers) b.selected = b.id === id;
    for (const br of this.branches) br.selected = br.id === id;
    return this.getSelectedEntity();
  }
}
