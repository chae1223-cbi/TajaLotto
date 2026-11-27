/**
 * 사전 정의 공통코드 (Common Codes)
 * 행운의 3색 로또 (Lucky 3-Way Lotto 6/45)
 */

export enum GAME_MODE {
  M01 = 'M01', // 일반 3x3 스도쿠 모드
  M02 = 'M02', // 12지간 나침반 모드
  M03 = 'M03', // 전통 윷놀이 모드
  M04 = 'M04', // 복주머니 짝 맞추기 모드
  M05 = 'M05', // 전통 투호 던지기 모드
}

export interface GameModeMeta {
  code: GAME_MODE;
  label: string;
  shortLabel: string;
  subtitle: string;
  showStatBadges: boolean;
}

export const GAME_MODE_META: Record<GAME_MODE, GameModeMeta> = {
  [GAME_MODE.M01]: {
    code: GAME_MODE.M01,
    label: '일반 스도쿠',
    shortLabel: '스도쿠',
    subtitle: '3×3 두뇌 퍼즐 완주 추출',
    showStatBadges: true,
  },
  [GAME_MODE.M02]: {
    code: GAME_MODE.M02,
    label: '12지간 나침반',
    shortLabel: '나침반',
    subtitle: '사주·방위·오행 원판 회전',
    showStatBadges: true,
  },
  [GAME_MODE.M03]: {
    code: GAME_MODE.M03,
    label: '전통 윷놀이',
    shortLabel: '윷놀이',
    subtitle: '50칸 확장 윷판 보드게임',
    showStatBadges: false,
  },
  [GAME_MODE.M04]: {
    code: GAME_MODE.M04,
    label: '복주머니 짝맞추기',
    shortLabel: '복주머니',
    subtitle: '전통 길상 6쌍 기억력 게임',
    showStatBadges: true,
  },
  [GAME_MODE.M05]: {
    code: GAME_MODE.M05,
    label: '전통 투호 던지기',
    shortLabel: '투호',
    subtitle: '타이밍 명중 6발 화살 추출',
    showStatBadges: true,
  },
};

export interface PouchSymbolMeta {
  pairId: number;
  hanja: string;
  name: string;
  accentHex: string;
  bgTintHex: string;
}

export const POUCH_SYMBOLS: PouchSymbolMeta[] = [
  { pairId: 0, hanja: '福', name: '복주머니', accentHex: '#DC2626', bgTintHex: '#FEF2F2' },
  { pairId: 1, hanja: '富', name: '황금엽전', accentHex: '#D97706', bgTintHex: '#FEF3C7' },
  { pairId: 2, hanja: '壽', name: '장수거북', accentHex: '#2563EB', bgTintHex: '#EFF6FF' },
  { pairId: 3, hanja: '鶴', name: '길조청학', accentHex: '#059669', bgTintHex: '#ECFDF5' },
  { pairId: 4, hanja: '松', name: '늘푸른솔', accentHex: '#1D4ED8', bgTintHex: '#DBEAFE' },
  { pairId: 5, hanja: '梅', name: '홍매화', accentHex: '#BB0112', bgTintHex: '#FFDAD6' },
];

export enum TUHO_ZONE {
  T_BULLSEYE = 'T_BULLSEYE', // 빨간색 항아리 입호 명중
  T_MISS = 'T_MISS', // 빨간색 밖 빗나감 (꽝)
}

export const TUHO_ZONE_META: Record<
  TUHO_ZONE,
  { code: TUHO_ZONE; label: string; shortLabel: string; accentHex: string }
> = {
  [TUHO_ZONE.T_BULLSEYE]: {
    code: TUHO_ZONE.T_BULLSEYE,
    label: '항아리 입호 명중!',
    shortLabel: '입호',
    accentHex: '#DC2626',
  },
  [TUHO_ZONE.T_MISS]: {
    code: TUHO_ZONE.T_MISS,
    label: '꽝! 항아리 밖으로 빗나감',
    shortLabel: '꽝',
    accentHex: '#554336',
  },
};

export enum YUT_RESULT {
  Y01 = 'Y01', // 도: +2칸 (18.75%)
  Y02 = 'Y02', // 개: +4칸 (37.50%)
  Y03 = 'Y03', // 걸: +6칸 (25.00%)
  Y04 = 'Y04', // 윷: +8칸 (6.25%)
  Y05 = 'Y05', // 모: +10칸 (6.25%)
  Y06 = 'Y06', // 백도: -1칸 (6.25%)
}

