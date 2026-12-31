import { ShipCustomization } from './customization';

export type GamePhase = 'title' | 'playing' | 'paused' | 'draft' | 'arrived' | 'destroyed';
export type DifficultyMode = 'standard' | 'hardcore' | 'endless';
export type DraftKind = 'sleep' | 'boss';
export type DamageKind = 'asteroid' | 'blackhole' | 'flare' | 'orb' | 'boss';

export interface EraSpec {
  level: number;
  name: string;
  shortName: string;
  weaponName: string;
  travelLabel: string;
  baseSpeed: number;
  boostBonus: number;
  radarRadius: number;
  fireInterval: number;
  bulletDamage: number;
  canSmashOnBoost: boolean;
  alwaysSmashAsteroids: boolean; // ONLY shatters regular asteroids, NOT boss orbs/flares/black holes
  hullColor: string;
  glowColor: string;
  trailColor: string;
  yearJump: number;
}

export const ERAS: EraSpec[] = [
  {
    level: 1,
    name: 'Gen 1 · 化学休眠船',
    shortName: '500年船',
    weaponName: '单发实弹机炮',
    travelLabel: '500 年航程',
    baseSpeed: 220,
    boostBonus: 145,
    radarRadius: 300,
    fireInterval: 0.34,
    bulletDamage: 1,
    canSmashOnBoost: false,
    alwaysSmashAsteroids: false,
    hullColor: '#e8c27a',
    glowColor: 'rgba(232, 194, 122, 0.55)',
    trailColor: '#e8c27a',
    yearJump: 0,
  },
  {
    level: 2,
    name: 'Gen 2 · 核脉冲推进',
    shortName: '180年舰',
    weaponName: '双联等离子炮',
    travelLabel: '180 年航程',
    baseSpeed: 315,
    boostBonus: 190,
    radarRadius: 370,
    fireInterval: 0.25,
    bulletDamage: 1.4,
    canSmashOnBoost: true,
    alwaysSmashAsteroids: false,
    hullColor: '#f5a559',
    glowColor: 'rgba(245, 165, 89, 0.62)',
    trailColor: '#ffad5e',
    yearJump: 54,
  },
  {
    level: 3,
    name: 'Gen 3 · 聚变光帆',
    shortName: '60年舰',
    weaponName: '三向聚变散射',
    travelLabel: '60 年航程',
    baseSpeed: 425,
    boostBonus: 235,
    radarRadius: 440,
    fireInterval: 0.21,
    bulletDamage: 1.8,
    canSmashOnBoost: true,
    alwaysSmashAsteroids: false,
    hullColor: '#8ad4ff',
    glowColor: 'rgba(138, 212, 255, 0.68)',
    trailColor: '#72e4ff',
    yearJump: 124,
  },
  {
    level: 4,
    name: 'Gen 4 · 曲率实验机',
    shortName: '12年舰',
    weaponName: '穿透高能光束',
    travelLabel: '12 年航程',
    baseSpeed: 560,
    boostBonus: 290,
    radarRadius: 520,
    fireInterval: 0.17,
    bulletDamage: 2.4,
    canSmashOnBoost: true,
    alwaysSmashAsteroids: false,
    hullColor: '#72e4ff',
    glowColor: 'rgba(114, 228, 255, 0.85)',
    trailColor: '#a6f4ff',
    yearJump: 164,
  },
  {
    level: 5,
    name: 'Gen 5 · 银光超光速',
    shortName: '3小时舰',
    weaponName: '银光星刃齐射',
    travelLabel: '3 小时直达',
    baseSpeed: 740,
    boostBonus: 340,
    radarRadius: 640,
    fireInterval: 0.145,
    bulletDamage: 2.9,
    canSmashOnBoost: true,
    alwaysSmashAsteroids: true,
    hullColor: '#ffffff',
    glowColor: 'rgba(216, 252, 255, 0.96)',
    trailColor: '#e8fcff',
    yearJump: 158,
  },
];

export interface ZoneMeta {
  index: number;
  name: string;
  subtitle: string;
  startPct: number;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  nebulaColor: string;
}

