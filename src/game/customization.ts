export type HullStyleId = 'pioneer' | 'viper' | 'halo' | 'blade';
export type PaintPaletteId = 'gold' | 'cyan' | 'crimson' | 'emerald' | 'obsidian';
export type TrailStyleId = 'ribbon' | 'stardust' | 'rings';

export interface ShipCustomization {
  hull: HullStyleId;
  paint: PaintPaletteId;
  trail: TrailStyleId;
}

export interface HullOption {
  id: HullStyleId;
  name: string;
  desc: string;
}

export interface PaintOption {
  id: PaintPaletteId;
  name: string;
  hullColor: string;
  trimColor: string;
  exhaustColor: string;
  glowColor: string;
}

export interface TrailOption {
  id: TrailStyleId;
  name: string;
  desc: string;
}

export const HULL_OPTIONS: HullOption[] = [
  { id: 'pioneer', name: '经典探索者', desc: '均衡修长船身，稳重经典的深空先驱构型' },
  { id: 'viper', name: '银翼拦截机', desc: '前掠三角战翼，敏捷凌厉的星际竞速轮廓' },
  { id: 'halo', name: '星环方舟', desc: '致敬《星际穿越》的旋转重力环核心构型' },
  { id: 'blade', name: '流光梭艇', desc: '极简流线型水滴艇身，双离子短舱推进' },
];

export const PAINT_OPTIONS: PaintOption[] = [
  {
    id: 'gold',
    name: '星光鎏金',
    hullColor: '#dfc088',
    trimColor: '#f5e1ba',
    exhaustColor: '#f2b866',
    glowColor: 'rgba(232, 194, 122, 0.36)',
  },
  {
    id: 'cyan',
    name: '冰川钛银',
    hullColor: '#b7d4e8',
    trimColor: '#e4f3fc',
    exhaustColor: '#76d4f0',
    glowColor: 'rgba(118, 212, 240, 0.36)',
  },
  {
    id: 'crimson',
    name: '晨曦绯红',
    hullColor: '#d9847c',
    trimColor: '#f6d0c8',
    exhaustColor: '#f0a672',
    glowColor: 'rgba(217, 132, 124, 0.36)',
  },
  {
    id: 'emerald',
    name: '翡翠星云',
    hullColor: '#7ec7ad',
    trimColor: '#cfeee2',
    exhaustColor: '#76e0be',
    glowColor: 'rgba(126, 199, 173, 0.36)',
  },
  {
    id: 'obsidian',
    name: '暗夜曜石',
    hullColor: '#8d99b5',
    trimColor: '#cfd7ea',
    exhaustColor: '#b4a6eb',
    glowColor: 'rgba(180, 166, 235, 0.34)',
  },
];

export const TRAIL_OPTIONS: TrailOption[] = [
  { id: 'ribbon', name: '离子流光', desc: '丝滑渐隐的柔和等离子光带' },
  { id: 'stardust', name: '星尘微粒', desc: '如银河萤火般轻盈飘散的微光尘埃' },
  { id: 'rings', name: '脉冲光环', desc: '引擎后方依次扩散的柔和推进环' },
];

const STORAGE_KEY = 'silver_flash_ship_custom_v1';

const DEFAULT_CUSTOM: ShipCustomization = {
  hull: 'pioneer',
  paint: 'gold',
  trail: 'ribbon',
};

export function loadShipCustomization(): ShipCustomization {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CUSTOM };
    const parsed = JSON.parse(raw) as Partial<ShipCustomization>;
    return {
      hull: HULL_OPTIONS.some((h) => h.id === parsed.hull) ? parsed.hull! : DEFAULT_CUSTOM.hull,
      paint: PAINT_OPTIONS.some((p) => p.id === parsed.paint) ? parsed.paint! : DEFAULT_CUSTOM.paint,
      trail: TRAIL_OPTIONS.some((t) => t.id === parsed.trail) ? parsed.trail! : DEFAULT_CUSTOM.trail,
    };
  } catch {
    return { ...DEFAULT_CUSTOM };
  }
}

export function saveShipCustomization(custom: ShipCustomization): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
  } catch {
    // ignore
  }
}

export function getPaintOption(id: PaintPaletteId): PaintOption {
  return PAINT_OPTIONS.find((p) => p.id === id) || PAINT_OPTIONS[0];
}

