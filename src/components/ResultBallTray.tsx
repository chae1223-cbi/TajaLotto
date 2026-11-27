import { BookmarkPlus, CheckCircle2 } from 'lucide-react';
import { GAME_MODE, GAME_MODE_META, LOTTO_STAT } from '../constants/commonCodes';
import { LottoValidationResult } from '../core/lottoValidator';
import { LottoBallRow } from './LottoBallRow';

export interface ActiveLottoResult {
  mode: GAME_MODE;
  numbers: number[];
  validation: LottoValidationResult;
  autoFilledCount?: number;
  extractedNonce: number;
}

interface ResultBallTrayProps {
  result: ActiveLottoResult | null;
  activeRound: number;
  alreadySavedInRound: boolean;
  onSaveToRound: () => void;
}

export function ResultBallTray({
  result,
  activeRound,
  alreadySavedInRound,
  onSaveToRound,
}: ResultBallTrayProps) {
  if (!result) {
    return (
      <section
        aria-label="추출 결과 대기"
        className="elevation-1 rounded-[16px] p-5"
      >
        <div className="flex items-center gap-2.5 mb-2">
          <span
            aria-hidden="true"
            className="w-1 h-6 rounded-full bg-[#D97706] shrink-0"
          />
          <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.01em] text-[#1A1A1A]">
            확정된 행운 번호
          </h2>
        </div>
        <div className="mt-3 rounded-[12px] bg-[#F3EFEA] px-4 py-6 text-center">
          <p className="text-[17px] font-semibold text-[#1A1A1A]">
            추출된 행운 번호가 여기에 표시됩니다
          </p>
          <p className="mt-1.5 text-[16px] text-[#4B5563]">
            위 게임을 완료하면 5색 로또 볼 6개가 확정됩니다.
          </p>
        </div>
      </section>
    );
  }

  const modeMeta = GAME_MODE_META[result.mode];
  const showStatInfo = modeMeta.showStatBadges; // M01, M02만 노출 / M03 윷놀이 제외

  return (
    <section
      aria-label="행운 번호 추출 결과"
      className="elevation-1 rounded-[16px] p-5"
    >
      {/* Card Header with 4px Dancheong Gold Indicator Bar */}
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-1 h-6 rounded-full bg-[#D97706] shrink-0"
          />
          <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.01em] text-[#1A1A1A] truncate">
            확정된 행운 번호
          </h2>
        </div>
        <span className="dancheong-badge-gold rounded-full px-3.5 py-1 text-[16px] font-bold whitespace-nowrap shrink-0">
          {modeMeta.shortLabel}
        </span>
      </div>

      {/* CMP-401: 동행복권 5색 로또 볼 리스트 */}
      <div className="py-6">
        <LottoBallRow
          key={result.extractedNonce}
          numbers={result.numbers}
          size="lg"
          highlightAll
        />
      </div>

      {/* CMP-402: 조건부 통계 균형 검증 배지 (M01, M02만 노출 / M03 제외) */}
      {showStatInfo ? (
        <div
          className="mb-5 rounded-[12px] bg-[#F3EFEA] px-4 py-3.5 space-y-2"
          aria-label="통계 균형 검증 결과"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="dancheong-badge-green rounded-full px-3 py-1 text-[16px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {result.validation.status === LOTTO_STAT.S_PASS
                  ? '황금구간 통과'
                  : '통계 보정 완료'}
              </span>
            </span>
            <span className="text-[16px] font-bold text-[#1A1A1A] tabular-nums">
              총합 {result.validation.sum} · 홀짝 {result.validation.oddCount}:{result.validation.evenCount}
            </span>
          </div>
          <p className="text-[16px] font-medium text-[#554336]">
            OMR 7×7 공간 분산 및 연속번호 기준을 모두 충족했습니다.
          </p>
        </div>
      ) : (
        <div className="mb-5 rounded-[12px] bg-[#F3EFEA] px-4 py-3.5 text-center">
          {result.autoFilledCount && result.autoFilledCount > 0 ? (
            <p className="text-[16px] font-semibold text-[#8D4B00]">
              부족한 {result.autoFilledCount}개 번호는 남은 번호대에서 자동 완성되었습니다.
            </p>
          ) : (
            <p className="text-[16px] font-medium text-[#554336]">
              50칸 확장 윷판에서 말이 직접 채집한 6개의 행운 번호입니다.
            </p>
          )}
        </div>
      )}

      {/* CMP-403: 현재 회차 저장 액션 버튼 (Design MD Primary Gold 54px) */}
      <button
        type="button"
        onClick={onSaveToRound}
        className={[
          'w-full min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap',
          alreadySavedInRound ? 'btn-secondary-hanji' : 'btn-primary-gold',
        ].join(' ')}
      >
        <BookmarkPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>
          {alreadySavedInRound
            ? `제${activeRound}회 보관함에 저장됨`
            : `현재 회차 저장 (제${activeRound}회)`}
        </span>
      </button>
    </section>
  );
}
