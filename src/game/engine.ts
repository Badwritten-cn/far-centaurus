import { sound } from '../engine/sound';
import { getPaintOption, loadShipCustomization, ShipCustomization } from './customization';
import { commitRunRecords, loadRecords } from './records';
import {
  Asteroid,
  Beacon,
  BlackHole,
  BossEntity,
  CORRIDOR_HALF_H,
  DamageKind,
  DifficultyMode,
  ERAS,
  getWorldScale,
  HudSnapshot,
  Stardust,
  TOTAL_DISTANCE_PX,
  TOTAL_LIGHT_YEARS,
  WorldState,
  Wormhole,
  ZONES,
} from './types';
import { createDefaultMods, rollUpgradeChoices, UPGRADE_POOL } from './upgrades';

const GHOST_NAMES = ['Renfrew I · 500年船', 'Pelham II · 180年舰', 'Blake III · 60年舰', 'Endicott IV · 12年舰'];

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
  touchBoost: boolean;
  pointerActive: boolean;
  pointerScreenX: number;
  pointerScreenY: number;
  mouseBoostDown: boolean;
  touchDragPendingY: number;
  touchDragPendingX: number;
}

function getZoneIndex(progress: number): number {
  if (progress >= ZONES[2].startPct) return 2;
  if (progress >= ZONES[1].startPct) return 1;
  return 0;
}

function getComboMult(comboCount: number): number {
  return Number(Math.min(3.0, 1 + Math.floor(comboCount / 4) * 0.2).toFixed(1));
}

function scoreMult(w: WorldState): number {
  const diffM = w.difficulty === 'hardcore' ? 1.5 : 1.0;
  const loopM = 1 + (w.loopNumber - 1) * 0.35;
  return diffM * loopM * w.legacyMult * getComboMult(w.comboCount);
}

function bumpCombo(w: WorldState, amount = 1) {
  w.comboCount += amount;
  w.maxCombo = Math.max(w.maxCombo, w.comboCount);
  w.comboTimer = 4.6;
}

function makeAsteroidVertices(radius: number): { a: number; r: number }[] {
  const count = 8 + Math.floor(Math.random() * 4);
  const verts: { a: number; r: number }[] = [];
  for (let i = 0; i < count; i++) {
    verts.push({
      a: (i / count) * Math.PI * 2,
      r: radius * (0.74 + Math.random() * 0.34),
    });
  }
  return verts;
}

function createBosses(difficulty: DifficultyMode, loopNumber: number): BossEntity[] {
  const mult = (difficulty === 'hardcore' ? 1.38 : 1) * (1 + (loopNumber - 1) * 0.55);
  return [
    {
      id: 9001 + loopNumber * 10,
      tier: 1,
      name: '奇点巨岩守卫',
      subtitle: '先击碎外圈旋转晶盾，再击穿奇点核心',
      triggerX: TOTAL_DISTANCE_PX * 0.5,
      x: TOTAL_DISTANCE_PX * 0.5 + 480,
      y: 0,
      radius: 48,
      hp: Math.round(85 * mult),
      maxHp: Math.round(85 * mult),
      enraged: false,
      active: false,
      defeated: false,
      attackTimer: 1.4,
      phaseAngle: 0,
      hitFlash: 0,
      shields: Array.from({ length: 6 }, (_, i) => ({
        angle: (i / 6) * Math.PI * 2,
        dist: 88,
        hp: Math.round(7 * mult),
        alive: true,
      })),
    },
    {
      id: 9002 + loopNumber * 10,
      tier: 2,
      name: '双星引力风暴核',
      subtitle: '二阶段狂暴首领 · 击破即可迈入半人马座',
      triggerX: TOTAL_DISTANCE_PX * 0.86,
      x: TOTAL_DISTANCE_PX * 0.86 + 500,
      y: 0,
      radius: 56,
      hp: Math.round(165 * mult),
      maxHp: Math.round(165 * mult),
      enraged: false,
      active: false,
      defeated: false,
      attackTimer: 1.15,
      phaseAngle: 0,
      hitFlash: 0,
      shields: Array.from({ length: 8 }, (_, i) => ({
        angle: (i / 8) * Math.PI * 2,
        dist: 100,
        hp: Math.round(10 * mult),
        alive: true,
      })),
    },
  ];
}

function populateCourse(difficulty: DifficultyMode, loopNumber: number) {
  const asteroids: Asteroid[] = [];
  const blackHoles: BlackHole[] = [];
  const wormholes: Wormhole[] = [];
  const beacons: Beacon[] = [];
  const stardust: Stardust[] = [];
  const bosses = createBosses(difficulty, loopNumber);
  let id = 100 + loopNumber * 10000;

  for (let x = 2200; x < TOTAL_DISTANCE_PX - 2100; x += 2600) {
    const nearBoss = bosses.some((b) => Math.abs(b.triggerX - x) < 1200);
    if (nearBoss) continue;
    const jitterX = x + (Math.random() - 0.5) * 380;
    const y = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.12);
    blackHoles.push({
      id: id++,
      x: jitterX,
      y,
      coreRadius: 26,
      ringRadius: 108,
      gravityRadius: 248,
      pullStrength: 54000,
      charge: 0,
      triggered: false,
      spin: Math.random() * Math.PI * 2,
    });

    const side = y > 0 ? -1 : 1;
    for (let k = -2; k <= 2; k++) {
      const ang = (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + k * 0.32;
      stardust.push({
        id: id++,
        x: jitterX + Math.cos(ang) * 108,
        y: y + Math.sin(ang) * 108,
        collected: false,
        phase: Math.random() * Math.PI * 2,
        isHeal: false,
      });
    }
  }

  for (let x = 3500; x < TOTAL_DISTANCE_PX - 4400; x += 4100) {
    const nearBoss = bosses.some((b) => Math.abs(b.triggerX - x) < 1400 || Math.abs(b.triggerX - (x + 850)) < 1000);
    if (nearBoss) continue;
    const wy = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.18);
    wormholes.push({
      id: id++,
      x,
      y: wy,
      jumpPx: 760,
      radius: 34,
      used: false,
      spin: 0,
    });
  }

  for (let x = 1500; x < TOTAL_DISTANCE_PX - 2500; x += 2850) {
    const nearBoss = bosses.some((b) => Math.abs(b.triggerX - x) < 900);
    if (nearBoss) continue;
    const bx = x + (Math.random() - 0.5) * 240;
    const by = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.2);
    beacons.push({
      id: id++,
      x: bx,
      y: by,
      lit: false,
      litByEra: -1,
      resonanceUsed: false,
      radius: 34,
    });
  }

  const stepX = difficulty === 'hardcore' ? 124 : 150;
  for (let x = 900; x < TOTAL_DISTANCE_PX - 1300; x += stepX) {
    const progress = x / TOTAL_DISTANCE_PX;
    const nearBoss = bosses.some((b) => Math.abs(b.triggerX - x) < 750);
    if (nearBoss) continue;
    const spawnCount = Math.random() < (difficulty === 'hardcore' ? 0.5 : 0.34) + progress * 0.42 ? 2 : 1;
    for (let c = 0; c < spawnCount; c++) {
      const ax = x + (Math.random() - 0.5) * 95;
      const ay = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.84);
      const blocked =
        blackHoles.some((bh) => Math.hypot(bh.x - ax, bh.y - ay) < bh.ringRadius + 52) ||
        beacons.some((b) => Math.hypot(b.x - ax, b.y - ay) < 85) ||
        wormholes.some((wh) => Math.hypot(wh.x - ax, wh.y - ay) < 95);
      if (blocked) continue;

      const radius = 16 + Math.random() * 24;
      const rockHp = Math.max(1, Math.round((radius / 11) * (1 + progress * 1.1) * (1 + (loopNumber - 1) * 0.35)));
      asteroids.push({
        id: id++,
        x: ax,
        y: ay,
        vx: -(16 + Math.random() * 38 + progress * 25),
        vy: (Math.random() - 0.5) * (24 + progress * 22),
        radius,
        hp: rockHp,
        maxHp: rockHp,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.6,
        vertices: makeAsteroidVertices(radius),
        destroyed: false,
        inDarkFog: progress > 0.28,
        hitFlash: 0,
      });
    }
  }

  for (let x = 950; x < TOTAL_DISTANCE_PX - 1300; x += 640) {
    const baseY = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.32);
    const isHealBand = x % 3200 < 640;
    for (let j = 0; j < 4; j++) {
      const sx = x + j * 44;
      const sy = baseY + Math.sin(j * 0.8) * 26;
      const nearBH = blackHoles.some((bh) => Math.hypot(bh.x - sx, bh.y - sy) < bh.coreRadius + 30);
      if (nearBH) continue;
      stardust.push({
        id: id++,
        x: sx,
        y: sy,
        collected: false,
        phase: j * 0.7,
        isHeal: isHealBand && j === 2,
      });
    }
  }

  return { asteroids, blackHoles, wormholes, beacons, stardust, bosses };
}

