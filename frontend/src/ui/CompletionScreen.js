/**
 * Controls Level Completion & Game Over modals.
 */
export class CompletionScreen {
  constructor(handlers) {
    this.winModal = document.getElementById('modal-win');
    this.loseModal = document.getElementById('modal-lose');

    this.els = {
      winStars: document.getElementById('win-stars'),
      winScore: document.getElementById('win-score'),
      winWaterEff: document.getElementById('win-water-eff'),
      winTime: document.getElementById('win-time'),
      winBonus: document.getElementById('win-bonus'),
      winAchievements: document.getElementById('win-achievements'),
      btnNextLevel: document.getElementById('btn-win-next'),
      btnWinReplay: document.getElementById('btn-win-replay'),
      btnWinLevels: document.getElementById('btn-win-levels'),
      loseReason: document.getElementById('lose-reason'),
      btnRetry: document.getElementById('btn-lose-retry'),
      btnLoseLevels: document.getElementById('btn-lose-levels')
    };

    this.els.btnNextLevel?.addEventListener('click', () => handlers.onNextLevel());
    this.els.btnWinReplay?.addEventListener('click', () => handlers.onReplay());
    this.els.btnWinLevels?.addEventListener('click', () => handlers.onLevels());
    this.els.btnRetry?.addEventListener('click', () => handlers.onReplay());
    this.els.btnLoseLevels?.addEventListener('click', () => handlers.onLevels());
  }

  showWin(result, hasNextLevel, newlyUnlocked = []) {
    if (this.els.winStars) {
      this.els.winStars.textContent = `${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)}`;
    }
    if (this.els.winScore) this.els.winScore.textContent = `${result.totalScore} pts`;
    if (this.els.winWaterEff) this.els.winWaterEff.textContent = `${result.waterEfficiencyPct}%`;
    if (this.els.winTime) this.els.winTime.textContent = `${result.timeTakenSec}s`;
    if (this.els.winBonus) {
      const bonus =
        result.breakdown.waterBonus +
        result.breakdown.energyBonus +
        result.breakdown.timeBonus +
        result.breakdown.pruningBonus;
      this.els.winBonus.textContent = `+${bonus}`;
    }
    if (this.els.winAchievements) {
      this.els.winAchievements.innerHTML = newlyUnlocked.length
        ? newlyUnlocked.map((a) => `<span class="pill-badge pill-medium">★ Unlocked: ${a.title}</span>`).join(' ')
        : '';
    }
    if (this.els.btnNextLevel) {
      this.els.btnNextLevel.style.display = hasNextLevel ? 'inline-flex' : 'none';
    }
    this.winModal?.classList.add('is-open');
    (hasNextLevel ? this.els.btnNextLevel : this.els.btnWinReplay)?.focus();
  }

  showLose(reason) {
    if (this.els.loseReason) {
      this.els.loseReason.textContent = reason || 'The garden ran dry before all cisterns filled.';
    }
    this.loseModal?.classList.add('is-open');
    this.els.btnRetry?.focus();
  }

  closeAll() {
    this.winModal?.classList.remove('is-open');
    this.loseModal?.classList.remove('is-open');
  }
}
