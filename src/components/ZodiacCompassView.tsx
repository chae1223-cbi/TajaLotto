import { useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import {
  SEED_FACTOR,
  ZODIAC_12,
  ZODIAC_12_LIST,
} from '../constants/commonCodes';
import { getLottoBallTone } from '../core/lottoValidator';
import {
  buildSixZodiacPillarsPreview,
  ZodiacCompassResult,
} from '../core/zodiacCompassEngine';

interface ZodiacCompassViewProps {
  birthDate: string;
  birthHourCode: ZODIAC_12 | 'UNKNOWN';
  drawDate: Date;
  drawDateLabel: string;
  wheelAngleDeg: number;
  isSpinning: boolean;
  lastResult: ZodiacCompassResult | null;
  onChangeBirthDate: (val: string) => void;
  onChangeBirthHour: (val: ZODIAC_12 | 'UNKNOWN') => void;
  onSpinCompass: (triggerDate: Date) => void;
}

const DIAL_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function ZodiacCompassView({
  birthDate,
  birthHourCode,
  drawDate,
  drawDateLabel,
  wheelAngleDeg,
  isSpinning,
  lastResult,
  onChangeBirthDate,
  onChangeBirthHour,
  onSpinCompass,
}: ZodiacCompassViewProps) {
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const resultSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (lastResult && !isSpinning) {
      resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [lastResult, isSpinning]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  const preview = buildSixZodiacPillarsPreview(birthDate, birthHourCode, drawDate, nowDate);

  const hh = String(nowDate.getHours()).padStart(2, '0');
  const mm = String(nowDate.getMinutes()).padStart(2, '0');
  const ss = String(nowDate.getSeconds()).padStart(2, '0');
  const cs = String(Math.floor(nowDate.getMilliseconds() / 10)).padStart(2, '0');

  // 6대 기운 꼭짓점 (동일 방위 중첩 시 반지름 분산)
  const cx = 180;
  const cy = 180;
  const angleSeenCount = new Map<number, number>();
  const pillarVertices = preview.previewPillars.map((p) => {
    const seen = angleSeenCount.get(p.pointerAngleDeg) ?? 0;
    angleSeenCount.set(p.pointerAngleDeg, seen + 1);
    const radius = Math.max(46, 82 - seen * 22);
    return {
      ...p,
      pt: polarToCartesian(cx, cy, radius, p.pointerAngleDeg),
    };
  });

  const polygonPoints = pillarVertices
    .map((v) => `${v.pt.x.toFixed(1)},${v.pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-5">
      {/* CMP-201: 고정 사주 기운 입력 카드 (F_FIXED · High-Legibility 52px / 18px Inputs) */}
      <section
        aria-label="고정 사주 기운 입력"
        className="elevation-1 rounded-[16px] p-5"
      >
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-1 h-6 rounded-full bg-[#D97706] shrink-0"
            />
            <h2 className="text-[19px] font-bold leading-[26px] text-[#1A1A1A]">
              내 고정 사주 기운
            </h2>
          </div>
          <span className="dancheong-badge-gold rounded-full px-3 py-0.5 text-[16px] font-bold whitespace-nowrap">
            {preview.birthYearZodiac.animal}띠 ({preview.birthYearZodiac.branch})
          </span>
        </div>

        <p className="mb-4 text-[16px] font-medium text-[#554336]">
          생년월일 일진: <strong className="text-[#1A1A1A]">{preview.birthDayGanji.label}</strong>
        </p>

        <div className="space-y-3.5">
          <div>
            <label
              htmlFor="zodiac-birthdate"
              className="block text-[16px] font-semibold text-[#1A1A1A] mb-1.5"
            >
              태어난 일자 (생년월일)
            </label>
            <input
              id="zodiac-birthdate"
              type="date"
              value={birthDate}
              max="2026-12-31"
              min="1920-01-01"
              onChange={(e) => onChangeBirthDate(e.target.value)}
              className="w-full min-h-[52px] rounded-[12px] border-[1.5px] border-[#D1D5DB] bg-[#FBF9F5] px-4 text-[18px] font-bold text-[#1A1A1A] tabular-nums focus:border-[2px] focus:border-[#2563EB] focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="zodiac-birthhour"
              className="block text-[16px] font-semibold text-[#1A1A1A] mb-1.5"
            >
              태어난 시간 (생시)
            </label>
            <select
              id="zodiac-birthhour"
              value={birthHourCode}
              onChange={(e) => onChangeBirthHour(e.target.value as ZODIAC_12 | 'UNKNOWN')}
              className="w-full min-h-[52px] rounded-[12px] border-[1.5px] border-[#D1D5DB] bg-[#FBF9F5] px-4 text-[18px] font-bold text-[#1A1A1A] focus:border-[2px] focus:border-[#2563EB] focus:bg-white focus:outline-none transition-colors"
            >
              <option value="UNKNOWN">모름 (자시 기본 적용)</option>
              {ZODIAC_12_LIST.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.sijinLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* CMP-202: 실시간 변동 기운 표시 카드 (F_DYNAMIC) */}
      <section
        aria-label="실시간 변동 기운"
        className="elevation-1 rounded-[16px] p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 text-[16px] flex-wrap">
          <span className="font-semibold text-[#554336]">추첨일 기운</span>
          <span className="font-extrabold text-[#8D4B00] tabular-nums">
            {drawDateLabel} · {preview.drawDateGanji.label}
          </span>
        </div>
        <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[16px] flex-wrap">
          <span className="font-semibold text-[#554336]">현재 추출 시각</span>
          <span className="font-extrabold text-[#2563EB] tabular-nums">
            {hh}:{mm}:{ss}.{cs} · {preview.currentTimeZodiac.branch}시
          </span>
        </div>
      </section>

      {/* CMP-203: 이중 원판 회전 나침반 */}
      <section
        aria-label="12지간 이중 원판 나침반"
        className="elevation-1 rounded-[16px] p-4"
      >
        <div className="flex items-center justify-between gap-2 mb-2 text-[16px] text-[#554336]">
          <span className="font-bold text-[#1A1A1A]">12방위 · 45눈금 나침반</span>
          <span className="font-medium">6대 기운 연동</span>
        </div>

        <div className="relative mx-auto w-full max-w-[350px] aspect-square">
          <svg
            viewBox="0 0 360 360"
            className="w-full h-full select-none"
            role="img"
            aria-label="12지간 방위 및 1에서 45번 이중 원판 나침반"
          >
            {/* 외륜 배경 원판 (한지 & 황금 테두리) */}
            <circle cx={cx} cy={cy} r="174" fill="#FBF9F5" stroke="#DBC2B0" strokeWidth="2.5" />
            <circle cx={cx} cy={cy} r="134" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.6" />

            {/* 외륜 12방위 구분선 및 12지간 라벨 */}
            {ZODIAC_12_LIST.map((z) => {
              const sepAngle = z.index * 30 - 15;
              const p1 = polarToCartesian(cx, cy, 134, sepAngle);
              const p2 = polarToCartesian(cx, cy, 174, sepAngle);
              const labelPt = polarToCartesian(cx, cy, 155, z.index * 30);

              const isActivePillar = preview.previewPillars.some((p) => p.zodiac.code === z.code);
              const isUserZodiac = z.code === preview.birthYearZodiac.code;

              return (
                <g key={z.code}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#DBC2B0"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y - 4.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={isUserZodiac ? '14.5' : '13'}
                    fontWeight={isActivePillar ? '800' : '600'}
                    fill={isUserZodiac ? '#DC2626' : isActivePillar ? '#8D4B00' : '#554336'}
                  >
                    {z.branch}
                  </text>
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 10}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="9.8"
                    fontWeight={isActivePillar ? '700' : '500'}
                    fill={isActivePillar ? '#1A1A1A' : '#887364'}
                  >
                    {z.animal}
                  </text>
                </g>
              );
            })}

            {/* 회전하는 내륜 (1~45번 눈금판) */}
            <g
              style={{
                transformOrigin: `${cx}px ${cy}px`,
                transform: `rotate(${wheelAngleDeg}deg)`,
                transition: 'transform 2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <circle cx={cx} cy={cy} r="131" fill="#FFFDF9" stroke="#DBC2B0" strokeWidth="1" />
              <circle cx={cx} cy={cy} r="98" fill="#FBF9F5" stroke="#E5E7EB" strokeWidth="1" />

              {DIAL_NUMBERS.map((num) => {
                const angle = (num - 1) * 8 + 4;
                const tickOuter = polarToCartesian(cx, cy, 130, (num - 1) * 8);
                const tickInner = polarToCartesian(cx, cy, 124, (num - 1) * 8);
                const numPt = polarToCartesian(cx, cy, 114, angle);
                const isMajor = num % 5 === 0 || num === 1;

                return (
                  <g key={num}>
                    <line
                      x1={tickOuter.x}
                      y1={tickOuter.y}
                      x2={tickInner.x}
                      y2={tickInner.y}
                      stroke={isMajor ? '#8D4B00' : '#D1D5DB'}
                      strokeWidth={isMajor ? '1.5' : '0.8'}
                    />
                    <text
                      x={numPt.x}
                      y={numPt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={isMajor ? '9.8' : '8.4'}
                      fontWeight={isMajor ? '800' : '600'}
                      fill={isMajor ? '#1A1A1A' : '#554336'}
                      transform={`rotate(${angle}, ${numPt.x}, ${numPt.y})`}
                    >
                      {num}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* 6대 기운 포인터 화살표 및 내부 연결선 도형 */}
            <polygon
              points={polygonPoints}
              fill="rgba(217, 119, 6, 0.12)"
              stroke="#D97706"
              strokeWidth="1.8"
              strokeDasharray="4 2.5"
            />

            {pillarVertices.map((v) => {
              const isDynamic = v.seedFactor === SEED_FACTOR.F_DYNAMIC;
              const pointerTip = polarToCartesian(cx, cy, 129, v.pointerAngleDeg);
              const color = isDynamic ? '#2563EB' : '#DC2626';

              return (
                <g key={`${v.order}-${v.roleTitle}`}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={pointerTip.x}
                    y2={pointerTip.y}
                    stroke={color}
                    strokeWidth={v.order === 1 ? '2.4' : '1.5'}
                    strokeOpacity={isDynamic ? '0.85' : '0.75'}
                  />
                  <circle cx={pointerTip.x} cy={pointerTip.y} r="3.8" fill={color} />
                  <circle
                    cx={v.pt.x}
                    cy={v.pt.y}
                    r="11"
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={v.pt.x}
                    y={v.pt.y + 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="11"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {v.order}
                  </text>
                </g>
              );
            })}

            {/* 중앙 축 (황금 단청 허브) */}
            <circle cx={cx} cy={cy} r="23" fill="#8D4B00" stroke="#F59E0B" strokeWidth="2.5" />
            <text
              x={cx}
              y={cy - 3.5}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="12"
              fontWeight="800"
              fill="#FFFFFF"
            >
              {preview.birthYearZodiac.branch}
            </text>
            <text
              x={cx}
              y={cy + 9.5}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="9"
              fontWeight="700"
              fill="#FFDCC3"
            >
              기운
            </text>
          </svg>
        </div>

        <div className="mt-3 flex items-center justify-center gap-5 text-[16px] font-semibold text-[#1A1A1A]">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#DC2626]" aria-hidden="true" />
            고정 사주 ①~④
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#2563EB]" aria-hidden="true" />
            실시간 변동 ⑤~⑥
          </span>
        </div>
      </section>

      {/* CMP-204: 나침반 회전 실행 버튼 (54px Imperial Gold) */}
      <button
        type="button"
        disabled={isSpinning}
        onClick={() => onSpinCompass(new Date())}
        className="btn-primary-gold w-full min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold inline-flex items-center justify-center gap-2 disabled:opacity-70 transition-all whitespace-nowrap"
      >
        <Compass
          className={`w-5 h-5 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{isSpinning ? '나침반 기운을 모으는 중...' : '나침반 돌리기 (기운 추출)'}</span>
      </button>

      {/* CMP-205: 6대 기운 산출 근거 리스트 */}
      {lastResult && !isSpinning && (
        <section
          ref={resultSectionRef}
          aria-label="6대 기운 산출 근거"
          className="elevation-1 rounded-[16px] p-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E5E7EB]">
            <span
              aria-hidden="true"
              className="w-1 h-6 rounded-full bg-[#DC2626] shrink-0"
            />
            <h3 className="text-[19px] font-bold text-[#1A1A1A]">6대 기운 산출 근거</h3>
          </div>
          <p className="mt-2 text-[16px] text-[#4B5563] tabular-nums">
            추출 시각: {lastResult.extractedAtLabel}
          </p>

          <ul className="divide-y divide-[#E5E7EB] mt-2">
            {lastResult.pillars.map((pillar) => {
              const tone = getLottoBallTone(pillar.finalNumber);
              const isDynamic = pillar.seedFactor === SEED_FACTOR.F_DYNAMIC;
              return (
                <li
                  key={pillar.order}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[17px] flex-wrap">
                      <span
                        className={[
                          'font-extrabold tabular-nums',
                          isDynamic ? 'text-[#2563EB]' : 'text-[#DC2626]',
                        ].join(' ')}
                      >
                        {pillar.order}. {pillar.roleTitle}
                      </span>
                      <span className="font-bold text-[#1A1A1A]">
                        {pillar.zodiac.branch}({pillar.zodiac.animal})
                      </span>
                    </div>
                    <p className="mt-0.5 text-[16px] text-[#554336] tabular-nums">
                      오행 {pillar.elementLabel} · 눈금 {pillar.rawDialNumber}번
                    </p>
                  </div>

                  <span
                    className={[
                      'w-[42px] h-[42px] shrink-0 rounded-full inline-flex items-center justify-center text-[18px] font-extrabold tabular-nums lotto-ball-gloss shadow-sm',
                      tone.bg,
                      tone.text,
                    ].join(' ')}
                    style={
                      tone.needsTextShadow
                        ? { textShadow: '0 1px 2px rgba(120, 53, 15, 0.65)' }
                        : undefined
                    }
                  >
                    {pillar.finalNumber}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
