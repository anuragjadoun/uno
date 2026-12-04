import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LogOut,
  Volume2,
  VolumeX,
  Trophy,
  RotateCcw,
  Megaphone,
  AlertTriangle,
  WifiOff,
  Lock,
  SkipForward,
  MessageCircle,
} from 'lucide-react';
import type {
  ActiveReaction,
  CardColor,
  ChatMessage,
  FlipSide,
  PublicGameState,
  ReactionEmoji,
  UnoCard,
} from '../types/uno';
import { formatOrdinalRank, getCardFace, isCardPlayable, isNumberCard } from '../utils/unoEngine';
import { UnoCardView, type UnoCardSize } from './UnoCardView';
import { PlayerAvatar } from './PlayerAvatar';
import { ChatDrawer } from './ChatDrawer';

interface GameTableProps {
  gameState: PublicGameState;
  myPlayerId: string | null;
  myHand: UnoCard[];
  reactions: ActiveReaction[];
  chatMessages: ChatMessage[];
  isHost: boolean;
  isReconnecting: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onPlayCard: (cardId: string, chosenColor?: CardColor, swapTargetId?: string) => void;
  onPlayMultiCards: (cardId: string, swapTargetId?: string) => void;
  onChooseFirstWildColor: (chosenColor: CardColor) => void;
  onResolveColorRoulette: (chosenColor: CardColor) => void;
  onDrawCard: () => void;
  onPassTurn: () => void;
  onCallUno: () => void;
  onCatchUno: () => void;
  onInvalidTap: (message: string) => void;
  onSendReaction: (emoji: ReactionEmoji) => void;
  onSendChat: (text: string, targetId?: string | null) => void;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  onRequestLeave: () => void;
}

const REACTION_LIST: ReactionEmoji[] = ['😂', '🔥', '😭', '😱', '👏'];

const LIGHT_WILD_CHOICES: { color: CardColor; label: string; bg: string; ring: string }[] = [
  { color: 'red', label: 'Red', bg: 'bg-rose-600 hover:bg-rose-500', ring: 'border-rose-300' },
  { color: 'blue', label: 'Blue', bg: 'bg-sky-600 hover:bg-sky-500', ring: 'border-sky-300' },
  { color: 'green', label: 'Green', bg: 'bg-emerald-600 hover:bg-emerald-500', ring: 'border-emerald-300' },
  { color: 'yellow', label: 'Yellow', bg: 'bg-amber-400 hover:bg-amber-300 text-zinc-950', ring: 'border-amber-200' },
];

const DARK_WILD_CHOICES: { color: CardColor; label: string; bg: string; ring: string }[] = [
  { color: 'pink', label: '◆ Pink', bg: 'bg-[#FF2A85] hover:bg-[#ff4293]', ring: 'border-pink-200' },
  { color: 'teal', label: '▲ Cyan', bg: 'bg-[#00D2FF] hover:bg-[#33ddff] text-zinc-950', ring: 'border-cyan-100' },
  { color: 'orange', label: '● Orange', bg: 'bg-[#FF7A00] hover:bg-[#ff8e26]', ring: 'border-orange-200' },
  { color: 'purple', label: '■ Violet', bg: 'bg-[#5B21B6] hover:bg-[#6d28d9]', ring: 'border-purple-300' },
];

const COLOR_BADGE: Record<CardColor, { label: string; dot: string; text: string }> = {
  red: { label: 'Red', dot: 'bg-rose-500', text: 'text-rose-300' },
  blue: { label: 'Blue', dot: 'bg-sky-500', text: 'text-sky-300' },
  green: { label: 'Green', dot: 'bg-emerald-500', text: 'text-emerald-300' },
  yellow: { label: 'Yellow', dot: 'bg-amber-400', text: 'text-amber-300' },
  pink: { label: '◆ Pink', dot: 'bg-[#FF2A85]', text: 'text-[#ff75af]' },
  teal: { label: '▲ Cyan', dot: 'bg-[#00D2FF]', text: 'text-[#66e3ff]' },
  orange: { label: '● Orange', dot: 'bg-[#FF7A00]', text: 'text-[#ffa34d]' },
  purple: { label: '■ Violet', dot: 'bg-[#5B21B6]', text: 'text-purple-300' },
};

const MODAL_SCROLL_STYLE = {
  WebkitOverflowScrolling: 'touch',
  transform: 'translateZ(0)',
  willChange: 'scroll-position',
} as React.CSSProperties;

interface HandCardSlotProps {
  card: UnoCard;
  activeSide: FlipSide;
  flipping: boolean;
  size: UnoCardSize;
  shaking: boolean;
  wrapperClass: string;
  onTap: (card: UnoCard) => void;
  onLongPress: (card: UnoCard) => boolean;
}

const HandCardSlot = React.memo<HandCardSlotProps>(({
  card,
  activeSide,
  flipping,
  size,
  shaking,
  wrapperClass,
  onTap,
  onLongPress,
}) => {
  const handleClick = useCallback(() => onTap(card), [onTap, card]);
  const handleHold = useCallback(() => onLongPress(card), [onLongPress, card]);

  return (
    <div className={wrapperClass}>
      <UnoCardView
        card={card}
        activeSide={activeSide}
        flipping={flipping}
        size={size}
        shaking={shaking}
        onClick={handleClick}
        onLongPress={handleHold}
      />
    </div>
  );
});
HandCardSlot.displayName = 'HandCardSlot';

