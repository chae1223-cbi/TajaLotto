import { LOTTO_STAT } from '../constants/commonCodes';
import { validateLottoNumbers } from './lottoValidator';

export const SUDOKU_MAX_MISTAKES = 3;
export const SUDOKU_DEFAULT_BLANKS = 22;

export interface StandardSudokuState {
  solution: number[]; // 길이 81 (1~9)
  puzzle: number[]; // 초기 퍼즐 (0 = 빈칸)
  board: number[]; // 현재 보드 상태 (0 = 빈칸)
  fixedMask: boolean[]; // 초기 고정 숫자 여부
  selectedCell: number | null;
  mistakes: number; // 0 ~ 3
  isGameOver: boolean; // 오답 3회 도달 시 true
  isCompleted: boolean; // 81칸 모두 정답 완료 시 true
  remainingBlanks: number;
  lastMistakeCell: number | null;
  lastMistakeNonce: number; // 흔들림 애니메이션 트리거용
  extractedCells: number[]; // 상단 1~5행(0~44) 중 추출된 6개 셀 인덱스
  extractedNumbers: number[] | null; // 오름차순 6개 행운 번호 (cellIndex + 1)
}

/**
 * 표준 9x9 기본 유효 스도쿠 패턴
 */
const BASE_GRID: number[][] = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9],
  [4, 5, 6, 7, 8, 9, 1, 2, 3],
  [7, 8, 9, 1, 2, 3, 4, 5, 6],
  [2, 3, 1, 5, 6, 4, 8, 9, 7],
  [5, 6, 4, 8, 9, 7, 2, 3, 1],
  [8, 9, 7, 2, 3, 1, 5, 6, 4],
  [3, 1, 2, 6, 4, 5, 9, 7, 8],
  [6, 4, 5, 9, 7, 8, 3, 1, 2],
  [9, 7, 8, 3, 1, 2, 6, 4, 5],
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateCompleteSudokuSolution(): number[] {
  const digitMap = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const bandOrder = shuffleArray([0, 1, 2]);
  const stackOrder = shuffleArray([0, 1, 2]);

  const rowOrder: number[] = [];
  for (const band of bandOrder) {
    const inner = shuffleArray([0, 1, 2]);
    for (const r of inner) {
      rowOrder.push(band * 3 + r);
    }
  }

  const colOrder: number[] = [];
  for (const stack of stackOrder) {
    const inner = shuffleArray([0, 1, 2]);
    for (const c of inner) {
      colOrder.push(stack * 3 + c);
    }
  }

  const transpose = Math.random() < 0.5;
  const flat = new Array<number>(81);

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const srcR = transpose ? colOrder[c] : rowOrder[r];
      const srcC = transpose ? rowOrder[r] : colOrder[c];
      const baseVal = BASE_GRID[srcR][srcC];
      flat[r * 9 + c] = digitMap[baseVal - 1];
    }
  }

  return flat;
}

/**
 * 쉬운 난이도 보장을 위해 Naked Singles만으로 끝까지 풀 수 있는지 검증합니다.
 */
function isSolvableBySingles(puzzle: number[]): boolean {
  const work = [...puzzle];
  let progress = true;

  while (progress) {
    progress = false;
    for (let idx = 0; idx < 81; idx++) {
      if (work[idx] !== 0) continue;

      const r = Math.floor(idx / 9);
      const c = idx % 9;
      const boxR = Math.floor(r / 3) * 3;
      const boxC = Math.floor(c / 3) * 3;

      const used = new Set<number>();
      for (let i = 0; i < 9; i++) {
        if (work[r * 9 + i] !== 0) used.add(work[r * 9 + i]);
        if (work[i * 9 + c] !== 0) used.add(work[i * 9 + c]);
      }
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          const val = work[(boxR + dr) * 9 + (boxC + dc)];
          if (val !== 0) used.add(val);
        }
      }

      if (used.size === 8) {
        for (let d = 1; d <= 9; d++) {
          if (!used.has(d)) {
            work[idx] = d;
            progress = true;
            break;
          }
        }
      }
    }
  }

  return work.every((v) => v !== 0);
}

/**
 * 새로운 쉬운 난이도(빈칸 22칸 기본) 표준 3x3 스도쿠 상태 생성
 */
export function createStandardSudokuState(
  blankTarget: number = SUDOKU_DEFAULT_BLANKS
): StandardSudokuState {
  const solution = generateCompleteSudokuSolution();
  const puzzle = [...solution];
  const candidateIndices = shuffleArray(Array.from({ length: 81 }, (_, i) => i));

  let removed = 0;
  for (const idx of candidateIndices) {
    if (removed >= blankTarget) break;
    const backup = puzzle[idx];
    puzzle[idx] = 0;
    if (isSolvableBySingles(puzzle)) {
      removed += 1;
    } else {
      puzzle[idx] = backup;
    }
  }

  const fixedMask = puzzle.map((v) => v !== 0);
  const firstEmpty = puzzle.findIndex((v) => v === 0);

  return {
    solution,
    puzzle,
    board: [...puzzle],
    fixedMask,
    selectedCell: firstEmpty >= 0 ? firstEmpty : null,
    mistakes: 0,
    isGameOver: false,
    isCompleted: removed === 0,
    remainingBlanks: removed,
    lastMistakeCell: null,
    lastMistakeNonce: 0,
    extractedCells: [],
    extractedNumbers: null,
  };
}

export function selectSudokuCell(
  state: StandardSudokuState,
  cellIndex: number
): StandardSudokuState {
  if (cellIndex < 0 || cellIndex >= 81) return state;
  return {
    ...state,
    selectedCell: cellIndex,
  };
}

