import React, { useState } from 'react';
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
} from 'lucide-react';
import type {
  ActiveReaction,
  CardColor,
  PublicGameState,
  ReactionEmoji,
  TableTheme,
  UnoCard,
} from '../types/uno';
import { formatOrdinalRank, isCardPlayable, isNumberCard } from '../utils/unoEngine';
import { THEME_TOKENS } from '../utils/theme';
import { UnoCardView, type UnoCardSize } from './UnoCardView';
import { PlayerAvatar } from './PlayerAvatar';
import { ThemeSwitchButton } from './ThemeSwitchButton';

interface GameTableProps {
  gameState: PublicGameState;
  myPlayerId: string | null;
  myHand: UnoCard[];
  reactions: ActiveReaction[];
  isHost: boolean;
  isReconnecting: boolean;
  theme: TableTheme;
  muted: boolean;
  onCycleTheme: () => void;
  onToggleMute: () => void;
  onPlayCard: (cardId: string, chosenColor?: CardColor) => void;
  onPlayMultiCards: (cardId: string) => void;
  onChooseFirstWildColor: (chosenColor: CardColor) => void;
  onDrawCard: () => void;
  onPassTurn: () => void;
  onCallUno: () => void;
  onCatchUno: () => void;
  onInvalidTap: (message: string) => void;
  onSendReaction: (emoji: ReactionEmoji) => void;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  onRequestLeave: () => void;
}

const REACTION_LIST: ReactionEmoji[] = ['😂', '🔥', '😭', '😱', '👏'];

const WILD_CHOICES: { color: CardColor; label: string; bg: string; ring: string }[] = [
  { color: 'red', label: 'Red', bg: 'bg-rose-600 hover:bg-rose-500', ring: 'border-rose-300' },
  { color: 'blue', label: 'Blue', bg: 'bg-sky-600 hover:bg-sky-500', ring: 'border-sky-300' },
  { color: 'green', label: 'Green', bg: 'bg-emerald-600 hover:bg-emerald-500', ring: 'border-emerald-300' },
  { color: 'yellow', label: 'Yellow', bg: 'bg-amber-400 hover:bg-amber-300 text-zinc-950', ring: 'border-amber-200' },
];

const COLOR_BADGE: Record<CardColor, { label: string; dot: string; darkText: string; lightText: string }> = {
  red: { label: 'Red', dot: 'bg-rose-500', darkText: 'text-rose-300', lightText: 'text-rose-700' },
  blue: { label: 'Blue', dot: 'bg-sky-500', darkText: 'text-sky-300', lightText: 'text-sky-700' },
  green: { label: 'Green', dot: 'bg-emerald-500', darkText: 'text-emerald-300', lightText: 'text-emerald-700' },
  yellow: { label: 'Yellow', dot: 'bg-amber-400', darkText: 'text-amber-300', lightText: 'text-amber-700' },
};

