import { TOTAL_DISTANCE_PX } from './types';

export type PlanetRenderKind =
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'neptune'
  | 'sedna'
  | 'proxima'
  | 'renfrew'
  | 'pelham'
  | 'blake'
  | 'endicott';

export interface CelestialLandmark {
  id: PlanetRenderKind;
  name: string;
  enName: string;
  subtitle: string;
  worldX: number; // world X position along 0..TOTAL_DISTANCE_PX
  worldY: number;
  radius: number;
  ringTilt?: number;
  hasRing?: boolean;
  ringInner?: number;
  ringOuter?: number;
  ringColorA?: string;
  ringColorB?: string;
}

export const JOURNEY_LANDMARKS: CelestialLandmark[] = [
  {
    id: 'earth',
    name: '地球',
    enName: 'EARTH',
    subtitle: '太阳系母港 · 启航点',
    worldX: 55,
    worldY: 20,
    radius: 132,
  },
  {
    id: 'mars',
    name: '火星',
    enName: 'MARS',
    subtitle: '红色边疆 · 水手峡谷',
    worldX: TOTAL_DISTANCE_PX * 0.09,
    worldY: -185,
    radius: 62,
  },
  {
    id: 'jupiter',
    name: '木星',
    enName: 'JUPITER',
    subtitle: '气态巨兽 · 大红斑风暴',
    worldX: TOTAL_DISTANCE_PX * 0.22,
    worldY: 195,
    radius: 118,
  },
  {
    id: 'saturn',
    name: '土星',
    enName: 'SATURN',
    subtitle: '卡西尼冰晶星环',
    worldX: TOTAL_DISTANCE_PX * 0.36,
    worldY: -175,
    radius: 86,
    hasRing: true,
    ringTilt: -0.32,
    ringInner: 1.32,
    ringOuter: 2.38,
    ringColorA: 'rgba(232, 206, 158, 0.52)',
    ringColorB: 'rgba(182, 154, 114, 0.28)',
  },
  {
    id: 'neptune',
    name: '海王星',
    enName: 'NEPTUNE',
    subtitle: '深蓝冰巨星 · 太阳系边缘',
    worldX: TOTAL_DISTANCE_PX * 0.55,
    worldY: 195,
    radius: 74,
    hasRing: true,
    ringTilt: 0.24,
    ringInner: 1.4,
    ringOuter: 1.72,
    ringColorA: 'rgba(130, 198, 245, 0.26)',
    ringColorB: 'rgba(92, 150, 214, 0.14)',
  },
  {
    id: 'sedna',
    name: '赛德娜',
    enName: 'SEDNA · OORT',
    subtitle: '奥尔特冰原遗迹 · 星际门户',
    worldX: TOTAL_DISTANCE_PX * 0.69,
    worldY: -190,
    radius: 54,
  },
  {
    id: 'proxima',
    name: '比邻星 b',
    enName: 'PROXIMA b',
    subtitle: '红矮星潮汐锁定世界 · 4.24 光年',
    worldX: TOTAL_DISTANCE_PX * 0.81,
    worldY: 185,
    radius: 76,
  },
];

export const ALPHA_CENTAURI_WORLDS: {
  id: PlanetRenderKind;
  name: string;
  pop: string;
  angle: number;
  dist: number;
  radius: number;
  hasRing?: boolean;
}[] = [
  { id: 'renfrew', name: 'Renfrew', pop: '54亿人 · 海洋首府', angle: -0.92, dist: 168, radius: 29 },
  { id: 'pelham', name: 'Pelham', pop: '48亿人 · 金色大陆', angle: -0.24, dist: 238, radius: 25 },
  { id: 'blake', name: 'Blake', pop: '46亿人 · 环带群岛', angle: 0.44, dist: 198, radius: 24, hasRing: true },
  { id: 'endicott', name: 'Endicott', pop: '42亿人 · 生命圣地', angle: 1.04, dist: 256, radius: 27 },
];

