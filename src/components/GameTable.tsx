import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import type {
  ActiveReaction,
  CardColor,
  PublicGameState,
  ReactionEmoji,
  UnoCard,
} from '../types/uno';
import { isCardPlayable } from '../utils/unoEngine';
import { UnoCardView } from './UnoCardView';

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
  onChooseFirstWildColor: (chosenColor: CardColor) => void;
  onDrawCard: () => void;
  onPassTurn: () => void;
  onCallUno: () => void;
  onCatchUno: (targetPlayerId: string) => void;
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
  onChooseFirstWildColor,
  onDrawCard,
  onPassTurn,
  onCallUno,
  onCatchUno,
  onSendReaction,
  onPlayAgain,
  onReturnToLobby,
  onRequestLeave,
}) => {
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);

  const currentTurnPlayer = gameState.players[gameState.currentPlayerIndex] || null;
  const isMyTurn = Boolean(currentTurnPlayer && currentTurnPlayer.id === myPlayerId);
  const myPlayer = gameState.players.find((p) => p.id === myPlayerId) || null;

  const needFirstWildPick =
    gameState.phase === 'playing' && gameState.awaitingFirstWildColor && isMyTurn;

  // Determine playability of each card in hand
  const playableIds = useMemo(() => {
    const set = new Set<string>();
    if (!isMyTurn || gameState.phase !== 'playing') return set;
    for (const card of myHand) {
      if (
        isCardPlayable(
          card,
          gameState.topDiscard,
          gameState.activeColor,
          gameState.pendingDrawCount,
          gameState.pendingDrawType,
          gameState.rules,
          gameState.awaitingFirstWildColor
        )
      ) {
        set.add(card.id);
      }
    }
    return set;
  }, [
    gameState.activeColor,
    gameState.awaitingFirstWildColor,
    gameState.pendingDrawCount,
    gameState.pendingDrawType,
    gameState.phase,
    gameState.rules,
    gameState.topDiscard,
    isMyTurn,
    myHand,
  ]);

  const hasAnyPlayable = playableIds.size > 0;
  const shouldHighlightDraw =
    isMyTurn && gameState.phase === 'playing' && !gameState.awaitingFirstWildColor && !hasAnyPlayable;

  // UNO! callout button visible when I have 1 card and haven't called UNO yet
  const showUnoButton =
    gameState.phase === 'playing' &&
    myPlayer &&
    myHand.length === 1 &&
    !myPlayer.saidUno;

  // CATCH! button visible to everyone else when a player forgot to call UNO before next player played/drew
  const catchablePlayer = gameState.catchablePlayerId
    ? gameState.players.find((p) => p.id === gameState.catchablePlayerId) || null
    : null;
  const showCatchButton =
    gameState.phase === 'playing' &&
    catchablePlayer &&
    catchablePlayer.id !== myPlayerId &&
    catchablePlayer.cardCount === 1 &&
    !catchablePlayer.saidUno;

  const handleCardTap = (card: UnoCard) => {
    if (!isMyTurn || !playableIds.has(card.id)) return;
    if (card.color === 'wild') {
      setPendingWildCard(card);
      return;
    }
    onPlayCard(card.id);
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
  const winnerPlayer = gameState.winnerId
    ? gameState.players.find((p) => p.id === gameState.winnerId) || null
    : null;

  // Dynamic card overlap so 15+ cards still fan cleanly on mobile without clipping
  const handOverlapClass =
    myHand.length >= 11
      ? '-ml-7 first:ml-0'
      : myHand.length >= 7
        ? '-ml-4 first:ml-0'
        : '-ml-1.5 first:ml-0';

  return (
    <div className="h-[100dvh] w-full table-felt flex flex-col justify-between overflow-hidden select-none">
      {/* Top Header + Horizontal Players Strip */}
      <header className="shrink-0 bg-slate-950/60 border-b border-slate-800/80 backdrop-blur-md z-20">
        {/* Compact Utility Row */}
        <div className="max-w-6xl mx-auto px-3 pt-2 pb-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRequestLeave}
            className="min-h-[38px] px-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            aria-label="Leave match"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>

          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono-num text-slate-400">PIN {gameState.roomPin}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <motion.span
              key={gameState.direction}
              initial={{ scale: 0.85, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="font-semibold text-slate-200 flex items-center gap-1"
            >
              <span className="text-base leading-none text-amber-400">
                {gameState.direction === 1 ? '↻' : '↺'}
              </span>
              <span>{gameState.direction === 1 ? 'Clockwise' : 'Counter'}</span>
            </motion.span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
          </button>
        </div>

        {/* Reconnecting Banner */}
        {isReconnecting && (
          <div className="bg-amber-500/15 border-t border-amber-400/30 px-3 py-1 text-center text-xs font-semibold text-amber-300">
            Reconnecting to Host over LAN...
          </div>
        )}

        {/* Horizontal Players Strip */}
        <div className="max-w-6xl mx-auto px-3 pb-2.5 pt-1 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          {gameState.players.map((p, idx) => {
            const isTurn = idx === gameState.currentPlayerIndex && gameState.phase === 'playing';
            const isMe = p.id === myPlayerId;
            const playerReactions = reactions.filter((r) => r.playerId === p.id);

            return (
              <div
                key={p.id}
                className={`relative shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-2xl border transition-all ${
                  isTurn
                    ? 'bg-slate-800/95 border-amber-400 ring-2 ring-amber-400/50 shadow-lg'
                    : 'bg-slate-900/70 border-slate-800'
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

                <div
                  style={{ backgroundColor: p.avatarColor }}
                  className="w-8 h-8 rounded-xl text-white font-display font-bold text-sm flex items-center justify-center shrink-0 relative"
                >
                  {p.name.trim()[0]?.toUpperCase() || 'P'}
                  {!p.connected && (
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-950 border border-slate-700 flex items-center justify-center">
                      <WifiOff className="w-2.5 h-2.5 text-amber-400" />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white max-w-[78px] truncate leading-tight">
                    {p.name}
                    {isMe ? ' (You)' : ''}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] leading-tight mt-0.5">
                    <span className="font-mono-num font-bold text-slate-300">
                      {p.cardCount} {p.cardCount === 1 ? 'card' : 'cards'}
                    </span>
                    {p.cardCount === 1 && p.saidUno && (
                      <span className="font-display font-black text-amber-400">UNO!</span>
                    )}
                    {isTurn && gameState.pendingDrawCount > 0 && (
                      <span className="font-mono-num font-bold text-red-400">
                        +{gameState.pendingDrawCount}
                      </span>
                    )}
                  </div>
                </div>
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
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-num font-extrabold text-red-400 bg-red-950/60 border border-red-500/40 px-2.5 py-0.5 rounded-lg">
                Stack +{gameState.pendingDrawCount}
              </span>
            </>
          )}

          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className={isMyTurn ? 'font-bold text-amber-300' : 'text-slate-300'}>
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
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {/* Deck depth layer */}
              <div className="absolute top-1.5 left-1.5 w-24 h-36 sm:w-28 sm:h-40 rounded-2xl bg-slate-900 border border-slate-700 pointer-events-none" />
              <div
                className={`relative rounded-2xl transition-transform ${
                  shouldHighlightDraw ? 'ring-4 ring-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.45)] scale-[1.03]' : ''
                }`}
              >
                <UnoCardView
                  faceDown
                  size="lg"
                  onClick={
                    isMyTurn && gameState.phase === 'playing' && !gameState.awaitingFirstWildColor
                      ? onDrawCard
                      : undefined
                  }
                />
              </div>
            </div>
            <span className="text-[11px] font-mono-num text-slate-400">
              {gameState.pendingDrawCount > 0 && isMyTurn
                ? `Tap to Draw +${gameState.pendingDrawCount}`
                : `Draw (${gameState.drawPileCount})`}
            </span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative w-24 h-36 sm:w-28 sm:h-40 flex items-center justify-center">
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
            <span className="text-[11px] font-mono-num text-slate-400">
              Discard ({gameState.discardCount})
            </span>
          </div>
        </div>

        {/* Last Action Log */}
        <p className="mt-3 sm:mt-4 text-xs text-slate-300 text-center max-w-md truncate px-2">
          {gameState.lastActionText}
        </p>
      </main>

      {/* Bottom Zone: Reaction & Callout Bar + Smart Playable Hand */}
      <footer className="shrink-0 bg-slate-950/75 border-t border-slate-800/80 backdrop-blur-md pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {/* Action & Emoji Reaction Bar */}
        <div className="max-w-5xl mx-auto px-3 pb-2 flex items-center justify-between gap-2">
          {/* Quick 1-Tap Reactions */}
          <div className="flex items-center gap-1">
            {REACTION_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onSendReaction(emoji)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-800/80 hover:bg-slate-700 active:scale-90 text-lg flex items-center justify-center transition-transform cursor-pointer"
                aria-label={`React ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Contextual Callout / Pass Buttons */}
          <div className="flex items-center gap-2">
            {isMyTurn && gameState.hasDrawnThisTurn && !gameState.rules.drawUntilPlayable && (
              <button
                type="button"
                onClick={onPassTurn}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                Pass Turn
              </button>
            )}

            {showUnoButton && (
              <motion.button
                type="button"
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ repeat: Infinity, duration: 0.9 }}
                onClick={onCallUno}
                className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-black text-sm flex items-center gap-1.5 shadow-[0_0_20px_rgba(251,191,36,0.65)] whitespace-nowrap cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
                <span>UNO!</span>
              </motion.button>
            )}

            {showCatchButton && catchablePlayer && (
              <motion.button
                type="button"
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ repeat: Infinity, duration: 0.85 }}
                onClick={() => onCatchUno(catchablePlayer.id)}
                className="min-h-[42px] px-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-display font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-[0_0_18px_rgba(220,38,38,0.6)] whitespace-nowrap cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>CATCH {catchablePlayer.name}!</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Scrollable / Fanned Smart Hand */}
        <div className="w-full overflow-x-auto no-scrollbar px-4 pt-4 pb-1">
          <div className="flex items-end justify-start sm:justify-center min-w-max mx-auto">
            {myHand.map((card) => {
              const playable = playableIds.has(card.id);
              const dimmed = isMyTurn && !playable;
              return (
                <div key={card.id} className={`${handOverlapClass} transition-all duration-150`}>
                  <UnoCardView
                    card={card}
                    size="md"
                    playable={playable}
                    dimmed={dimmed}
                    onClick={playable ? () => handleCardTap(card) : undefined}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </footer>

      {/* 4-Color Wild Picker Modal */}
      {(pendingWildCard || needFirstWildPick) && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl text-center">
            <h3 className="font-display font-extrabold text-xl text-white">
              {needFirstWildPick ? 'Choose Starting Color' : 'Pick Wild Color'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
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
                className="mt-4 w-full min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {gameState.phase === 'finished' && winnerPlayer && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-slate-900 border border-amber-400/50 rounded-3xl p-6 shadow-2xl text-center"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center mb-3">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-white">
              {winnerPlayer.id === myPlayerId ? 'You Won!' : `${winnerPlayer.name} Wins!`}
            </h2>
            <p className="mt-1 text-xs text-slate-400">{gameState.lastActionText}</p>

            {/* Final Card Counts */}
            <div className="mt-5 bg-slate-800/70 border border-slate-700/70 rounded-2xl divide-y divide-slate-700/60 text-left">
              {[...gameState.players]
                .sort((a, b) => a.cardCount - b.cardCount)
                .map((p) => (
                  <div key={p.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        style={{ backgroundColor: p.avatarColor }}
                        className="w-6 h-6 rounded-lg text-white font-display font-bold text-xs flex items-center justify-center shrink-0"
                      >
                        {p.name[0]?.toUpperCase()}
                      </span>
                      <span className="font-semibold text-white truncate">{p.name}</span>
                    </div>
                    <span className="font-mono-num text-xs text-slate-300 shrink-0">
                      {p.cardCount === 0 ? 'Winner' : `${p.cardCount} left`}
                    </span>
                  </div>
                ))}
            </div>

            {isHost ? (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="min-h-[48px] rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Lobby
                </button>
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="min-h-[48px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              </div>
            ) : (
              <p className="mt-5 text-xs text-slate-400">
                Waiting for Host to deal the next round...
              </p>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
