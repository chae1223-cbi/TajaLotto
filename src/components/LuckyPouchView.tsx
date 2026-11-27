import { RotateCcw } from 'lucide-react';
import { getLottoBallTone } from '../core/lottoValidator';
import {
  LuckyPouchState,
  POUCH_TOTAL_PAIRS,
} from '../core/luckyPouchEngine';

interface LuckyPouchViewProps {
  state: LuckyPouchState;
  onFlipCard: (cardId: number) => void;
  onResetGame: () => void;
}

export function LuckyPouchView({
  state,
  onFlipCard,
  onResetGame,
}: LuckyPouchViewProps) {
  const bannerClass = (() => {
    switch (state.lastEventKind) {
      case 'COMPLETED':
        return 'bg-[#059669] text-white border-[#047857]';
      case 'MATCH':
        return 'bg-[#FEF3C7] text-[#6E3900] border-[#D97706]';
      case 'MISMATCH':
        return 'bg-[#FFDAD6] text-[#93000A] border-[#DC2626]';
      default:
        return 'bg-[#F3EFEA] text-[#1A1A1A] border-[#DBC2B0]';
    }
  })();

  return (
    <div className="space-y-5">
      {/* 진행 상태 헤더 카드 (Level 1 Elevation + 4px Dancheong Red Bar) */}
      <div className="elevation-1 rounded-[16px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-6 rounded-full bg-[#DC2626] shrink-0"
            />
            <h2 className="text-[19px] font-bold leading-[26px] text-[#1A1A1A] truncate">
              복주머니 짝맞추기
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
            맞춘 짝{' '}
            <span className="text-[#059669]">
              {state.matchedPairs} / {POUCH_TOTAL_PAIRS}쌍
            </span>
          </span>
          <span className="font-bold text-[#554336]">
            시도 {state.attempts}회
          </span>
        </div>
      </div>

      {/* 3열 × 4행 12장 복주머니 카드 보드 (Design MD 12px gutter) */}
      <section
        aria-label="복주머니 12장 기억력 카드판"
        className="elevation-1 rounded-[16px] p-4"
      >
        <div className="grid grid-cols-3 gap-3">
          {state.cards.map((card) => {
            const isOpen = card.isFlipped || card.isMatched;
            const tone = getLottoBallTone(card.lottoNumber);

            return (
              <button
                key={card.id}
                type="button"
                disabled={isOpen || state.isMismatchLocked || state.isCompleted}
                onClick={() => onFlipCard(card.id)}
                aria-label={
                  card.isMatched
                    ? `${card.name} 짝 맞춤 완료, 행운번호 ${card.lottoNumber}번`
                    : card.isFlipped
                      ? `${card.name} 열림`
                      : `${card.id + 1}번 복주머니 뒤집기`
                }
                className={[
                  'relative aspect-square min-h-[104px] w-full rounded-[14px] flex flex-col items-center justify-center p-2 select-none transition-all duration-200 active:scale-[0.97]',
                  card.isMatched
                    ? 'bg-[#FEF3C7] border-2 border-[#D97706] elevation-2-gold'
                    : card.isFlipped
                      ? 'bg-white border-2 border-[#2563EB] shadow-sm animate-pop-in'
                      : 'bg-[#B91C1C] border-2 border-[#D97706] shadow-xs hover:bg-[#991B1B]',
                ].join(' ')}
              >
                {!isOpen ? (
                  /* 덮여 있는 전통 복주머니 앞면 */
                  <div className="w-full h-full rounded-[10px] border border-[#F59E0B]/60 flex flex-col items-center justify-center gap-1">
                    <span className="w-11 h-11 rounded-full bg-[#FEF3C7]/15 border border-[#F59E0B] inline-flex items-center justify-center text-[24px] font-black text-[#FEF3C7] leading-none">
                      福
                    </span>
                    <span className="text-[16px] font-bold text-[#FFF7ED] leading-tight">
                      열기
                    </span>
                  </div>
                ) : card.isMatched ? (
                  /* 짝 맞춘 카드: 공식 5색 로또 볼 + 문양 이름 */
                  <div className="flex flex-col items-center justify-center gap-1.5 animate-pop-in">
                    <span
                      className={[
                        'w-[44px] h-[44px] rounded-full inline-flex items-center justify-center text-[20px] font-extrabold tabular-nums lotto-ball-gloss shadow-sm',
                        tone.bg,
                        tone.text,
                      ].join(' ')}
                      style={
                        tone.needsTextShadow
                          ? { textShadow: '0 1px 2px rgba(120, 53, 15, 0.65)' }
                          : undefined
                      }
                    >
                      {card.lottoNumber}
                    </span>
                    <span className="text-[16px] font-bold text-[#6E3900] leading-none whitespace-nowrap">
                      {card.name}
                    </span>
                  </div>
                ) : (
                  /* 1장 열려 있는 상태: 전통 길상 한자 + 이름 */
                  <div className="flex flex-col items-center justify-center gap-1">
                    <span
                      className="w-12 h-12 rounded-full inline-flex items-center justify-center text-[26px] font-black leading-none"
                      style={{
                        backgroundColor: card.bgTintHex,
                        color: card.accentHex,
                        border: `1.5px solid ${card.accentHex}`,
                      }}
                    >
                      {card.hanja}
                    </span>
                    <span className="text-[16px] font-bold text-[#1A1A1A] leading-tight whitespace-nowrap">
                      {card.name}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* 채집 순서 슬롯 */}
        <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[16px]">
          <span className="font-bold text-[#1A1A1A] shrink-0">획득 번호</span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end tabular-nums">
            {Array.from({ length: POUCH_TOTAL_PAIRS }, (_, i) => {
              const num = state.collectedNumbers[i];
              return (
                <span
                  key={i}
                  className={[
                    'inline-flex h-9 w-9 items-center justify-center rounded-full text-[16px] font-extrabold',
                    num !== undefined
                      ? 'bg-[#D97706] text-white shadow-xs'
                      : 'bg-[#F3EFEA] text-[#887364] border border-[#DBC2B0]',
                  ].join(' ')}
                >
                  {num !== undefined ? num : i + 1}
                </span>
              );
            })}
          </div>
        </div>

        {/* 진행 안내 배너 */}
        <div
          role="status"
          aria-live="polite"
          className={[
            'mt-3.5 rounded-[12px] border-[1.5px] px-4 py-3.5 text-center text-[16px] font-bold leading-snug transition-colors',
            bannerClass,
          ].join(' ')}
        >
          {state.lastEventText}
        </div>
      </section>

      {/* 하단 새 판 시작 액션 버튼 (완주 시 Primary Gold 강조) */}
      <button
        type="button"
        onClick={onResetGame}
        className={[
          'w-full min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap',
          state.isCompleted ? 'btn-primary-gold' : 'btn-secondary-hanji',
        ].join(' ')}
      >
        <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{state.isCompleted ? '새 복주머니로 다시 뽑기' : '복주머니 새로 섞기'}</span>
      </button>
    </div>
  );
}
