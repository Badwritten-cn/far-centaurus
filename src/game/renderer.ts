import { CORRIDOR_HALF_H, ERAS, getWorldScale, TOTAL_DISTANCE_PX, WorldState, ZONES } from './types';

interface BgStar {
  x: number;
  y: number;
  size: number;
  depth: number;
  alpha: number;
  hue: string;
}

const BG_STARS: BgStar[] = Array.from({ length: 240 }, () => {
  const palette = ['#ffffff', '#d8eaff', '#ffe9c2', '#a8e6ff'];
  return {
    x: Math.random() * 2400,
    y: Math.random() * 1400,
    size: Math.random() * 1.9 + 0.4,
    depth: 0.06 + Math.random() * 0.36,
    alpha: 0.25 + Math.random() * 0.72,
    hue: palette[Math.floor(Math.random() * palette.length)],
  };
});

const FOUR_PLANETS = [
  { name: 'Renfrew', angle: -0.95, dist: 155, radius: 18, color: '#6ec6ff', pop: '54亿人' },
  { name: 'Pelham', angle: -0.25, dist: 215, radius: 16, color: '#e8c27a', pop: '48亿人' },
  { name: 'Blake', angle: 0.42, dist: 180, radius: 15, color: '#72e4ff', pop: '46亿人' },
  { name: 'Endicott', angle: 1.05, dist: 235, radius: 17, color: '#6ce5b1', pop: '42亿人' },
];

