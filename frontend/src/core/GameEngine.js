import { GAME_CONFIG } from '../config/gameConfig.js';
import { Camera } from './Camera.js';
import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { PhysicsWorld } from '../physics/PhysicsWorld.js';
import { HintSystem } from '../systems/HintSystem.js';
import { ResourceManager } from '../systems/ResourceManager.js';
import { ScoringSystem } from '../systems/ScoringSystem.js';

/**
 * Core game engine coordinating fixed-timestep simulation, level lifecycle,
 * player interactions, audio/particle cues, and UI event subscriptions.
 */
export class GameEngine {
  constructor({ renderer = null, particleSystem = null, animationManager = null, audioManager = null } = {}) {
    this.state = new GameState();
    this.physics = new PhysicsWorld();
    this.camera = new Camera();
    this.resourceManager = new ResourceManager();
    this.scoringSystem = new ScoringSystem();
    this.hintSystem = new HintSystem();

    this.renderer = renderer;
    this.particles = particleSystem;
    this.animations = animationManager;
    this.audio = audioManager;

    this.reducedMotion = false;
    this._listeners = new Map();
    this._hudSyncTimer = 0;

    this.loop = new GameLoop({
      onFixedUpdate: (dt) => this.stepFixed(dt),
      onRender: (frameDt) => this.render(frameDt)
    });
  }

  on(eventName, cb) {
    if (!this._listeners.has(eventName)) {
      this._listeners.set(eventName, new Set());
    }
    this._listeners.get(eventName).add(cb);
    return () => this._listeners.get(eventName)?.delete(cb);
  }

  emit(eventName, payload) {
    const cbs = this._listeners.get(eventName);
    if (!cbs) return;
    for (const cb of cbs) cb(payload);
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
    if (this.animations) {
      this.animations.setReducedMotion(this.reducedMotion);
    }
  }

  loadLevel(levelConfig) {
    this.state.loadLevel(levelConfig);
    this.hintSystem.reset();
    if (this.particles) this.particles.clear();
    if (this.animations) this.animations.resetForLevel(levelConfig);
    this.emit('level:loaded', { level: levelConfig, state: this.state });
    this.emitHudSnapshot();
  }

  startLoop() {
    this.loop.start();
  }

  stopLoop() {
    this.loop.stop();
  }

  pause() {
    if (this.state.status === 'PLAYING') {
      this.state.status = 'PAUSED';
      this.emit('state:paused', { state: this.state });
    }
  }

  resume() {
    if (this.state.status === 'PAUSED') {
      this.state.status = 'PLAYING';
      this.emit('state:resumed', { state: this.state });
    }
  }

  /**
   * Executes one deterministic fixed simulation tick (also usable directly in headless tests).
   */
  stepFixed(dt = GAME_CONFIG.FIXED_DT) {
    if (this.state.status !== 'PLAYING') return;

    this.state.elapsedTime += dt;

    for (const bumper of this.state.bumpers) {
      bumper.update(dt);
    }

    this.physics.step(dt, this.state);
    const events = this.physics.consumeEvents();
    this._handlePhysicsEvents(events);

    this.hintSystem.update(dt, this.state);
    this.state.cleanupParcels();

    const outcome = this.resourceManager.evaluateOutcome(this.state);
    if (outcome) {
      this.state.status = outcome.status;
      if (outcome.status === 'WON') {
        const result = this.scoringSystem.calculateResult(this.state);
        this.state.lastResult = result;
        this.audio?.playWin();
        if (this.particles) {
          for (const c of this.state.cisterns) {
            this.particles.emitCelebration(c.x, c.y - 24);
          }
        }
        this.emit('level:won', { result, state: this.state });
      } else {
        this.state.failReason = outcome.reason;
        this.audio?.playLose();
        this.emit('level:lost', { reason: outcome.reason, state: this.state });
      }
      this.emitHudSnapshot();
      return;
    }

    // Throttle DOM HUD updates to ~15 Hz while keeping canvas 60 FPS
    this._hudSyncTimer += dt;
    if (this._hudSyncTimer >= 0.066) {
      this._hudSyncTimer = 0;
      this.emitHudSnapshot();
    }
  }

  _handlePhysicsEvents(events) {
    for (const evt of events) {
      this.hintSystem.recordEvent(evt);
      switch (evt.type) {
        case 'bumper_hit':
          this.audio?.playBumperHit();
          this.particles?.emitSplash(evt.x, evt.y, 6);
          this.animations?.addRipple(evt.x, evt.y, '#F5B99C', 24);
          break;
        case 'pump_eject':
          this.particles?.emitMist(evt.x, evt.y);
          break;
        case 'cistern_collect': {
          const cistern = this.state.cisterns.find((c) => c.id === evt.cisternId);
          this.audio?.playCisternCollect(cistern ? cistern.fillRatio : 0.5);
          this.particles?.emitCollect(evt.x, evt.y, evt.justCompleted ? 14 : 7);
          this.animations?.addRipple(evt.x, evt.y, evt.justCompleted ? '#F3D88A' : '#CFEAE1', evt.justCompleted ? 34 : 20);
          if (evt.justCompleted) {
            this.camera.triggerImpulse(2.5, 0.2);
          }
          this.emitHudSnapshot();
          break;
        }
        case 'direct_reject':
          this.state.directRejectCount += 1;
          this.audio?.playReject();
          this.particles?.emitSplash(evt.x, evt.y, 4);
          if (this.state.directRejectCount === 1 || this.state.directRejectCount % 4 === 0) {
            this.emit('toast', {
              message: 'Water must rebound off an angled bumper wall first!',
              tone: 'peach'
            });
          }
          break;
        case 'cistern_overflow':
          this.audio?.playReject();
          this.particles?.emitSplash(evt.x, evt.y, 6);
          this.emit('toast', {
            message: 'Cistern overflowing! Stop or redirect the pump.',
            tone: 'danger'
          });
          break;
        case 'branch_warning':
          this.emit('toast', {
            message: 'A bonsai branch is about to sprout into the route!',
            tone: 'butter'
          });
          break;
        case 'water_lost':
          this.particles?.emitSplash(evt.x, evt.y, 3);
          break;
        case 'terrace_splash':
          this.particles?.emitSplash(evt.x, evt.y, 3);
          break;
        default:
          break;
      }
    }

    if (this.hintSystem.shouldSuggestAutoHint(this.state)) {
      this.emit('hint:suggested', {});
    }
  }

