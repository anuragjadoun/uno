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
} from 'lucide-react';
import type { HouseRules, PublicGameState } from '../types/uno';
import type { OfflinePendingSlot } from '../hooks/useUnoSession';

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
  const [copiedOffer, setCopiedOffer] = useState(false);
  const [answerInput, setAnswerInput] = useState('');

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${gameState.roomPin}`
      : '';

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl || gameState.roomPin);
      setCopiedPin(true);
      window.setTimeout(() => setCopiedPin(false), 2000);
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

  const totalCards = gameState.deckCount * 108;
  const canStart = isHost && gameState.players.length >= 2;

  return (
    <div className="min-h-[100dvh] table-felt flex flex-col px-4 py-4 sm:px-8 sm:py-6">
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <button
          type="button"
          onClick={onLeave}
          className="min-h-[44px] px-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4 text-slate-400" />
          <span>Leave</span>
        </button>

        <div className="text-center">
          <p className="text-xs text-slate-400">
            {gameState.mode === 'lan' ? 'Fast LAN Table' : 'Pure Offline Hotspot'}
          </p>
          <p className="font-mono-num font-bold text-lg text-white tracking-wider">
            PIN {gameState.roomPin}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors"
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
        </button>
      </header>

      {/* Main Lobby Grid */}
      <main className="w-full max-w-5xl mx-auto flex-1 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Invite / Pairing + Editable Name + House Rules */}
        <div className="lg:col-span-5 space-y-5">
          {/* Invite Card (LAN PIN or Offline Hotspot Pairing) */}
          {gameState.mode === 'lan' ? (
            <section className="bg-slate-900/90 border border-slate-700/70 rounded-3xl p-5 text-center shadow-xl">
              <p className="text-xs font-medium text-slate-400">Room PIN</p>
              <div className="mt-1 font-mono-num font-black text-5xl text-amber-400 tracking-[0.2em]">
                {gameState.roomPin}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Friends on the same Wi-Fi or Hotspot enter this 4-digit PIN to join
              </p>

              <button
                type="button"
                onClick={handleCopyInvite}
                className="mt-4 w-full min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {copiedPin ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedPin ? 'Invite Link Copied!' : 'Copy Invite Link'}</span>
              </button>
            </section>
          ) : (
            isHost && (
              <section className="bg-slate-900/90 border border-slate-700/70 rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-bold text-base text-white">
                      Offline Hotspot Pairing
                    </h2>
                    <p className="text-xs text-slate-400">
                      Pair each friend directly without internet
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCreateOfflineOffer}
                    className="min-h-[42px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Player</span>
                  </button>
                </div>

                {offlineSlot && offlineSlot.status !== 'connected' && (
                  <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                    {offlineSlot.status === 'gathering' ? (
                      <p className="text-xs text-slate-300 text-center py-4">
                        Creating Table Pass...
                      </p>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-amber-300">
                          1. Copy &amp; send this Table Pass code to your friend
                        </p>
                        <textarea
                          readOnly
                          rows={3}
                          value={offlineSlot.offerToken}
                          onClick={(e) => e.currentTarget.select()}
                          className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-mono-num text-slate-200 resize-none focus:outline-none"
                          aria-label="Table Pass code"
                        />
                        <button
                          type="button"
                          onClick={handleCopyOffer}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold flex items-center justify-center gap-2"
                        >
                          {copiedOffer ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          <span>{copiedOffer ? 'Table Pass Copied!' : 'Copy Table Pass'}</span>
                        </button>

                        <div className="pt-2 border-t border-slate-700 space-y-2">
                          <p className="text-xs font-semibold text-blue-300">
                            2. Paste friend&apos;s Reply Pass code
                          </p>
                          <input
                            type="text"
                            value={answerInput}
                            onChange={(e) => setAnswerInput(e.target.value)}
                            placeholder="Paste Reply Pass code..."
                            aria-label="Friend Reply Pass code"
                            className="w-full min-h-[42px] px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono-num text-white placeholder:font-sans placeholder-slate-500"
                          />
                          <button
                            type="button"
                            disabled={!answerInput.trim()}
                            onClick={() => {
                              onAcceptOfflineAnswer(answerInput);
                              setAnswerInput('');
                            }}
                            className="w-full min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold"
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
          <section className="bg-slate-900/90 border border-slate-700/70 rounded-3xl p-5 shadow-xl">
            <label htmlFor="lobby-name" className="block text-xs font-semibold text-slate-300 mb-2">
              Edit Your Name
            </label>
            <input
              id="lobby-name"
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Your display name"
              className="w-full min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </section>
        </div>

        {/* Right Column: Live Roster & House Rules */}
        <div className="lg:col-span-7 space-y-5">
          {/* Live Roster */}
          <section className="bg-slate-900/90 border border-slate-700/70 rounded-3xl p-5 shadow-xl">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="font-display font-bold text-lg text-white">
                Players at Table ({gameState.players.length})
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {gameState.deckCount} {gameState.deckCount === 1 ? 'Deck' : 'Decks'} · {totalCards} Cards
              </span>
            </div>

            <div className="divide-y divide-slate-800/80">
              {gameState.players.map((p) => {
                const isMe = p.id === myPlayerId;
                return (
                  <div
                    key={p.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={{ backgroundColor: p.avatarColor }}
                        className="w-10 h-10 rounded-2xl text-white font-display font-bold text-base flex items-center justify-center shrink-0 shadow"
                      >
                        {p.name.trim()[0]?.toUpperCase() || 'P'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-sm text-white truncate">
                            {p.name}
                          </span>
                          {p.isHost && (
                            <Crown
                              className="w-4 h-4 text-amber-400 shrink-0"
                              aria-label="Host"
                            />
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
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
                        className="min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-red-950/70 border border-slate-700 hover:border-red-500/50 text-slate-300 hover:text-red-300 text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0"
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
          <section className="bg-slate-900/90 border border-slate-700/70 rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-white">House Rules</h2>
              {!isHost && (
                <span className="text-xs text-slate-400">Controlled by Host</span>
              )}
            </div>

            {/* Stacking Toggle */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-start gap-3">
                <Layers className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Stacking (+2 on +2, +4 on +4)
                  </p>
                  <p className="text-xs text-slate-400">
                    Pass the penalty to the next player by stacking matching draw cards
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
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
              >
                {gameState.rules.stackDrawCards ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Draw Until Playable Toggle */}
            <div className="flex items-center justify-between gap-4 py-1 border-t border-slate-800/80 pt-3">
              <div className="flex items-start gap-3">
                <Repeat className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">Draw Until Playable</p>
                  <p className="text-xs text-slate-400">
                    {gameState.rules.drawUntilPlayable
                      ? 'Keep drawing until you find a playable card'
                      : 'Draw 1 card and play if valid, otherwise pass'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!isHost}
                onClick={() =>
                  onUpdateRules({ drawUntilPlayable: !gameState.rules.drawUntilPlayable })
                }
                aria-pressed={gameState.rules.drawUntilPlayable}
                className={`min-h-[40px] min-w-[64px] px-3 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  gameState.rules.drawUntilPlayable
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
              >
                {gameState.rules.drawUntilPlayable ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Starting Cards Selector */}
            <div className="flex items-center justify-between gap-4 border-t border-slate-800/80 pt-3">
              <div>
                <p className="text-sm font-semibold text-white">Starting Cards</p>
                <p className="text-xs text-slate-400">Cards dealt to each player</p>
              </div>
              <div className="flex items-center gap-1.5 p-1 bg-slate-800 rounded-xl border border-slate-700">
                {([5, 7, 10] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateRules({ startingCards: count })}
                    className={`min-h-[36px] min-w-[42px] px-2.5 rounded-lg font-mono-num text-xs font-bold transition-colors ${
                      gameState.rules.startingCards === count
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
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
              className="w-full min-h-[54px] px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {canStart
                  ? `Deal ${gameState.rules.startingCards} Cards & Start Match`
                  : 'Waiting for at least 2 players...'}
              </span>
            </button>
          ) : (
            <div className="w-full min-h-[54px] px-6 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 text-sm font-medium flex items-center justify-center">
              Waiting for Host to start the match...
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
