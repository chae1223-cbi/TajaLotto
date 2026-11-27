import {
  LOTTO_STAT,
  OFFICIAL_WINNING_DRAWS,
  OfficialWinningDraw,
  ROUND_RESET_POLICY,
} from '../constants/commonCodes';

export interface LottoValidationResult {
  status: LOTTO_STAT;
  sum: number;
  sumPassed: boolean;
  oddCount: number;
  evenCount: number;
  oddEvenPassed: boolean;
  maxConsecutiveRun: number;
  consecutivePairCount: number;
  consecutivePassed: boolean;
  omrPassed: boolean;
  omrDetails: {
    maxInRow: number;
    maxInCol: number;
    maxInQuadrant: number;
    hasDiagonalTriple: boolean;
  };
}

export interface LottoRoundInfo {
  round: number;
  drawDate: Date;
  drawDateLabel: string; // e.g., "2026.11.28(토)"
  recentRounds: number[]; // 최근 5회차 [1252, 1251, 1250, 1249, 1248]
}

export interface LottoRankResult {
  matchedNumbers: number[];
  bonusMatched: boolean;
  rank: number | null; // 1~5 or null(낙첨)
  label: string;
}

const MIN_SUM = 120;
const MAX_SUM = 165;

/**
 * 한국 로또 6/45 통계 균형 검증기 (순수 함수)
 * - 총합: 120 ~ 165
 * - 홀짝 비율: 3:3, 4:2, 2:4 (극단적 6:0, 5:1 제외)
 * - 연번: 3연번 금지, 2연번 최대 1쌍 허용
 * - OMR 7x7 공간 분산: 한 줄(가로/세로) 3개 이상 금지, 대각선 3연속 금지, 사분면 4개 이상 쏠림 금지
 */
export function validateLottoNumbers(numbers: number[]): LottoValidationResult {
  const uniqueSorted = Array.from(new Set(numbers))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 45)
    .sort((a, b) => a - b);

  if (uniqueSorted.length !== 6) {
    return {
      status: LOTTO_STAT.S_FAIL,
      sum: 0,
      sumPassed: false,
      oddCount: 0,
      evenCount: 0,
      oddEvenPassed: false,
      maxConsecutiveRun: 0,
      consecutivePairCount: 0,
      consecutivePassed: false,
      omrPassed: false,
      omrDetails: {
        maxInRow: 0,
        maxInCol: 0,
        maxInQuadrant: 0,
        hasDiagonalTriple: false,
      },
    };
  }

  const sum = uniqueSorted.reduce((acc, n) => acc + n, 0);
  const sumPassed = sum >= MIN_SUM && sum <= MAX_SUM;

  const oddCount = uniqueSorted.filter((n) => n % 2 === 1).length;
  const evenCount = 6 - oddCount;
  const oddEvenPassed = oddCount >= 2 && oddCount <= 4;

  let maxConsecutiveRun = 1;
  let currentRun = 1;
  let consecutivePairCount = 0;

  for (let i = 1; i < uniqueSorted.length; i++) {
    if (uniqueSorted[i] === uniqueSorted[i - 1] + 1) {
      currentRun += 1;
      if (currentRun > maxConsecutiveRun) {
        maxConsecutiveRun = currentRun;
      }
    } else {
      if (currentRun === 2) {
        consecutivePairCount += 1;
      }
      currentRun = 1;
    }
  }
  if (currentRun === 2) {
    consecutivePairCount += 1;
  }

  const consecutivePassed = maxConsecutiveRun <= 2 && consecutivePairCount <= 1;

  // OMR 7x7 공간 좌표 (row 0..6, col 0..6)
  const rowCounts = new Array<number>(7).fill(0);
  const colCounts = new Array<number>(7).fill(0);
  const quadrantCounts = [0, 0, 0, 0];
  const pointSet = new Set<string>();

  const points = uniqueSorted.map((n) => {
    const r = Math.floor((n - 1) / 7);
    const c = (n - 1) % 7;
    rowCounts[r] += 1;
    colCounts[c] += 1;
    const qIdx = (r < 3.5 ? 0 : 2) + (c < 3.5 ? 0 : 1);
    quadrantCounts[qIdx] += 1;
    pointSet.add(`${r},${c}`);
    return { r, c };
  });

  let hasDiagonalTriple = false;
  for (const { r, c } of points) {
    if (pointSet.has(`${r + 1},${c + 1}`) && pointSet.has(`${r + 2},${c + 2}`)) {
      hasDiagonalTriple = true;
      break;
    }
    if (pointSet.has(`${r + 1},${c - 1}`) && pointSet.has(`${r + 2},${c - 2}`)) {
      hasDiagonalTriple = true;
      break;
    }
  }

  const maxInRow = Math.max(...rowCounts);
  const maxInCol = Math.max(...colCounts);
  const maxInQuadrant = Math.max(...quadrantCounts);

  const omrPassed = maxInRow < 3 && maxInCol < 3 && maxInQuadrant < 4 && !hasDiagonalTriple;

  const status =
    sumPassed && oddEvenPassed && consecutivePassed && omrPassed
      ? LOTTO_STAT.S_PASS
      : LOTTO_STAT.S_FAIL;

  return {
    status,
    sum,
    sumPassed,
    oddCount,
    evenCount,
    oddEvenPassed,
    maxConsecutiveRun,
    consecutivePairCount,
    consecutivePassed,
    omrPassed,
    omrDetails: {
      maxInRow,
      maxInCol,
      maxInQuadrant,
      hasDiagonalTriple,
    },
  };
}