function drawShipSilhouette(
  ctx: CanvasRenderingContext2D,
  eraIndex: number,
  color: string,
  glowColor: string,
  isBoosting: boolean,
  slingshotActive: boolean
) {
  ctx.save();
  ctx.shadowBlur = slingshotActive ? 26 : eraIndex >= 3 ? 20 : 12;
  ctx.shadowColor = slingshotActive ? '#ffd885' : glowColor;

  const flameLen = (isBoosting ? 28 : 15) + eraIndex * 4 + Math.random() * 8;
  const flameGrad = ctx.createLinearGradient(-12, 0, -12 - flameLen, 0);
  flameGrad.addColorStop(0, '#ffffff');
  flameGrad.addColorStop(0.35, slingshotActive ? '#ffd885' : glowColor);
  flameGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -4.5);
  ctx.lineTo(-12 - flameLen, 0);
  ctx.lineTo(-10, 4.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 1.2;

  if (eraIndex === 0) {
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(8, -7);
    ctx.lineTo(-14, -8);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-14, 8);
    ctx.lineTo(8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (eraIndex === 1) {
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(-6, -11);
    ctx.lineTo(-14, -5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, 5);
    ctx.lineTo(-6, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (eraIndex === 2) {
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.lineTo(0, -15);
    ctx.lineTo(-14, -10);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 10);
    ctx.lineTo(0, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (eraIndex === 3) {
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#72e4ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 7, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(-4, -13);
    ctx.lineTo(-18, -4);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-18, 4);
    ctx.lineTo(-4, 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 252, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, 0, 22, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  }

  ctx.fillStyle = '#071426';
  ctx.beginPath();
  ctx.ellipse(6, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  w: WorldState,
  vw: number,
  vh: number
) {
  ctx.save();

  const progress = Math.max(0, Math.min(1, w.player.x / TOTAL_DISTANCE_PX));
  const zone = progress >= ZONES[2].startPct ? ZONES[2] : progress >= ZONES[1].startPct ? ZONES[1] : ZONES[0];

  // Dynamic 3-Zone Sky Atmosphere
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

  // Parallax stars
  const era = ERAS[w.player.eraIndex];
  const speedRatio = Math.max(0, (w.player.vx - 260) / 560);
  for (const s of BG_STARS) {
    const sx = (((s.x - w.cameraX * s.depth) % vw) + vw) % vw;
    const sy = (((s.y - w.cameraY * s.depth * 0.6) % vh) + vh) % vh;
    ctx.globalAlpha = s.alpha;
    if (speedRatio > 0.18 || w.cryoFlash > 0.1) {
      const streak = Math.min(48, (speedRatio * 28 + w.cryoFlash * 42) * s.depth * 2.6);
      ctx.strokeStyle = w.cryoFlash > 0.15 ? '#aef4ff' : s.hue;
      ctx.lineWidth = s.size * 0.85;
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

  // Camera & screen shake with smart portrait zoom-out scale
  const scale = getWorldScale(vw, vh);
  const lvW = vw / scale;
  const shakeX = w.shake > 0 ? (Math.random() - 0.5) * w.shake : 0;
  const shakeY = w.shake > 0 ? (Math.random() - 0.5) * w.shake : 0;
  ctx.translate(shakeX, vh * 0.5 + shakeY);
  ctx.scale(scale, scale);
  ctx.translate(-w.cameraX, -w.cameraY);

  const viewLeft = w.cameraX - 260;
  const viewRight = w.cameraX + lvW + 280;

  // Background NPC future silver FTL ships streaking past in Zone 3
  for (const n of w.npcTraffic) {
    const grad = ctx.createLinearGradient(n.x - n.length, n.y, n.x, n.y);
    grad.addColorStop(0, 'rgba(114, 228, 255, 0)');
    grad.addColorStop(1, `rgba(220, 252, 255, ${n.alpha.toFixed(2)})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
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

  // Solar Flare Telegraph & Sweeping Beam (Zone 2 & 3)
  for (const fl of w.solarFlares) {
    if (fl.warnTimer > 0) {
      const pulse = 0.3 + 0.5 * Math.abs(Math.sin(w.time * 14));
      ctx.fillStyle = `rgba(255, 110, 82, ${(pulse * 0.22).toFixed(2)})`;
      ctx.fillRect(viewLeft, fl.y - fl.height * 0.5, viewRight - viewLeft, fl.height);
      ctx.strokeStyle = `rgba(255, 152, 92, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(viewLeft, fl.y);
      ctx.lineTo(viewRight, fl.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffb07c';
      ctx.font = '700 12px "PingFang SC", Inter, sans-serif';
      ctx.fillText('⚠ 太阳耀斑预警', w.cameraX + lvW - 140, fl.y - fl.height * 0.5 - 6);
    } else if (fl.activeTimer > 0) {
      const grad = ctx.createLinearGradient(0, fl.y - fl.height * 0.65, 0, fl.y + fl.height * 0.65);
      grad.addColorStop(0, 'rgba(255, 120, 60, 0)');
      grad.addColorStop(0.3, 'rgba(255, 160, 80, 0.85)');
      grad.addColorStop(0.5, '#fff6d8');
      grad.addColorStop(0.7, 'rgba(255, 160, 80, 0.85)');
      grad.addColorStop(1, 'rgba(255, 120, 60, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(viewLeft, fl.y - fl.height * 0.65, viewRight - viewLeft, fl.height * 1.3);
    }
  }

  // Earth behind start
  if (viewLeft < 350) {
    const earthGrad = ctx.createRadialGradient(-90, 0, 20, -90, 0, 240);
    earthGrad.addColorStop(0, '#a3dcff');
    earthGrad.addColorStop(0.45, '#2b6cb0');
    earthGrad.addColorStop(0.75, 'rgba(43, 108, 176, 0.28)');
    earthGrad.addColorStop(1, 'rgba(43, 108, 176, 0)');
    ctx.fillStyle = earthGrad;
    ctx.beginPath();
    ctx.arc(-90, 0, 240, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 236, 255, 0.8)';
    ctx.font = '600 14px "Noto Serif SC", serif';
    ctx.fillText('地球 · 启航点', -40, 145);
  }

  // Alpha Centauri 4-Planet Destination Vista
  if (viewRight > TOTAL_DISTANCE_PX - 1200) {
    const cx = TOTAL_DISTANCE_PX + 240;
    const cy = 0;
    const sunGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 420);
    sunGrad.addColorStop(0, 'rgba(255, 250, 230, 0.98)');
    sunGrad.addColorStop(0.18, 'rgba(232, 194, 122, 0.65)');
    sunGrad.addColorStop(0.5, 'rgba(114, 228, 255, 0.16)');
    sunGrad.addColorStop(1, 'rgba(5, 9, 18, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 420, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232, 194, 122, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(TOTAL_DISTANCE_PX, -CORRIDOR_HALF_H);
    ctx.lineTo(TOTAL_DISTANCE_PX, CORRIDOR_HALF_H);
    ctx.stroke();
    ctx.setLineDash([]);

    FOUR_PLANETS.forEach((pl, idx) => {
      const ang = pl.angle + Math.sin(w.time * 0.35 + idx) * 0.08;
      const px = cx - Math.cos(ang) * pl.dist;
      const py = cy + Math.sin(ang) * pl.dist;
      ctx.strokeStyle = 'rgba(232, 194, 122, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, pl.dist, 0, Math.PI * 2);
      ctx.stroke();

      const pg = ctx.createRadialGradient(px, py, 2, px, py, pl.radius * 2.1);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.4, pl.color);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, pl.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pl.color;
      ctx.beginPath();
      ctx.arc(px, py, pl.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5dc';
      ctx.font = '700 14px "Noto Serif SC", serif';
      ctx.fillText(pl.name, px - 24, py - pl.radius - 10);
      ctx.fillStyle = 'rgba(186, 214, 245, 0.85)';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(pl.pop, px - 18, py + pl.radius + 16);
    });
  }

  // Subspace Wormhole Gates
  for (const wh of w.wormholes) {
    if (wh.used || wh.x < viewLeft || wh.x > viewRight) continue;
    ctx.save();
    ctx.translate(wh.x, wh.y);
    const wg = ctx.createRadialGradient(0, 0, 4, 0, 0, wh.radius * 1.8);
    wg.addColorStop(0, 'rgba(236, 218, 255, 0.92)');
    wg.addColorStop(0.45, 'rgba(166, 114, 255, 0.45)');
    wg.addColorStop(1, 'rgba(114, 228, 255, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(0, 0, wh.radius * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(wh.spin);
    ctx.strokeStyle = '#d4b4ff';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, wh.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#72e4ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, wh.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.rotate(-wh.spin);

    ctx.fillStyle = '#e0c6ff';
    ctx.font = '600 11px "PingFang SC", Inter, sans-serif';
    ctx.fillText('虫洞跃迁门', -28, wh.radius + 16);
    ctx.restore();
  }

  // Pioneer Beacons
  for (const b of w.beacons) {
    if (b.x < viewLeft || b.x > viewRight) continue;
    ctx.save();
    const pulse = 1 + Math.sin(w.time * 3.5 + b.id) * 0.16;
    if (b.lit) {
      const aura = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, 130);
      aura.addColorStop(0, 'rgba(232, 194, 122, 0.34)');
      aura.addColorStop(1, 'rgba(232, 194, 122, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 130, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = b.lit ? '#e8c27a' : 'rgba(232, 194, 122, 0.65)';
    ctx.lineWidth = b.lit ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = b.lit ? '#fff2c9' : '#e8c27a';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - 11);
    ctx.lineTo(b.x + 11, b.y);
    ctx.lineTo(b.x, b.y + 11);
    ctx.lineTo(b.x - 11, b.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = b.lit ? '#ffe8a8' : 'rgba(232, 194, 122, 0.85)';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(b.lit ? '航标已点亮' : '探路航标', b.x - 24, b.y - b.radius - 8);
    ctx.restore();
  }

  // Gargantua Black Holes
  for (const bh of w.blackHoles) {
    if (bh.x < viewLeft - 120 || bh.x > viewRight + 120) continue;
    ctx.save();
    const gField = ctx.createRadialGradient(bh.x, bh.y, bh.coreRadius, bh.x, bh.y, bh.gravityRadius);
    gField.addColorStop(0, 'rgba(255, 178, 86, 0.34)');
    gField.addColorStop(0.45, 'rgba(232, 152, 74, 0.11)');
    gField.addColorStop(1, 'rgba(5, 9, 18, 0)');
    ctx.fillStyle = gField;
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.gravityRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bh.triggered
      ? 'rgba(114, 228, 255, 0.65)'
      : bh.charge > 0.05
        ? 'rgba(255, 224, 130, 0.92)'
        : 'rgba(245, 180, 96, 0.42)';
    ctx.lineWidth = bh.charge > 0.05 ? 3 : 1.6;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.ringRadius, bh.spin, bh.spin + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(bh.x, bh.y);
    ctx.rotate(-0.28);
    ctx.strokeStyle = 'rgba(255, 214, 138, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, bh.coreRadius * 2.15, bh.coreRadius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#020409';
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.coreRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe3a3';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, bh.coreRadius + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 222, 150, 0.85)';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(bh.triggered ? '弹弓已触发' : '擦环引力加速', bh.x - 32, bh.y + bh.ringRadius + 16);
    ctx.restore();
  }

  // Stardust & Heal Crystals
  for (const s of w.stardust) {
    if (s.collected || s.x < viewLeft || s.x > viewRight) continue;
    const pulse = 1 + Math.sin(w.time * 5 + s.phase) * 0.22;
    const r = (s.isHeal ? 8.5 : 5.5) * pulse;
    const col = s.isHeal ? '#6ce5b1' : '#ffe39a';
    const sg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, r * 2.6);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.4, col);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Asteroids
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
    ctx.fillStyle = a.hitFlash > 0.2 ? '#d8ecff' : visibility > 0.6 ? '#2a3952' : '#121b2c';
    ctx.strokeStyle = a.hitFlash > 0.2 ? '#ffffff' : visibility > 0.6 ? 'rgba(184, 212, 246, 0.5)' : 'rgba(108, 136, 178, 0.22)';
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

  // Active Boss Entity & Orbiting Shield Crystals!
  for (const boss of w.bosses) {
    if (!boss.active || boss.defeated) continue;
    ctx.save();
    const aliveShields = boss.shields.filter((s) => s.alive).length;
    const isShielded = aliveShields >= (boss.tier === 2 ? 4 : 3);

    // Boss core aura (crimson-magenta when enraged!)
    const bgAura = ctx.createRadialGradient(boss.x, boss.y, 12, boss.x, boss.y, boss.radius * 2.7);
    bgAura.addColorStop(
      0,
      boss.hitFlash > 0.2
        ? 'rgba(255,255,255,0.92)'
        : boss.enraged
          ? 'rgba(255, 58, 120, 0.72)'
          : 'rgba(255, 110, 145, 0.55)'
    );
    bgAura.addColorStop(0.5, boss.enraged ? 'rgba(255, 120, 50, 0.28)' : 'rgba(148, 86, 255, 0.24)');
    bgAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgAura;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.radius * 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Shielded core barrier indicator
    if (isShielded) {
      ctx.strokeStyle = 'rgba(255, 216, 133, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.radius + 11, -boss.phaseAngle, -boss.phaseAngle + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Orbit ring & rotating shield crystals
    ctx.strokeStyle = boss.enraged ? 'rgba(255, 92, 138, 0.45)' : 'rgba(255, 150, 185, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.shields[0]?.dist || 88, 0, Math.PI * 2);
    ctx.stroke();

    for (const sh of boss.shields) {
      if (!sh.alive) continue;
      const sx = boss.x + Math.cos(sh.angle + boss.phaseAngle) * sh.dist;
      const sy = boss.y + Math.sin(sh.angle + boss.phaseAngle) * sh.dist;
      ctx.fillStyle = '#ffd885';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 13);
      ctx.lineTo(sx + 11, sy);
      ctx.lineTo(sx, sy + 13);
      ctx.lineTo(sx - 11, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main Boss Core
    ctx.fillStyle = boss.hitFlash > 0.2 ? '#ffffff' : boss.enraged ? '#2d0a1e' : '#1b0f2e';
    ctx.strokeStyle = boss.hitFlash > 0.2 ? '#ffffff' : boss.enraged ? '#ff4d8d' : '#ff7ab8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, boss.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing inner eye
    ctx.fillStyle = boss.enraged ? '#ffcf70' : '#ff94c8';
    ctx.beginPath();
    ctx.arc(boss.x - 10, boss.y, boss.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Enemy Orbs
  for (const orb of w.enemyOrbs) {
    const og = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.radius * 2.2);
    og.addColorStop(0, '#ffffff');
    og.addColorStop(0.45, orb.color);
    og.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player Projectiles
  for (const pr of w.projectiles) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = pr.color;
    ctx.strokeStyle = pr.color;
    ctx.lineWidth = pr.radius * 0.8;
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    ctx.lineTo(pr.x - pr.vx * 0.022, pr.y - pr.vy * 0.022);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pioneer Ghost Ships
  for (const g of w.ghosts) {
    if (g.x < viewLeft - 400 || g.x > viewRight + 200) continue;
    const gEra = ERAS[g.eraIndex];
    if (g.trail.length > 2) {
      ctx.save();
      ctx.strokeStyle = g.overtaken ? 'rgba(114, 228, 255, 0.34)' : 'rgba(232, 194, 122, 0.54)';
      ctx.lineWidth = 2;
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
    ctx.globalAlpha = 0.75;
    drawShipSilhouette(ctx, g.eraIndex, gEra.hullColor, gEra.glowColor, false, false);
    ctx.globalAlpha = 1;
    ctx.fillStyle = g.overtaken ? '#72e4ff' : '#ffd885';
    ctx.font = '600 12px "PingFang SC", Inter, sans-serif';
    ctx.fillText(g.crewName, -42, -22);
    ctx.restore();
  }

  // Player Ship Trail, Escort Drones, Energy Shield & Hull
  const p = w.player;
  if (p.trail.length > 2) {
    ctx.save();
    for (let i = 1; i < p.trail.length; i++) {
      const tRatio = i / p.trail.length;
      ctx.strokeStyle = p.slingshotBoostTimer > 0 ? '#ffd885' : era.trailColor;
      ctx.globalAlpha = tRatio * (p.eraIndex >= 3 ? 0.85 : 0.55);
      ctx.lineWidth = (p.eraIndex >= 4 ? 7 : 4) * tRatio;
      ctx.beginPath();
      ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
      ctx.lineTo(p.trail[i].x, p.trail[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (w.phase !== 'destroyed') {
    // Draw orbiting Escort Drones
    for (let d = 0; d < w.mods.droneCount; d++) {
      const side = d % 2 === 0 ? -1 : 1;
      const dx = p.x - 6 + Math.cos(w.time * 4 + d) * 6;
      const dy = p.y + side * (34 + Math.floor(d / 2) * 18) + Math.sin(w.time * 4 + d) * 4;
      ctx.fillStyle = '#8ad4ff';
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Regenerating Aegis Shield Bubble
    if (p.shield >= 1) {
      ctx.strokeStyle = 'rgba(108, 229, 177, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ghost Assist Golden Aura
    if (p.ghostAssistTimer > 0) {
      ctx.strokeStyle = 'rgba(232, 194, 122, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 35, w.time * 2, w.time * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const blinkHide = p.invulnTimer > 0 && Math.floor(w.time * 16) % 2 === 0;
    if (!blinkHide) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      drawShipSilhouette(
        ctx,
        p.eraIndex,
        era.hullColor,
        era.glowColor,
        p.isBoosting,
        p.slingshotBoostTimer > 0
      );
      ctx.restore();
    }
  }

  // Shockwaves
  for (const sw of w.shockwaves) {
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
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
    ctx.font = `700 ${Math.round(16 * ft.scale)}px "PingFang SC", Inter, sans-serif`;
    ctx.fillStyle = ft.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.fillText(ft.text, ft.x, ft.y);
    if (ft.subtext) {
      ctx.font = '500 12px "PingFang SC", Inter, sans-serif';
      ctx.fillStyle = '#e5f0ff';
      ctx.fillText(ft.subtext, ft.x, ft.y + 18);
    }
    ctx.restore();
  }

  ctx.restore();

  // Cryo-Sleep Frost & Silver Warp Overlays
  if (w.cryoFlash > 0.02) {
    const frost = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.2, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.7);
    frost.addColorStop(0, `rgba(180, 240, 255, ${(w.cryoFlash * 0.24).toFixed(3)})`);
    frost.addColorStop(1, `rgba(98, 198, 255, ${(w.cryoFlash * 0.62).toFixed(3)})`);
    ctx.fillStyle = frost;
    ctx.fillRect(0, 0, vw, vh);
  }
  if (w.warpFlash > 0.02) {
    ctx.fillStyle = `rgba(216, 252, 255, ${(w.warpFlash * 0.28).toFixed(3)})`;
    ctx.fillRect(0, 0, vw, vh);
  }
}
