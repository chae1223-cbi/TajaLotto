import { getLottoBallTone } from '../core/lottoValidator';

interface LottoBallRowProps {
  numbers: number[];
  size?: 'sm' | 'md' | 'lg';
  matchedNumbers?: number[];
  bonusNumber?: number;
  highlightAll?: boolean;
}

export function LottoBallRow({
  numbers,
  size = 'lg',
  matchedNumbers,
  bonusNumber,
  highlightAll = false,
}: LottoBallRowProps) {
  const matchedSet = matchedNumbers ? new Set(matchedNumbers) : null;

  // Design MD: Display variant 44px×44px (wrapped comfortably), summary variant 36px×36px, min 16px typography
  const sizeClasses =
    size === 'lg'
      ? 'w-[46px] h-[46px] text-[20px] font-extrabold'
      : size === 'md'
        ? 'w-[38px] h-[38px] text-[17px] font-extrabold'
        : 'w-[36px] h-[36px] text-[16px] font-extrabold';

  return (
    <div
      className="flex items-center justify-center gap-2"
      role="list"
      aria-label="로또 번호 6개"
    >
      {numbers.map((num, idx) => {
        const tone = getLottoBallTone(num);
        const isMatched = matchedSet ? matchedSet.has(num) : false;
        const isBonusMatch = bonusNumber !== undefined && num === bonusNumber;
        const isDimmed = matchedSet !== null && !isMatched && !isBonusMatch;

        return (
          <div
            key={`${num}-${idx}`}
            role="listitem"
            className={[
              'relative inline-flex items-center justify-center rounded-full tabular-nums select-none lotto-ball-gloss transition-transform',
              sizeClasses,
              tone.bg,
              tone.text,
              highlightAll ? 'animate-pop-in elevation-2-gold' : 'shadow-sm',
              isMatched ? 'ring-[3px] ring-[#D97706] ring-offset-2 ring-offset-white scale-105 elevation-2-gold' : '',
              isBonusMatch ? 'ring-[3px] ring-[#059669] ring-offset-2 ring-offset-white' : '',
              isDimmed ? 'opacity-40' : '',
            ].join(' ')}
            style={highlightAll ? { animationDelay: `${idx * 45}ms` } : undefined}
            aria-label={`${num}번 (${tone.label})`}
          >
            <span
              className="relative leading-none"
              style={
                tone.needsTextShadow
                  ? { textShadow: '0 1px 2px rgba(120, 53, 15, 0.65)' }
                  : { textShadow: '0 1px 1px rgba(0, 0, 0, 0.2)' }
              }
            >
              {num}
            </span>
          </div>
        );
      })}
    </div>
  );
}
