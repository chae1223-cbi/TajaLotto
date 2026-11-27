import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GAME_MODE,
  GAME_MODE_META,
  ZODIAC_12,
} from '../constants/commonCodes';
import {
  getUpcomingLottoRound,
  validateLottoNumbers,
} from '../core/lottoValidator';
import {
  createLuckyPouchState,
  flipPouchCard,
  LuckyPouchState,
  resolvePouchMismatch,
} from '../core/luckyPouchEngine';
import {
  applySudokuDigit,
  clearSelectedSudokuCell,
  createStandardSudokuState,
  extractSudokuLuckyNumbers,
  selectSudokuCell,
  StandardSudokuState,
} from '../core/standardSudokuEngine';
import {
  createTuhoGameState,
  executeTuhoThrow,
  TuhoGameState,
} from '../core/tuhoGameEngine';
import {
  createYutBoardState,
  executeYutThrow,
  YutBoardState,
} from '../core/yutBoardEngine';
import {
  spinZodiacCompass,
  ZodiacCompassResult,
} from '../core/zodiacCompassEngine';
import {
  clearRoundHistory,
  deleteGameFromHistory,
  loadHistory,
  RoundHistoryMap,
  saveGameToHistory,
  syncActiveRoundTransition,
} from '../storage/historyStore';
import {
  playArrowHitSound,
  playCompassSpinSound,
  playErrorSound,
  playSuccessChime,
  playTapSound,
  playWoodClackSound,
} from '../utils/soundFx';
import { HistoryDrawerSection } from './HistoryDrawerSection';
import { LuckyPouchView } from './LuckyPouchView';
import { ActiveLottoResult, ResultBallTray } from './ResultBallTray';
import { StandardSudokuView } from './StandardSudokuView';
import { TuhoGameView } from './TuhoGameView';
import { TossBannerAd } from './TossBannerAd';
import { YutBoardView } from './YutBoardView';
import { ZodiacCompassView } from './ZodiacCompassView';

const MODE_TABS: Array<{ code: GAME_MODE; buttonLabel: string; colSpan: string }> = [
  { code: GAME_MODE.M01, buttonLabel: '스도쿠', colSpan: 'col-span-2' },
  { code: GAME_MODE.M02, buttonLabel: '12지간', colSpan: 'col-span-2' },
  { code: GAME_MODE.M03, buttonLabel: '윷놀이', colSpan: 'col-span-2' },
  { code: GAME_MODE.M04, buttonLabel: '복주머니 짝맞추기', colSpan: 'col-span-3' },
  { code: GAME_MODE.M05, buttonLabel: '전통 투호 던지기', colSpan: 'col-span-3' },
];

type AppPage = 'home' | 'game' | 'results';

