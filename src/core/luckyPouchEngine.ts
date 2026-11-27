import { POUCH_SYMBOLS } from '../constants/commonCodes';
import { selectBalancedSixFromPool } from './lottoValidator';

export const POUCH_TOTAL_PAIRS = 6;

export interface PouchCard {
  id: number; // 0 ~ 11
  pairId: number; // 0 ~ 5
  hanja: string;
  name: string;
  accentHex: string;
  bgTintHex: string;
  lottoNumber: number; // 1 ~ 45 (통계 균형 검증 완료 번호)
  isFlipped: boolean;
  isMatched: boolean;
}

export interface LuckyPouchState {
  cards: PouchCard[];
  flippedIds: number[]; // 현재 열려 있는 미매칭 카드 ID (최대 2개)
  attempts: number;
  matchedPairs: number;
  collectedNumbers: number[]; // 짝 맞춘 순서대로 채집된 번호
  isMismatchLocked: boolean; // 오답 시 0.7초간 확인 후 닫히기 전 잠금
  isCompleted: boolean;
  finalNumbers: number[] | null; // 오름차순 6개 확정 번호
  lastEventKind: 'IDLE' | 'FIRST' | 'MATCH' | 'MISMATCH' | 'COMPLETED';
  lastEventText: string;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 12장(6쌍) 복주머니 카드 판 초기화
 * - 6쌍에는 통계 균형 검증(S_PASS)을 통과한 6개 로또 번호가 배정됨
 */
export function createLuckyPouchState(): LuckyPouchState {
  const fullPool = Array.from({ length: 45 }, (_, i) => i + 1);
  const balancedSix = shuffle(selectBalancedSixFromPool(fullPool));

  const rawCards: Omit<PouchCard, 'id'>[] = [];
  POUCH_SYMBOLS.forEach((sym, idx) => {
    const lottoNumber = balancedSix[idx];
    for (let copy = 0; copy < 2; copy++) {
      rawCards.push({
        pairId: sym.pairId,
        hanja: sym.hanja,
        name: sym.name,
        accentHex: sym.accentHex,
        bgTintHex: sym.bgTintHex,
        lottoNumber,
        isFlipped: false,
        isMatched: false,
      });
    }
  });

  const shuffledCards: PouchCard[] = shuffle(rawCards).map((card, id) => ({
    ...card,
    id,
  }));

  return {
    cards: shuffledCards,
    flippedIds: [],
    attempts: 0,
    matchedPairs: 0,
    collectedNumbers: [],
    isMismatchLocked: false,
    isCompleted: false,
    finalNumbers: null,
    lastEventKind: 'IDLE',
    lastEventText: '복주머니 2장을 뒤집어 같은 전통 문양 짝을 찾아보세요!',
  };
}

export interface FlipPouchOutcome {
  state: LuckyPouchState;
  result: 'IGNORED' | 'FIRST' | 'MATCH' | 'MISMATCH' | 'COMPLETED';
}

/**
 * 복주머니 카드 1장 뒤집기 (순수 상태 전이)
 */
export function flipPouchCard(state: LuckyPouchState, cardId: number): FlipPouchOutcome {
  if (state.isCompleted || state.isMismatchLocked) {
    return { state, result: 'IGNORED' };
  }

  const target = state.cards[cardId];
  if (!target || target.isMatched || target.isFlipped) {
    return { state, result: 'IGNORED' };
  }

  const nextCards = state.cards.map((c) =>
    c.id === cardId ? { ...c, isFlipped: true } : c
  );

  // 첫 번째 카드 선택
  if (state.flippedIds.length === 0) {
    return {
      state: {
        ...state,
        cards: nextCards,
        flippedIds: [cardId],
        lastEventKind: 'FIRST',
        lastEventText: `${target.name}(${target.hanja})을(를) 열었습니다. 같은 짝을 찾아보세요!`,
      },
      result: 'FIRST',
    };
  }

  // 두 번째 카드 선택 -> 짝 판정
  const firstId = state.flippedIds[0];
  const firstCard = nextCards[firstId];
  const nextAttempts = state.attempts + 1;

  if (firstCard.pairId === target.pairId) {
    const matchedCards = nextCards.map((c) =>
      c.id === firstId || c.id === cardId
        ? { ...c, isFlipped: true, isMatched: true }
        : c
    );
    const nextCollected = [...state.collectedNumbers, target.lottoNumber];
    const nextMatchedPairs = state.matchedPairs + 1;
    const isCompleted = nextMatchedPairs >= POUCH_TOTAL_PAIRS;
    const finalNumbers = isCompleted ? [...nextCollected].sort((a, b) => a - b) : null;

    return {
      state: {
        ...state,
        cards: matchedCards,
        flippedIds: [],
        attempts: nextAttempts,
        matchedPairs: nextMatchedPairs,
        collectedNumbers: nextCollected,
        isCompleted,
        finalNumbers,
        lastEventKind: isCompleted ? 'COMPLETED' : 'MATCH',
        lastEventText: isCompleted
          ? `6쌍 모두 완성! 황금구간 행운 번호 6개가 확정되었습니다!`
          : `${target.name}(${target.hanja}) 짝 맞춤! 행운 번호 ${target.lottoNumber}번 획득!`,
      },
      result: isCompleted ? 'COMPLETED' : 'MATCH',
    };
  }

  // 불일치 -> 잠시 보여준 뒤 닫힘
  return {
    state: {
      ...state,
      cards: nextCards,
      flippedIds: [firstId, cardId],
      attempts: nextAttempts,
      isMismatchLocked: true,
      lastEventKind: 'MISMATCH',
      lastEventText: `짝이 다릅니다. ${firstCard.name}·${target.name} 위치를 기억해 보세요!`,
    },
    result: 'MISMATCH',
  };
}

/**
 * 불일치 카드 2장 다시 덮기
 */
export function resolvePouchMismatch(state: LuckyPouchState): LuckyPouchState {
  if (!state.isMismatchLocked) return state;

  const flippedSet = new Set(state.flippedIds);
  const nextCards = state.cards.map((c) =>
    flippedSet.has(c.id) && !c.isMatched ? { ...c, isFlipped: false } : c
  );

  return {
    ...state,
    cards: nextCards,
    flippedIds: [],
    isMismatchLocked: false,
  };
}
