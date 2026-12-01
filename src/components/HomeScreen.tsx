import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  Globe,
  Plus,
  LogIn,
  Volume2,
  VolumeX,
  RotateCcw,
  Copy,
  Check,
  Smartphone,
  X,
  Shuffle,
  Pencil,
} from 'lucide-react';
import type { ConnectionMode } from '../types/uno';
import type { ActiveRoomSession } from '../utils/storage';
import type { SessionStatus } from '../hooks/useUnoSession';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AVATAR_CATALOG, type AvatarId } from '../data/avatars';
import { cryptoRandomInt } from '../utils/unoEngine';
import { UnoCardView } from './UnoCardView';
import { PlayerAvatar } from './PlayerAvatar';
import { SpiralLogo } from './SpiralLogo';

interface HomeScreenProps {
  playerName: string;
  onChangeName: (name: string) => void;
  avatarId: AvatarId;
  onChangeAvatar: (avatarId: AvatarId) => void;
  mode: ConnectionMode;
  onChangeMode: (mode: ConnectionMode) => void;
  status: SessionStatus;
  errorMsg: string | null;
  savedRoom: ActiveRoomSession | null;
  offlineGuestAnswer: string;
  muted: boolean;
  onToggleMute: () => void;
  onCreateTable: () => void;
  onJoinLan: (pin: string) => void;
  onJoinOnline: (code: string) => void;
  onJoinOfflineOffer: (offerToken: string) => void;
  onRejoinSaved: () => void;
  onDismissSaved: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  playerName,
  onChangeName,
  avatarId,
  onChangeAvatar,
  mode,
  onChangeMode,
  status,
  errorMsg,
  savedRoom,
  offlineGuestAnswer,
  muted,
  onToggleMute,
  onCreateTable,
  onJoinLan,
  onJoinOnline,
  onJoinOfflineOffer,
  onRejoinSaved,
  onDismissSaved,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [onlineCodeInput, setOnlineCodeInput] = useState('');
  const [tablePassInput, setTablePassInput] = useState('');
  const [copiedReply, setCopiedReply] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const isBusy = status === 'creating' || status === 'connecting';