export function createWorld(
  phase: WorldState['phase'] = 'title',
  difficulty: DifficultyMode = 'standard',
  shipCustom: ShipCustomization = loadShipCustomization()
): WorldState {
  const course = populateCourse(difficulty, 1);
  const recs = loadRecords();
  return {
    phase,
    difficulty,
    loopNumber: 1,
    autoFire: true,
    shipCustom,
    mods: createDefaultMods(),
    pickedUpgrades: [],
    draftKind: 'sleep',
    draftTitle: '',
    draftSubtitle: '',
    draftChoices: [],
    player: {
      x: 160,
      y: 0,
      targetY: null,
      vx: ERAS[0].baseSpeed,
      vy: 0,
      smoothVy: 0,
      angle: 0,
      hp: difficulty === 'hardcore' ? 3 : 4,
      maxHp: difficulty === 'hardcore' ? 3 : 4,
      shield: 0,
      boostEnergy: 100,
      isBoosting: false,
      slingshotBoostTimer: 0,
      invulnTimer: 0,
      damageTintTimer: 0,
      damageTintColor: 'rgba(235, 132, 92, 0.35)',
      eraIndex: 0,
      sleepCooldown: 1.5,
      fireCooldown: 0.2,
      ghostAssistTimer: 0,
      trail: [],
    },
    ghosts: [],
    npcTraffic: [],
    projectiles: [],
    enemyOrbs: [],
    ...course,
    solarFlares: [],
    particles: [],
    debris: [],
    shockwaves: [],
    floatingTexts: [],
    litSectors: [{ x: 0, radius: 1350 }],
    worldYear: 2050,
    lifeLeft: 80,
    score: 0,
    bestScore: recs.bestScore,
    comboCount: 0,
    maxCombo: 0,
    comboTimer: 0,
    legacyMult: 1.0,
    slingshotCount: 0,
    overtakeCount: 0,
    beaconsLit: 0,
    smashedCount: 0,
    bossesDefeated: 0,
    wormholesUsed: 0,
    flareSpawnTimer: 5.5,
    npcSpawnTimer: 2.0,
    lastZoneIndex: 0,
    cameraX: 0,
    cameraY: 0,
    shake: 0,
    hitstop: 0,
    cryoFlash: 0,
    warpFlash: 0,
    bannerText: null,
    bannerTimer: 0,
    nextId: 60000,
    time: 0,
    recordSaved: false,
  };
}

function addParticles(
  w: WorldState,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  sizeMin = 1.6,
  sizeMax = 4.2,
  life = 0.52
) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speedMin + Math.random() * (speedMax - speedMin);
    w.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life,
      maxLife: life,
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color,
    });
  }
}

function spawnDebris(
  w: WorldState,
  x: number,
  y: number,
  count: number,
  kind: 'rock' | 'crystal',
  baseVx = 0,
  baseVy = 0
) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 55 + Math.random() * 145;
    w.debris.push({
      x,
      y,
      vx: baseVx * 0.35 + Math.cos(a) * sp,
      vy: baseVy * 0.35 + Math.sin(a) * sp,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 6,
      size: kind === 'crystal' ? 4.5 + Math.random() * 4 : 4 + Math.random() * 6,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      fill: kind === 'crystal' ? 'rgba(242, 198, 118, 0.78)' : '#324461',
      stroke: kind === 'crystal' ? 'rgba(255, 240, 200, 0.85)' : 'rgba(164, 194, 232, 0.45)',
      kind,
    });
  }
}

function addFloatingText(
  w: WorldState,
  x: number,
  y: number,
  text: string,
  color: string,
  subtext?: string,
  scale = 1
) {
  w.floatingTexts.push({
    id: w.nextId++,
    x,
    y,
    vy: -42,
    text,
    subtext,
    color,
    life: 1.5,
    maxLife: 1.5,
    scale,
  });
}

function isBossShielded(boss: BossEntity): boolean {
  const aliveCount = boss.shields.filter((s) => s.alive).length;
  return aliveCount >= (boss.tier === 2 ? 4 : 3);
}

function firePlayerWeapons(w: WorldState) {
  const p = w.player;
  const era = ERAS[p.eraIndex];
  const assistBoost = p.ghostAssistTimer > 0 ? 1.25 : 1.0;
  const dmg = era.bulletDamage * w.mods.damageMult * assistBoost;
  const baseVx = p.vx + 720;

  const spawnShot = (ox: number, oy: number, vy: number, pierce = 1, homing = false, color = era.trailColor) => {
    w.projectiles.push({
      id: w.nextId++,
      x: p.x + ox,
      y: p.y + oy,
      vx: baseVx,
      vy,
      damage: dmg,
      pierce,
      radius: p.eraIndex >= 3 ? 6 : 4.5,
      color,
      life: 1.25,
      homing,
    });
  };

  if (p.eraIndex === 0) {
    spawnShot(20, 0, 0, 1);
  } else if (p.eraIndex === 1) {
    spawnShot(18, -8, -14, 1);
    spawnShot(18, 8, 14, 1);
  } else if (p.eraIndex === 2) {
    spawnShot(20, 0, 0, 1);
    spawnShot(14, -12, -110, 1);
    spawnShot(14, 12, 110, 1);
  } else if (p.eraIndex === 3) {
    spawnShot(24, -6, 0, 3, false, '#72e4ff');
    spawnShot(24, 6, 0, 3, false, '#72e4ff');
  } else {
    spawnShot(26, 0, 0, 3, false, '#ffffff');
    spawnShot(18, -14, -95, 2, true, '#aef6ff');
    spawnShot(18, 14, 95, 2, true, '#aef6ff');
    spawnShot(12, -20, -195, 1, false, '#72e4ff');
    spawnShot(12, 20, 195, 1, false, '#72e4ff');
  }

  for (let d = 0; d < w.mods.droneCount; d++) {
    const side = d % 2 === 0 ? -1 : 1;
    const distY = side * (34 + Math.floor(d / 2) * 18);
    spawnShot(6, distY, side * 25, 1, true, '#8ad4ff');
  }

  sound.playShot(p.eraIndex);
}

export function pickUpgradeCard(w: WorldState, cardId: string): boolean {
  if (w.phase !== 'draft') return false;
  const view = w.draftChoices.find((c) => c.id === cardId);
  const spec = UPGRADE_POOL.find((u) => u.id === cardId);
  if (!view || !spec) return false;

  const existing = w.pickedUpgrades.find((u) => u.id === spec.id);
  const nextLevel = existing ? Math.min(spec.maxLevel, existing.stacks + 1) : 1;
  spec.apply(w.mods, w, nextLevel);

  if (existing) {
    existing.stacks = nextLevel;
  } else {
    w.pickedUpgrades.push({ id: spec.id, name: spec.name, color: spec.color, stacks: 1 });
  }

  w.draftChoices = [];
  w.phase = 'playing';
  w.player.invulnTimer = Math.max(w.player.invulnTimer, 1.8);
  addFloatingText(
    w,
    w.player.x + 50,
    w.player.y - 44,
    `${spec.name} Lv.${nextLevel}`,
    spec.color,
    spec.tag,
    1.12
  );
  sound.playUpgradeSelect();
  return true;
}

