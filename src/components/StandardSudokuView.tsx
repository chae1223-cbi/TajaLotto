import { AlertTriangle, Delete, Lock, RotateCcw, Sparkles } from 'lucide-react';
import { getLottoBallTone } from '../core/lottoValidator';
import {
  getSudokuBoxIndex,
  StandardSudokuState,
  SUDOKU_MAX_MISTAKES,
} from '../core/standardSudokuEngine';

interface StandardSudokuViewProps {
  state: StandardSudokuState;
  onSelectCell: (index: number) => void;
  onInputDigit: (digit: number) => void;
  onClearCell: () => void;
  onNewPuzzle: () => void;
  onExtractNumbers: () => void;
}

export function StandardSudokuView({
  state,
  onSelectCell,
  onInputDigit,
  onClearCell,
  onNewPuzzle,
  onExtractNumbers,
}: StandardSudokuViewProps) {
  const selectedRow = state.selectedCell !== null ? Math.floor(state.selectedCell / 9) : -1;
  const selectedCol = state.selectedCell !== null ? state.selectedCell % 9 : -1;
  const selectedBox = state.selectedCell !== null ? getSudokuBoxIndex(state.selectedCell) : -1;
  const selectedValue =
    state.selectedCell !== null ? state.board[state.selectedCell] : 0;

  const extractedSet = new Set(state.extractedCells);

  return (
    <div className="space-y-5">
      {/* CMP-101: 퍼즐 진행 상태 카드 (Level 1 Elevation) */}
      <div className="elevation-1 rounded-[16px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-6 rounded-full bg-[#D97706] shrink-0"
            />
            <h2 className="text-[19px] font-bold leading-[26px] text-[#1A1A1A] truncate">
              표준 3×3 스도쿠
            </h2>
          </div>

          <button
            type="button"
            onClick={onNewPuzzle}
            className="btn-secondary-hanji min-h-[48px] shrink-0 inline-flex items-center gap-1.5 rounded-[12px] px-3.5 py-2 text-[16px] font-bold whitespace-nowrap transition-all"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>새 퍼즐</span>
          </button>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E5E7EB]">
          {state.isCompleted ? (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="dancheong-badge-gold rounded-full px-3.5 py-1 text-[16px] font-bold whitespace-nowrap">
                퍼즐 완주!
              </span>
              <span className="text-[16px] font-bold text-[#8D4B00]">
                상단 1~45번 행운 구역 활성화
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 text-[16px] tabular-nums">
              <span className="font-bold text-[#1A1A1A]">
                남은 빈칸 <span className="text-[#8D4B00]">{state.remainingBlanks}칸</span>
              </span>
              <span
                className={[
                  'font-bold',
                  state.mistakes >= 2 ? 'text-[#DC2626]' : 'text-[#4B5563]',
                ].join(' ')}
              >
                실수 {state.mistakes} / {SUDOKU_MAX_MISTAKES}회
              </span>
            </div>
          )}
        </div>
      </div>

      {/* CMP-102: 표준 3x3 블록 9x9 스도쿠 보드 */}
      <div className="relative elevation-1 rounded-[16px] p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2 text-[16px] text-[#554336]">
          <span className="font-semibold">
            {state.isCompleted ? '상단 5줄(1~45번) 매핑' : '빈칸을 채워 번호를 여세요'}
          </span>
          <span className="font-medium text-[#4B5563] whitespace-nowrap">쉬움</span>
        </div>

        <div
          role="grid"
          aria-label="9x9 표준 스도쿠 보드"
          className="grid grid-cols-9 border-[2.5px] border-[#1A1A1A] rounded-[10px] overflow-hidden bg-white select-none"
        >
          {state.board.map((val, idx) => {
            const r = Math.floor(idx / 9);
            const c = idx % 9;
            const box = getSudokuBoxIndex(idx);

            const isSelected = state.selectedCell === idx;
            const isPeer =
              !isSelected &&
              state.selectedCell !== null &&
              (r === selectedRow || c === selectedCol || box === selectedBox);
            const isSameDigit =
              !isSelected && selectedValue !== 0 && val === selectedValue;

            const isTopLottoZone = idx < 45; // 1~5행 (로또 1~45번 매핑)
            const isExtractedCell = extractedSet.has(idx);
            const isMistakeCell = state.lastMistakeCell === idx;

            // 표준 3x3 굵은 구분선
            const borderRight =
              c === 8
                ? ''
                : c % 3 === 2
                  ? 'border-r-[2.5px] border-r-[#1A1A1A]'
                  : 'border-r border-r-[#E5E7EB]';
            const borderBottom =
              r === 8
                ? ''
                : r % 3 === 2
                  ? 'border-b-[2.5px] border-b-[#1A1A1A]'
                  : 'border-b border-b-[#E5E7EB]';

            // 완주 시 5행 하단에 1~45 구역 경계 황금 강조선
            const lottoZoneDivider =
              state.isCompleted && r === 4 ? 'border-b-[3px] border-b-[#D97706]' : '';

            let bgClass = 'bg-white';
            if (state.isCompleted) {
              bgClass = isTopLottoZone ? 'bg-[#FEF3C7]/85' : 'bg-[#F3EFEA]';
            } else if (isSelected) {
              bgClass = 'bg-[#FEF3C7] ring-2 ring-inset ring-[#D97706] z-10';
            } else if (isSameDigit) {
              bgClass = 'bg-[#FFDCC3]/70';
            } else if (isPeer) {
              bgClass = 'bg-[#F6F3F2]';
            }

            const lottoNum = idx + 1;
            const ballTone = isExtractedCell ? getLottoBallTone(lottoNum) : null;

            return (
              <button
                key={`${idx}-${isMistakeCell ? state.lastMistakeNonce : 0}`}
                type="button"
                role="gridcell"
                onClick={() => onSelectCell(idx)}
                aria-label={`${r + 1}행 ${c + 1}열 ${val === 0 ? '빈칸' : `숫자 ${val}`}${
                  isExtractedCell ? ` 로또 행운번호 ${lottoNum}번` : ''
                }`}
                className={[
                  'relative aspect-square w-full flex items-center justify-center tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]',
                  borderRight,
                  lottoZoneDivider || borderBottom,
                  bgClass,
                  isMistakeCell
                    ? 'animate-cell-shake ring-2 ring-inset ring-[#DC2626] bg-[#FFDAD6] z-10'
                    : '',
                ].join(' ')}
              >
                {isExtractedCell && ballTone ? (
                  <span
                    className={[
                      'w-[86%] h-[86%] rounded-full inline-flex items-center justify-center text-[16px] font-extrabold lotto-ball-gloss elevation-2-gold animate-pop-in',
                      ballTone.bg,
                      ballTone.text,
                    ].join(' ')}
                    style={
                      ballTone.needsTextShadow
                        ? { textShadow: '0 1px 2px rgba(120, 53, 15, 0.65)' }
                        : undefined
                    }
                  >
                    {lottoNum}
                  </span>
                ) : (
                  <span
                    className={[
                      'text-[20px] leading-none',
                      state.fixedMask[idx]
                        ? 'font-extrabold text-[#1A1A1A]'
                        : 'font-extrabold text-[#2563EB]',
                      state.isCompleted && !isTopLottoZone ? 'opacity-45' : '',
                    ].join(' ')}
                  >
                    {val === 0 ? '' : val}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* CMP-103: 오답 3회 게임 종료 및 재시작 유도 모달 */}
        {state.isGameOver && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sudoku-gameover-title"
            className="absolute inset-0 z-20 flex items-center justify-center rounded-[16px] bg-[#1A1A1A]/70 p-5 backdrop-blur-[2px]"
          >
            <div className="w-full max-w-[336px] rounded-[16px] bg-white p-6 text-center shadow-2xl border border-[#E5E7EB] animate-pop-in">
              <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFDAD6] text-[#DC2626]">
                <AlertTriangle className="w-7 h-7" aria-hidden="true" />
              </div>
              <h3
                id="sudoku-gameover-title"
                className="text-[20px] font-bold text-[#1A1A1A] leading-snug"
              >
                오답 3회로 게임이 종료되었습니다
              </h3>
              <p className="mt-2 text-[16px] text-[#4B5563] leading-relaxed">
                새 퍼즐로 다시 시작할까요?
              </p>
              <button
                type="button"
                onClick={onNewPuzzle}
                className="btn-primary-gold mt-5 w-full min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold transition-all"
              >
                새 퍼즐 시작
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CMP-104: 모바일 한 손 터치 숫자 키패드 (5열 x 2행, 버튼 높이 54px, 24px number-display) */}
      <div aria-label="숫자 입력 패드" className="grid grid-cols-5 gap-2.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={state.isCompleted || state.isGameOver}
            onClick={() => onInputDigit(digit)}
            className="min-h-[54px] rounded-[12px] border-[1.5px] border-[#D1D5DB] bg-white text-[24px] font-extrabold text-[#1A1A1A] tabular-nums shadow-xs hover:border-[#D97706] hover:bg-[#FEF3C7]/40 active:bg-[#FFDCC3] active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none transition-all"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={state.isCompleted || state.isGameOver}
          onClick={onClearCell}
          aria-label="선택 칸 지우기"
          className="min-h-[54px] rounded-[12px] border-[1.5px] border-[#D1D5DB] bg-[#F3EFEA] text-[16px] font-bold text-[#1A1A1A] inline-flex flex-col items-center justify-center gap-0.5 hover:bg-[#E5E2E1] active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none transition-all"
        >
          <Delete className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="leading-none">지움</span>
        </button>
      </div>

      {/* CMP-105: 잠금/해금 전환형 행운번호 추출 메인 버튼 (54px Imperial Gold) */}
      <button
        type="button"
        disabled={!state.isCompleted}
        onClick={onExtractNumbers}
        className={[
          'w-full min-h-[54px] rounded-[12px] px-6 py-3.5 text-[18px] font-bold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap',
          state.isCompleted
            ? 'btn-primary-gold'
            : 'bg-[#E5E2E1] text-[#4B5563] cursor-not-allowed',
        ].join(' ')}
      >
        {state.isCompleted ? (
          <>
            <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {state.extractedNumbers ? '상단 1~45 구역 다시 추출하기' : '행운번호 추출하기'}
            </span>
          </>
        ) : (
          <>
            <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>퍼즐을 모두 풀면 열립니다</span>
          </>
        )}
      </button>
    </div>
  );
}
