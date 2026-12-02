/**
 * Desktop mouse wheel & keyboard shortcut adapter.
 */
export class MouseControls {
  constructor(engine, onPauseToggle, onRestart) {
    this.engine = engine;
    this.onPauseToggle = onPauseToggle;
    this.onRestart = onRestart;
    this._onKeyDown = this._handleKeyDown.bind(this);
  }

  attach() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this._onKeyDown);
  }

  detach() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this._onKeyDown);
  }

  _handleKeyDown(e) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const status = this.engine.state.status;
    if (e.key === 'Escape') {
      if (status === 'PLAYING' || status === 'PAUSED') {
        e.preventDefault();
        this.onPauseToggle?.();
      }
      return;
    }

    if (status !== 'PLAYING') return;

    const step = e.shiftKey ? 1 : 4;
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'q') {
      e.preventDefault();
      this.engine.rotateSelected(-step);
    } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'e') {
      e.preventDefault();
      this.engine.rotateSelected(step);
    } else if (e.key === ' ') {
      e.preventDefault();
      this.engine.toggleSelectedPump();
    } else if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      this.engine.pruneBranch();
    } else if (e.key.toLowerCase() === 'h') {
      e.preventDefault();
      this.engine.requestHint();
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      this.onRestart?.();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const selectable = [
        ...this.engine.state.pumps,
        ...this.engine.state.bumpers,
        ...this.engine.state.branches.filter((b) => b.prunable && !b.isPruned)
      ];
      if (selectable.length === 0) return;
      const curIdx = selectable.findIndex((item) => item.id === this.engine.state.selectedId);
      const next = selectable[(curIdx + 1) % selectable.length];
      this.engine.selectEntity(next.id);
    }
  }
}