export interface SudokuInputOutcome {
  state: StandardSudokuState;
  result: 'IGNORED' | 'CORRECT' | 'MISTAKE' | 'GAME_OVER' | 'COMPLETED';
}

/**
 * 선택된 셀에 숫자(1~9) 입력 및 3회 오답 게임 종료 판정
 */
export function applySudokuDigit(
  state: StandardSudokuState,
  digit: number
): SudokuInputOutcome {
  if (state.isGameOver || state.isCompleted) {
    return { state, result: 'IGNORED' };
  }
  const idx = state.selectedCell;
  if (idx === null || idx < 0 || idx >= 81) {
    return { state, result: 'IGNORED' };
  }
  if (state.fixedMask[idx] || state.board[idx] === state.solution[idx]) {
    return { state, result: 'IGNORED' };
  }
  if (digit < 1 || digit > 9) {
    return { state, result: 'IGNORED' };
  }

  // 정답 체크
  if (state.solution[idx] === digit) {
    const nextBoard = [...state.board];
    nextBoard[idx] = digit;
    const remainingBlanks = nextBoard.reduce((acc, v, i) => acc + (v === state.solution[i] ? 0 : 1), 0);
    const isCompleted = remainingBlanks === 0;

    // 다음 빈칸으로 자동 포커스 이동 (편의성)
    let nextSelected: number | null = idx;
    if (!isCompleted) {
      const nextEmptyAfter = nextBoard.findIndex((v, i) => i > idx && v === 0);
      const firstEmpty = nextBoard.findIndex((v) => v === 0);
      nextSelected = nextEmptyAfter >= 0 ? nextEmptyAfter : firstEmpty >= 0 ? firstEmpty : idx;
    }

    return {
      state: {
        ...state,
        board: nextBoard,
        selectedCell: nextSelected,
        remainingBlanks,
        isCompleted,
        lastMistakeCell: null,
      },
      result: isCompleted ? 'COMPLETED' : 'CORRECT',
    };
  }

  // 오답 처리
  const nextMistakes = state.mistakes + 1;
  const isGameOver = nextMistakes >= SUDOKU_MAX_MISTAKES;

  return {
    state: {
      ...state,
      mistakes: nextMistakes,
      isGameOver,
      lastMistakeCell: idx,
      lastMistakeNonce: state.lastMistakeNonce + 1,
    },
    result: isGameOver ? 'GAME_OVER' : 'MISTAKE',
  };
}

/**
 * 선택된 셀 지우기 (이미 정답으로 확정되지 않은 사용자 입력만 지움)
 */
export function clearSelectedSudokuCell(state: StandardSudokuState): StandardSudokuState {
  if (state.isGameOver || state.isCompleted || state.selectedCell === null) {
    return state;
  }
  const idx = state.selectedCell;
  if (state.fixedMask[idx] || state.board[idx] === 0) {
    return state;
  }
  const nextBoard = [...state.board];
  nextBoard[idx] = 0;
  const remainingBlanks = nextBoard.reduce((acc, v, i) => acc + (v === state.solution[i] ? 0 : 1), 0);

  return {
    ...state,
    board: nextBoard,
    remainingBlanks,
  };
}

/**
 * 퍼즐 완주 후 상단 1~5행(셀 인덱스 0~44 -> 로또 번호 1~45)에서
 * 통계 균형 검증(S_PASS) 및 3x3 블록 분산을 만족하는 6개 행운 번호 추출
 */
export function extractSudokuLuckyNumbers(state: StandardSudokuState): StandardSudokuState {
  if (!state.isCompleted) return state;

  const topCells = Array.from({ length: 45 }, (_, i) => i);

  // 1순위: 서로 다른 3x3 블록(상단 6개 블록: 0~5)에서 각 1개씩 뽑아 S_PASS 통과 시도
  const blocksTop6: number[][] = Array.from({ length: 6 }, () => []);
  for (const idx of topCells) {
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const blockId = Math.floor(r / 3) * 3 + Math.floor(c / 3); // 0..5
    blocksTop6[blockId].push(idx);
  }

  for (let attempt = 0; attempt < 800; attempt++) {
    const pickedCells = blocksTop6.map(
      (cells) => cells[Math.floor(Math.random() * cells.length)]
    );
    const numbers = pickedCells.map((idx) => idx + 1).sort((a, b) => a - b);
    if (validateLottoNumbers(numbers).status === LOTTO_STAT.S_PASS) {
      return {
        ...state,
        extractedCells: pickedCells.sort((a, b) => a - b),
        extractedNumbers: numbers,
      };
    }
  }

  // 2순위: 상단 45칸 전체에서 S_PASS 통과 조합 탐색
  for (let attempt = 0; attempt < 2000; attempt++) {
    const shuffled = shuffleArray(topCells).slice(0, 6);
    const numbers = shuffled.map((idx) => idx + 1).sort((a, b) => a - b);
    if (validateLottoNumbers(numbers).status === LOTTO_STAT.S_PASS) {
      return {
        ...state,
        extractedCells: shuffled.sort((a, b) => a - b),
        extractedNumbers: numbers,
      };
    }
  }

  // 안전 폴백
  const fallbackNums = [5, 14, 22, 29, 36, 43];
  return {
    ...state,
    extractedCells: fallbackNums.map((n) => n - 1),
    extractedNumbers: fallbackNums,
  };
}

/**
 * 특정 셀의 3x3 블록 인덱스(0~8) 반환
 */
export function getSudokuBoxIndex(cellIndex: number): number {
  const r = Math.floor(cellIndex / 9);
  const c = cellIndex % 9;
  return Math.floor(r / 3) * 3 + Math.floor(c / 3);
}
