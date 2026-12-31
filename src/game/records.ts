export interface HangarRecords {
  bestScore: number;
  bestCombo: number;
  bestEndlessLoop: number;
  fastestArrivalYear: number | null;
  totalRuns: number;
  totalArrivals: number;
  totalBossesDefeated: number;
  unlockedChipIds: string[];
}

const RECORDS_KEY = 'silver_flash_hangar_records_v3';

const DEFAULT_RECORDS: HangarRecords = {
  bestScore: 0,
  bestCombo: 0,
  bestEndlessLoop: 0,
  fastestArrivalYear: null,
  totalRuns: 0,
  totalArrivals: 0,
  totalBossesDefeated: 0,
  unlockedChipIds: [],
};

export function loadRecords(): HangarRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    return { ...DEFAULT_RECORDS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function commitRunRecords(update: {
  score: number;
  maxCombo: number;
  endlessLoop: number;
  arrived: boolean;
  arrivalYear?: number;
  bossesDefeated: number;
  chipIds: string[];
}): HangarRecords {
  const prev = loadRecords();
  const next: HangarRecords = {
    bestScore: Math.max(prev.bestScore, Math.round(update.score)),
    bestCombo: Math.max(prev.bestCombo, update.maxCombo),
    bestEndlessLoop: Math.max(prev.bestEndlessLoop, update.endlessLoop),
    fastestArrivalYear:
      update.arrived && update.arrivalYear
        ? prev.fastestArrivalYear === null
          ? Math.round(update.arrivalYear)
          : Math.min(prev.fastestArrivalYear, Math.round(update.arrivalYear))
        : prev.fastestArrivalYear,
    totalRuns: prev.totalRuns + 1,
    totalArrivals: prev.totalArrivals + (update.arrived ? 1 : 0),
    totalBossesDefeated: prev.totalBossesDefeated + update.bossesDefeated,
    unlockedChipIds: Array.from(new Set([...prev.unlockedChipIds, ...update.chipIds])),
  };
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
