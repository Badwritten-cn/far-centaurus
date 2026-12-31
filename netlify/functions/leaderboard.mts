import { getStore } from '@netlify/blobs';

type Mode = 'standard' | 'hardcore' | 'endless';

interface StoredEntry {
  id: string;
  clientId: string;
  nickname: string;
  mode: Mode;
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

const VALID_MODES = new Set<Mode>(['standard', 'hardcore', 'endless']);
const MAX_ENTRIES = 50;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: CORS_HEADERS });
}

function sanitizeNickname(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n\t<>]/g, '')
    .trim()
    .slice(0, 16);
  return cleaned || '匿名先驱';
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

async function readModeBoard(mode: Mode): Promise<StoredEntry[]> {
  const store = getStore('far-centaurus-leaderboard');
  const raw = await store.get(`board-${mode}`, { type: 'json' });
  if (!Array.isArray(raw)) return [];
  return raw as StoredEntry[];
}

async function writeModeBoard(mode: Mode, entries: StoredEntry[]): Promise<void> {
  const store = getStore('far-centaurus-leaderboard');
  await store.setJSON(`board-${mode}`, entries);
}

export default async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);

    if (req.method === 'GET') {
      const modeParam = (url.searchParams.get('mode') || 'standard') as Mode;
      const mode: Mode = VALID_MODES.has(modeParam) ? modeParam : 'standard';
      const entries = await readModeBoard(mode);
      return jsonResponse({
        ok: true,
        mode,
        total: entries.length,
        entries: entries.map((e, idx) => ({ ...e, rank: idx + 1 })),
      });
    }

    if (req.method === 'POST') {
      const body = (await req.json()) as Record<string, unknown>;
      const modeParam = String(body.mode || 'standard') as Mode;
      if (!VALID_MODES.has(modeParam)) {
        return jsonResponse({ ok: false, error: 'Invalid mode' }, 400);
      }

      const score = clampInt(body.score, 0, 5000000);
      if (score < 10) {
        return jsonResponse({ ok: false, error: 'Score too low to submit' }, 400);
      }

      const clientId = String(body.clientId || '')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 48);
      const nickname = sanitizeNickname(body.nickname);
      const chips = Array.isArray(body.chips)
        ? body.chips
            .map((c) => String(c).trim().slice(0, 18))
            .filter(Boolean)
            .slice(0, 8)
        : [];

      const entry: StoredEntry = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        clientId: clientId || `anon-${Date.now().toString(36)}`,
        nickname,
        mode: modeParam,
        score,
        grade: String(body.grade || 'B').slice(0, 24),
        arrived: Boolean(body.arrived),
        arrivalYear: clampInt(body.arrivalYear, 2050, 9999),
        lightYears: Math.max(0, Math.min(999, Number(Number(body.lightYears || 0).toFixed(2)))),
        endlessLoop: clampInt(body.endlessLoop, 1, 999),
        eraLevel: clampInt(body.eraLevel, 1, 5),
        maxCombo: clampInt(body.maxCombo, 0, 9999),
        bossesDefeated: clampInt(body.bossesDefeated, 0, 200),
        chips,
        updatedAt: new Date().toISOString(),
      };

      const board = await readModeBoard(modeParam);
      const existingIdx = board.findIndex((item) => item.clientId === entry.clientId);

      if (existingIdx >= 0) {
        // Keep highest score per player per mode; always allow nickname refresh
        if (entry.score >= board[existingIdx].score) {
          board[existingIdx] = entry;
        } else {
          board[existingIdx] = { ...board[existingIdx], nickname };
        }
      } else {
        board.push(entry);
      }

      board.sort((a, b) => b.score - a.score || a.arrivalYear - b.arrivalYear);
      const trimmed = board.slice(0, MAX_ENTRIES);
      await writeModeBoard(modeParam, trimmed);

      const rankIndex = trimmed.findIndex((item) => item.clientId === entry.clientId);
      const savedEntry = rankIndex >= 0 ? trimmed[rankIndex] : entry;

      return jsonResponse({
        ok: true,
        mode: modeParam,
        rank: rankIndex >= 0 ? rankIndex + 1 : null,
        isPersonalBest: existingIdx < 0 || entry.score >= savedEntry.score,
        entry: savedEntry,
        entries: trimmed.map((e, idx) => ({ ...e, rank: idx + 1 })),
      });
    }

    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return jsonResponse({ ok: false, error: message }, 500);
  }
};
