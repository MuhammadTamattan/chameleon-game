import { clamp } from './physics.js';

/**
 * Manages camouflaged jungle predator eyes and the threat/danger meter.
 */
export class PredatorSystem {
  constructor(config = {}) {
    this.aggressive = Boolean(config.aggressive);
    this.passiveRate = config.passiveRate ?? (this.aggressive ? 1.15 : 0);
    this.maxThreat = config.maxThreat ?? (this.aggressive ? 100 : 28);
    this.threat = 0;
    this.peakThreat = 0;
    this.warningCooldown = 0;
    this.eyes = (config.eyes || []).map((e, idx) => ({
      x: e.x,
      y: e.y,
      scale: e.scale ?? 1,
      baseColor: e.color || '#7bff70',
      alertColor: '#ff4257',
      blinkTimer: 1.5 + idx * 0.9,
      blinking: 0,
      lookX: 0,
      lookY: 0,
      visibility: e.baseVisibility ?? 0.35,
      pulsePhase: Math.random() * Math.PI * 2,
    }));
  }

  addThreat(amount) {
    this.threat = clamp(this.threat + amount, 0, this.maxThreat);
    if (this.threat > this.peakThreat) {
      this.peakThreat = this.threat;
    }
  }

  coolThreat(amount) {
    this.threat = clamp(this.threat - amount, 0, this.maxThreat);
  }

  update(dt, player, context = {}) {
    const events = { warningPulse: false, triggeredLose: false };
    this.warningCooldown = Math.max(0, this.warningCooldown - dt);

    // Passive tension buildup in active predator levels
    if (this.aggressive) {
      let rate = this.passiveRate;
      if (context.activelyLifting) {
        rate = -1.6; // Reward active water progress
      } else if (context.playerIdleTime > 4.0) {
        rate *= 1.45;
      }
      this.addThreat(rate * dt);
    } else if (this.threat > 0 && context.activelyLifting) {
      this.coolThreat(3.0 * dt);
    }

    const threatRatio = this.threat / 100;

    for (const eye of this.eyes) {
      eye.pulsePhase += dt * (2.2 + threatRatio * 4.5);

      // Subtle pupil tracking toward the explorer
      if (player) {
        const dx = player.centerX - eye.x;
        const dy = player.centerY - eye.y;
        const dist = Math.hypot(dx, dy) || 1;
        eye.lookX = clamp(dx / dist, -1, 1);
        eye.lookY = clamp(dy / dist, -1, 1);

        // Proximity intensifies camouflage eye visibility
        const prox = clamp(1 - dist / 420, 0, 1);
        const targetVis = this.aggressive
          ? clamp(0.28 + threatRatio * 0.65 + prox * 0.25, 0.25, 1)
          : clamp(0.22 + prox * 0.35, 0.2, 0.65);
        eye.visibility += (targetVis - eye.visibility) * Math.min(1, dt * 4);
      }

      // Natural blinking
      eye.blinkTimer -= dt;
      if (eye.blinkTimer <= 0) {
        eye.blinking = 0.16;
        eye.blinkTimer = 2.6 + Math.random() * 3.8 - threatRatio * 1.4;
      }
      if (eye.blinking > 0) {
        eye.blinking = Math.max(0, eye.blinking - dt);
      }
    }

    if (this.aggressive && this.threat >= 65 && this.warningCooldown <= 0) {
      events.warningPulse = true;
      this.warningCooldown = this.threat >= 85 ? 1.4 : 2.8;
    }

    if (this.aggressive && this.threat >= 100) {
      events.triggeredLose = true;
    }

    return events;
  }
}