// Draw half of a 3D tilted planetary ring (back half behind planet, front half over planet)
function drawRingHalf(
  ctx: CanvasRenderingContext2D,
  r: number,
  tilt: number,
  innerMult: number,
  outerMult: number,
  colorA: string,
  colorB: string,
  isFront: boolean
) {
  ctx.save();
  ctx.rotate(tilt);
  ctx.scale(1, 0.31);

  const startA = isFront ? 0 : Math.PI;
  const endA = isFront ? Math.PI : Math.PI * 2;
  const midR = r * ((innerMult + outerMult) * 0.5);
  const ringW = r * (outerMult - innerMult);

  // Outer translucent ice band
  ctx.strokeStyle = colorA;
  ctx.lineWidth = ringW * 0.44;
  ctx.beginPath();
  ctx.arc(0, 0, midR + ringW * 0.2, startA, endA);
  ctx.stroke();

  // Inner denser band (leaving a subtle dark Cassini division gap between them!)
  ctx.strokeStyle = colorB;
  ctx.lineWidth = ringW * 0.36;
  ctx.beginPath();
  ctx.arc(0, 0, midR - ringW * 0.24, startA, endA);
  ctx.stroke();

  // Fine bright ice edge highlight
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * outerMult * 0.96, startA, endA);
  ctx.stroke();

  ctx.restore();
}

