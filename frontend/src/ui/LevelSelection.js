/**
 * Renders the 5-level progression cards with lock/unlock states, stars, and best scores.
 */
export class LevelSelection {
  constructor({ levelManager, onSelectLevel, onBack }) {
    this.levelManager = levelManager;
    this.onSelectLevel = onSelectLevel;
    this.gridEl = document.getElementById('levels-grid');
    this.backBtn = document.getElementById('btn-levels-back');
    this.backBtn?.addEventListener('click', () => onBack());
  }

  render(progress) {
    if (!this.gridEl) return;
    const levels = this.levelManager.getAll();
    this.gridEl.innerHTML = '';

    for (const lvl of levels) {
      const unlocked = this.levelManager.isUnlocked(lvl.id, progress);
      const record = progress.levels?.[lvl.id];
      const stars = record?.stars || 0;
      const bestScore = record?.bestScore || 0;
      const diffClass =
        lvl.difficulty === 'Easy'
          ? 'pill-easy'
          : lvl.difficulty === 'Medium'
          ? 'pill-medium'
          : 'pill-hard';

      const card = document.createElement('article');
      card.className = `level-card ${unlocked ? '' : 'is-locked'}`;
      card.innerHTML = `
        <div class="level-card-header">
          <div>
            <div style="font-size:0.78rem;font-weight:700;color:var(--color-charcoal-soft);">Level 0${lvl.number}</div>
            <h3 style="font-size:1.28rem;">${lvl.name}</h3>
          </div>
          <span class="pill-badge ${diffClass}">${lvl.difficulty}</span>
        </div>
        <p style="font-size:0.86rem;color:var(--color-charcoal-soft);">${lvl.subtitle}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
          <div>
            <div class="stars-row" aria-label="${stars} out of 3 stars">
              ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}
            </div>
            <div style="font-size:0.78rem;font-weight:600;">
              ${record?.completed ? `Best: ${bestScore} pts` : unlocked ? 'Ready to play' : 'Locked — Complete previous terrace'}
            </div>
          </div>
          <button class="${unlocked ? 'btn-primary' : 'btn-ivory'}" ${unlocked ? '' : 'disabled'} data-level-id="${lvl.id}">
            ${record?.completed ? 'Replay' : unlocked ? 'Play' : 'Locked'}
          </button>
        </div>
      `;

      const btn = card.querySelector('button[data-level-id]');
      btn?.addEventListener('click', () => {
        if (unlocked) this.onSelectLevel(lvl.id);
      });

      this.gridEl.appendChild(card);
    }
  }
}