export const GameTable: React.FC<GameTableProps> = ({
  gameState,
  myPlayerId,
  myHand,
  reactions,
  chatMessages,
  isHost,
  isReconnecting,
  muted,
  onToggleMute,
  onPlayCard,
  onPlayMultiCards,
  onChooseFirstWildColor,
  onResolveColorRoulette,
  onDrawCard,
  onPassTurn,
  onCallUno,
  onCatchUno,
  onInvalidTap,
  onSendReaction,
  onSendChat,
  onPlayAgain,
  onReturnToLobby,
  onRequestLeave,
}) => {
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [pendingSevenSwap, setPendingSevenSwap] = useState<{
    cardId: string;
    isMulti: boolean;
  } | null>(null);
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const seenChatIdsRef = useRef<Set<string>>(new Set(chatMessages.map((m) => m.id)));

  const chatEnabled = gameState.rules.chatEnabled !== false;
  const isFlipMode = gameState.rules.gameMode === 'flip';
  const isNoMercyMode = gameState.rules.gameMode === 'no_mercy';
  const isZeroSevenActive =
    isNoMercyMode && Boolean(gameState.rules.zeroSevenSwapEnabled);
  const activeSide: FlipSide = gameState.activeSide ?? 'LIGHT';
  const prevSideRef = useRef<FlipSide>(activeSide);

  useEffect(() => {
    if (!chatEnabled) {
      setIsChatOpen(false);
      setUnreadCount(0);
      return;
    }
    let newlyUnread = 0;
    for (const msg of chatMessages) {
      if (seenChatIdsRef.current.has(msg.id)) continue;
      seenChatIdsRef.current.add(msg.id);
      if (seenChatIdsRef.current.size > 150) {
        const oldest = seenChatIdsRef.current.values().next().value;
        if (oldest !== undefined) seenChatIdsRef.current.delete(oldest);
      }
      if (!isChatOpen && msg.senderId !== myPlayerId) {
        if (
          msg.type === 'CHAT_PUBLIC' ||
          (msg.type === 'CHAT_PRIVATE' && msg.targetId === myPlayerId)
        ) {
          newlyUnread += 1;
        }
      }
    }
    if (newlyUnread > 0) {
      setUnreadCount((prev) => prev + newlyUnread);
    }
  }, [chatEnabled, chatMessages, isChatOpen, myPlayerId]);

  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0);
    }
  }, [isChatOpen]);

  useEffect(() => {
    if (prevSideRef.current !== activeSide) {
      prevSideRef.current = activeSide;
      setPendingWildCard(null);
      setPendingSevenSwap(null);
      setIsFlipping(true);
      const timer = window.setTimeout(() => {
        setIsFlipping(false);
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [activeSide]);

  const myPlayer = gameState.players.find((p) => p.id === myPlayerId) || null;
  const currentTurnPlayer = gameState.players[gameState.currentPlayerIndex] || null;
  const isMyTurn = Boolean(
    currentTurnPlayer && currentTurnPlayer.id === myPlayerId && !myPlayer?.isFinished
  );

  const turnTimerEnabled = Boolean(gameState.rules.turnTimerEnabled);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState<number>(10);

  useEffect(() => {
    setPendingWildCard(null);
    setPendingSevenSwap(null);
    if (gameState.phase !== 'playing' || !turnTimerEnabled) {
      setTurnSecondsLeft(10);
      return;
    }
    const deadline = Date.now() + 10000;
    setTurnSecondsLeft(10);
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTurnSecondsLeft(remaining);
    }, 200);
    return () => window.clearInterval(interval);
  }, [
    gameState.phase,
    turnTimerEnabled,
    gameState.turnTimerNonce,
    gameState.currentPlayerIndex,
  ]);

  useEffect(() => {
    if (!isMyTurn || gameState.phase !== 'playing') {
      setPendingWildCard(null);
      setPendingSevenSwap(null);
    }
  }, [isMyTurn, gameState.phase]);

  const needFirstWildPick =
    gameState.phase === 'playing' && gameState.awaitingFirstWildColor && isMyTurn;
  const needColorRoulettePick =
    gameState.phase === 'playing' && Boolean(gameState.awaitingColorRoulette) && isMyTurn;

  const isDrawLocked =
    isMyTurn &&
    gameState.phase === 'playing' &&
    !gameState.awaitingFirstWildColor &&
    !gameState.awaitingColorRoulette &&
    gameState.pendingDrawCount === 0 &&
    gameState.hasDrawnThisTurn;

  const activeOpponents = gameState.players.filter(
    (p) => !p.isFinished && p.id !== myPlayerId
  );

  const triggerShake = (cardId: string) => {
    setShakingCardId(cardId);
    window.setTimeout(() => {
      setShakingCardId((prev) => (prev === cardId ? null : prev));
    }, 400);
  };

  const handleCardTap = (card: UnoCard) => {
    if (gameState.phase !== 'playing' || myPlayer?.isFinished) return;
    if (!isMyTurn) {
      onInvalidTap('Wait for your turn');
      return;
    }
    if (gameState.awaitingColorRoulette) {
      onInvalidTap('Pick a Color Roulette color first!');
      return;
    }

    const valid = isCardPlayable(
      card,
      gameState.topDiscard,
      gameState.activeColor,
      gameState.pendingDrawCount,
      gameState.pendingDrawType,
      gameState.rules,
      gameState.awaitingFirstWildColor,
      activeSide,
      Boolean(gameState.awaitingColorRoulette)
    );

    if (!valid) {
      triggerShake(card.id);
      onInvalidTap("Doesn't match! Pick another card or draw.");
      return;
    }

    const face = getCardFace(card, activeSide);
    if (face.value === 'wild_color_roulette') {
      onPlayCard(card.id);
      return;
    }

    if (face.color === 'wild') {
      setPendingWildCard(card);
      return;
    }

    if (
      isZeroSevenActive &&
      face.value === '7' &&
      myHand.length > 1 &&
      activeOpponents.length > 0
    ) {
      setPendingSevenSwap({ cardId: card.id, isMulti: false });
      return;
    }

    onPlayCard(card.id);
  };

  const handleCardLongPress = (card: UnoCard): boolean => {
    if (gameState.phase !== 'playing' || myPlayer?.isFinished) return false;
    if (!isMyTurn) {
      onInvalidTap('Wait for your turn');
      return true;
    }
    if (gameState.awaitingColorRoulette) {
      onInvalidTap('Pick a Color Roulette color first!');
      return true;
    }

    const valid = isCardPlayable(
      card,
      gameState.topDiscard,
      gameState.activeColor,
      gameState.pendingDrawCount,
      gameState.pendingDrawType,
      gameState.rules,
      gameState.awaitingFirstWildColor,
      activeSide,
      Boolean(gameState.awaitingColorRoulette)
    );

    if (!valid) {
      triggerShake(card.id);
      onInvalidTap("Doesn't match! Pick another card or draw.");
      return true;
    }

    const face = getCardFace(card, activeSide);
    const matchingCount = myHand.filter((c) => {
      const f = getCardFace(c, activeSide);
      return f.color === face.color && f.value === face.value;
    }).length;

    if (!isNumberCard(card, activeSide)) {
      if (matchingCount >= 2) {
        onInvalidTap('Only normal number cards (0–9) can be multi-dropped!');
        return true;
      }
      return false;
    }

    if (matchingCount < 2) {
      return false;
    }

    if (
      isZeroSevenActive &&
      face.value === '7' &&
      myHand.length > matchingCount &&
      activeOpponents.length > 0
    ) {
      setPendingSevenSwap({ cardId: card.id, isMulti: true });
      return true;
    }

    onPlayMultiCards(card.id);
    return true;
  };

  const cardTapRef = useRef(handleCardTap);
  cardTapRef.current = handleCardTap;
  const cardLongPressRef = useRef(handleCardLongPress);
  cardLongPressRef.current = handleCardLongPress;

  const stableHandleCardTap = useCallback((card: UnoCard) => {
    cardTapRef.current(card);
  }, []);

  const stableHandleCardLongPress = useCallback((card: UnoCard) => {
    return cardLongPressRef.current(card);
  }, []);

  const handleWildPick = (color: CardColor) => {
    if (needFirstWildPick) {
      onChooseFirstWildColor(color);
      return;
    }
    if (pendingWildCard) {
      onPlayCard(pendingWildCard.id, color);
      setPendingWildCard(null);
    }
  };

  const handleSevenSwapPick = (targetId: string) => {
    if (!pendingSevenSwap) return;
    if (pendingSevenSwap.isMulti) {
      onPlayMultiCards(pendingSevenSwap.cardId, targetId);
    } else {
      onPlayCard(pendingSevenSwap.cardId, undefined, targetId);
    }
    setPendingSevenSwap(null);
  };

  const wildChoices = isFlipMode && activeSide === 'DARK' ? DARK_WILD_CHOICES : LIGHT_WILD_CHOICES;
  const activeColorMeta = COLOR_BADGE[gameState.activeColor] ?? COLOR_BADGE.red;
  const rankedPlayers = [...gameState.players].sort((a, b) => {
    const rankA = a.finishRank ?? (a.id ? gameState.finishedRankings.indexOf(a.id) + 1 || 999 : 999);
    const rankB = b.finishRank ?? (b.id ? gameState.finishedRankings.indexOf(b.id) + 1 || 999 : 999);
    if (rankA !== rankB) return rankA - rankB;
    return a.cardCount - b.cardCount;
  });
  const winnerPlayer =
    (gameState.winnerId
      ? gameState.players.find((p) => p.id === gameState.winnerId)
      : null) || rankedPlayers[0] || null;

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!gameState.unoOffender) return;
    setNow(Date.now());
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 100);
    return () => clearInterval(interval);
  }, [gameState.unoOffender]);

  const isOffenderInRescue = Boolean(
    gameState.unoOffender &&
      gameState.unoOffender.playerId === myPlayerId &&
      now <= gameState.unoOffender.rescueExpiresAt
  );

  const canCallUno =
    gameState.phase === 'playing' &&
    !myPlayer?.isFinished &&
    ((isMyTurn &&
      !gameState.awaitingFirstWildColor &&
      !gameState.awaitingColorRoulette &&
      myHand.length === 2 &&
      !myPlayer?.calledUno) ||
      isOffenderInRescue);

  const hasCatchablePlayer = Boolean(
    gameState.phase === 'playing' &&
      gameState.unoOffender &&
      gameState.unoOffender.playerId !== myPlayerId
  );

  const handCardSize: UnoCardSize =
    myHand.length >= 15 ? 'xxs' : myHand.length >= 8 ? 'xs' : 'sm';

  const handContainerGap =
    myHand.length >= 15
      ? 'gap-[3px] sm:gap-1'
      : myHand.length >= 8
        ? 'gap-1 sm:gap-1.5'
        : myHand.length >= 6
          ? 'gap-y-1.5 sm:gap-2'
          : 'gap-1.5 sm:gap-2';

  const handCardWrapperClass =
    myHand.length >= 6 && myHand.length <= 7 ? '-mx-[3px] sm:mx-0' : '';

  return (
    <div className="h-[100dvh] w-full table-felt flex flex-col justify-between overflow-hidden select-none">
      {/* Top Header + Compact Multi-Row Players Grid */}
      <header className="shrink-0 bg-[#16080C]/90 border-b border-red-500/25 border-t border-t-red-400/25 backdrop-blur-md z-20">
        {/* Compact Utility Row */}
        <div className="max-w-6xl mx-auto px-3 pt-2 pb-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRequestLeave}
            className="min-h-[38px] px-2.5 rounded-xl bg-[#200A10] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            aria-label="Leave match"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-300/70" />
            <span>Leave</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 text-xs min-w-0">
            <span className="font-mono-num text-rose-200/70 truncate">
              PIN {gameState.roomPin}
            </span>
            <span className="text-rose-200/40" aria-hidden="true">·</span>
            <motion.span
              key={gameState.direction}
              initial={{ scale: 0.85, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="font-semibold text-white flex items-center gap-1 shrink-0"
            >
              <span className="text-base leading-none text-[#FBBF24]">
                {gameState.direction === 1 ? '↻' : '↺'}
              </span>
              <span className="hidden xs:inline sm:inline">
                {gameState.direction === 1 ? 'Clockwise' : 'Counter'}
              </span>
            </motion.span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-[#200A10] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 flex items-center justify-center transition-colors cursor-pointer"
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-300/60" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#FBBF24]" />
              )}
            </button>
          </div>
        </div>

        {/* Reconnecting Banner */}
        {isReconnecting && (
          <div className="border-t border-red-500/30 bg-amber-500/15 text-amber-300 px-3 py-1 text-center text-xs font-semibold">
            {gameState.mode === 'online' ? 'Reconnecting to Online Room...' : 'Reconnecting to Host over LAN...'}
          </div>
        )}

        {/* Compact Multi-Row Players Grid (All players visible simultaneously, zero horizontal scroll) */}
        <div className="max-w-6xl mx-auto px-2.5 pb-2 pt-1 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
          {gameState.players.map((p, idx) => {
            const isTurn =
              idx === gameState.currentPlayerIndex &&
              gameState.phase === 'playing' &&
              !p.isFinished;
            const isMe = p.id === myPlayerId;
            const playerReactions = reactions.filter((r) => r.playerId === p.id);

            return (
              <div
                key={p.id}
                className={`relative flex items-center justify-between gap-1.5 px-2 py-1 text-xs rounded-lg border transition-all min-w-0 ${
                  isTurn
                    ? 'ring-2 ring-red-500 shadow-[0_0_15px_rgba(239,68,68,0.45)] bg-[#2A0D15] text-white border-red-400/80'
                    : p.isFinished
                      ? 'bg-[#120508]/70 border-white/10 text-rose-200/60'
                      : 'bg-[#16080C]/85 border-red-500/25 text-rose-100 hover:bg-[#1C0A10]'
                }`}
              >
                {/* Floating Emoji Reactions over Avatar */}
                <div className="absolute -top-3 left-2 pointer-events-none z-30">
                  <AnimatePresence>
                    {playerReactions.map((rx) => (
                      <motion.span
                        key={rx.id}
                        initial={{ opacity: 0, y: 12, scale: 0.6 }}
                        animate={{ opacity: 1, y: -14, scale: 1.25 }}
                        exit={{ opacity: 0, y: -28, scale: 0.9 }}
                        transition={{ duration: 0.4 }}
                        className="absolute text-2xl drop-shadow-md"
                      >
                        {rx.emoji}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="relative shrink-0">
                    <PlayerAvatar
                      avatarId={p.avatarId}
                      size="xs"
                      className={isTurn ? 'ring-2 ring-[#FBBF24]' : 'ring-1 ring-white/20'}
                    />
                    {!p.connected && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                        <WifiOff className="w-2 h-2 text-[#FBBF24]" />
                      </span>
                    )}
                  </div>

                  <span className="font-semibold truncate leading-tight">
                    {p.name}
                    {isMe ? '★' : ''}
                  </span>
                </div>

                {p.isFinished && p.finishRank ? (
                  <span
                    className={`shrink-0 font-mono-num font-bold text-[10px] px-1.5 py-0.5 rounded-md ${
                      p.isEliminated
                        ? 'bg-red-950/90 text-rose-300 border border-red-500/45'
                        : p.finishRank === 1
                          ? 'bg-amber-400/20 text-[#FBBF24] border border-amber-400/40'
                          : 'bg-rose-500/20 text-rose-200 border border-red-500/30'
                    }`}
                  >
                    {p.isEliminated
                      ? `KO · ${formatOrdinalRank(p.finishRank)}`
                      : `${formatOrdinalRank(p.finishRank)}${p.finishRank === 1 ? ' 🏆' : ''}`}
                  </span>
                ) : (
                  <span
                    className={`shrink-0 font-mono-num font-bold text-[11px] px-1.5 py-0.5 rounded-md ${
                      isTurn && gameState.pendingDrawCount > 0
                        ? 'bg-rose-600/30 text-rose-200 border border-rose-500/40'
                        : isNoMercyMode && p.cardCount >= 20
                          ? 'bg-red-900/60 text-amber-200 border border-red-400/60 animate-pulse'
                          : 'bg-[#0C0305]/80 text-rose-200 border border-red-500/20'
                    }`}
                  >
                    {p.cardCount}
                    {isTurn && gameState.pendingDrawCount > 0 ? `+${gameState.pendingDrawCount}` : ''}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </header>

      {/* Center Felt Table Arena */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-4 relative">
        {/* Turn & Active Color Strip */}
        <div className="mb-3 sm:mb-5 flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-semibold text-white">
            <span className={`w-3.5 h-3.5 rounded-full border border-white/90 shadow ${activeColorMeta.dot}`} />
            <span className={activeColorMeta.text}>
              Color: {activeColorMeta.label}
            </span>
          </div>

          {gameState.pendingDrawCount > 0 && (
            <>
              <span className="text-rose-200/40" aria-hidden="true">·</span>
              <span className="font-mono-num font-extrabold px-2.5 py-0.5 rounded-lg border text-rose-200 bg-rose-950/80 border-rose-500/50 shadow-md shadow-red-950/50">
                {isNoMercyMode
                  ? `STACKED: +${gameState.pendingDrawCount}`
                  : `Stack +${gameState.pendingDrawCount}`}
              </span>
            </>
          )}

          <span className="text-rose-200/40" aria-hidden="true">·</span>
          <div className="inline-flex items-center gap-1.5">
            <span className={isMyTurn ? 'font-bold text-[#FBBF24]' : 'text-rose-200/80'}>
              {isMyTurn
                ? needColorRoulettePick
                  ? 'Your Turn · Pick Roulette Color!'
                  : gameState.pendingDrawCount > 0
                    ? gameState.rules.stackDrawCards
                      ? `Your Turn · Stack or Draw +${gameState.pendingDrawCount}`
                      : `Your Turn · Draw +${gameState.pendingDrawCount}`
                    : 'Your Turn'
                : gameState.awaitingColorRoulette
                  ? `Turn: ${currentTurnPlayer?.name || '...'} (Roulette)`
                  : `Turn: ${currentTurnPlayer?.name || '...'}`}
            </span>
            {gameState.phase === 'playing' && turnTimerEnabled && (
              <span
                className={`inline-flex items-center gap-1 font-mono-num font-bold text-xs px-2 py-0.5 rounded-full border transition-colors ${
                  turnSecondsLeft <= 3
                    ? 'bg-gradient-to-r from-amber-500/30 to-red-600/45 border-red-400 text-amber-200 shadow-sm shadow-red-600/40 animate-pulse'
                    : 'bg-[#200A10]/90 border-red-500/35 text-rose-100'
                }`}
              >
                <span aria-hidden="true">•</span>
                <span>{turnSecondsLeft}s</span>
              </span>
            )}
          </div>
        </div>

        {/* Table Side Indicator Badge for UNO Flip or No Mercy */}
        {isFlipMode && (
          <div className="mb-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-display font-extrabold tracking-wider transition-colors ${
                activeSide === 'DARK'
                  ? 'bg-purple-950/85 border-purple-400/60 text-purple-200 shadow-[0_0_14px_rgba(168,85,247,0.35)]'
                  : 'bg-amber-400/15 border-amber-300/60 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.2)]'
              }`}
            >
              {activeSide === 'DARK' ? 'DARK SIDE 🌙' : 'LIGHT SIDE ☀️'}
            </span>
          </div>
        )}
        {isNoMercyMode && (
          <div className="mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-red-500/50 bg-red-950/75 text-rose-200 text-[11px] font-display font-extrabold tracking-wider shadow-[0_0_14px_rgba(239,68,68,0.3)]">
              NO MERCY · 25-CARD KO
            </span>
          </div>
        )}

        {/* Draw Pile + Discard Pile */}
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          {/* Draw Pile (Strict 1-card voluntary draw limit per turn; shows opposite side in UNO Flip) */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              <div className="absolute top-1.5 left-1.5 w-[84px] h-[124px] sm:w-28 sm:h-40 rounded-xl border border-red-500/30 bg-[#0E0306] pointer-events-none" />
              <div className={`relative rounded-xl transition-opacity ${isDrawLocked ? 'opacity-55' : ''}`}>
                {isFlipMode && gameState.topDrawCardOppositeFace ? (
                  <UnoCardView
                    faceOverride={gameState.topDrawCardOppositeFace}
                    activeSide={activeSide === 'LIGHT' ? 'DARK' : 'LIGHT'}
                    flipping={isFlipping}
                    size="lg"
                    onClick={
                      isMyTurn &&
                      gameState.phase === 'playing' &&
                      !gameState.awaitingFirstWildColor &&
                      !gameState.awaitingColorRoulette &&
                      !isDrawLocked
                        ? onDrawCard
                        : undefined
                    }
                  />
                ) : (
                  <UnoCardView
                    faceDown
                    flipping={isFlipping}
                    size="lg"
                    onClick={
                      isMyTurn &&
                      gameState.phase === 'playing' &&
                      !gameState.awaitingFirstWildColor &&
                      !gameState.awaitingColorRoulette &&
                      !isDrawLocked
                        ? onDrawCard
                        : undefined
                    }
                  />
                )}
                {isDrawLocked && (
                  <div className="absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center pointer-events-none">
                    <span className="px-2 py-1 rounded-lg bg-zinc-900/90 border border-white/25 text-[10px] font-bold text-white flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#FBBF24]" />
                      <span>Drawn</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
            <span className="text-[11px] font-mono-num text-rose-200/70">
              {gameState.pendingDrawCount > 0 && isMyTurn
                ? `Tap to Draw +${gameState.pendingDrawCount}`
                : isDrawLocked
                  ? 'Draw Locked'
                  : `Draw (${gameState.drawPileCount})`}
            </span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative w-[84px] h-[124px] sm:w-28 sm:h-40 flex items-center justify-center">
              {gameState.prevDiscard && (
                <div className="absolute inset-0 -rotate-8 opacity-75 pointer-events-none">
                  <UnoCardView
                    card={gameState.prevDiscard}
                    activeSide={activeSide}
                    size="lg"
                  />
                </div>
              )}

              <AnimatePresence mode="popLayout">
                {gameState.topDiscard && (
                  <motion.div
                    key={gameState.topDiscard.id + '_' + gameState.discardCount}
                    initial={{ scale: 1.25, y: 36, opacity: 0, rotate: -10 }}
                    animate={{ scale: 1, y: 0, opacity: 1, rotate: 3 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                    className="relative z-10"
                  >
                    <UnoCardView
                      card={gameState.topDiscard}
                      activeSide={activeSide}
                      flipping={isFlipping}
                      size="lg"
                      activeWildColor={gameState.activeColor}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <span className="text-[11px] font-mono-num text-rose-200/70">
              Discard ({gameState.discardCount})
            </span>
          </div>
        </div>

        {/* Prominent Center Pass Turn CTA after 1-card draw */}
        {isDrawLocked && (
          <div className="mt-3">
            <button
              type="button"
              onClick={onPassTurn}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-bold border-b-4 border-red-950 shadow-lg shadow-red-600/30 active:border-b-0 active:translate-y-0.5 font-display text-sm flex items-center gap-2 cursor-pointer transition-all"
            >
              <SkipForward className="w-4 h-4" />
              <span>Pass Turn</span>
            </button>
          </div>
        )}

        {/* UNO / Catch / Timeout / Knockout Notification Banner with Player Avatar OR Standard Last Action */}
        {(() => {
          const noticePlayer = gameState.lastNoticePlayerId
            ? gameState.players.find((pl) => pl.id === gameState.lastNoticePlayerId) || null
            : null;
          if (noticePlayer && gameState.lastNoticeKind) {
            const isCatchOrKo =
              gameState.lastNoticeKind === 'catch' || gameState.lastNoticeKind === 'knockout';
            const isTimeout = gameState.lastNoticeKind === 'timeout';
            return (
              <div
                className={`mt-3 px-3 py-1.5 rounded-2xl border flex items-center gap-2 text-xs font-semibold max-w-md ${
                  isCatchOrKo
                    ? 'bg-rose-950/80 border-rose-500/60 text-rose-200 shadow-md'
                    : isTimeout
                      ? 'bg-amber-950/85 border-red-500/60 text-amber-100 shadow-md shadow-red-950/50'
                      : 'bg-amber-950/70 border-amber-400/50 text-amber-200 shadow-md'
                }`}
              >
                <PlayerAvatar avatarId={noticePlayer.avatarId} size="xs" />
                <span className="leading-snug">{gameState.lastActionText}</span>
              </div>
            );
          }
          return (
            <p className="mt-3 text-xs text-rose-200/70 text-center max-w-md px-2 leading-snug">
              {gameState.lastActionText}
            </p>
          );
        })()}
      </main>

      {/* Bottom Zone: Reaction & Static UNO!/CAUGHT! Bar + Equal-Appearance Hand */}
      <footer className="shrink-0 bg-[#16080C]/90 border-t border-red-500/25 border-b border-b-red-400/20 backdrop-blur-md pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {/* Action & Emoji Reaction Bar */}
        <div className="max-w-5xl mx-auto px-3 pb-2 flex flex-wrap items-center justify-between gap-2">
          {/* Quick 1-Tap Reactions + Circular In-Game Chat Icon Button */}
          <div className="flex items-center gap-1">
            {REACTION_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSendReaction(emoji)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-[#200A10] hover:bg-[#2A0E15] border border-red-500/30 active:scale-90 text-lg flex items-center justify-center transition-transform cursor-pointer shadow-sm"
                aria-label={`React ${emoji}`}
              >
                {emoji}
              </button>
            ))}

            {chatEnabled && (
              <button
                type="button"
                onClick={() => setIsChatOpen((prev) => !prev)}
                className={`relative ml-0.5 h-[38px] w-[38px] rounded-full border flex items-center justify-center transition-colors active:scale-90 cursor-pointer shadow-sm shrink-0 ${
                  isChatOpen
                    ? 'bg-red-600/30 border-red-400 text-[#FBBF24]'
                    : 'bg-[#200A10] hover:bg-[#2A0E15] border-red-500/35 text-rose-100'
                }`}
                aria-label={unreadCount > 0 ? `Open chat (${unreadCount} unread)` : 'Open chat'}
              >
                <MessageCircle className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 border border-white/90 text-white font-mono-num font-black text-[10px] leading-none flex items-center justify-center shadow-md">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Always-Visible UNO! (Strict Disabled, Zero Hints) & CAUGHT! (Red Alert on Vulnerable) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCallUno}
              disabled={!canCallUno}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#200A10] hover:bg-[#2A0E15] disabled:hover:bg-[#200A10] border border-red-500/30 text-rose-100 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-default disabled:opacity-40 active:scale-95 transition-transform"
            >
              <Megaphone className="w-3.5 h-3.5 text-rose-300" />
              <span>UNO!</span>
            </button>

            <button
              type="button"
              onClick={onCatchUno}
              disabled={!hasCatchablePlayer}
              className={`min-h-[40px] px-3.5 rounded-xl border font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                hasCatchablePlayer
                  ? 'bg-red-600 text-white border-red-400 shadow-lg shadow-red-600/50 animate-pulse hover:bg-red-500 cursor-pointer'
                  : 'bg-[#1C090F]/60 text-rose-300/40 border-red-500/20 cursor-default'
              }`}
            >
              <AlertTriangle
                className={`w-3.5 h-3.5 ${hasCatchablePlayer ? 'text-white' : 'text-rose-400/40'}`}
              />
              <span>CAUGHT!</span>
            </button>
          </div>
        </div>

        {/* Zero-Scroll Multi-Row Equal-Appearance Hand OR Finished/Eliminated Spectator Banner */}
        {myPlayer?.isFinished && gameState.phase === 'playing' ? (
          <div className="px-4 py-5 text-center">
            <p
              className={`font-display font-bold text-sm sm:text-base ${
                myPlayer.isEliminated ? 'text-rose-300' : 'text-[#FBBF24]'
              }`}
            >
              {myPlayer.isEliminated
                ? '💥 You hit 25+ cards and were knocked out! Watching remaining players...'
                : `🏆 You finished ${formatOrdinalRank(myPlayer.finishRank ?? 1)}! Watching remaining players...`}
            </p>
          </div>
        ) : (
          <div className="w-full px-1.5 sm:px-4 pt-1.5 pb-1">
            <div className={`flex flex-wrap justify-center items-end mx-auto max-w-4xl ${handContainerGap}`}>
              {myHand.map((card) => (
                <HandCardSlot
                  key={card.id}
                  card={card}
                  activeSide={activeSide}
                  flipping={isFlipping}
                  size={handCardSize}
                  shaking={shakingCardId === card.id}
                  wrapperClass={handCardWrapperClass}
                  onTap={stableHandleCardTap}
                  onLongPress={stableHandleCardLongPress}
                />
              ))}
            </div>
          </div>
        )}
      </footer>

      {/* 4-Color Wild Picker Modal */}
      {(pendingWildCard || needFirstWildPick) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#16080C]/95 border border-red-500/30 border-t-red-400/40 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-md rounded-3xl p-5 text-center">
            <h3 className="font-display font-extrabold text-xl text-white">
              {needFirstWildPick
                ? gameState.turnNonce <= 1
                  ? 'Choose Starting Color'
                  : 'Choose Wild Color'
                : 'Pick Wild Color'}
            </h3>
            <p className="mt-1 text-xs text-rose-200/70">
              Tap a color to continue play
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {wildChoices.map((choice) => (
                <button
                  key={choice.color}
                  type="button"
                  onClick={() => handleWildPick(choice.color)}
                  className={`min-h-[68px] rounded-2xl border-2 ${choice.ring} ${choice.bg} font-display font-extrabold text-lg text-white shadow-lg active:scale-95 transition-transform cursor-pointer`}
                >
                  {choice.label}
                </button>
              ))}
            </div>

            {pendingWildCard && !needFirstWildPick && (
              <button
                type="button"
                onClick={() => setPendingWildCard(null)}
                className="mt-4 w-full min-h-[42px] rounded-xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 text-xs font-semibold cursor-pointer transition-all"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Wild Color Roulette Picker Modal (No Mercy) */}
      {needColorRoulettePick && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#16080C]/95 border border-amber-400/50 border-t-amber-300/60 shadow-[0_12px_40px_rgba(0,0,0,0.9)] backdrop-blur-md rounded-3xl p-5 text-center">
            <h3 className="font-display font-extrabold text-xl text-white">
              🎨 Color Roulette!
            </h3>
            <p className="mt-1.5 text-xs text-rose-200/80 leading-relaxed">
              Pick a color — you&apos;ll draw cards 1-by-1 until you reveal that color (Wilds don&apos;t count)!
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {LIGHT_WILD_CHOICES.map((choice) => (
                <button
                  key={choice.color}
                  type="button"
                  onClick={() => onResolveColorRoulette(choice.color)}
                  className={`min-h-[68px] rounded-2xl border-2 ${choice.ring} ${choice.bg} font-display font-extrabold text-lg text-white shadow-lg active:scale-95 transition-transform cursor-pointer`}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 7-Swap Opponent Picker Modal (No Mercy 0 & 7 Rule) */}
      {pendingSevenSwap && (
        <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#16080C] border border-red-500/35 border-t-red-400/45 shadow-[0_12px_40px_rgba(0,0,0,0.85)] rounded-3xl p-5 text-center">
            <h3 className="font-display font-extrabold text-xl text-white">
              🤝 Swap Hands (7 Rule)
            </h3>
            <p className="mt-1 text-xs text-rose-200/75">
              Choose an opponent to trade your entire hand with
            </p>

            <div
              style={MODAL_SCROLL_STYLE}
              className="mt-4 max-h-60 overflow-y-auto overscroll-contain space-y-2"
            >
              {activeOpponents.map((opp) => (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => handleSevenSwapPick(opp.id)}
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-2xl bg-[#240C12] hover:bg-[#34111B] border border-red-500/35 flex items-center justify-between gap-2 text-left active:scale-98 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar avatarId={opp.avatarId} size="xs" />
                    <span className="font-semibold text-sm text-white truncate">
                      {opp.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono-num text-xs font-bold px-2 py-0.5 rounded-lg bg-[#100407] border border-red-500/30 text-[#FBBF24]">
                    {opp.cardCount} {opp.cardCount === 1 ? 'card' : 'cards'}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPendingSevenSwap(null)}
              className="mt-4 w-full min-h-[42px] rounded-xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 text-xs font-semibold cursor-pointer transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Final Match Standings Leaderboard Modal */}
      {gameState.phase === 'finished' && (
        <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-[#16080C] border border-amber-400/50 border-t-amber-300/60 shadow-[0_12px_40px_rgba(0,0,0,0.85)] rounded-3xl p-6 text-center"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mb-3 shadow-[0_0_15px_rgba(251,191,36,0.2)]">
              <Trophy className="w-8 h-8 text-[#FBBF24]" />
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-white">
              Final Match Standings
            </h2>
            <p className="mt-1 text-xs text-rose-200/70">
              {winnerPlayer
                ? winnerPlayer.id === myPlayerId
                  ? 'You finished 1st! Great round!'
                  : `${winnerPlayer.name} took 1st Place!`
                : gameState.lastActionText}
            </p>

            {/* Full Leaderboard: 1st through Last Loser */}
            <div
              style={MODAL_SCROLL_STYLE}
              className="mt-5 max-h-64 overflow-y-auto overscroll-contain bg-[#100407] border border-red-500/20 rounded-2xl divide-y divide-red-500/15 text-left"
            >
              {rankedPlayers.map((p, idx) => {
                const rank = p.finishRank ?? idx + 1;
                const isFirst = rank === 1;
                const isLoser = idx === rankedPlayers.length - 1 && rankedPlayers.length > 1;
                return (
                  <div
                    key={p.id}
                    className={`px-4 py-2.5 flex items-center justify-between text-sm ${
                      isFirst
                        ? 'bg-amber-400/15'
                        : isLoser
                          ? 'bg-rose-950/30'
                          : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono-num font-bold text-xs w-10 shrink-0 ${
                          isFirst
                            ? 'text-[#FBBF24]'
                            : isLoser
                              ? 'text-rose-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {formatOrdinalRank(rank)}
                        {isFirst ? ' 🏆' : ''}
                      </span>
                      <PlayerAvatar avatarId={p.avatarId} size="xs" />
                      <span className="font-semibold text-white truncate">
                        {p.name}
                        {p.id === myPlayerId ? ' (You)' : ''}
                      </span>
                    </div>
                    <span
                      className={`font-mono-num text-xs shrink-0 ${
                        isFirst
                          ? 'text-[#FBBF24] font-bold'
                          : p.isEliminated || isLoser
                            ? 'text-rose-400 font-semibold'
                            : 'text-rose-200/80'
                      }`}
                    >
                      {p.isEliminated
                        ? 'Knocked Out (25+)'
                        : isLoser
                          ? `Loser (${p.cardCount} left)`
                          : isFirst
                            ? 'Champion'
                            : 'Finished'}
                    </span>
                  </div>
                );
              })}
            </div>

            {isHost ? (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="min-h-[48px] rounded-2xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 font-semibold text-sm transition-all cursor-pointer"
                >
                  Lobby
                </button>
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="min-h-[48px] rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-bold border-b-4 border-red-950 shadow-lg shadow-red-600/30 active:border-b-0 active:translate-y-0.5 font-display text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              </div>
            ) : (
              <p className="mt-5 text-xs text-rose-200/70">
                Waiting for Host to deal the next round...
              </p>
            )}
          </motion.div>
        </div>
      )}
      {/* Lightweight Slide-Up In-Game Chat Drawer */}
      {chatEnabled && (
        <ChatDrawer
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          players={gameState.players}
          myPlayerId={myPlayerId}
          messages={chatMessages}
          onSendMessage={onSendChat}
        />
      )}
    </div>
  );
};
