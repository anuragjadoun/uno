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
  UnoCard,
} from '../types/uno';
import { formatOrdinalRank, isCardPlayable, isNumberCard } from '../utils/unoEngine';
import { UnoCardView, type UnoCardSize } from './UnoCardView';
import { PlayerAvatar } from './PlayerAvatar';

interface GameTableProps {
  gameState: PublicGameState;
  myPlayerId: string | null;
  myHand: UnoCard[];
  reactions: ActiveReaction[];
  isHost: boolean;
  isReconnecting: boolean;
  muted: boolean;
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
  { color: 'red', label: 'Red', bg: 'bg-red-600 hover:bg-red-500', ring: 'border-red-300' },
  { color: 'blue', label: 'Blue', bg: 'bg-blue-600 hover:bg-blue-500', ring: 'border-blue-300' },
  { color: 'green', label: 'Green', bg: 'bg-emerald-600 hover:bg-emerald-500', ring: 'border-emerald-300' },
  { color: 'yellow', label: 'Yellow', bg: 'bg-amber-400 hover:bg-amber-300 text-slate-950', ring: 'border-amber-200' },
];

const COLOR_BADGE: Record<CardColor, { label: string; dot: string; text: string }> = {
  red: { label: 'Red', dot: 'bg-red-500', text: 'text-red-300' },
  blue: { label: 'Blue', dot: 'bg-blue-500', text: 'text-blue-300' },
  green: { label: 'Green', dot: 'bg-emerald-500', text: 'text-emerald-300' },
  yellow: { label: 'Yellow', dot: 'bg-amber-400', text: 'text-amber-300' },
};

