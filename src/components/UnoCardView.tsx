import React, { useEffect, useRef } from 'react';
import type { CardColor, UnoCard } from '../types/uno';

export type UnoCardSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg';

interface UnoCardViewProps {
  card?: UnoCard;
  faceDown?: boolean;
  size?: UnoCardSize;
  shaking?: boolean;
  onClick?: () => void;
  onLongPress?: () => boolean | void;
  className?: string;
  activeWildColor?: CardColor;
}

const COLOR_STYLES: Record<
  CardColor | 'wild',
  { bg: string }
> = {
  red: {
    bg: 'bg-gradient-to-br from-red-500 to-red-700',
  },
  blue: {
    bg: 'bg-gradient-to-br from-blue-500 to-blue-700',
  },
  green: {
    bg: 'bg-gradient-to-br from-emerald-500 to-green-700',
  },
  yellow: {
    bg: 'bg-gradient-to-br from-amber-400 to-yellow-500',
  },
  wild: {
    bg: 'bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950',
  },
};

const SIZE_CLASSES: Record<UnoCardSize, string> = {
  xxs: 'w-10 h-14 sm:w-12 sm:h-[68px] rounded-lg',
  xs: 'w-11 h-16 sm:w-14 sm:h-20 rounded-lg',
  sm: 'w-14 h-20 sm:w-16 sm:h-24 rounded-xl',
  md: 'w-[74px] h-[110px] sm:w-20 sm:h-[120px] rounded-xl',
  lg: 'w-[84px] h-[124px] sm:w-28 sm:h-40 rounded-2xl',
};

function getCornerLabel(value: UnoCard['value']): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'wild':
      return 'W';
    case 'wild4':
      return '+4';
    default:
      return value;
  }
}

function CenterSymbol({
  card,
  size,
}: {
  card: UnoCard;
  size: UnoCardSize;
}) {
  const isLarge = size === 'lg';
  const isExtraSmall = size === 'xxs';
  const isSmall = size === 'xs' || size === 'sm';

  if (card.value === 'wild') {
    return (
      <div
        className={`${
          isLarge
            ? 'w-12 h-12 sm:w-14 sm:h-14'
            : isExtraSmall
              ? 'w-6 h-6'
              : isSmall
                ? 'w-7 h-7 sm:w-8 sm:h-8'
                : 'w-11 h-11'
        } rounded-full overflow-hidden border-2 border-white shadow-inner grid grid-cols-2 grid-rows-2 -rotate-12`}
      >
        <div className="bg-red-500" />
        <div className="bg-blue-500" />
        <div className="bg-amber-400" />
        <div className="bg-emerald-500" />
      </div>
    );
  }

  if (card.value === 'wild4') {
    const cardW = isLarge
      ? 'w-3.5 h-5 sm:w-4 sm:h-6'
      : isExtraSmall
        ? 'w-1.5 h-2.5'
        : isSmall
          ? 'w-2 h-3 sm:w-2.5 sm:h-3.5'
          : 'w-3 h-4.5';
    return (
      <div className="relative flex items-center justify-center w-full h-full">
        <div className="relative flex items-center justify-center">
          <span
            className={`${cardW} rounded-[2px] bg-red-500 border border-white shadow -rotate-12 -translate-x-1.5 -translate-y-0.5`}
          />
          <span
            className={`${cardW} rounded-[2px] bg-blue-500 border border-white shadow rotate-6 -translate-x-0.5 -translate-y-1`}
          />
          <span
            className={`${cardW} rounded-[2px] bg-amber-400 border border-white shadow -rotate-6 translate-x-0.5 translate-y-0.5`}
          />
          <span
            className={`${cardW} rounded-[2px] bg-emerald-500 border border-white shadow rotate-12 translate-x-1.5 translate-y-0`}
          />
        </div>
      </div>
    );
  }

  if (card.value === 'skip') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg viewBox="0 0 24 24" className={`${iconDim} text-white drop-shadow`} fill="none">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.8" />
        <line x1="6.2" y1="17.8" x2="17.8" y2="6.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (card.value === 'reverse') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg viewBox="0 0 24 24" className={`${iconDim} text-white drop-shadow`} fill="none">
        <path
          d="M7 10H18L14.5 6.5M17 14H6L9.5 17.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (card.value === 'draw2') {
    const txtSize = isLarge
      ? 'text-2xl sm:text-3xl'
      : isExtraSmall
        ? 'text-xs'
        : isSmall
          ? 'text-base sm:text-lg'
          : 'text-2xl';
    return (
      <span className={`font-display font-black ${txtSize} text-white tracking-tight drop-shadow`}>
        +2
      </span>
    );
  }

  const numSize = isLarge
    ? 'text-4xl sm:text-5xl'
    : isExtraSmall
      ? 'text-base'
      : isSmall
        ? 'text-xl sm:text-2xl'
        : 'text-4xl';
  const needsUnderline = card.value === '6' || card.value === '9';

  return (
    <span
      className={`font-display font-black ${numSize} text-white leading-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.4)] ${
        needsUnderline ? 'underline decoration-2 underline-offset-2' : ''
      }`}
    >
      {card.value}
    </span>
  );
}

