import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Target } from 'lucide-react';
import { getLottoBallTone } from '../core/lottoValidator';
import {
  TUHO_RED_ZONE_HALF_WIDTH,
  TUHO_TOTAL_ARROWS,
  TuhoGameState,
} from '../core/tuhoGameEngine';

interface TuhoGameViewProps {
  state: TuhoGameState;
  isThrowing: boolean;
  onThrowArrow: (cursorPos: number) => void;
  onResetGame: () => void;
}

export function TuhoGameView({
  state,
  isThrowing,
  onThrowArrow,
  onResetGame,
}: TuhoGameViewProps) {
  const [cursorPos, setCursorPos] = useState<number>(50);
  const cursorPosRef = useRef<number>(50);
  const phaseRef = useRef<number>(0);

  // 부드러운 시니어 친화 타이밍 게이지 왕복 애니메이션 (60fps)
  useEffect(() => {
    if (state.isFinished || isThrowing) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      phaseRef.current += dt * 2.3;
      const nextPos = 50 + 47 * Math.sin(phaseRef.current);
      cursorPosRef.current = nextPos;
      setCursorPos(nextPos);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [state.isFinished, isThrowing]);

  const handleThrowClick = () => {
    if (state.isFinished || isThrowing) return;
    onThrowArrow(cursorPosRef.current);
  };

  const isLastMiss = state.lastThrow !== null && !state.lastThrow.isHit;
  const redLeftPercent = 50 - TUHO_RED_ZONE_HALF_WIDTH; // 36%
  const redWidthPercent = TUHO_RED_ZONE_HALF_WIDTH * 2; // 28%

  const bannerClass = (() => {
    if (state.isFinished) return 'bg-[#059669] text-white border-[#047857]';
    if (!state.lastThrow) return 'bg-[#F3EFEA] text-[#1A1A1A] border-[#DBC2B0]';
    if (!state.lastThrow.isHit) {
      return 'bg-[#FFDAD6] text-[#93000A] border-[#DC2626]';
    }
    return 'bg-[#DC2626] text-white border-[#BB0112]';
  })();

  // 현재 조준 중인 화살의 SVG X 좌표
  const aimArrowX = 180 + ((cursorPos - 50) / 50) * 115;

  return (
    <div className="space-y-5">
      {/* 진행 상태 헤더 카드 */}
      <div className="elevation-1 rounded-[16px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-6 rounded-full bg-[#2563EB] shrink-0"
            />
            <h2 className="text-[19px] font-bold leading-[26px] text-[#1A1A1A] truncate">
              전통 투호 던지기
            </h2>
          </div>

          <button
            type="button"
            onClick={onResetGame}
            className="btn-secondary-hanji min-h-[48px] shrink-0 inline-flex items-center gap-1.5 rounded-[12px] px-3.5 py-2 text-[16px] font-bold whitespace-nowrap transition-all"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>새 판</span>
          </button>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[16px] tabular-nums">
          <span className="font-bold text-[#1A1A1A]">
            항아리 입호{' '}
            <span className="text-[#059669]">
              {state.throws.length} / {TUHO_TOTAL_ARROWS}발
            </span>
          </span>
          <span className="font-bold text-[#DC2626]">
            꽝(빗나감) {state.missCount}회
          </span>
        </div>
      </div>

      {/* 전통 청동 투호 항아리 & 빨간색 명중/꽝 타이밍 게이지 아레나 */}
      <section
        aria-label="전통 투호 경기장"
        className="elevation-1 rounded-[16px] p-4"
      >
        <div className="relative w-full rounded-[14px] bg-[#F6F1E6] border-[1.5px] border-[#DBC2B0] overflow-hidden pt-2 pb-4 px-3">
          <svg
            viewBox="0 0 360 250"
            className="w-full h-auto select-none"
            role="img"
            aria-label="전통 투호 항아리와 꽂힌 화살"
          >
            {/* 바닥 멍석/마당 타원 그림자 */}
            <ellipse cx="180" cy="232" rx="96" ry="12" fill="#E3D7C3" />

            {/* 꽂힌 화살 1~6발 렌더링 (빨간색 구역 명중 화살만 항아리에 꽂힘) */}
            {state.throws.map((rec) => {
              if (rec.number === null) return null;
              const tone = getLottoBallTone(rec.number);
              const tipX = 180 + rec.potOffsetX;
              const isLatest =
                state.lastThrow?.isHit && state.lastThrow.arrowIndex === rec.arrowIndex;
              return (
                <g
                  key={rec.arrowIndex}
                  transform={`translate(${tipX}, 122) rotate(${rec.tiltDeg})`}
                  className={isLatest ? 'animate-pop-in' : ''}
                >
                  {/* 화살대 */}
                  <line
                    x1="0"
                    y1="14"
                    x2="0"
                    y2="-72"
                    stroke="#6E3900"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                  {/* 단청 깃털 */}
                  <path d="M -2 -58 L -11 -76 L -2 -70 Z" fill="#DC2626" />
                  <path d="M 2 -58 L 11 -76 L 2 -70 Z" fill="#DC2626" />
                  {/* 화살 끝 로또 번호 구슬 배지 */}
                  <circle
                    cx="0"
                    cy="-85"
                    r="14"
                    fill={
                      rec.number <= 10
                        ? '#F59E0B'
                        : rec.number <= 20
                          ? '#2563EB'
                          : rec.number <= 30
                            ? '#EF4444'
                            : rec.number <= 40
                              ? '#4B5563'
                              : '#10B981'
                    }
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="-84.5"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="11.5"
                    fontWeight="900"
                    fill="#FFFFFF"
                    aria-label={`${rec.number}번 (${tone.label})`}
                  >
                    {rec.number}
                  </text>
                </g>
              );
            })}

            {/* 직전 투척이 꽝(빗나감)일 때 항아리 바깥으로 튕겨 나간 화살 연출 */}
            {isLastMiss && state.lastThrow && (
              <g
                key={`miss-${state.throwNonce}`}
                transform={`translate(${180 + state.lastThrow.potOffsetX}, 202) rotate(${state.lastThrow.tiltDeg})`}
                className="animate-cell-shake"
              >
                <line
                  x1="0"
                  y1="16"
                  x2="0"
                  y2="-56"
                  stroke="#887364"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeDasharray="4 2"
                />
                <circle cx="0" cy="-66" r="14" fill="#FFDAD6" stroke="#DC2626" strokeWidth="2" />
                <text
                  x="0"
                  y="-65.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="12"
                  fontWeight="900"
                  fill="#BB0112"
                >
                  꽝
                </text>
              </g>
            )}

            {/* 좌우 항아리 귀 (투호 병귀) */}
            <rect
              x="112"
              y="128"
              width="22"
              height="32"
              rx="6"
              fill="#7C5332"
              stroke="#4A2B0F"
              strokeWidth="2"
            />
            <rect
              x="226"
              y="128"
              width="22"
              height="32"
              rx="6"
              fill="#7C5332"
              stroke="#4A2B0F"
              strokeWidth="2"
            />
            <rect x="128" y="140" width="14" height="8" fill="#5C3A1B" />
            <rect x="218" y="140" width="14" height="8" fill="#5C3A1B" />

            {/* 투호 항아리 목 */}
            <rect
              x="140"
              y="118"
              width="80"
              height="48"
              rx="4"
              fill="#8D5B34"
              stroke="#4A2B0F"
              strokeWidth="2.4"
            />

            {/* 항아리 입구 림 (빨간색 입호 강조) */}
            <ellipse
              cx="180"
              cy="118"
              rx="46"
              ry="10"
              fill="#5C3A1B"
              stroke="#DC2626"
              strokeWidth="3"
            />
            <ellipse cx="180" cy="118" rx="35" ry="6" fill="#2F1500" />

            {/* 투호 항아리 몸통 */}
            <path
              d="M 140 162 C 118 175 114 218 144 230 L 216 230 C 246 218 242 175 220 162 Z"
              fill="#9C663B"
              stroke="#4A2B0F"
              strokeWidth="2.4"
            />

            {/* 항아리 중앙 단청 황금 문양 띠 */}
            <path
              d="M 127 190 Q 180 202 233 190"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="180" cy="196" r="14" fill="#DC2626" stroke="#FEF3C7" strokeWidth="2" />
            <text
              x="180"
              y="196.5"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="13"
              fontWeight="900"
              fill="#FFFFFF"
            >
              壺
            </text>

            {/* 현재 움직이는 조준 화살 인디케이터 */}
            {!state.isFinished && (
              <g transform={`translate(${aimArrowX}, 28)`}>
                <polygon
                  points="0,18 -9,2 9,2"
                  fill={
                    Math.abs(cursorPos - 50) <= TUHO_RED_ZONE_HALF_WIDTH
                      ? '#DC2626'
                      : '#554336'
                  }
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <line
                  x1="0"
                  y1="2"
                  x2="0"
                  y2="-16"
                  stroke="#1A1A1A"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            )}
          </svg>

          {/* 2구역 명확 타이밍 게이지 바 (빨간색 = 항아리 입호 / 회색 바깥 = 꽝) */}
          <div className="mt-1 px-1">
            <div className="flex items-center justify-between text-[16px] font-bold mb-1.5">
              <span className="text-[#887364]">꽝</span>
              <span className="text-[#DC2626]">빨간색 = 항아리 입호</span>
              <span className="text-[#887364]">꽝</span>
            </div>

            <div
              className="relative h-10 w-full rounded-full border-2 border-[#887364] bg-[#E5E2E1] overflow-hidden shadow-inner"
              aria-label="투호 빨간색 명중 타이밍 게이지"
            >
              {/* 좌측/우측 꽝 표시 라벨 */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[16px] font-extrabold text-[#887364]"
              >
                꽝
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] font-extrabold text-[#887364]"
              >
                꽝
              </span>

              {/* 중앙 빨간색 항아리 입호 구역 (36% ~ 64%) */}
              <div
                className="absolute inset-y-0 bg-[#DC2626] border-x-2 border-[#FEF3C7] flex items-center justify-center"
                style={{ left: `${redLeftPercent}%`, width: `${redWidthPercent}%` }}
              >
                <span className="text-[16px] font-extrabold text-white/95 whitespace-nowrap">
                  입호
                </span>
              </div>

              {/* 실시간 이동 커서 */}
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-8 rounded-full bg-[#1A1A1A] border-[2.5px] border-white shadow-md"
                style={{ left: `${cursorPos}%` }}
              />
            </div>
          </div>
        </div>

        {/* 6발 입호 화살 채집 순서 슬롯 */}
        <div className="mt-4 flex items-center justify-between gap-2 text-[16px]">
          <span className="font-bold text-[#1A1A1A] shrink-0">입호 번호</span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end tabular-nums">
            {Array.from({ length: TUHO_TOTAL_ARROWS }, (_, i) => {
              const rec = state.throws[i];
              return (
                <span
                  key={i}
                  className={[
                    'inline-flex h-9 w-9 items-center justify-center rounded-full text-[16px] font-extrabold',
                    rec && rec.number !== null
                      ? 'bg-[#DC2626] text-white ring-2 ring-[#F59E0B]'
                      : 'bg-[#F3EFEA] text-[#887364] border border-[#DBC2B0]',
                  ].join(' ')}
                >
                  {rec && rec.number !== null ? rec.number : i + 1}
                </span>
              );
            })}
          </div>
        </div>

        {/* 투척 결과 안내 배너 */}
        <div
          role="status"
          aria-live="polite"
          className={[
            'mt-3.5 rounded-[12px] border-[1.5px] px-4 py-3.5 text-center text-[16px] font-bold leading-snug transition-colors',
            bannerClass,
          ].join(' ')}
        >
          {state.bannerText}
        </div>
      </section>

      {/* 하단 화살 던지기 메인 버튼 (54px Imperial Gold) + 새 판 보조 버튼 */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={state.isFinished || isThrowing}
          onClick={handleThrowClick}
          className={[
            'flex-1 min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap',
            state.isFinished
              ? 'bg-[#E5E2E1] text-[#4B5563] cursor-not-allowed'
              : 'btn-primary-gold disabled:opacity-75',
          ].join(' ')}
        >
          <Target className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            {state.isFinished
              ? '6발 입호 완료'
              : isThrowing
                ? '화살 날아가는 중...'
                : '화살 던지기'}
          </span>
        </button>

        <button
          type="button"
          onClick={onResetGame}
          className="btn-secondary-hanji min-h-[54px] shrink-0 rounded-[12px] px-4 py-3.5 text-[16px] font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
        >
          <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>새 판</span>
        </button>
      </div>
    </div>
  );
}
