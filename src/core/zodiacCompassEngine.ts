import {
  FIVE_ELEM,
  FIVE_ELEM_META,
  HEAVENLY_STEMS,
  HEAVENLY_STEMS_HANJA,
  LOTTO_STAT,
  SEED_FACTOR,
  ZODIAC_12,
  ZODIAC_12_LIST,
  ZODIAC_12_MAP,
  ZodiacMeta,
} from '../constants/commonCodes';
import { validateLottoNumbers } from './lottoValidator';

export interface GanjiInfo {
  stem: string;
  stemHanja: string;
  branch: string;
  branchHanja: string;
  zodiac: ZodiacMeta;
  label: string; // 예: "갑자(甲子)"
}

export interface CompassPillar {
  order: number; // 1 ~ 6
  roleTitle: string; // 예: "내 띠·생시", "삼합 첫째" ...
  seedFactor: SEED_FACTOR;
  zodiac: ZodiacMeta;
  element: FIVE_ELEM;
  elementLabel: string; // 예: "수(水) · 끝수 1,6"
  pointerAngleDeg: number; // 외륜 12지간 방위각 (0 = 12시 자방위, 시계방향 30도 간격)
  rawDialNumber: number; // 나침반 정지 지점 안쪽 원판 눈금 (1~45)
  finalNumber: number; // 오행 끝수 및 통계 균형 보정 최종 번호 (1~45)
}

export interface ZodiacCompassResult {
  birthDate: string;
  birthHourCode: ZODIAC_12 | 'UNKNOWN';
  birthYearZodiac: ZodiacMeta;
  birthDayGanji: GanjiInfo;
  drawDateGanji: GanjiInfo;
  currentTimeZodiac: ZodiacMeta;
  extractedAtLabel: string;
  targetWheelAngleDeg: number; // CSS transform 회전 각도
  pillars: CompassPillar[];
  numbers: number[]; // 오름차순 6개 번호
}

/**
 * 그레고리력 날짜 -> 율리우스 적일(JDN) 계산
 */