  const handleCopyReply = async () => {
    if (!offlineGuestAnswer) return;
    try {
      await navigator.clipboard.writeText(offlineGuestAnswer);
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleInstallAppClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowInstallGuide(true);
  };

  const handleRandomAvatar = () => {
    const others = AVATAR_CATALOG.filter((a) => a.id !== avatarId);
    const picked = others[cryptoRandomInt(others.length)] || AVATAR_CATALOG[0];
    onChangeAvatar(picked.id);
  };

  return (
    <div className="min-h-[100dvh] table-felt flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-8">
      {/* Compact Header with clean "letsplayuno" typographic wordmark */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4">
        <a
          href="/"
          className="inline-flex items-baseline font-display text-2xl sm:text-[26px] tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none"
        >
          <span className="font-extrabold text-white">letsplay</span>
          <span className="relative font-black bg-gradient-to-r from-[#EF4444] via-[#F59E0B] to-[#10B981] bg-clip-text text-transparent">
            uno
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#EF4444] via-[#F59E0B] to-[#10B981] opacity-90"
            />
          </span>
        </a>

        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-zinc-900/85 border border-zinc-800/90 text-zinc-200 hover:bg-zinc-800 flex items-center gap-2 text-xs font-medium transition-colors shrink-0 backdrop-blur-md"
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-zinc-400" /> : <Volume2 className="w-4 h-4 text-[#F59E0B]" />}
          <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound On'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-5xl mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero / Tabletop Preview */}
        <section className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="mb-3 flex items-center justify-center lg:justify-start">
            <SpiralLogo size={42} className="drop-shadow-[0_0_16px_rgba(245,158,11,0.22)]" />
          </div>

          <div className="flex items-center justify-center lg:justify-start -space-x-5 mb-6 pt-1">
            <div className="-rotate-12 transform">
              <UnoCardView card={{ id: 'h1', color: 'red', value: '7' }} size="sm" />
            </div>
            <div className="-translate-y-2 z-10">
              <UnoCardView card={{ id: 'h2', color: 'wild', value: 'wild4' }} size="sm" />
            </div>
            <div className="rotate-12 transform">
              <UnoCardView card={{ id: 'h3', color: 'blue', value: 'reverse' }} size="sm" />
            </div>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight text-balance leading-[1.08]">
            Play UNO together on one Wi-Fi.
          </h1>

          <p className="mt-3 text-sm sm:text-base text-zinc-300 max-w-md leading-relaxed">
            Gather your squad on one Wi-Fi, hotspot, or online room, shuffle the deck, and drop +4s together—no sign-ups, just pure UNO.
          </p>

          <p className="mt-4 text-xs text-zinc-400">
            2–12+ Players • +2/+4 Stacking • Real UNO! &amp; Caught! Rules
          </p>

          {/* Reconnect Banner if previous session saved */}
          {savedRoom && (
            <div className="mt-5 w-full max-w-md bg-zinc-900/85 border border-[#F59E0B]/40 backdrop-blur-md rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="text-left min-w-0">
                <p className="text-xs font-semibold text-amber-300">
                  Previous table found · {savedRoom.mode === 'online' ? `Code ${savedRoom.pin}` : `PIN ${savedRoom.pin}`}
                </p>
                <p className="text-xs text-zinc-400 truncate">
                  {savedRoom.isHost ? 'Restore hosted match' : 'Rejoin to recover your hand'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onRejoinSaved}
                  className="min-h-[40px] px-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Rejoin
                </button>
                <button
                  type="button"
                  onClick={onDismissSaved}
                  className="min-h-[40px] px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Install App Card (automatically hidden when already installed / standalone) */}
          {!isInstalled && (
            <div className="mt-6 w-full max-w-md bg-zinc-900/85 border border-zinc-800/90 backdrop-blur-md rounded-2xl p-4 text-left flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm text-white">
                  Install App
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Add letsplayuno to your home screen for full-screen play
                </p>
              </div>

              <button
                type="button"
                onClick={handleInstallAppClick}
                className="min-h-[44px] px-4 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Install App</span>
              </button>
            </div>
          )}
        </section>

        {/* Right Interactive Setup Card */}
        <section className="lg:col-span-7 w-full max-w-lg mx-auto lg:max-w-none bg-zinc-900/85 border border-zinc-800/90 backdrop-blur-md rounded-3xl p-5 sm:p-7 shadow-2xl">
          {/* Editable Display Name + Unique SVG Avatar Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="home-player-name"
                className="block text-xs font-semibold text-zinc-300"
              >
                Your Display Name
              </label>
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                className="text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
              >
                {avatarPickerOpen ? 'Done' : 'Change Avatar'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                aria-label="Choose your avatar"
                className="w-12 h-12 rounded-full ring-2 ring-yellow-400/70 relative cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 transition-transform active:scale-95"
              >
                <PlayerAvatar avatarId={avatarId} size="lg" />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-zinc-950 border border-yellow-400/80 text-yellow-300 flex items-center justify-center shadow">
                  <Pencil className="w-2.5 h-2.5" />
                </span>
              </button>
              <input
                id="home-player-name"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Enter your name"
                className="w-full min-h-[48px] px-4 rounded-2xl bg-zinc-800/90 border border-zinc-700/80 text-white placeholder-zinc-500 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              />
            </div>

            {/* Compact Inline 16-Avatar Picker Grid */}
            {avatarPickerOpen && (
              <div className="mt-3 p-3.5 rounded-2xl bg-zinc-800/85 border border-zinc-700/80">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-zinc-300">
                    Pick your mascot
                  </span>
                  <button
                    type="button"
                    onClick={handleRandomAvatar}
                    className="min-h-[32px] px-2.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Randomize</span>
                  </button>
                </div>
                <div className="grid grid-cols-8 gap-2">
                  {AVATAR_CATALOG.map((av) => {
                    const selected = av.id === avatarId;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => onChangeAvatar(av.id)}
                        title={av.label}
                        aria-label={`Select ${av.label} avatar`}
                        aria-pressed={selected}
                        className={`aspect-square rounded-full flex items-center justify-center p-0.5 transition-transform active:scale-90 cursor-pointer ${
                          selected
                            ? 'ring-2 ring-yellow-400 scale-105'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        <PlayerAvatar avatarId={av.id} size="sm" className="w-full h-full" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Connection Mode Selector (Strict equal-width 3-column grid, mobile-safe) */}
          <div className="mt-5">
            <span className="block text-xs font-semibold text-zinc-300 mb-2">
              Connection Mode
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-800/90 rounded-2xl border border-zinc-700/70 overflow-hidden">
              <button
                type="button"
                onClick={() => onChangeMode('lan')}
                className={`w-full min-w-0 min-h-[44px] px-2 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap text-center truncate ${
                  mode === 'lan'
                    ? 'bg-zinc-950 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Wifi className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
                <span className="truncate">Quick PIN</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('offline')}
                className={`w-full min-w-0 min-h-[44px] px-2 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap text-center truncate ${
                  mode === 'offline'
                    ? 'bg-zinc-950 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#F59E0B]" />
                <span className="truncate">Offline</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('online')}
                className={`w-full min-w-0 min-h-[44px] px-2 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap text-center truncate ${
                  mode === 'online'
                    ? 'bg-zinc-950 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0 text-[#3B82F6]" />
                <span className="truncate">Online</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              {mode === 'lan'
                ? "Host a table to get a 4-digit Room PIN, or enter a friend's PIN to jump straight into the match."
                : mode === 'online'
                  ? 'Play smooth online matches with friends anywhere on mobile data or Wi-Fi.'
                  : 'Playing with zero mobile data? Share the Table Pass code with friends on the same hotspot to deal cards.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-2xl bg-red-950/60 border border-[#EF4444]/40 px-4 py-3 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Create Table CTA */}
          <div className="mt-5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onCreateTable}
              className="w-full min-h-[50px] px-5 rounded-2xl bg-[#F59E0B] hover:bg-amber-400 active:scale-[0.99] disabled:opacity-60 text-zinc-950 font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>
                {mode === 'online'
                  ? status === 'creating'
                    ? 'Creating Online Room...'
                    : 'Create Online Room (Host)'
                  : status === 'creating'
                    ? 'Creating Table...'
                    : 'Create Table (Host)'}
              </span>
            </button>
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-800" />
            <span className="text-xs font-medium text-zinc-500">or join a friend&apos;s table</span>
            <div className="h-px flex-1 bg-zinc-800" />
          </div>

          {/* Join Table Controls */}
          {mode === 'lan' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onJoinLan(pinInput);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-digit PIN"
                aria-label="4-digit Room PIN"
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-zinc-800/90 border border-zinc-700/80 text-white font-mono-num text-center text-lg tracking-[0.25em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
              <button
                type="submit"
                disabled={isBusy || pinInput.length !== 4}
                className="min-h-[48px] px-6 rounded-2xl bg-[#3B82F6] hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{status === 'connecting' ? 'Joining...' : 'Join Table'}</span>
              </button>
            </form>
          ) : mode === 'online' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onJoinOnline(onlineCodeInput);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={onlineCodeInput}
                onChange={(e) => setOnlineCodeInput(e.target.value.replace(/\D/g, '').slice(0, 5))}
                placeholder="Enter 5-digit Online Code"
                aria-label="5-digit Online Room Code"
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-zinc-800/90 border border-zinc-700/80 text-white font-mono-num text-center text-lg tracking-[0.22em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
              <button
                type="submit"
                disabled={isBusy || onlineCodeInput.length !== 5}
                className="min-h-[48px] px-6 rounded-2xl bg-[#3B82F6] hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{status === 'connecting' ? 'Joining...' : 'Join Online Room'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {!offlineGuestAnswer ? (
                <>
                  <input
                    type="text"
                    value={tablePassInput}
                    onChange={(e) => setTablePassInput(e.target.value)}
                    placeholder="Paste Table Pass code..."
                    aria-label="Table Pass code"
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-zinc-800/90 border border-zinc-700/80 text-white text-xs font-mono-num placeholder:font-sans placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                  />
                  <button
                    type="button"
                    disabled={!tablePassInput.trim() || isBusy}
                    onClick={() => onJoinOfflineOffer(tablePassInput)}
                    className="w-full min-h-[46px] px-5 rounded-2xl bg-[#3B82F6] hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Join with Table Pass</span>
                  </button>
                </>
              ) : (
                <div className="rounded-2xl bg-zinc-800/90 border border-zinc-700 p-4 space-y-3 text-center">
                  <p className="text-xs font-semibold text-amber-300">
                    Step 2: Copy &amp; send this Reply Pass back to the Host
                  </p>
                  <textarea
                    readOnly
                    rows={3}
                    value={offlineGuestAnswer}
                    onClick={(e) => e.currentTarget.select()}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-[11px] font-mono-num text-zinc-200 resize-none focus:outline-none"
                    aria-label="Generated Reply Pass code"
                  />
                  <button
                    type="button"
                    onClick={handleCopyReply}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {copiedReply ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedReply ? 'Reply Pass Copied!' : 'Copy Reply Pass'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="w-full max-w-5xl mx-auto text-center py-2">
        <p className="text-xs text-zinc-500">Designed &amp; developed by Anurag jadoun</p>
      </footer>

      {/* Install Guidance Modal */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg text-white">
                {isIOS ? 'Install on iPhone / iPad' : 'Install letsplayuno'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <p className="text-xs text-zinc-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Tap <strong>Add</strong> to install <strong>letsplayuno</strong>.
              </p>
            ) : (
              <p className="text-xs text-zinc-300 leading-relaxed">
                Open your browser menu (<strong>⋮</strong> in Chrome or Edge) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong> to install <strong>letsplayuno</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
