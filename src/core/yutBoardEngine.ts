import { YUT_RESULT, YUT_RESULT_META } from '../constants/commonCodes';

export const YUT_TOTAL_STATIONS = 50;
export const YUT_BASE_THROWS = 6;
export const YUT_MAX_BONUS_THROWS = 2;
export const YUT_TARGET_NUMBERS = 6;

export type StationContent = number | 'KKWANG';

export interface YutStation {
  id: number; // 0 ~ 49
  x: number; // 380x380 viewBox 좌표
  y: number;
  isCornerOrCenter: boolean;
  cornerLabel?: string; // 참먹이, 모, 뒷모, 앞모, 방
  content: StationContent; // 1~45 또는 'KKWANG'
  collectedOrder: number | null; // 1~6 채집 순번
  isBlocked: boolean; // 백도 도착으로 사용 불가(제외) 처리된 번호 칸
}

export interface YutStickState {
  id: number; // 0~3 (0번이 X 표기 백도 윷가락)
  isBackDoStick: boolean;
  isBelly: boolean; // true = 앞면(배·평평), false = 뒷면(등·둥근)
}

export type YutBannerKind = 'COLLECTED' | 'KKWANG_BONUS' | 'KKWANG_NO_BONUS' | 'DUPLICATE' | 'COMPLETED';

export interface YutLastThrowInfo {
  resultCode: YUT_RESULT;
  sticks: YutStickState[];
  fromPosition: number;
  toPosition: number;
  bannerKind: YutBannerKind;
  bannerText: string;
  lapCompleted: boolean;
}

export interface YutBoardState {
  stations: YutStation[]; // 50칸
  piecePosition: number; // -1 = 출발 대기, 0~49 = 말판 위 위치
  pathHistory: number[]; // 백도 후진 추적용 직전 이동 경로
  remainingThrows: number; // 남은 투구 횟수 (기본 6회)
  bonusThrowsGranted: number; // 꽝으로 추가 부여된 보너스 횟수 (최대 2회)
  totalThrowsUsed: number; // 누적 유효 투구(중복 무차감 제외)
  collectedNumbers: number[]; // 채집 순번대로 담긴 번호
  autoFilledNumbers: number[]; // 8회 소진 후 꽝 3회 이상으로 자동 보충된 번호
  isFinished: boolean;
  finalNumbers: number[] | null; // 오름차순 6개 번호
  lastThrow: YutLastThrowInfo | null;
  throwNonce: number; // 투구 애니메이션 트리거
}

/**
 * 50칸 확장 윷판 좌표 생성 (380 x 380 SVG 기준)
 * - 0: 우하단(참먹이/출발), 1~8: 우변, 9: 우상단(모), 10~17: 상변,
 * - 18: 좌상단(뒷모), 19~26: 좌변, 27: 좌하단(앞모), 28~36: 하변(9칸) -> 외곽 37칸
 * - 37: 중앙(방)
 * - 38~40: 모(9) -> 방(37) 대각선 3칸
 * - 41~43: 방(37) -> 앞모(27) 대각선 3칸
 * - 44~46: 뒷모(18) -> 방(37) 대각선 3칸
 * - 47~49: 방(37) -> 참먹이(0) 대각선 3칸
 * 총 37 + 1 + 12 = 50칸!
 */