export function drawRealisticPlanet(
  ctx: CanvasRenderingContext2D,
  kind: PlanetRenderKind,
  x: number,
  y: number,
  r: number,
  time: number,
  opts?: {
    hasRing?: boolean;
    ringTilt?: number;
    ringInner?: number;
    ringOuter?: number;
    ringColorA?: string;
    ringColorB?: string;
  }
) {
  ctx.save();
  ctx.translate(x, y);

  const hasRing = opts?.hasRing ?? (kind === 'saturn' || kind === 'blake');
  const ringTilt = opts?.ringTilt ?? (kind === 'blake' ? -0.35 : -0.3);
  const ringInner = opts?.ringInner ?? 1.34;
  const ringOuter = opts?.ringOuter ?? (kind === 'blake' ? 1.92 : 2.34);
  const ringColorA =
    opts?.ringColorA ??
    (kind === 'blake' ? 'rgba(138, 228, 245, 0.46)' : 'rgba(232, 206, 158, 0.5)');
  const ringColorB =
    opts?.ringColorB ??
    (kind === 'blake' ? 'rgba(92, 174, 214, 0.26)' : 'rgba(182, 154, 114, 0.28)');

  // 1. Back half of planetary rings (occluded by sphere!)
  if (hasRing) {
    drawRingHalf(ctx, r, ringTilt, ringInner, ringOuter, ringColorA, ringColorB, false);
  }

  // 2. Outer atmospheric scattering halo (soft, cinematic, low-glare)
  const atmoColorMap: Record<PlanetRenderKind, string> = {
    earth: 'rgba(96, 176, 255, 0.34)',
    mars: 'rgba(222, 126, 86, 0.26)',
    jupiter: 'rgba(232, 184, 128, 0.22)',
    saturn: 'rgba(234, 206, 152, 0.22)',
    neptune: 'rgba(84, 158, 245, 0.32)',
    sedna: 'rgba(148, 198, 224, 0.22)',
    proxima: 'rgba(228, 96, 78, 0.34)',
    renfrew: 'rgba(104, 198, 255, 0.36)',
    pelham: 'rgba(238, 196, 122, 0.3)',
    blake: 'rgba(114, 226, 242, 0.34)',
    endicott: 'rgba(104, 224, 176, 0.34)',
  };

  const atmoGrad = ctx.createRadialGradient(0, 0, r * 0.88, 0, 0, r * 1.36);
  atmoGrad.addColorStop(0, atmoColorMap[kind]);
  atmoGrad.addColorStop(0.55, atmoColorMap[kind].replace(/0\.\d+\)/, '0.09)'));
  atmoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = atmoGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.36, 0, Math.PI * 2);
  ctx.fill();

  // 3. Clipped Planet Sphere with realistic surface features!
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  // Sunlit base spherical gradient (light coming from upper-left)
  const litX = -r * 0.34;
  const litY = -r * 0.34;
  const baseGrad = ctx.createRadialGradient(litX, litY, r * 0.08, 0, 0, r * 1.15);

  if (kind === 'earth' || kind === 'renfrew') {
    baseGrad.addColorStop(0, kind === 'renfrew' ? '#5cbce8' : '#4fa3e3');
    baseGrad.addColorStop(0.55, kind === 'renfrew' ? '#1c5a8f' : '#1b4f8a');
    baseGrad.addColorStop(1, '#08182e');
  } else if (kind === 'mars') {
    baseGrad.addColorStop(0, '#dc865c');
    baseGrad.addColorStop(0.58, '#a64d32');
    baseGrad.addColorStop(1, '#3d1912');
  } else if (kind === 'jupiter') {
    baseGrad.addColorStop(0, '#e8cfa6');
    baseGrad.addColorStop(0.55, '#b9895e');
    baseGrad.addColorStop(1, '#4a3122');
  } else if (kind === 'saturn') {
    baseGrad.addColorStop(0, '#ecd8ac');
    baseGrad.addColorStop(0.6, '#be9e6c');
    baseGrad.addColorStop(1, '#4e3e29');
  } else if (kind === 'neptune') {
    baseGrad.addColorStop(0, '#5a9be8');
    baseGrad.addColorStop(0.55, '#2753a6');
    baseGrad.addColorStop(1, '#0c1b44');
  } else if (kind === 'sedna') {
    baseGrad.addColorStop(0, '#b9c6d4');
    baseGrad.addColorStop(0.55, '#6b6472');
    baseGrad.addColorStop(1, '#231e2c');
  } else if (kind === 'proxima') {
    baseGrad.addColorStop(0, '#d96b52');
    baseGrad.addColorStop(0.52, '#7d343d');
    baseGrad.addColorStop(1, '#181426');
  } else if (kind === 'pelham') {
    baseGrad.addColorStop(0, '#ebd098');
    baseGrad.addColorStop(0.58, '#a8844c');
    baseGrad.addColorStop(1, '#382a18');
  } else if (kind === 'blake') {
    baseGrad.addColorStop(0, '#6ed1e3');
    baseGrad.addColorStop(0.58, '#236e8a');
    baseGrad.addColorStop(1, '#0a2233');
  } else {
    // endicott
    baseGrad.addColorStop(0, '#72d9b2');
    baseGrad.addColorStop(0.58, '#257564');
    baseGrad.addColorStop(1, '#0b2626');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // Surface details per planet class
  if (kind === 'jupiter' || kind === 'saturn' || kind === 'neptune') {
    // Atmospheric jet-stream cloud bands
    const bands =
      kind === 'jupiter'
        ? [
            { y: -0.62, h: 0.14, col: 'rgba(154, 92, 58, 0.45)' },
            { y: -0.34, h: 0.16, col: 'rgba(246, 224, 188, 0.36)' },
            { y: -0.08, h: 0.18, col: 'rgba(176, 102, 62, 0.5)' },
            { y: 0.22, h: 0.15, col: 'rgba(238, 206, 162, 0.34)' },
            { y: 0.48, h: 0.14, col: 'rgba(128, 76, 48, 0.42)' },
          ]
        : kind === 'saturn'
          ? [
              { y: -0.45, h: 0.15, col: 'rgba(245, 228, 188, 0.26)' },
              { y: -0.1, h: 0.16, col: 'rgba(180, 146, 98, 0.28)' },
              { y: 0.25, h: 0.16, col: 'rgba(234, 210, 160, 0.22)' },
            ]
          : [
              { y: -0.35, h: 0.12, col: 'rgba(150, 212, 255, 0.22)' },
              { y: 0.1, h: 0.16, col: 'rgba(30, 62, 138, 0.35)' },
              { y: 0.42, h: 0.1, col: 'rgba(138, 204, 255, 0.2)' },
            ];

    ctx.save();
    ctx.rotate(kind === 'saturn' ? -0.12 : 0.08);
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.fillRect(-r * 1.2, b.y * r, r * 2.4, b.h * r);
    }
    // Jupiter's iconic Great Red Spot!
    if (kind === 'jupiter') {
      ctx.fillStyle = 'rgba(196, 78, 52, 0.72)';
      ctx.beginPath();
      ctx.ellipse(r * 0.22, r * 0.24, r * 0.2, r * 0.11, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 208, 166, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 'mars') {
    // Valles Marineris canyon scar + subtle craters + polar ice cap
    ctx.strokeStyle = 'rgba(84, 30, 18, 0.55)';
    ctx.lineWidth = r * 0.07;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.04);
    ctx.quadraticCurveTo(0, r * 0.14, r * 0.38, -r * 0.02);
    ctx.stroke();

    // Polar ice cap
    ctx.fillStyle = 'rgba(245, 236, 228, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.12, -r * 0.88, r * 0.36, r * 0.15, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'earth' || kind === 'renfrew' || kind === 'pelham' || kind === 'blake' || kind === 'endicott') {
    // Continents / archipelagos + swirling wispy white clouds
    const landColor =
      kind === 'pelham'
        ? 'rgba(196, 154, 82, 0.62)'
        : kind === 'endicott'
          ? 'rgba(78, 178, 128, 0.58)'
          : 'rgba(86, 158, 112, 0.55)';

    ctx.fillStyle = landColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.16, r * 0.34, r * 0.2, 0.35, 0, Math.PI * 2);
    ctx.ellipse(r * 0.18, r * 0.24, r * 0.28, r * 0.17, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.05, r * 0.45, r * 0.22, r * 0.11, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Soft swirling clouds
    ctx.fillStyle = 'rgba(242, 248, 255, 0.26)';
    const cloudShift = Math.sin(time * 0.12) * r * 0.05;
    ctx.beginPath();
    ctx.ellipse(-r * 0.18 + cloudShift, -r * 0.38, r * 0.46, r * 0.11, 0.12, 0, Math.PI * 2);
    ctx.ellipse(r * 0.12 - cloudShift, r * 0.08, r * 0.42, r * 0.09, -0.1, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.22 + cloudShift, r * 0.44, r * 0.36, r * 0.08, 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'proxima') {
    // Tidally-locked twilight ocean ring + glowing volcanic amber rifts
    ctx.strokeStyle = 'rgba(104, 186, 224, 0.45)';
    ctx.lineWidth = r * 0.12;
    ctx.beginPath();
    ctx.arc(r * 0.18, 0, r * 0.72, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 168, 92, 0.34)';
    ctx.beginPath();
    ctx.arc(-r * 0.38, -r * 0.12, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'sedna') {
    // Craters & nitrogen frost plains
    ctx.fillStyle = 'rgba(220, 234, 248, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.2, r * 0.38, r * 0.25, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 24, 42, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(r * 0.18, r * 0.15, r * 0.16, 0, Math.PI * 2);
    ctx.arc(-r * 0.28, r * 0.28, r * 0.11, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Realistic 3D Spherical Terminator Shadow (dark night hemisphere on lower-right!)
  const termGrad = ctx.createRadialGradient(-r * 0.42, -r * 0.42, r * 0.32, r * 0.18, r * 0.18, r * 1.12);
  termGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  termGrad.addColorStop(0.56, 'rgba(4, 9, 20, 0.22)');
  termGrad.addColorStop(0.84, 'rgba(3, 7, 16, 0.72)');
  termGrad.addColorStop(1, 'rgba(2, 5, 12, 0.9)');
  ctx.fillStyle = termGrad;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // 5. Shimmering golden night-side city lights on inhabited human worlds (Earth + 19B Alpha Centauri worlds!)
  if (kind === 'earth' || kind === 'renfrew' || kind === 'pelham' || kind === 'blake' || kind === 'endicott') {
    ctx.fillStyle = 'rgba(255, 224, 146, 0.78)';
    const clusters = [
      { cx: 0.38, cy: 0.22 },
      { cx: 0.52, cy: 0.05 },
      { cx: 0.28, cy: 0.48 },
      { cx: 0.46, cy: 0.38 },
      { cx: 0.16, cy: 0.62 },
    ];
    clusters.forEach((c, idx) => {
      const px = c.cx * r;
      const py = c.cy * r;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.9, r * 0.028), 0, Math.PI * 2);
      ctx.arc(px + r * 0.06, py + r * 0.03 * (idx % 2 ? 1 : -1), Math.max(0.7, r * 0.02), 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 6. Thin sunlit Fresnel rim highlight along top-left limb
  ctx.strokeStyle = 'rgba(235, 246, 255, 0.34)';
  ctx.lineWidth = Math.max(1.2, r * 0.025);
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.8, Math.PI * 0.85, Math.PI * 1.68);
  ctx.stroke();

  ctx.restore(); // end sphere clip

  // 7. Front half of planetary rings (overlapping in front of planet!)
  if (hasRing) {
    drawRingHalf(ctx, r, ringTilt, ringInner, ringOuter, ringColorA, ringColorB, true);
  }

  // 8. Orbiting miniature moon for Earth & Jupiter
  if (kind === 'earth' || kind === 'jupiter') {
    const moonDist = r * 1.48;
    const moonAng = time * (kind === 'earth' ? 0.25 : 0.38) + (kind === 'jupiter' ? 1.2 : -0.6);
    const mx = Math.cos(moonAng) * moonDist;
    const my = Math.sin(moonAng) * moonDist * 0.45;
    ctx.fillStyle = kind === 'earth' ? '#cdd6e0' : '#dfd2b8';
    ctx.beginPath();
    ctx.arc(mx, my, kind === 'earth' ? 9.5 : 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
