import { cyclePigment, isLinkActive } from './pigment.js';

/**
 * Archimedes vine-wheel network: manages mechanisms, pigment shifting, and mechanical rotation propagation.
 */
export class MechanismNetwork {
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

  /**
   * Finds the closest mechanism to (px, py) within maxDist.
   */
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

  /**
   * Finds a mechanism under mouse coordinates (px, py).
   */
  findAtPoint(px, py, padding = 10) {
    for (const m of this.mechanisms) {
      if (Math.hypot(m.x - px, m.y - py) <= m.radius + padding) {
        return m;
      }
    }
    return null;
  }

  /**
   * Cycles the pigment of a mechanism (does not shift drivenOnly mechanisms unless explicitly allowed).
   */
  shiftPigment(id) {
    const mech = this.byId.get(id);
    if (!mech) return null;
    const prev = mech.pigment;
    mech.pigment = cyclePigment(mech.pigment, mech.availablePigments);
    mech.highlight = 1;
    return { mech, prev, next: mech.pigment };
  }

  /**
   * Applies rotation to a source mechanism and propagates torque through all matching active pigment links.
   * Returns a summary map of { id -> deltaAngle } for all affected mechanisms.
   */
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
        if (!isLinkActive(mech, link)) continue;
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

  /**
   * Decays angular velocities and highlight glow each frame when not actively cranked.
   */
  stepDecay(dt) {
    for (const m of this.mechanisms) {
      m.angularVelocity *= Math.max(0, 1 - dt * 10);
      if (Math.abs(m.angularVelocity) < 0.01) m.angularVelocity = 0;
      m.highlight = Math.max(0, m.highlight - dt * 2.5);
    }
  }

  /**
   * Returns all links across the network with their active status for rendering and UI inspection.
   */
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
          active: isLinkActive(m, link),
        });
      }
    }
    return result;
  }
}

