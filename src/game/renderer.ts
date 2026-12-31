import { ALPHA_CENTAURI_WORLDS, drawRealisticPlanet, JOURNEY_LANDMARKS } from './celestials';
import { drawCustomShip, getPaintOption } from './customization';
import { CORRIDOR_HALF_H, ERAS, getWorldScale, TOTAL_DISTANCE_PX, WorldState, ZONES } from './types';

interface BgStar {
  x: number;
  y: number;
  size: number;
  depth: number;
  alpha: number;
  hue: string;
}

const BG_STARS: BgStar[] = Array.from({ length: 220 }, () => {
  const palette = ['#dce8f7', '#cfe2fa', '#f3dfb9', '#b8e0f5'];
  return {
    x: Math.random() * 2400,
    y: Math.random() * 1400,
    size: Math.random() * 1.65 + 0.4,
    depth: 0.06 + Math.random() * 0.34,
    alpha: 0.2 + Math.random() * 0.56,
    hue: palette[Math.floor(Math.random() * palette.length)],
  };
});

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  w: WorldState,
  vw: number,
  vh: number
) {
  ctx.save();

  const progress = Math.max(0, Math.min(1, w.player.x / TOTAL_DISTANCE_PX));
  const zone = progress >= ZONES[2].startPct ? ZONES[2] : progress >= ZONES[1].startPct ? ZONES[1] : ZONES[0];

  // Calm deep-space 3-zone gradient
  const bg = ctx.createLinearGradient(0, 0, vw, vh);
  bg.addColorStop(0, zone.bgTop);
  bg.addColorStop(0.55, zone.bgMid);
  bg.addColorStop(1, zone.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, vw, vh);

  const nebX = vw * 0.72 - ((w.cameraX * 0.04) % (vw + 400));
  const neb = ctx.createRadialGradient(nebX, vh * 0.35, 20, nebX, vh * 0.35, 380);
  neb.addColorStop(0, zone.nebulaColor);
  neb.addColorStop(1, 'rgba(5, 9, 18, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, vw, vh);

  // Parallax stars (gentle low-glare elongation at high warp speeds)
  const era = ERAS[w.player.eraIndex];
  const speedRatio = Math.max(0, (w.player.vx - 280) / 620);
  for (const s of BG_STARS) {
    const sx = (((s.x - w.cameraX * s.depth) % vw) + vw) % vw;
    const sy = (((s.y - w.cameraY * s.depth * 0.6) % vh) + vh) % vh;
    ctx.globalAlpha = s.alpha;
    if (speedRatio > 0.22 || w.cryoFlash > 0.12) {
      const streak = Math.min(34, (speedRatio * 22 + w.cryoFlash * 24) * s.depth * 2.2);
      ctx.strokeStyle = w.cryoFlash > 0.2 ? '#9fdcf2' : s.hue;
      ctx.lineWidth = s.size * 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - streak, sy);
      ctx.stroke();
    } else {
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Smooth damped harmonic camera recoil (eliminates jarring high-frequency jitter!)
  const scale = getWorldScale(vw, vh);
  const lvW = vw / scale;
  const clampedShake = Math.min(7, w.shake);
  const shakeX = clampedShake > 0.05 ? Math.sin(w.time * 42) * clampedShake * 0.55 : 0;
  const shakeY = clampedShake > 0.05 ? Math.cos(w.time * 36) * clampedShake * 0.42 : 0;
  ctx.translate(shakeX, vh * 0.5 + shakeY);
  ctx.scale(scale, scale);
  ctx.translate(-w.cameraX, -w.cameraY);

  const viewLeft = w.cameraX - 260;
  const viewRight = w.cameraX + lvW + 280;

  // Background NPC future silver FTL ships streaking past in Zone 3
  for (const n of w.npcTraffic) {
    const grad = ctx.createLinearGradient(n.x - n.length, n.y, n.x, n.y);
    grad.addColorStop(0, 'rgba(114, 228, 255, 0)');
    grad.addColorStop(1, `rgba(196, 238, 250, ${(n.alpha * 0.72).toFixed(2)})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(n.x - n.length, n.y);
    ctx.lineTo(n.x, n.y);
    ctx.stroke();
  }

  // Corridor boundary rails
  ctx.strokeStyle = 'rgba(168, 200, 238, 0.1)';
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.moveTo(viewLeft, -CORRIDOR_HALF_H - 18);
  ctx.lineTo(viewRight, -CORRIDOR_HALF_H - 18);
  ctx.moveTo(viewLeft, CORRIDOR_HALF_H + 18);
  ctx.lineTo(viewRight, CORRIDOR_HALF_H + 18);
  ctx.stroke();
  ctx.setLineDash([]);

  // Solar Flare Telegraph & Sweeping Beam (smooth sine breathing instead of harsh flash)
  for (const fl of w.solarFlares) {
    if (fl.warnTimer > 0) {
      const pulse = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(w.time * 8));
      ctx.fillStyle = `rgba(235, 118, 78, ${(pulse * 0.22).toFixed(2)})`;
      ctx.fillRect(viewLeft, fl.y - fl.height * 0.5, viewRight - viewLeft, fl.height);
      ctx.strokeStyle = `rgba(242, 158, 98, ${(pulse * 0.95).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(viewLeft, fl.y);
      ctx.lineTo(viewRight, fl.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f2b88a';
      ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
      ctx.fillText('⚠ 太阳耀斑预警', w.cameraX + lvW - 140, fl.y - fl.height * 0.5 - 6);
    } else if (fl.activeTimer > 0) {
      const grad = ctx.createLinearGradient(0, fl.y - fl.height * 0.6, 0, fl.y + fl.height * 0.6);
      grad.addColorStop(0, 'rgba(235, 112, 58, 0)');
      grad.addColorStop(0.32, 'rgba(242, 152, 84, 0.68)');
      grad.addColorStop(0.5, 'rgba(255, 232, 196, 0.9)');
      grad.addColorStop(0.68, 'rgba(242, 152, 84, 0.68)');
      grad.addColorStop(1, 'rgba(235, 112, 58, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(viewLeft, fl.y - fl.height * 0.6, viewRight - viewLeft, fl.height * 1.2);
    }
  }

  // Journey Celestial Landmarks (Earth -> Mars -> Jupiter -> Saturn -> Neptune -> Sedna -> Proxima b!)
  for (const lm of JOURNEY_LANDMARKS) {
    const cullPad = lm.radius * 3.2;
    if (lm.worldX < viewLeft - cullPad || lm.worldX > viewRight + cullPad) continue;

    ctx.save();
    // Subtle red dwarf glow companion behind Proxima b
    if (lm.id === 'proxima') {
      const rdX = lm.worldX + 210;
      const rdY = lm.worldY - 125;
      const rdGrad = ctx.createRadialGradient(rdX, rdY, 6, rdX, rdY, 130);
      rdGrad.addColorStop(0, 'rgba(255, 196, 168, 0.92)');
      rdGrad.addColorStop(0.25, 'rgba(224, 86, 66, 0.45)');
      rdGrad.addColorStop(1, 'rgba(224, 86, 66, 0)');
      ctx.fillStyle = rdGrad;
      ctx.beginPath();
      ctx.arc(rdX, rdY, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(248, 178, 158, 0.72)';
      ctx.font = '600 11px "PingFang SC", system-ui, sans-serif';
      ctx.fillText('比邻星红矮星', rdX - 32, rdY - 26);
    }

    ctx.globalAlpha = lm.id === 'earth' ? 0.94 : 0.86;
    drawRealisticPlanet(ctx, lm.id, lm.worldX, lm.worldY, lm.radius, w.time, {
      hasRing: lm.hasRing,
      ringTilt: lm.ringTilt,
      ringInner: lm.ringInner,
      ringOuter: lm.ringOuter,
      ringColorA: lm.ringColorA,
      ringColorB: lm.ringColorB,
    });
    ctx.globalAlpha = 1;

    // Refined astronomical label tucked cleanly near the planet
    const labelY = lm.worldY < 0 ? lm.worldY + lm.radius + 26 : lm.worldY - lm.radius - 26;
    ctx.fillStyle = 'rgba(236, 244, 255, 0.86)';
    ctx.font = '700 14px "Songti SC", Georgia, serif';
    ctx.fillText(`${lm.name} · ${lm.enName}`, lm.worldX - 58, labelY);
    ctx.fillStyle = 'rgba(174, 196, 224, 0.74)';
    ctx.font = '500 11px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(lm.subtitle, lm.worldX - 58, labelY + 16);
    ctx.restore();
  }

  // Alpha Centauri Binary Star System & 4 Realistic Inhabited Worlds (4.37 LY Destination!)
  if (viewRight > TOTAL_DISTANCE_PX - 1300) {
    const cx = TOTAL_DISTANCE_PX + 260;
    const cy = 0;

    // Alpha Centauri A (golden-white primary star)
    const sunGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 430);
    sunGrad.addColorStop(0, 'rgba(255, 248, 226, 0.96)');
    sunGrad.addColorStop(0.18, 'rgba(236, 198, 126, 0.54)');
    sunGrad.addColorStop(0.5, 'rgba(114, 228, 255, 0.13)');
    sunGrad.addColorStop(1, 'rgba(5, 9, 18, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 430, 0, Math.PI * 2);
    ctx.fill();

    // Alpha Centauri B (warm amber companion binary star)
    const bx = cx + 92;
    const by = cy - 78;
    const sunBGrad = ctx.createRadialGradient(bx, by, 5, bx, by, 140);
    sunBGrad.addColorStop(0, 'rgba(255, 234, 194, 0.94)');
    sunBGrad.addColorStop(0.28, 'rgba(238, 164, 92, 0.44)');
    sunBGrad.addColorStop(1, 'rgba(238, 164, 92, 0)');
    ctx.fillStyle = sunBGrad;
    ctx.beginPath();
    ctx.arc(bx, by, 140, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 236, 188, 0.85)';
    ctx.font = '700 13px "Songti SC", Georgia, serif';
    ctx.fillText('半人马座 α 双星系统（南门二 A/B）', cx - 108, cy - 265);

    // Finish line gate
    ctx.strokeStyle = 'rgba(232, 194, 122, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(TOTAL_DISTANCE_PX, -CORRIDOR_HALF_H);
    ctx.lineTo(TOTAL_DISTANCE_PX, CORRIDOR_HALF_H);
    ctx.stroke();
    ctx.setLineDash([]);

    // The 4 Photorealistic Habitable Worlds with City Lights (Renfrew, Pelham, Blake, Endicott)
    ALPHA_CENTAURI_WORLDS.forEach((pl, idx) => {
      const ang = pl.angle + Math.sin(w.time * 0.3 + idx) * 0.06;
      const px = cx - Math.cos(ang) * pl.dist;
      const py = cy + Math.sin(ang) * pl.dist;

      ctx.strokeStyle = 'rgba(232, 194, 122, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, pl.dist, 0, Math.PI * 2);
      ctx.stroke();

      drawRealisticPlanet(ctx, pl.id, px, py, pl.radius, w.time, { hasRing: pl.hasRing });

      ctx.fillStyle = '#fff5dc';
      ctx.font = '700 14px "Songti SC", Georgia, serif';
      ctx.fillText(pl.name, px - 28, py - pl.radius - 12);
      ctx.fillStyle = 'rgba(186, 214, 245, 0.88)';
      ctx.font = '500 11px "PingFang SC", system-ui, sans-serif';
      ctx.fillText(pl.pop, px - 36, py + pl.radius + 18);
    });
  }

  // Wormhole Gates
  for (const wh of w.wormholes) {
    if (wh.used || wh.x < viewLeft || wh.x > viewRight) continue;
    ctx.save();
    ctx.translate(wh.x, wh.y);
    const wg = ctx.createRadialGradient(0, 0, 4, 0, 0, wh.radius * 1.75);
    wg.addColorStop(0, 'rgba(222, 202, 250, 0.78)');
    wg.addColorStop(0.45, 'rgba(154, 108, 235, 0.36)');
    wg.addColorStop(1, 'rgba(114, 228, 255, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(0, 0, wh.radius * 1.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(wh.spin);
    ctx.strokeStyle = '#c8a8f5';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, wh.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7cd4f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, wh.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(-wh.spin);

    ctx.fillStyle = '#d8bff8';
    ctx.font = '600 11px "PingFang SC", system-ui, sans-serif';
    ctx.fillText('虫洞跃迁门', -28, wh.radius + 16);
    ctx.restore();
  }

  // Pioneer Beacons
  for (const b of w.beacons) {
    if (b.x < viewLeft || b.x > viewRight) continue;
    ctx.save();
    const pulse = 1 + Math.sin(w.time * 3.2 + b.id) * 0.12;
    if (b.lit) {
      const aura = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, 125);
      aura.addColorStop(0, 'rgba(232, 194, 122, 0.28)');
      aura.addColorStop(1, 'rgba(232, 194, 122, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 125, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = b.lit ? '#e8c27a' : 'rgba(232, 194, 122, 0.6)';
    ctx.lineWidth = b.lit ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = b.lit ? '#f6e4b8' : '#dfc088';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - 10);
    ctx.lineTo(b.x + 10, b.y);
    ctx.lineTo(b.x, b.y + 10);
    ctx.lineTo(b.x - 10, b.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = b.lit ? '#f0d89e' : 'rgba(232, 194, 122, 0.8)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(b.lit ? '航标已点亮' : '探路航标', b.x - 24, b.y - b.radius - 8);
    ctx.restore();
  }

  // Gargantua Black Holes + Smooth Gravitational Tidal Tether when Player Enters Field!
  for (const bh of w.blackHoles) {
    if (bh.x < viewLeft - 120 || bh.x > viewRight + 120) continue;
    ctx.save();
    const distToPlayer = Math.hypot(bh.x - w.player.x, bh.y - w.player.y);

    // Subtle curved golden gravity tether connecting ship to black hole when pulled!
    if (w.phase === 'playing' && distToPlayer < bh.gravityRadius) {
      const strength = Math.max(0.15, 1 - distToPlayer / bh.gravityRadius);
      ctx.strokeStyle = `rgba(238, 194, 114, ${(strength * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(w.player.x, w.player.y);
      ctx.quadraticCurveTo(
        (w.player.x + bh.x) * 0.5,
        (w.player.y + bh.y) * 0.5 - 26,
        bh.x,
        bh.y
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const gField = ctx.createRadialGradient(bh.x, bh.y, bh.coreRadius, bh.x, bh.y, bh.gravityRadius);
    gField.addColorStop(0, 'rgba(238, 174, 92, 0.28)');
    gField.addColorStop(0.45, 'rgba(218, 146, 74, 0.09)');
    gField.addColorStop(1, 'rgba(5, 9, 18, 0)');
    ctx.fillStyle = gField;
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.gravityRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bh.triggered
      ? 'rgba(114, 228, 255, 0.55)'
      : bh.charge > 0.05
        ? 'rgba(242, 206, 128, 0.85)'
        : 'rgba(235, 178, 98, 0.38)';
    ctx.lineWidth = bh.charge > 0.05 ? 2.6 : 1.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.ringRadius, bh.spin, bh.spin + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(bh.x, bh.y);
    ctx.rotate(-0.28);
    ctx.strokeStyle = 'rgba(245, 204, 134, 0.78)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, bh.coreRadius * 2.15, bh.coreRadius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#020409';
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.coreRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#efd294';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.coreRadius + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(245, 212, 148, 0.82)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(bh.triggered ? '弹弓已触发' : '擦环引力加速', bh.x - 32, bh.y + bh.ringRadius + 16);
    ctx.restore();
  }

  // Stardust & Heal Crystals
  for (const s of w.stardust) {
    if (s.collected || s.x < viewLeft || s.x > viewRight) continue;
    const pulse = 1 + Math.sin(w.time * 4.2 + s.phase) * 0.16;
    const r = (s.isHeal ? 8 : 5.2) * pulse;
    const col = s.isHeal ? '#6ce5b1' : '#f2d48f';
    const sg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, r * 2.3);
    sg.addColorStop(0, '#fffaf0');
    sg.addColorStop(0.45, col);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Asteroids (soft slate highlight on hit instead of blinding pure white strobe!)
  for (const a of w.asteroids) {
    if (a.destroyed || a.x < viewLeft || a.x > viewRight) continue;
    const distToPlayer = Math.hypot(a.x - w.player.x, a.y - w.player.y);
    const nearLit = w.litSectors.some((sec) => Math.abs(sec.x - a.x) < sec.radius) || w.player.ghostAssistTimer > 0;
    const visibility = !a.inDarkFog || nearLit || distToPlayer < era.radarRadius
      ? 1
      : Math.max(0.24, 1 - (distToPlayer - era.radarRadius) / 420);

    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rotation);
    ctx.globalAlpha = visibility;
    ctx.fillStyle = a.hitFlash > 0.2 ? '#4a6287' : visibility > 0.6 ? '#2a3952' : '#121b2c';
    ctx.strokeStyle =
      a.hitFlash > 0.2 ? '#9ec0eb' : visibility > 0.6 ? 'rgba(184, 212, 246, 0.48)' : 'rgba(108, 136, 178, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    a.vertices.forEach((v, idx) => {
      const vx = Math.cos(v.a) * v.r;
      const vy = Math.sin(v.a) * v.r;
      if (idx === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Active Boss Entity & Orbiting Shield Crystals (gentle warm tint on hit, never harsh white flash!)
  for (const boss of w.bosses) {
    if (!boss.active || boss.defeated) continue;
    ctx.save();
    const aliveShields = boss.shields.filter((s) => s.alive).length;
    const isShielded = aliveShields >= (boss.tier === 2 ? 4 : 3);

    const bgAura = ctx.createRadialGradient(boss.x, boss.y, 12, boss.x, boss.y, boss.radius * 2.5);
    bgAura.addColorStop(
      0,
      boss.hitFlash > 0.2
        ? 'rgba(245, 178, 206, 0.62)'
        : boss.enraged
          ? 'rgba(235, 68, 122, 0.56)'
          : 'rgba(232, 110, 145, 0.44)'
    );
    bgAura.addColorStop(0.5, boss.enraged ? 'rgba(235, 118, 56, 0.22)' : 'rgba(148, 86, 255, 0.2)');
    bgAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgAura;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.radius * 2.5, 0, Math.PI * 2);
    ctx.fill();

    if (isShielded) {
      ctx.strokeStyle = 'rgba(242, 206, 128, 0.58)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.radius + 11, -boss.phaseAngle, -boss.phaseAngle + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = boss.enraged ? 'rgba(245, 96, 142, 0.42)' : 'rgba(235, 150, 185, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.shields[0]?.dist || 88, 0, Math.PI * 2);
    ctx.stroke();

    for (const sh of boss.shields) {
      if (!sh.alive) continue;
      const sx = boss.x + Math.cos(sh.angle + boss.phaseAngle) * sh.dist;
      const sy = boss.y + Math.sin(sh.angle + boss.phaseAngle) * sh.dist;
      ctx.fillStyle = '#e8c27a';
      ctx.strokeStyle = '#f8e9c6';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 13);
      ctx.lineTo(sx + 11, sy);
      ctx.lineTo(sx, sy + 13);
      ctx.lineTo(sx - 11, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = boss.hitFlash > 0.2 ? '#4d2246' : boss.enraged ? '#2d0a1e' : '#1b0f2e';
    ctx.strokeStyle = boss.hitFlash > 0.2 ? '#f5b8d4' : boss.enraged ? '#f05a92' : '#eb7eb5';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = boss.enraged ? '#f0c470' : '#f094c4';
    ctx.beginPath();
    ctx.arc(boss.x - 10, boss.y, boss.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Enemy Orbs
  for (const orb of w.enemyOrbs) {
    const og = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.radius * 2.1);
    og.addColorStop(0, '#fff4f8');
    og.addColorStop(0.45, orb.color);
    og.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player Projectiles (subtle soft glow)
  for (const pr of w.projectiles) {
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = pr.color;
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = pr.radius * 0.72;
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    ctx.lineTo(pr.x - pr.vx * 0.02, pr.y - pr.vy * 0.02);
    ctx.stroke();
    ctx.fillStyle = '#f2f9ff';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pioneer Ghost Ships (using player's custom hull silhouette in nostalgic amber-gold!)
  for (const g of w.ghosts) {
    if (g.x < viewLeft - 400 || g.x > viewRight + 200) continue;
    if (g.trail.length > 2) {
      ctx.save();
      ctx.strokeStyle = g.overtaken ? 'rgba(114, 228, 255, 0.28)' : 'rgba(232, 194, 122, 0.46)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      g.trail.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(g.x, g.y);
    drawCustomShip(ctx, w.shipCustom, g.eraIndex, w.time, false, false, 0.56, {
      hullColor: '#d9bc82',
      trimColor: '#f0dfb4',
      exhaustColor: '#d9a864',
      glowColor: 'rgba(232, 194, 122, 0.28)',
    });
    ctx.fillStyle = g.overtaken ? '#8ad8f0' : '#ebd094';
    ctx.font = '600 12px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(g.crewName, -42, -22);
    ctx.restore();
  }

  // Player Custom Engine Trail (`ribbon` | `stardust` | `rings`)
  const p = w.player;
  const paint = getPaintOption(w.shipCustom.paint);
  const trailColor = p.slingshotBoostTimer > 0 ? '#e8c27a' : paint.exhaustColor;

  if (p.trail.length > 2) {
    ctx.save();
    if (w.shipCustom.trail === 'ribbon') {
      for (let i = 1; i < p.trail.length; i++) {
        const tRatio = i / p.trail.length;
        ctx.strokeStyle = trailColor;
        ctx.globalAlpha = tRatio * (p.eraIndex >= 3 ? 0.56 : 0.4);
        ctx.lineWidth = (p.eraIndex >= 4 ? 5.5 : 3.6) * tRatio;
        ctx.beginPath();
        ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
        ctx.lineTo(p.trail[i].x, p.trail[i].y);
        ctx.stroke();
      }
    } else if (w.shipCustom.trail === 'stardust') {
      for (let i = 0; i < p.trail.length; i += 2) {
        const tRatio = i / p.trail.length;
        const pt = p.trail[i];
        const jitterY = Math.sin(i * 1.9 + w.time * 4) * (1 - tRatio) * 10;
        ctx.fillStyle = trailColor;
        ctx.globalAlpha = tRatio * 0.62;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y + jitterY, 1.4 + tRatio * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 'rings': translucent expanding propulsion rings behind ship
      for (let i = 2; i < p.trail.length; i += 5) {
        const tRatio = i / p.trail.length;
        const pt = p.trail[i];
        ctx.strokeStyle = trailColor;
        ctx.globalAlpha = tRatio * 0.48;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 2.5 + (1 - tRatio) * 3, 5 + (1 - tRatio) * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Player Ship (NO harsh 16Hz strobe blinking — smooth breathing phase + localized damage aura!)
  if (w.phase !== 'destroyed') {
    for (let d = 0; d < w.mods.droneCount; d++) {
      const side = d % 2 === 0 ? -1 : 1;
      const dx = p.x - 6 + Math.cos(w.time * 4 + d) * 6;
      const dy = p.y + side * (34 + Math.floor(d / 2) * 18) + Math.sin(w.time * 4 + d) * 4;
      ctx.fillStyle = '#8ad4ff';
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Regenerating Aegis Shield Bubble
    if (p.shield >= 1) {
      ctx.strokeStyle = 'rgba(108, 229, 177, 0.62)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Localized natural damage tint halo (orange for rock/flare, violet for black hole, rose for orb!)
    if (p.damageTintTimer > 0) {
      const auraR = 30 + (0.55 - p.damageTintTimer) * 18;
      const dg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, auraR);
      dg.addColorStop(0, p.damageTintColor);
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ghost Assist Golden Aura
    if (p.ghostAssistTimer > 0) {
      ctx.strokeStyle = 'rgba(232, 194, 122, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 35, w.time * 2, w.time * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Smooth gentle breathing alpha during post-hit invulnerability (zero harsh strobe!)
    const hullAlpha = p.invulnTimer > 0 ? 0.62 + 0.28 * Math.sin(w.time * 9) : 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    drawCustomShip(
      ctx,
      w.shipCustom,
      p.eraIndex,
      w.time,
      p.isBoosting,
      p.slingshotBoostTimer > 0,
      hullAlpha
    );
    ctx.restore();
  }

  // Tumbling Rock & Crystal Debris Chunks
  for (const db of w.debris) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, db.life / db.maxLife));
    ctx.translate(db.x, db.y);
    ctx.rotate(db.rot);
    ctx.fillStyle = db.fill;
    ctx.strokeStyle = db.stroke;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (db.kind === 'crystal') {
      ctx.moveTo(0, -db.size);
      ctx.lineTo(db.size * 0.72, 0);
      ctx.lineTo(0, db.size);
      ctx.lineTo(-db.size * 0.72, 0);
    } else {
      ctx.moveTo(-db.size, -db.size * 0.4);
      ctx.lineTo(db.size * 0.4, -db.size * 0.9);
      ctx.lineTo(db.size, db.size * 0.2);
      ctx.lineTo(0, db.size * 0.85);
      ctx.lineTo(-db.size * 0.8, db.size * 0.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Shockwaves (supports subtle dashed force-field ripples!)
  for (const sw of w.shockwaves) {
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.lineWidth = sw.lineWidth ?? 2.2;
    if (sw.dashed) ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, (pt.life / pt.maxLife) * 0.85);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating Callouts
  for (const ft of w.floatingTexts) {
    const a = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 ${Math.round(15 * ft.scale)}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = ft.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.fillText(ft.text, ft.x, ft.y);
    if (ft.subtext) {
      ctx.font = '500 12px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = '#dce9f9';
      ctx.fillText(ft.subtext, ft.x, ft.y + 18);
    }
    ctx.restore();
  }

  ctx.restore();

  // Ultra-subtle edge-only atmospheric vignettes (center stays 100% clear — zero eye strain!)
  if (w.cryoFlash > 0.02) {
    const frost = ctx.createRadialGradient(
      vw * 0.5,
      vh * 0.5,
      Math.min(vw, vh) * 0.34,
      vw * 0.5,
      vh * 0.5,
      Math.max(vw, vh) * 0.72
    );
    frost.addColorStop(0, 'rgba(130, 210, 245, 0)');
    frost.addColorStop(1, `rgba(98, 188, 232, ${(w.cryoFlash * 0.22).toFixed(3)})`);
    ctx.fillStyle = frost;
    ctx.fillRect(0, 0, vw, vh);
  }
  if (w.warpFlash > 0.02) {
    const warpEdge = ctx.createRadialGradient(
      vw * 0.5,
      vh * 0.5,
      Math.min(vw, vh) * 0.36,
      vw * 0.5,
      vh * 0.5,
      Math.max(vw, vh) * 0.75
    );
    warpEdge.addColorStop(0, 'rgba(180, 232, 250, 0)');
    warpEdge.addColorStop(1, `rgba(154, 218, 248, ${(w.warpFlash * 0.14).toFixed(3)})`);
    ctx.fillStyle = warpEdge;
    ctx.fillRect(0, 0, vw, vh);
  }
}
