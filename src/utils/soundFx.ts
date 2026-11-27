/**
 * 브라우저 Web Audio API 기반 경량 촉각 효과음 유틸리티
 * 외부 오디오 파일 없이 부드러운 전통 목탁/종소리 톤을 합성합니다.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playTapSound(): void {
  playTone(520, 0.06, 'triangle', 0.05);
}

export function playErrorSound(): void {
  playTone(210, 0.14, 'sawtooth', 0.05);
  playTone(170, 0.16, 'sawtooth', 0.04, 0.08);
}

export function playWoodClackSound(): void {
  // 윷가락이 부딪히는 나무 소리 느낌
  playTone(340, 0.07, 'triangle', 0.08, 0);
  playTone(480, 0.06, 'triangle', 0.07, 0.06);
  playTone(410, 0.08, 'triangle', 0.06, 0.13);
}

export function playCompassSpinSound(): void {
  // 부드러운 원판 회전 틱
  const ticks = [0, 0.08, 0.17, 0.28, 0.42, 0.6, 0.85];
  ticks.forEach((delay, idx) => {
    playTone(380 + idx * 24, 0.04, 'sine', 0.04, delay);
  });
}

export function playSuccessChime(): void {
  // 한국 5음계 기반 맑은 완료 차임 (도-미-솔-도)
  playTone(523.25, 0.22, 'sine', 0.07, 0);
  playTone(659.25, 0.22, 'sine', 0.07, 0.1);
  playTone(783.99, 0.24, 'sine', 0.08, 0.2);
  playTone(1046.5, 0.4, 'sine', 0.09, 0.32);
}

export function playArrowHitSound(isBullseye: boolean): void {
  if (isBullseye) {
    // 맑은 청동 항아리 명중 울림
    playTone(587.33, 0.12, 'triangle', 0.08, 0);
    playTone(880, 0.24, 'sine', 0.08, 0.07);
  } else {
    playTone(392, 0.1, 'triangle', 0.07, 0);
    playTone(523.25, 0.14, 'sine', 0.06, 0.06);
  }
}
