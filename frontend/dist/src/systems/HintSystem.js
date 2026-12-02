/**
 * Contextual tutorial and mechanical hint system.
 * Highlights target pump/bumper/branch without auto-solving the puzzle.
 */
export class HintSystem {
  constructor() {
    this.activeHighlightId = null;
    this.highlightTimer = 0;
    this.lastHintText = '';
    this.missedSinceLastCollect = 0;
  }

  reset() {
    this.activeHighlightId = null;
    this.highlightTimer = 0;
    this.lastHintText = '';
    this.missedSinceLastCollect = 0;
  }

  recordEvent(event) {
    if (event.type === 'cistern_collect' || event.type === 'basin_collect') {
      this.missedSinceLastCollect = 0;
    } else if (event.type === 'water_lost' || event.type === 'direct_reject') {
      this.missedSinceLastCollect += 1;
    }
  }

  update(dt, state) {
    if (this.highlightTimer > 0) {
      this.highlightTimer = Math.max(0, this.highlightTimer - dt);
      if (this.highlightTimer === 0) {
        this._clearHighlights(state);
      }
    }
  }

  _clearHighlights(state) {
    this.activeHighlightId = null;
    for (const p of state.pumps) p.highlighted = false;
    for (const b of state.bumpers) b.highlighted = false;
    for (const br of state.branches) br.highlighted = false;
  }

  _highlightEntity(state, id, duration = 4.5) {
    this._clearHighlights(state);
    this.activeHighlightId = id;
    this.highlightTimer = duration;
    const entity =
      state.pumps.find((p) => p.id === id) ||
      state.bumpers.find((b) => b.id === id) ||
      state.branches.find((br) => br.id === id);
    if (entity) {
      entity.highlighted = true;
    }
  }

  shouldSuggestAutoHint(state) {
    return state.directRejectCount >= 3 || this.missedSinceLastCollect >= 5;
  }

  getTutorialBanner(state) {
    const hints = state.levelConfig?.tutorialSteps;
    if (!hints || hints.length === 0) return null;

    if (state.levelConfig.id === 'level-01') {
      const pump = state.pumps[0];
      const bumper = state.bumpers[0];
      const cistern = state.cisterns[0];
      if (cistern && cistern.currentWater > 0) {
        return hints[3] || hints[hints.length - 1];
      }
      if (pump && !pump.active) {
        return hints[0];
      }
      if (bumper && Math.abs(bumper.angle - (state.levelConfig.hintSolution?.bumpers?.[bumper.id] ?? bumper.angle)) > 12) {
        return hints[2] || hints[1];
      }
      return hints[1] || hints[0];
    }

    return hints[0];
  }

  requestHint(state) {
    const solution = state.levelConfig?.hintSolution;
    if (!solution) {
      return {
        text: 'Aim your screw-pump onto an angled bumper so water rebounds into the cistern.',
        targetId: state.bumpers[0]?.id || state.pumps[0]?.id || null
      };
    }

    // 1. Check if a prunable branch is blocking and player still has charges
    if (solution.pruneBranches && state.pruningCharges > 0) {
      for (const branchId of solution.pruneBranches) {
        const br = state.branches.find((b) => b.id === branchId && !b.isPruned);
        if (br && (br.state === 'WARNING' || br.state === 'EXTENDING' || br.state === 'EXTENDED' || br.variant === 'knot')) {
          this._highlightEntity(state, br.id);
          this.lastHintText = `Select "${br.label}" and tap Prune to clear the water path.`;
          return { text: this.lastHintText, targetId: br.id };
        }
      }
    }

    // 2. Check pump angles & activation
    if (solution.pumps) {
      for (const [pumpId, targetAngle] of Object.entries(solution.pumps)) {
        const pump = state.pumps.find((p) => p.id === pumpId);
        if (!pump) continue;
        if (Math.abs(pump.angle - targetAngle) > 7) {
          this._highlightEntity(state, pump.id);
          const dir = targetAngle > pump.angle ? 'clockwise (+)' : 'counter-clockwise (-)';
          this.lastHintText = `Rotate "${pump.label}" ${dir} near ${Math.round(targetAngle)}° so water strikes the bumper.`;
          return { text: this.lastHintText, targetId: pump.id };
        }
        if (!pump.active && state.energy > 5) {
          // Only suggest starting if linked reservoir has water
          const res = state.reservoirs.find((r) => r.id === pump.reservoirId);
          if (!res || res.currentWater > 0) {
            this._highlightEntity(state, pump.id);
            this.lastHintText = `Tap Start on "${pump.label}" to lift water parcels.`;
            return { text: this.lastHintText, targetId: pump.id };
          }
        }
      }
    }

    // 3. Check bumper angles
    if (solution.bumpers) {
      for (const [bumperId, targetAngle] of Object.entries(solution.bumpers)) {
        const bumper = state.bumpers.find((b) => b.id === bumperId);
        if (!bumper) continue;
        if (Math.abs(bumper.angle - targetAngle) > 7) {
          this._highlightEntity(state, bumper.id);
          const dir = targetAngle > bumper.angle ? 'clockwise (+)' : 'counter-clockwise (-)';
          this.lastHintText = `Tilt "${bumper.label}" ${dir} toward ${Math.round(targetAngle)}° to rebound water into the target.`;
          return { text: this.lastHintText, targetId: bumper.id };
        }
      }
    }

    // Fallback guidance
    const fallbackTarget = state.bumpers[0]?.id || state.pumps[0]?.id || null;
    if (fallbackTarget) this._highlightEntity(state, fallbackTarget);
    this.lastHintText =
      state.directRejectCount > 0
        ? 'Remember: water must bounce off an angled bumper wall before entering any cistern.'
        : 'Your angles look close! Watch the droplet arc and fine-tune by 2°–5°.';
    return { text: this.lastHintText, targetId: fallbackTarget };
  }
}