  render(frameDt) {
    const isPaused = this.state.status === 'PAUSED';
    this.camera.update(frameDt, this.reducedMotion || isPaused);
    if (this.animations && !isPaused) {
      this.animations.update(frameDt);
    }
    if (this.particles && !isPaused) {
      this.particles.update(frameDt);
    }
    if (this.renderer) {
      this.renderer.render(this.state, {
        camera: this.camera,
        particles: this.particles,
        animations: this.animations
      });
    }
  }

  // Player actions
  selectEntity(id) {
    const entity = this.state.selectById(id);
    this.audio?.playClick();
    this.emit('selection:changed', { entity, state: this.state });
    return entity;
  }

  rotateSelected(deltaDeg) {
    const entity = this.state.getSelectedEntity();
    if (!entity || (entity.type !== 'pump' && entity.type !== 'bumper')) return null;
    const angle = entity.rotateBy(deltaDeg);
    this.audio?.playRotate();
    this.emit('selection:changed', { entity, state: this.state });
    return angle;
  }

  setSelectedAngle(angleDeg) {
    const entity = this.state.getSelectedEntity();
    if (!entity || (entity.type !== 'pump' && entity.type !== 'bumper')) return null;
    const angle = entity.setAngle(angleDeg);
    this.emit('selection:changed', { entity, state: this.state });
    return angle;
  }

  toggleSelectedPump() {
    const entity = this.state.getSelectedEntity();
    if (!entity || entity.type !== 'pump') return false;
    if (!entity.active && this.state.energy <= 0) {
      this.emit('toast', { message: 'No energy left to run pumps!', tone: 'danger' });
      return false;
    }
    const active = entity.toggleActive();
    this.audio?.playPumpToggle(active);
    this.emit('selection:changed', { entity, state: this.state });
    this.emitHudSnapshot();
    return active;
  }

  setSelectedPumpSpeed(speed) {
    const entity = this.state.getSelectedEntity();
    if (!entity || entity.type !== 'pump') return null;
    const next = entity.setSpeed(speed);
    this.audio?.playClick();
    this.emit('selection:changed', { entity, state: this.state });
    return next;
  }

  pruneBranch(branchId = null) {
    const target = branchId
      ? this.state.branches.find((b) => b.id === branchId)
      : this.state.getSelectedEntity();
    if (!target || target.type !== 'branch') return false;
    if (!target.prunable || target.isPruned) return false;
    if (this.state.pruningCharges <= 0) {
      this.emit('toast', { message: 'No pruning charges remaining.', tone: 'danger' });
      return false;
    }

    const pruned = target.prune();
    if (pruned) {
      this.state.pruningCharges -= 1;
      this.state.prunesUsed += 1;
      this.audio?.playPrune();
      const seg = target.getWorldSegment();
      this.particles?.emitLeaves((seg.x1 + seg.x2) * 0.5, (seg.y1 + seg.y2) * 0.5, 10);
      this.emit('selection:changed', { entity: target, state: this.state });
      this.emitHudSnapshot();
    }
    return pruned;
  }

  requestHint() {
    const hint = this.hintSystem.requestHint(this.state);
    this.audio?.playClick();
    if (hint.targetId) {
      this.selectEntity(hint.targetId);
    }
    this.emit('hint:shown', hint);
    return hint;
  }

  emitHudSnapshot() {
    const collected = this.state.getTotalCollectedWater();
    const required = this.state.getTotalRequiredWater();
    const reservoirRemaining = this.state.reservoirs.reduce((s, r) => s + r.currentWater, 0);

    this.emit('hud:updated', {
      levelId: this.state.levelConfig?.id,
      levelNumber: this.state.levelConfig?.number,
      levelName: this.state.levelConfig?.name,
      difficulty: this.state.levelConfig?.difficulty,
      collectedWater: collected,
      requiredWater: required,
      reservoirWater: reservoirRemaining,
      waterLost: this.state.waterLost,
      energy: this.state.energy,
      maxEnergy: this.state.maxEnergy,
      pruningCharges: this.state.pruningCharges,
      maxPruningCharges: this.state.maxPruningCharges,
      elapsedTime: this.state.elapsedTime,
      timeLimit: this.state.timeLimit,
      cisterns: this.state.cisterns.map((c) => ({
        id: c.id,
        label: c.label,
        current: c.currentWater,
        required: c.requiredWater,
        maxCapacity: c.maxCapacity,
        completed: c.completed
      })),
      selectedEntity: this.state.getSelectedEntity(),
      tutorialText: this.hintSystem.getTutorialBanner(this.state)
    });
  }
}