export const ZONES: ZoneMeta[] = [
  {
    index: 0,
    name: '星域 I · 奥尔特碎岩荒原',
    subtitle: '点亮早期航标可永久叠加先驱倍率',
    startPct: 0,
    bgTop: '#040812',
    bgMid: '#091224',
    bgBot: '#0f182a',
    nebulaColor: 'rgba(232, 194, 122, 0.09)',
  },
  {
    index: 1,
    name: '星域 II · 暗物质星云带',
    subtitle: '警惕太阳耀斑扫射与奇点巨岩守卫',
    startPct: 0.34,
    bgTop: '#070616',
    bgMid: '#120e2b',
    bgBot: '#181438',
    nebulaColor: 'rgba(154, 114, 255, 0.12)',
  },
  {
    index: 2,
    name: '星域 III · 曲率风暴边疆',
    subtitle: '未来人类的银光航线正在此交汇',
    startPct: 0.68,
    bgTop: '#040b18',
    bgMid: '#091e34',
    bgBot: '#112944',
    nebulaColor: 'rgba(114, 228, 255, 0.13)',
  },
];

export const TOTAL_DISTANCE_PX = 34000;
export const TOTAL_LIGHT_YEARS = 4.37;
export const CORRIDOR_HALF_H = 380;

export function getWorldScale(vw: number, vh: number): number {
  const byWidth = vw < 900 ? Math.max(0.54, vw / 720) : 1;
  const byHeight = vh < 640 ? Math.max(0.58, vh / 700) : 1;
  return Math.min(1, byWidth, byHeight);
}

export interface BuildMods {
  fireRateMult: number;
  damageMult: number;
  slingshotDurationBonus: number;
  slingshotClearRadius: number;
  magnetMult: number;
  boostDrainMult: number;
  ramRefundEnergy: number;
  wormholeBonusPx: number;
  sleepLifeSave: number;
  overtakeNovaLevel: number;
  shieldRegenRate: number;
  droneCount: number;
}

export interface UpgradeCard {
  id: string;
  name: string;
  tag: string;
  maxLevel: number;
  desc: string;
  color: string;
  apply: (mods: BuildMods, world: WorldState, nextLevel: number) => void;
}

export interface DraftOptionView {
  id: string;
  name: string;
  tag: string;
  desc: string;
  color: string;
  currentLevel: number;
  nextLevel: number;
  maxLevel: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface PlayerShip {
  x: number;
  y: number;
  targetY: number | null;
  vx: number;
  vy: number;
  smoothVy: number;
  angle: number;
  hp: number;
  maxHp: number;
  shield: number;
  boostEnergy: number;
  isBoosting: boolean;
  slingshotBoostTimer: number;
  invulnTimer: number;
  damageTintTimer: number;
  damageTintColor: string;
  eraIndex: number;
  sleepCooldown: number;
  fireCooldown: number;
  ghostAssistTimer: number;
  trail: TrailPoint[];
}

export interface GhostShip {
  id: number;
  crewName: string;
  eraIndex: number;
  x: number;
  y: number;
  speed: number;
  launchedYear: number;
  overtaken: boolean;
  trail: TrailPoint[];
}

export interface NpcFtlTraffic {
  id: number;
  x: number;
  y: number;
  speed: number;
  length: number;
  alpha: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  radius: number;
  color: string;
  life: number;
  homing?: boolean;
}

export interface EnemyOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
}

export interface Asteroid {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  rotation: number;
  rotSpeed: number;
  vertices: { a: number; r: number }[];
  destroyed: boolean;
  inDarkFog: boolean;
  hitFlash: number;
}

export interface BlackHole {
  id: number;
  x: number;
  y: number;
  coreRadius: number;
  ringRadius: number;
  gravityRadius: number;
  pullStrength: number;
  charge: number;
  triggered: boolean;
  spin: number;
}

export interface Wormhole {
  id: number;
  x: number;
  y: number;
  jumpPx: number;
  radius: number;
  used: boolean;
  spin: number;
}

export interface SolarFlare {
  id: number;
  y: number;
  height: number;
  warnTimer: number;
  activeTimer: number;
  done: boolean;
}

