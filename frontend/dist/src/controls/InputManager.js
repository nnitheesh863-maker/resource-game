import { MouseControls } from './MouseControls.js';
import { TouchControls } from './TouchControls.js';

/**
 * Unified Pointer Events input manager supporting mobile touch & desktop mouse seamlessly.
 */
export class InputManager {
  constructor({ canvas, renderer, engine, audio, onPauseToggle, onRestart }) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.engine = engine;
    this.audio = audio;
    this.touch = new TouchControls();
    this.mouse = new MouseControls(engine, onPauseToggle, onRestart);

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
  }

  attach() {
    if (!this.canvas) return;
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointercancel', this._onPointerUp);
    this.mouse.attach();
  }

  detach() {
    if (!this.canvas) return;
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointercancel', this._onPointerUp);
    this.mouse.detach();
  }

  _handlePointerDown(e) {
    this.audio?.unlock();
    if (this.engine.state.status !== 'PLAYING') return;

    const world = this.renderer.clientToWorld(e.clientX, e.clientY);
    const state = this.engine.state;
    const selected = state.getSelectedEntity();

    // 1. Check if grabbing the selected entity's rotation handle
    if (selected && (selected.type === 'pump' || selected.type === 'bumper') && !selected.locked) {
      const handle = selected.getHandlePosition();
      if (Math.hypot(world.x - handle.x, world.y - handle.y) <= 28) {
        this.touch.beginHandleDrag(e.pointerId, selected, world);
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if unsupported
        }
        return;
      }
    }

    // 2. Hit-test interactive objects: prunable branches -> bumpers -> pumps
    const prunable = state.branches.find((br) => br.prunable && !br.isPruned && br.hitTest(world.x, world.y));
    if (prunable) {
      this.engine.selectEntity(prunable.id);
      return;
    }

    const bumper = state.bumpers.find((b) => b.hitTest(world.x, world.y));
    if (bumper) {
      this.engine.selectEntity(bumper.id);
      if (!bumper.locked) {
        const handle = bumper.getHandlePosition();
        if (Math.hypot(world.x - handle.x, world.y - handle.y) <= 32) {
          this.touch.beginHandleDrag(e.pointerId, bumper, world);
        }
      }
      return;
    }

    const pump = state.pumps.find((p) => p.hitTest(world.x, world.y));
    if (pump) {
      this.engine.selectEntity(pump.id);
      return;
    }
  }

  _handlePointerMove(e) {
    const world = this.renderer.clientToWorld(e.clientX, e.clientY);

    // Subtle diorama parallax tracking on desktop pointer hover
    if (e.pointerType === 'mouse') {
      const nx = (world.x / this.renderer.worldWidth) * 2 - 1;
      const ny = (world.y / this.renderer.worldHeight) * 2 - 1;
      this.engine.camera.setPointerNormalized(nx, ny);
    }

    if (this.touch.activePointerId === e.pointerId) {
      const selected = this.engine.state.getSelectedEntity();
      const updated = this.touch.updateDrag(e.pointerId, selected, world);
      if (updated !== null) {
        this.engine.emit('selection:changed', { entity: selected, state: this.engine.state });
      }
    }
  }

  _handlePointerUp(e) {
    if (this.touch.endDrag(e.pointerId)) {
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }
  }
}
