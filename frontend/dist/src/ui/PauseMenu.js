/**
 * Controls the Pause overlay modal (Resume, Restart, Settings, Return to Level Select).
 */
export class PauseMenu {
  constructor(handlers) {
    this.modal = document.getElementById('modal-pause');
    this.btnResume = document.getElementById('btn-pause-resume');
    this.btnRestart = document.getElementById('btn-pause-restart');
    this.btnSettings = document.getElementById('btn-pause-settings');
    this.btnLevels = document.getElementById('btn-pause-levels');

    this.btnResume?.addEventListener('click', () => handlers.onResume());
    this.btnRestart?.addEventListener('click', () => handlers.onRestart());
    this.btnSettings?.addEventListener('click', () => handlers.onSettings());
    this.btnLevels?.addEventListener('click', () => handlers.onLevels());
  }

  open() {
    this.modal?.classList.add('is-open');
    this.btnResume?.focus();
  }

  close() {
    this.modal?.classList.remove('is-open');
  }
}
