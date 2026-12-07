(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Procedural Web Audio synthesizer for jungle ambience and gameplay sound effects.
   */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambienceGain = null;
      this.ambienceSource = null;
      this.ambienceTimer = 0;

      this.settings = {
        volume: 0.75,
        music: true,
        sfx: true,
      };

      this._lastRotateSfx = 0;
      this._lastWaterSfx = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.settings.volume;
        this.masterGain.connect(this.ctx.destination);

        this.ambienceGain = this.ctx.createGain();
        this.ambienceGain.gain.value = this.settings.music ? 0.18 : 0;
        this.ambienceGain.connect(this.masterGain);
        this._startAmbienceBed();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    applySettings(next) {
      Object.assign(this.settings, next);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.settings.volume, this.ctx.currentTime, 0.04);
      }
      if (this.ambienceGain && this.ctx) {
        this.ambienceGain.gain.setTargetAtTime(
          this.settings.music && this._isPlaying ? 0.18 : 0,
          this.ctx.currentTime,
          0.12
        );
      }
    }

    setPlaying(isPlaying) {
      this._isPlaying = Boolean(isPlaying);
      if (this.ambienceGain && this.ctx) {
        this.ambienceGain.gain.setTargetAtTime(
          this.settings.music && this._isPlaying ? 0.18 : 0,
          this.ctx.currentTime,
          0.12
        );
      }
    }

    _startAmbienceBed() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.025 * white) / 1.025;
        data[i] = lastOut * 2.2;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      src.connect(filter);
      filter.connect(this.ambienceGain);
      src.start();
      this.ambienceSource = src;
    }

    updateAmbience(dt) {
      if (!this.ctx || !this.settings.music || this.ctx.state !== 'running') return;
      this.ambienceTimer -= dt;
      if (this.ambienceTimer <= 0) {
        this.ambienceTimer = 2.4 + Math.random() * 2.8;
        const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
        const freq = scale[Math.floor(Math.random() * scale.length)];
        this._tone(freq, 0.48, 'sine', 0.055, this.ambienceGain);
      }
    }

    _tone(freq, duration, type = 'sine', gainVal = 0.15, dest = null, endFreq = null) {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(dest || this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playJump() {
      if (!this.settings.sfx) return;
      this.unlock();
      this._tone(240, 0.16, 'triangle', 0.14, null, 520);
    }

    playLand() {
      if (!this.settings.sfx) return;
      this.unlock();
      this._tone(130, 0.09, 'sine', 0.11, null, 68);
    }

    playRotateTick(nowSec) {
      if (!this.settings.sfx) return;
      if (nowSec - this._lastRotateSfx < 0.095) return;
      this._lastRotateSfx = nowSec;
      this.unlock();
      this._tone(190 + Math.random() * 30, 0.055, 'triangle', 0.085, null, 145);
    }

    playPigmentShift(pigmentId) {
      if (!this.settings.sfx) return;
      this.unlock();
      const roots = { cyan: 523.25, magenta: 622.25, yellow: 698.46, violet: 466.16 };
      const base = roots[pigmentId] || 523.25;
      this._tone(base, 0.22, 'sine', 0.14);
      setTimeout(() => this._tone(base * 1.25, 0.24, 'triangle', 0.1), 55);
    }

    playWaterMove(nowSec) {
      if (!this.settings.sfx) return;
      if (nowSec - this._lastWaterSfx < 0.22) return;
      this._lastWaterSfx = nowSec;
      this.unlock();
      this._tone(420 + Math.random() * 140, 0.11, 'sine', 0.075, null, 680);
    }

    playWaterDeliver() {
      if (!this.settings.sfx) return;
      this.unlock();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this._tone(f, 0.34, 'sine', 0.16), idx * 75);
      });
    }

    playTileCrack() {
      if (!this.settings.sfx) return;
      this.unlock();
      this._tone(210, 0.07, 'square', 0.075, null, 95);
    }

    playTileCollapse() {
      if (!this.settings.sfx) return;
      this.unlock();
      this._tone(140, 0.26, 'sawtooth', 0.11, null, 45);
    }

    playPredatorWarning() {
      if (!this.settings.sfx) return;
      this.unlock();
      this._tone(92, 0.35, 'sawtooth', 0.11, null, 68);
      setTimeout(() => this._tone(138, 0.25, 'triangle', 0.08, null, 88), 90);
    }

    playWin() {
      if (!this.settings.sfx) return;
      this.unlock();
      [392, 493.88, 587.33, 783.99, 987.77].forEach((f, idx) => {
        setTimeout(() => this._tone(f, 0.42, 'triangle', 0.16), idx * 90);
      });
    }

    playLose() {
      if (!this.settings.sfx) return;
      this.unlock();
      [293.66, 261.63, 220, 164.81].forEach((f, idx) => {
        setTimeout(() => this._tone(f, 0.36, 'sawtooth', 0.12), idx * 105);
      });
    }
  }

  App.AudioEngine = AudioEngine;
})();
