import React, { useEffect, useRef } from 'react';
import type { CardColor, CardFace, CardValue, FlipSide, UnoCard, WildColor } from '../types/uno';
import { getCardFace } from '../utils/unoEngine';

export type UnoCardSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg';

interface UnoCardViewProps {
  card?: UnoCard;
  faceOverride?: CardFace;
  activeSide?: FlipSide;
  faceDown?: boolean;
  size?: UnoCardSize;
  shaking?: boolean;
  flipping?: boolean;
  onClick?: () => void;
  onLongPress?: () => boolean | void;
  className?: string;
  activeWildColor?: CardColor;
}

const COLOR_STYLES: Record<WildColor, { bg: string }> = {
  red: {
    bg: 'bg-gradient-to-br from-rose-500 to-red-700',
  },
  blue: {
    bg: 'bg-gradient-to-br from-sky-400 to-blue-700',
  },
  green: {
    bg: 'bg-gradient-to-br from-emerald-400 to-green-700',
  },
  yellow: {
    bg: 'bg-gradient-to-br from-amber-400 to-orange-500',
  },
  pink: {
    bg: 'bg-gradient-to-br from-[#FF2A85] to-[#C21460]',
  },
  teal: {
    bg: 'bg-gradient-to-br from-[#00D2FF] to-[#0099CC]',
  },
  orange: {
    bg: 'bg-gradient-to-br from-[#FF7A00] to-[#CC5500]',
  },
  purple: {
    bg: 'bg-gradient-to-br from-[#5B21B6] to-[#3B0F82]',
  },
  wild: {
    bg: 'bg-gradient-to-br from-zinc-800 via-neutral-900 to-black',
  },
};

const WILD_DOT_BG: Record<CardColor, string> = {
  red: 'bg-rose-500',
  blue: 'bg-sky-400',
  green: 'bg-emerald-400',
  yellow: 'bg-amber-400',
  pink: 'bg-[#FF2A85]',
  teal: 'bg-[#00D2FF]',
  orange: 'bg-[#FF7A00]',
  purple: 'bg-[#5B21B6]',
};

const DARK_COLOR_SYMBOLS: Record<'pink' | 'teal' | 'orange' | 'purple', string> = {
  pink: '◆',
  teal: '▲',
  orange: '●',
  purple: '■',
};

const SIZE_CLASSES: Record<UnoCardSize, string> = {
  xxs: 'w-10 h-14 sm:w-12 sm:h-[68px] rounded-lg',
  xs: 'w-11 h-16 sm:w-14 sm:h-20 rounded-xl',
  sm: 'w-14 h-20 sm:w-16 sm:h-24 rounded-xl',
  md: 'w-[74px] h-[110px] sm:w-20 sm:h-[120px] rounded-xl',
  lg: 'w-[84px] h-[124px] sm:w-28 sm:h-40 rounded-xl',
};

function getCornerLabel(value: CardValue): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'skip_all':
      return '⊘⊘';
    case 'reverse':
      return '⇄';
    case 'flip':
      return '⟳';
    case 'discard_all':
      return 'ALL';
    case 'draw1':
      return '+1';
    case 'draw2':
      return '+2';
    case 'draw4':
      return '+4';
    case 'draw5':
      return '+5';
    case 'wild':
      return 'W';
    case 'wild2':
      return '+2';
    case 'wild4':
      return '+4';
    case 'wild_reverse_draw4':
      return '⇄4';
    case 'wild6':
      return '+6';
    case 'wild10':
      return '+10';
    case 'wild_draw_color':
      return '+C';
    case 'wild_color_roulette':
      return '◎';
    default:
      return value;
  }
}