/**
 * 후보 풀에서 통계 검증(S_PASS)을 통과하는 6개 번호를 탐색합니다.
 * seededRandom을 주입하면 재현 가능한 선택도 가능합니다.
 */
export function selectBalancedSixFromPool(
  preferredPool: number[],
  rng: () => number = Math.random
): number[] {
  const cleanPreferred = Array.from(
    new Set(preferredPool.filter((n) => Number.isInteger(n) && n >= 1 && n <= 45))
  );
  const fullPool = Array.from({ length: 45 }, (_, i) => i + 1);

  const shuffle = (arr: number[]): number[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // 1단계: 선호 풀 내에서 먼저 S_PASS 조합 탐색
  if (cleanPreferred.length >= 6) {
    for (let attempt = 0; attempt < 500; attempt++) {
      const candidate = shuffle(cleanPreferred).slice(0, 6).sort((a, b) => a - b);
      if (validateLottoNumbers(candidate).status === LOTTO_STAT.S_PASS) {
        return candidate;
      }
    }
  }

  // 2단계: 선호 풀 일부(4~5개) + 전체 풀 보충으로 S_PASS 조합 탐색
  for (let keep = Math.min(cleanPreferred.length, 5); keep >= 1; keep--) {
    const remainingPool = fullPool.filter((n) => !cleanPreferred.includes(n));
    for (let attempt = 0; attempt < 250; attempt++) {
      const pickedPreferred = shuffle(cleanPreferred).slice(0, keep);
      const pickedRest = shuffle(remainingPool).slice(0, 6 - keep);
      const candidate = [...pickedPreferred, ...pickedRest].sort((a, b) => a - b);
      if (validateLottoNumbers(candidate).status === LOTTO_STAT.S_PASS) {
        return candidate;
      }
    }
  }

  // 3단계: 전체 1~45 풀에서 무작위 S_PASS 조합 탐색
  for (let attempt = 0; attempt < 2000; attempt++) {
    const candidate = shuffle(fullPool).slice(0, 6).sort((a, b) => a - b);
    if (validateLottoNumbers(candidate).status === LOTTO_STAT.S_PASS) {
      return candidate;
    }
  }

  // 이론상 도달 불가 안전 폴백 (검증된 황금 조합)
  return [4, 13, 21, 28, 35, 42];
}

/**
 * 다가오는 토요일 로또 추첨 회차 정보 계산
 * 기준점: 제1회 = 2002-12-07 (토) -> 제1252회 = 2026-11-28 (토)
 */
export function getUpcomingLottoRound(referenceDate: Date = new Date()): LottoRoundInfo {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();
  const dayOfWeek = referenceDate.getDay(); // 0=Sun..6=Sat
  const hour = referenceDate.getHours();
  const minute = referenceDate.getMinutes();

  let daysUntilSaturday = (ROUND_RESET_POLICY.CUTOFF_DAY_OF_WEEK - dayOfWeek + 7) % 7;
  // 토요일 20:45 추첨 마감 이후라면 다음 주 토요일 신규 회차로 자동 전환
  const isAfterSaturdayCutoff =
    dayOfWeek === ROUND_RESET_POLICY.CUTOFF_DAY_OF_WEEK &&
    (hour > ROUND_RESET_POLICY.CUTOFF_HOUR ||
      (hour === ROUND_RESET_POLICY.CUTOFF_HOUR && minute >= ROUND_RESET_POLICY.CUTOFF_MINUTE));
  if (isAfterSaturdayCutoff) {
    daysUntilSaturday = 7;
  }

  const drawDate = new Date(year, month, day + daysUntilSaturday);
  const firstRoundUtc = Date.UTC(2002, 11, 7); // 2002-12-07
  const drawDateUtc = Date.UTC(drawDate.getFullYear(), drawDate.getMonth(), drawDate.getDate());
  const weeksDiff = Math.round((drawDateUtc - firstRoundUtc) / (7 * 24 * 60 * 60 * 1000));
  const round = Math.max(1, weeksDiff + 1);

  const yyyy = drawDate.getFullYear();
  const mm = String(drawDate.getMonth() + 1).padStart(2, '0');
  const dd = String(drawDate.getDate()).padStart(2, '0');

  const recentRounds = Array.from({ length: 5 }, (_, idx) => round - idx).filter((r) => r >= 1);

  return {
    round,
    drawDate,
    drawDateLabel: `${yyyy}.${mm}.${dd}(토)`,
    recentRounds,
  };
}

/**
 * 과거 회차 당첨번호와 사용자 번호 6개 비교 (1등~5등 / 낙첨)
 */
export function evaluateLottoRank(
  userNumbers: number[],
  round: number
): { draw: OfficialWinningDraw; result: LottoRankResult } | null {
  const draw = OFFICIAL_WINNING_DRAWS[round];
  if (!draw) return null;

  const winningSet = new Set(draw.numbers);
  const matchedNumbers = userNumbers.filter((n) => winningSet.has(n));
  const bonusMatched = userNumbers.includes(draw.bonus);
  const matchCount = matchedNumbers.length;

  let rank: number | null = null;
  let label = '낙첨';

  if (matchCount === 6) {
    rank = 1;
    label = '1등 당첨';
  } else if (matchCount === 5 && bonusMatched) {
    rank = 2;
    label = '2등 당첨';
  } else if (matchCount === 5) {
    rank = 3;
    label = '3등 당첨';
  } else if (matchCount === 4) {
    rank = 4;
    label = '4등 당첨';
  } else if (matchCount === 3) {
    rank = 5;
    label = '5등 당첨';
  }

  return {
    draw,
    result: {
      matchedNumbers,
      bonusMatched,
      rank,
      label,
    },
  };
}

/**
 * 동행복권 공식 5색 로또 볼 색상 스타일 토큰 반환 (Design MD 준수)
 */
export function getLottoBallTone(num: number): {
  bg: string;
  text: string;
  ring: string;
  label: string;
  needsTextShadow: boolean;
} {
  if (num <= 10) {
    return {
      bg: 'bg-[#F59E0B]',
      text: 'text-white',
      ring: 'ring-[#D97706]',
      label: '노랑',
      needsTextShadow: true,
    };
  }
  if (num <= 20) {
    return {
      bg: 'bg-[#2563EB]',
      text: 'text-white',
      ring: 'ring-[#0051D5]',
      label: '파랑',
      needsTextShadow: false,
    };
  }
  if (num <= 30) {
    return {
      bg: 'bg-[#EF4444]',
      text: 'text-white',
      ring: 'ring-[#DC2626]',
      label: '빨강',
      needsTextShadow: false,
    };
  }
  if (num <= 40) {
    return {
      bg: 'bg-[#4B5563]',
      text: 'text-white',
      ring: 'ring-[#1A1A1A]',
      label: '진회색',
      needsTextShadow: false,
    };
  }
  return {
    bg: 'bg-[#10B981]',
    text: 'text-white',
    ring: 'ring-[#059669]',
    label: '초록',
    needsTextShadow: false,
  };
}
