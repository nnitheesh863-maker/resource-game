import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Manages Intro Screen, Main Menu, How-to-Play, Settings, and Credits modals.
 */
export class MainMenu {
  constructor(handlers) {
    this.handlers = handlers;
    this.els = {
      introBtnStart: document.getElementById('btn-intro-start'),
      introSoundBtn: document.getElementById('btn-intro-sound'),
      menuPlayBtn: document.getElementById('btn-menu-play'),
      menuLevelsBtn: document.getElementById('btn-menu-levels'),
      menuHowToBtn: document.getElementById('btn-menu-howto'),
      menuSettingsBtn: document.getElementById('btn-menu-settings'),
      menuCreditsBtn: document.getElementById('btn-menu-credits'),
      menuProgressSummary: document.getElementById('menu-progress-summary'),
      menuAchievements: document.getElementById('menu-achievements'),
      toggleSound: document.getElementById('toggle-sound'),
      toggleMusic: document.getElementById('toggle-music'),
      toggleReducedMotion: document.getElementById('toggle-reduced-motion'),
      rangeSoundVol: document.getElementById('range-sound-vol'),
      rangeMusicVol: document.getElementById('range-music-vol')
    };
    this._bindEvents();
  }

  _bindEvents() {
    this.els.introBtnStart?.addEventListener('click', () => this.handlers.onEnterMenu());
    this.els.introSoundBtn?.addEventListener('click', () => this.handlers.onToggleSoundQuick());
    this.els.menuPlayBtn?.addEventListener('click', () => this.handlers.onQuickPlay());
    this.els.menuLevelsBtn?.addEventListener('click', () => this.handlers.onOpenLevels());
    this.els.menuHowToBtn?.addEventListener('click', () => this.handlers.onOpenHowTo());
    this.els.menuSettingsBtn?.addEventListener('click', () => this.handlers.onOpenSettings());
    this.els.menuCreditsBtn?.addEventListener('click', () => this.handlers.onOpenCredits());

    this.els.toggleSound?.addEventListener('change', (e) =>
      this.handlers.onSettingsChange({ soundEnabled: e.target.checked })
    );
    this.els.toggleMusic?.addEventListener('change', (e) =>
      this.handlers.onSettingsChange({ musicEnabled: e.target.checked })
    );
    this.els.toggleReducedMotion?.addEventListener('change', (e) =>
      this.handlers.onSettingsChange({ reducedMotion: e.target.checked })
    );
    this.els.rangeSoundVol?.addEventListener('input', (e) =>
      this.handlers.onSettingsChange({ soundVolume: Number(e.target.value) })
    );
    this.els.rangeMusicVol?.addEventListener('input', (e) =>
      this.handlers.onSettingsChange({ musicVolume: Number(e.target.value) })
    );
  }

  renderProgress(progress) {
    const completed = progress.completedLevels?.length || 0;
    const stars = progress.totalStars || 0;
    const score = progress.totalScore || 0;

    if (this.els.menuProgressSummary) {
      this.els.menuProgressSummary.textContent =
        `${completed}/5 Gardens Complete • ${stars}/15 ★ • ${score} pts`;
    }

    if (this.els.introSoundBtn) {
      this.els.introSoundBtn.textContent = progress.settings?.soundEnabled
        ? 'Sound: ON'
        : 'Sound: OFF';
    }

    if (this.els.toggleSound) this.els.toggleSound.checked = Boolean(progress.settings?.soundEnabled);
    if (this.els.toggleMusic) this.els.toggleMusic.checked = Boolean(progress.settings?.musicEnabled);
    if (this.els.toggleReducedMotion) {
      this.els.toggleReducedMotion.checked = Boolean(progress.settings?.reducedMotion);
    }
    if (this.els.rangeSoundVol) {
      this.els.rangeSoundVol.value = String(progress.settings?.soundVolume ?? 0.75);
    }
    if (this.els.rangeMusicVol) {
      this.els.rangeMusicVol.value = String(progress.settings?.musicVolume ?? 0.45);
    }

    if (this.els.menuAchievements) {
      const unlocked = new Set(progress.achievements || []);
      this.els.menuAchievements.innerHTML = GAME_CONFIG.ACHIEVEMENTS.map((a) => {
        const isOn = unlocked.has(a.id);
        return `
          <div class="achievement-item ${isOn ? 'is-unlocked' : ''}">
            <strong>${isOn ? '★ ' : '○ '}${a.title}</strong>
            <div>${a.description}</div>
          </div>
        `;
      }).join('');
    }
  }
}