export function triggerBigSleep(w: WorldState): boolean {
  const p = w.player;
  if (w.phase !== 'playing') return false;
  if (p.eraIndex >= ERAS.length - 1) return false;
  if (p.sleepCooldown > 0) return false;
  const lifeCost = Math.max(6, 16 - w.mods.sleepLifeSave);
  if (w.lifeLeft < lifeCost) return false;

  const oldEra = ERAS[p.eraIndex];
  const nextEraIndex = p.eraIndex + 1;
  const newEra = ERAS[nextEraIndex];

  const ghostX = p.x;
  const ghostY = p.y;
  w.ghosts.push({
    id: w.nextId++,
    crewName: GHOST_NAMES[p.eraIndex] || `先驱残影 #${w.ghosts.length + 1}`,
    eraIndex: p.eraIndex,
    x: ghostX,
    y: ghostY,
    speed: oldEra.baseSpeed * 0.56,
    launchedYear: Math.round(w.worldYear),
    overtaken: false,
    trail: [...p.trail.slice(-28)],
  });

  w.worldYear += newEra.yearJump;
  w.lifeLeft = Math.max(0, w.lifeLeft - lifeCost);

  p.eraIndex = nextEraIndex;
  p.x = Math.max(180, ghostX - 360);
  p.y = ghostY + (ghostY > 0 ? -56 : 56);
  p.targetY = p.y;
  w.cameraX = Math.max(0, p.x - 220);
  p.vx = newEra.baseSpeed * 1.32;
  p.vy = 0;
  p.smoothVy = 0;
  p.hp = Math.min(p.maxHp, p.hp + 1);
  p.boostEnergy = 100;
  p.invulnTimer = 2.2;
  p.slingshotBoostTimer = 1.0;
  p.sleepCooldown = 4.2;
  p.trail = [];

  w.cryoFlash = 0.7;
  w.shake = 4.5;
  w.bannerText = `大睡 ${newEra.yearJump} 年醒来 · ${newEra.name}（主炮：${newEra.weaponName}）`;
  w.bannerTimer = 3.2;

  w.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 14,
    maxRadius: 210,
    color: newEra.trailColor,
    alpha: 0.58,
    lineWidth: 2,
  });
  addParticles(w, p.x, p.y, 18, newEra.trailColor, 70, 240, 1.8, 3.6, 0.6);

  w.draftKind = 'sleep';
  w.draftTitle = `大睡 +${newEra.yearJump} 年技术跃迁`;
  w.draftSubtitle = `点击或按 1-3 装载，换乘「${newEra.shortName}」`;
  w.draftChoices = rollUpgradeChoices(w);
  w.phase = 'draft';

  sound.playBigSleep();
  return true;
}

function finalizeRun(w: WorldState, arrived: boolean) {
  if (w.recordSaved) return;
  w.recordSaved = true;
  const recs = commitRunRecords({
    score: w.score,
    maxCombo: w.maxCombo,
    endlessLoop: w.difficulty === 'endless' ? w.loopNumber : 0,
    arrived,
    arrivalYear: arrived ? w.worldYear : undefined,
    bossesDefeated: w.bossesDefeated,
    chipIds: w.pickedUpgrades.map((u) => u.id),
  });
  w.bestScore = recs.bestScore;
}

function advanceEndlessLoop(w: WorldState) {
  w.loopNumber += 1;
  const bonus = Math.round(1600 * scoreMult(w));
  w.score += bonus;
  const recs = commitRunRecords({
    score: w.score,
    maxCombo: w.maxCombo,
    endlessLoop: w.loopNumber,
    arrived: false,
    bossesDefeated: w.bossesDefeated,
    chipIds: w.pickedUpgrades.map((u) => u.id),
  });
  w.bestScore = recs.bestScore;

  const nextCourse = populateCourse(w.difficulty, w.loopNumber);
  w.asteroids = nextCourse.asteroids;
  w.blackHoles = nextCourse.blackHoles;
  w.wormholes = nextCourse.wormholes;
  w.beacons = nextCourse.beacons;
  w.stardust = nextCourse.stardust;
  w.bosses = nextCourse.bosses;
  w.projectiles = [];
  w.enemyOrbs = [];
  w.solarFlares = [];
  w.ghosts = [];
  w.litSectors = [{ x: 0, radius: 1350 }];

  w.player.x = 180;
  w.player.y = 0;
  w.player.targetY = null;
  w.player.smoothVy = 0;
  w.player.hp = Math.min(w.player.maxHp, w.player.hp + 2);
  w.player.invulnTimer = 2.5;
  w.player.trail = [];
  w.cameraX = 0;
  w.lastZoneIndex = 0;
  w.bannerText = `穿越半人马座！进入银河循环 #${w.loopNumber}（+${bonus} 分）`;
  w.bannerTimer = 3.8;
  sound.playArrivalFanfare();
}

