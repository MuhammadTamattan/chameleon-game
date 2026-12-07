import { drawJungleBackground } from './renderer_bg.js';
import {
  drawAqueducts,
  drawMechanismNetwork,
  drawPlatforms,
  drawWaterParcels,
  roundRect,
} from './renderer_world.js';
import { getPigmentInfo } from './pigment.js';

/**
 * Main 2D Canvas renderer orchestrating jungle layers, explorer, predator eyes, particles, and feedback.
 */
export class Renderer {
  constructor(canvas, width = 1280, height = 720) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = width;
    this.height = height;
    this.floatingTexts = [];
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  addFloatingText(x, y, text, color = '#ffffff', duration = 1.25) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: duration,
      maxLife: duration,
    });
  }

  triggerShake(intensity = 5, duration = 0.2) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y -= dt * 28;
      if (f.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }
  }

  clearEffects() {
    this.floatingTexts.length = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
  }

  render(state, time, allowShake = true) {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake transform
    if (allowShake && this.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    const parallaxX = state.player ? (state.player.centerX - this.width * 0.5) * 0.45 : 0;

    // 1. Background canopy & parallax jungle
    drawJungleBackground(ctx, this.width, this.height, time, state.level?.theme, parallaxX);

    // 2. Camouflage predator eyes nestled in the foliage behind platforms
    if (state.predator) {
      this._drawPredatorEyes(ctx, state.predator, time);
    }

    // 3. Ambient jungle particles (behind/around)
    if (state.particles) {
      this._drawAmbientMotes(ctx, state.particles.ambientMotes);
    }

    // 4. Water pools, vine aqueducts, and upper cisterns
    if (state.water) {
      drawAqueducts(ctx, state.water.parcels, time);
    }

    // 5. Platforms and 2-second unstable tiles
    if (state.platforms) {
      drawPlatforms(ctx, state.platforms, time);
    }

    // 6. Archimedes mechanism network & vine linkages
    if (state.mechanisms) {
      drawMechanismNetwork(
        ctx,
        state.mechanisms,
        time,
        state.nearMechId,
        state.hoverMechId
      );
    }

    // 7. Animated water parcels along the aqueducts
    if (state.water) {
      drawWaterParcels(ctx, state.water, time);
    }

    // 8. Controllable Explorer Character
    if (state.player) {
      this._drawExplorer(ctx, state.player, time);
    }

    // 9. Dynamic particles (water droplets, pigment sparks, crumbling dust)
    if (state.particles) {
      this._drawDynamicParticles(ctx, state.particles.particles);
    }

    // 10. Floating feedback messages
    this._drawFloatingTexts(ctx);

    // 11. Ravine warning mist & predator danger vignette
    if (state.level?.hasPit) {
      const pitMist = ctx.createLinearGradient(0, this.height - 55, 0, this.height);
      pitMist.addColorStop(0, 'rgba(20, 12, 34, 0)');
      pitMist.addColorStop(1, 'rgba(10, 4, 22, 0.82)');
      ctx.fillStyle = pitMist;
      ctx.fillRect(0, this.height - 55, this.width, 55);
    }

    if (state.predator && state.predator.aggressive && state.predator.threat > 45) {
      const intensity = ((state.predator.threat - 45) / 55) * 0.42;
      const pulse = intensity * (0.75 + Math.sin(time * 7) * 0.25);
      const vig = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.height * 0.3,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.72
      );
      vig.addColorStop(0, 'rgba(255, 40, 60, 0)');
      vig.addColorStop(1, `rgba(255, 35, 65, ${pulse.toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }

  _drawPredatorEyes(ctx, predator, time) {
    const threatRatio = predator.threat / 100;
    for (const eye of predator.eyes) {
      const openScale = eye.blinking > 0 ? Math.abs(eye.blinking - 0.08) / 0.08 : 1;
      const alpha = eye.visibility * (0.75 + Math.sin(eye.pulsePhase) * 0.25);
      const isAlert = predator.aggressive && predator.threat > 55;
      const glowColor = isAlert ? eye.alertColor : eye.baseColor;

      ctx.save();
      ctx.translate(eye.x, eye.y);
      ctx.scale(eye.scale, eye.scale);
      ctx.globalAlpha = alpha;

      // Subtle foliage shadow patch around camouflaged eyes
      ctx.fillStyle = 'rgba(3, 12, 10, 0.6)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      const offsets = [-10, 10];
      for (const ox of offsets) {
        // Eye outer glow
        const g = ctx.createRadialGradient(ox, 0, 1, ox, 0, 12);
        g.addColorStop(0, glowColor);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        // Almond sclera
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.ellipse(ox, 0, 6.5, Math.max(0.8, 3.8 * openScale), 0, 0, Math.PI * 2);
        ctx.fill();

        // Reptilian vertical slit pupil tracking player
        if (openScale > 0.25) {
          ctx.fillStyle = '#04120f';
          ctx.beginPath();
          const pupilW = isAlert ? 1.5 : 2.1 - threatRatio * 0.6;
          ctx.ellipse(
            ox + eye.lookX * 2.2,
            eye.lookY * 1.1,
            pupilW,
            3.1 * openScale,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  _drawExplorer(ctx, player, time) {
    const pInfo = getPigmentInfo(player.activePigment);
    ctx.save();
    ctx.translate(player.x + player.w * 0.5, player.y + player.h);
    ctx.scale(player.facing * player.scaleX, player.scaleY);

    const runBob = player.state === 'run' ? Math.sin(player.animTime * 16) * 2.5 : 0;
    const legSwing = player.state === 'run' ? Math.sin(player.animTime * 16) * 7 : 0;
    const armSwing = player.state === 'interact'
      ? Math.sin(time * 18) * 8
      : player.state === 'run'
        ? -legSwing * 0.65
        : Math.sin(time * 2.5) * 1.5;

    // Ground shadow
    if (player.grounded) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back leg
    ctx.strokeStyle = '#193b36';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -15 + runBob);
    ctx.lineTo(-4 - legSwing, -2);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = '#265c52';
    ctx.beginPath();
    ctx.moveTo(4, -15 + runBob);
    ctx.lineTo(4 + legSwing, -2);
    ctx.stroke();

    // Flowing chromatic chameleon scarf
    ctx.strokeStyle = pInfo.hex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-3, -30 + runBob);
    ctx.quadraticCurveTo(
      -16 - Math.abs(player.vx) * 0.02,
      -26 + Math.sin(time * 9) * 3,
      -21 - Math.abs(player.vx) * 0.03,
      -19 + Math.cos(time * 7) * 3
    );
    ctx.stroke();

    // Explorer tunic torso
    ctx.fillStyle = '#2d8a6e';
    roundRect(ctx, -10, -32 + runBob, 20, 19, 6);
    ctx.fill();
    ctx.strokeStyle = '#6cf2be';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brass belt & pouch
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(-9, -18 + runBob, 18, 3.5);

    // Head & Chameleon Crest Hood
    ctx.fillStyle = '#f2d0b6';
    ctx.beginPath();
    ctx.arc(1, -38 + runBob, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Chameleon hood crest
    ctx.fillStyle = '#1c5e4b';
    ctx.beginPath();
    ctx.arc(-1, -40 + runBob, 9.5, Math.PI * 0.78, Math.PI * 2.05);
    ctx.lineTo(-12, -37 + runBob);
    ctx.closePath();
    ctx.fill();

    // Glowing pigment crest jewel on hood
    ctx.fillStyle = pInfo.hex;
    ctx.beginPath();
    ctx.arc(4, -44 + runBob, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Explorer eye
    ctx.fillStyle = '#0b1e1a';
    ctx.beginPath();
    ctx.arc(5.5, -38 + runBob, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Arm holding Chromatic Archimedes Staff
    ctx.strokeStyle = '#f2d0b6';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(4, -28 + runBob);
    ctx.lineTo(11 + armSwing * 0.5, -21 + runBob);
    ctx.stroke();

    // Staff & glowing prism tip
    const tipX = 14 + armSwing * 0.6;
    const tipY = -34 + runBob;
    ctx.strokeStyle = '#9c6e3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(9 + armSwing * 0.4, -12 + runBob);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.fillStyle = pInfo.hex;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pInfo.glow;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawAmbientMotes(ctx, motes) {
    for (const m of motes) {
      ctx.save();
      ctx.globalAlpha = m.alpha * (0.7 + Math.sin(m.phase * 1.5) * 0.3);
      ctx.fillStyle = m.color;
      if (m.isLeaf) {
        ctx.translate(m.x, m.y);
        ctx.rotate(m.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, m.size * 1.7, m.size * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawDynamicParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx) {
    for (const f of this.floatingTexts) {
      const alpha = Math.min(1, f.life / (f.maxLife * 0.4));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 13px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
}