const CenterSymbol = React.memo(function CenterSymbol({
  face,
  size,
  activeSide,
}: {
  face: CardFace;
  size: UnoCardSize;
  activeSide: FlipSide;
}) {
  const isLarge = size === 'lg';
  const isExtraSmall = size === 'xxs';
  const isSmall = size === 'xs' || size === 'sm';
  const isYellow = face.color === 'yellow' && activeSide === 'LIGHT';
  const symbolInkClass = isYellow
    ? 'text-zinc-950 [text-shadow:0_1px_0_rgba(255,255,255,0.65)]'
    : 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]';
  const isDarkSide = activeSide === 'DARK';

  if (face.value === 'wild') {
    return (
      <div
        className={`${
          isLarge
            ? 'w-12 h-12 sm:w-14 sm:h-14'
            : isExtraSmall
              ? 'w-5 h-5'
              : isSmall
                ? 'w-7 h-7 sm:w-8 sm:h-8'
                : 'w-10 h-10'
        } rounded-full overflow-hidden border-2 border-white/90 shadow-inner grid grid-cols-2 grid-rows-2 -rotate-12`}
      >
        {isDarkSide ? (
          <>
            <div className="bg-[#FF2A85]" />
            <div className="bg-[#00D2FF]" />
            <div className="bg-[#FF7A00]" />
            <div className="bg-[#5B21B6]" />
          </>
        ) : (
          <>
            <div className="bg-rose-500" />
            <div className="bg-sky-400" />
            <div className="bg-amber-400" />
            <div className="bg-emerald-400" />
          </>
        )}
      </div>
    );
  }

  if (face.value === 'wild_color_roulette') {
    const wheelDim = isLarge
      ? 'w-12 h-12 sm:w-14 sm:h-14'
      : isExtraSmall
        ? 'w-5 h-5'
        : isSmall
          ? 'w-7 h-7 sm:w-8 sm:h-8'
          : 'w-10 h-10';
    return (
      <div className={`relative ${wheelDim} rounded-full overflow-hidden border-2 border-white shadow-inner grid grid-cols-2 grid-rows-2`}>
        <div className="bg-rose-500" />
        <div className="bg-sky-400" />
        <div className="bg-amber-400" />
        <div className="bg-emerald-400" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-[56%] h-[56%] rounded-full bg-zinc-950 border border-white/90 flex items-center justify-center shadow">
            <span
              className={`font-display font-black text-white leading-none ${
                isLarge ? 'text-sm sm:text-base' : isExtraSmall ? 'text-[8px]' : 'text-[10px]'
              }`}
            >
              ?
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (
    face.value === 'wild4' ||
    face.value === 'wild2' ||
    face.value === 'wild_draw_color' ||
    face.value === 'wild_reverse_draw4' ||
    face.value === 'wild6' ||
    face.value === 'wild10'
  ) {
    const cardW = isLarge
      ? 'w-3.5 h-5 sm:w-4 sm:h-6'
      : isExtraSmall
        ? 'w-1.5 h-2.5'
        : isSmall
          ? 'w-2 h-3 sm:w-2.5 sm:h-3.5'
          : 'w-3 h-4.5';

    const c1 = isDarkSide ? 'bg-[#FF2A85]' : 'bg-rose-500';
    const c2 = isDarkSide ? 'bg-[#00D2FF]' : 'bg-sky-400';
    const c3 = isDarkSide ? 'bg-[#FF7A00]' : 'bg-amber-400';
    const c4 = isDarkSide ? 'bg-[#5B21B6]' : 'bg-emerald-400';

    const badgeTxt =
      face.value === 'wild2'
        ? '+2'
        : face.value === 'wild_draw_color'
          ? '+C'
          : face.value === 'wild_reverse_draw4'
            ? '⇄+4'
            : face.value === 'wild6'
              ? '+6'
              : face.value === 'wild10'
                ? '+10'
                : null;

    return (
      <div className="relative flex items-center justify-center w-full h-full">
        <div className="relative flex items-center justify-center">
          <span
            className={`${cardW} rounded-[2px] ${c1} border border-white shadow -rotate-12 -translate-x-1.5 -translate-y-0.5`}
          />
          <span
            className={`${cardW} rounded-[2px] ${c2} border border-white shadow rotate-6 -translate-x-0.5 -translate-y-1`}
          />
          <span
            className={`${cardW} rounded-[2px] ${c3} border border-white shadow -rotate-6 translate-x-0.5 translate-y-0.5`}
          />
          <span
            className={`${cardW} rounded-[2px] ${c4} border border-white shadow rotate-12 translate-x-1.5 translate-y-0`}
          />
        </div>
        {badgeTxt && (
          <span
            className={`absolute font-display font-black whitespace-nowrap ${
              isLarge
                ? 'text-sm sm:text-base'
                : isExtraSmall
                  ? 'text-[8px]'
                  : isSmall
                    ? 'text-[10px]'
                    : 'text-xs'
            } text-white px-1 rounded bg-black/55 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]`}
          >
            {badgeTxt}
          </span>
        )}
      </div>
    );
  }

  if (face.value === 'discard_all') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconDim} ${symbolInkClass}`}
        fill="none"
      >
        <rect x="4" y="6" width="9" height="12" rx="2" stroke="currentColor" strokeWidth="2.1" opacity="0.6" />
        <rect x="7.5" y="4" width="9" height="12" rx="2" stroke="currentColor" strokeWidth="2.1" opacity="0.82" />
        <rect x="11" y="7" width="9" height="12" rx="2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.3" />
        <path d="M13.5 13h4m-2-2v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (face.value === 'skip') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconDim} ${isYellow ? 'text-zinc-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]' : 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]'}`}
        fill="none"
      >
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.8" />
        <line x1="6.2" y1="17.8" x2="17.8" y2="6.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (face.value === 'skip_all') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconDim} ${isYellow ? 'text-zinc-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]' : 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.55)]'}`}
        fill="none"
      >
        <circle cx="10.5" cy="12.5" r="7" stroke="currentColor" strokeWidth="2.4" />
        <line x1="5.8" y1="17.2" x2="15.2" y2="7.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="14.5" cy="9.5" r="5.5" stroke="currentColor" strokeWidth="2" opacity="0.85" />
      </svg>
    );
  }

  if (face.value === 'reverse') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconDim} ${isYellow ? 'text-zinc-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]' : 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]'}`}
        fill="none"
      >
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

  if (face.value === 'flip') {
    const iconDim = isLarge
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : isExtraSmall
        ? 'w-4 h-4'
        : isSmall
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-9 h-9';
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconDim} ${isYellow ? 'text-zinc-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]' : 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]'}`}
        fill="none"
      >
        <path
          d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (
    face.value === 'draw1' ||
    face.value === 'draw2' ||
    face.value === 'draw4' ||
    face.value === 'draw5'
  ) {
    const txtSize = isLarge
      ? 'text-2xl sm:text-3xl'
      : isExtraSmall
        ? 'text-xs'
        : isSmall
          ? 'text-base sm:text-lg'
          : 'text-2xl';
    const drawText =
      face.value === 'draw1'
        ? '+1'
        : face.value === 'draw4'
          ? '+4'
          : face.value === 'draw5'
            ? '+5'
            : '+2';
    return (
      <span className={`font-display font-black ${txtSize} tracking-tight ${symbolInkClass}`}>
        {drawText}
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
  const needsUnderline = face.value === '6' || face.value === '9';

  return (
    <span
      className={`font-display font-black ${numSize} leading-none ${symbolInkClass} ${
        needsUnderline ? 'underline decoration-2 underline-offset-2' : ''
      }`}
    >
      {face.value}
    </span>
  );
});

