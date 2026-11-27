import { GAME_MODE, HISTORY_POLICY } from '../constants/commonCodes';

export interface SavedLottoGame {
  id: string;
  round: number;
  mode: GAME_MODE;
  numbers: number[]; // 오름차순 6개
  savedAt: string; // ISO string
}

export type RoundHistoryMap = Record<number, SavedLottoGame[]>;

export interface SaveGameResult {
  saved: boolean;
  reason?: 'DUPLICATE' | 'INVALID';
  evictedOldest?: boolean;
  history: RoundHistoryMap;
}

const STORAGE_KEY = 'lucky_3way_lotto_history_v2';
const LAST_ROUND_KEY = 'lucky_3way_lotto_last_round_v2';

function makeSignature(numbers: number[]): string {
  return [...numbers].sort((a, b) => a - b).join('-');
}

/**
 * 최근 5회차(activeRound ~ activeRound - 4)만 남기고 오래된 회차 자동 삭제
 */
export function pruneHistoryRounds(
  history: RoundHistoryMap,
  activeRound: number
): RoundHistoryMap {
  const minRound = activeRound - (HISTORY_POLICY.MAX_ROUNDS - 1);
  const pruned: RoundHistoryMap = {};

  for (const key of Object.keys(history)) {
    const r = Number(key);
    if (!Number.isNaN(r) && r >= minRound && r <= activeRound) {
      pruned[r] = history[r].slice(0, HISTORY_POLICY.MAX_GAMES_PER_ROUND);
    }
  }
  return pruned;
}

/**
 * LocalStorage에서 회차별 보관함 불러오기 및 5회차 자동 정리
 */
export function loadHistory(activeRound: number): RoundHistoryMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as RoundHistoryMap;
    if (!parsed || typeof parsed !== 'object') return {};
    const pruned = pruneHistoryRounds(parsed, activeRound);
    persistHistory(pruned);
    return pruned;
  } catch {
    return {};
  }
}

function persistHistory(history: RoundHistoryMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Private browsing or quota exceeded
  }
}

/**
 * 자동 회차 전환 감지 (토요일 20:45 추첨 마감 후 신규 회차 진입 여부 확인)
 */
export function syncActiveRoundTransition(activeRound: number): {
  transitioned: boolean;
  previousRound: number | null;
} {
  try {
    const rawPrev = window.localStorage.getItem(LAST_ROUND_KEY);
    const prevRound = rawPrev ? Number(rawPrev) : null;
    window.localStorage.setItem(LAST_ROUND_KEY, String(activeRound));

    if (prevRound !== null && !Number.isNaN(prevRound) && prevRound < activeRound) {
      return { transitioned: true, previousRound: prevRound };
    }
    return { transitioned: false, previousRound: prevRound };
  } catch {
    return { transitioned: false, previousRound: null };
  }
}

/**
 * 현재 회차에 게임 저장
 * - 동일 6개 번호 조합 중복 등록 차단
 * - 회차당 최대 10게임 유지 (초과 시 해당 회차 내 가장 오래된 게임 자동 삭제)
 * - 최근 5회차만 유지
 */
export function saveGameToHistory(
  activeRound: number,
  targetRound: number,
  mode: GAME_MODE,
  numbers: number[]
): SaveGameResult {
  const sorted = Array.from(new Set(numbers))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 45)
    .sort((a, b) => a - b);

  const current = loadHistory(activeRound);
  if (sorted.length !== 6) {
    return { saved: false, reason: 'INVALID', history: current };
  }

  const roundList = current[targetRound] ? [...current[targetRound]] : [];
  const sig = makeSignature(sorted);

  if (roundList.some((item) => makeSignature(item.numbers) === sig)) {
    return { saved: false, reason: 'DUPLICATE', history: current };
  }

  const newGame: SavedLottoGame = {
    id: `${targetRound}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    round: targetRound,
    mode,
    numbers: sorted,
    savedAt: new Date().toISOString(),
  };

  // 최신 항목을 맨 위에 추가, 10개 초과 시 맨 아래(가장 오래된 게임) 자동 삭제
  const updatedList = [newGame, ...roundList];
  let evictedOldest = false;
  if (updatedList.length > HISTORY_POLICY.MAX_GAMES_PER_ROUND) {
    updatedList.length = HISTORY_POLICY.MAX_GAMES_PER_ROUND;
    evictedOldest = true;
  }

  const nextHistory = pruneHistoryRounds(
    {
      ...current,
      [targetRound]: updatedList,
    },
    activeRound
  );

  persistHistory(nextHistory);

  return {
    saved: true,
    evictedOldest,
    history: nextHistory,
  };
}

/**
 * 저장된 개별 게임 삭제
 */
export function deleteGameFromHistory(
  activeRound: number,
  round: number,
  gameId: string
): RoundHistoryMap {
  const current = loadHistory(activeRound);
  const roundList = current[round] ?? [];
  const filtered = roundList.filter((item) => item.id !== gameId);

  const nextHistory: RoundHistoryMap = {
    ...current,
    [round]: filtered,
  };

  if (filtered.length === 0) {
    delete nextHistory[round];
  }

  const pruned = pruneHistoryRounds(nextHistory, activeRound);
  persistHistory(pruned);
  return pruned;
}

/**
 * 선택한 특정 회차의 저장 게임을 모두 초기화 (다른 회차 보관함은 보존)
 */
export function clearRoundHistory(
  activeRound: number,
  targetRound: number
): RoundHistoryMap {
  const current = loadHistory(activeRound);
  const nextHistory: RoundHistoryMap = { ...current };
  delete nextHistory[targetRound];

  const pruned = pruneHistoryRounds(nextHistory, activeRound);
  persistHistory(pruned);
  return pruned;
}
