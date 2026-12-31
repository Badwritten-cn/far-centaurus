import { BuildMods, DraftOptionView, UpgradeCard, WorldState } from './types';

export function createDefaultMods(): BuildMods {
  return {
    fireRateMult: 1,
    damageMult: 1,
    slingshotDurationBonus: 0,
    slingshotClearRadius: 0,
    magnetMult: 1,
    boostDrainMult: 1,
    ramRefundEnergy: 0,
    wormholeBonusPx: 0,
    sleepLifeSave: 0,
    overtakeNovaLevel: 0,
    shieldRegenRate: 0,
    droneCount: 0,
  };
}

export const UPGRADE_POOL: UpgradeCard[] = [
  {
    id: 'slingshot-master',
    name: '奇点弹弓大师',
    tag: '引力流',
    maxLevel: 3,
    desc: '黑洞弹弓加速延长 +0.9 秒，触发时释放清屏冲击波（每级扩大震碎半径 +140px）。',
    color: '#ffd885',
    apply: (m) => {
      m.slingshotDurationBonus += 0.9;
      m.slingshotClearRadius = Math.max(320, m.slingshotClearRadius + 140);
    },
  },
  {
    id: 'overclock-cannon',
    name: '光子过载炮台',
    tag: '火力流',
    maxLevel: 3,
    desc: '主炮射速提升 28%，炮弹伤害提升 35%，快速击碎星域 Boss 旋转晶盾。',
    color: '#72e4ff',
    apply: (m) => {
      m.fireRateMult *= 1.28;
      m.damageMult *= 1.35;
    },
  },
  {
    id: 'warp-ram',
    name: '重装曲率撞角',
    tag: '碎岩流',
    maxLevel: 3,
    desc: '曲率冲刺耗能降低 28%，每撞碎一颗陨石返还 +16% 冲刺能量。',
    color: '#ffad5e',
    apply: (m) => {
      m.boostDrainMult *= 0.72;
      m.ramRefundEnergy += 16;
    },
  },
  {
    id: 'ghost-nova',
    name: '先驱残影共鸣',
    tag: '超车流',
    maxLevel: 3,
    desc: '银光超车旧船时爆发追踪银光弹幕（每级增加弹幕数与威力），并立刻充满曲率护盾。',
    color: '#aef6ff',
    apply: (m, w) => {
      m.overtakeNovaLevel += 1;
      w.player.shield = 1;
    },
  },
  {
    id: 'drone-wing',
    name: '浮游护航僚机',
    tag: '无人机',
    maxLevel: 3,
    desc: '新增 1 架自动锁定前方陨石与 Boss 核心的追踪僚机（最多部署 3 架）。',
    color: '#8ad4ff',
    apply: (m) => {
      m.droneCount = Math.min(3, m.droneCount + 1);
    },
  },
  {
    id: 'aegis-field',
    name: '再生曲率护盾',
    tag: '生存流',
    maxLevel: 3,
    desc: '获得自动再生护盾（抵挡耀斑/弹幕/撞击，每级大幅加快再生速度），并回复 1 HP。',
    color: '#6ce5b1',
    apply: (m, w) => {
      m.shieldRegenRate += 1 / 12;
      w.player.shield = 1;
      w.player.hp = Math.min(w.player.maxHp, w.player.hp + 1);
    },
  },
  {
    id: 'wormhole-nav',
    name: '亚空间虫洞导航',
    tag: '跃迁流',
    maxLevel: 2,
    desc: '虫洞跃迁距离 +420px，星尘磁吸范围 +65%，并补充 +14 年生命刻度。',
    color: '#c49bff',
    apply: (m, w) => {
      m.wormholeBonusPx += 420;
      m.magnetMult *= 1.65;
      w.lifeLeft = Math.min(95, w.lifeLeft + 14);
    },
  },
  {
    id: 'cryo-elixir',
    name: '恩迪科特延寿液',
    tag: '生命刻度',
    maxLevel: 2,
    desc: '船体耐久上限 +1 并回复 2 点，后续大睡少损耗 5 年生命刻度，先驱倍率 +15%。',
    color: '#e8c27a',
    apply: (m, w) => {
      m.sleepLifeSave += 5;
      w.player.maxHp += 1;
      w.player.hp = Math.min(w.player.maxHp, w.player.hp + 2);
      w.legacyMult = Number((w.legacyMult + 0.15).toFixed(2));
    },
  },
];

export function rollUpgradeChoices(world: WorldState): DraftOptionView[] {
  const available = UPGRADE_POOL.filter((u) => {
    const owned = world.pickedUpgrades.find((p) => p.id === u.id)?.stacks ?? 0;
    return owned < u.maxLevel;
  });

  const pool = available.length >= 3 ? available : UPGRADE_POOL;
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);

  return shuffled.map((u) => {
    const currentLevel = world.pickedUpgrades.find((p) => p.id === u.id)?.stacks ?? 0;
    return {
      id: u.id,
      name: u.name,
      tag: u.tag,
      desc: u.desc,
      color: u.color,
      currentLevel,
      nextLevel: Math.min(u.maxLevel, currentLevel + 1),
      maxLevel: u.maxLevel,
    };
  });
}