export const UnoCardView: React.FC<UnoCardViewProps> = ({
  card,
  faceDown = false,
  size = 'md',
  shaking = false,
  onClick,
  onLongPress,
  className = '',
  activeWildColor,
}) => {
  const longPressTimerRef = useRef<number | null>(null);
  const longPressConsumedRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const sizeCls = SIZE_CLASSES[size];
  const interactiveCls = onClick
    ? 'cursor-pointer active:scale-95 transition-transform duration-150'
    : '';

  if (faceDown || !card) {
    return (
      <div
        onClick={onClick}
        onContextMenu={(e) => e.preventDefault()}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        className={`relative card-no-callout ${sizeCls} bg-slate-950 border-[3px] border-white/90 shadow-xl overflow-hidden flex items-center justify-center ${interactiveCls} ${className}`}
      >
        <div className="absolute inset-1 rounded-lg bg-gradient-to-br from-slate-800 to-slate-950 border border-white/10" />
        <div className="relative w-[82%] h-[58%] rounded-[999px] bg-gradient-to-br from-red-600 to-red-700 -rotate-24 flex items-center justify-center shadow-inner border border-amber-300/40">
          <span
            className={`font-display font-black tracking-tight text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.75)] ${
              size === 'lg' ? 'text-2xl' : size === 'xs' ? 'text-[10px]' : 'text-base'
            }`}
          >
            UNO
          </span>
        </div>
      </div>
    );
  }

  const palette = COLOR_STYLES[card.color];
  const corner = getCornerLabel(card.value);
  const isCompact = size === 'xxs' || size === 'xs';
  const cornerSize =
    size === 'lg'
      ? 'text-sm'
      : size === 'xxs' || size === 'xs'
        ? 'text-[10px]'
        : 'text-xs';
  const borderClass = isCompact ? 'border-2' : 'border-[3px]';

  const handlePointerDown: React.PointerEventHandler<HTMLButtonElement> = (e) => {
    if (!onLongPress) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    clearLongPress();
    longPressConsumedRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      pointerStartRef.current = null;
      const handled = onLongPress();
      longPressConsumedRef.current = handled !== false;
    }, 450);
  };

  const handlePointerMove: React.PointerEventHandler<HTMLButtonElement> = (e) => {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (Math.hypot(dx, dy) > 10) {
      clearLongPress();
    }
  };

  const handleClick = () => {
    if (longPressConsumedRef.current) {
      longPressConsumedRef.current = false;
      return;
    }
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={onClick ? handleClick : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onContextMenu={(e) => e.preventDefault()}
      disabled={!onClick && !onLongPress}
      aria-label={`${card.color} ${card.value}`}
      className={`relative card-no-callout text-left ${sizeCls} ${palette.bg} ${borderClass} border-white shadow-lg overflow-hidden flex items-center justify-center transition-transform duration-150 ${
        shaking ? 'animate-card-shake' : ''
      } ${
        onClick ? 'cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70' : 'cursor-default'
      } ${className}`}
    >
      {/* Subtle inner card frame */}
      <div
        className={`absolute ${isCompact ? 'inset-0.5 rounded-[5px]' : 'inset-1 rounded-[7px]'} border border-white/25 pointer-events-none`}
      />

      {/* Center tilted UNO oval */}
      <div
        className={`relative w-[82%] h-[62%] rounded-[999px] ${isCompact ? 'border' : 'border-2'} border-white/80 bg-black/15 -rotate-24 flex items-center justify-center pointer-events-none`}
      >
        <div className="rotate-24 flex items-center justify-center">
          <CenterSymbol card={card} size={size} />
        </div>
      </div>

      {/* Top-left corner index */}
      <span
        className={`absolute ${isCompact ? 'top-0.5 left-1' : 'top-1 left-1.5'} font-display font-black ${cornerSize} text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] pointer-events-none`}
      >
        {corner}
      </span>

      {/* Bottom-right corner index */}
      <span
        className={`absolute ${isCompact ? 'bottom-0.5 right-1' : 'bottom-1 right-1.5'} font-display font-black ${cornerSize} text-white leading-none rotate-180 drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] pointer-events-none`}
      >
        {corner}
      </span>

      {/* Active Wild Color indicator dot on top discard */}
      {card.color === 'wild' && activeWildColor && (
        <span
          title={`Active color: ${activeWildColor}`}
          className={`absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow ${
            activeWildColor === 'red'
              ? 'bg-red-500'
              : activeWildColor === 'blue'
                ? 'bg-blue-500'
                : activeWildColor === 'green'
                  ? 'bg-emerald-500'
                  : 'bg-amber-400'
          }`}
        />
      )}
    </button>
  );
};