export interface YutResultMeta {
  code: YUT_RESULT;
  name: string;
  steps: number;
  probability: number;
  description: string;
}

export const YUT_RESULT_META: Record<YUT_RESULT, YutResultMeta> = {
  [YUT_RESULT.Y01]: {
    code: YUT_RESULT.Y01,
    name: '도',
    steps: 2,
    probability: 18.75,
    description: '2칸 전진',
  },
  [YUT_RESULT.Y02]: {
    code: YUT_RESULT.Y02,
    name: '개',
    steps: 4,
    probability: 37.5,
    description: '4칸 전진',
  },
  [YUT_RESULT.Y03]: {
    code: YUT_RESULT.Y03,
    name: '걸',
    steps: 6,
    probability: 25.0,
    description: '6칸 전진',
  },
  [YUT_RESULT.Y04]: {
    code: YUT_RESULT.Y04,
    name: '윷',
    steps: 8,
    probability: 6.25,
    description: '8칸 전진',
  },
  [YUT_RESULT.Y05]: {
    code: YUT_RESULT.Y05,
    name: '모',
    steps: 10,
    probability: 6.25,
    description: '10칸 전진',
  },
  [YUT_RESULT.Y06]: {
    code: YUT_RESULT.Y06,
    name: '백도(X)',
    steps: -1,
    probability: 6.25,
    description: '1칸 후진 · 꽝(번호 제외)',
  },
};

export enum FIVE_ELEM {
  E01 = 'E01', // 수(水) · 끝수 1, 6
  E02 = 'E02', // 화(火) · 끝수 2, 7
  E03 = 'E03', // 목(木) · 끝수 3, 8
  E04 = 'E04', // 금(金) · 끝수 4, 9
  E05 = 'E05', // 토(土) · 끝수 5, 0
}

export interface FiveElemMeta {
  code: FIVE_ELEM;
  name: string;
  hanja: string;
  endDigits: [number, number];
  accentColor: string;
}

export const FIVE_ELEM_META: Record<FIVE_ELEM, FiveElemMeta> = {
  [FIVE_ELEM.E01]: {
    code: FIVE_ELEM.E01,
    name: '수',
    hanja: '水',
    endDigits: [1, 6],
    accentColor: '#1D4ED8',
  },
  [FIVE_ELEM.E02]: {
    code: FIVE_ELEM.E02,
    name: '화',
    hanja: '火',
    endDigits: [2, 7],
    accentColor: '#DC2626',
  },
  [FIVE_ELEM.E03]: {
    code: FIVE_ELEM.E03,
    name: '목',
    hanja: '木',
    endDigits: [3, 8],
    accentColor: '#15803D',
  },
  [FIVE_ELEM.E04]: {
    code: FIVE_ELEM.E04,
    name: '금',
    hanja: '金',
    endDigits: [4, 9],
    accentColor: '#57534E',
  },
  [FIVE_ELEM.E05]: {
    code: FIVE_ELEM.E05,
    name: '토',
    hanja: '土',
    endDigits: [5, 0],
    accentColor: '#B45309',
  },
};

export enum ZODIAC_12 {
  Z01 = 'Z01', // 자(쥐)
  Z02 = 'Z02', // 축(소)
  Z03 = 'Z03', // 인(범)
  Z04 = 'Z04', // 묘(토끼)
  Z05 = 'Z05', // 진(용)
  Z06 = 'Z06', // 사(뱀)
  Z07 = 'Z07', // 오(말)
  Z08 = 'Z08', // 미(양)
  Z09 = 'Z09', // 신(원숭이)
  Z10 = 'Z10', // 유(닭)
  Z11 = 'Z11', // 술(개)
  Z12 = 'Z12', // 해(돼지)
}

export interface ZodiacMeta {
  code: ZODIAC_12;
  order: number; // 1~12
  index: number; // 0~11
  branch: string; // 자, 축...
  hanja: string;
  animal: string;
  sijinLabel: string; // 자시 (23:00~01:00)
  element: FIVE_ELEM;
  samhapGroup: [ZODIAC_12, ZODIAC_12, ZODIAC_12];
  yukhapPartner: ZODIAC_12;
  directionLabel: string;
}

