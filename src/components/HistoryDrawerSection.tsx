import { useState } from 'react';
import { AlertTriangle, Info, RotateCcw, Trash2 } from 'lucide-react';
import {
  GAME_MODE_META,
  HISTORY_POLICY,
  OFFICIAL_WINNING_DRAWS,
  ROUND_RESET_POLICY,
} from '../constants/commonCodes';
import { evaluateLottoRank } from '../core/lottoValidator';
import { RoundHistoryMap, SavedLottoGame } from '../storage/historyStore';
import { LottoBallRow } from './LottoBallRow';

interface HistoryDrawerSectionProps {
  recentRounds: number[]; // 최근 5회차
  selectedRound: number;
  activeRound: number;
  hasActiveBoardProgress: boolean;
  history: RoundHistoryMap;
  onSelectRound: (round: number) => void;
  onDeleteGame: (round: number, gameId: string) => void;
  onResetRound: (round: number) => void;
}

export function HistoryDrawerSection({
  recentRounds,
  selectedRound,
  activeRound,
  hasActiveBoardProgress,
  history,
  onSelectRound,
  onDeleteGame,
  onResetRound,
}: HistoryDrawerSectionProps) {
  const [showPolicyGuide, setShowPolicyGuide] = useState<boolean>(false);
  const [confirmingReset, setConfirmingReset] = useState<boolean>(false);

  const games: SavedLottoGame[] = history[selectedRound] ?? [];
  const officialDraw = OFFICIAL_WINNING_DRAWS[selectedRound];
  const isCurrentActiveRound = selectedRound === activeRound;
  const canResetRound = games.length > 0 || (isCurrentActiveRound && hasActiveBoardProgress);

  const handleConfirmReset = () => {
    setConfirmingReset(false);
    onResetRound(selectedRound);
  };

  return (
    <section
      aria-label="회차별 번호 보관함"
      className="relative elevation-1 rounded-[16px] p-5"
    >
      {/* Header with 4px Dancheong Blue Indicator Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-1 h-6 rounded-full bg-[#2563EB] shrink-0"
          />
          <h2 className="text-[22px] font-bold leading-[30px] tracking-[-0.01em] text-[#1A1A1A] truncate">
            내 번호 보관함
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowPolicyGuide((prev) => !prev)}
          aria-expanded={showPolicyGuide}
          className="btn-secondary-hanji min-h-[48px] shrink-0 inline-flex items-center gap-1.5 rounded-[12px] px-3 py-2 text-[16px] font-bold whitespace-nowrap transition-all"
        >
          <Info className="w-4 h-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
          <span>초기화 기준</span>
        </button>
      </div>

      <p className="mt-1.5 text-[16px] text-[#4B5563] tabular-nums">
        최근 {HISTORY_POLICY.MAX_ROUNDS}회차 보관 · 회차당 최대 {HISTORY_POLICY.MAX_GAMES_PER_ROUND}게임
      </p>

      {/* 회차 초기화 기준 안내 박스 (토글) */}
      {showPolicyGuide && (
        <div className="mt-3.5 rounded-[12px] bg-[#F3EFEA] border border-[#DBC2B0] p-4 space-y-2.5 animate-pop-in">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[17px] font-extrabold text-[#1A1A1A]">
              회차 게임 초기화 기준
            </span>
            <span className="dancheong-badge-blue rounded-full px-3 py-0.5 text-[16px] font-bold whitespace-nowrap">
              {ROUND_RESET_POLICY.CUTOFF_LABEL}
            </span>
          </div>
          <ul className="space-y-2 text-[16px] text-[#1A1A1A] leading-relaxed">
            {ROUND_RESET_POLICY.RULES.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-extrabold text-[#D97706] shrink-0 tabular-nums">
                  {idx + 1}.
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* CMP-404: 회차 선택 가로 스크롤 탭 바 (48px 터치 영역, 16px 폰트) */}
      <div
        role="tablist"
        aria-label="회차 선택"
        className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {recentRounds.map((round) => {
          const isSelected = round === selectedRound;
          const count = (history[round] ?? []).length;
          return (
            <button
              key={round}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setConfirmingReset(false);
                onSelectRound(round);
              }}
              className={[
                'min-h-[48px] shrink-0 rounded-[12px] px-4 py-2.5 text-[16px] font-bold transition-all whitespace-nowrap tabular-nums active:scale-[0.98]',
                isSelected
                  ? 'bg-[#D97706] text-white elevation-2-gold'
                  : 'bg-[#F3EFEA] text-[#1A1A1A] hover:bg-[#EAE7E7]',
              ].join(' ')}
            >
              제{round}회{count > 0 ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      {/* 선택 회차 상태 및 수동 초기화 컨트롤 바 */}
      <div className="mt-3.5 flex items-center justify-between gap-2 rounded-[12px] bg-[#FBF9F5] border border-[#E5E7EB] px-3.5 py-2.5">
        <span className="text-[16px] font-bold text-[#554336] tabular-nums">
          제{selectedRound}회 저장{' '}
          <strong className="text-[#1A1A1A]">{games.length}</strong> / {HISTORY_POLICY.MAX_GAMES_PER_ROUND}게임
        </span>
        <button
          type="button"
          disabled={!canResetRound}
          onClick={() => setConfirmingReset(true)}
          className={[
            'min-h-[48px] shrink-0 inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[16px] font-bold transition-all whitespace-nowrap',
            canResetRound
              ? 'border-[1.5px] border-[#DC2626] bg-white text-[#DC2626] hover:bg-[#FFDAD6]/40 active:scale-[0.98]'
              : 'border border-[#E5E7EB] bg-[#F3EFEA] text-[#887364] cursor-not-allowed',
          ].join(' ')}
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>회차 초기화</span>
        </button>
      </div>

      {/* 과거 회차 선택 시 공식 당첨번호 기준 표시 */}
      {officialDraw && (
        <div className="mt-4 rounded-[12px] bg-[#F3EFEA] border border-[#DBC2B0] px-4 py-4">
          <div className="flex items-center justify-between gap-2 text-[16px] text-[#554336] mb-3 tabular-nums flex-wrap">
            <span className="font-bold text-[#1A1A1A]">
              제{officialDraw.round}회 당첨번호
            </span>
            <span className="font-medium">{officialDraw.drawDate} 추첨</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            <LottoBallRow numbers={officialDraw.numbers} size="sm" />
            <span className="mx-1 text-[18px] font-extrabold text-[#887364]">+</span>
            <span
              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[#F59E0B] lotto-ball-gloss text-[16px] font-extrabold text-white ring-2 ring-[#D97706] tabular-nums"
              style={{ textShadow: '0 1px 2px rgba(120, 53, 15, 0.65)' }}
              title="보너스 번호"
            >
              {officialDraw.bonus}
            </span>
          </div>
        </div>
      )}

      {/* CMP-405: 회차 내 저장 게임 리스트 */}
      <div className="mt-4">
        {games.length === 0 ? (
          <div className="rounded-[12px] bg-[#F3EFEA] px-4 py-7 text-center">
            <p className="text-[17px] font-bold text-[#1A1A1A]">
              제{selectedRound}회에 저장된 번호가 없습니다
            </p>
            <p className="mt-1.5 text-[16px] text-[#4B5563]">
              {isCurrentActiveRound
                ? '번호를 추출한 뒤 [현재 회차 저장]을 눌러 보관하세요.'
                : '과거 회차에 저장한 번호가 있으면 당첨 등수를 자동 표시합니다.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB]">
            {games.map((game, idx) => {
              const modeMeta = GAME_MODE_META[game.mode];
              const rankEval = evaluateLottoRank(game.numbers, game.round);
              const savedDate = new Date(game.savedAt);
              const timeStr = `${String(savedDate.getHours()).padStart(2, '0')}:${String(
                savedDate.getMinutes()
              ).padStart(2, '0')}`;

              return (
                <li key={game.id} className="py-4 first:pt-2 last:pb-1">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-[16px] text-[#4B5563] tabular-nums flex-wrap">
                      <span className="font-extrabold text-[#1A1A1A] whitespace-nowrap">
                        게임 {games.length - idx}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#8D4B00] whitespace-nowrap">
                        {modeMeta.shortLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{timeStr}</span>
                      {rankEval && (
                        <span
                          className={[
                            'rounded-full px-3 py-0.5 text-[16px] font-bold whitespace-nowrap',
                            rankEval.result.rank !== null
                              ? 'dancheong-badge-red'
                              : 'bg-[#F3EFEA] text-[#4B5563]',
                          ].join(' ')}
                        >
                          {rankEval.result.label}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteGame(game.round, game.id)}
                      aria-label={`게임 ${games.length - idx} 삭제`}
                      className="min-h-[48px] min-w-[48px] -mr-2 inline-flex items-center justify-center rounded-[12px] text-[#4B5563] hover:bg-[#FFDAD6] hover:text-[#DC2626] transition-colors shrink-0"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex justify-center sm:justify-start">
                    <LottoBallRow
                      numbers={game.numbers}
                      size="md"
                      matchedNumbers={rankEval?.result.matchedNumbers}
                      bonusNumber={rankEval?.draw.bonus}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* 수동 회차 초기화 2단계 확인 모달 (iframe 안전) */}
      {confirmingReset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="round-reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1A]/65 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-[380px] rounded-[16px] bg-white p-6 shadow-2xl border border-[#E5E7EB] animate-pop-in">
            <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFDAD6] text-[#DC2626]">
              <AlertTriangle className="w-7 h-7" aria-hidden="true" />
            </div>

            <h3
              id="round-reset-modal-title"
              className="text-center text-[20px] font-extrabold text-[#1A1A1A] leading-snug"
            >
              제{selectedRound}회 게임을 모두 초기화할까요?
            </h3>

            <p className="mt-2.5 text-center text-[16px] text-[#4B5563] leading-relaxed">
              {isCurrentActiveRound
                ? `제${selectedRound}회 저장 목록(${games.length}게임)과 현재 진행 중인 5개 게임판·추출 결과가 모두 초기화됩니다.`
                : `제${selectedRound}회에 저장된 ${games.length}개의 번호 조합이 모두 삭제됩니다.`}
            </p>

            <p className="mt-2 rounded-[10px] bg-[#F3EFEA] px-3.5 py-2.5 text-center text-[16px] font-medium text-[#554336]">
              다른 회차 보관함은 그대로 유지됩니다.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="btn-secondary-hanji min-h-[54px] rounded-[12px] px-4 py-3 text-[18px] font-bold transition-all"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="min-h-[54px] rounded-[12px] bg-[#DC2626] px-4 py-3 text-[18px] font-bold text-white hover:bg-[#BB0112] active:scale-[0.98] transition-all shadow-sm"
              >
                초기화 실행
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
