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
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { HouseRules, PublicGameState, TableTheme } from '../types/uno';
import type { OfflinePendingSlot } from '../hooks/useUnoSession';
import { THEME_TOKENS } from '../utils/theme';
import { PlayerAvatar } from './PlayerAvatar';
import { ThemeSwitchButton } from './ThemeSwitchButton';

interface LobbyScreenProps {
  gameState: PublicGameState;
  myPlayerId: string | null;
  playerName: string;
  isHost: boolean;
  theme: TableTheme;
  muted: boolean;
  offlineSlot: OfflinePendingSlot | null;
  onCycleTheme: () => void;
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
  theme,
  muted,
  offlineSlot,
  onCycleTheme,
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

  const t = THEME_TOKENS[theme];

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

  const totalCards = gameState.deckCount * 108;
  const canStart = isHost && gameState.players.length >= 2;
  const isOnline = gameState.mode === 'online';

  return (
    <div
      data-theme={theme}
      className="min-h-[100dvh] table-felt flex flex-col px-4 py-4 sm:px-8 sm:py-6"
    >
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3 pb-4 border-b border-current/10">
        <button
          type="button"
          onClick={onLeave}
          className={`min-h-[44px] px-3.5 rounded-xl ${t.iconBtn} text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer`}
        >
          <LogOut className={`w-4 h-4 ${t.mutedText}`} />
          <span>Leave</span>
        </button>

        <div className="text-center min-w-0">
          <p className={`text-xs ${t.mutedText}`}>
            {isOnline
              ? 'Online Room'
              : gameState.mode === 'lan'
                ? 'Fast LAN Table'
                : 'Pure Offline Hotspot'}
          </p>
          <p className={`font-mono-num font-bold text-base sm:text-lg ${t.headingText} tracking-wider truncate`}>
            PIN {gameState.roomPin}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeSwitchButton theme={theme} onCycleTheme={onCycleTheme} />
          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[44px] min-w-[44px] rounded-xl ${t.iconBtn} flex items-center justify-center transition-colors cursor-pointer`}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? (
              <VolumeX className={`w-4 h-4 ${t.mutedText}`} />
            ) : (
              <Volume2 className="w-4 h-4 text-[#F59E0B]" />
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
            <section className={`${t.panel} rounded-3xl p-5 text-center`}>
              <p className={`text-xs font-medium ${t.mutedText}`}>
                {isOnline ? '8-Digit Online PIN' : 'Room PIN'}
              </p>
              <div
                className={`mt-1.5 font-mono-num font-black ${
                  isOnline
                    ? 'text-3xl sm:text-4xl tracking-[0.14em]'
                    : 'text-5xl tracking-[0.2em]'
                } text-[#F59E0B]`}
              >
                {gameState.roomPin}
              </div>
              <p className={`mt-2 text-xs ${t.mutedText}`}>
                {isOnline
                  ? 'Friends anywhere enter this 8-digit Online PIN to join'
                  : 'Friends on the same Wi-Fi or Hotspot enter this 4-digit PIN to join'}
              </p>

              <div className={`mt-4 grid ${isOnline ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                {isOnline && (
                  <button
                    type="button"
                    onClick={handleCopyPin}
                    className={`w-full min-h-[44px] px-3 rounded-xl ${t.primaryBtn} text-xs flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    {copiedPin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedPin ? 'PIN Copied!' : 'Copy PIN'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className={`w-full min-h-[44px] px-3 rounded-xl ${t.neutralBtn} text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer`}
                >
                  {copiedLink ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
                </button>
              </div>
            </section>
          ) : (
            isHost && (
              <section className={`${t.panel} rounded-3xl p-5 space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className={`font-display font-bold text-base ${t.headingText}`}>
                      Offline Hotspot Pairing
                    </h2>
                    <p className={`text-xs ${t.mutedText}`}>
                      Pair each friend directly without internet
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCreateOfflineOffer}
                    className={`min-h-[42px] px-3.5 rounded-xl ${t.primaryBtn} text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Player</span>
                  </button>
                </div>

                {offlineSlot && offlineSlot.status !== 'connected' && (
                  <div className={`rounded-2xl ${t.subPanel} p-4 space-y-3`}>
                    {offlineSlot.status === 'gathering' ? (
                      <p className={`text-xs ${t.bodyText} text-center py-4`}>
                        Creating Table Pass...
                      </p>
                    ) : (
                      <>
                        <p className={`text-xs font-semibold ${t.accentText}`}>
                          1. Copy &amp; send this Table Pass code to your friend
                        </p>
                        <textarea
                          readOnly
                          rows={3}
                          value={offlineSlot.offerToken}
                          onClick={(e) => e.currentTarget.select()}
                          className={`w-full p-2.5 rounded-xl ${t.input} text-[11px] font-mono-num resize-none`}
                          aria-label="Table Pass code"
                        />
                        <button
                          type="button"
                          onClick={handleCopyOffer}
                          className={`w-full min-h-[40px] px-3 rounded-xl ${t.neutralBtn} text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer`}
                        >
                          {copiedOffer ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                          <span>{copiedOffer ? 'Table Pass Copied!' : 'Copy Table Pass'}</span>
                        </button>

                        <div className="pt-2 border-t border-current/10 space-y-2">
                          <p className="text-xs font-semibold text-sky-400">
                            2. Paste friend&apos;s Reply Pass code
                          </p>
                          <input
                            type="text"
                            value={answerInput}
                            onChange={(e) => setAnswerInput(e.target.value)}
                            placeholder="Paste Reply Pass code..."
                            aria-label="Friend Reply Pass code"
                            className={`w-full min-h-[42px] px-3 rounded-xl ${t.input} text-xs font-mono-num placeholder:font-sans`}
                          />
                          <button
                            type="button"
                            disabled={!answerInput.trim()}
                            onClick={() => {
                              onAcceptOfflineAnswer(answerInput);
                              setAnswerInput('');
                            }}
                            className={`w-full min-h-[44px] rounded-xl ${t.secondaryBtn} disabled:opacity-50 text-xs cursor-pointer`}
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
          <section className={`${t.panel} rounded-3xl p-5`}>
            <label htmlFor="lobby-name" className={`block text-xs font-semibold ${t.bodyText} mb-2`}>
              Edit Your Name
            </label>
            <input
              id="lobby-name"
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Your display name"
              className={`w-full min-h-[44px] px-4 rounded-xl ${t.input} text-sm font-medium`}
            />
          </section>
        </div>

        {/* Right Column: Live Roster & House Rules */}
        <div className="lg:col-span-7 space-y-5">
          {/* Live Roster */}
          <section className={`${t.panel} rounded-3xl p-5`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className={`font-display font-bold text-lg ${t.headingText}`}>
                Players at Table ({gameState.players.length})
              </h2>
              <span className={`text-xs ${t.mutedText} tabular-nums`}>
                {gameState.deckCount} {gameState.deckCount === 1 ? 'Deck' : 'Decks'} · {totalCards} Cards
              </span>
            </div>

            <div className="divide-y divide-current/10">
              {gameState.players.map((p) => {
                const isMe = p.id === myPlayerId;
                return (
                  <div
                    key={p.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlayerAvatar avatarId={p.avatarId} size="md" className="ring-1 ring-white/20" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-semibold text-sm ${t.headingText} truncate`}>
                            {p.name}
                          </span>
                          {p.isHost && (
                            <Crown
                              className="w-4 h-4 text-[#F59E0B] shrink-0"
                              aria-label="Host"
                            />
                          )}
                        </div>
                        <p className={`text-xs ${t.mutedText}`}>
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
                        className={`min-h-[40px] px-3 rounded-xl ${t.neutralBtn} hover:border-rose-500/50 hover:text-rose-400 text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer`}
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
          <section className={`${t.panel} rounded-3xl p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h2 className={`font-display font-bold text-lg ${t.headingText}`}>House Rules</h2>
              {!isHost && (
                <span className={`text-xs ${t.mutedText}`}>Controlled by Host</span>
              )}
            </div>

            {/* Stacking Toggle */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-start gap-3">
                <Layers className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" />
                <div>
                  <p className={`text-sm font-semibold ${t.headingText}`}>
                    Stacking (+2 on +2, +4 on +4)
                  </p>
                  <p className={`text-xs ${t.mutedText}`}>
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
                    ? 'bg-[#10B981] text-zinc-950'
                    : t.toggleOff
                } ${!isHost ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
              >
                {gameState.rules.stackDrawCards ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Strict 1-Card Draw Rule Info */}
            <div className="flex items-center justify-between gap-4 py-1 border-t border-current/10 pt-3">
              <div>
                <p className={`text-sm font-semibold ${t.headingText}`}>Draw Limit</p>
                <p className={`text-xs ${t.mutedText}`}>
                  Draw 1 card per turn, then play a valid card or tap Pass Turn
                </p>
              </div>
              <span className={`px-2.5 py-1 rounded-lg ${t.subPanel} text-xs font-semibold ${t.bodyText} shrink-0`}>
                1 Card
              </span>
            </div>

            {/* Starting Cards Selector */}
            <div className="flex items-center justify-between gap-4 border-t border-current/10 pt-3">
              <div>
                <p className={`text-sm font-semibold ${t.headingText}`}>Starting Cards</p>
                <p className={`text-xs ${t.mutedText}`}>Cards dealt to each player</p>
              </div>
              <div className={`flex items-center gap-1.5 p-1 ${t.tabTrack} rounded-xl`}>
                {([5, 7, 10] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateRules({ startingCards: count })}
                    className={`min-h-[36px] min-w-[42px] px-2.5 rounded-lg font-mono-num text-xs font-bold transition-colors ${
                      gameState.rules.startingCards === count
                        ? 'bg-[#F59E0B] text-zinc-950'
                        : t.tabInactive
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
                  ? `${t.emeraldBtn} cursor-pointer`
                  : `${t.subPanel} ${t.mutedText} cursor-default`
              } font-display font-extrabold text-base flex items-center justify-center gap-2`}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {canStart
                  ? `Deal ${gameState.rules.startingCards} Cards & Start Match`
                  : 'Waiting for at least 2 players...'}
              </span>
            </button>
          ) : (
            <div className={`w-full min-h-[54px] px-6 rounded-2xl ${t.panel} ${t.bodyText} text-sm font-medium flex items-center justify-center`}>
              Waiting for Host to start the match...
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
