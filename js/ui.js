(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  function formatTime(seconds) {
    const s = Math.max(0, seconds);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
  }

  /**
   * Manages menu screens, settings persistence, and live HUD updates.
   */
  class UIManager {
    constructor(handlers) {
      this.handlers = handlers;
      this.returnScreen = 'menu';

      this.screens = {
        menu: document.getElementById('screen-menu'),
        levels: document.getElementById('screen-levels'),
        howto: document.getElementById('screen-howto'),
        settings: document.getElementById('screen-settings'),
        pause: document.getElementById('screen-pause'),
        win: document.getElementById('screen-win'),
        lose: document.getElementById('screen-lose'),
      };

      this.hud = document.getElementById('hud');
      this.elLevelName = document.getElementById('hud-level-name');
      this.elTimer = document.getElementById('hud-timer');
      this.elWaterList = document.getElementById('hud-water-list');
      this.elPigmentDot = document.getElementById('hud-pigment-dot');
      this.elPigmentName = document.getElementById('hud-pigment-name');
      this.elDangerCard = document.getElementById('hud-danger-card');
      this.elDangerPct = document.getElementById('hud-danger-pct');
      this.elDangerFill = document.getElementById('hud-danger-fill');
      this.elTutorialBanner = document.getElementById('hud-tutorial-banner');
      this.elTutorialText = document.getElementById('hud-tutorial-text');
      this.elMechInfo = document.getElementById('hud-mech-info');
      this.elMechNeedle = document.getElementById('hud-mech-needle');

      this.settings = this._loadSettings();
      this.progress = this._loadProgress();

      this._bindEvents();
      this._syncSettingsInputs();
      this.refreshLevelCards();
    }

    _loadSettings() {
      try {
        const raw = localStorage.getItem('chameleon_archimedes_settings');
        if (raw) {
          return {
            volume: 0.75,
            music: true,
            sfx: true,
            hints: true,
            shake: true,
            ...JSON.parse(raw),
          };
        }
      } catch {
        // Ignore storage errors
      }
      return { volume: 0.75, music: true, sfx: true, hints: true, shake: true };
    }

    _saveSettings() {
      try {
        localStorage.setItem('chameleon_archimedes_settings', JSON.stringify(this.settings));
      } catch {
        // Ignore storage errors
      }
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem('chameleon_archimedes_progress');
        if (raw) return JSON.parse(raw);
      } catch {
        // Ignore storage errors
      }
      return { cleared: {}, bestTimes: {} };
    }

    _saveProgress() {
      try {
        localStorage.setItem('chameleon_archimedes_progress', JSON.stringify(this.progress));
      } catch {
        // Ignore storage errors
      }
    }

    recordLevelWin(levelId, timeSec) {
      this.progress.cleared[levelId] = true;
      const prev = this.progress.bestTimes[levelId];
      if (prev === undefined || timeSec < prev) {
        this.progress.bestTimes[levelId] = timeSec;
      }
      this._saveProgress();
      this.refreshLevelCards();
    }

    refreshLevelCards() {
      const b1 = document.getElementById('badge-l1-clear');
      const b2 = document.getElementById('badge-l2-clear');
      const t1 = document.getElementById('best-l1');
      const t2 = document.getElementById('best-l2');

      if (b1) b1.classList.toggle('hidden', !this.progress.cleared[0]);
      if (b2) b2.classList.toggle('hidden', !this.progress.cleared[1]);
      if (t1) t1.textContent = `Best: ${this.progress.bestTimes[0] !== undefined ? formatTime(this.progress.bestTimes[0]) : '—'}`;
      if (t2) t2.textContent = `Best: ${this.progress.bestTimes[1] !== undefined ? formatTime(this.progress.bestTimes[1]) : '—'}`;
    }

    _syncSettingsInputs() {
      const vol = document.getElementById('set-volume');
      const music = document.getElementById('set-music');
      const sfx = document.getElementById('set-sfx');
      const hints = document.getElementById('set-hints');
      const shake = document.getElementById('set-shake');

      if (vol) vol.value = String(Math.round(this.settings.volume * 100));
      if (music) music.checked = this.settings.music;
      if (sfx) sfx.checked = this.settings.sfx;
      if (hints) hints.checked = this.settings.hints;
      if (shake) shake.checked = this.settings.shake;
    }

    _bindEvents() {
      document.getElementById('btn-play')?.addEventListener('click', () => {
        this.handlers.onStartLevel(0);
      });

      document.getElementById('btn-level-select')?.addEventListener('click', () => {
        this.refreshLevelCards();
        this.showScreen('levels');
      });

      document.getElementById('btn-how-to-play')?.addEventListener('click', () => {
        this.returnScreen = 'menu';
        this.showScreen('howto');
      });

      document.getElementById('btn-settings')?.addEventListener('click', () => {
        this.returnScreen = 'menu';
        this.showScreen('settings');
      });

      document.querySelectorAll('[data-back="menu"]').forEach((btn) => {
        btn.addEventListener('click', () => this.showScreen('menu'));
      });

      document.getElementById('btn-howto-back')?.addEventListener('click', () => {
        this.showScreen(this.returnScreen);
      });

      document.getElementById('btn-settings-back')?.addEventListener('click', () => {
        this.showScreen(this.returnScreen);
      });

      document.querySelectorAll('.btn-start-level').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-level')) || 0;
          this.handlers.onStartLevel(idx);
        });
      });

      document.getElementById('btn-hud-restart')?.addEventListener('click', () => {
        this.handlers.onRestart();
      });

      document.getElementById('btn-hud-pause')?.addEventListener('click', () => {
        this.handlers.onPauseToggle();
      });

      document.getElementById('btn-resume')?.addEventListener('click', () => {
        this.handlers.onResume();
      });
      document.getElementById('btn-pause-restart')?.addEventListener('click', () => {
        this.handlers.onRestart();
      });
      document.getElementById('btn-pause-howto')?.addEventListener('click', () => {
        this.returnScreen = 'pause';
        this.showScreen('howto');
      });
      document.getElementById('btn-pause-settings')?.addEventListener('click', () => {
        this.returnScreen = 'pause';
        this.showScreen('settings');
      });
      document.getElementById('btn-pause-menu')?.addEventListener('click', () => {
        this.handlers.onMainMenu();
      });

      document.getElementById('btn-next-level')?.addEventListener('click', () => {
        this.handlers.onNextLevel();
      });
      document.getElementById('btn-win-replay')?.addEventListener('click', () => {
        this.handlers.onRestart();
      });
      document.getElementById('btn-win-menu')?.addEventListener('click', () => {
        this.handlers.onMainMenu();
      });

      document.getElementById('btn-lose-retry')?.addEventListener('click', () => {
        this.handlers.onRestart();
      });
      document.getElementById('btn-lose-menu')?.addEventListener('click', () => {
        this.handlers.onMainMenu();
      });

      const updateSetting = () => {
        this.settings.volume = Number(document.getElementById('set-volume')?.value ?? 75) / 100;
        this.settings.music = Boolean(document.getElementById('set-music')?.checked);
        this.settings.sfx = Boolean(document.getElementById('set-sfx')?.checked);
        this.settings.hints = Boolean(document.getElementById('set-hints')?.checked);
        this.settings.shake = Boolean(document.getElementById('set-shake')?.checked);
        this._saveSettings();
        this.handlers.onSettingsChanged(this.settings);
      };

      ['set-volume', 'set-music', 'set-sfx', 'set-hints', 'set-shake'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', updateSetting);
        document.getElementById(id)?.addEventListener('change', updateSetting);
      });
    }

    showScreen(name) {
      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('active', key === name);
      });
    }

    setHudVisible(visible) {
      this.hud?.classList.toggle('hidden', !visible);
    }

    showWinScreen({ levelIndex, totalLevels, levelName, elapsed, peakThreat, delivered, total }) {
      document.getElementById('win-title').textContent = `${levelName} Complete!`;
      document.getElementById('win-subtitle').textContent =
        levelIndex + 1 < totalLevels
          ? 'The jungle spring flows anew. Ready for the Twin Cistern Challenge?'
          : 'Both ancient cisterns shine! You mastered the Chromatic Archimedes network!';
      document.getElementById('win-time').textContent = formatTime(elapsed);
      document.getElementById('win-threat').textContent = `${Math.round(peakThreat)}%`;
      document.getElementById('win-parcels').textContent = `${delivered} / ${total}`;

      const nextBtn = document.getElementById('btn-next-level');
      if (nextBtn) {
        nextBtn.classList.toggle('hidden', levelIndex + 1 >= totalLevels);
      }
      this.showScreen('win');
    }

    showLoseScreen(reason, title = 'Captured by Shadows') {
      document.getElementById('lose-title').textContent = title;
      document.getElementById('lose-reason').textContent = reason;
      this.showScreen('lose');
    }

    updateHud({ level, elapsed, water, activePigment, predator, targetMech, hintText }) {
      if (this.elLevelName) this.elLevelName.textContent = level.name;
      if (this.elTimer) this.elTimer.textContent = formatTime(elapsed);

      if (this.elWaterList && water) {
        this.elWaterList.innerHTML = water.parcels
          .map((p) => {
            const pct = Math.round(p.progress * 100);
            const status = p.delivered ? '✓ Delivered' : `${pct}%`;
            return `<span class="water-pill ${p.delivered ? 'delivered' : ''}">${p.name}: ${status}</span>`;
          })
          .join('');
      }

      const pInfo = App.getPigmentInfo(activePigment);
      if (this.elPigmentDot) {
        this.elPigmentDot.style.backgroundColor = pInfo.hex;
        this.elPigmentDot.style.color = pInfo.hex;
      }
      if (this.elPigmentName) {
        this.elPigmentName.textContent = pInfo.name;
        this.elPigmentName.style.color = pInfo.hex;
      }

      const threatPct = Math.round(predator ? predator.threat : 0);
      if (this.elDangerPct) {
        this.elDangerPct.textContent = predator?.aggressive ? `${threatPct}%` : 'CALM';
      }
      if (this.elDangerFill) {
        this.elDangerFill.style.width = `${threatPct}%`;
      }
      if (this.elDangerCard) {
        this.elDangerCard.classList.toggle('warning', Boolean(predator?.aggressive && threatPct >= 65));
      }

      if (this.elMechInfo && this.elMechNeedle) {
        if (targetMech) {
          const deg = Math.round(((targetMech.angle * 180) / Math.PI) % 360);
          const normDeg = deg < 0 ? deg + 360 : deg;
          const tp = App.getPigmentInfo(targetMech.pigment);
          this.elMechInfo.textContent = `${targetMech.label} • ${tp.name} (${normDeg}°)`;
          const speedNorm = Math.max(-1, Math.min(1, targetMech.angularVelocity / 5));
          this.elMechNeedle.style.left = `${50 + speedNorm * 40}%`;
          this.elMechNeedle.style.backgroundColor = tp.hex;
        } else {
          this.elMechInfo.textContent = 'Approach or click a wheel';
          this.elMechNeedle.style.left = '50%';
        }
      }

      if (this.elTutorialBanner && this.elTutorialText) {
        const show = Boolean(this.settings.hints && hintText);
        this.elTutorialBanner.classList.toggle('hidden', !show);
        if (show) {
          this.elTutorialText.textContent = hintText;
        }
      }
    }
  }

  App.formatTime = formatTime;
  App.UIManager = UIManager;
})();
