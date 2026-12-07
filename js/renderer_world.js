import { getPigmentInfo } from './pigment.js';

/**
 * Renders platforms, 2-second unstable tiles, Archimedes vine links, wheels, pools, aqueducts, parcels, and cisterns.
 */
export function drawPlatforms(ctx, platforms, time) {
  for (const p of platforms) {
    if (p.unstable && p.collapsed) {
      // Ghostly outline while regrowing so player can anticipate return
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 217, 74, 0.22)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      ctx.restore();
      continue;
    }

    ctx.save();
    let ox = 0;
    let oy = 0;
    if (p.unstable && p.triggered) {
      const intensity = 1 + (1 - p.timer / (p.crumbleDuration || 2)) * 3.5;
      ox = Math.sin(p.shakePhase || time * 40) * intensity;
      oy = Math.cos((p.shakePhase || time * 40) * 1.3) * (intensity * 0.4);
    }

    const x = p.x + ox;
    const y = p.y + oy;

    if (p.kind === 'vine-wood') {
      // Woven vine bridge
      const grad = ctx.createLinearGradient(x, y, x, y + p.h);
      grad.addColorStop(0, '#4f8c46');
      grad.addColorStop(0.4, '#6e4e2e');
      grad.addColorStop(1, '#3b2816');
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, p.w, p.h, 8);
      ctx.fill();

      ctx.strokeStyle = '#7dffb2';
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let rx = x + 10; rx < x + p.w - 8; rx += 22) {
        ctx.moveTo(rx, y + 3);
        ctx.lineTo(rx + 9, y + p.h - 3);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.unstable) {
      // Unstable cracked sandstone & amber moss slab
      const ratio = p.triggered ? p.timer / (p.crumbleDuration || 2.0) : 1;
      const grad = ctx.createLinearGradient(x, y, x, y + p.h);
      grad.addColorStop(0, p.triggered ? '#a66f38' : '#70684f');
      grad.addColorStop(1, '#3b3228');
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, p.w, p.h, 6);
      ctx.fill();

      ctx.strokeStyle = p.triggered ? '#ff6a4d' : '#ffd94a';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, p.w, p.h, 6);
      ctx.stroke();

      // Widening fracture lines
      const crackDepth = p.triggered ? 0.35 + (1 - ratio) * 0.65 : 0.35;
      ctx.strokeStyle = p.triggered ? '#ffcf70' : '#2a2219';
      ctx.lineWidth = p.triggered ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x + p.w * 0.28, y + 2);
      ctx.lineTo(x + p.w * 0.34, y + p.h * crackDepth);
      ctx.moveTo(x + p.w * 0.66, y + 2);
      ctx.lineTo(x + p.w * 0.58, y + p.h * crackDepth);
      ctx.stroke();

      // Visible 2.0s countdown badge & progress bar
      if (p.triggered) {
        const barW = p.w - 12;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(x + 6, y - 13, barW, 6);
        ctx.fillStyle = ratio > 0.45 ? '#ffd94a' : '#ff4d5a';
        ctx.fillRect(x + 6, y - 13, barW * ratio, 6);

        ctx.fillStyle = '#fff5d6';
        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${p.timer.toFixed(1)}s`, x + p.w * 0.5, y - 17);
      } else {
        ctx.fillStyle = 'rgba(10, 22, 18, 0.82)';
        roundRect(ctx, x + p.w * 0.5 - 16, y - 18, 32, 14, 4);
        ctx.fill();
        ctx.fillStyle = '#ffd94a';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2.0s', x + p.w * 0.5, y - 7);
      }
    } else {
      // Carved mossy jungle stone platform
      const grad = ctx.createLinearGradient(x, y, x, y + p.h);
      grad.addColorStop(0, '#235e4a');
      grad.addColorStop(0.24, '#183f37');
      grad.addColorStop(1, '#0c2320');
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, p.w, p.h, 8);
      ctx.fill();

      // Lush moss lip on top
      ctx.fillStyle = '#38c77f';
      roundRect(ctx, x + 2, y, p.w - 4, 7, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(92, 240, 195, 0.28)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, y, p.w, p.h, 8);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function drawAqueducts(ctx, parcels, time) {
  for (const parcel of parcels) {
    // Lower Jungle Pool
    const pool = parcel.pool;
    ctx.save();
    const poolGrad = ctx.createLinearGradient(pool.x, pool.y, pool.x, pool.y + pool.h);
    poolGrad.addColorStop(0, parcel.tint);
    poolGrad.addColorStop(1, '#093445');
    ctx.fillStyle = poolGrad;
    roundRect(ctx, pool.x, pool.y, pool.w, pool.h, 8);
    ctx.fill();

    // Animated water surface shimmer
    ctx.strokeStyle = '#d6fbff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = pool.x + 8; px <= pool.x + pool.w - 8; px += 12) {
      const wy = pool.y + 4 + Math.sin(time * 4 + px * 0.08) * 1.8;
      if (px === pool.x + 8) ctx.moveTo(px, wy);
      else ctx.lineTo(px, wy);
    }
    ctx.stroke();
    ctx.restore();

    // Vine Aqueduct Spiral Channel
    const pts = parcel.path;
    if (pts.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer braided vine conduit
      ctx.strokeStyle = 'rgba(20, 74, 62, 0.9)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();

      // Inner translucent water tube
      ctx.strokeStyle = parcel.activeFlowTimer > 0 ? parcel.tint : 'rgba(110, 225, 245, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();

      // Animated Archimedes spiral dashes along the aqueduct
      ctx.strokeStyle = parcel.tint;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = -(time * (parcel.activeFlowTimer > 0 ? 75 : 18));
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Upper Cistern Vessel
    const cis = parcel.cistern;
    ctx.save();
    ctx.fillStyle = 'rgba(13, 38, 42, 0.92)';
    ctx.strokeStyle = parcel.delivered ? '#38e58d' : parcel.tint;
    ctx.lineWidth = 2.5;
    roundRect(ctx, cis.x, cis.y, cis.w, cis.h, 10);
    ctx.fill();
    ctx.stroke();

    // Cistern water fill level
    if (cis.fill > 0.01) {
      const fillH = (cis.h - 10) * cis.fill;
      const fillY = cis.y + cis.h - 5 - fillH;
      const fillGrad = ctx.createLinearGradient(cis.x, fillY, cis.x, cis.y + cis.h);
      fillGrad.addColorStop(0, '#b5fbff');
      fillGrad.addColorStop(1, parcel.tint);
      ctx.fillStyle = fillGrad;
      roundRect(ctx, cis.x + 5, fillY, cis.w - 10, fillH, 6);
      ctx.fill();
    }

    // Cistern label
    ctx.fillStyle = '#e7fffb';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cis.label || 'Cistern', cis.x + cis.w * 0.5, cis.y - 8);
    if (parcel.delivered) {
      ctx.fillStyle = '#38e58d';
      ctx.fillText('FILLED ✓', cis.x + cis.w * 0.5, cis.y + cis.h * 0.5 + 4);
    } else {
      ctx.fillStyle = 'rgba(215, 250, 255, 0.8)';
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      ctx.fillText(`${Math.round(parcel.progress * 100)}%`, cis.x + cis.w * 0.5, cis.y + cis.h * 0.5 + 4);
    }
    ctx.restore();
  }
}

export function drawWaterParcels(ctx, waterSystem, time) {
  for (const parcel of waterSystem.parcels) {
    if (parcel.delivered) continue;
    const pos = waterSystem.getParcelPosition(parcel);

    ctx.save();
    // Outer bioluminescent aura
    const aura = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, 26);
    aura.addColorStop(0, parcel.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 26, 0, Math.PI * 2);
    ctx.fill();

    // Liquid orb body
    const squish = Math.sin(time * 6) * 1.4;
    const bodyGrad = ctx.createRadialGradient(pos.x - 4, pos.y - 5, 2, pos.x, pos.y, 15);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.4, parcel.tint);
    bodyGrad.addColorStop(1, '#117096');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, 14 + squish, 14 - squish * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e5feff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(pos.x - 4.5, pos.y - 4.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMechanismNetwork(ctx, network, time, nearMechId, hoverMechId) {
  const links = network.getAllLinks();

  // Draw vine belt linkages first
  for (const l of links) {
    const pInfo = getPigmentInfo(l.pigment);
    const dx = l.to.x - l.from.x;
    const dy = l.to.y - l.from.y;
    const mx = (l.from.x + l.to.x) * 0.5 - dy * 0.08;
    const my = (l.from.y + l.to.y) * 0.5 + dx * 0.08;

    ctx.save();
    ctx.lineCap = 'round';
    if (l.active) {
      // Glowing energized pigment vine
      ctx.strokeStyle = pInfo.glow;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(l.from.x, l.from.y);
      ctx.quadraticCurveTo(mx, my, l.to.x, l.to.y);
      ctx.stroke();

      ctx.strokeStyle = pInfo.hex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(l.from.x, l.from.y);
      ctx.quadraticCurveTo(mx, my, l.to.x, l.to.y);
      ctx.stroke();

      // Traveling energy orbs along quadratic Bezier
      const speed = Math.abs(l.from.angularVelocity) > 0.2 ? 1.5 : 0.45;
      for (let i = 0; i < 3; i++) {
        const t = (time * speed + i / 3) % 1;
        const bx = (1 - t) * (1 - t) * l.from.x + 2 * (1 - t) * t * mx + t * t * l.to.x;
        const by = (1 - t) * (1 - t) * l.from.y + 2 * (1 - t) * t * my + t * t * l.to.y;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Dormant braided vine indicating which pigment is needed
      ctx.strokeStyle = 'rgba(40, 75, 65, 0.55)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(l.from.x, l.from.y);
      ctx.quadraticCurveTo(mx, my, l.to.x, l.to.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small pigment tag dot midway
      const px = 0.25 * l.from.x + 0.5 * mx + 0.25 * l.to.x;
      const py = 0.25 * l.from.y + 0.5 * my + 0.25 * l.to.y;
      ctx.fillStyle = pInfo.hex;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // Draw each Archimedes wheel
  for (const m of network.mechanisms) {
    const pInfo = getPigmentInfo(m.pigment);
    const isNear = m.id === nearMechId;
    const isHover = m.id === hoverMechId;
    const isSelected = m.id === network.selectedId;

    ctx.save();
    ctx.translate(m.x, m.y);

    // Interaction / selection ring
    if (isNear || isHover || isSelected) {
      ctx.strokeStyle = isNear || isHover ? '#ffffff' : pInfo.hex;
      ctx.globalAlpha = isNear || isHover ? 0.85 : 0.4;
      ctx.lineWidth = isNear || isHover ? 2.5 : 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, m.radius + 11, time * 0.8, time * 0.8 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Soft pigment halo
    const halo = ctx.createRadialGradient(0, 0, m.radius * 0.3, 0, 0, m.radius + 18);
    halo.addColorStop(0, pInfo.glow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius + 18, 0, Math.PI * 2);
    ctx.fill();

    // Rotating gear + Archimedes spiral spokes
    ctx.save();
    ctx.rotate(m.angle);

    // Gear teeth
    const teeth = 10;
    ctx.fillStyle = m.drivenOnly ? '#1b3e3b' : '#26544a';
    ctx.strokeStyle = pInfo.hex;
    ctx.lineWidth = 2;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(m.radius - 5, -5, 10, 10);
      ctx.strokeRect(m.radius - 5, -5, 10, 10);
      ctx.restore();
    }

    // Wheel rim
    ctx.fillStyle = '#0e2925';
    ctx.beginPath();
    ctx.arc(0, 0, m.radius - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pInfo.hex;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Archimedes spiral motif inside wheel
    ctx.strokeStyle = pInfo.hex;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let t = 0; t <= Math.PI * 3.4; t += 0.25) {
      const sr = (t / (Math.PI * 3.4)) * (m.radius - 10);
      const sx = Math.cos(t) * sr;
      const sy = Math.sin(t) * sr;
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    ctx.restore();

    // Glowing pigment core jewel
    ctx.fillStyle = pInfo.hex;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.fill();

    // Label & interaction badge
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    const labelW = ctx.measureText(m.label).width + 14;
    ctx.fillStyle = 'rgba(5, 20, 17, 0.78)';
    roundRect(ctx, -labelW * 0.5, m.radius + 10, labelW, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#e7fff9';
    ctx.fillText(m.label, 0, m.radius + 23);

    if (m.drivenOnly) {
      ctx.font = '10px Segoe UI, sans-serif';
      ctx.fillStyle = '#a7d8cc';
      ctx.fillText('Vine-Driven', 0, -m.radius - 14);
    } else if (isNear) {
      ctx.fillStyle = 'rgba(5, 22, 19, 0.9)';
      roundRect(ctx, -46, -m.radius - 32, 92, 20, 6);
      ctx.fill();
      ctx.strokeStyle = pInfo.hex;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10.5px Segoe UI, sans-serif';
      ctx.fillText('[E] Turn  [Q] Shift', 0, -m.radius - 18);
    } else if (isHover) {
      ctx.fillStyle = 'rgba(5, 22, 19, 0.85)';
      roundRect(ctx, -40, -m.radius - 30, 80, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 10px Segoe UI, sans-serif';
      ctx.fillText('Click / Walk Near', 0, -m.radius - 17);
    }

    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