function toJulianDayNumber(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * 날짜의 정확한 60갑자 일진(천간+지지) 산출
 * 검증: 2000-01-01 JDN=2451545 -> (2451545+49)%60 = 54 (무오 戊午)
 */
export function getDayGanji(date: Date): GanjiInfo {
  const jdn = toJulianDayNumber(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const stemIdx = (((jdn + 49) % 10) + 10) % 10;
  const branchIdx = (((jdn + 49) % 12) + 12) % 12;
  const zodiac = ZODIAC_12_LIST[branchIdx];
  const stem = HEAVENLY_STEMS[stemIdx];
  const stemHanja = HEAVENLY_STEMS_HANJA[stemIdx];

  return {
    stem,
    stemHanja,
    branch: zodiac.branch,
    branchHanja: zodiac.hanja,
    zodiac,
    label: `${stem}${zodiac.branch}(${stemHanja}${zodiac.hanja})`,
  };
}

/**
 * 출생 연도로 12지간 띠 계산 (1984=갑자 쥐띠 -> (year - 4) % 12)
 */
export function getYearZodiac(year: number): ZodiacMeta {
  const idx = (((year - 4) % 12) + 12) % 12;
  return ZODIAC_12_LIST[idx];
}

/**
 * 시각(0~23시)으로 현재 12시진(자시~해시) 산출
 */
export function getHourZodiac(hour: number): ZodiacMeta {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 23 || normalized === 0) return ZODIAC_12_LIST[0]; // 자시
  const idx = Math.floor((normalized + 1) / 2);
  return ZODIAC_12_LIST[idx % 12];
}

/**
 * YYYY-MM-DD 문자열 안전 파싱
 */
export function parseBirthDate(birthDateStr: string): Date {
  const parts = birthDateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(1972, 4, 15);
}

/**
 * 6대 기운 지지 구성 (회전 전 미리보기 및 회전 시 공통 사용)
 */
export function buildSixZodiacPillarsPreview(
  birthDateStr: string,
  birthHourCode: ZODIAC_12 | 'UNKNOWN',
  drawDate: Date,
  nowDate: Date
): {
  birthYearZodiac: ZodiacMeta;
  birthDayGanji: GanjiInfo;
  birthHourZodiac: ZodiacMeta;
  drawDateGanji: GanjiInfo;
  currentTimeZodiac: ZodiacMeta;
  previewPillars: Array<{
    order: number;
    roleTitle: string;
    seedFactor: SEED_FACTOR;
    zodiac: ZodiacMeta;
    pointerAngleDeg: number;
  }>;
} {
  const birthDate = parseBirthDate(birthDateStr);
  const birthYearZodiac = getYearZodiac(birthDate.getFullYear());
  const birthDayGanji = getDayGanji(birthDate);
  const birthHourZodiac =
    birthHourCode === 'UNKNOWN' ? ZODIAC_12_MAP[ZODIAC_12.Z01] : ZODIAC_12_MAP[birthHourCode];

  const drawDateGanji = getDayGanji(drawDate);
  const currentTimeZodiac = getHourZodiac(nowDate.getHours());

  // 삼합 중 내 띠를 제외한 나머지 2개 지지
  const samhapOthers = birthYearZodiac.samhapGroup
    .filter((code) => code !== birthYearZodiac.code)
    .map((code) => ZODIAC_12_MAP[code]);

  // 육합 귀인 지지
  const yukhapZodiac = ZODIAC_12_MAP[birthYearZodiac.yukhapPartner];

  // 1번 기운은 내 띠 + 생시 기운이 결합된 방위 (시각적으로 내 띠를 중심으로 생시 미세 오프셋 반영)
  const previewPillars = [
    {
      order: 1,
      roleTitle: '내 띠·생시',
      seedFactor: SEED_FACTOR.F_FIXED,
      zodiac: birthYearZodiac,
      pointerAngleDeg: birthYearZodiac.index * 30,
    },
    {
      order: 2,
      roleTitle: '삼합 첫째',
      seedFactor: SEED_FACTOR.F_FIXED,
      zodiac: samhapOthers[0],
      pointerAngleDeg: samhapOthers[0].index * 30,
    },
    {
      order: 3,
      roleTitle: '삼합 둘째',
      seedFactor: SEED_FACTOR.F_FIXED,
      zodiac: samhapOthers[1],
      pointerAngleDeg: samhapOthers[1].index * 30,
    },
    {
      order: 4,
      roleTitle: '육합 귀인',
      seedFactor: SEED_FACTOR.F_FIXED,
      zodiac: yukhapZodiac,
      pointerAngleDeg: yukhapZodiac.index * 30,
    },
    {
      order: 5,
      roleTitle: '추첨일 일진',
      seedFactor: SEED_FACTOR.F_DYNAMIC,
      zodiac: drawDateGanji.zodiac,
      pointerAngleDeg: drawDateGanji.zodiac.index * 30,
    },
    {
      order: 6,
      roleTitle: '추출 시각',
      seedFactor: SEED_FACTOR.F_DYNAMIC,
      zodiac: currentTimeZodiac,
      pointerAngleDeg: currentTimeZodiac.index * 30,
    },
  ];

  return {
    birthYearZodiac,
    birthDayGanji,
    birthHourZodiac,
    drawDateGanji,
    currentTimeZodiac,
    previewPillars,
  };
}

/**
 * 결정론적 난수 생성기 (Mulberry32) - 고정 사주 + 실시간 변동 시각 시드 결합용
 */
function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 내륜 45등분 눈금판이 wheelAngleDeg만큼 시계방향 회전했을 때,
 * 외륜 pointerAngleDeg 방향에 맞물리는 숫자(1~45) 계산
 */
function getDialNumberAtPointer(pointerAngleDeg: number, wheelAngleDeg: number): number {
  const relativeAngle = (((pointerAngleDeg - wheelAngleDeg) % 360) + 360) % 360;
  const slotIndex = Math.floor(relativeAngle / 8) % 45; // 360 / 45 = 8도
  return slotIndex + 1;
}

/**
 * 나침반 회전 실행: 고정 사주(F_FIXED) + 실시간 변동 시드(F_DYNAMIC) 결합하여
 * 회전 각도 및 6대 기운·오행 끝수·통계 균형(S_PASS)을 모두 만족하는 6개 번호 산출
 */
export function spinZodiacCompass(
  birthDateStr: string,
  birthHourCode: ZODIAC_12 | 'UNKNOWN',
  drawDate: Date,
  nowDate: Date,
  previousWheelAngleDeg: number
): ZodiacCompassResult {
  const preview = buildSixZodiacPillarsPreview(birthDateStr, birthHourCode, drawDate, nowDate);
  const birthDate = parseBirthDate(birthDateStr);

  // 고정 시드(생년월일 + 생시) + 변동 시드(추첨일 + 현재 시·분·초·밀리초)
  const fixedSeed =
    birthDate.getFullYear() * 10000 +
    (birthDate.getMonth() + 1) * 100 +
    birthDate.getDate() +
    preview.birthHourZodiac.order * 97;
  const dynamicSeed =
    drawDate.getDate() * 100000 +
    nowDate.getHours() * 3600000 +
    nowDate.getMinutes() * 60000 +
    nowDate.getSeconds() * 1000 +
    nowDate.getMilliseconds();

  const combinedSeed = (fixedSeed * 31 + dynamicSeed * 17) >>> 0;
  const rng = createSeededRng(combinedSeed);

  // 최소 2~3바퀴(720~1080도) 이상 부드럽게 회전
  const spinDelta = 720 + Math.floor(rng() * 360);
  const targetWheelAngleDeg = previousWheelAngleDeg + spinDelta;

  // 각 기운 포인터가 가리키는 원판 눈금(1~45) 및 오행 끝수 후보 구성
  const rawDialNumbers = preview.previewPillars.map((p, idx) => {
    const angleWithHourOffset =
      idx === 0 ? p.pointerAngleDeg + preview.birthHourZodiac.index * 2 : p.pointerAngleDeg;
    return getDialNumberAtPointer(angleWithHourOffset, targetWheelAngleDeg);
  });

  // 각 기운별 오행 끝수(FIVE_ELEM) 친화 숫자 풀 생성 (원판 눈금과 가까운 순 우선)
  const pillarCandidatePools = preview.previewPillars.map((p, idx) => {
    const elemMeta = FIVE_ELEM_META[p.zodiac.element];
    const dialNum = rawDialNumbers[idx];
    const [d1, d2] = elemMeta.endDigits;

    const matchingElementNums: number[] = [];
    for (let n = 1; n <= 45; n++) {
      const unit = n % 10;
      if (unit === d1 || unit === d2) {
        matchingElementNums.push(n);
      }
    }

    // 원판 눈금과 가까운 순서로 가중 정렬하되, 약간의 시드 변동성 부여
    matchingElementNums.sort((a, b) => {
      const distA = Math.min(Math.abs(a - dialNum), 45 - Math.abs(a - dialNum));
      const distB = Math.min(Math.abs(b - dialNum), 45 - Math.abs(b - dialNum));
      return distA - distB;
    });

    // 원판 눈금 자체도 최상단 후보로 포함
    return Array.from(new Set([dialNum, ...matchingElementNums]));
  });

  // 6대 기운 풀에서 S_PASS를 만족하는 6개 번호(중복 없음) 탐색
  let chosenPerPillar: number[] | null = null;

  for (let attempt = 0; attempt < 1500; attempt++) {
    const picked: number[] = [];
    const used = new Set<number>();
    let validPick = true;

    for (let i = 0; i < 6; i++) {
      const pool = pillarCandidatePools[i];
      // 초반 시도는 눈금과 가장 가까운 상위 후보 우선, 후반부는 오행 풀 전체로 확장
      const maxSpan = attempt < 400 ? Math.min(4, pool.length) : pool.length;
      const available = pool.slice(0, maxSpan).filter((n) => !used.has(n));
      if (available.length === 0) {
        validPick = false;
        break;
      }
      const pick = available[Math.floor(rng() * available.length)];
      picked.push(pick);
      used.add(pick);
    }

    if (validPick && validateLottoNumbers(picked).status === LOTTO_STAT.S_PASS) {
      chosenPerPillar = picked;
      break;
    }
  }

  // 오행 조합이 극단적으로 편중된 사주(예: 모든 기운이 동일 끝수 집중)일 경우 전체 풀로 균형 보정
  if (!chosenPerPillar) {
    const allNums = Array.from({ length: 45 }, (_, i) => i + 1);
    for (let attempt = 0; attempt < 2000; attempt++) {
      const picked: number[] = [];
      const used = new Set<number>();
      for (let i = 0; i < 6; i++) {
        const pool = i < 3 ? pillarCandidatePools[i] : allNums;
        const available = pool.filter((n) => !used.has(n));
        const pick = available[Math.floor(rng() * available.length)];
        picked.push(pick);
        used.add(pick);
      }
      if (validateLottoNumbers(picked).status === LOTTO_STAT.S_PASS) {
        chosenPerPillar = picked;
        break;
      }
    }
  }

  const finalPerPillar = chosenPerPillar ?? [6, 14, 21, 28, 35, 42];

  const pillars: CompassPillar[] = preview.previewPillars.map((p, idx) => {
    const elemMeta = FIVE_ELEM_META[p.zodiac.element];
    return {
      order: p.order,
      roleTitle: p.roleTitle,
      seedFactor: p.seedFactor,
      zodiac: p.zodiac,
      element: p.zodiac.element,
      elementLabel: `${elemMeta.name}(${elemMeta.hanja}) · 끝수 ${elemMeta.endDigits.join(',')}`,
      pointerAngleDeg: p.pointerAngleDeg,
      rawDialNumber: rawDialNumbers[idx],
      finalNumber: finalPerPillar[idx],
    };
  });

  const hh = String(nowDate.getHours()).padStart(2, '0');
  const mm = String(nowDate.getMinutes()).padStart(2, '0');
  const ss = String(nowDate.getSeconds()).padStart(2, '0');
  const ms = String(Math.floor(nowDate.getMilliseconds() / 10)).padStart(2, '0');

  return {
    birthDate: birthDateStr,
    birthHourCode,
    birthYearZodiac: preview.birthYearZodiac,
    birthDayGanji: preview.birthDayGanji,
    drawDateGanji: preview.drawDateGanji,
    currentTimeZodiac: preview.currentTimeZodiac,
    extractedAtLabel: `${hh}:${mm}:${ss}.${ms} (${preview.currentTimeZodiac.branch}시)`,
    targetWheelAngleDeg,
    pillars,
    numbers: [...finalPerPillar].sort((a, b) => a - b),
  };
}
