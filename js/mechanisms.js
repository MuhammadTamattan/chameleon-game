(() => {
  const App = (window.ChameleonApp = window.ChameleonApp || {});

  /**
   * Archimedes vine-wheel network: manages mechanisms, pigment shifting, and mechanical rotation propagation.
   */
  class MechanismNetwork {
    constructor(mechDefs = []) {
      this.mechanisms = mechDefs.map((def) => ({
        id: def.id,
        label: def.label || def.id,
        x: def.x,
        y: def.y,
        radius: def.radius || 38,
        pigment: def.pigment || 'cyan',
        availablePigments: def.availablePigments ? [...def.availablePigments] : ['cyan', 'magenta'],
        drivenOnly: Boolean(def.drivenOnly),
        angle: def.angle || 0,
        angularVelocity: 0,
        pulsePhase: 0,
        highlight: 0,
        links: (def.links || []).map((l) => ({ ...l })),
      }));

      this.byId = new Map();
      for (const m of this.mechanisms) {
        this.byId.set(m.id, m);
      }

      this.selectedId = this.mechanisms.find((m) => !m.drivenOnly)?.id || this.mechanisms[0]?.id || null;
    }

    getMechanism(id) {
      return this.byId.get(id) || null;
    }

    getSelected() {
      return this.byId.get(this.selectedId) || null;
    }

    select(id) {
      if (this.byId.has(id)) {
        this.selectedId = id;
      }
    }

    findNearest(px, py, maxDist = 115, allowDrivenOnly = false) {
      let best = null;
      let bestDist = maxDist;
      for (const m of this.mechanisms) {
        if (!allowDrivenOnly && m.drivenOnly) continue;
        const d = Math.hypot(m.x - px, m.y - py);
        if (d <= bestDist) {
          bestDist = d;
          best = m;
        }
      }
      return best;
    }

    findAtPoint(px, py, padding = 10) {
      for (const m of this.mechanisms) {
        if (Math.hypot(m.x - px, m.y - py) <= m.radius + padding) {
          return m;
        }
      }
      return null;
    }

    shiftPigment(id) {
      const mech = this.byId.get(id);
      if (!mech) return null;
      const prev = mech.pigment;
      mech.pigment = App.cyclePigment(mech.pigment, mech.availablePigments);
      mech.highlight = 1;
      return { mech, prev, next: mech.pigment };
    }

    rotate(id, deltaAngle, dt = 1 / 60) {
      const root = this.byId.get(id);
      if (!root || Math.abs(deltaAngle) < 1e-6) {
        return { affected: new Map(), activeLinks: [] };
      }

      const affected = new Map();
      const activeLinks = [];
      const queue = [{ mech: root, delta: deltaAngle }];
      const visited = new Set([root.id]);

      while (queue.length > 0) {
        const { mech, delta } = queue.shift();
        mech.angle += delta;
        mech.angularVelocity = delta / Math.max(dt, 0.001);
        mech.pulsePhase = (mech.pulsePhase + Math.abs(delta) * 0.8) % 1;
        mech.highlight = Math.max(mech.highlight, 0.85);
        affected.set(mech.id, delta);

        for (const link of mech.links) {
          if (!App.isLinkActive(mech, link)) continue;
          const target = this.byId.get(link.targetId);
          if (!target) continue;
          activeLinks.push({ from: mech, to: target, link });
          if (!visited.has(target.id)) {
            visited.add(target.id);
            queue.push({ mech: target, delta: delta * (link.ratio ?? 1) });
          }
        }
      }

      return { affected, activeLinks };
    }

    stepDecay(dt) {
      for (const m of this.mechanisms) {
        m.angularVelocity *= Math.max(0, 1 - dt * 10);
        if (Math.abs(m.angularVelocity) < 0.01) m.angularVelocity = 0;
        m.highlight = Math.max(0, m.highlight - dt * 2.5);
      }
    }

    getAllLinks() {
      const result = [];
      for (const m of this.mechanisms) {
        for (const link of m.links) {
          const target = this.byId.get(link.targetId);
          if (!target) continue;
          result.push({
            from: m,
            to: target,
            pigment: link.pigment,
            ratio: link.ratio ?? 1,
            active: App.isLinkActive(m, link),
          });
        }
      }
      return result;
    }
  }

  App.MechanismNetwork = MechanismNetwork;
})();