export function drawCustomShip(
  ctx: CanvasRenderingContext2D,
  custom: ShipCustomization,
  eraIndex: number,
  time: number,
  isBoosting: boolean,
  slingshotActive: boolean,
  alpha = 1,
  overridePalette?: { hullColor: string; trimColor: string; exhaustColor: string; glowColor: string }
) {
  const paint = overridePalette ?? getPaintOption(custom.paint);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft low-glare ambient hull glow (no harsh blinding bloom)
  ctx.shadowBlur = slingshotActive ? 16 : isBoosting ? 13 : 8;
  ctx.shadowColor = slingshotActive ? 'rgba(242, 198, 118, 0.55)' : paint.glowColor;

  // Smooth harmonic plasma thruster plume (zero jarring random flicker)
  const wave = Math.sin(time * 16) * 2.2 + Math.cos(time * 11) * 1.4;
  const flameLen = (isBoosting ? 25 : 14) + eraIndex * 3 + wave;
  const plumeColor = slingshotActive ? '#f2c676' : paint.exhaustColor;

  const drawPlume = (ox: number, oy: number, lenScale = 1, halfW = 3.8) => {
    const grad = ctx.createLinearGradient(ox, oy, ox - flameLen * lenScale, oy);
    grad.addColorStop(0, 'rgba(255, 250, 240, 0.88)');
    grad.addColorStop(0.4, plumeColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ox, oy - halfW);
    ctx.lineTo(ox - flameLen * lenScale, oy);
    ctx.lineTo(ox, oy + halfW);
    ctx.closePath();
    ctx.fill();
  };

  if (custom.hull === 'blade') {
    drawPlume(-12, -5.5, 0.85, 2.8);
    drawPlume(-12, 5.5, 0.85, 2.8);
  } else if (custom.hull === 'viper') {
    drawPlume(-12, -4, 0.95, 2.6);
    drawPlume(-12, 4, 0.95, 2.6);
  } else {
    drawPlume(-12, 0, 1, 4.2);
  }

  // Subtle aerodynamic bow shockwave cone when boosting or slingshotting
  if (isBoosting || slingshotActive) {
    ctx.save();
    ctx.strokeStyle = slingshotActive ? 'rgba(242, 198, 118, 0.55)' : 'rgba(166, 228, 255, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(8, 0, 20, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle era-evolution outer energy ring for Gen 4-5 (clean, non-glaring)
  if (eraIndex >= 3) {
    ctx.save();
    ctx.strokeStyle = eraIndex === 4 ? 'rgba(208, 242, 255, 0.45)' : 'rgba(130, 214, 245, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 6.5, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = paint.hullColor;
  ctx.strokeStyle = paint.trimColor;
  ctx.lineWidth = 1.25;

  if (custom.hull === 'pioneer') {
    // Classic Pioneer: tapered exploration craft with twin pods
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(7, -7);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-15, 6);
    ctx.lineTo(-10, 10);
    ctx.lineTo(7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (custom.hull === 'viper') {
    // Silver Viper: sleek swept delta starfighter
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(4, -5);
    ctx.lineTo(-10, -15);
    ctx.lineTo(-15, -11);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-10, 4);
    ctx.lineTo(-15, 11);
    ctx.lineTo(-10, 15);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (custom.hull === 'halo') {
    // Halo Ark: Interstellar Endurance-inspired rotating centrifugal ring!
    ctx.save();
    ctx.strokeStyle = paint.hullColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 11.5, 13.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const a = time * 1.4 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.lineTo(-1 + Math.cos(a) * 11, Math.sin(a) * 13);
      ctx.stroke();
    }
    ctx.restore();

    // Central nose module
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(6, -5.5);
    ctx.lineTo(-9, -4.5);
    ctx.lineTo(-9, 4.5);
    ctx.lineTo(6, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // 流光梭艇 (Blade): organic teardrop silhouette with twin nacelles
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.quadraticCurveTo(10, -10, -12, -8);
    ctx.quadraticCurveTo(-16, 0, -12, 8);
    ctx.quadraticCurveTo(10, 10, 24, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = paint.trimColor;
    ctx.fillRect(-13, -8.5, 9, 2.2);
    ctx.fillRect(-13, 6.3, 9, 2.2);
  }

  // Subtle dark cockpit canopy
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0c182c';
  ctx.beginPath();
  ctx.ellipse(7, 0, 4.6, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