export function stepWorld(
  w: WorldState,
  dtRaw: number,
  input: InputState,
  viewportW: number,
  viewportH: number
) {
  const dt = Math.min(dtRaw, 0.05);
  if (w.phase === 'paused') return;

  w.time += dt;

  if (w.phase === 'draft') {
    w.cryoFlash = Math.max(0.18, w.cryoFlash - dt * 0.8);
    return;
  }

  if (w.hitstop > 0) {
    w.hitstop = Math.max(0, w.hitstop - dt);
    w.shake = Math.max(0, w.shake - dt * 18);
    return;
  }

  w.shake = Math.max(0, w.shake - dt * 28);
  w.cryoFlash = Math.max(0, w.cryoFlash - dt * 1.45);
  w.warpFlash = Math.max(0, w.warpFlash - dt * 1.9);
  if (w.bannerTimer > 0) {
    w.bannerTimer -= dt;
    if (w.bannerTimer <= 0) w.bannerText = null;
  }
  if (w.comboTimer > 0) {
    w.comboTimer -= dt;
    if (w.comboTimer <= 0) w.comboCount = 0;
  }

  const scale = getWorldScale(viewportW, viewportH);
  const lvW = viewportW / scale;
  const lvH = viewportH / scale;
  const isCompactPortrait = viewportW < 640;

  if (w.phase === 'title') {
    w.player.y = Math.sin(w.time * 1.6) * 26;
    w.player.angle = Math.cos(w.time * 1.6) * 0.06;
    w.cameraX = w.player.x - lvW * (isCompactPortrait ? 0.2 : 0.25);
    w.cameraY = 0;
    return;
  }

  if (w.phase === 'arrived') {
    w.player.x += 110 * dt;
    w.player.y *= 1 - dt * 2.5;
    w.player.angle *= 1 - dt * 3;
    w.cameraX += (TOTAL_DISTANCE_PX - lvW * 0.42 - w.cameraX) * Math.min(1, dt * 2.5);
    w.cameraY += (0 - w.cameraY) * Math.min(1, dt * 3);
    updateParticlesAndFX(w, dt);
    return;
  }

  if (w.phase === 'destroyed') {
    updateParticlesAndFX(w, dt);
    return;
  }

  const p = w.player;
  const era = ERAS[p.eraIndex];
  const progress = Math.max(0, Math.min(1, p.x / TOTAL_DISTANCE_PX));
  const zoneIdx = getZoneIndex(progress);

  if (zoneIdx > w.lastZoneIndex) {
    w.lastZoneIndex = zoneIdx;
    w.bannerText = `${ZONES[zoneIdx].name} · ${ZONES[zoneIdx].subtitle}`;
    w.bannerTimer = 3.2;
    sound.playBeacon();
  }

  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.damageTintTimer = Math.max(0, p.damageTintTimer - dt);
  p.slingshotBoostTimer = Math.max(0, p.slingshotBoostTimer - dt);
  p.sleepCooldown = Math.max(0, p.sleepCooldown - dt);
  p.ghostAssistTimer = Math.max(0, p.ghostAssistTimer - dt);
  if (w.mods.shieldRegenRate > 0 && p.shield < 1) {
    p.shield = Math.min(1, p.shield + w.mods.shieldRegenRate * dt);
  }

  w.worldYear += dt * (p.eraIndex === 0 ? 1.8 : p.eraIndex === 1 ? 0.9 : 0.3);
  w.lifeLeft = Math.max(0, w.lifeLeft - dt * 0.22);

  // Check active Boss
  let activeBoss: BossEntity | null = null;
  for (const b of w.bosses) {
    if (!b.defeated && !b.active && p.x >= b.triggerX - 280) {
      b.active = true;
      b.x = p.x + Math.min(480, lvW * 0.54);
      w.solarFlares = []; // clear stray flares on boss entrance
      w.bannerText = `首领来袭：${b.name} · ${b.subtitle}`;
      w.bannerTimer = 3.6;
      w.shake = 11;
      sound.playBigSleep();
    }
    if (b.active && !b.defeated) {
      activeBoss = b;
      break;
    }
  }

  // Steering & Boost — critically-damped zero-jitter target tracking for BOTH PC & Mobile!
  const keyMoveY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const keyMoveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  // Hysteresis prevents rapid on/off boost chattering when holding click/Shift at low energy!
  const boostHeld = input.boost || input.mouseBoostDown || input.touchBoost;
  const wantsBoost = boostHeld && (p.isBoosting ? p.boostEnergy > 1 : p.boostEnergy >= 18);
  p.isBoosting = wantsBoost;
  if (p.isBoosting) {
    p.boostEnergy = Math.max(0, p.boostEnergy - dt * 36 * w.mods.boostDrainMult);
  } else {
    const regenRate = w.lifeLeft <= 0 ? 7 : 14;
    p.boostEnergy = Math.min(100, p.boostEnergy + dt * regenRate);
  }

  const slingshotMult = p.slingshotBoostTimer > 0 ? 1.65 : 1.0;
  const bossSpeedCap = activeBoss ? Math.min(330, era.baseSpeed) : era.baseSpeed;
  const touchXImpulse = Math.max(-110, Math.min(110, input.touchDragPendingX * 5.5));
  const targetSpeedX =
    (bossSpeedCap +
      (p.isBoosting ? era.boostBonus * (activeBoss ? 0.42 : 1) : 0) +
      keyMoveX * 135 +
      touchXImpulse) *
    slingshotMult;

  p.vx += (targetSpeedX - p.vx) * (1 - Math.exp(-6.5 * dt));

  const camYFactor = lvH < 900 ? 0.34 : 0.2;
  const prevY = p.y;

  // Touch relative drag ONLY updates p.targetY (never mutates p.y directly & never double-integrates!)
  if (Math.abs(input.touchDragPendingY) > 0.001) {
    const baseY = p.targetY ?? p.y;
    const deltaWorldY = (input.touchDragPendingY / scale) * 1.15;
    p.targetY = Math.max(-CORRIDOR_HALF_H, Math.min(CORRIDOR_HALF_H, baseY + deltaWorldY));
    input.touchDragPendingY = 0;
  }
  input.touchDragPendingX *= Math.exp(-14 * dt);

  if (keyMoveY !== 0) {
    // Keyboard steering takes clean control
    p.targetY = null;
    const targetVy = keyMoveY * (350 + p.eraIndex * 34);
    p.vy += (targetVy - p.vy) * (1 - Math.exp(-11 * dt));
  } else if (input.pointerActive) {
    // PC mouse: solve exact algebraic fixed point of cameraY = p.y * camYFactor
    // so pointer screen Y maps 1:1 to a steady world Y with ZERO camera feedback oscillation!
    const screenOffsetY = (input.pointerScreenY - viewportH * 0.5) / scale;
    const steadyWorldY = screenOffsetY / (1 - camYFactor);
    p.targetY = Math.max(-CORRIDOR_HALF_H, Math.min(CORRIDOR_HALF_H, steadyWorldY));
  } else if (p.targetY === null) {
    p.vy *= Math.exp(-7 * dt);
  }

  if (w.autoFire) {
    p.fireCooldown -= dt;
    if (p.fireCooldown <= 0) {
      p.fireCooldown = era.fireInterval / w.mods.fireRateMult;
      firePlayerWeapons(w);
    }
  }

  // Black hole gravity & slingshot (Gen 5 does NOT ignore black hole event horizon!)
  for (const bh of w.blackHoles) {
    bh.spin += dt * 1.4;
    const dx = bh.x - p.x;
    const dy = bh.y - p.y;
    const dist = Math.hypot(dx, dy);

    if (dist < bh.gravityRadius && dist > 1) {
      const pull = (bh.pullStrength / Math.max(dist * dist, 2400)) * dt;
      p.vx += (dx / dist) * pull * 0.5;
      const pullY = (dy / dist) * pull * 1.15;
      if (p.targetY !== null) {
        p.targetY = Math.max(-CORRIDOR_HALF_H, Math.min(CORRIDOR_HALF_H, p.targetY + pullY * 0.14));
      } else {
        p.vy += pullY;
      }

      if (dist < bh.coreRadius + 8 && p.invulnTimer <= 0) {
        damagePlayer(w, '吸入黑洞视界！', 'blackhole');
        const ejectDir = p.y >= bh.y ? 1 : -1;
        p.vy = ejectDir * 280;
        if (p.targetY !== null) {
          p.targetY = Math.max(-CORRIDOR_HALF_H, Math.min(CORRIDOR_HALF_H, bh.y + ejectDir * (bh.coreRadius + 90)));
        }
        p.vx = era.baseSpeed * 1.25;
      } else if (dist > bh.coreRadius + 10 && dist < bh.ringRadius + 38) {
        if (!bh.triggered) {
          bh.charge = Math.min(1, bh.charge + dt * 2.6);
          if (Math.random() < 0.45) {
            addParticles(w, p.x, p.y, 1, '#e8c27a', 18, 70, 1.4, 2.4, 0.35);
          }
          if (bh.charge >= 0.46) {
            bh.triggered = true;
            p.slingshotBoostTimer = 2.1 + w.mods.slingshotDurationBonus;
            p.boostEnergy = Math.min(100, p.boostEnergy + 45);
            p.vx = Math.max(p.vx, era.baseSpeed * 1.95);
            w.slingshotCount += 1;
            bumpCombo(w, 3);
            const pioneerBonus = p.eraIndex <= 2;
            if (pioneerBonus) {
              w.legacyMult = Number((w.legacyMult + 0.15).toFixed(2));
            }
            const pts = Math.round((340 + p.eraIndex * 60) * scoreMult(w));
            w.score += pts;
            w.shake = 4.2;
            w.hitstop = 0.03;
            w.shockwaves.push({
              x: bh.x,
              y: bh.y,
              radius: bh.ringRadius * 0.75,
              maxRadius: Math.max(bh.gravityRadius * 1.25, w.mods.slingshotClearRadius),
              color: '#e8c27a',
              alpha: 0.62,
              lineWidth: 2,
            });
            if (w.mods.slingshotClearRadius > 0) {
              const r = w.mods.slingshotClearRadius;
              for (const a of w.asteroids) {
                if (!a.destroyed && Math.hypot(a.x - p.x, a.y - p.y) < r) {
                  a.destroyed = true;
                  w.smashedCount += 1;
                  spawnDebris(w, a.x, a.y, 4, 'rock', p.vx * 0.3, 0);
                }
              }
              w.enemyOrbs = w.enemyOrbs.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) > r);
            }
            addParticles(w, p.x, p.y, 16, '#f0cc82', 80, 240, 1.8, 3.6, 0.55);
            addFloatingText(
              w,
              p.x + 20,
              p.y - 34,
              `引力弹弓 SLINGSHOT! +${pts}`,
              '#ffd885',
              pioneerBonus ? `先驱借力！总分倍率永久 +0.15×` : '曲率借力加速 ×1.65',
              1.12
            );
            sound.playSlingshot();
          }
        }
      }
    }
  }

  // Wormholes
  for (const wh of w.wormholes) {
    wh.spin += dt * 2.8;
    if (!wh.used && Math.hypot(wh.x - p.x, wh.y - p.y) < wh.radius + 24) {
      wh.used = true;
      w.wormholesUsed += 1;
      bumpCombo(w, 3);
      const jump = wh.jumpPx + w.mods.wormholeBonusPx;
      const pts = Math.round(300 * scoreMult(w));
      w.score += pts;
      w.shockwaves.push({ x: wh.x, y: wh.y, radius: 14, maxRadius: 210, color: '#b794f4', alpha: 0.62, lineWidth: 2, dashed: true });
      p.x = Math.min(TOTAL_DISTANCE_PX - 600, p.x + jump);
      p.invulnTimer = Math.max(p.invulnTimer, 1.5);
      p.slingshotBoostTimer = Math.max(p.slingshotBoostTimer, 1.3);
      w.warpFlash = 0.45;
      w.shake = 4.5;
      w.cameraX = p.x - lvW * (isCompactPortrait ? 0.2 : 0.25);
      w.shockwaves.push({ x: p.x, y: p.y, radius: 16, maxRadius: 220, color: '#8ad4ff', alpha: 0.65, lineWidth: 2 });
      addParticles(w, p.x, p.y, 18, '#c49bff', 70, 260, 1.8, 3.6, 0.55);
      addFloatingText(w, p.x + 20, p.y - 34, `虫洞空间跃迁! +${pts}`, '#d2b2ff', '瞬间跨越亚空间', 1.15);
      sound.playWormhole();
    }
  }

  // Integrate horizontal & vertical position with critically-damped smoothing (ZERO jitter!)
  p.x += p.vx * dt;
  if (p.targetY !== null) {
    const diff = p.targetY - p.y;
    if (Math.abs(diff) < 0.35) {
      p.y = p.targetY;
    } else {
      const followRate = 1 - Math.exp(-12.5 * dt);
      const maxStep = (540 + p.eraIndex * 45) * dt;
      const step = Math.max(-maxStep, Math.min(maxStep, diff * followRate));
      p.y += step;
    }
    p.vy = (p.y - prevY) / Math.max(dt, 0.008);
  } else {
    p.y += p.vy * dt;
  }

  if (p.y < -CORRIDOR_HALF_H) {
    p.y = -CORRIDOR_HALF_H;
    p.vy = Math.max(0, p.vy * -0.15);
  } else if (p.y > CORRIDOR_HALF_H) {
    p.y = CORRIDOR_HALF_H;
    p.vy = Math.min(0, p.vy * -0.15);
  }

  // Low-pass filtered velocity & banking angle so the ship glides like silk with zero nose wag!
  p.smoothVy += (p.vy - p.smoothVy) * (1 - Math.exp(-10 * dt));
  const rawAngle = Math.atan2(p.smoothVy, Math.max(260, p.vx)) * 0.58;
  const clampedAngle = Math.max(-0.36, Math.min(0.36, rawAngle));
  p.angle += (clampedAngle - p.angle) * (1 - Math.exp(-11 * dt));

  p.trail.push({ x: p.x - Math.cos(p.angle) * 16, y: p.y - Math.sin(p.angle) * 16 });
  if (p.trail.length > (p.eraIndex >= 3 ? 34 : 22)) p.trail.shift();

  const paint = getPaintOption(w.shipCustom.paint);
  if (Math.random() < (p.isBoosting || p.slingshotBoostTimer > 0 ? 0.65 : 0.3)) {
    w.particles.push({
      x: p.x - Math.cos(p.angle) * 18,
      y: p.y - Math.sin(p.angle) * 18 + (Math.random() - 0.5) * 6,
      vx: -p.vx * 0.32 + (Math.random() - 0.5) * 32,
      vy: -p.vy * 0.22 + (Math.random() - 0.5) * 32,
      life: 0.32,
      maxLife: 0.32,
      size: p.isBoosting || p.slingshotBoostTimer > 0 ? 2.6 : 1.8,
      color: p.slingshotBoostTimer > 0 ? '#e8c27a' : paint.exhaustColor,
    });
  }

  w.score += p.vx * dt * 0.04 * scoreMult(w);

  // Solar Flares in Zone 2 & 3 (stop spawning near 4.37 LY finale!)
  if (zoneIdx >= 1 && !activeBoss && progress < 0.94) {
    w.flareSpawnTimer -= dt;
    if (w.flareSpawnTimer <= 0) {
      w.flareSpawnTimer = Math.max(3.2, (zoneIdx === 2 ? 4.4 : 6.0) - (w.difficulty === 'hardcore' ? 1.1 : 0));
      const flareY = Math.max(-CORRIDOR_HALF_H + 55, Math.min(CORRIDOR_HALF_H - 55, p.y + (Math.random() - 0.5) * 220));
      w.solarFlares.push({
        id: w.nextId++,
        y: flareY,
        height: 46,
        warnTimer: 1.25,
        activeTimer: 0.65,
        done: false,
      });
    }
  }

  for (let i = w.solarFlares.length - 1; i >= 0; i--) {
    const fl = w.solarFlares[i];
    if (fl.warnTimer > 0) {
      fl.warnTimer -= dt;
    } else if (fl.activeTimer > 0) {
      fl.activeTimer -= dt;
      // Gen 5 must STILL dodge or shield solar flares!
      if (Math.abs(p.y - fl.y) < fl.height * 0.52 && p.invulnTimer <= 0) {
        damagePlayer(w, '太阳耀斑灼伤！', 'flare');
      }
    } else {
      w.solarFlares.splice(i, 1);
    }
  }

  // Zone 3 NPC FTL traffic
  if (zoneIdx === 2) {
    w.npcSpawnTimer -= dt;
    if (w.npcSpawnTimer <= 0) {
      w.npcSpawnTimer = 1.6 + Math.random() * 2.0;
      w.npcTraffic.push({
        id: w.nextId++,
        x: w.cameraX - 200,
        y: (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.8),
        speed: 1750 + Math.random() * 900,
        length: 140 + Math.random() * 140,
        alpha: 0.35 + Math.random() * 0.4,
      });
    }
  }
  for (let i = w.npcTraffic.length - 1; i >= 0; i--) {
    const n = w.npcTraffic[i];
    n.x += n.speed * dt;
    if (n.x > w.cameraX + lvW + 400) w.npcTraffic.splice(i, 1);
  }

  // Pioneer Ghosts & Silver Flash Overtake
  for (const g of w.ghosts) {
    g.x += g.speed * dt;
    g.y += Math.sin(w.time * 1.4 + g.id) * 16 * dt;
    g.trail.push({ x: g.x - 10, y: g.y });
    if (g.trail.length > 42) g.trail.shift();

    if (!g.overtaken && p.x > g.x + 12) {
      g.overtaken = true;
      w.overtakeCount += 1;
      bumpCombo(w, 4);
      const yearsApart = Math.max(20, Math.round(w.worldYear - g.launchedYear));
      const pts = Math.round((560 + w.beaconsLit * 85) * scoreMult(w));
      w.score += pts;
      w.hitstop = 0.045;
      w.warpFlash = 0.42;
      w.shake = 5.5;
      p.slingshotBoostTimer = Math.max(p.slingshotBoostTimer, 1.4);
      p.ghostAssistTimer = 14.0;
      if (w.mods.overtakeNovaLevel > 0) {
        p.shield = 1;
        const spreadCount = 2 + w.mods.overtakeNovaLevel * 2;
        for (let k = -spreadCount; k <= spreadCount; k++) {
          w.projectiles.push({
            id: w.nextId++,
            x: p.x + 16,
            y: p.y,
            vx: p.vx + 760,
            vy: k * 70,
            damage: (3 + w.mods.overtakeNovaLevel * 1.4) * w.mods.damageMult,
            pierce: 3,
            radius: 6.5,
            color: '#c8f2ff',
            life: 1.5,
            homing: true,
          });
        }
      }
      w.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: 290, color: '#72e4ff', alpha: 0.68, lineWidth: 2 });
      addParticles(w, p.x, p.y, 20, '#9be8ff', 90, 320, 1.8, 3.8, 0.62);
      addFloatingText(
        w,
        p.x + 30,
        p.y - 45,
        `银光超车！超越 ${yearsApart} 年前的自己 +${pts}`,
        '#aef6ff',
        '旧船护航共鸣：武器暴击 +25%',
        1.2
      );
      w.bannerText = `银光掠过舷窗 · 超越 ${yearsApart} 年前的自己，触发先驱火力共鸣`;
      w.bannerTimer = 2.8;
      sound.playOvertakeBoom();
    }
  }

  // Active Boss Fight (with Phase 2 Enrage at <= 50% HP!)
  if (activeBoss) {
    activeBoss.hitFlash = Math.max(0, activeBoss.hitFlash - dt * 5);
    const phaseSpeed = activeBoss.enraged ? 1.85 : 1.15;
    activeBoss.phaseAngle += dt * phaseSpeed;

    if (!activeBoss.enraged && activeBoss.tier === 2 && activeBoss.hp <= activeBoss.maxHp * 0.5) {
      activeBoss.enraged = true;
      w.shake = 16;
      w.shockwaves.push({
        x: activeBoss.x,
        y: activeBoss.y,
        radius: 20,
        maxRadius: 380,
        color: '#ff4d8d',
        alpha: 0.95,
      });
      w.bannerText = `${activeBoss.name}进入二阶段狂暴！双星螺旋弹幕展开`;
      w.bannerTimer = 3.2;
      sound.playBigSleep();
    }

    const desiredBossX = p.x + Math.min(460, lvW * 0.48);
    activeBoss.x += (desiredBossX - activeBoss.x) * Math.min(1, dt * 6);
    activeBoss.y = Math.sin(activeBoss.phaseAngle * 0.85) * (activeBoss.enraged ? 225 : 185);

    activeBoss.attackTimer -= dt;
    if (activeBoss.attackTimer <= 0) {
      const hard = w.difficulty === 'hardcore';
      if (activeBoss.enraged) {
        activeBoss.attackTimer = hard ? 0.68 : 0.86;
        // Phase 2 sweeping dual-spiral barrage!
        const count = 8;
        for (let k = 0; k < count; k++) {
          const ang = activeBoss.phaseAngle * 1.4 + (k / count) * Math.PI * 2;
          const spd = 330;
          w.enemyOrbs.push({
            id: w.nextId++,
            x: activeBoss.x - 16,
            y: activeBoss.y,
            vx: Math.cos(ang) * spd + p.vx * 0.55,
            vy: Math.sin(ang) * spd,
            radius: 9.5,
            color: k % 2 === 0 ? '#ff4d8d' : '#ffcf70',
            life: 4.2,
          });
        }
      } else {
        activeBoss.attackTimer = activeBoss.tier === 2 ? (hard ? 0.95 : 1.22) : hard ? 1.18 : 1.48;
        const orbCount = activeBoss.tier === 2 ? 7 : 5;
        const aimAngle = Math.atan2(p.y - activeBoss.y, p.x - activeBoss.x);
        for (let k = 0; k < orbCount; k++) {
          const spread = ((k - (orbCount - 1) / 2) / Math.max(1, orbCount - 1)) * 1.15;
          const ang = aimAngle + spread;
          const spd = 295 + (activeBoss.tier === 2 ? 65 : 0);
          w.enemyOrbs.push({
            id: w.nextId++,
            x: activeBoss.x - 24,
            y: activeBoss.y,
            vx: Math.cos(ang) * spd + p.vx * 0.55,
            vy: Math.sin(ang) * spd,
            radius: 9,
            color: activeBoss.tier === 2 ? '#ff6ec7' : '#ff8a5c',
            life: 4.0,
          });
        }
      }
    }

    if (Math.hypot(activeBoss.x - p.x, activeBoss.y - p.y) < activeBoss.radius + 18 && p.invulnTimer <= 0) {
      damagePlayer(w, `撞上${activeBoss.name}！`, 'boss');
    }
  }

  // Enemy Orbs (Gen 5 does NOT ignore boss bullets!)
  for (let i = w.enemyOrbs.length - 1; i >= 0; i--) {
    const orb = w.enemyOrbs[i];
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    orb.life -= dt;
    if (orb.life <= 0) {
      w.enemyOrbs.splice(i, 1);
      continue;
    }
    if (Math.hypot(orb.x - p.x, orb.y - p.y) < orb.radius + 13) {
      w.enemyOrbs.splice(i, 1);
      if (p.invulnTimer <= 0) {
        damagePlayer(w, '首领引力弹命中！', 'orb');
      }
    }
  }

  // Player Projectiles vs Boss & Asteroids
  for (let i = w.projectiles.length - 1; i >= 0; i--) {
    const proj = w.projectiles[i];
    proj.life -= dt;
    if (proj.life <= 0 || proj.pierce <= 0) {
      w.projectiles.splice(i, 1);
      continue;
    }

    if (proj.homing) {
      let tx = activeBoss ? activeBoss.x : 0;
      let ty = activeBoss ? activeBoss.y : 0;
      let found = !!activeBoss;
      if (!found) {
        let bestD = 420;
        for (const a of w.asteroids) {
          if (a.destroyed || a.x < proj.x - 20) continue;
          const d = Math.hypot(a.x - proj.x, a.y - proj.y);
          if (d < bestD) {
            bestD = d;
            tx = a.x;
            ty = a.y;
            found = true;
          }
        }
      }
      if (found) {
        const ang = Math.atan2(ty - proj.y, tx - proj.x);
        proj.vy += Math.sin(ang) * 900 * dt;
      }
    }

    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    if (activeBoss && !activeBoss.defeated) {
      let hitShield = false;
      for (const sh of activeBoss.shields) {
        if (!sh.alive) continue;
        const sx = activeBoss.x + Math.cos(sh.angle + activeBoss.phaseAngle) * sh.dist;
        const sy = activeBoss.y + Math.sin(sh.angle + activeBoss.phaseAngle) * sh.dist;
        if (Math.hypot(proj.x - sx, proj.y - sy) < 18 + proj.radius) {
          sh.hp -= proj.damage;
          proj.pierce -= 1;
          hitShield = true;
          addParticles(w, sx, sy, 5, '#ffd885', 40, 160, 1.5, 3, 0.3);
          if (sh.hp <= 0) {
            sh.alive = false;
            bumpCombo(w, 2);
            w.score += Math.round(90 * scoreMult(w));
            spawnDebris(w, sx, sy, 5, 'crystal', activeBoss.x > p.x ? 40 : -40, 0);
            addParticles(w, sx, sy, 8, '#f0cc82', 50, 170, 1.6, 3.2, 0.42);
            sound.playAsteroidSmash();
          }
          break;
        }
      }
      if (!hitShield && Math.hypot(proj.x - activeBoss.x, proj.y - activeBoss.y) < activeBoss.radius + proj.radius) {
        // Shielded core reduces incoming damage until player breaks shields!
        const shielded = isBossShielded(activeBoss);
        const effDamage = shielded ? proj.damage * (activeBoss.tier === 2 ? 0.3 : 0.35) : proj.damage;
        activeBoss.hp -= effDamage;
        activeBoss.hitFlash = 1;
        proj.pierce -= 1;
        addParticles(w, proj.x, proj.y, 4, shielded ? '#ffd885' : '#ffffff', 40, 140, 1.5, 3, 0.25);

        if (activeBoss.hp <= 0) {
          activeBoss.defeated = true;
          activeBoss.active = false;
          w.bossesDefeated += 1;
          bumpCombo(w, 6);
          const bossPts = Math.round(1400 * scoreMult(w));
          w.score += bossPts;
          // Clean reset of boss warning banner, enemy orbs, and flares!
          w.enemyOrbs = [];
          w.solarFlares = [];
          w.bannerText = null;
          w.bannerTimer = 0;
          w.shake = 18;
          w.hitstop = 0.11;
          w.shockwaves.push({
            x: activeBoss.x,
            y: activeBoss.y,
            radius: 20,
            maxRadius: 480,
            color: '#ffd885',
            alpha: 0.96,
          });
          addParticles(w, activeBoss.x, activeBoss.y, 65, '#ffcf70', 90, 480, 2.5, 6, 0.95);
          addFloatingText(
            w,
            activeBoss.x - 40,
            activeBoss.y - 30,
            `击破 ${activeBoss.name}! +${bossPts}`,
            '#ffd885',
            '掉落星核构筑芯片！',
            1.3
          );
          sound.playBossDefeat();

          w.draftKind = 'boss';
          w.draftTitle = `击破「${activeBoss.name}」战利品`;
          w.draftSubtitle = '点击或按 1-3 装载首领战利品芯片';
          w.draftChoices = rollUpgradeChoices(w);
          w.phase = 'draft';
        }
      }
      if (proj.pierce <= 0) continue;
    }

    for (const a of w.asteroids) {
      if (a.destroyed || Math.abs(a.x - proj.x) > a.radius + 25) continue;
      if (Math.hypot(a.x - proj.x, a.y - proj.y) < a.radius + proj.radius) {
        a.hp -= proj.damage;
        a.hitFlash = 1;
        proj.pierce -= 1;
        addParticles(w, proj.x, proj.y, 4, proj.color, 30, 120, 1.4, 2.6, 0.25);
        if (a.hp <= 0) {
          a.destroyed = true;
          w.smashedCount += 1;
          bumpCombo(w, 1);
          w.score += Math.round(70 * scoreMult(w));
          spawnDebris(w, a.x, a.y, 5, 'rock', a.vx, a.vy);
          addParticles(w, a.x, a.y, 7, '#9ab5d8', 45, 160, 1.5, 3, 0.4);
          sound.playAsteroidSmash();
        }
        if (proj.pierce <= 0) break;
      }
    }
  }

  // Beacons (early-era beacons award huge Pioneer Legacy Multiplier!)
  for (const b of w.beacons) {
    const dist = Math.hypot(b.x - p.x, b.y - p.y);
    if (!b.lit && dist < b.radius + 32) {
      b.lit = true;
      b.litByEra = p.eraIndex;
      w.beaconsLit += 1;
      bumpCombo(w, 2);
      const multGain = p.eraIndex <= 2 ? 0.2 : 0.08;
      w.legacyMult = Number((w.legacyMult + multGain).toFixed(2));
      w.litSectors.push({ x: b.x, radius: 1450 });
      const pts = Math.round(250 * scoreMult(w));
      w.score += pts;
      p.boostEnergy = Math.min(100, p.boostEnergy + 30);
      w.shockwaves.push({ x: b.x, y: b.y, radius: 10, maxRadius: 290, color: '#e8c27a', alpha: 0.85 });
      addParticles(w, b.x, b.y, 20, '#e8c27a', 60, 240, 2, 4, 0.65);
      addFloatingText(
        w,
        b.x,
        b.y - 34,
        `点亮先驱航标 +${pts}`,
        '#e8c27a',
        `先驱得分倍率永久 +${multGain.toFixed(2)}×`,
        1.05
      );
      sound.playBeacon();
    } else if (b.lit && !b.resonanceUsed && p.eraIndex > b.litByEra && dist < 175) {
      b.resonanceUsed = true;
      bumpCombo(w, 3);
      const pts = Math.round(450 * scoreMult(w));
      w.score += pts;
      p.slingshotBoostTimer = Math.max(p.slingshotBoostTimer, 1.3);
      w.shockwaves.push({ x: b.x, y: b.y, radius: 12, maxRadius: 260, color: '#72e4ff', alpha: 0.9 });
      addFloatingText(w, b.x, b.y - 40, `跨世纪共鸣 +${pts}`, '#72e4ff', '高速航线穿过百年前旧航标', 1.15);
      sound.playSlingshot();
    }
  }

  // Stardust pickup
  const magnetRange = (68 + p.eraIndex * 26) * w.mods.magnetMult;
  for (const s of w.stardust) {
    if (s.collected) continue;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < magnetRange) {
      s.x += (dx / Math.max(1, dist)) * 520 * dt;
      s.y += (dy / Math.max(1, dist)) * 520 * dt;
    }
    if (dist < 28) {
      s.collected = true;
      bumpCombo(w, 1);
      w.score += Math.round(40 * scoreMult(w));
      p.boostEnergy = Math.min(100, p.boostEnergy + 15);
      if (s.isHeal && p.hp < p.maxHp) {
        p.hp += 1;
        addFloatingText(w, s.x, s.y - 20, '船体修复 +1 HP', '#6ce5b1', undefined, 1.0);
        sound.playBeacon();
      } else {
        sound.playPickup(w.comboCount);
      }
      addParticles(w, s.x, s.y, 7, s.isHeal ? '#6ce5b1' : '#ffe49e', 40, 140, 1.5, 3, 0.35);
    }
  }

  // Asteroids collision/smash (alwaysSmashAsteroids applies ONLY here!)
  const canSmashRock = era.alwaysSmashAsteroids || p.slingshotBoostTimer > 0 || (era.canSmashOnBoost && p.isBoosting);
  for (const a of w.asteroids) {
    if (a.destroyed) continue;
    if (Math.abs(a.x - p.x) > lvW * 1.45) continue;

    a.hitFlash = Math.max(0, a.hitFlash - dt * 6);
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rotation += a.rotSpeed * dt;
    if (a.y < -CORRIDOR_HALF_H - 60) a.vy = Math.abs(a.vy);
    if (a.y > CORRIDOR_HALF_H + 60) a.vy = -Math.abs(a.vy);

    if (Math.hypot(a.x - p.x, a.y - p.y) < a.radius + 15) {
      if (canSmashRock) {
        a.destroyed = true;
        w.smashedCount += 1;
        bumpCombo(w, 1);
        const pts = Math.round(115 * scoreMult(w));
        w.score += pts;
        if (w.mods.ramRefundEnergy > 0) {
          p.boostEnergy = Math.min(100, p.boostEnergy + w.mods.ramRefundEnergy);
        }
        w.shake = Math.max(w.shake, 3.2);
        // Distinct aerodynamic rock-cleave: rock chunks split tangentially + clean cyan shock arc!
        spawnDebris(w, a.x, a.y, 6, 'rock', p.vx * 0.5, (a.y >= p.y ? 1 : -1) * 140);
        w.shockwaves.push({
          x: a.x,
          y: a.y,
          radius: a.radius * 0.6,
          maxRadius: a.radius * 2.5,
          color: '#7fdcf5',
          alpha: 0.52,
          lineWidth: 1.8,
        });
        addParticles(w, a.x, a.y, 8, '#a6e7fa', 60, 200, 1.5, 3, 0.4);
        addFloatingText(w, a.x, a.y - 18, `曲率碎岩 +${pts}`, '#9ef2ff', undefined, 0.9);
        sound.playAsteroidSmash();
      } else if (p.invulnTimer <= 0) {
        a.destroyed = true;
        spawnDebris(w, a.x, a.y, 6, 'rock', -60, (a.y >= p.y ? 1 : -1) * 90);
        damagePlayer(w, '陨石撞击！', 'asteroid');
      }
    }
  }

  const targetCamX = p.x - lvW * (isCompactPortrait ? 0.2 : 0.25);
  const targetCamY = p.y * camYFactor;
  w.cameraX += (targetCamX - w.cameraX) * (1 - Math.exp(-9 * dt));
  w.cameraY += (targetCamY - w.cameraY) * (1 - Math.exp(-7 * dt));

  updateParticlesAndFX(w, dt);

  // Arrival at 4.37 LY!
  if (p.x >= TOTAL_DISTANCE_PX) {
    if (w.difficulty === 'endless') {
      advanceEndlessLoop(w);
    } else {
      w.phase = 'arrived';
      // Clear all active hazards & warnings so Alpha Centauri finale is spotless!
      w.solarFlares = [];
      w.enemyOrbs = [];
      w.bannerText = null;
      w.bannerTimer = 0;
      const arrivalBonus = Math.round(
        (1200 + w.beaconsLit * 150 + w.overtakeCount * 260 + w.slingshotCount * 160 + w.bossesDefeated * 450) *
          scoreMult(w)
      );
      w.score += arrivalBonus;
      finalizeRun(w, true);
      w.shockwaves.push({ x: p.x, y: p.y, radius: 20, maxRadius: 680, color: '#e8c27a', alpha: 0.95 });
      sound.playArrivalFanfare();
    }
  }
}

