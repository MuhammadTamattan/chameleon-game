import { clamp } from './physics.js';

/**
 * Manages water pools, multi-stage Archimedes vine aqueducts, water parcels, and upper cistern delivery.
 */
export class WaterSystem {
  constructor(parcelDefs = []) {
    this.parcels = parcelDefs.map((def) => ({
      id: def.id,
      name: def.name || 'Spring Parcel',
      tint: def.tint || '#48e8ff',
      glow: def.glow || 'rgba(72, 232, 255, 0.7)',
      pool: { ...def.pool },
      cistern: { ...def.cistern, fill: 0 },
      path: def.path.map((pt) => ({ ...pt })),
      stages: def.stages.map((st) => ({ ...st })),
      progress: 0,
      delivered: false,
      justDelivered: false,
      activeFlowTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      lastDirection: 0,
    }));
  }

  /**
   * Advances water parcels based on mechanism angle deltas returned by MechanismNetwork.rotate().
   * Returns { movedAny, deliveredNow, reversedAny, movedParcels }.
   */
  applyMechanismDeltas(affectedMap) {
    const result = {
      movedAny: false,
      deliveredNow: [],
      reversedAny: false,
      movedParcels: [],
    };

    for (const parcel of this.parcels) {
      if (parcel.delivered) continue;

      let prevProgress = parcel.progress;
      let deltaProgress = 0;

      for (const stage of parcel.stages) {
        const deltaAngle = affectedMap.get(stage.driverMechId);
        if (!deltaAngle) continue;

        const inStage =
          parcel.progress >= stage.minProgress - 0.0001 &&
          parcel.progress <= stage.maxProgress + 0.0001;

        if (!inStage) continue;

        const sign = stage.requiredSign ?? 1;
        const speed = stage.speedPerRad ?? 0.055;
        const step = deltaAngle * sign * speed;

        if (step > 0) {
          const next = Math.min(stage.maxProgress, parcel.progress + step);
          deltaProgress += next - parcel.progress;
          parcel.progress = next;
        } else if (step < 0) {
          const next = Math.max(stage.minProgress, parcel.progress + step);
          if (next < parcel.progress) {
            result.reversedAny = true;
          }
          deltaProgress += next - parcel.progress;
          parcel.progress = next;
        }
      }

      if (Math.abs(parcel.progress - prevProgress) > 1e-5) {
        parcel.activeFlowTimer = 0.25;
        parcel.lastDirection = Math.sign(deltaProgress);
        result.movedAny = true;
        result.movedParcels.push(parcel);
      }

      if (parcel.progress >= 0.999) {
        parcel.progress = 1;
        parcel.delivered = true;
        parcel.justDelivered = true;
        result.deliveredNow.push(parcel);
      }
    }

    return result;
  }

  update(dt) {
    for (const parcel of this.parcels) {
      parcel.bobPhase += dt * 3.2;
      parcel.activeFlowTimer = Math.max(0, parcel.activeFlowTimer - dt);
      parcel.justDelivered = false;
      if (parcel.delivered) {
        parcel.cistern.fill = Math.min(1, parcel.cistern.fill + dt * 1.4);
      }
    }
  }

  /**
   * Computes current world (x, y) position of a parcel along its aqueduct polyline.
   */
  getParcelPosition(parcel) {
    const pts = parcel.path;
    if (!pts || pts.length === 0) return { x: 0, y: 0 };
    if (pts.length === 1) return { x: pts[0].x, y: pts[0].y };

    // Compute cumulative segment lengths
    const lengths = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      lengths.push(len);
      total += len;
    }

    if (total <= 0) return { x: pts[0].x, y: pts[0].y };

    const targetDist = clamp(parcel.progress, 0, 1) * total;
    let accum = 0;
    for (let i = 0; i < lengths.length; i++) {
      const segLen = lengths[i];
      if (accum + segLen >= targetDist || i === lengths.length - 1) {
        const localT = segLen > 0 ? clamp((targetDist - accum) / segLen, 0, 1) : 0;
        const x = pts[i].x + (pts[i + 1].x - pts[i].x) * localT;
        const y = pts[i].y + (pts[i + 1].y - pts[i].y) * localT;
        const bob = parcel.delivered ? 0 : Math.sin(parcel.bobPhase) * (parcel.activeFlowTimer > 0 ? 1.5 : 3.5);
        return { x, y: y + bob };
      }
      accum += segLen;
    }
    return { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y };
  }

  /**
   * Returns which stage is currently active for a parcel.
   */
  getCurrentStage(parcel) {
    if (parcel.delivered) return null;
    for (const st of parcel.stages) {
      if (parcel.progress < st.maxProgress - 0.001) return st;
    }
    return parcel.stages[parcel.stages.length - 1] || null;
  }

  allDelivered() {
    return this.parcels.length > 0 && this.parcels.every((p) => p.delivered);
  }

  deliveredCount() {
    return this.parcels.filter((p) => p.delivered).length;
  }
}