export interface BossShieldRock {
  angle: number;
  dist: number;
  hp: number;
  alive: boolean;
}

export interface BossEntity {
  id: number;
  tier: 1 | 2;
  name: string;
  subtitle: string;
  triggerX: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  enraged: boolean; // Phase 2 at <= 50% HP!
  active: boolean;
  defeated: boolean;
  attackTimer: number;
  phaseAngle: number;
  hitFlash: number;
  shields: BossShieldRock[];
}

export interface Beacon {
  id: number;
  x: number;
  y: number;
  lit: boolean;
  litByEra: number;
  resonanceUsed: boolean;
  radius: number;
}

export interface Stardust {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  phase: number;
  isHeal: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface DebrisChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotSpeed: number;
  size: number;
  life: number;
  maxLife: number;
  fill: string;
  stroke: string;
  kind: 'rock' | 'crystal';
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth?: number;
  dashed?: boolean;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  difficulty: DifficultyMode;
  loopNumber: number;
  zoneIndex: number;
  zoneName: string;
  lightYears: number;
  totalEndlessLy: number;
  progressPct: number;
  worldYear: number;
  lifeLeft: number;
  lifeDepleted: boolean;
  eraIndex: number;
  hp: number;
  maxHp: number;
  hasShield: boolean;
  boostEnergy: number;
  sleepCooldown: number;
  canBigSleep: boolean;
  score: number;
  bestScore: number;
  comboCount: number;
  maxCombo: number;
  comboMult: number;
  legacyMult: number;
  slingshotCount: number;
  overtakeCount: number;
  beaconsLit: number;
  smashedCount: number;
  bossesDefeated: number;
  wormholesUsed: number;
  autoFire: boolean;
  ghostAssistActive: boolean;
  ghostPips: { pct: number; overtaken: boolean }[];
  bossPips: { pct: number; defeated: boolean }[];
  activeBoss: {
    name: string;
    hpPct: number;
    shielded: boolean;
    enraged: boolean;
  } | null;
  draftKind: DraftKind;
  draftTitle: string;
  draftSubtitle: string;
  draftChoices: DraftOptionView[];
  pickedUpgrades: { id: string; name: string; color: string; stacks: number }[];
  bannerText: string | null;
}

export interface WorldState {
  phase: GamePhase;
  difficulty: DifficultyMode;
  loopNumber: number;
  autoFire: boolean;
  shipCustom: ShipCustomization;
  mods: BuildMods;
  pickedUpgrades: { id: string; name: string; color: string; stacks: number }[];
  draftKind: DraftKind;
  draftTitle: string;
  draftSubtitle: string;
  draftChoices: DraftOptionView[];
  player: PlayerShip;
  ghosts: GhostShip[];
  npcTraffic: NpcFtlTraffic[];
  projectiles: Projectile[];
  enemyOrbs: EnemyOrb[];
  asteroids: Asteroid[];
  blackHoles: BlackHole[];
  wormholes: Wormhole[];
  solarFlares: SolarFlare[];
  bosses: BossEntity[];
  beacons: Beacon[];
  stardust: Stardust[];
  particles: Particle[];
  debris: DebrisChunk[];
  shockwaves: Shockwave[];
  floatingTexts: FloatingText[];
  litSectors: { x: number; radius: number }[];
  worldYear: number;
  lifeLeft: number;
  score: number;
  bestScore: number;
  comboCount: number;
  maxCombo: number;
  comboTimer: number;
  legacyMult: number; // Pioneer multiplier built in early eras!
  slingshotCount: number;
  overtakeCount: number;
  beaconsLit: number;
  smashedCount: number;
  bossesDefeated: number;
  wormholesUsed: number;
  flareSpawnTimer: number;
  npcSpawnTimer: number;
  lastZoneIndex: number;
  cameraX: number;
  cameraY: number;
  shake: number;
  hitstop: number;
  cryoFlash: number;
  warpFlash: number;
  bannerText: string | null;
  bannerTimer: number;
  nextId: number;
  time: number;
  recordSaved: boolean;
}