export function buildYutStationGeometry(): Array<{
  id: number;
  x: number;
  y: number;
  isCornerOrCenter: boolean;
  cornerLabel?: string;
}> {
  const MIN = 36;
  const MAX = 344;
  const MID = 190;
  const stations: Array<{
    id: number;
    x: number;
    y: number;
    isCornerOrCenter: boolean;
    cornerLabel?: string;
  }> = [];

  const lerp = (a: number, b: number, t: number) => Math.round((a + (b - a) * t) * 10) / 10;

  // 0: 우하단 참먹이(출발)
  stations.push({ id: 0, x: MAX, y: MAX, isCornerOrCenter: true, cornerLabel: '참먹이' });

  // 1~8: 우변 (아래 -> 위, 9등분)
  for (let i = 1; i <= 8; i++) {
    stations.push({ id: i, x: MAX, y: lerp(MAX, MIN, i / 9), isCornerOrCenter: false });
  }

  // 9: 우상단 모 (지름길 1)
  stations.push({ id: 9, x: MAX, y: MIN, isCornerOrCenter: true, cornerLabel: '모' });

  // 10~17: 상변 (오른쪽 -> 왼쪽, 9등분)
  for (let i = 1; i <= 8; i++) {
    stations.push({ id: 9 + i, x: lerp(MAX, MIN, i / 9), y: MIN, isCornerOrCenter: false });
  }

  // 18: 좌상단 뒷모 (지름길 2)
  stations.push({ id: 18, x: MIN, y: MIN, isCornerOrCenter: true, cornerLabel: '뒷모' });

  // 19~26: 좌변 (위 -> 아래, 9등분)
  for (let i = 1; i <= 8; i++) {
    stations.push({ id: 18 + i, x: MIN, y: lerp(MIN, MAX, i / 9), isCornerOrCenter: false });
  }

  // 27: 좌하단 앞모
  stations.push({ id: 27, x: MIN, y: MAX, isCornerOrCenter: true, cornerLabel: '앞모' });

  // 28~36: 하변 (왼쪽 -> 오른쪽, 10등분 -> 9칸)
  for (let i = 1; i <= 9; i++) {
    stations.push({ id: 27 + i, x: lerp(MIN, MAX, i / 10), y: MAX, isCornerOrCenter: false });
  }

  // 37: 중앙 방 (지름길 3)
  stations.push({ id: 37, x: MID, y: MID, isCornerOrCenter: true, cornerLabel: '방' });

  // 38~40: 모(9) -> 방(37)
  for (let i = 1; i <= 3; i++) {
    stations.push({
      id: 37 + i,
      x: lerp(MAX, MID, i / 4),
      y: lerp(MIN, MID, i / 4),
      isCornerOrCenter: false,
    });
  }

  // 41~43: 방(37) -> 앞모(27)
  for (let i = 1; i <= 3; i++) {
    stations.push({
      id: 40 + i,
      x: lerp(MID, MIN, i / 4),
      y: lerp(MID, MAX, i / 4),
      isCornerOrCenter: false,
    });
  }

  // 44~46: 뒷모(18) -> 방(37)
  for (let i = 1; i <= 3; i++) {
    stations.push({
      id: 43 + i,
      x: lerp(MIN, MID, i / 4),
      y: lerp(MIN, MID, i / 4),
      isCornerOrCenter: false,
    });
  }

  // 47~49: 방(37) -> 참먹이(0)
  for (let i = 1; i <= 3; i++) {
    stations.push({
      id: 46 + i,
      x: lerp(MID, MAX, i / 4),
      y: lerp(MID, MAX, i / 4),
      isCornerOrCenter: false,
    });
  }

  return stations;
}

const STATION_GEOMETRY = buildYutStationGeometry();

function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 새로운 50칸 윷판 초기화 (1~45번 45칸 + 꽝 5칸 랜덤 배치)
 */
export function createYutBoardState(): YutBoardState {
  const contents: StationContent[] = [
    ...Array.from({ length: 45 }, (_, i) => i + 1),
    'KKWANG',
    'KKWANG',
    'KKWANG',
    'KKWANG',
    'KKWANG',
  ];
  const shuffledContents = shuffle(contents);

  const stations: YutStation[] = STATION_GEOMETRY.map((geo, idx) => ({
    ...geo,
    content: shuffledContents[idx],
    collectedOrder: null,
    isBlocked: false,
  }));

  return {
    stations,
    piecePosition: -1, // 출발 대기
    pathHistory: [],
    remainingThrows: YUT_BASE_THROWS,
    bonusThrowsGranted: 0,
    totalThrowsUsed: 0,
    collectedNumbers: [],
    autoFilledNumbers: [],
    isFinished: false,
    finalNumbers: null,
    lastThrow: null,
    throwNonce: 0,
  };
}

