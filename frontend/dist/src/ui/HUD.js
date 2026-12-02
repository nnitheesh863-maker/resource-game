/**
 * Event-driven Gameplay HUD & Bottom Mobile-First Control Dock.
 */
export class HUD {
  constructor(engine, handlers) {
    this.engine = engine;
    this.handlers = handlers;

    this.els = {
      levelLabel: document.getElementById('hud-level-label'),
      waterChip: document.getElementById('hud-water'),
      energyFill: document.getElementById('hud-energy-fill'),
      energyText: document.getElementById('hud-energy-text'),
      timerChip: document.getElementById('hud-timer'),
      pruneChip: document.getElementById('hud-prune-chip'),
      tutorialChip: document.getElementById('hud-tutorial'),
      selectionLabel: document.getElementById('dock-selection-label'),
      btnPause: document.getElementById('btn-hud-pause'),
      btnCycle: document.getElementById('btn-dock-cycle'),
      btnRotLeftFine: document.getElementById('btn-rot-left-fine'),
      btnRotLeft: document.getElementById('btn-rot-left'),
      btnRotRight: document.getElementById('btn-rot-right'),
      btnRotRightFine: document.getElementById('btn-rot-right-fine'),
      btnPumpToggle: document.getElementById('btn-pump-toggle'),
      btnPumpSpeed: document.getElementById('btn-pump-speed'),
      btnPrune: document.getElementById('btn-prune-branch'),
      btnHint: document.getElementById('btn-dock-hint'),
      btnRestart: document.getElementById('btn-dock-restart')
    };

    this._bindEvents();
  }

  _bindEvents() {
    this.els.btnPause?.addEventListener('click', () => this.handlers.onPause());
    this.els.btnHint?.addEventListener('click', () => this.engine.requestHint());
    this.els.btnRestart?.addEventListener('click', () => this.handlers.onRestart());

    this.els.btnCycle?.addEventListener('click', () => {
      const s = this.engine.state;
      const items = [
        ...s.pumps,
        ...s.bumpers,
        ...s.branches.filter((b) => b.prunable && !b.isPruned)
      ];
      if (!items.length) return;
      const idx = items.findIndex((i) => i.id === s.selectedId);
      const next = items[(idx + 1) % items.length];
      this.engine.selectEntity(next.id);
    });

    this.els.btnRotLeft?.addEventListener('click', () => this.engine.rotateSelected(-6));
    this.els.btnRotLeftFine?.addEventListener('click', () => this.engine.rotateSelected(-1));
    this.els.btnRotRight?.addEventListener('click', () => this.engine.rotateSelected(6));
    this.els.btnRotRightFine?.addEventListener('click', () => this.engine.rotateSelected(1));

    this.els.btnPumpToggle?.addEventListener('click', () => this.engine.toggleSelectedPump());
    this.els.btnPumpSpeed?.addEventListener('click', () => {
      const entity = this.engine.state.getSelectedEntity();
      if (!entity || entity.type !== 'pump') return;
      const speeds = [0.7, 1.0, 1.35];
      const idx = speeds.findIndex((v) => Math.abs(v - entity.speed) < 0.15);
      const nextSpeed = speeds[(idx + 1) % speeds.length];
      this.engine.setSelectedPumpSpeed(nextSpeed);
    });

    this.els.btnPrune?.addEventListener('click', () => this.engine.pruneBranch());
  }

  update(snapshot) {
    if (!snapshot) return;
    if (this.els.levelLabel) {
      this.els.levelLabel.textContent = `L0${snapshot.levelNumber} • ${snapshot.levelName}`;
    }
    if (this.els.waterChip) {
      this.els.waterChip.textContent = `💧 ${snapshot.collectedWater}/${snapshot.requiredWater}`;
    }
    const energyPct = snapshot.maxEnergy > 0
      ? Math.max(0, Math.round((snapshot.energy / snapshot.maxEnergy) * 100))
      : 0;
    if (this.els.energyFill) {
      this.els.energyFill.style.width = `${energyPct}%`;
    }
    if (this.els.energyText) {
      this.els.energyText.textContent = `${energyPct}%`;
    }

    if (this.els.timerChip) {
      if (snapshot.timeLimit > 0) {
        const rem = Math.max(0, Math.ceil(snapshot.timeLimit - snapshot.elapsedTime));
        this.els.timerChip.style.display = 'inline-flex';
        this.els.timerChip.textContent = `⏱ ${rem}s`;
      } else {
        this.els.timerChip.style.display = 'none';
      }
    }

    if (this.els.pruneChip) {
      if (snapshot.maxPruningCharges > 0) {
        this.els.pruneChip.style.display = 'inline-flex';
        this.els.pruneChip.textContent = `✂ ${snapshot.pruningCharges}`;
      } else {
        this.els.pruneChip.style.display = 'none';
      }
    }

    if (this.els.tutorialChip) {
      if (snapshot.tutorialText) {
        this.els.tutorialChip.style.display = 'block';
        this.els.tutorialChip.textContent = snapshot.tutorialText;
      } else {
        this.els.tutorialChip.style.display = 'none';
      }
    }

    this.updateSelectionControls(snapshot.selectedEntity, snapshot.pruningCharges);
  }

  updateSelectionControls(entity, pruningCharges = this.engine.state.pruningCharges) {
    if (!entity) {
      if (this.els.selectionLabel) this.els.selectionLabel.textContent = 'Tap Pump, Bumper, or Knot';
      return;
    }

    const isPump = entity.type === 'pump';
    const isBumper = entity.type === 'bumper';
    const isBranch = entity.type === 'branch';

    if (this.els.selectionLabel) {
      if (isPump || isBumper) {
        this.els.selectionLabel.textContent = `${entity.label} (${Math.round(entity.angle)}°)`;
      } else {
        this.els.selectionLabel.textContent = entity.isPruned ? `${entity.label} (Pruned)` : entity.label;
      }
    }

    const canRotate = (isPump || isBumper) && !entity.locked;
    for (const btn of [
      this.els.btnRotLeftFine,
      this.els.btnRotLeft,
      this.els.btnRotRight,
      this.els.btnRotRightFine
    ]) {
      if (btn) btn.disabled = !canRotate;
    }

    if (this.els.btnPumpToggle) {
      this.els.btnPumpToggle.style.display = isPump ? 'inline-flex' : 'none';
      if (isPump) {
        this.els.btnPumpToggle.textContent = entity.active ? 'Pause Pump' : 'Start Pump';
        this.els.btnPumpToggle.className = `btn-compact ${entity.active ? 'btn-peach' : 'btn-primary'}`;
      }
    }

    if (this.els.btnPumpSpeed) {
      this.els.btnPumpSpeed.style.display = isPump && entity.speedAdjustable ? 'inline-flex' : 'none';
      if (isPump) {
        const tag = entity.speed < 0.85 ? 'Slow' : entity.speed > 1.15 ? 'Fast' : 'Std';
        this.els.btnPumpSpeed.textContent = `Speed: ${tag}`;
      }
    }

    if (this.els.btnPrune) {
      const showPrune = isBranch && entity.prunable && !entity.isPruned;
      this.els.btnPrune.style.display = showPrune ? 'inline-flex' : 'none';
      this.els.btnPrune.disabled = pruningCharges <= 0;
    }
  }
}