export const GameTable: React.FC<GameTableProps> = ({
  gameState,
  myPlayerId,
  myHand,
  reactions,
  isHost,
  isReconnecting,
  muted,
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
    <div className="h-[100dvh] w-full table-felt flex flex-col justify-between overflow-hidden select-none">
      {/* Top Header + Compact Multi-Row Players Grid */}
      <header className="shrink-0 bg-zinc-950/75 border-b border-zinc-800/90 backdrop-blur-md z-20">
        {/* Compact Utility Row */}
        <div className="max-w-6xl mx-auto px-3 pt-2 pb-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRequestLeave}
            className="min-h-[38px] px-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            aria-label="Leave match"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono-num text-zinc-400">
              {gameState.mode === 'online' ? `Code ${gameState.roomPin}` : `PIN ${gameState.roomPin}`}
            </span>
            <span className="text-zinc-600" aria-hidden="true">·</span>
            <motion.span
              key={gameState.direction}
              initial={{ scale: 0.85, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="font-semibold text-zinc-200 flex items-center gap-1"
            >
              <span className="text-base leading-none text-[#F59E0B]">
                {gameState.direction === 1 ? '↻' : '↺'}
              </span>
              <span>{gameState.direction === 1 ? 'Clockwise' : 'Counter'}</span>
            </motion.span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-900/90 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 flex items-center justify-center transition-colors"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-zinc-400" /> : <Volume2 className="w-4 h-4 text-[#F59E0B]" />}
          </button>
        </div>

        {/* Reconnecting Banner */}
        {isReconnecting && (
          <div className="bg-amber-500/15 border-t border-amber-400/30 px-3 py-1 text-center text-xs font-semibold text-amber-300">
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
                    ? 'bg-zinc-800/95 border-[#F59E0B] ring-1 ring-[#F59E0B]/70 shadow-md'
                    : p.isFinished
                      ? 'bg-emerald-950/35 border-[#10B981]/40 opacity-85'
                      : 'bg-zinc-900/80 border-zinc-800/90'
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
                      className={isTurn ? 'ring-2 ring-[#F59E0B]' : 'ring-1 ring-white/15'}
                    />
                    {!p.connected && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                        <WifiOff className="w-2 h-2 text-[#F59E0B]" />
                      </span>
                    )}
                  </div>

                  <span className="font-semibold text-white truncate leading-tight">
                    {p.name}
                    {isMe ? '★' : ''}
                  </span>
                </div>

                {p.isFinished && p.finishRank ? (
                  <span
                    className={`shrink-0 font-mono-num font-bold text-[10px] px-1.5 py-0.5 rounded-md ${
                      p.finishRank === 1
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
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
                        ? 'bg-red-500/20 text-red-300'
                        : 'bg-zinc-800 text-zinc-200'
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
            <span className={`w-3.5 h-3.5 rounded-full border border-white/80 shadow ${activeColorMeta.dot}`} />
            <span className={activeColorMeta.text}>Color: {activeColorMeta.label}</span>
          </div>

          {gameState.pendingDrawCount > 0 && (
            <>
              <span className="text-zinc-600" aria-hidden="true">·</span>
              <span className="font-mono-num font-extrabold text-red-400 bg-red-950/60 border border-[#EF4444]/40 px-2.5 py-0.5 rounded-lg">
                Stack +{gameState.pendingDrawCount}
              </span>
            </>
          )}

          <span className="text-zinc-600" aria-hidden="true">·</span>
          <span className={isMyTurn ? 'font-bold text-amber-300' : 'text-zinc-300'}>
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
              <div className="absolute top-1.5 left-1.5 w-[84px] h-[124px] sm:w-28 sm:h-40 rounded-2xl bg-zinc-900 border border-zinc-700 pointer-events-none" />
              <div className={`relative rounded-2xl transition-opacity ${isDrawLocked ? 'opacity-55' : ''}`}>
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
                  <div className="absolute inset-0 rounded-2xl bg-zinc-950/55 flex items-center justify-center pointer-events-none">
                    <span className="px-2 py-1 rounded-lg bg-zinc-900/90 border border-zinc-600 text-[10px] font-bold text-zinc-200 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#F59E0B]" />
                      <span>Drawn</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
            <span className="text-[11px] font-mono-num text-zinc-400">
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
            <span className="text-[11px] font-mono-num text-zinc-400">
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
              className="min-h-[42px] px-5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 active:scale-95 text-zinc-950 font-display font-extrabold text-sm flex items-center gap-2 shadow-lg transition-all cursor-pointer"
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
                    ? 'bg-red-950/75 border-red-500/50 text-red-200'
                    : 'bg-amber-950/65 border-amber-400/50 text-amber-200'
                }`}
              >
                <PlayerAvatar avatarId={noticePlayer.avatarId} size="xs" />
                <span className="leading-snug">{gameState.lastActionText}</span>
              </div>
            );
          }
          return (
            <p className="mt-3 text-xs text-zinc-300 text-center max-w-md px-2 leading-snug">
              {gameState.lastActionText}
            </p>
          );
        })()}
      </main>

      {/* Bottom Zone: Reaction & Static UNO!/CAUGHT! Bar + Equal-Appearance Hand */}
      <footer className="shrink-0 bg-zinc-950/80 border-t border-zinc-800/90 backdrop-blur-md pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {/* Action & Emoji Reaction Bar */}
        <div className="max-w-5xl mx-auto px-3 pb-2 flex flex-wrap items-center justify-between gap-2">
          {/* Quick 1-Tap Reactions */}
          <div className="flex items-center gap-1">
            {REACTION_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSendReaction(emoji)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-900/90 border border-zinc-800 hover:bg-zinc-800 active:scale-90 text-lg flex items-center justify-center transition-transform cursor-pointer"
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
              className="min-h-[40px] px-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:hover:bg-zinc-900 border border-zinc-800 text-zinc-100 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-default"
            >
              <Megaphone className="w-3.5 h-3.5 text-zinc-300" />
              <span>UNO!</span>
            </button>

            <button
              type="button"
              onClick={onCatchUno}
              disabled={!hasCatchablePlayer}
              className={`min-h-[40px] px-3.5 rounded-xl border font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                hasCatchablePlayer
                  ? 'bg-red-600 text-white border-red-400 shadow-lg shadow-red-600/50 animate-pulse hover:bg-red-500 cursor-pointer'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-100 cursor-default'
              }`}
            >
              <AlertTriangle
                className={`w-3.5 h-3.5 ${hasCatchablePlayer ? 'text-white' : 'text-zinc-300'}`}
              />
              <span>CAUGHT!</span>
            </button>
          </div>
        </div>

        {/* Zero-Scroll Multi-Row Equal-Appearance Hand OR Finished Spectator Banner */}
        {myPlayer?.isFinished && gameState.phase === 'playing' ? (
          <div className="px-4 py-5 text-center">
            <p className="font-display font-bold text-sm sm:text-base text-amber-300">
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
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl text-center">
            <h3 className="font-display font-extrabold text-xl text-white">
              {needFirstWildPick ? 'Choose Starting Color' : 'Pick Wild Color'}
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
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
                className="mt-4 w-full min-h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Final Match Standings Leaderboard Modal */}
      {gameState.phase === 'finished' && (
        <div className="fixed inset-0 z-50 bg-zinc-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-zinc-900 border border-[#F59E0B]/50 rounded-3xl p-6 shadow-2xl text-center"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mb-3">
              <Trophy className="w-8 h-8 text-[#F59E0B]" />
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-white">
              Final Match Standings
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {winnerPlayer
                ? winnerPlayer.id === myPlayerId
                  ? 'You finished 1st! Great round!'
                  : `${winnerPlayer.name} took 1st Place!`
                : gameState.lastActionText}
            </p>

            {/* Full Leaderboard: 1st through Last Loser */}
            <div className="mt-5 max-h-64 overflow-y-auto bg-zinc-800/70 border border-zinc-700/70 rounded-2xl divide-y divide-zinc-700/60 text-left">
              {rankedPlayers.map((p, idx) => {
                const rank = p.finishRank ?? idx + 1;
                const isFirst = rank === 1;
                const isLoser = idx === rankedPlayers.length - 1 && rankedPlayers.length > 1;
                return (
                  <div
                    key={p.id}
                    className={`px-4 py-2.5 flex items-center justify-between text-sm ${
                      isFirst ? 'bg-amber-400/10' : isLoser ? 'bg-red-950/20' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono-num font-bold text-xs w-10 shrink-0 ${
                          isFirst
                            ? 'text-amber-300'
                            : isLoser
                              ? 'text-red-300'
                              : 'text-emerald-300'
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
                          ? 'text-amber-300 font-bold'
                          : isLoser
                            ? 'text-red-300 font-semibold'
                            : 'text-zinc-300'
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
                  className="min-h-[48px] rounded-2xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Lobby
                </button>
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="min-h-[48px] rounded-2xl bg-[#F59E0B] hover:bg-amber-400 text-zinc-950 font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              </div>
            ) : (
              <p className="mt-5 text-xs text-zinc-400">
                Waiting for Host to deal the next round...
              </p>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