/**
 * 4개 윷가락(0번은 X 표기 백도 윷가락) 독립 50:50 공정 투구 시뮬레이션
 * 자연 확률: 도 18.75%, 개 37.5%, 걸 25.0%, 윷 6.25%, 모 6.25%, 백도 6.25%
 */
export function rollFourYutSticks(): { resultCode: YUT_RESULT; sticks: YutStickState[] } {
  const sticks: YutStickState[] = Array.from({ length: 4 }, (_, id) => ({
    id,
    isBackDoStick: id === 0,
    isBelly: Math.random() < 0.5,
  }));

  const bellyCount = sticks.filter((s) => s.isBelly).length;

  let resultCode: YUT_RESULT;
  if (bellyCount === 0) {
    resultCode = YUT_RESULT.Y05; // 모 (뒷면 4개 모두)
  } else if (bellyCount === 4) {
    resultCode = YUT_RESULT.Y04; // 윷 (앞면 4개 모두)
  } else if (bellyCount === 3) {
    resultCode = YUT_RESULT.Y03; // 걸
  } else if (bellyCount === 2) {
    resultCode = YUT_RESULT.Y02; // 개
  } else {
    // bellyCount === 1
    resultCode = sticks[0].isBelly ? YUT_RESULT.Y06 : YUT_RESULT.Y01; // X 윷가락만 배이면 백도, 아니면 도
  }

  return { resultCode, sticks };
}

/**
 * 현재 위치와 시작 분기(모·뒷모·방) 여부에 따른 1칸 전진 다음 칸 계산
 */
function getNextForwardStation(
  current: number,
  startedAtCorner: number,
  cameFromDiagonalTrToCenter: boolean
): { next: number; passedHome: boolean } {
  if (current === -1) {
    return { next: 1, passedHome: false };
  }

  // 모(9)에서 출발한 경우: 대각선 지름길(38->39->40->37) 진입
  if (current === 9) {
    if (startedAtCorner === 9) {
      return { next: 38, passedHome: false };
    }
    return { next: 10, passedHome: false };
  }

  // 뒷모(18)에서 출발한 경우: 대각선 지름길(44->45->46->37) 진입
  if (current === 18) {
    if (startedAtCorner === 18) {
      return { next: 44, passedHome: false };
    }
    return { next: 19, passedHome: false };
  }

  // 중앙 방(37) 분기:
  // - 방(37)에서 출발했거나 뒷모 대각선(46)에서 진입 시 참먹이 방향(47->48->49->0)
  // - 모 대각선(40)을 타고 통과 중일 때는 앞모 방향(41->42->43->27)
  if (current === 37) {
    if (startedAtCorner === 37 || !cameFromDiagonalTrToCenter) {
      return { next: 47, passedHome: false };
    }
    return { next: 41, passedHome: false };
  }

  // 대각선 세그먼트 진행
  if (current === 38) return { next: 39, passedHome: false };
  if (current === 39) return { next: 40, passedHome: false };
  if (current === 40) return { next: 37, passedHome: false };

  if (current === 41) return { next: 42, passedHome: false };
  if (current === 42) return { next: 43, passedHome: false };
  if (current === 43) return { next: 27, passedHome: false };

  if (current === 44) return { next: 45, passedHome: false };
  if (current === 45) return { next: 46, passedHome: false };
  if (current === 46) return { next: 37, passedHome: false };

  if (current === 47) return { next: 48, passedHome: false };
  if (current === 48) return { next: 49, passedHome: false };
  if (current === 49) return { next: 0, passedHome: true };

  // 외곽 하변 마지막(36) -> 참먹이(0) 완주 및 재출발 순환
  if (current === 36) {
    return { next: 0, passedHome: true };
  }

  // 일반 외곽 순차 진행 (0->1, 1->2, ..., 35->36)
  return { next: current + 1, passedHome: false };
}

