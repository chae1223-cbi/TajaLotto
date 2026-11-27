import { LOTTO_STAT, TUHO_ZONE, TUHO_ZONE_META } from '../constants/commonCodes';
import { selectBalancedSixFromPool, validateLottoNumbers } from './lottoValidator';

export const TUHO_TOTAL_ARROWS = 6;
// 빨간색 항아리 입호 구역 반경 (50 ± 14 => 36% ~ 64%, 총 28% 폭)
export const TUHO_RED_ZONE_HALF_WIDTH = 14;

export interface TuhoThrowRecord {
  arrowIndex: number; // 성공 화살 순번 (1 ~ 6, 꽝일 때는 0)
  cursorPos: number; // 0 ~ 100 (50 = 정중앙)
  zone: TUHO_ZONE;
  zoneLabel: string;
  isHit: boolean;
  number: number | null; // 입호 성공 시 1 ~ 45, 꽝이면 null
  potOffsetX: number; // SVG 항아리 입구 내 꽂힌 X 오프셋 (꽝이면 항아리 바깥쪽 오프셋)
  tiltDeg: number; // 화살 기울기
}

export interface TuhoGameState {
  arrowsRemaining: number; // 남은 입호 목표 발수 (6 -> 0)
  throws: TuhoThrowRecord[]; // 항아리에 명중해 꽂힌 화살 목록 (최대 6발)
  missCount: number; // 빨간색 구역 밖 꽝 횟수
  totalAttempts: number; // 총 던진 횟수
  isFinished: boolean;
  finalNumbers: number[] | null;
  lastThrow: TuhoThrowRecord | null;
  throwNonce: number;
  bannerText: string;
}

/**
 * 타이밍 게이지 위치(0~100)에 따른 투호 판정
 * - 빨간색 구역(36% ~ 64%)이면 입호 명중(T_BULLSEYE)
 * - 빨간색 구역 밖이면 무조건 꽝(T_MISS)
 */
export function classifyTuhoZone(cursorPos: number): TUHO_ZONE {
  const distFromCenter = Math.abs(cursorPos - 50);
  if (distFromCenter <= TUHO_RED_ZONE_HALF_WIDTH) {
    return TUHO_ZONE.T_BULLSEYE;
  }
  return TUHO_ZONE.T_MISS;
}

/**
 * 새로운 전통 투호 게임 상태 생성
 */
export function createTuhoGameState(): TuhoGameState {
  return {
    arrowsRemaining: TUHO_TOTAL_ARROWS,
    throws: [],
    missCount: 0,
    totalAttempts: 0,
    isFinished: false,
    finalNumbers: null,
    lastThrow: null,
    throwNonce: 0,
    bannerText: '화살표가 가운데 빨간색 구역에 올 때 던지세요! (빨간색 밖은 꽝)',
  };
}

/**
 * 빨간색 구역 내 타이밍 위치 + 실시간 밀리초 시드를 반영하면서
 * 6발 최종 조합이 통계 균형(S_PASS)을 충족하도록 다음 번호 1개 추출
 */
function pickTuhoArrowNumber(
  existingNumbers: number[],
  cursorPos: number,
  timestampMs: number
): number {
  const used = new Set(existingNumbers);
  const allAvailable = Array.from({ length: 45 }, (_, i) => i + 1).filter((n) => !used.has(n));

  // 빨간색 구역 내 세부 위치(36~64) + 밀리초 시드 기반 목표 번호대 계산
  const normalizedInRed = Math.max(
    0,
    Math.min(1, (cursorPos - (50 - TUHO_RED_ZONE_HALF_WIDTH)) / (TUHO_RED_ZONE_HALF_WIDTH * 2))
  );
  const posBucket = Math.max(1, Math.min(45, Math.round(normalizedInRed * 44) + 1));
  const msOffset = timestampMs % 23;
  const targetAnchor = ((posBucket + msOffset - 1) % 45) + 1;

  const sortCandidates = (pool: number[]) => {
    return [...pool].sort((a, b) => {
      const distA = Math.min(Math.abs(a - targetAnchor), 45 - Math.abs(a - targetAnchor));
      const distB = Math.min(Math.abs(b - targetAnchor), 45 - Math.abs(b - targetAnchor));
      return distA - distB;
    });
  };

  // 마지막 6번째 입호 화살: 기존 5개와 합쳐 S_PASS를 통과하는 가장 가까운 번호 선택
  if (existingNumbers.length === TUHO_TOTAL_ARROWS - 1) {
    const sorted = sortCandidates(allAvailable);
    for (const candidate of sorted) {
      if (validateLottoNumbers([...existingNumbers, candidate]).status === LOTTO_STAT.S_PASS) {
        return candidate;
      }
    }
    return sorted[0];
  }

  // 1~5번째 입호 화살: 향후 S_PASS 완성이 가능한 후보 중에서 타이밍 친화 번호 선택
  const sorted = sortCandidates(allAvailable);
  const remainingSlotsAfterThis = TUHO_TOTAL_ARROWS - existingNumbers.length - 1;

  for (const candidate of sorted.slice(0, 20)) {
    const tentative = [...existingNumbers, candidate];
    const restPool = allAvailable.filter((n) => n !== candidate);

    let feasible = false;
    for (let t = 0; t < 60; t++) {
      const pickedRest: number[] = [];
      const tempSet = new Set<number>();
      while (pickedRest.length < remainingSlotsAfterThis) {
        const idx = Math.floor(Math.random() * restPool.length);
        const val = restPool[idx];
        if (!tempSet.has(val)) {
          tempSet.add(val);
          pickedRest.push(val);
        }
      }
      if (validateLottoNumbers([...tentative, ...pickedRest]).status === LOTTO_STAT.S_PASS) {
        feasible = true;
        break;
      }
    }

    if (feasible) {
      return candidate;
    }
  }

  const balanced = selectBalancedSixFromPool([...existingNumbers, ...sorted.slice(0, 12)]);
  const fallback = balanced.find((n) => !used.has(n));
  return fallback ?? sorted[0];
}