export const ZODIAC_12_LIST: ZodiacMeta[] = [
  {
    code: ZODIAC_12.Z01,
    order: 1,
    index: 0,
    branch: '자',
    hanja: '子',
    animal: '쥐',
    sijinLabel: '자시 (23:00~01:00)',
    element: FIVE_ELEM.E01,
    samhapGroup: [ZODIAC_12.Z09, ZODIAC_12.Z01, ZODIAC_12.Z05], // 신자진 수국
    yukhapPartner: ZODIAC_12.Z02, // 자축합
    directionLabel: '정북',
  },
  {
    code: ZODIAC_12.Z02,
    order: 2,
    index: 1,
    branch: '축',
    hanja: '丑',
    animal: '소',
    sijinLabel: '축시 (01:00~03:00)',
    element: FIVE_ELEM.E05,
    samhapGroup: [ZODIAC_12.Z06, ZODIAC_12.Z10, ZODIAC_12.Z02], // 사유축 금국
    yukhapPartner: ZODIAC_12.Z01, // 자축합
    directionLabel: '북북동',
  },
  {
    code: ZODIAC_12.Z03,
    order: 3,
    index: 2,
    branch: '인',
    hanja: '寅',
    animal: '범',
    sijinLabel: '인시 (03:00~05:00)',
    element: FIVE_ELEM.E03,
    samhapGroup: [ZODIAC_12.Z03, ZODIAC_12.Z07, ZODIAC_12.Z11], // 인오술 화국
    yukhapPartner: ZODIAC_12.Z12, // 인해합
    directionLabel: '동북동',
  },
  {
    code: ZODIAC_12.Z04,
    order: 4,
    index: 3,
    branch: '묘',
    hanja: '卯',
    animal: '토끼',
    sijinLabel: '묘시 (05:00~07:00)',
    element: FIVE_ELEM.E03,
    samhapGroup: [ZODIAC_12.Z12, ZODIAC_12.Z04, ZODIAC_12.Z08], // 해묘미 목국
    yukhapPartner: ZODIAC_12.Z11, // 묘술합
    directionLabel: '정동',
  },
  {
    code: ZODIAC_12.Z05,
    order: 5,
    index: 4,
    branch: '진',
    hanja: '辰',
    animal: '용',
    sijinLabel: '진시 (07:00~09:00)',
    element: FIVE_ELEM.E05,
    samhapGroup: [ZODIAC_12.Z09, ZODIAC_12.Z01, ZODIAC_12.Z05], // 신자진
    yukhapPartner: ZODIAC_12.Z10, // 진유합
    directionLabel: '동남동',
  },
  {
    code: ZODIAC_12.Z06,
    order: 6,
    index: 5,
    branch: '사',
    hanja: '巳',
    animal: '뱀',
    sijinLabel: '사시 (09:00~11:00)',
    element: FIVE_ELEM.E02,
    samhapGroup: [ZODIAC_12.Z06, ZODIAC_12.Z10, ZODIAC_12.Z02], // 사유축
    yukhapPartner: ZODIAC_12.Z09, // 사신합
    directionLabel: '남남동',
  },
  {
    code: ZODIAC_12.Z07,
    order: 7,
    index: 6,
    branch: '오',
    hanja: '午',
    animal: '말',
    sijinLabel: '오시 (11:00~13:00)',
    element: FIVE_ELEM.E02,
    samhapGroup: [ZODIAC_12.Z03, ZODIAC_12.Z07, ZODIAC_12.Z11], // 인오술
    yukhapPartner: ZODIAC_12.Z08, // 오미합
    directionLabel: '정남',
  },
  {
    code: ZODIAC_12.Z08,
    order: 8,
    index: 7,
    branch: '미',
    hanja: '未',
    animal: '양',
    sijinLabel: '미시 (13:00~15:00)',
    element: FIVE_ELEM.E05,
    samhapGroup: [ZODIAC_12.Z12, ZODIAC_12.Z04, ZODIAC_12.Z08], // 해묘미
    yukhapPartner: ZODIAC_12.Z07, // 오미합
    directionLabel: '남남서',
  },
  {
    code: ZODIAC_12.Z09,
    order: 9,
    index: 8,
    branch: '신',
    hanja: '申',
    animal: '원숭이',
    sijinLabel: '신시 (15:00~17:00)',
    element: FIVE_ELEM.E04,
    samhapGroup: [ZODIAC_12.Z09, ZODIAC_12.Z01, ZODIAC_12.Z05], // 신자진
    yukhapPartner: ZODIAC_12.Z06, // 사신합
    directionLabel: '서남서',
  },
  {
    code: ZODIAC_12.Z10,
    order: 10,
    index: 9,
    branch: '유',
    hanja: '酉',
    animal: '닭',
    sijinLabel: '유시 (17:00~19:00)',
    element: FIVE_ELEM.E04,
    samhapGroup: [ZODIAC_12.Z06, ZODIAC_12.Z10, ZODIAC_12.Z02], // 사유축
    yukhapPartner: ZODIAC_12.Z05, // 진유합
    directionLabel: '정서',
  },
  {
    code: ZODIAC_12.Z11,
    order: 11,
    index: 10,
    branch: '술',
    hanja: '戌',
    animal: '개',
    sijinLabel: '술시 (19:00~21:00)',
    element: FIVE_ELEM.E05,
    samhapGroup: [ZODIAC_12.Z03, ZODIAC_12.Z07, ZODIAC_12.Z11], // 인오술
    yukhapPartner: ZODIAC_12.Z04, // 묘술합
    directionLabel: '서북서',
  },
  {
    code: ZODIAC_12.Z12,
    order: 12,
    index: 11,
    branch: '해',
    hanja: '亥',
    animal: '돼지',
    sijinLabel: '해시 (21:00~23:00)',
    element: FIVE_ELEM.E01,
    samhapGroup: [ZODIAC_12.Z12, ZODIAC_12.Z04, ZODIAC_12.Z08], // 해묘미
    yukhapPartner: ZODIAC_12.Z03, // 인해합
    directionLabel: '북북서',
  },
];

