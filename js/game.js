import { LEVELS } from './levels.js';
import { Controls } from './controls.js';
import { Player } from './player.js';
import { MechanismNetwork } from './mechanisms.js';
import { WaterSystem } from './water.js';
import { ParticleSystem } from './particles.js';
import { PredatorSystem } from './predator.js';
import { updatePlatforms } from './tiles.js';
import { Renderer } from './renderer.js';
import { AudioEngine } from './audio.js';
import { UIManager } from './ui.js';
import { getPigmentInfo } from './pigment.js';
import { distance } from './collision.js';

const OPERATE_RANGE = 150;
const ROTATE_SPEED = 3.5; // radians per second

/**
 * Main Game controller and state machine.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = 1280;
    this.height = 720;

    this.controls = new Controls(canvas, this.width, this.height);
    this.particles = new ParticleSystem();
    this.particles.initAmbient(this.width, this.height, 44);
    this.renderer = new Renderer(canvas, this.width, this.height);
    this.audio = new AudioEngine();

    this.ui = new UIManager({
      onStartLevel: (idx) => this.startLevel(idx),
      onRestart: () => this.restartLevel(),
      onPauseToggle: () => this.togglePause(),
      onResume: () => this.resume(),
      onNextLevel: () => this.startLevel((this.levelIndex + 1) % LEVELS.length),
      onMainMenu: () => this.goToMainMenu(),
      onSettingsChanged: (s) => this.audio.applySettings(s),
    });

    this.audio.applySettings(this.ui.settings);

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'won' | 'lost'
    this.levelIndex = 0;
    this.totalTime = 0;
    this.elapsed = 0;
    this.playerIdleTime = 0;
    this._warnThrottle = 0;
    this._lastTimestamp = 0;
    this._rafId = null;

    this._loadLevelData(0);
    this.ui.setHudVisible(false);
    this.ui.showScreen('menu');
  }

  _loadLevelData(index) {
    this.levelIndex = index;
    const def = LEVELS[index] || LEVELS[0];
    this.level = def;
    this.platforms = def.platforms.map((p) => ({
      ...p,
      triggered: false,
      collapsed: false,
      timer: p.crumbleDuration ?? 2.0,
      respawnTimer: 0,
      lastCrackStep: 4,
    }));
    this.player = new Player(def.spawn.x, def.spawn.y);
    this.mechanisms = new MechanismNetwork(def.mechanisms);
    this.water = new WaterSystem(def.parcels);
    this.predator = new PredatorSystem(def.predator);
    this.particles.clearDynamic();
    this.renderer.clearEffects();

    const firstDrive = this.mechanisms.getSelected();
    if (firstDrive) {
      this.player.activePigment = firstDrive.pigment;
    }

    this.elapsed = 0;
    this.playerIdleTime = 0;
    this._warnThrottle = 0;
    this.nearMechId = null;
    this.hoverMechId = null;
  }

  startLevel(index) {
    this.audio.unlock();
    this._loadLevelData(index);
    this.mode = 'playing';
    this.ui.showScreen(null);
    this.ui.setHudVisible(true);
    this._syncHud();
  }

  restartLevel() {
    this.startLevel(this.levelIndex);
  }

  goToMainMenu() {
    this.mode = 'menu';
    this._loadLevelData(0);
    this.ui.setHudVisible(false);
    this.ui.showScreen('menu');
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.ui.showScreen('pause');
    } else if (this.mode === 'paused') {
      this.resume();
    }
  }

  resume() {
    if (this.mode === 'paused') {
      this.mode = 'playing';
      this.ui.showScreen(null);
    }
  }

  startLoop() {
    if (this._rafId !== null) return;
    this._lastTimestamp = performance.now();
    const tick = (now) => {
      const rawDt = (now - this._lastTimestamp) / 1000;
      this._lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.controls.endFrame();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  update(dt) {
    this.totalTime += dt;
    this.audio.updateAmbience(dt);

    // Global shortcuts
    if (this.controls.pausePressed && (this.mode === 'playing' || this.mode === 'paused')) {
      this.togglePause();
      return;
    }
    if (this.controls.restartPressed && (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'lost' || this.mode === 'won')) {
      this.restartLevel();
      return;
    }

    if (this.mode !== 'playing') {
      // Gently animate background particles in menu/overlays
      this.particles.update(dt, this.width, this.height);
      this.water.update(dt);
      this.renderer.update(dt);
      return;
    }

    this.elapsed += dt;
    this._warnThrottle = Math.max(0, this._warnThrottle - dt);

    // 1. Update explorer physics & platform collisions
    const pEvents = this.player.update(dt, this.controls, this.platforms, this.width);
    if (pEvents.jumped) {
      this.audio.playJump();
      this.particles.spawnBurst(this.player.centerX, this.player.y + this.player.h, '#88ffce', 6, {
        angleCenter: -Math.PI / 2,
        speedMin: 25,
        speedMax: 70,
        gravity: 200,
      });
    }
    if (pEvents.landed) {
      this.audio.playLand();
      this.particles.spawnBurst(this.player.centerX, this.player.y + this.player.h, '#9ef0c8', 5, {
        angleCenter: -Math.PI / 2,
        angleSpread: Math.PI * 0.9,
        speedMin: 20,
        speedMax: 55,
      });
    }

    // Track explorer idle time for predator tension
    if (Math.abs(this.player.vx) < 10 && !this.controls.interactHeld && !this.controls.mouse.leftDown) {
      this.playerIdleTime += dt;
    } else {
      this.playerIdleTime = 0;
    }

    // Check abyss fall lose condition
    if (this.level.hasPit && this.player.y > this.height + 35) {
      this._triggerLose('The explorer slipped into the deep chromatic ravine!', 'Fell into the Ravine');
      return;
    }

    // 2. Update 2-second unstable crumbling tiles
    const tileEvents = updatePlatforms(this.platforms, pEvents.standingPlatform, this.player, dt);
    for (const tile of tileEvents.newlyTriggered) {
      this.audio.playTileCrack();
      this.renderer.addFloatingText(tile.x + tile.w * 0.5, tile.y - 18, '2.0s Crumbling!', '#ffd94a', 1.1);
    }
    for (const tile of tileEvents.crackedStage) {
      this.audio.playTileCrack();
      this.particles.spawnTileCrumble(tile, 4);
    }
    for (const tile of tileEvents.collapsedTiles) {
      this.audio.playTileCollapse();
      this.particles.spawnTileCrumble(tile, 18);
      this.renderer.triggerShake(4.5, 0.18);
    }

    // 3. Identify nearby and hovered mechanisms
    const nearMech = this.mechanisms.findNearest(this.player.centerX, this.player.centerY, OPERATE_RANGE, false);
    this.nearMechId = nearMech ? nearMech.id : null;
    if (nearMech) {
      this.mechanisms.select(nearMech.id);
      this.player.activePigment = nearMech.pigment;
    }

    const hoverMech = this.controls.mouse.inside
      ? this.mechanisms.findAtPoint(this.controls.mouse.x, this.controls.mouse.y, 12)
      : null;
    this.hoverMechId = hoverMech ? hoverMech.id : null;

    // 4. Handle Pigment Shifting (Q key or Mouse Right-Click on mechanism)
    if (this.controls.pigmentPressed) {
      const target = nearMech || this.mechanisms.getSelected();
      if (target && !target.drivenOnly) {
        this._shiftMechanismPigment(target);
      }
    }
    if (this.controls.mouse.rightPressed && hoverMech) {
      this.mechanisms.select(hoverMech.id);
      if (hoverMech.drivenOnly) {
        this.renderer.addFloatingText(hoverMech.x, hoverMech.y - 45, 'Vine-Driven Only!', '#ffd94a', 1.1);
      } else if (distance(this.player.centerX, this.player.centerY, hoverMech.x, hoverMech.y) <= OPERATE_RANGE) {
        this._shiftMechanismPigment(hoverMech);
      } else {
        this.renderer.addFloatingText(hoverMech.x, hoverMech.y - 45, 'Walk closer to shift!', '#ffd94a', 1.1);
      }
    }

    // 5. Handle Mechanism Rotation (E key or Mouse Left-Click/Hold)
    let activeRotateMech = null;
    let rotateDir = 0;

    if (this.controls.interactHeld && nearMech) {
      activeRotateMech = nearMech;
      rotateDir = this.controls.shiftHeld ? -1 : 1;
    } else if (this.controls.mouse.leftDown) {
      const clicked = hoverMech;
      if (clicked) {
        this.mechanisms.select(clicked.id);
        if (clicked.drivenOnly) {
          if (this.controls.mouse.leftPressed) {
            this.renderer.addFloatingText(clicked.x, clicked.y - 46, 'Powered by Vine Belt!', '#67e8ff', 1.2);
          }
        } else if (distance(this.player.centerX, this.player.centerY, clicked.x, clicked.y) <= OPERATE_RANGE) {
          activeRotateMech = clicked;
          rotateDir = this.controls.shiftHeld ? -1 : 1;
        } else if (this.controls.mouse.leftPressed) {
          this.renderer.addFloatingText(clicked.x, clicked.y - 46, 'Walk closer to turn!', '#ffd94a', 1.2);
        }
      }
    }

    let activelyLifting = false;
    this.mechanisms.stepDecay(dt);
    this.player.interacting = Boolean(activeRotateMech);

    if (activeRotateMech && rotateDir !== 0) {
      this.audio.unlock();
      const deltaAngle = rotateDir * ROTATE_SPEED * dt;
      const rotRes = this.mechanisms.rotate(activeRotateMech.id, deltaAngle, dt);
      const waterRes = this.water.applyMechanismDeltas(rotRes.affected);

      this.audio.playRotateTick(this.totalTime);
      const pInfo = getPigmentInfo(activeRotateMech.pigment);
      if (Math.random() < 0.45) {
        this.particles.spawnBurst(activeRotateMech.x, activeRotateMech.y, pInfo.hex, 2, {
          speedMin: 30,
          speedMax: 75,
          gravity: 40,
          lifeMin: 0.25,
          lifeMax: 0.5,
        });
      }

      if (waterRes.movedAny) {
        activelyLifting = !waterRes.reversedAny;
        this.audio.playWaterMove(this.totalTime);
        for (const parcel of waterRes.movedParcels) {
          const pos = this.water.getParcelPosition(parcel);
          if (Math.random() < 0.55) {
            this.particles.spawnWaterDroplets(pos.x, pos.y, parcel.tint, 2);
          }
        }
      }

      if (waterRes.reversedAny && this._warnThrottle <= 0) {
        this._warnThrottle = 1.1;
        this.predator.addThreat(6);
        this.renderer.addFloatingText(activeRotateMech.x, activeRotateMech.y - 48, 'Wrong rotation direction!', '#ff6e7b', 1.1);
      } else if (rotRes.activeLinks.length === 0 && !waterRes.movedAny) {
        // Operating mechanism with an unlinked pigment increases predator suspicion
        this.predator.addThreat((this.predator.aggressive ? 11 : 4) * dt);
        if (this._warnThrottle <= 0) {
          this._warnThrottle = 1.25;
          this.renderer.addFloatingText(activeRotateMech.x, activeRotateMech.y - 48, 'No active link! Shift Pigment [Q]', '#ffd94a', 1.25);
        }
      }

      for (const deliveredParcel of waterRes.deliveredNow) {
        this.audio.playWaterDeliver();
        this.predator.coolThreat(15);
        const cis = deliveredParcel.cistern;
        this.particles.spawnBurst(cis.x + cis.w * 0.5, cis.y + 18, deliveredParcel.tint, 28, {
          speedMin: 60,
          speedMax: 210,
          gravity: 280,
          lifeMin: 0.5,
          lifeMax: 1.1,
        });
        this.renderer.addFloatingText(cis.x + cis.w * 0.5, cis.y - 18, `${cis.label} Filled!`, '#38e58d', 1.6);
      }
    }

    // 6. Update Water, Particles, Predator Threat, and Floating Texts
    this.water.update(dt);
    this.particles.update(dt, this.width, this.height);
    this.renderer.update(dt);

    const predEvents = this.predator.update(dt, this.player, {
      activelyLifting,
      playerIdleTime: this.playerIdleTime,
    });
    if (predEvents.warningPulse) {
      this.audio.playPredatorWarning();
      this.renderer.addFloatingText(this.player.centerX, this.player.y - 24, 'Predators Closing In!', '#ff4d5a', 1.2);
    }
    if (predEvents.triggeredLose) {
      this._triggerLose('The camouflaged jungle predators reached 100% threat!');
      return;
    }

    // 7. Check Win Condition
    if (this.water.allDelivered()) {
      this._triggerWin();
      return;
    }

    this._syncHud();
  }

  _shiftMechanismPigment(mech) {
    this.audio.unlock();
    const res = this.mechanisms.shiftPigment(mech.id);
    if (!res) return;
    this.player.activePigment = res.next;
    const pInfo = getPigmentInfo(res.next);
    this.audio.playPigmentShift(res.next);
    this.particles.spawnBurst(mech.x, mech.y, pInfo.hex, 14, {
      speedMin: 40,
      speedMax: 130,
      gravity: 60,
    });
    this.renderer.addFloatingText(mech.x, mech.y - 45, `Pigment: ${pInfo.name}`, pInfo.hex, 1.0);
  }

  _triggerWin() {
    this.mode = 'won';
    this.audio.playWin();
    this.ui.recordLevelWin(this.levelIndex, this.elapsed);
    this._syncHud();
    this.ui.showWinScreen({
      levelIndex: this.levelIndex,
      totalLevels: LEVELS.length,
      levelName: this.level.shortName,
      elapsed: this.elapsed,
      peakThreat: this.predator.peakThreat,
      delivered: this.water.deliveredCount(),
      total: this.water.parcels.length,
    });
  }

  _triggerLose(reason, title = 'Captured by Shadows') {
    this.mode = 'lost';
    this.audio.playLose();
    this.renderer.triggerShake(8, 0.35);
    this._syncHud();
    this.ui.showLoseScreen(reason, title);
  }

  _syncHud() {
    const targetMech =
      (this.nearMechId && this.mechanisms.getMechanism(this.nearMechId)) ||
      this.mechanisms.getSelected();
    const hintText = this.level.getHint
      ? this.level.getHint({ water: this.water, mechanisms: this.mechanisms, player: this.player })
      : '';

    this.ui.updateHud({
      level: this.level,
      elapsed: this.elapsed,
      water: this.water,
      activePigment: this.player.activePigment,
      predator: this.predator,
      targetMech,
      hintText,
    });
  }

  render() {
    this.renderer.render(
      {
        level: this.level,
        platforms: this.platforms,
        mechanisms: this.mechanisms,
        water: this.water,
        player: this.player,
        predator: this.predator,
        particles: this.particles,
        nearMechId: this.nearMechId,
        hoverMechId: this.hoverMechId,
      },
      this.totalTime,
      this.ui.settings.shake
    );
  }
}