function damagePlayer(w: WorldState, reason: string, kind: DamageKind = 'asteroid') {
  const p = w.player;
  if (p.shield >= 1) {
    p.shield = 0;
    p.invulnTimer = 1.25;
    w.shake = 3.5;
    // Distinct translucent emerald force-field ripple on shield absorption
    w.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 22,
      maxRadius: 115,
      color: '#6ce5b1',
      alpha: 0.72,
      lineWidth: 2.2,
      dashed: true,
    });
    addParticles(w, p.x, p.y, 10, '#6ce5b1', 45, 150, 1.5, 2.8, 0.45);
    addFloatingText(w, p.x, p.y - 30, '曲率护盾抵挡！', '#6ce5b1', '连击保留', 1.02);
    sound.playAsteroidSmash();
    return;
  }

  p.hp -= 1;
  p.invulnTimer = 1.45;
  p.damageTintTimer = 0.55;
  w.comboCount = 0;
  w.hitstop = 0.032;

  // Physically distinct, low-glare impact feedback per hazard type!
  if (kind === 'asteroid') {
    p.damageTintColor = 'rgba(232, 146, 98, 0.45)';
    w.shake = 5.5;
    p.vx *= 0.82; // subtle elastic kinetic recoil
    addParticles(w, p.x + 8, p.y, 10, '#e8a472', 45, 165, 1.6, 3.2, 0.48);
  } else if (kind === 'blackhole') {
    p.damageTintColor = 'rgba(176, 128, 245, 0.45)';
    w.shake = 4.8;
    w.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 135,
      color: '#b794f4',
      alpha: 0.65,
      lineWidth: 2,
      dashed: true,
    });
    addParticles(w, p.x, p.y, 12, '#c8a6ff', 35, 140, 1.6, 3, 0.55);
  } else if (kind === 'flare') {
    p.damageTintColor = 'rgba(245, 164, 82, 0.5)';
    w.shake = 4.0;
    // Rising warm thermal embers
    for (let i = 0; i < 12; i++) {
      w.particles.push({
        x: p.x + (Math.random() - 0.5) * 28,
        y: p.y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 45,
        vy: -55 - Math.random() * 90,
        life: 0.62,
        maxLife: 0.62,
        size: 1.8 + Math.random() * 2.2,
        color: i % 2 === 0 ? '#f5b262' : '#f28b50',
      });
    }
  } else {
    // Boss orb or direct boss plasma hit
    p.damageTintColor = 'rgba(235, 114, 172, 0.48)';
    w.shake = 5.0;
    w.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: 96,
      color: '#eb7ab5',
      alpha: 0.62,
      lineWidth: 2,
    });
    addParticles(w, p.x, p.y, 12, '#f29bc8', 55, 190, 1.5, 3, 0.45);
  }

  addFloatingText(w, p.x, p.y - 30, reason, '#f09494', p.hp > 0 ? '船体受损 -1 · 连击中断' : '飞船解体', 1.05);
  sound.playAsteroidHit();

  if (p.hp <= 0) {
    w.phase = 'destroyed';
    w.solarFlares = [];
    w.bannerText = null;
    finalizeRun(w, false);
    spawnDebris(w, p.x, p.y, 10, 'rock', p.vx * 0.25, 0);
    addParticles(w, p.x, p.y, 26, '#e8a87c', 50, 240, 2, 4.2, 0.85);
  }
}