export const UnoCardView: React.FC<UnoCardViewProps> = React.memo(({
  card,
  faceOverride,
  activeSide = 'LIGHT',
  faceDown = false,
  size = 'md',
  shaking = false,
  flipping = false,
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
  const isCompact = size === 'xxs' || size === 'xs';
  const depthShadow = isCompact
    ? 'shadow-[0_3px_0_rgba(0,0,0,0.55),0_4px_12px_rgba(0,0,0,0.4)]'
    : 'shadow-[0_5px_0_rgba(0,0,0,0.55),0_8px_20px_rgba(0,0,0,0.5)]';
  const cardBorder = 'ring-2 ring-white/95';
  const interactiveCls = onClick
    ? 'cursor-pointer active:scale-95 transition-transform duration-150'
    : '';
  const flipCls = flipping ? 'animate-card-flip' : '';

  if (faceDown || (!card && !faceOverride)) {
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
        className={`relative card-no-callout ${sizeCls} bg-gradient-to-br from-zinc-800 via-neutral-900 to-black ${cardBorder} ${depthShadow} overflow-hidden flex items-center justify-center ${interactiveCls} ${flipCls} ${className}`}
      >
        {/* Subtle diagonal glossy sheen */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/30 pointer-events-none" />
        <div className="relative w-[80%] h-[58%] rounded-[999px] bg-gradient-to-br from-rose-500 to-red-700 -rotate-24 flex items-center justify-center shadow-inner border border-amber-300/60">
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

  const face = faceOverride ?? getCardFace(card!, activeSide);
  const palette = COLOR_STYLES[face.color];
  const corner = getCornerLabel(face.value);
  const isYellow = face.color === 'yellow' && activeSide === 'LIGHT';
  const isCyanDark = face.color === 'teal' && activeSide === 'DARK';
  const isWild = face.color === 'wild';
  const isDarkSide = activeSide === 'DARK';
  const darkShape =
    isDarkSide &&
    (face.color === 'pink' ||
      face.color === 'teal' ||
      face.color === 'orange' ||
      face.color === 'purple')
      ? DARK_COLOR_SYMBOLS[face.color]
      : '';
  const cornerSize =
    size === 'lg'
      ? 'text-sm'
      : size === 'xxs' || size === 'xs'
        ? 'text-[9px]'
        : 'text-xs';
  const cornerColorClass =
    isYellow || isCyanDark
      ? 'text-zinc-950 [text-shadow:0_1px_0_rgba(255,255,255,0.65)]'
      : 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]';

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
      aria-label={`${face.color} ${face.value}`}
      className={`relative card-no-callout text-left ${sizeCls} ${palette.bg} ${cardBorder} ${depthShadow} overflow-hidden flex items-center justify-center transition-transform duration-150 ${
        shaking ? 'animate-card-shake' : ''
      } ${flipCls} ${
        onClick ? 'cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80' : 'cursor-default'
      } ${className}`}
    >
      {/* Subtle diagonal glossy top-left sheen */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/25 pointer-events-none" />

      {/* Subtle inner card border line (Dark Side uses dark obsidian inner trim) */}
      <div
        className={`absolute ${isCompact ? 'inset-0.5 rounded-md' : 'inset-1 rounded-lg'} border ${
          isDarkSide ? 'border-zinc-950/65' : 'border-white/25'
        } pointer-events-none`}
      />

      {/* Center tilted UNO oval */}
      <div
        className={`relative w-[82%] h-[62%] rounded-[999px] ${isCompact ? 'border' : 'border-2'} ${
          isDarkSide ? 'border-zinc-950/90' : 'border-white/85'
        } ${
          isDarkSide
            ? isWild
              ? 'overflow-hidden bg-zinc-950/85'
              : 'bg-zinc-950/60'
            : isWild
              ? 'overflow-hidden bg-black/35'
              : isYellow
                ? 'bg-amber-200/30'
                : 'bg-black/15'
        } -rotate-24 flex items-center justify-center pointer-events-none`}
      >
        {isWild && (
          <div
            aria-hidden="true"
            className="absolute inset-0 grid grid-cols-2 grid-rows-2 opacity-25 pointer-events-none"
          >
            {isDarkSide ? (
              <>
                <div className="bg-[#FF2A85]" />
                <div className="bg-[#00D2FF]" />
                <div className="bg-[#FF7A00]" />
                <div className="bg-[#5B21B6]" />
              </>
            ) : (
              <>
                <div className="bg-rose-500" />
                <div className="bg-sky-400" />
                <div className="bg-amber-400" />
                <div className="bg-emerald-400" />
              </>
            )}
          </div>
        )}
        <div className="relative z-10 rotate-24 flex items-center justify-center">
          <CenterSymbol face={face} size={size} activeSide={activeSide} />
        </div>
      </div>

      {/* Top-left corner index (+ colorblind symbol on UNO Flip Dark Side) */}
      <span
        className={`absolute ${isCompact ? 'top-1 left-1' : 'top-1.5 left-1.5'} font-display font-black ${cornerSize} ${cornerColorClass} leading-none pointer-events-none inline-flex items-center gap-0.5`}
      >
        <span>{corner}</span>
        {darkShape && <span className="text-[0.8em] opacity-90">{darkShape}</span>}
      </span>

      {/* Bottom-right corner index (+ colorblind symbol on UNO Flip Dark Side) */}
      <span
        className={`absolute ${isCompact ? 'bottom-1 right-1' : 'bottom-1.5 right-1.5'} font-display font-black ${cornerSize} ${cornerColorClass} leading-none rotate-180 pointer-events-none inline-flex items-center gap-0.5`}
      >
        <span>{corner}</span>
        {darkShape && <span className="text-[0.8em] opacity-90">{darkShape}</span>}
      </span>

      {/* Active Wild Color indicator dot on top discard */}
      {face.color === 'wild' && activeWildColor && (
        <span
          title={`Active color: ${activeWildColor}`}
          className={`absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow ${WILD_DOT_BG[activeWildColor]}`}
        />
      )}
    </button>
  );
});
UnoCardView.displayName = 'UnoCardView';