export const GameTable: React.FC<GameTableProps> = ({
  gameState,
  myPlayerId,
  myHand,
  reactions,
  isHost,
  isReconnecting,
  theme,
  muted,
  onCycleTheme,
  onToggleMute,
  onPlayCard,
  onPlayMultiCards,
  onChooseFirstWildColor,
  onDrawCard,
  onPassTurn,
  onCallUno,
  onCatchUno,
  onInvalidTap,
  onSendReaction,
  onPlayAgain,
  onReturnToLobby,
  onRequestLeave,
}) => {
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);

  const t = THEME_TOKENS[theme];
  const myPlayer = gameState.players.find((p) => p.id === myPlayerId) || null;
  const currentTurnPlayer = gameState.players[gameState.currentPlayerIndex] || null;
  const isMyTurn = Boolean(
    currentTurnPlayer && currentTurnPlayer.id === myPlayerId && !myPlayer?.isFinished
  );
  const isDrawLocked =
    isMyTurn &&
    gameState.phase === 'playing' &&
    !gameState.awaitingFirstWildColor &&
    gameState.pendingDrawCount === 0 &&
    gameState.hasDrawnThisTurn;

  const needFirstWildPick =
    gameState.phase === 'playing' && gameState.awaitingFirstWildColor && isMyTurn;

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

    const valid = isCardPlayable(
      card,
      gameState.topDiscard,
      gameState.activeColor,
      gameState.pendingDrawCount,
      gameState.pendingDrawType,
      gameState.rules,
      gameState.awaitingFirstWildColor
    );

    if (!valid) {
      triggerShake(card.id);
      onInvalidTap("Doesn't match! Pick another card or draw.");
      return;
    }

    if (card.color === 'wild') {
      setPendingWildCard(card);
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

    const valid = isCardPlayable(
      card,
      gameState.topDiscard,
      gameState.activeColor,
      gameState.pendingDrawCount,
      gameState.pendingDrawType,
      gameState.rules,
      gameState.awaitingFirstWildColor
    );

    if (!valid) {
      triggerShake(card.id);
      onInvalidTap("Doesn't match! Pick another card or draw.");
      return true;
    }

    const matchingCount = myHand.filter(
      (c) => c.color === card.color && c.value === card.value
    ).length;

    if (!isNumberCard(card)) {
      if (matchingCount >= 2) {
        onInvalidTap('Only normal number cards (0–9) can be multi-dropped!');
        return true;
      }
      return false;
    }

    if (matchingCount < 2) {
      return false;
    }

    onPlayMultiCards(card.id);
    return true;
  };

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

  const activeColorMeta = COLOR_BADGE[gameState.activeColor];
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

  const canCallUno =
    gameState.phase === 'playing' &&
    isMyTurn &&
    !gameState.awaitingFirstWildColor &&
    !myPlayer?.isFinished &&
    myHand.length === 2 &&
    !myPlayer?.calledUno;

  const hasCatchablePlayer =
    gameState.phase === 'playing' &&
    gameState.players.some(
      (p) => !p.isFinished && p.id !== myPlayerId && p.unoVulnerable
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
    <div
      data-theme={theme}
      className="h-[100dvh] w-full table-felt flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Top Header + Compact Multi-Row Players Grid */}
      <header className={`shrink-0 ${t.headerBar} z-20`}>
        {/* Compact Utility Row */}
        <div className="max-w-6xl mx-auto px-3 pt-2 pb-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRequestLeave}
            className={`min-h-[38px] px-2.5 rounded-xl ${t.iconBtn} text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer`}
            aria-label="Leave match"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 text-xs min-w-0">
            <span className={`font-mono-num ${t.mutedText} truncate`}>
              PIN {gameState.roomPin}
            </span>
            <span className={t.mutedText} aria-hidden="true">·</span>
            <motion.span
              key={gameState.direction}
              initial={{ scale: 0.85, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={`font-semibold ${t.headingText} flex items-center gap-1 shrink-0`}
            >
              <span className="text-base leading-none text-[#F59E0B]">
                {gameState.direction === 1 ? '↻' : '↺'}
              </span>
              <span className="hidden xs:inline sm:inline">
                {gameState.direction === 1 ? 'Clockwise' : 'Counter'}
              </span>
            </motion.span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeSwitchButton theme={theme} onCycleTheme={onCycleTheme} compact />
            <button
              type="button"
              onClick={onToggleMute}
              className={`min-h-[38px] min-w-[38px] rounded-xl ${t.iconBtn} flex items-center justify-center transition-colors cursor-pointer`}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            >
              {muted ? (
                <VolumeX className={`w-4 h-4 ${t.mutedText}`} />
              ) : (
                <Volume2 className="w-4 h-4 text-[#F59E0B]" />
              )}
            </button>
          </div>
        </div>

        {/* Reconnecting Banner */}
        {isReconnecting && (
          <div
            className={`border-t px-3 py-1 text-center text-xs font-semibold ${
              t.isLight
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
            }`}
          >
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
                    ? t.playerPillTurn
                    : p.isFinished
                      ? t.playerPillFinished
                      : t.playerPillIdle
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
                      className={isTurn ? 'ring-2 ring-amber-400' : 'ring-1 ring-current/15'}
                    />
                    {!p.connected && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                        <WifiOff className="w-2 h-2 text-[#F59E0B]" />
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
                      p.finishRank === 1
                        ? t.isLight
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : t.isLight
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {formatOrdinalRank(p.finishRank)}
                    {p.finishRank === 1 ? ' 🏆' : ''}
                  </span>
                ) : (
                  <span
                    className={`shrink-0 font-mono-num font-bold text-[11px] px-1.5 py-0.5 rounded-md ${
                      isTurn && gameState.pendingDrawCount > 0
                        ? t.isLight
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-rose-500/20 text-rose-300'
                        : t.playerCountIdle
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
          <div className="flex items-center gap-2 font-semibold">
            <span className={`w-3.5 h-3.5 rounded-full border border-white/90 shadow ${activeColorMeta.dot}`} />
            <span className={t.isLight ? activeColorMeta.lightText : activeColorMeta.darkText}>
              Color: {activeColorMeta.label}
            </span>
          </div>

          {gameState.pendingDrawCount > 0 && (
            <>
              <span className={t.mutedText} aria-hidden="true">·</span>
              <span
                className={`font-mono-num font-extrabold px-2.5 py-0.5 rounded-lg border ${
                  t.isLight
                    ? 'text-rose-700 bg-rose-100 border-rose-300'
                    : 'text-rose-300 bg-rose-950/65 border-rose-500/45'
                }`}
              >
                Stack +{gameState.pendingDrawCount}
              </span>
            </>
          )}

          <span className={t.mutedText} aria-hidden="true">·</span>
          <span className={isMyTurn ? `font-bold ${t.accentText}` : t.bodyText}>
            {isMyTurn
              ? gameState.pendingDrawCount > 0
                ? gameState.rules.stackDrawCards
                  ? `Your Turn · Stack or Draw +${gameState.pendingDrawCount}`
                  : `Your Turn · Draw +${gameState.pendingDrawCount}`
                : 'Your Turn'
              : `Turn: ${currentTurnPlayer?.name || '...'}`}
          </span>
        </div>

        {/* Draw Pile + Discard Pile */}
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          {/* Draw Pile (Strict 1-card voluntary draw limit per turn) */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              <div
                className={`absolute top-1.5 left-1.5 w-[84px] h-[124px] sm:w-28 sm:h-40 rounded-xl border pointer-events-none ${t.drawStackBack}`}
              />
              <div className={`relative rounded-xl transition-opacity ${isDrawLocked ? 'opacity-55' : ''}`}>
                <UnoCardView
                  faceDown
                  size="lg"
                  onClick={
                    isMyTurn &&
                    gameState.phase === 'playing' &&
                    !gameState.awaitingFirstWildColor &&
                    !isDrawLocked
                      ? onDrawCard
                      : undefined
                  }
                />
                {isDrawLocked && (
                  <div className="absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center pointer-events-none">
                    <span className="px-2 py-1 rounded-lg bg-zinc-900/90 border border-white/25 text-[10px] font-bold text-white flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#F59E0B]" />
                      <span>Drawn</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
            <span className={`text-[11px] font-mono-num ${t.mutedText}`}>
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
                  <UnoCardView card={gameState.prevDiscard} size="lg" />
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
                      size="lg"
                      activeWildColor={gameState.activeColor}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <span className={`text-[11px] font-mono-num ${t.mutedText}`}>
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
              className={`min-h-[44px] px-5 rounded-xl ${t.primaryBtn} font-display text-sm flex items-center gap-2 cursor-pointer`}
            >
              <SkipForward className="w-4 h-4" />
              <span>Pass Turn</span>
            </button>
          </div>
        )}

        {/* UNO / Catch Notification Banner with Player Avatar OR Standard Last Action */}
        {(() => {
          const noticePlayer = gameState.lastNoticePlayerId
            ? gameState.players.find((pl) => pl.id === gameState.lastNoticePlayerId) || null
            : null;
          if (noticePlayer && gameState.lastNoticeKind) {
            const isCatch = gameState.lastNoticeKind === 'catch';
            return (
              <div
                className={`mt-3 px-3 py-1.5 rounded-2xl border flex items-center gap-2 text-xs font-semibold max-w-md ${
                  isCatch
                    ? t.isLight
                      ? 'bg-rose-100 border-rose-300 text-rose-900'
                      : 'bg-rose-950/75 border-rose-500/50 text-rose-200'
                    : t.isLight
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-amber-950/65 border-amber-400/50 text-amber-200'
                }`}
              >
                <PlayerAvatar avatarId={noticePlayer.avatarId} size="xs" />
                <span className="leading-snug">{gameState.lastActionText}</span>
              </div>
            );
          }
          return (
            <p className={`mt-3 text-xs ${t.bodyText} text-center max-w-md px-2 leading-snug`}>
              {gameState.lastActionText}
            </p>
          );
        })()}
      </main>

      {/* Bottom Zone: Reaction & Static UNO!/CAUGHT! Bar + Equal-Appearance Hand */}
      <footer className={`shrink-0 ${t.footerBar} pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}>
        {/* Action & Emoji Reaction Bar */}
        <div className="max-w-5xl mx-auto px-3 pb-2 flex flex-wrap items-center justify-between gap-2">
          {/* Quick 1-Tap Reactions */}
          <div className="flex items-center gap-1">
            {REACTION_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSendReaction(emoji)}
                className={`min-h-[38px] min-w-[38px] rounded-xl ${t.iconBtn} active:scale-90 text-lg flex items-center justify-center transition-transform cursor-pointer`}
                aria-label={`React ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Always-Visible UNO! (Strict Disabled, Zero Hints) & CAUGHT! (Red Alert on Vulnerable) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCallUno}
              disabled={!canCallUno}
              className={`min-h-[40px] px-3.5 rounded-xl ${t.unoNeutralBtn} font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-default`}
            >
              <Megaphone className={`w-3.5 h-3.5 ${t.unoNeutralIcon}`} />
              <span>UNO!</span>
            </button>

            <button
              type="button"
              onClick={onCatchUno}
              disabled={!hasCatchablePlayer}
              className={`min-h-[40px] px-3.5 rounded-xl border font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                hasCatchablePlayer
                  ? 'bg-red-600 text-white border-red-400 shadow-lg shadow-red-600/50 animate-pulse hover:bg-red-500 cursor-pointer'
                  : `${t.caughtIdleBtn} cursor-default`
              }`}
            >
              <AlertTriangle
                className={`w-3.5 h-3.5 ${hasCatchablePlayer ? 'text-white' : t.caughtIdleIcon}`}
              />
              <span>CAUGHT!</span>
            </button>
          </div>
        </div>

        {/* Zero-Scroll Multi-Row Equal-Appearance Hand OR Finished Spectator Banner */}
        {myPlayer?.isFinished && gameState.phase === 'playing' ? (
          <div className="px-4 py-5 text-center">
            <p className={`font-display font-bold text-sm sm:text-base ${t.accentText}`}>
              🏆 You finished {formatOrdinalRank(myPlayer.finishRank ?? 1)}! Watching remaining players...
            </p>
          </div>
        ) : (
          <div className="w-full px-1.5 sm:px-4 pt-1.5 pb-1">
            <div className={`flex flex-wrap justify-center items-end mx-auto max-w-4xl ${handContainerGap}`}>
              {myHand.map((card) => (
                <div key={card.id} className={handCardWrapperClass}>
                  <UnoCardView
                    card={card}
                    size={handCardSize}
                    shaking={shakingCardId === card.id}
                    onClick={() => handleCardTap(card)}
                    onLongPress={() => handleCardLongPress(card)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </footer>

      {/* 4-Color Wild Picker Modal */}
      {(pendingWildCard || needFirstWildPick) && (
        <div className={`fixed inset-0 z-50 ${t.modalBackdrop} flex items-center justify-center p-4`}>
          <div className={`w-full max-w-xs ${t.modalCard} rounded-3xl p-5 text-center`}>
            <h3 className={`font-display font-extrabold text-xl ${t.headingText}`}>
              {needFirstWildPick ? 'Choose Starting Color' : 'Pick Wild Color'}
            </h3>
            <p className={`mt-1 text-xs ${t.mutedText}`}>
              Tap a color to continue play
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {WILD_CHOICES.map((choice) => (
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
                className={`mt-4 w-full min-h-[42px] rounded-xl ${t.neutralBtn} text-xs font-semibold cursor-pointer`}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Final Match Standings Leaderboard Modal */}
      {gameState.phase === 'finished' && (
        <div className={`fixed inset-0 z-50 ${t.modalBackdrop} flex items-center justify-center p-4`}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`w-full max-w-md ${t.modalCard} border-amber-400/50 rounded-3xl p-6 text-center`}
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mb-3">
              <Trophy className="w-8 h-8 text-[#F59E0B]" />
            </div>
            <h2 className={`font-display font-black text-2xl sm:text-3xl ${t.headingText}`}>
              Final Match Standings
            </h2>
            <p className={`mt-1 text-xs ${t.mutedText}`}>
              {winnerPlayer
                ? winnerPlayer.id === myPlayerId
                  ? 'You finished 1st! Great round!'
                  : `${winnerPlayer.name} took 1st Place!`
                : gameState.lastActionText}
            </p>

            {/* Full Leaderboard: 1st through Last Loser */}
            <div className={`mt-5 max-h-64 overflow-y-auto ${t.subPanel} rounded-2xl divide-y divide-current/10 text-left`}>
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
                          ? t.isLight
                            ? 'bg-rose-50'
                            : 'bg-rose-950/25'
                          : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono-num font-bold text-xs w-10 shrink-0 ${
                          isFirst
                            ? t.isLight
                              ? 'text-amber-700'
                              : 'text-amber-300'
                            : isLoser
                              ? t.isLight
                                ? 'text-rose-700'
                                : 'text-rose-300'
                              : t.isLight
                                ? 'text-emerald-700'
                                : 'text-emerald-300'
                        }`}
                      >
                        {formatOrdinalRank(rank)}
                        {isFirst ? ' 🏆' : ''}
                      </span>
                      <PlayerAvatar avatarId={p.avatarId} size="xs" />
                      <span className={`font-semibold ${t.headingText} truncate`}>
                        {p.name}
                        {p.id === myPlayerId ? ' (You)' : ''}
                      </span>
                    </div>
                    <span
                      className={`font-mono-num text-xs shrink-0 ${
                        isFirst
                          ? t.isLight
                            ? 'text-amber-700 font-bold'
                            : 'text-amber-300 font-bold'
                          : isLoser
                            ? t.isLight
                              ? 'text-rose-700 font-semibold'
                              : 'text-rose-300 font-semibold'
                            : t.bodyText
                      }`}
                    >
                      {isLoser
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
                  className={`min-h-[48px] rounded-2xl ${t.neutralBtn} font-semibold text-sm transition-colors cursor-pointer`}
                >
                  Lobby
                </button>
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className={`min-h-[48px] rounded-2xl ${t.primaryBtn} font-display text-sm flex items-center justify-center gap-1.5 cursor-pointer`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              </div>
            ) : (
              <p className={`mt-5 text-xs ${t.mutedText}`}>
                Waiting for Host to deal the next round...
              </p>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