/**
 * 1회 윷 던지기 실행 (순수 상태 전이)
 * - 완주 후 재출발 순환 지원
 * - 이미 채집한 번호 칸 도착 시 투구 횟수 무차감
 * - 꽝 칸 도착 시 최대 2회까지 보너스 투구 부여
 * - 6개 유효 번호 채집 즉시 종료
 * - 최대 투구 소진 시 미채집 번호대에서 부족분 자동 보충
 */
export function executeYutThrow(state: YutBoardState): YutBoardState {
  if (state.isFinished || state.remainingThrows <= 0) {
    return state;
  }

  const { resultCode, sticks } = rollFourYutSticks();
  const meta = YUT_RESULT_META[resultCode];
  const fromPos = state.piecePosition;

  let nextPos = fromPos;
  const nextHistory = [...state.pathHistory];
  let lapCompleted = false;

  if (meta.steps > 0) {
    // 전진 이동
    let cameFromTrDiag = fromPos >= 38 && fromPos <= 40;
    for (let s = 0; s < meta.steps; s++) {
      if (nextPos >= 0) {
        nextHistory.push(nextPos);
      }
      if (nextPos === 40) {
        cameFromTrDiag = true;
      }
      const stepRes = getNextForwardStation(nextPos, fromPos, cameFromTrDiag);
      nextPos = stepRes.next;
      if (stepRes.passedHome) {
        lapCompleted = true;
      }
    }
  } else {
    // 백도(Y06): 1칸 후진
    if (fromPos === -1) {
      // 출발 대기 상태에서 백도 -> 참먹이(0) 칸으로 진입
      nextPos = 0;
    } else if (nextHistory.length > 0) {
      nextPos = nextHistory.pop()!;
    } else if (fromPos === 0) {
      nextPos = 36;
    } else if (fromPos >= 1 && fromPos <= 36) {
      nextPos = fromPos - 1;
    } else {
      nextPos = 0;
    }
  }

  // 히스토리 길이 제한
  const trimmedHistory = nextHistory.slice(-24);

  const landedStation = state.stations[nextPos];
  const nextStations = state.stations.map((st) => ({ ...st }));
  const nextCollected = [...state.collectedNumbers];
  let nextRemainingThrows = state.remainingThrows;
  let nextBonusGranted = state.bonusThrowsGranted;
  let nextTotalThrowsUsed = state.totalThrowsUsed;
  let bannerKind: YutBannerKind = 'COLLECTED';
  let bannerText = '';

  const isBackDo = resultCode === YUT_RESULT.Y06;

  if (isBackDo) {
    // 백도(Y06): 꽝으로 처리 + 이동한 칸의 미채집 번호를 사용 불가(제외) 처리
    nextTotalThrowsUsed += 1;
    let blockedNumber: number | null = null;
    if (
      typeof landedStation.content === 'number' &&
      landedStation.collectedOrder === null &&
      !landedStation.isBlocked
    ) {
      nextStations[nextPos].isBlocked = true;
      blockedNumber = landedStation.content;
    }

    const blockText =
      blockedNumber !== null ? ` ${blockedNumber}번 사용 불가 ·` : '';

    if (nextBonusGranted < YUT_MAX_BONUS_THROWS) {
      nextBonusGranted += 1;
      bannerKind = 'KKWANG_BONUS';
      bannerText = `백도(X) 꽝!${blockText} 보너스 투구 1회 추가! (${nextBonusGranted}/${YUT_MAX_BONUS_THROWS})`;
    } else {
      nextRemainingThrows -= 1;
      bannerKind = 'KKWANG_NO_BONUS';
      bannerText = `백도(X) 꽝!${blockText} (보너스 최대 2회 사용 완료)`;
    }
  } else if (landedStation.content === 'KKWANG' || landedStation.isBlocked) {
    nextTotalThrowsUsed += 1;
    const reasonLabel = landedStation.isBlocked
      ? `사용 불가(${landedStation.content}번) 칸`
      : '꽝 칸';

    if (nextBonusGranted < YUT_MAX_BONUS_THROWS) {
      // 꽝 보너스 +1회 부여 (이번 1회 소모 + 보너스 1회 추가 -> 남은 횟수 유지)
      nextBonusGranted += 1;
      bannerKind = 'KKWANG_BONUS';
      bannerText = `${meta.name}! ${reasonLabel} 도착 — 꽝 처리 · 보너스 투구 1회 추가! (${nextBonusGranted}/${YUT_MAX_BONUS_THROWS})`;
    } else {
      nextRemainingThrows -= 1;
      bannerKind = 'KKWANG_NO_BONUS';
      bannerText = `${meta.name}! ${reasonLabel} 도착 — 아쉽지만 꽝! (보너스 최대 2회 사용 완료)`;
    }
  } else if (landedStation.collectedOrder !== null) {
    // v2.2 중복 번호 칸 무차감 규칙: 횟수 차감 없이 계속 진행
    bannerKind = 'DUPLICATE';
    bannerText = `${meta.name}! 이미 뽑은 ${landedStation.content}번 — 횟수 차감 없이 한 번 더!`;
  } else {
    // 신규 유효 번호 채집!
    const pickedNumber = landedStation.content;
    nextCollected.push(pickedNumber);
    nextStations[nextPos].collectedOrder = nextCollected.length;
    nextTotalThrowsUsed += 1;
    nextRemainingThrows -= 1;
    bannerKind = 'COLLECTED';
    const lapPrefix = lapCompleted ? '한 바퀴 완주! ' : '';
    bannerText = `${lapPrefix}${meta.name}! ${meta.description} → ${pickedNumber}번 획득!`;
  }

  let isFinished = false;
  let autoFilledNumbers: number[] = [];
  let finalNumbers: number[] | null = null;

  if (nextCollected.length >= YUT_TARGET_NUMBERS) {
    // 6개 채집 즉시 게임 종료
    isFinished = true;
    finalNumbers = [...nextCollected].slice(0, 6).sort((a, b) => a - b);
    bannerKind = 'COMPLETED';
    bannerText = `6개 번호 채집 완료! 행운의 번호가 확정되었습니다.`;
  } else if (nextRemainingThrows <= 0) {
    // 8회 소진 후 꽝 3회 이상으로 6개 미달 시 남은 사용 가능 번호대에서 자동 보충 (백도 제외 번호 배제)
    const collectedSet = new Set(nextCollected);
    const uncollected = nextStations
      .filter((st) => !st.isBlocked)
      .map((st) => st.content)
      .filter((c): c is number => typeof c === 'number' && !collectedSet.has(c));

    const needed = YUT_TARGET_NUMBERS - nextCollected.length;
    autoFilledNumbers = shuffle(uncollected).slice(0, needed);
    const combined = [...nextCollected, ...autoFilledNumbers];

    // 자동 보충된 번호도 보드 상태에 표시
    autoFilledNumbers.forEach((num, offset) => {
      const idx = nextStations.findIndex((st) => st.content === num);
      if (idx >= 0) {
        nextStations[idx].collectedOrder = nextCollected.length + offset + 1;
      }
    });

    isFinished = true;
    finalNumbers = combined.sort((a, b) => a - b);
    bannerKind = 'COMPLETED';
    bannerText = `투구 종료! 부족한 ${needed}개 번호가 남은 번호대에서 자동 완성되었습니다.`;
  }

  return {
    ...state,
    stations: nextStations,
    piecePosition: nextPos,
    pathHistory: trimmedHistory,
    remainingThrows: nextRemainingThrows,
    bonusThrowsGranted: nextBonusGranted,
    totalThrowsUsed: nextTotalThrowsUsed,
    collectedNumbers: isFinished ? [...nextCollected, ...autoFilledNumbers] : nextCollected,
    autoFilledNumbers,
    isFinished,
    finalNumbers,
    lastThrow: {
      resultCode,
      sticks,
      fromPosition: fromPos,
      toPosition: nextPos,
      bannerKind,
      bannerText,
      lapCompleted,
    },
    throwNonce: state.throwNonce + 1,
  };
}