/**
 * 화살 1발 투척 실행 (순수 상태 전이)
 * - 빨간색 구역 명중: 항아리에 화살이 꽂히며 번호 1개 획득 (6발 입호 시 완료)
 * - 빨간색 구역 밖: 꽝 처리 (번호 미획득, 항아리 밖으로 빗나감, 다시 던져 6발 채집)
 */
export function executeTuhoThrow(
  state: TuhoGameState,
  cursorPos: number,
  timestampMs: number = Date.now()
): TuhoGameState {
  if (state.isFinished || state.arrowsRemaining <= 0) {
    return state;
  }

  const clampedPos = Math.max(0, Math.min(100, cursorPos));
  const zone = classifyTuhoZone(clampedPos);
  const zoneMeta = TUHO_ZONE_META[zone];
  const nextTotalAttempts = state.totalAttempts + 1;

  // 빨간색 구역 밖 -> 꽝! (항아리에 들어가지 않음)
  if (zone === TUHO_ZONE.T_MISS) {
    const missSide = clampedPos < 50 ? -1 : 1;
    const missOffsetX = missSide * (76 + Math.min(34, Math.abs(clampedPos - 50) * 0.7));
    const missRecord: TuhoThrowRecord = {
      arrowIndex: 0,
      cursorPos: clampedPos,
      zone,
      zoneLabel: zoneMeta.label,
      isHit: false,
      number: null,
      potOffsetX: Math.round(missOffsetX),
      tiltDeg: missSide * 38,
    };

    const nextMissCount = state.missCount + 1;
    return {
      ...state,
      missCount: nextMissCount,
      totalAttempts: nextTotalAttempts,
      lastThrow: missRecord,
      throwNonce: state.throwNonce + 1,
      bannerText: `꽝! 항아리 밖으로 빗나갔습니다. 빨간색 구역에 맞춰 다시 던져보세요!`,
    };
  }

  // 빨간색 구역 명중 -> 항아리 입호 성공!
  const existingNumbers = state.throws
    .map((t) => t.number)
    .filter((n): n is number => n !== null);
  const pickedNumber = pickTuhoArrowNumber(existingNumbers, clampedPos, timestampMs);

  const arrowIndex = state.throws.length + 1;
  // 항아리 입구 안쪽(-24 ~ +24px)에 자연스럽게 꽂힘
  const potOffsetX =
    Math.round(((clampedPos - 50) / TUHO_RED_ZONE_HALF_WIDTH) * 22 * 10) / 10;
  const tiltDeg =
    Math.round(((clampedPos - 50) / TUHO_RED_ZONE_HALF_WIDTH) * 9 * 10) / 10;

  const hitRecord: TuhoThrowRecord = {
    arrowIndex,
    cursorPos: clampedPos,
    zone,
    zoneLabel: zoneMeta.label,
    isHit: true,
    number: pickedNumber,
    potOffsetX,
    tiltDeg,
  };

  const nextThrows = [...state.throws, hitRecord];
  const nextRemaining = state.arrowsRemaining - 1;
  const isFinished = nextRemaining <= 0;

  let finalNumbers: number[] | null = null;
  if (isFinished) {
    const rawSix = nextThrows
      .map((t) => t.number)
      .filter((n): n is number => n !== null)
      .sort((a, b) => a - b);
    finalNumbers =
      validateLottoNumbers(rawSix).status === LOTTO_STAT.S_PASS
        ? rawSix
        : selectBalancedSixFromPool(rawSix);
  }

  const bannerText = isFinished
    ? `6발 모두 항아리 입호 완료! (꽝 ${state.missCount}회) 황금구간 번호가 확정되었습니다!`
    : `입호 명중! ${arrowIndex}번 화살이 항아리에 꽂혔습니다 → ${pickedNumber}번 획득!`;

  return {
    ...state,
    arrowsRemaining: nextRemaining,
    throws: nextThrows,
    totalAttempts: nextTotalAttempts,
    isFinished,
    finalNumbers,
    lastThrow: hitRecord,
    throwNonce: state.throwNonce + 1,
    bannerText,
  };
}