function updateParticlesAndFX(w: WorldState, dt: number) {
  for (let i = w.particles.length - 1; i >= 0; i--) {
    const pt = w.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) w.particles.splice(i, 1);
  }
  for (let i = w.debris.length - 1; i >= 0; i--) {
    const db = w.debris[i];
    db.x += db.vx * dt;
    db.y += db.vy * dt;
    db.rot += db.rotSpeed * dt;
    db.life -= dt;
    if (db.life <= 0) w.debris.splice(i, 1);
  }
  for (let i = w.shockwaves.length - 1; i >= 0; i--) {
    const sw = w.shockwaves[i];
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 6.5);
    sw.alpha -= dt * 1.35;
    if (sw.alpha <= 0.02) w.shockwaves.splice(i, 1);
  }
  for (let i = w.floatingTexts.length - 1; i >= 0; i--) {
    const ft = w.floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) w.floatingTexts.splice(i, 1);
  }
}

export function getHudSnapshot(w: WorldState): HudSnapshot {
  const p = w.player;
  const progress = Math.max(0, Math.min(1, p.x / TOTAL_DISTANCE_PX));
  const zoneIndex = getZoneIndex(progress);
  const lifeCost = Math.max(6, 16 - w.mods.sleepLifeSave);
  const boss = w.bosses.find((b) => b.active && !b.defeated) || null;
  const currentLy = Number((progress * TOTAL_LIGHT_YEARS).toFixed(2));
  const totalEndlessLy = Number(((w.loopNumber - 1) * TOTAL_LIGHT_YEARS + currentLy).toFixed(2));

  return {
    phase: w.phase,
    difficulty: w.difficulty,
    loopNumber: w.loopNumber,
    zoneIndex,
    zoneName: ZONES[zoneIndex].name,
    lightYears: currentLy,
    totalEndlessLy,
    progressPct: Math.round(progress * 100),
    worldYear: Math.round(w.worldYear),
    lifeLeft: Math.round(w.lifeLeft),
    lifeDepleted: w.lifeLeft <= 0,
    eraIndex: p.eraIndex,
    hp: p.hp,
    maxHp: p.maxHp,
    hasShield: p.shield >= 1,
    boostEnergy: Math.round(p.boostEnergy),
    sleepCooldown: Number(p.sleepCooldown.toFixed(1)),
    canBigSleep: p.eraIndex < ERAS.length - 1 && p.sleepCooldown <= 0 && w.lifeLeft >= lifeCost,
    score: Math.round(w.score),
    bestScore: Math.max(w.bestScore, Math.round(w.score)),
    comboCount: w.comboCount,
    maxCombo: w.maxCombo,
    comboMult: getComboMult(w.comboCount),
    legacyMult: w.legacyMult,
    slingshotCount: w.slingshotCount,
    overtakeCount: w.overtakeCount,
    beaconsLit: w.beaconsLit,
    smashedCount: w.smashedCount,
    bossesDefeated: w.bossesDefeated,
    wormholesUsed: w.wormholesUsed,
    autoFire: w.autoFire,
    ghostAssistActive: p.ghostAssistTimer > 0,
    ghostPips: w.ghosts.map((g) => ({
      pct: Math.max(0, Math.min(100, (g.x / TOTAL_DISTANCE_PX) * 100)),
      overtaken: g.overtaken,
    })),
    bossPips: w.bosses.map((b) => ({
      pct: Math.max(0, Math.min(100, (b.triggerX / TOTAL_DISTANCE_PX) * 100)),
      defeated: b.defeated,
    })),
    activeBoss: boss
      ? {
          name: boss.name,
          hpPct: Math.max(0, Math.round((boss.hp / boss.maxHp) * 100)),
          shielded: isBossShielded(boss),
          enraged: boss.enraged,
        }
      : null,
    draftKind: w.draftKind,
    draftTitle: w.draftTitle,
    draftSubtitle: w.draftSubtitle,
    draftChoices: w.draftChoices,
    pickedUpgrades: w.pickedUpgrades,
    bannerText: w.bannerText,
  };
}
