import { RotateCcw } from 'lucide-react';
import { YUT_RESULT_META } from '../constants/commonCodes';
import {
  YUT_MAX_BONUS_THROWS,
  YUT_TARGET_NUMBERS,
  YutBoardState,
  YutStickState,
} from '../core/yutBoardEngine';

interface YutBoardViewProps {
  state: YutBoardState;
  isThrowing: boolean;
  onThrowYut: () => void;
  onResetBoard: () => void;
}

const DEFAULT_STICKS: YutStickState[] = [
  { id: 0, isBackDoStick: true, isBelly: true },
  { id: 1, isBackDoStick: false, isBelly: false },
  { id: 2, isBackDoStick: false, isBelly: true },
  { id: 3, isBackDoStick: false, isBelly: false },
];

export function YutBoardView({
  state,
  isThrowing,
  onThrowYut,
  onResetBoard,
}: YutBoardViewProps) {
  const sticksToShow = state.lastThrow ? state.lastThrow.sticks : DEFAULT_STICKS;
  const activeStation =
    state.piecePosition >= 0 ? state.stations[state.piecePosition] : null;

  const pieceX = activeStation ? activeStation.x : 356;
  const pieceY = activeStation ? activeStation.y : 358;

  const bannerToneClass = (() => {
    if (!state.lastThrow) return 'bg-[#F3EFEA] text-[#1A1A1A] border-[#DBC2B0]';
    switch (state.lastThrow.bannerKind) {
      case 'COMPLETED':
        return 'bg-[#059669] text-white border-[#047857]';
      case 'KKWANG_BONUS':
        return 'bg-[#FEF3C7] text-[#6E3900] border-[#D97706]';
      case 'KKWANG_NO_BONUS':
        return 'bg-[#FFDAD6] text-[#93000A] border-[#DC2626]';
      case 'DUPLICATE':
        return 'bg-[#DBE1FF] text-[#00174B] border-[#2563EB]';
      default:
        return 'bg-[#1A1A1A] text-white border-[#1A1A1A]';
    }
  })();

  return (
    <div className="space-y-5">
      {/* CMP-301: 투구 및 채집 현황 헤더 카드 */}
      <div className="elevation-1 rounded-[16px] p-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-1 h-6 rounded-full bg-[#DC2626] shrink-0"
            />
            <span className="text-[18px] font-extrabold text-[#1A1A1A] tabular-nums">
              남은 투구{' '}
              <span className="text-[#D97706]">{state.remainingThrows}회</span>
            </span>
          </div>
          <span className="text-[18px] font-extrabold text-[#1A1A1A] tabular-nums whitespace-nowrap">
            채집{' '}
            <span className="text-[#059669]">
              {Math.min(state.collectedNumbers.length, YUT_TARGET_NUMBERS)} / {YUT_TARGET_NUMBERS}개
            </span>
          </span>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2 flex-wrap text-[16px] text-[#554336]">
          <span>기본 6회 + 꽝 보너스 최대 {YUT_MAX_BONUS_THROWS}회</span>
          {state.bonusThrowsGranted > 0 && (
            <span className="dancheong-badge-red rounded-full px-3 py-0.5 text-[16px] font-bold">
              보너스 +{state.bonusThrowsGranted}회
            </span>
          )}
        </div>
      </div>

      {/* CMP-302: 50칸 확장 윷놀이 말판 */}
      <section
        aria-label="50칸 확장 윷놀이 말판"
        className="elevation-1 rounded-[16px] p-3.5"
      >
        <div className="flex items-center justify-between gap-2 text-[16px] text-[#554336] mb-2.5 flex-wrap">
          <span className="font-bold text-[#1A1A1A]">50칸 확장 윷판</span>
          <span className="font-medium">백도(X) = 꽝 · 해당 번호 제외</span>
        </div>

        <div className="relative mx-auto w-full aspect-square rounded-[12px] bg-[#F6F1E6] border-[1.5px] border-[#DBC2B0] overflow-hidden">
          <svg
            viewBox="0 0 380 380"
            className="w-full h-full select-none"
            role="img"
            aria-label="50칸 확장 윷놀이 보드판"
          >
            {/* 외곽 사각형 경로선 */}
            <rect
              x="36"
              y="36"
              width="308"
              height="308"
              fill="none"
              stroke="#B89B72"
              strokeWidth="2.6"
              rx="4"
            />

            {/* 대각선 지름길 경로선 */}
            <line
              x1="36"
              y1="36"
              x2="344"
              y2="344"
              stroke="#C8AD87"
              strokeWidth="2.4"
              strokeDasharray="5 3"
            />
            <line
              x1="344"
              y1="36"
              x2="36"
              y2="344"
              stroke="#C8AD87"
              strokeWidth="2.4"
              strokeDasharray="5 3"
            />

            {/* 반시계 진행 방향 화살표 */}
            <text x="363" y="265" textAnchor="middle" fontSize="11" fontWeight="800" fill="#8D4B00">
              ↑
            </text>
            <text x="265" y="18" textAnchor="middle" fontSize="11" fontWeight="800" fill="#8D4B00">
              ←
            </text>

            {/* 주요 분기점 전통 지명 라벨 */}
            <text x="344" y="371" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#6E3900">
              출발·참먹이
            </text>
            <text x="344" y="16" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#6E3900">
              모(지름길)
            </text>
            <text x="36" y="16" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#6E3900">
              뒷모(지름길)
            </text>
            <text x="36" y="371" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#6E3900">
              앞모
            </text>
            <text x="190" y="218" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#6E3900">
              방(중앙)
            </text>

            {/* 50개 말판 칸 렌더링 */}
            {state.stations.map((st) => {
              const isKkwang = st.content === 'KKWANG';
              const isBlocked = st.isBlocked;
              const isCollected = st.collectedOrder !== null;
              const isCurrent = state.piecePosition === st.id;
              const radius = st.isCornerOrCenter ? 15.5 : 13;

              let fill = '#FFFFFF';
              let stroke = '#887364';
              let textColor = '#1A1A1A';

              if (isKkwang) {
                fill = '#FFDAD6';
                stroke = '#DC2626';
                textColor = '#BB0112';
              } else if (isBlocked) {
                fill = '#E5E2E1';
                stroke = '#DC2626';
                textColor = '#887364';
              } else if (isCollected) {
                fill = '#059669';
                stroke = '#047857';
                textColor = '#FFFFFF';
              } else if (st.isCornerOrCenter) {
                fill = '#FEF3C7';
                stroke = '#D97706';
                textColor = '#6E3900';
              }

              return (
                <g key={st.id}>
                  <circle
                    cx={st.x}
                    cy={st.y}
                    r={radius}
                    fill={fill}
                    stroke={isCurrent ? '#2563EB' : stroke}
                    strokeWidth={isCurrent ? '3.2' : st.isCornerOrCenter || isBlocked ? '2' : '1.4'}
                    strokeDasharray={isBlocked && !isCurrent ? '3 2' : undefined}
                  />

                  <text
                    x={st.x}
                    y={st.y + 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={isKkwang ? '10.5' : st.isCornerOrCenter ? '11.5' : '10.5'}
                    fontWeight="800"
                    fill={textColor}
                  >
                    {isKkwang ? '꽝' : st.content}
                  </text>

                  {/* 백도로 사용 불가(제외) 처리된 번호 칸 대각선 취소선 */}
                  {isBlocked && (
                    <line
                      x1={st.x - radius + 3.5}
                      y1={st.y - radius + 3.5}
                      x2={st.x + radius - 3.5}
                      y2={st.y + radius - 3.5}
                      stroke="#DC2626"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  )}

                  {/* 이미 채집된 칸의 채집 순번(1~6) 황금 배지 */}
                  {isCollected && (
                    <g>
                      <circle
                        cx={st.x + radius - 2}
                        cy={st.y - radius + 2}
                        r="6.4"
                        fill="#F59E0B"
                        stroke="#FFFFFF"
                        strokeWidth="1.3"
                      />
                      <text
                        x={st.x + radius - 2}
                        y={st.y - radius + 2.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="8"
                        fontWeight="900"
                        fill="#1A1A1A"
                      >
                        {st.collectedOrder}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 현재 말 토큰 마커 (Dancheong Blue) */}
            <g
              style={{
                transform: `translate(${pieceX}px, ${pieceY}px)`,
                transition: 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <circle
                cx={0}
                cy={0}
                r={activeStation ? 18.5 : 11}
                fill="none"
                stroke="#2563EB"
                strokeWidth="3.2"
              />
              {(() => {
                const badgeOffsetY = !activeStation ? 0 : pieceY < 65 ? 21 : -21;
                return (
                  <>
                    <circle
                      cx={0}
                      cy={badgeOffsetY}
                      r="9"
                      fill="#2563EB"
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                    />
                    <text
                      x={0}
                      y={badgeOffsetY + 0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="9"
                      fontWeight="800"
                      fill="#FFFFFF"
                    >
                      말
                    </text>
                  </>
                );
              })()}
            </g>
          </svg>
        </div>

        {/* 채집된 번호 순서 미니 표시 (16px 폰트 보장) */}
        <div className="mt-3.5 flex items-center justify-between gap-2 text-[16px]">
          <span className="font-bold text-[#1A1A1A] shrink-0">채집 순서</span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end tabular-nums">
            {Array.from({ length: YUT_TARGET_NUMBERS }, (_, i) => {
              const num = state.collectedNumbers[i];
              return (
                <span
                  key={i}
                  className={[
                    'inline-flex h-9 w-9 items-center justify-center rounded-full text-[16px] font-extrabold',
                    num !== undefined
                      ? 'bg-[#059669] text-white shadow-xs'
                      : 'bg-[#F3EFEA] text-[#887364] border border-[#DBC2B0]',
                  ].join(' ')}
                >
                  {num !== undefined ? num : i + 1}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* CMP-303: 4개 윷가락 투구 애니메이션 영역 & 결과 배너 */}
      <section
        aria-label="윷가락 투구 결과 영역"
        className="elevation-1 rounded-[16px] p-4"
      >
        <div className="flex items-center justify-between gap-2 text-[16px] mb-3 flex-wrap">
          <span className="font-semibold text-[#554336]">윷가락 4개 (X = 백도)</span>
          <span className="font-extrabold text-[#8D4B00]">
            {state.lastThrow
              ? `${YUT_RESULT_META[state.lastThrow.resultCode].name} (${
                  YUT_RESULT_META[state.lastThrow.resultCode].description
                })`
              : '투구 대기 중'}
          </span>
        </div>

        {/* 4개 윷가락 시각화 */}
        <div
          key={state.throwNonce}
          className="flex items-center justify-center gap-5 rounded-[12px] bg-[#F3EFEA] py-4 px-3 border border-[#DBC2B0]"
        >
          {sticksToShow.map((stick, idx) => (
            <div
              key={stick.id}
              className={[
                'flex flex-col items-center gap-1.5',
                isThrowing ? 'animate-yut-toss' : '',
              ].join(' ')}
              style={isThrowing ? { animationDelay: `${idx * 45}ms` } : undefined}
            >
              <div
                className={[
                  'relative h-[88px] w-[32px] rounded-full border-2 flex flex-col items-center justify-center shadow-xs transition-colors',
                  stick.isBelly
                    ? 'bg-[#FFF7E6] border-[#B15F00]'
                    : 'bg-[#7C4A1D] border-[#4A2B0F]',
                ].join(' ')}
                aria-label={`${idx + 1}번 윷가락 ${stick.isBelly ? '앞면 배' : '뒷면 등'}${
                  stick.isBackDoStick ? ' 백도 X 표기' : ''
                }`}
              >
                {stick.isBelly ? (
                  <>
                    <span className="w-3.5 h-[2px] bg-[#D9A760] rounded-full mb-2" />
                    {stick.isBackDoStick ? (
                      <span className="text-[19px] font-black text-[#DC2626] leading-none">
                        X
                      </span>
                    ) : (
                      <span className="w-3.5 h-[2px] bg-[#D9A760] rounded-full" />
                    )}
                    <span className="w-3.5 h-[2px] bg-[#D9A760] rounded-full mt-2" />
                  </>
                ) : (
                  <>
                    <span className="w-4 h-[2px] bg-[#E5C191]/75 rounded-full my-1.5" />
                    <span className="w-4 h-[2px] bg-[#E5C191]/75 rounded-full my-1.5" />
                    <span className="w-4 h-[2px] bg-[#E5C191]/75 rounded-full my-1.5" />
                    {stick.isBackDoStick && (
                      <span className="absolute -bottom-1 right-0.5 text-[11px] font-black text-[#FEF3C7]">
                        X
                      </span>
                    )}
                  </>
                )}
              </div>
              <span className="text-[16px] font-bold text-[#1A1A1A] whitespace-nowrap">
                {stick.isBelly ? (stick.isBackDoStick ? '배(X)' : '배') : '등'}
              </span>
            </div>
          ))}
        </div>

        {/* 투구 직후 이동 결과 알림 배너 */}
        <div
          role="status"
          aria-live="polite"
          className={[
            'mt-3.5 rounded-[12px] border-[1.5px] px-4 py-3.5 text-center text-[16px] font-bold leading-snug transition-colors',
            bannerToneClass,
          ].join(' ')}
        >
          {state.lastThrow
            ? state.lastThrow.bannerText
            : '아래 [윷 던지기] 버튼을 눌러 번호를 뽑아보세요!'}
        </div>
      </section>

      {/* CMP-304: 윷 던지기 메인 버튼 (54px Imperial Gold) 및 새 판 깔기 보조 버튼 */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={state.isFinished || isThrowing}
          onClick={onThrowYut}
          className={[
            'flex-1 min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold transition-all whitespace-nowrap',
            state.isFinished
              ? 'bg-[#E5E2E1] text-[#4B5563] cursor-not-allowed'
              : 'btn-primary-gold disabled:opacity-70',
          ].join(' ')}
        >
          {state.isFinished
            ? '6개 채집 완료'
            : isThrowing
              ? '윷 던지는 중...'
              : '윷 던지기'}
        </button>

        <button
          type="button"
          onClick={onResetBoard}
          className="btn-secondary-hanji min-h-[54px] shrink-0 rounded-[12px] px-4 py-3.5 text-[16px] font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
        >
          <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>새 판</span>
        </button>
      </div>
    </div>
  );
}
