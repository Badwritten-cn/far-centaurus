export type HullStyleId = 'j20' | 'xuannv' | 'tiangong' | 'canglong';
export type PaintPaletteId = 'stealth' | 'gold' | 'cyan' | 'crimson' | 'obsidian';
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
  hullMain: string;
  hullDark: string;
  hullHighlight: string;
  trimColor: string;
  canopyColor: string;
  accentGlow: string;
  exhaustColor: string;
  glowColor: string;
}

export interface TrailOption {
  id: TrailStyleId;
  name: string;
  desc: string;
}

export const HULL_OPTIONS: HullOption[] = [
  { id: 'j20', name: '威龙 · 歼-20 星际型', desc: '标志性鸭翼 + 菱形隐身机头 + 双矢量马赫环喷口' },
  { id: 'xuannv', name: '玄女 · 南天门空天战机', desc: '前掠分体空天翼 + 电磁能量导轨 + 悬浮双短舱' },
  { id: 'tiangong', name: '天宫 · 领航星际巡洋舰', desc: '双旋转离心重力环 + 聚变散热翼 + 三联主推进阵' },
  { id: 'canglong', name: '苍龙 · 东方曲率战舰', desc: '双层剑形主舰体 + 前伸聚能刃 + 脉动曲率核心' },
];

export const PAINT_OPTIONS: PaintOption[] = [
  {
    id: 'stealth',
    name: '空优隐身灰',
    hullMain: '#7c8b9e',
    hullDark: '#475569',
    hullHighlight: '#b8c7da',
    trimColor: '#d7e3f0',
    canopyColor: '#d9b56a',
    accentGlow: '#78d2f5',
    exhaustColor: '#76c8f5',
    glowColor: 'rgba(118, 200, 245, 0.34)',
  },
  {
    id: 'cyan',
    name: '南天门瓷白',
    hullMain: '#cdd9e6',
    hullDark: '#7b8fa6',
    hullHighlight: '#eef5fc',
    trimColor: '#8cd8f5',
    canopyColor: '#254a6b',
    accentGlow: '#72e4ff',
    exhaustColor: '#76d8f5',
    glowColor: 'rgba(114, 228, 255, 0.36)',
  },
  {
    id: 'gold',
    name: '星光鎏金',
    hullMain: '#d4b47a',
    hullDark: '#8b6d3c',
    hullHighlight: '#f2dfb8',
    trimColor: '#faeac6',
    canopyColor: '#263952',
    accentGlow: '#f2ca7e',
    exhaustColor: '#f0b865',
    glowColor: 'rgba(232, 194, 122, 0.36)',
  },
  {
    id: 'crimson',
    name: '赤焰礼宾红',
    hullMain: '#c96862',
    hullDark: '#783432',
    hullHighlight: '#ebaba4',
    trimColor: '#f2d298',
    canopyColor: '#243045',
    accentGlow: '#f5be78',
    exhaustColor: '#f09e65',
    glowColor: 'rgba(220, 118, 102, 0.36)',
  },
  {
    id: 'obsidian',
    name: '玄甲黑金',
    hullMain: '#475066',
    hullDark: '#232938',
    hullHighlight: '#8694b2',
    trimColor: '#d9bc82',
    canopyColor: '#d9b56a',
    accentGlow: '#b8a8f0',
    exhaustColor: '#a89cf0',
    glowColor: 'rgba(168, 156, 240, 0.34)',
  },
];

export const TRAIL_OPTIONS: TrailOption[] = [
  { id: 'ribbon', name: '离子流光', desc: '丝滑渐隐的柔和等离子光带' },
  { id: 'stardust', name: '星尘微粒', desc: '如银河萤火般轻盈飘散的微光尘埃' },
  { id: 'rings', name: '脉冲光环', desc: '引擎后方依次扩散的柔和推进环' },
];

const STORAGE_KEY = 'silver_flash_ship_custom_v2';