export function MobileAppShell() {
  // 실시간 다가오는 추첨 회차 정보 (매주 토요일 20:45 추첨 마감 시 자동 신규 회차 전환)
  const [roundInfo, setRoundInfo] = useState(() => getUpcomingLottoRound(new Date()));
  const activeRound = roundInfo.round;

  const [activeMode, setActiveMode] = useState<GAME_MODE>(GAME_MODE.M01);
  const [page, setPage] = useState<AppPage>('home');
  const lastOpenedResultNonce = useRef<number | null>(null);

  // 각 모드 진행 상태 보존 (탭 전환 시 상태 유지)
  const [sudokuState, setSudokuState] = useState<StandardSudokuState>(() =>
    createStandardSudokuState()
  );

  const [birthDate, setBirthDate] = useState<string>('1972-05-15');
  const [birthHourCode, setBirthHourCode] = useState<ZODIAC_12 | 'UNKNOWN'>('UNKNOWN');
  const [compassWheelAngle, setCompassWheelAngle] = useState<number>(0);
  const [isCompassSpinning, setIsCompassSpinning] = useState<boolean>(false);
  const [compassResult, setCompassResult] = useState<ZodiacCompassResult | null>(null);
  const compassTimerRef = useRef<number | null>(null);

  const [yutState, setYutState] = useState<YutBoardState>(() => createYutBoardState());
  const [isYutThrowing, setIsYutThrowing] = useState<boolean>(false);
  const yutTimerRef = useRef<number | null>(null);

  const [pouchState, setPouchState] = useState<LuckyPouchState>(() =>
    createLuckyPouchState()
  );
  const pouchTimerRef = useRef<number | null>(null);

  const [tuhoState, setTuhoState] = useState<TuhoGameState>(() => createTuhoGameState());
  const [isTuhoThrowing, setIsTuhoThrowing] = useState<boolean>(false);
  const tuhoTimerRef = useRef<number | null>(null);

  // 모드별 최신 확정 결과
  const [resultsByMode, setResultsByMode] = useState<
    Partial<Record<GAME_MODE, ActiveLottoResult>>
  >({});

  // 회차별 롤링 보관함 상태
  const [history, setHistory] = useState<RoundHistoryMap>(() => loadHistory(activeRound));
  const [selectedHistoryRound, setSelectedHistoryRound] = useState<number>(activeRound);

  // 토스트 피드백 메시지
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const resetAllGameBoards = useCallback(() => {
    if (compassTimerRef.current !== null) window.clearTimeout(compassTimerRef.current);
    if (yutTimerRef.current !== null) window.clearTimeout(yutTimerRef.current);
    if (pouchTimerRef.current !== null) window.clearTimeout(pouchTimerRef.current);
    if (tuhoTimerRef.current !== null) window.clearTimeout(tuhoTimerRef.current);

    setIsCompassSpinning(false);
    setCompassResult(null);
    setIsYutThrowing(false);
    setIsTuhoThrowing(false);

    setSudokuState(createStandardSudokuState());
    setYutState(createYutBoardState());
    setPouchState(createLuckyPouchState());
    setTuhoState(createTuhoGameState());
    setResultsByMode({});
  }, []);

  // 앱 진입 및 실행 중 토요일 20:45 회차 자동 전환 감지 -> 새 회차 기준으로 게임판 자동 초기화
  useEffect(() => {
    const syncRes = syncActiveRoundTransition(activeRound);
    if (syncRes.transitioned) {
      resetAllGameBoards();
      setHistory(loadHistory(activeRound));
      setSelectedHistoryRound(activeRound);
      showToast(`신규 제${activeRound}회로 자동 전환되어 게임판이 초기화되었습니다`);
    }
  }, [activeRound, resetAllGameBoards, showToast]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const latest = getUpcomingLottoRound(new Date());
      setRoundInfo((prev) => (prev.round !== latest.round ? latest : prev));
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (compassTimerRef.current !== null) window.clearTimeout(compassTimerRef.current);
      if (yutTimerRef.current !== null) window.clearTimeout(yutTimerRef.current);
      if (pouchTimerRef.current !== null) window.clearTimeout(pouchTimerRef.current);
      if (tuhoTimerRef.current !== null) window.clearTimeout(tuhoTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // --- M01: 일반 3x3 스도쿠 핸들러 ---
  const handleSelectSudokuCell = useCallback((index: number) => {
    setSudokuState((prev) => selectSudokuCell(prev, index));
  }, []);

  const handleInputSudokuDigit = useCallback((digit: number) => {
    setSudokuState((prev) => {
      const outcome = applySudokuDigit(prev, digit);
      if (outcome.result === 'CORRECT') {
        playTapSound();
      } else if (outcome.result === 'COMPLETED') {
        playSuccessChime();
      } else if (outcome.result === 'MISTAKE' || outcome.result === 'GAME_OVER') {
        playErrorSound();
      }
      return outcome.state;
    });
  }, []);

  const handleClearSudokuCell = useCallback(() => {
    playTapSound();
    setSudokuState((prev) => clearSelectedSudokuCell(prev));
  }, []);

  const handleNewSudokuPuzzle = useCallback(() => {
    playTapSound();
    setSudokuState(createStandardSudokuState());
    setResultsByMode((prev) => {
      const copy = { ...prev };
      delete copy[GAME_MODE.M01];
      return copy;
    });
  }, []);

  const handleExtractSudoku = useCallback(() => {
    setSudokuState((prev) => {
      const next = extractSudokuLuckyNumbers(prev);
      if (next.extractedNumbers) {
        playSuccessChime();
        const validation = validateLottoNumbers(next.extractedNumbers);
        setResultsByMode((rPrev) => ({
          ...rPrev,
          [GAME_MODE.M01]: {
            mode: GAME_MODE.M01,
            numbers: next.extractedNumbers!,
            validation,
            extractedNonce: Date.now(),
          },
        }));
      }
      return next;
    });
  }, []);

  // 데스크톱 환경 키보드 숫자 입력 보조 (M01 활성 시)
  useEffect(() => {
    if (page !== 'game' || activeMode !== GAME_MODE.M01) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key >= '1' && e.key <= '9') {
        handleInputSudokuDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleClearSudokuCell();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMode, page, handleClearSudokuCell, handleInputSudokuDigit]);

  // --- M02: 12지간 나침반 핸들러 ---
  const handleSpinCompass = useCallback(
    (triggerDate: Date) => {
      if (isCompassSpinning) return;

      const computed = spinZodiacCompass(
        birthDate,
        birthHourCode,
        roundInfo.drawDate,
        triggerDate,
        compassWheelAngle
      );

      setIsCompassSpinning(true);
      setCompassWheelAngle(computed.targetWheelAngleDeg);
      playCompassSpinSound();

      if (compassTimerRef.current !== null) {
        window.clearTimeout(compassTimerRef.current);
      }

      compassTimerRef.current = window.setTimeout(() => {
        setIsCompassSpinning(false);
        setCompassResult(computed);
        playSuccessChime();

        const validation = validateLottoNumbers(computed.numbers);
        setResultsByMode((prev) => ({
          ...prev,
          [GAME_MODE.M02]: {
            mode: GAME_MODE.M02,
            numbers: computed.numbers,
            validation,
            extractedNonce: Date.now(),
          },
        }));
      }, 2050);
    },
    [birthDate, birthHourCode, compassWheelAngle, isCompassSpinning, roundInfo.drawDate]
  );

  // --- M03: 전통 윷놀이 핸들러 ---
  const handleThrowYut = useCallback(() => {
    if (isYutThrowing || yutState.isFinished) return;

    setIsYutThrowing(true);
    playWoodClackSound();

    const nextState = executeYutThrow(yutState);
    setYutState(nextState);

    if (yutTimerRef.current !== null) {
      window.clearTimeout(yutTimerRef.current);
    }

    yutTimerRef.current = window.setTimeout(() => {
      setIsYutThrowing(false);
      if (nextState.isFinished && nextState.finalNumbers) {
        playSuccessChime();
        const validation = validateLottoNumbers(nextState.finalNumbers);
        setResultsByMode((prev) => ({
          ...prev,
          [GAME_MODE.M03]: {
            mode: GAME_MODE.M03,
            numbers: nextState.finalNumbers!,
            validation,
            autoFilledCount: nextState.autoFilledNumbers.length,
            extractedNonce: Date.now(),
          },
        }));
      }
    }, 560);
  }, [isYutThrowing, yutState]);

  const handleResetYutBoard = useCallback(() => {
    if (yutTimerRef.current !== null) {
      window.clearTimeout(yutTimerRef.current);
    }
    setIsYutThrowing(false);
    playTapSound();
    setYutState(createYutBoardState());
    setResultsByMode((prev) => {
      const copy = { ...prev };
      delete copy[GAME_MODE.M03];
      return copy;
    });
  }, []);

  // --- M04: 복주머니 짝맞추기 핸들러 ---
  const handleFlipPouchCard = useCallback((cardId: number) => {
    setPouchState((prev) => {
      const outcome = flipPouchCard(prev, cardId);
      if (outcome.result === 'IGNORED') return prev;

      if (outcome.result === 'FIRST') {
        playTapSound();
      } else if (outcome.result === 'MATCH') {
        playArrowHitSound(true);
      } else if (outcome.result === 'MISMATCH') {
        playErrorSound();
        if (pouchTimerRef.current !== null) {
          window.clearTimeout(pouchTimerRef.current);
        }
        pouchTimerRef.current = window.setTimeout(() => {
          setPouchState((cur) => resolvePouchMismatch(cur));
        }, 720);
      } else if (outcome.result === 'COMPLETED' && outcome.state.finalNumbers) {
        playSuccessChime();
        const finalNums = outcome.state.finalNumbers;
        const validation = validateLottoNumbers(finalNums);
        setResultsByMode((rPrev) => ({
          ...rPrev,
          [GAME_MODE.M04]: {
            mode: GAME_MODE.M04,
            numbers: finalNums,
            validation,
            extractedNonce: Date.now(),
          },
        }));
      }

      return outcome.state;
    });
  }, []);

  const handleResetPouchGame = useCallback(() => {
    if (pouchTimerRef.current !== null) {
      window.clearTimeout(pouchTimerRef.current);
    }
    playTapSound();
    setPouchState(createLuckyPouchState());
    setResultsByMode((prev) => {
      const copy = { ...prev };
      delete copy[GAME_MODE.M04];
      return copy;
    });
  }, []);

  // --- M05: 전통 투호 던지기 핸들러 ---
  const handleThrowTuhoArrow = useCallback(
    (cursorPos: number) => {
      if (isTuhoThrowing || tuhoState.isFinished) return;

      const nextState = executeTuhoThrow(tuhoState, cursorPos, Date.now());
      const isHit = Boolean(nextState.lastThrow?.isHit);

      setIsTuhoThrowing(true);
      setTuhoState(nextState);
      if (isHit) {
        playArrowHitSound(true);
      } else {
        playErrorSound();
      }

      if (tuhoTimerRef.current !== null) {
        window.clearTimeout(tuhoTimerRef.current);
      }

      tuhoTimerRef.current = window.setTimeout(() => {
        setIsTuhoThrowing(false);
        if (nextState.isFinished && nextState.finalNumbers) {
          playSuccessChime();
          const validation = validateLottoNumbers(nextState.finalNumbers);
          setResultsByMode((prev) => ({
            ...prev,
            [GAME_MODE.M05]: {
              mode: GAME_MODE.M05,
              numbers: nextState.finalNumbers!,
              validation,
              extractedNonce: Date.now(),
            },
          }));
        }
      }, 460);
    },
    [isTuhoThrowing, tuhoState]
  );

  const handleResetTuhoGame = useCallback(() => {
    if (tuhoTimerRef.current !== null) {
      window.clearTimeout(tuhoTimerRef.current);
    }
    setIsTuhoThrowing(false);
    playTapSound();
    setTuhoState(createTuhoGameState());
    setResultsByMode((prev) => {
      const copy = { ...prev };
      delete copy[GAME_MODE.M05];
      return copy;
    });
  }, []);

  // --- 현재 활성 모드의 결과 및 보관함 저장 ---
  const currentResult = resultsByMode[activeMode] ?? null;

  // 나침반은 게임 화면의 6대 기운 산출 근거를 먼저 보여준다.
  useEffect(() => {
    if (page !== 'game' || !currentResult || activeMode === GAME_MODE.M02) return;
    if (lastOpenedResultNonce.current === currentResult.extractedNonce) return;
    lastOpenedResultNonce.current = currentResult.extractedNonce;
    setPage('results');
  }, [activeMode, currentResult, page]);

  const openGame = (mode: GAME_MODE) => {
    playTapSound();
    lastOpenedResultNonce.current = resultsByMode[mode]?.extractedNonce ?? null;
    setActiveMode(mode);
    setPage('game');
    window.scrollTo(0, 0);
  };

  const openResults = (mode?: GAME_MODE) => {
    playTapSound();
    const latestMode = Object.values(resultsByMode).sort(
      (a, b) => b.extractedNonce - a.extractedNonce
    )[0]?.mode;
    setActiveMode(mode ?? latestMode ?? activeMode);
    setPage('results');
    window.scrollTo(0, 0);
  };

  const alreadySavedInRound = useMemo(() => {
    if (!currentResult) return false;
    const roundGames = history[activeRound] ?? [];
    const sig = currentResult.numbers.join('-');
    return roundGames.some((g) => g.numbers.join('-') === sig);
  }, [activeRound, currentResult, history]);

  const handleSaveToCurrentRound = useCallback(() => {
    if (!currentResult) return;
    const outcome = saveGameToHistory(
      activeRound,
      activeRound,
      currentResult.mode,
      currentResult.numbers
    );

    if (!outcome.saved) {
      if (outcome.reason === 'DUPLICATE') {
        playErrorSound();
        showToast('이미 저장된 번호 조합입니다');
      }
      return;
    }

    playTapSound();
    setHistory(outcome.history);
    setSelectedHistoryRound(activeRound);
    if (outcome.evictedOldest) {
      showToast(`제${activeRound}회 저장 완료 (10게임 초과분 자동 정리)`);
    } else {
      showToast(`제${activeRound}회 보관함에 저장되었습니다`);
    }
  }, [activeRound, currentResult, showToast]);

  const handleDeleteSavedGame = useCallback(
    (round: number, gameId: string) => {
      playTapSound();
      const next = deleteGameFromHistory(activeRound, round, gameId);
      setHistory(next);
      showToast('저장된 번호를 삭제했습니다');
    },
    [activeRound, showToast]
  );

  const hasActiveBoardProgress = useMemo(() => {
    return (
      Object.keys(resultsByMode).length > 0 ||
      sudokuState.mistakes > 0 ||
      sudokuState.board.some((v, idx) => !sudokuState.fixedMask[idx] && v !== 0) ||
      yutState.throwNonce > 0 ||
      pouchState.attempts > 0 ||
      pouchState.flippedIds.length > 0 ||
      tuhoState.throwNonce > 0
    );
  }, [pouchState, resultsByMode, sudokuState, tuhoState, yutState]);

  const handleResetRound = useCallback(
    (targetRound: number) => {
      playTapSound();
      const next = clearRoundHistory(activeRound, targetRound);
      setHistory(next);
      if (targetRound === activeRound) {
        resetAllGameBoards();
        showToast(`제${targetRound}회 저장 목록과 게임판이 모두 초기화되었습니다`);
      } else {
        showToast(`제${targetRound}회 저장 목록이 모두 초기화되었습니다`);
      }
    },
    [activeRound, resetAllGameBoards, showToast]
  );

  return (
    <div className="min-h-screen w-full bg-[#E5E2E1] flex justify-center">
      {/* SCR-00: 스마트폰 세로 화면 단일 컬럼 셸 (max-width: 440px, Warm Hanji #FBF9F5 고정) */}
      <div className="w-full max-w-[440px] min-h-screen bg-[#FBF9F5] text-[#1A1A1A] shadow-lg flex flex-col">
        {/* CMP-001: 상단 브랜드 헤더 (테마 전환 버튼 없음) */}
        <header className="bg-[#FBF9F5] px-4 pt-5 pb-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[26px] font-extrabold leading-[34px] tracking-[-0.02em] text-[#1A1A1A] whitespace-nowrap shrink-0">
              행운의 3색 로또
            </h1>
            <span className="dancheong-badge-red rounded-full px-3 py-1 text-[16px] font-bold tabular-nums whitespace-nowrap shrink-0">
              제{roundInfo.round}회
            </span>
          </div>
          <p className="mt-1 text-[16px] font-medium text-[#554336] tabular-nums">
            {roundInfo.drawDateLabel} 추첨 대비 · 5가지 전통·두뇌 추출
          </p>
        </header>

        <nav aria-label="화면 이동" className="bg-[#FBF9F5] border-b border-[#E5E7EB] px-4 pb-3">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setPage('home'); window.scrollTo(0, 0); }}
              aria-current={page === 'home' ? 'page' : undefined}
              className={`min-h-[48px] rounded-[12px] px-3 text-[17px] font-bold ${page === 'home' ? 'btn-primary-gold' : 'btn-secondary-hanji'}`}>
              게임 선택
            </button>
            <button type="button" onClick={() => openResults()}
              aria-current={page === 'results' ? 'page' : undefined}
              className={`min-h-[48px] rounded-[12px] px-3 text-[17px] font-bold ${page === 'results' ? 'btn-primary-gold' : 'btn-secondary-hanji'}`}>
              추출 번호 · 보관함
            </button>
          </div>
        </nav>

        {/* 메인 스크롤 콘텐츠 (space-xl: 24px 수직 리듬, 16px 좌우 여백) */}
        <main className="flex-1 px-4 py-5 space-y-6">
          {page === 'home' && (
            <section aria-label="게임 선택" className="space-y-3">
              <div>
                <h2 className="text-[24px] font-extrabold text-[#1A1A1A]">게임을 선택하세요</h2>
                <p className="text-[16px] text-[#554336]">게임마다 별도 화면에서 번호를 추출할 수 있어요.</p>
              </div>
              {MODE_TABS.map((tab) => (
                <button key={tab.code} type="button" onClick={() => openGame(tab.code)}
                  className="elevation-1 flex min-h-[88px] w-full items-center justify-between gap-3 rounded-[16px] px-5 py-4 text-left">
                  <span>
                    <span className="block text-[20px] font-extrabold text-[#1A1A1A]">{GAME_MODE_META[tab.code].label}</span>
                    <span className="block text-[16px] text-[#554336]">{GAME_MODE_META[tab.code].subtitle}</span>
                  </span>
                  <span className="shrink-0 text-[18px] font-bold text-[#8D4B00]">시작 ›</span>
                </button>
              ))}
            </section>
          )}

          {page === 'game' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[22px] font-extrabold text-[#1A1A1A]">{GAME_MODE_META[activeMode].label}</h2>
                <button type="button" onClick={() => { setPage('home'); window.scrollTo(0, 0); }}
                  className="btn-secondary-hanji min-h-[48px] rounded-[12px] px-3 text-[16px] font-bold">다른 게임</button>
              </div>
          {/* CMP-003: 선택된 모드 뷰포트 (진행 상태 보존) */}
          <section aria-label={GAME_MODE_META[activeMode].label}>
            {activeMode === GAME_MODE.M01 && (
              <StandardSudokuView
                state={sudokuState}
                onSelectCell={handleSelectSudokuCell}
                onInputDigit={handleInputSudokuDigit}
                onClearCell={handleClearSudokuCell}
                onNewPuzzle={handleNewSudokuPuzzle}
                onExtractNumbers={handleExtractSudoku}
              />
            )}

            {activeMode === GAME_MODE.M02 && (
              <ZodiacCompassView
                birthDate={birthDate}
                birthHourCode={birthHourCode}
                drawDate={roundInfo.drawDate}
                drawDateLabel={roundInfo.drawDateLabel}
                wheelAngleDeg={compassWheelAngle}
                isSpinning={isCompassSpinning}
                lastResult={compassResult}
                onChangeBirthDate={setBirthDate}
                onChangeBirthHour={setBirthHourCode}
                onSpinCompass={handleSpinCompass}
              />
            )}

            {activeMode === GAME_MODE.M03 && (
              <YutBoardView
                state={yutState}
                isThrowing={isYutThrowing}
                onThrowYut={handleThrowYut}
                onResetBoard={handleResetYutBoard}
              />
            )}

            {activeMode === GAME_MODE.M04 && (
              <LuckyPouchView
                state={pouchState}
                onFlipCard={handleFlipPouchCard}
                onResetGame={handleResetPouchGame}
              />
            )}

            {activeMode === GAME_MODE.M05 && (
              <TuhoGameView
                state={tuhoState}
                isThrowing={isTuhoThrowing}
                onThrowArrow={handleThrowTuhoArrow}
                onResetGame={handleResetTuhoGame}
              />
            )}
          </section>
              {currentResult && (
                <button type="button" onClick={() => openResults(activeMode)}
                  className="btn-primary-gold min-h-[54px] w-full rounded-[12px] text-[18px] font-bold">
                  추출 번호 보기
                </button>
              )}
            </div>
          )}

          {page === 'results' && (
            <section aria-label="추출 번호와 보관함" className="space-y-5">
              <div>
                <h2 className="text-[24px] font-extrabold text-[#1A1A1A]">추출한 로또 번호</h2>
                <p className="text-[16px] text-[#554336]">게임별 최신 번호와 저장한 번호를 확인하세요.</p>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1" aria-label="게임별 결과 선택">
                {MODE_TABS.map((tab) => (
                  <button key={tab.code} type="button" onClick={() => setActiveMode(tab.code)}
                    aria-pressed={activeMode === tab.code}
                    className={`min-h-[48px] shrink-0 rounded-[12px] px-3 text-[16px] font-bold ${activeMode === tab.code ? 'btn-primary-gold' : 'btn-secondary-hanji'}`}>
                    {tab.buttonLabel}{resultsByMode[tab.code] ? ' ●' : ''}
                  </button>
                ))}
              </div>
              <ResultBallTray result={currentResult} activeRound={activeRound}
                alreadySavedInRound={alreadySavedInRound} onSaveToRound={handleSaveToCurrentRound} />
              {!currentResult && (
                <button type="button" onClick={() => openGame(activeMode)}
                  className="btn-primary-gold min-h-[54px] w-full rounded-[12px] text-[18px] font-bold">
                  {GAME_MODE_META[activeMode].shortLabel} 게임하기
                </button>
              )}
              <TossBannerAd />
              <HistoryDrawerSection recentRounds={roundInfo.recentRounds}
                selectedRound={selectedHistoryRound} activeRound={activeRound}
                hasActiveBoardProgress={hasActiveBoardProgress} history={history}
                onSelectRound={setSelectedHistoryRound} onDeleteGame={handleDeleteSavedGame}
                onResetRound={handleResetRound} />
            </section>
          )}
        </main>

        {/* 조용한 하단 안내 푸터 (16px floor 준수) */}
        <footer className="border-t border-[#E5E7EB] px-4 py-6 text-center text-[16px] text-[#4B5563]">
          <p>모든 번호는 기기 내에만 안전하게 저장됩니다.</p>
        </footer>
      </div>

      {/* 비차단형 하단 토스트 메시지 (Level 3 elevation) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="elevation-3-bar fixed bottom-5 left-1/2 z-50 -translate-x-1/2 w-[calc(100%-32px)] max-w-[408px] rounded-[12px] bg-[#313030] px-5 py-4 text-center text-[16px] font-bold text-[#F3F0EF] animate-pop-in"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
