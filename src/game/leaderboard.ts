import { DifficultyMode } from './types';

export interface LeaderboardEntry {
  id: string;
  clientId: string;
  rank: number;
  nickname: string;
  mode: DifficultyMode;
  score: number;
  grade: string;
  arrived: boolean;
  arrivalYear: number;
  lightYears: number;
  endlessLoop: number;
  eraLevel: number;
  maxCombo: number;
  bossesDefeated: number;
  chips: string[];
  updatedAt: string;
}

export interface SubmitScorePayload {
  nickname: string;
  mode: DifficultyMode;
  score: number;
  grade: string;
  arrived: boolean;
  arrivalYear: number;
  lightYears: number;
  endlessLoop: number;
  eraLevel: number;
  maxCombo: number;
  bossesDefeated: number;
  chips: string[];
}

export interface SubmitScoreResponse {
  ok: boolean;
  rank: number | null;
  isPersonalBest?: boolean;
  entries?: LeaderboardEntry[];
  error?: string;
}

const CLIENT_ID_KEY = 'silver_flash_client_id_v1';
const NICKNAME_KEY = 'silver_flash_nickname_v1';

const CLOUD_LEADERBOARD_URL = 'https://far-centaurus-game.netlify.app/.netlify/functions/leaderboard';

const DEFAULT_API_ENDPOINT =
  (import.meta.env.VITE_LEADERBOARD_API as string | undefined) ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('netlify.app')
    ? '/.netlify/functions/leaderboard'
    : CLOUD_LEADERBOARD_URL);

export function getLeaderboardEndpoint(): string {
  return DEFAULT_API_ENDPOINT;
}

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const generated = `fc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `fc-anon-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function loadSavedNickname(): string {
  try {
    return localStorage.getItem(NICKNAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveNickname(name: string) {
  try {
    localStorage.setItem(NICKNAME_KEY, name.trim().slice(0, 16));
  } catch {
    // ignore
  }
}

export async function fetchLeaderboard(mode: DifficultyMode): Promise<{
  ok: boolean;
  entries: LeaderboardEntry[];
  error?: string;
}> {
  try {
    const sep = DEFAULT_API_ENDPOINT.includes('?') ? '&' : '?';
    const resp = await fetch(`${DEFAULT_API_ENDPOINT}${sep}mode=${encodeURIComponent(mode)}`, {
      method: 'GET',
    });
    const data = (await resp.json()) as { ok?: boolean; entries?: LeaderboardEntry[]; error?: string };
    if (!resp.ok || !data.ok) {
      return { ok: false, entries: [], error: data.error || '暂时无法获取云端排行榜' };
    }
    return { ok: true, entries: data.entries || [] };
  } catch {
    return { ok: false, entries: [], error: '网络波动或云端服务尚未连接，请稍后重试' };
  }
}

export async function submitScore(payload: SubmitScorePayload): Promise<SubmitScoreResponse> {
  try {
    const clientId = getOrCreateClientId();
    saveNickname(payload.nickname);
    const resp = await fetch(DEFAULT_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, clientId }),
    });
    const data = (await resp.json()) as SubmitScoreResponse;
    if (!resp.ok || !data.ok) {
      return { ok: false, rank: null, error: data.error || '提交成绩失败' };
    }
    return data;
  } catch {
    return { ok: false, rank: null, error: '网络异常，提交成绩失败，请稍后重试' };
  }
}
