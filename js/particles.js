(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Lightweight 2D particle system for ambient jungle fireflies, falling leaves, water splashes, pigment sparks, and tile dust.
   */
  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.ambientMotes = [];
    }

    initAmbient(width = 1280, height = 720, count = 42) {
      this.ambientMotes = [];
      const colors = ['#7cffb2', '#2ef2e2', '#ffd94a', '#ff7ae6'];
      for (let i = 0; i < count; i++) {
        this.ambientMotes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 18,
          vy: -8 - Math.random() * 14,
          size: 1.5 + Math.random() * 2.5,
          alpha: 0.25 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          color: colors[i % colors.length],
          isLeaf: i % 5 === 0,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 1.8,
        });
      }
    }

    spawnBurst(x, y, color, count = 12, opts = {}) {
      const speedMin = opts.speedMin ?? 45;
      const speedMax = opts.speedMax ?? 160;
      const gravity = opts.gravity ?? 260;
      const lifeMin = opts.lifeMin ?? 0.35;
      const lifeMax = opts.lifeMax ?? 0.85;
      const sizeMin = opts.sizeMin ?? 2.2;
      const sizeMax = opts.sizeMax ?? 5.2;

      for (let i = 0; i < count; i++) {
        const angle = opts.angleCenter !== undefined
          ? opts.angleCenter + (Math.random() - 0.5) * (opts.angleSpread ?? Math.PI)
          : Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const life = lifeMin + Math.random() * (lifeMax - lifeMin);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity,
          life,
          maxLife: life,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          color,
          glow: opts.glow !== false,
        });
      }
    }

    spawnWaterDroplets(x, y, color = '#59ecff', count = 6) {
      this.spawnBurst(x, y, color, count, {
        angleCenter: -Math.PI / 2,
        angleSpread: Math.PI * 0.9,
        speedMin: 40,
        speedMax: 120,
        gravity: 340,
        lifeMin: 0.3,
        lifeMax: 0.65,
        sizeMin: 2,
        sizeMax: 4.5,
      });
    }

    spawnTileCrumble(plat, count = 16) {
      for (let i = 0; i < count; i++) {
        const px = plat.x + Math.random() * plat.w;
        const py = plat.y + Math.random() * plat.h;
        const life = 0.45 + Math.random() * 0.55;
        this.particles.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 90,
          vy: -20 + Math.random() * 70,
          gravity: 520,
          life,
          maxLife: life,
          size: 3 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#4ec978' : '#7b6c58',
          glow: false,
        });
      }
    }

    update(dt, width = 1280, height = 720) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (const m of this.ambientMotes) {
        m.phase += dt * 1.8;
        m.x += (m.vx + Math.sin(m.phase) * 10) * dt;
        if (m.isLeaf) {
          m.y -= m.vy * 0.6 * dt;
          m.rot += m.rotSpeed * dt;
        } else {
          m.y += m.vy * dt;
        }

        if (m.y < -15) m.y = height + 15;
        if (m.y > height + 15) m.y = -15;
        if (m.x < -15) m.x = width + 15;
        if (m.x > width + 15) m.x = -15;
      }
    }

    clearDynamic() {
      this.particles.length = 0;
    }
  }

  App.ParticleSystem = ParticleSystem;
})();
