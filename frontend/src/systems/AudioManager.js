/**
 * Self-contained Web Audio synthesizer for gentle Japanese garden soundscapes and foley.
 * Respects browser autoplay restrictions by initializing lazily on user interaction.
 */
export class AudioManager {
  constructor(initialSettings = {}) {
    this.soundEnabled = initialSettings.soundEnabled ?? true;
    this.musicEnabled = initialSettings.musicEnabled ?? true;
    this.soundVolume = initialSettings.soundVolume ?? 0.75;
    this.musicVolume = initialSettings.musicVolume ?? 0.45;

    this.ctx = null;
    this.sfxGain = null;
    this.musicGain = null;
    this._musicTimer = null;
    this._musicNoteIndex = 0;
  }

  applySettings(settings) {
    this.soundEnabled = settings.soundEnabled ?? this.soundEnabled;
    this.musicEnabled = settings.musicEnabled ?? this.musicEnabled;
    this.soundVolume = settings.soundVolume ?? this.soundVolume;
    this.musicVolume = settings.musicVolume ?? this.musicVolume;

    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.soundEnabled ? this.soundVolume : 0,
        this.ctx.currentTime,
        0.04
      );
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled ? this.musicVolume * 0.28 : 0,
        this.ctx.currentTime,
        0.08
      );
    }
    if (!this.musicEnabled) {
      this.stopMusic();
    } else if (this.ctx && !this._musicTimer) {
      this.startMusic();
    }
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.soundEnabled ? this.soundVolume : 0;
        this.musicGain.gain.value = this.musicEnabled ? this.musicVolume * 0.28 : 0;
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.musicEnabled && !this._musicTimer) {
      this.startMusic();
    }
  }

  startMusic() {
    if (!this.ctx || !this.musicEnabled || this._musicTimer) return;
    // Yo-scale Japanese pentatonic frequencies (D4, E4, G4, A4, B4, D5, E5)
    const notes = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25];
    const pattern = [0, 2, 4, 5, 4, 2, 3, 1];

    const playNote = () => {
      if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = notes[pattern[this._musicNoteIndex % pattern.length]];
      this._musicNoteIndex += 1;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.5);
    };

    playNote();
    this._musicTimer = setInterval(playNote, 1800);
  }

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  playTone(freq, duration = 0.12, type = 'sine', peak = 0.15, slideTo = null) {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.06, 'triangle', 0.1, 420);
  }

  playRotate() {
    this.playTone(310, 0.045, 'triangle', 0.07, 360);
  }

  playPumpToggle(active) {
    this.playTone(active ? 220 : 320, 0.14, 'sine', 0.12, active ? 360 : 180);
  }

  playBumperHit() {
    // Warm bamboo/stone resonant knock
    this.playTone(460, 0.09, 'triangle', 0.14, 380);
  }

  playWaterSplash() {
    this.playTone(680, 0.08, 'sine', 0.07, 420);
  }

  playCisternCollect(progressRatio = 0.5) {
    const baseFreq = 520 + progressRatio * 240;
    this.playTone(baseFreq, 0.18, 'sine', 0.14, baseFreq * 1.12);
  }

  playPrune() {
    this.playTone(880, 0.07, 'sawtooth', 0.06, 320);
  }

  playReject() {
    this.playTone(210, 0.14, 'triangle', 0.1, 160);
  }

  playWin() {
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.45, 'sine', 0.13), idx * 95);
    });
  }

  playLose() {
    const notes = [330, 293.66, 220];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.3, 'triangle', 0.1), idx * 120);
    });
  }
}
