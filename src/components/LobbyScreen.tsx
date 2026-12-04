import React, { useState } from 'react';
import {
  Crown,
  Copy,
  Check,
  Play,
  LogOut,
  UserX,
  Plus,
  Layers,
  Repeat,
  Volume2,
  VolumeX,
  BookOpen,
  Timer,
  ArrowLeftRight,
  MessageCircle,
} from 'lucide-react';
import type { HouseRules, PublicGameState } from '../types/uno';
import type { OfflinePendingSlot } from '../hooks/useUnoSession';
import { PlayerAvatar } from './PlayerAvatar';
import { RulesModal } from './RulesModal';

interface LobbyScreenProps {
  gameState: PublicGameState;
  myPlayerId: string | null;
  playerName: string;
  isHost: boolean;
  muted: boolean;
  offlineSlot: OfflinePendingSlot | null;
  onToggleMute: () => void;
  onChangeName: (name: string) => void;
  onUpdateRules: (patch: Partial<HouseRules>) => void;
  onKickPlayer: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onCreateOfflineOffer: () => void;
  onAcceptOfflineAnswer: (answer: string) => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  gameState,
  myPlayerId,
  playerName,
  isHost,
  muted,
  offlineSlot,
  onToggleMute,
  onChangeName,
  onUpdateRules,
  onKickPlayer,
  onStartGame,
  onLeave,
  onCreateOfflineOffer,
  onAcceptOfflineAnswer,
}) => {
  const [copiedPin, setCopiedPin] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOffer, setCopiedOffer] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [showRules, setShowRules] = useState(false);

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${gameState.roomPin}`
      : '';

  const handleCopyPin = async () => {
    try {
      await navigator.clipboard.writeText(gameState.roomPin);
      setCopiedPin(true);
      window.setTimeout(() => setCopiedPin(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl || gameState.roomPin);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyOffer = async () => {
    if (!offlineSlot?.offerToken) return;
    try {
      await navigator.clipboard.writeText(offlineSlot.offerToken);
      setCopiedOffer(true);
      window.setTimeout(() => setCopiedOffer(false), 2000);
    } catch {
      // ignore
    }
  };

  const isFlipMode = gameState.rules.gameMode === 'flip';
  const isNoMercyMode = gameState.rules.gameMode === 'no_mercy';
  const totalCards = gameState.deckCount * (isNoMercyMode ? 168 : isFlipMode ? 112 : 108);
  const canStart = isHost && gameState.players.length >= 2;
  const isOnline = gameState.mode === 'online';

  return (
    <div className="min-h-[100dvh] table-felt flex flex-col px-4 py-4 sm:px-8 sm:py-6">
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 pb-4 border-b border-red-500/20">
        <button
          type="button"
          onClick={onLeave}
          className="min-h-[44px] px-3.5 rounded-xl bg-[#1E090F] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-rose-300/70" />
          <span>Leave</span>
        </button>

        <div className="text-center min-w-0">
          <p className="text-xs text-rose-200/60">
            {isOnline
              ? 'Online Room'
              : gameState.mode === 'lan'
                ? 'Fast LAN Table'
                : 'Pure Offline Hotspot'}
          </p>
          <p className="font-mono-num font-bold text-base sm:text-lg text-[#FBBF24] tracking-wider truncate">
            PIN {gameState.roomPin}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#1E090F] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            aria-label="View game rules"
          >
            <BookOpen className="w-4 h-4 text-[#FBBF24]" />
            <span>Rules</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E090F] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-300/70" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#FBBF24]" />
            )}
          </button>
        </div>
      </header>

      {/* Main Lobby Grid */}
      <main className="w-full max-w-5xl mx-auto flex-1 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Invite / Pairing + Editable Name */}
        <div className="lg:col-span-5 space-y-5">
          {/* Invite Card (LAN PIN, Online 8-digit PIN, or Offline Hotspot Pairing) */}
          {gameState.mode === 'lan' || isOnline ? (
            <section className="bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-3xl p-5 text-center">
              <p className="text-xs font-medium text-rose-200/70">
                {isOnline ? '8-Digit Online PIN' : 'Room PIN'}
              </p>
              <div
                className={`mt-1.5 font-mono-num font-black ${
                  isOnline
                    ? 'text-3xl sm:text-4xl tracking-[0.14em]'
                    : 'text-5xl tracking-[0.2em]'
                } text-[#FBBF24]`}
              >
                {gameState.roomPin}
              </div>
              <p className="mt-2 text-xs text-rose-200/70">
                {isOnline
                  ? 'Friends anywhere enter this 8-digit Online PIN to join'
                  : 'Friends on the same Wi-Fi or Hotspot enter this 4-digit PIN to join'}
              </p>

              <div className={`mt-4 grid ${isOnline ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                {isOnline && (
                  <button
                    type="button"
                    onClick={handleCopyPin}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-bold border-b-4 border-red-950 shadow-lg shadow-red-600/30 active:border-b-0 active:translate-y-0.5 text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    {copiedPin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPin ? 'PIN Copied!' : 'Copy PIN'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
                </button>
              </div>
            </section>
          ) : (
            isHost && (
              <section className="bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-base text-white">
                      Offline Hotspot Pairing
                    </h2>
                    <p className="text-xs text-rose-200/70">
                      Pair each friend directly without internet
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCreateOfflineOffer}
                    className="min-h-[42px] px-3.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-bold text-xs border-b-4 border-red-950 active:border-b-0 active:translate-y-0.5 shadow-md shadow-red-600/30 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Player</span>
                  </button>
                </div>

                {offlineSlot && offlineSlot.status !== 'connected' && (
                  <div className="rounded-2xl bg-[#100407]/80 border border-red-500/20 p-4 space-y-3">
                    {offlineSlot.status === 'gathering' ? (
                      <p className="text-xs text-rose-100 text-center py-4">
                        Creating Table Pass...
                      </p>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-[#FBBF24]">
                          1. Copy &amp; send this Table Pass code to your friend
                        </p>
                        <textarea
                          readOnly
                          rows={3}
                          value={offlineSlot.offerToken}
                          onClick={(e) => e.currentTarget.select()}
                          className="w-full p-2.5 rounded-xl bg-[#0C0305] border border-red-500/30 text-white text-[11px] font-mono-num resize-none focus:outline-none focus:border-red-500"
                          aria-label="Table Pass code"
                        />
                        <button
                          type="button"
                          onClick={handleCopyOffer}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all"
                        >
                          {copiedOffer ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                          <span>{copiedOffer ? 'Table Pass Copied!' : 'Copy Table Pass'}</span>
                        </button>

                        <div className="pt-2 border-t border-red-500/20 space-y-2">
                          <p className="text-xs font-semibold text-sky-400">
                            2. Paste friend&apos;s Reply Pass code
                          </p>
                          <input
                            type="text"
                            value={answerInput}
                            onChange={(e) => setAnswerInput(e.target.value)}
                            placeholder="Paste Reply Pass code..."
                            aria-label="Friend Reply Pass code"
                            className="w-full min-h-[42px] px-3 rounded-xl bg-[#0C0305] border border-red-500/30 text-white placeholder-rose-300/40 text-xs font-mono-num placeholder:font-sans focus:outline-none focus:border-red-500"
                          />
                          <button
                            type="button"
                            disabled={!answerInput.trim()}
                            onClick={() => {
                              onAcceptOfflineAnswer(answerInput);
                              setAnswerInput('');
                            }}
                            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-bold text-xs border-b-4 border-red-950 active:border-b-0 active:translate-y-0.5 shadow-md shadow-red-600/30 disabled:opacity-50 transition-all cursor-pointer"
                          >
                            Connect Player
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </section>
            )
          )}

          {/* Editable Name in Lobby */}
          <section className="bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-3xl p-5">
            <label htmlFor="lobby-name" className="block text-xs font-semibold text-rose-100 mb-2">
              Edit Your Name
            </label>
            <input
              id="lobby-name"
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Your display name"
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#100407] border border-red-500/30 text-white placeholder-rose-300/40 text-sm font-medium focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
            />
          </section>
        </div>

        {/* Right Column: Live Roster & House Rules */}
        <div className="lg:col-span-7 space-y-5">
          {/* Live Roster */}
          <section className="bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-3xl p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="font-display font-bold text-lg text-white">
                Players at Table ({gameState.players.length})
              </h2>
              <span className="text-xs text-rose-200/70 tabular-nums">
                {gameState.deckCount} {gameState.deckCount === 1 ? 'Deck' : 'Decks'} · {totalCards} Cards
              </span>
            </div>

            <div className="divide-y divide-red-500/15">
              {gameState.players.map((p) => {
                const isMe = p.id === myPlayerId;
                return (
                  <div
                    key={p.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar avatarId={p.avatarId} size="md" className="ring-2 ring-red-500/50" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-sm text-white truncate">
                            {p.name}
                          </span>
                          {p.isHost && (
                            <Crown
                              className="w-4 h-4 text-[#FBBF24] shrink-0"
                              aria-label="Host"
                            />
                          )}
                        </div>
                        <p className="text-xs text-rose-200/60">
                          {p.isHost ? 'Host' : 'Player'}
                          {isMe ? ' · You' : ''}
                          {!p.connected ? ' · Reconnecting' : ''}
                        </p>
                      </div>
                    </div>

                    {isHost && !p.isHost && (
                      <button
                        type="button"
                        onClick={() => onKickPlayer(p.id)}
                        className="min-h-[40px] px-3 rounded-xl bg-[#240C12] hover:bg-rose-950/70 border border-red-500/35 text-rose-300 hover:text-rose-100 text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                        aria-label={`Kick ${p.name}`}
                      >
                        <UserX className="w-3.5 h-3.5" />
                        <span>Kick</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Host House Rules */}
          <section className="bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-white">House Rules</h2>
              {!isHost && (
                <span className="text-xs text-rose-200/60">Controlled by Host</span>
              )}
            </div>

            {/* Game Mode Selector: Normal UNO vs UNO Flip vs No Mercy */}
            <div className="flex flex-col gap-3 py-1">
              <div className="flex items-start gap-3">
                <Repeat className="w-4 h-4 text-[#FBBF24] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">Game Mode</p>
                  <p className="text-xs text-rose-200/70">
                    {isNoMercyMode
                      ? '168-card deck, +2/+4/+6/+10 stacking, 25-card KO & Draw Until Playable'
                      : isFlipMode
                        ? 'Dual-sided Light & Dark deck with Flip cards'
                        : 'Classic 108-card multiplayer rules'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#100407] border border-red-500/20 rounded-xl w-full">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateRules({ gameMode: 'normal' })}
                  className={`w-full min-w-0 min-h-[38px] px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap text-center ${
                    gameState.rules.gameMode === 'normal'
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                      : 'text-rose-300/70 hover:text-white'
                  } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  Normal UNO
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateRules({ gameMode: 'flip' })}
                  className={`w-full min-w-0 min-h-[38px] px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap text-center ${
                    isFlipMode
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                      : 'text-rose-300/70 hover:text-white'
                  } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  UNO Flip
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateRules({ gameMode: 'no_mercy' })}
                  className={`w-full min-w-0 min-h-[38px] px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap text-center ${
                    isNoMercyMode
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                      : 'text-rose-300/70 hover:text-white'
                  } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  No Mercy
                </button>
              </div>
            </div>

            {/* Conditional 0 & 7 Swap Rules Toggle (ONLY visible in No Mercy) */}
            {isNoMercyMode && (
              <div className="flex items-center justify-between gap-4 py-1 border-t border-red-500/15 pt-3">
                <div className="flex items-start gap-3">
                  <ArrowLeftRight className="w-4 h-4 text-[#FBBF24] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">0 &amp; 7 Swap Rules</p>
                    <p className="text-xs text-rose-200/70">
                      Play 0 to rotate all hands · Play 7 to swap hands with any opponent
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() =>
                    onUpdateRules({
                      zeroSevenSwapEnabled: !gameState.rules.zeroSevenSwapEnabled,
                    })
                  }
                  aria-pressed={Boolean(gameState.rules.zeroSevenSwapEnabled)}
                  className={`min-h-[40px] min-w-[64px] px-3 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                    gameState.rules.zeroSevenSwapEnabled
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                      : 'bg-[#240C12] border border-red-500/30 text-rose-300/60'
                  } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
                >
                  {gameState.rules.zeroSevenSwapEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            )}

            {/* 10s Turn Timer Toggle */}
            <div className="flex items-center justify-between gap-4 py-1 border-t border-red-500/15 pt-3">
              <div className="flex items-start gap-3">
                <Timer className="w-4 h-4 text-[#FBBF24] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">10s Turn Timer</p>
                  <p className="text-xs text-rose-200/70">
                    Auto-skip turn if no card is played within 10 seconds
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!isHost}
                onClick={() =>
                  onUpdateRules({ turnTimerEnabled: !gameState.rules.turnTimerEnabled })
                }
                aria-pressed={Boolean(gameState.rules.turnTimerEnabled)}
                className={`min-h-[40px] min-w-[64px] px-3 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  gameState.rules.turnTimerEnabled
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                    : 'bg-[#240C12] border border-red-500/30 text-rose-300/60'
                } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
              >
                {gameState.rules.turnTimerEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* In-Game Chat Toggle */}
            {(() => {
              const isChatOn = gameState.rules.chatEnabled !== false;
              return (
                <div className="flex items-center justify-between gap-4 py-1 border-t border-red-500/15 pt-3">
                  <div className="flex items-start gap-3">
                    <MessageCircle className="w-4 h-4 text-[#FBBF24] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-white">In-Game Chat</p>
                      <p className="text-xs text-rose-200/70">
                        Allow public &amp; private 1-on-1 chat during the match
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateRules({ chatEnabled: !isChatOn })}
                    aria-pressed={isChatOn}
                    className={`min-h-[40px] min-w-[64px] px-3 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                      isChatOn
                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                        : 'bg-[#240C12] border border-red-500/30 text-rose-300/60'
                    } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
                  >
                    {isChatOn ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            })()}

            {/* Stacking Toggle */}
            <div className="flex items-center justify-between gap-4 py-1 border-t border-red-500/15 pt-3">
              <div className="flex items-start gap-3">
                <Layers className="w-4 h-4 text-[#FBBF24] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    {isNoMercyMode
                      ? 'Stacking (+2 ≤ +4 ≤ +6 ≤ +10)'
                      : isFlipMode
                        ? 'Stacking (+1, Wild +2, +5)'
                        : 'Stacking (+2 on +2, +4 on +4)'}
                  </p>
                  <p className="text-xs text-rose-200/70">
                    {isNoMercyMode
                      ? 'Stack any equal or higher draw card (+2, +4, Wild +6, Wild +10)'
                      : 'Pass the penalty to the next player by stacking matching draw cards'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!isHost}
                onClick={() =>
                  onUpdateRules({ stackDrawCards: !gameState.rules.stackDrawCards })
                }
                aria-pressed={gameState.rules.stackDrawCards}
                className={`min-h-[40px] min-w-[64px] px-3 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  gameState.rules.stackDrawCards
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                    : 'bg-[#240C12] border border-red-500/30 text-rose-300/60'
                } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
              >
                {gameState.rules.stackDrawCards ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Draw Limit Info */}
            <div className="flex items-center justify-between gap-4 py-1 border-t border-red-500/15 pt-3">
              <div>
                <p className="text-sm font-semibold text-white">Draw Limit</p>
                <p className="text-xs text-rose-200/70">
                  {isNoMercyMode
                    ? 'Draw cards 1-by-1 until you draw a playable card (or hit 25 cards)'
                    : 'Draw 1 card per turn, then play a valid card or tap Pass Turn'}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#100407]/80 border border-red-500/20 text-xs font-semibold text-rose-100 shrink-0">
                {isNoMercyMode ? 'Until Playable' : '1 Card'}
              </span>
            </div>

            {/* Starting Cards Selector */}
            <div className="flex items-center justify-between gap-4 border-t border-red-500/15 pt-3">
              <div>
                <p className="text-sm font-semibold text-white">Starting Cards</p>
                <p className="text-xs text-rose-200/70">Cards dealt to each player</p>
              </div>
              <div className="flex items-center gap-1.5 p-1 bg-[#100407] border border-red-500/20 rounded-xl">
                {([5, 7, 10] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateRules({ startingCards: count })}
                    className={`min-h-[36px] min-w-[42px] px-2.5 rounded-lg font-mono-num text-xs font-bold transition-colors ${
                      gameState.rules.startingCards === count
                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                        : 'text-rose-300/70 hover:text-white'
                    } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Start Match CTA */}
          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartGame}
              className={`w-full min-h-[54px] px-6 rounded-2xl ${
                canStart
                  ? 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-display font-extrabold text-base border-b-4 border-red-950 active:border-b-0 active:translate-y-0.5 shadow-xl shadow-red-600/40 cursor-pointer'
                  : 'bg-[#16080C]/80 border border-red-500/20 text-rose-200/50 font-display font-bold text-sm cursor-default'
              } flex items-center justify-center gap-2 transition-all`}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {canStart
                  ? `Deal ${gameState.rules.startingCards} Cards & Start Match`
                  : 'Waiting for at least 2 players...'}
              </span>
            </button>
          ) : (
            <div className="w-full min-h-[54px] px-6 rounded-2xl bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 text-rose-100 text-sm font-medium flex items-center justify-center">
              Waiting for Host to start the match...
            </div>
          )}
        </div>
      </main>

      {/* Dedicated letsplayuno Rules Modal */}
      <RulesModal
        isOpen={showRules}
        onClose={() => setShowRules(false)}
        initialTab={gameState.rules.gameMode}
      />
    </div>
  );
};