export const ZODIAC_12_MAP: Record<ZODIAC_12, ZodiacMeta> = ZODIAC_12_LIST.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<ZODIAC_12, ZodiacMeta>
);

export const HEAVENLY_STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'] as const;
export const HEAVENLY_STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;

export enum LOTTO_STAT {
  S_PASS = 'S_PASS',
  S_FAIL = 'S_FAIL',
}

export enum SEED_FACTOR {
  F_FIXED = 'F_FIXED', // 고정 사주 (생년월일 일진 + 태어난 시간 생시)
  F_DYNAMIC = 'F_DYNAMIC', // 변동 기운 (다가오는 토요일 추첨일 일진 + 현재 추출 시각)
}

export interface OfficialWinningDraw {
  round: number;
  drawDate: string;
  numbers: number[];
  bonus: number;
}

/**
 * 최근 확정 회차 당첨번호 기준 데이터 (보관함 과거 회차 대조용)
 */
export const OFFICIAL_WINNING_DRAWS: Record<number, OfficialWinningDraw> = {
  1251: {
    round: 1251,
    drawDate: '2026.11.21',
    numbers: [14, 18, 19, 29, 40, 45],
    bonus: 1,
  },
  1250: {
    round: 1250,
    drawDate: '2026.11.14',
    numbers: [1, 5, 18, 23, 27, 28],
    bonus: 8,
  },
};

export const HISTORY_POLICY = {
  MAX_ROUNDS: 5,
  MAX_GAMES_PER_ROUND: 10,
} as const;

/**
 * 회차별 게임 초기화 기준 (자동 전환 · 롤링 정리 · 수동 초기화)
 */
export const ROUND_RESET_POLICY = {
  CUTOFF_DAY_OF_WEEK: 6, // 토요일
  CUTOFF_HOUR: 20,
  CUTOFF_MINUTE: 45, // 매주 토요일 오후 8시 45분 (추첨 완료 직후)
  CUTOFF_LABEL: '매주 토요일 20:45 추첨 마감 기준',
  RULES: [
    '자동 회차 전환: 매주 토요일 20:45 추첨이 끝나면 다음 신규 회차로 자동 전환되며 진행 중인 5개 게임판이 새 회차 기준으로 초기화됩니다.',
    '보관함 자동 정리: 한 회차당 10게임을 초과하면 가장 오래된 게임부터 자동 삭제되며, 최근 5회차를 지난 과거 회차는 자동 삭제됩니다.',
    '수동 회차 초기화: 선택한 회차의 저장 목록을 한 번에 비울 수 있으며, 현재 회차를 초기화하면 진행 중인 게임판과 추출 결과도 함께 새 판으로 초기화됩니다.',
  ],
} as const;