const DEFAULT_CUSTOM: ShipCustomization = {
  hull: 'j20',
  paint: 'stealth',
  trail: 'ribbon',
};

const LEGACY_HULL_MAP: Record<string, HullStyleId> = {
  pioneer: 'j20',
  viper: 'xuannv',
  halo: 'tiangong',
  blade: 'canglong',
};

export function loadShipCustomization(): ShipCustomization {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CUSTOM };
    const parsed = JSON.parse(raw) as Partial<Record<string, string>>;
    const mappedHull = parsed.hull ? (LEGACY_HULL_MAP[parsed.hull] ?? parsed.hull) : DEFAULT_CUSTOM.hull;
    return {
      hull: HULL_OPTIONS.some((h) => h.id === mappedHull) ? (mappedHull as HullStyleId) : DEFAULT_CUSTOM.hull,
      paint: PAINT_OPTIONS.some((p) => p.id === parsed.paint) ? (parsed.paint as PaintPaletteId) : DEFAULT_CUSTOM.paint,
      trail: TRAIL_OPTIONS.some((t) => t.id === parsed.trail) ? (parsed.trail as TrailStyleId) : DEFAULT_CUSTOM.trail,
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

function drawMachPlume(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  len: number,
  halfW: number,
  outerColor: string,
  time: number,
  showMachDiamonds = true
) {
  const wave = Math.sin(time * 16 + oy) * 1.8;
  const totalLen = Math.max(10, len + wave);

  const grad = ctx.createLinearGradient(ox, oy, ox - totalLen, oy);
  grad.addColorStop(0, 'rgba(255, 250, 238, 0.92)');
  grad.addColorStop(0.28, outerColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(ox, oy - halfW);
  ctx.quadraticCurveTo(ox - totalLen * 0.45, oy - halfW * 0.6, ox - totalLen, oy);
  ctx.quadraticCurveTo(ox - totalLen * 0.45, oy + halfW * 0.6, ox, oy + halfW);
  ctx.closePath();
  ctx.fill();

  // Subtle Mach shock diamonds inside the afterburner plume
  if (showMachDiamonds && totalLen > 16) {
    ctx.fillStyle = 'rgba(255, 245, 214, 0.72)';
    for (let k = 0; k < 2; k++) {
      const dx = ox - 5 - k * (totalLen * 0.28);
      const dw = Math.max(1.2, halfW * (0.55 - k * 0.16));
      ctx.beginPath();
      ctx.moveTo(dx + 2.5, oy);
      ctx.lineTo(dx, oy - dw);
      ctx.lineTo(dx - 3.5, oy);
      ctx.lineTo(dx, oy + dw);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawCustomShip(
  ctx: CanvasRenderingContext2D,
  custom: ShipCustomization,
  eraIndex: number,
  time: number,
  isBoosting: boolean,
  slingshotActive: boolean,
  alpha = 1,
  overridePalette?: {
    hullColor: string;
    trimColor: string;
    exhaustColor: string;
    glowColor: string;
  }
) {
  const basePaint = getPaintOption(custom.paint);
  const paint: PaintOption = overridePalette
    ? {
        ...basePaint,
        hullMain: overridePalette.hullColor,
        hullDark: '#7c6438',
        hullHighlight: overridePalette.trimColor,
        trimColor: overridePalette.trimColor,
        exhaustColor: overridePalette.exhaustColor,
        accentGlow: overridePalette.trimColor,
        glowColor: overridePalette.glowColor,
      }
    : basePaint;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowBlur = slingshotActive ? 14 : isBoosting ? 11 : 7;
  ctx.shadowColor = slingshotActive ? 'rgba(242, 198, 118, 0.5)' : paint.glowColor;

  const plumeColor = slingshotActive ? '#f0c472' : paint.exhaustColor;
  const basePlumeLen = (isBoosting ? 28 : 16) + eraIndex * 3;

  // Aerodynamic bow shockwave cone during boost/slingshot
  if (isBoosting || slingshotActive) {
    ctx.save();
    ctx.strokeStyle = slingshotActive ? 'rgba(242, 198, 118, 0.5)' : 'rgba(154, 224, 250, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(10, 0, 24, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle Gen 4-5 warp stabilizer arc
  if (eraIndex >= 3) {
    ctx.save();
    ctx.strokeStyle = eraIndex === 4 ? 'rgba(206, 240, 252, 0.42)' : 'rgba(128, 208, 242, 0.3)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 7, 19, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Metallic fuselage gradient helper
  const bodyGrad = ctx.createLinearGradient(0, -16, 0, 16);
  bodyGrad.addColorStop(0, paint.hullHighlight);
  bodyGrad.addColorStop(0.45, paint.hullMain);
  bodyGrad.addColorStop(1, paint.hullDark);

  if (custom.hull === 'j20') {
    // ============================================================
    // 1. 威龙 · 歼-20 星际改装型 (Chengdu J-20 Mighty Dragon)
    // ============================================================
    // Twin vector afterburner plumes with Mach diamonds
    drawMachPlume(ctx, -18, -4.4, basePlumeLen, 3.0, plumeColor, time, true);
    drawMachPlume(ctx, -18, 4.4, basePlumeLen, 3.0, plumeColor, time, true);

    // Main stealth delta wings + cropped stealth wingtips
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, -5.5);
    ctx.lineTo(-7, -18.5);
    ctx.lineTo(-14.5, -17);
    ctx.lineTo(-13, -7.5);
    ctx.lineTo(-13, 7.5);
    ctx.lineTo(-14.5, 17);
    ctx.lineTo(-7, 18.5);
    ctx.lineTo(8, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Signature J-20 Canards (鸭式前翼!)
    ctx.fillStyle = paint.hullHighlight;
    ctx.beginPath();
    ctx.moveTo(16, -3.4);
    ctx.lineTo(9.5, -11.5);
    ctx.lineTo(6.2, -10.4);
    ctx.lineTo(9.5, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, 3.4);
    ctx.lineTo(9.5, 11.5);
    ctx.lineTo(6.2, 10.4);
    ctx.lineTo(9.5, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin canted stealth tail booms + serrated engine nozzles
    ctx.fillStyle = paint.hullDark;
    ctx.beginPath();
    ctx.moveTo(-11, -7);
    ctx.lineTo(-19, -9.5);
    ctx.lineTo(-18.5, -2.2);
    ctx.lineTo(-11, -2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-11, 7);
    ctx.lineTo(-19, 9.5);
    ctx.lineTo(-18.5, 2.2);
    ctx.lineTo(-11, 2);
    ctx.closePath();
    ctx.fill();

    // Long sculpted diamond stealth fuselage + DSI intake chines
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(29, 0); // needle-sharp radome nose
    ctx.lineTo(17, -4.2);
    ctx.lineTo(6, -6.4); // DSI diverterless intake bulge
    ctx.lineTo(-17.5, -5.8);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-17.5, 5.8);
    ctx.lineTo(6, 6.4);
    ctx.lineTo(17, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stealth panel ridge & dorsal spine line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-15, 0);
    ctx.moveTo(3, -5.5);
    ctx.lineTo(-11, -14.5);
    ctx.moveTo(3, 5.5);
    ctx.lineTo(-11, 14.5);
    ctx.stroke();

    // Gold-tinted anti-radar bubble canopy!
    ctx.shadowBlur = 0;
    const canopyGrad = ctx.createLinearGradient(8, -2.5, 19, 2.5);
    canopyGrad.addColorStop(0, '#1a273b');
    canopyGrad.addColorStop(0.5, paint.canopyColor);
    canopyGrad.addColorStop(1, '#fff1c9');
    ctx.fillStyle = canopyGrad;
    ctx.beginPath();
    ctx.ellipse(13.5, 0, 5.8, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wingtip subtle nav lights (red port / green starboard)
    ctx.fillStyle = 'rgba(240, 108, 108, 0.85)';
    ctx.beginPath();
    ctx.arc(-10.5, -17.4, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(108, 230, 176, 0.85)';
    ctx.beginPath();
    ctx.arc(-10.5, 17.4, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (custom.hull === 'xuannv') {
    // ============================================================
    // 2. 玄女 · 南天门空天战机 (Nantianmen Project Aerospace Fighter)
    // ============================================================
    drawMachPlume(ctx, -17, -7.2, basePlumeLen * 0.9, 2.6, plumeColor, time, true);
    drawMachPlume(ctx, -17, 7.2, basePlumeLen * 0.9, 2.6, plumeColor, time, true);
    drawMachPlume(ctx, -15, 0, basePlumeLen * 1.15, 3.2, paint.accentGlow, time, false);

    // Swept-forward split aerospace wings (前掠分体空天翼!)
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 1;
    // Upper forward-swept outer wing
    ctx.beginPath();
    ctx.moveTo(2, -6);
    ctx.lineTo(13, -17.5);
    ctx.lineTo(5, -19);
    ctx.lineTo(-10, -10.5);
    ctx.lineTo(-15, -14.5);
    ctx.lineTo(-17, -11.5);
    ctx.lineTo(-11, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower forward-swept outer wing
    ctx.beginPath();
    ctx.moveTo(2, 6);
    ctx.lineTo(13, 17.5);
    ctx.lineTo(5, 19);
    ctx.lineTo(-10, 10.5);
    ctx.lineTo(-15, 14.5);
    ctx.lineTo(-17, 11.5);
    ctx.lineTo(-11, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin suspended MHD engine nacelles
    ctx.fillStyle = paint.hullDark;
    ctx.fillRect(-17.5, -9.2, 11, 3.8);
    ctx.fillRect(-17.5, 5.4, 11, 3.8);
    ctx.strokeRect(-17.5, -9.2, 11, 3.8);
    ctx.strokeRect(-17.5, 5.4, 11, 3.8);

    // Sleek lifting-body central hull with split railgun nose prongs
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(28, -1.8);
    ctx.lineTo(19, -4.6);
    ctx.lineTo(4, -6.8);
    ctx.lineTo(-15, -5.2);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-15, 5.2);
    ctx.lineTo(4, 6.8);
    ctx.lineTo(19, 4.6);
    ctx.lineTo(28, 1.8);
    ctx.lineTo(22, 0.9);
    ctx.lineTo(22, -0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing electromagnetic rail energy strips along wings & spine
    ctx.strokeStyle = paint.accentGlow;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-9, 0);
    ctx.moveTo(8, -15.2);
    ctx.lineTo(-4, -9);
    ctx.moveTo(8, 15.2);
    ctx.lineTo(-4, 9);
    ctx.stroke();

    // Panoramic dark crystal cockpit
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0e1d33';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.quadraticCurveTo(12, -3.5, 5, -2.5);
    ctx.lineTo(5, 2.5);
    ctx.quadraticCurveTo(12, 3.5, 18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = paint.accentGlow;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (custom.hull === 'tiangong') {
    // ============================================================
    // 3. 天宫 · 领航星际巡洋舰 (Tiangong / Navigator-class Cruiser)
    // ============================================================
    // Triple heavy fusion thruster array
    drawMachPlume(ctx, -18, -6.5, basePlumeLen * 0.85, 2.5, plumeColor, time, false);
    drawMachPlume(ctx, -19, 0, basePlumeLen * 1.15, 3.8, plumeColor, time, true);
    drawMachPlume(ctx, -18, 6.5, basePlumeLen * 0.85, 2.5, plumeColor, time, false);

    // Wide solar / fusion radiator wing arrays with panel grid lines
    ctx.fillStyle = '#1b3556';
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 0.9;
    ctx.fillRect(-13, -19, 10, 9.5);
    ctx.strokeRect(-13, -19, 10, 9.5);
    ctx.fillRect(-13, 9.5, 10, 9.5);
    ctx.strokeRect(-13, 9.5, 10, 9.5);

    ctx.strokeStyle = 'rgba(138, 212, 255, 0.4)';
    ctx.beginPath();
    ctx.moveTo(-8, -19);
    ctx.lineTo(-8, -9.5);
    ctx.moveTo(-13, -14.2);
    ctx.lineTo(-3, -14.2);
    ctx.moveTo(-8, 9.5);
    ctx.lineTo(-8, 19);
    ctx.moveTo(-13, 14.2);
    ctx.lineTo(-3, 14.2);
    ctx.stroke();

    // Rotating Centrifugal Habitat Ring (致敬《流浪地球》领航员空间站 / 星际穿越!)
    ctx.save();
    ctx.strokeStyle = paint.hullHighlight;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(2, 0, 8.5, 14.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = paint.hullDark;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const a = time * 1.15 + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(2 + Math.cos(a) * 8.2, Math.sin(a) * 14.2);
      ctx.stroke();
    }
    // Tiny warm habitat window dots along the rotating ring
    ctx.fillStyle = '#f8e2a6';
    for (let i = 0; i < 8; i++) {
      const a = time * 1.15 + (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.arc(2 + Math.cos(a) * 8.5, Math.sin(a) * 14.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Heavy armored central spine & forward command bridge
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(19, -4.8);
    ctx.lineTo(11, -5.8);
    ctx.lineTo(-17, -7.8);
    ctx.lineTo(-19, -4.5);
    ctx.lineTo(-19, 4.5);
    ctx.lineTo(-17, 7.8);
    ctx.lineTo(11, 5.8);
    ctx.lineTo(19, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward glowing optical bridge visor & telemetry dish
    ctx.shadowBlur = 0;
    ctx.fillStyle = paint.accentGlow;
    ctx.beginPath();
    ctx.ellipse(17, 0, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c182c';
    ctx.fillRect(11.5, -2.5, 2.5, 5);
  } else {
    // ============================================================
    // 4. 苍龙 · 东方曲率战舰 (Canglong Eastern Warp Cruiser)
    // ============================================================
    drawMachPlume(ctx, -18, 0, basePlumeLen * 1.25, 3.6, plumeColor, time, true);
    drawMachPlume(ctx, -16, -8.5, basePlumeLen * 0.72, 2.0, paint.accentGlow, time, false);
    drawMachPlume(ctx, -16, 8.5, basePlumeLen * 0.72, 2.0, paint.accentGlow, time, false);

    // Sweeping sword-like outer warp fins
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(16, -3.5);
    ctx.quadraticCurveTo(2, -11, -15, -18.5);
    ctx.lineTo(-19, -12.5);
    ctx.quadraticCurveTo(-8, -7, -14, -4);
    ctx.lineTo(-14, 4);
    ctx.quadraticCurveTo(-8, 7, -19, 12.5);
    ctx.lineTo(-15, 18.5);
    ctx.quadraticCurveTo(2, 11, 16, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin forward dragon-horn energy blades + sword-core hull
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(14, -5.8);
    ctx.lineTo(-16, -6.5);
    ctx.lineTo(-19, 0);
    ctx.lineTo(-16, 6.5);
    ctx.lineTo(14, 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward crescent energy horns
    ctx.strokeStyle = paint.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(16, -5.2);
    ctx.quadraticCurveTo(24, -7.8, 27, -4.5);
    ctx.moveTo(16, 5.2);
    ctx.quadraticCurveTo(24, 7.8, 27, 4.5);
    ctx.stroke();

    // Breathing Warp Core Reactor Window in center
    const corePulse = 0.65 + 0.3 * Math.sin(time * 4.5);
    ctx.fillStyle = paint.accentGlow;
    ctx.globalAlpha = alpha * corePulse;
    ctx.beginPath();
    ctx.ellipse(2, 0, 7.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;

    // Sleek armored bridge slit
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0e1b2f';
    ctx.beginPath();
    ctx.ellipse(15.5, 0, 4.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
