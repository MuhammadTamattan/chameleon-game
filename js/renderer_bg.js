/**
 * Layered parallax chromatic jungle background renderer.
 */
export function drawJungleBackground(ctx, width, height, time, theme, parallaxX = 0) {
  // Deep sky canopy gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, theme?.skyTop || '#06201c');
  sky.addColorStop(0.55, theme?.skyMid || '#0c3b32');
  sky.addColorStop(1, theme?.skyBottom || '#134e41');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Subtle dappled light rays filtering through canopy
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const rayX = 180 + i * 310 - parallaxX * 0.06;
    const grad = ctx.createLinearGradient(rayX, 0, rayX + 120, height);
    grad.addColorStop(0, 'rgba(110, 255, 220, 0.075)');
    grad.addColorStop(1, 'rgba(110, 255, 220, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rayX - 40, 0);
    ctx.lineTo(rayX + 75, 0);
    ctx.lineTo(rayX + 260, height);
    ctx.lineTo(rayX + 40, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Far parallax mountain & ancient jungle arch silhouettes
  ctx.save();
  ctx.fillStyle = 'rgba(4, 18, 16, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 80; x += 80) {
    const wx = x - parallaxX * 0.1;
    const h = 390 + Math.sin(wx * 0.0055) * 65 + Math.cos(wx * 0.013) * 32;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Midground giant jungle tree trunks & hanging canopy arches
  ctx.save();
  const trunkPositions = [90, 360, 650, 960, 1210];
  for (let i = 0; i < trunkPositions.length; i++) {
    const tx = trunkPositions[i] - parallaxX * 0.18;
    const tw = 34 + (i % 2) * 18;
    ctx.fillStyle = 'rgba(7, 26, 22, 0.72)';
    ctx.fillRect(tx - tw * 0.5, 0, tw, height);

    // Subtle bioluminescent moss veins on trunks
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(46, 242, 226, 0.14)' : 'rgba(255, 79, 216, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 4, 40);
    ctx.bezierCurveTo(tx + 8, 220, tx - 10, 420, tx + 4, height);
    ctx.stroke();
  }
  ctx.restore();

  // Swaying hanging canopy vines and glowing chromatic blossoms
  ctx.save();
  const vineCount = 11;
  for (let i = 0; i < vineCount; i++) {
    const baseX = 55 + i * 118 - parallaxX * 0.24;
    const len = 110 + (i % 4) * 42;
    const sway = Math.sin(time * 1.15 + i * 0.9) * 12;

    ctx.strokeStyle = 'rgba(25, 92, 68, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(baseX, -6);
    ctx.quadraticCurveTo(baseX + sway * 0.5, len * 0.55, baseX + sway, len);
    ctx.stroke();

    // Small leaves along the vine
    for (let j = 1; j <= 3; j++) {
      const t = j / 3.5;
      const lx = baseX + sway * t;
      const ly = len * t;
      ctx.fillStyle = j % 2 === 0 ? '#1f7a58' : '#2ea373';
      ctx.beginPath();
      ctx.ellipse(lx + (j % 2 ? 7 : -7), ly, 7, 3.5, (j % 2 ? 0.5 : -0.5) + sway * 0.015, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing chromatic bud at vine tip
    const colors = ['#2ef2e2', '#ff4fd8', '#ffd94a', '#a96bff'];
    const budColor = colors[i % colors.length];
    const pulse = 0.6 + Math.sin(time * 2.5 + i) * 0.25;
    ctx.fillStyle = budColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(baseX + sway, len, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = pulse * 0.28;
    ctx.beginPath();
    ctx.arc(baseX + sway, len, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Soft chromatic mist along the lower canopy / ravine
  const mist = ctx.createLinearGradient(0, height - 170, 0, height);
  mist.addColorStop(0, 'rgba(0,0,0,0)');
  mist.addColorStop(1, theme?.mistColor || 'rgba(65, 225, 195, 0.1)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height - 170, width, 170);
}

