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
  BookOpen,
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
import { RulesModal } from './RulesModal';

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
  const [showRules, setShowRules] = useState(false);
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
      {/* Compact Header: "letsplayuno" typographic wordmark + single Mute toggle */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
        <a
          href="/"
          className="inline-flex items-baseline font-display text-2xl sm:text-[26px] tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none"
        >
          <span className="font-extrabold text-white">letsplay</span>
          <span className="relative font-black bg-gradient-to-r from-red-500 via-amber-400 to-rose-400 bg-clip-text text-transparent">
            uno
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-rose-400 opacity-90"
            />
          </span>
        </a>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#1E090F] border border-red-500/30 text-rose-100 hover:bg-[#280D15] flex items-center gap-2 text-xs font-medium transition-colors shrink-0 cursor-pointer"
            aria-label="View game rules"
          >
            <BookOpen className="w-4 h-4 text-[#FBBF24]" />
            <span>Rules</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#1E090F] border border-red-500/30 text-rose-100 hover:bg-[#280D15] flex items-center gap-2 text-xs font-medium transition-colors shrink-0 cursor-pointer"
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-300/60" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#FBBF24]" />
            )}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound On'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-5xl mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero / Tabletop Preview */}
        <section className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="relative mb-3 flex items-center justify-center lg:justify-start">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-full bg-gradient-to-tr from-red-600/35 via-rose-500/25 to-amber-400/25 blur-xl pointer-events-none"
            />
            <SpiralLogo
              size={44}
              className="relative drop-shadow-[0_0_18px_rgba(239,68,68,0.35)]"
            />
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

          <p className="mt-3 text-sm sm:text-base text-rose-100/90 max-w-md leading-relaxed">
            Gather your squad on one Wi-Fi, hotspot, or online room, shuffle the deck, and drop +4s together—no sign-ups, just pure UNO.
          </p>

          <p className="mt-4 text-xs text-rose-200/60">
            2–12+ Players • +2/+4 Stacking • Real UNO! &amp; Caught! Rules
          </p>

          {/* Reconnect Banner if previous session saved */}
          {savedRoom && (
            <div className="mt-5 w-full max-w-md bg-gradient-to-b from-[#210A11] to-[#110408] border border-amber-400/45 border-t-amber-300/55 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-[0_12px_32px_rgba(0,0,0,0.72)]">
              <div className="text-left min-w-0">
                <p className="text-xs font-semibold text-[#FBBF24]">
                  Previous table found · {savedRoom.mode === 'online' ? `Online PIN ${savedRoom.pin}` : `PIN ${savedRoom.pin}`}
                </p>
                <p className="text-xs text-rose-200/70 truncate">
                  {savedRoom.isHost ? 'Restore hosted match' : 'Rejoin to recover your hand'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onRejoinSaved}
                  className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white border-b-4 border-red-950 shadow-lg shadow-red-600/30 active:border-b-0 active:translate-y-0.5 transition-all font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rejoin</span>
                </button>
                <button
                  type="button"
                  onClick={onDismissSaved}
                  className="min-h-[40px] px-2.5 rounded-xl bg-[#240C12] hover:bg-[#2F1018] border border-red-500/30 text-rose-200 text-xs transition-colors cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Install App Card (automatically hidden when already installed / standalone) */}
          {!isInstalled && (
            <div className="mt-6 w-full max-w-md bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-2xl p-4 text-left flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm text-white">
                  Install App
                </h2>
                <p className="text-xs text-rose-200/60 mt-0.5">
                  Add letsplayuno to your home screen for full-screen play
                </p>
              </div>

              <button
                type="button"
                onClick={handleInstallAppClick}
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs border-b-4 border-emerald-950 active:border-b-0 active:translate-y-0.5 shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Install App</span>
              </button>
            </div>
          )}
        </section>

        {/* Right Interactive Setup Card */}
        <section className="lg:col-span-7 w-full max-w-lg mx-auto lg:max-w-none bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.72)] rounded-3xl p-5 sm:p-7">
          {/* Editable Display Name + Unique SVG Avatar Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="home-player-name"
                className="block text-xs font-semibold text-rose-100"
              >
                Your Display Name
              </label>
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                className="text-xs font-medium text-[#FBBF24] hover:text-amber-300 transition-colors cursor-pointer"
              >
                {avatarPickerOpen ? 'Done' : 'Change Avatar'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                aria-label="Choose your avatar"
                className="w-12 h-12 rounded-full ring-2 ring-red-500 relative cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-400 transition-transform active:scale-95 shadow-[0_0_12px_rgba(239,68,68,0.4)]"
              >
                <PlayerAvatar avatarId={avatarId} size="lg" />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#16080C] border border-amber-400/80 text-amber-300 flex items-center justify-center shadow">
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
                className="w-full min-h-[48px] px-4 rounded-2xl bg-[#120508] border border-red-500/30 text-white placeholder-rose-200/40 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Compact Inline 16-Avatar Picker Grid */}
            {avatarPickerOpen && (
              <div className="mt-3 p-3.5 rounded-2xl bg-[#1D0911]/95 border border-red-500/25">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-rose-100">
                    Pick your mascot
                  </span>
                  <button
                    type="button"
                    onClick={handleRandomAvatar}
                    className="min-h-[32px] px-2.5 rounded-lg bg-[#280D15] hover:bg-[#34111C] border border-red-500/30 text-[#FBBF24] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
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
                            ? 'ring-2 ring-red-500 scale-105 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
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
            <span className="block text-xs font-semibold text-rose-100 mb-2">
              Connection Mode
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#100407] rounded-2xl border border-red-500/20 overflow-hidden">
              <button
                type="button"
                onClick={() => onChangeMode('lan')}
                className={`w-full min-w-0 min-h-[44px] px-1 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'lan'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                    : 'text-rose-200/60 hover:text-white'
                }`}
              >
                <Wifi className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                <span>LAN</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('offline')}
                className={`w-full min-w-0 min-h-[44px] px-1 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'offline'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                    : 'text-rose-200/60 hover:text-white'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span>Offline</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('online')}
                className={`w-full min-w-0 min-h-[44px] px-1 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'online'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                    : 'text-rose-200/60 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                <span>Online</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-rose-200/65 leading-relaxed">
              {mode === 'lan'
                ? "Host a table to get a 4-digit Room PIN, or enter a friend's PIN to jump straight into the match."
                : mode === 'online'
                  ? 'Play smooth online matches with friends anywhere on mobile data or Wi-Fi—zero database required.'
                  : 'Playing with zero mobile data? Share the Table Pass code with friends on the same hotspot to deal cards.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-2xl bg-red-950/80 border border-red-500/50 px-4 py-3 text-xs text-red-100 shadow-lg">
              {errorMsg}
            </div>
          )}

          {/* Create Table CTA */}
          <div className="mt-5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onCreateTable}
              className="w-full min-h-[52px] px-5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white border-b-4 border-red-950 shadow-lg shadow-red-600/30 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide font-display text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
            <div className="h-px flex-1 bg-red-500/20" />
            <span className="text-xs font-medium text-rose-200/50">or join a friend&apos;s table</span>
            <div className="h-px flex-1 bg-red-500/20" />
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
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#120508] border border-red-500/30 text-white font-mono-num text-center text-lg tracking-[0.25em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder-rose-200/40 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <button
                type="submit"
                disabled={isBusy || pinInput.length !== 4}
                className="min-h-[48px] px-6 rounded-2xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 transition-all font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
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
                type="tel"
                inputMode="numeric"
                maxLength={8}
                value={onlineCodeInput}
                onChange={(e) => setOnlineCodeInput(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Enter 8-digit Online PIN"
                aria-label="8-digit Online Room PIN"
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#120508] border border-red-500/30 text-white font-mono-num text-center text-base sm:text-lg tracking-[0.16em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder-rose-200/40 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <button
                type="submit"
                disabled={isBusy || onlineCodeInput.length !== 8}
                className="min-h-[48px] px-6 rounded-2xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 transition-all font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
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
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#120508] border border-red-500/30 text-white text-xs font-mono-num placeholder:font-sans placeholder-rose-200/40 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <button
                    type="button"
                    disabled={!tablePassInput.trim() || isBusy}
                    onClick={() => onJoinOfflineOffer(tablePassInput)}
                    className="w-full min-h-[48px] px-5 rounded-2xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 transition-all font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Join with Table Pass</span>
                  </button>
                </>
              ) : (
                <div className="rounded-2xl bg-[#1D0911]/95 border border-red-500/25 p-4 space-y-3 text-center">
                  <p className="text-xs font-semibold text-[#FBBF24]">
                    Step 2: Copy &amp; send this Reply Pass back to the Host
                  </p>
                  <textarea
                    readOnly
                    rows={3}
                    value={offlineGuestAnswer}
                    onClick={(e) => e.currentTarget.select()}
                    className="w-full p-2.5 rounded-xl bg-[#120508] border border-red-500/30 text-[11px] font-mono-num text-rose-100 resize-none focus:outline-none"
                    aria-label="Generated Reply Pass code"
                  />
                  <button
                    type="button"
                    onClick={handleCopyReply}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-[#280D15] hover:bg-[#34111C] border border-red-500/30 text-rose-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiedReply ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedReply ? 'Reply Pass Copied!' : 'Copy Reply Pass'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Clean Footer (credit strictly preserved) */}
      <footer className="w-full max-w-5xl mx-auto text-center py-2">
        <p className="text-xs text-rose-300/40">Designed &amp; developed by Anurag jadoun</p>
      </footer>

      {/* Install Guidance Modal */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 bg-[#0A0406]/88 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/30 border-t-red-400/40 shadow-[0_12px_32px_rgba(0,0,0,0.75)] rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg text-white">
                {isIOS ? 'Install on iPhone / iPad' : 'Install letsplayuno'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-rose-300/70 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <p className="text-xs text-rose-100/90 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Tap <strong>Add</strong> to install <strong>letsplayuno</strong>.
              </p>
            ) : (
              <p className="text-xs text-rose-100/90 leading-relaxed">
                Open your browser menu (<strong>⋮</strong> in Chrome or Edge) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong> to install <strong>letsplayuno</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#240C12] hover:bg-[#2F1018] border border-red-500/30 text-rose-100 text-xs font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Dedicated letsplayuno Rules Modal */}
      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />
    </div>
  );
};
