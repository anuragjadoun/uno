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
import type { ConnectionMode, TableTheme } from '../types/uno';
import type { ActiveRoomSession } from '../utils/storage';
import type { SessionStatus } from '../hooks/useUnoSession';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AVATAR_CATALOG, type AvatarId } from '../data/avatars';
import { cryptoRandomInt } from '../utils/unoEngine';
import { THEME_TOKENS } from '../utils/theme';
import { UnoCardView } from './UnoCardView';
import { PlayerAvatar } from './PlayerAvatar';
import { SpiralLogo } from './SpiralLogo';
import { ThemeSwitchButton } from './ThemeSwitchButton';

interface HomeScreenProps {
  playerName: string;
  onChangeName: (name: string) => void;
  avatarId: AvatarId;
  onChangeAvatar: (avatarId: AvatarId) => void;
  theme: TableTheme;
  onCycleTheme: () => void;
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
  theme,
  onCycleTheme,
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

  const t = THEME_TOKENS[theme];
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
    <div
      data-theme={theme}
      className="min-h-[100dvh] table-felt flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-8"
    >
      {/* Compact Header with clean "letsplayuno" typographic wordmark + Theme & Mute buttons */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-3">
        <a
          href="/"
          className="inline-flex items-baseline font-display text-2xl sm:text-[26px] tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none"
        >
          <span className={`font-extrabold ${t.headingText}`}>letsplay</span>
          <span className="relative font-black bg-gradient-to-r from-[#EF4444] via-[#F59E0B] to-[#10B981] bg-clip-text text-transparent">
            uno
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#EF4444] via-[#F59E0B] to-[#10B981] opacity-90"
            />
          </span>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeSwitchButton theme={theme} onCycleTheme={onCycleTheme} showLabelOnDesktop />

          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-xl ${t.iconBtn} flex items-center gap-2 text-xs font-medium transition-colors shrink-0 cursor-pointer`}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? (
              <VolumeX className={`w-4 h-4 ${t.mutedText}`} />
            ) : (
              <Volume2 className="w-4 h-4 text-[#F59E0B]" />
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
              className="absolute -inset-3 rounded-full bg-gradient-to-tr from-rose-500/35 via-amber-400/30 to-cyan-400/35 blur-xl pointer-events-none"
            />
            <SpiralLogo
              size={44}
              className="relative drop-shadow-[0_0_16px_rgba(245,158,11,0.28)]"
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

          <h1
            className={`font-display font-black text-3xl sm:text-5xl ${t.headingText} tracking-tight text-balance leading-[1.08]`}
          >
            Play UNO together on one Wi-Fi.
          </h1>

          <p className={`mt-3 text-sm sm:text-base ${t.bodyText} max-w-md leading-relaxed`}>
            Gather your squad on one Wi-Fi, hotspot, or online room, shuffle the deck, and drop +4s together—no sign-ups, just pure UNO.
          </p>

          <p className={`mt-4 text-xs ${t.mutedText}`}>
            2–12+ Players • +2/+4 Stacking • Real UNO! &amp; Caught! Rules
          </p>

          {/* Reconnect Banner if previous session saved */}
          {savedRoom && (
            <div
              className={`mt-5 w-full max-w-md ${t.bannerBg} border ${t.bannerBorder} backdrop-blur-md rounded-2xl p-3.5 flex items-center justify-between gap-3`}
            >
              <div className="text-left min-w-0">
                <p className={`text-xs font-semibold ${t.accentText}`}>
                  Previous table found · {savedRoom.mode === 'online' ? `Online PIN ${savedRoom.pin}` : `PIN ${savedRoom.pin}`}
                </p>
                <p className={`text-xs ${t.mutedText} truncate`}>
                  {savedRoom.isHost ? 'Restore hosted match' : 'Rejoin to recover your hand'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onRejoinSaved}
                  className={`min-h-[40px] px-3 rounded-xl ${t.primaryBtn} text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rejoin</span>
                </button>
                <button
                  type="button"
                  onClick={onDismissSaved}
                  className={`min-h-[40px] px-2.5 rounded-xl ${t.neutralBtn} text-xs transition-colors cursor-pointer`}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Install App Card (automatically hidden when already installed / standalone) */}
          {!isInstalled && (
            <div
              className={`mt-6 w-full max-w-md ${t.panel} rounded-2xl p-4 text-left flex items-center justify-between gap-3`}
            >
              <div className="min-w-0">
                <h2 className={`font-display font-bold text-sm ${t.headingText}`}>
                  Install App
                </h2>
                <p className={`text-xs ${t.mutedText} mt-0.5`}>
                  Add letsplayuno to your home screen for full-screen play
                </p>
              </div>

              <button
                type="button"
                onClick={handleInstallAppClick}
                className={`min-h-[44px] px-4 rounded-xl ${t.emeraldBtn} text-xs flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>Install App</span>
              </button>
            </div>
          )}
        </section>

        {/* Right Interactive Setup Card */}
        <section
          className={`lg:col-span-7 w-full max-w-lg mx-auto lg:max-w-none ${t.panel} rounded-3xl p-5 sm:p-7`}
        >
          {/* Editable Display Name + Unique SVG Avatar Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="home-player-name"
                className={`block text-xs font-semibold ${t.bodyText}`}
              >
                Your Display Name
              </label>
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                className={`text-xs font-medium ${t.accentText} hover:opacity-80 transition-opacity cursor-pointer`}
              >
                {avatarPickerOpen ? 'Done' : 'Change Avatar'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAvatarPickerOpen((prev) => !prev)}
                aria-label="Choose your avatar"
                className="w-12 h-12 rounded-full ring-2 ring-amber-400/80 relative cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 transition-transform active:scale-95"
              >
                <PlayerAvatar avatarId={avatarId} size="lg" />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-zinc-950 border border-amber-400/80 text-amber-300 flex items-center justify-center shadow">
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
                className={`w-full min-h-[48px] px-4 rounded-2xl ${t.input} text-sm font-medium`}
              />
            </div>

            {/* Compact Inline 16-Avatar Picker Grid */}
            {avatarPickerOpen && (
              <div className={`mt-3 p-3.5 rounded-2xl ${t.subPanel}`}>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className={`text-xs font-semibold ${t.bodyText}`}>
                    Pick your mascot
                  </span>
                  <button
                    type="button"
                    onClick={handleRandomAvatar}
                    className={`min-h-[32px] px-2.5 rounded-lg ${t.neutralBtn} ${t.accentText} text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer`}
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
                            ? 'ring-2 ring-amber-400 scale-105'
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

          {/* Connection Mode Selector (Strict equal-width 3-column grid, zero truncation on mobile) */}
          <div className="mt-5">
            <span className={`block text-xs font-semibold ${t.bodyText} mb-2`}>
              Connection Mode
            </span>
            <div className={`grid grid-cols-3 gap-1 p-1 ${t.tabTrack} rounded-2xl`}>
              <button
                type="button"
                onClick={() => onChangeMode('lan')}
                className={`w-full min-w-0 min-h-[44px] px-1 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'lan' ? t.tabActive : t.tabInactive
                }`}
              >
                <Wifi className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
                <span>LAN</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('offline')}
                className={`w-full min-w-0 min-h-[44px] px-1 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'offline' ? t.tabActive : t.tabInactive
                }`}
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#F59E0B]" />
                <span>Offline</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('online')}
                className={`w-full min-w-0 min-h-[44px] px-1 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap text-center cursor-pointer ${
                  mode === 'online' ? t.tabActive : t.tabInactive
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0 text-[#3B82F6]" />
                <span>Online</span>
              </button>
            </div>
            <p className={`mt-2 text-xs ${t.mutedText} leading-relaxed`}>
              {mode === 'lan'
                ? "Host a table to get a 4-digit Room PIN, or enter a friend's PIN to jump straight into the match."
                : mode === 'online'
                  ? 'Play smooth online matches with friends anywhere on mobile data or Wi-Fi—zero database required.'
                  : 'Playing with zero mobile data? Share the Table Pass code with friends on the same hotspot to deal cards.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-2xl bg-rose-950/75 border border-rose-500/45 px-4 py-3 text-xs text-rose-100">
              {errorMsg}
            </div>
          )}

          {/* Create Table CTA */}
          <div className="mt-5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onCreateTable}
              className={`w-full min-h-[52px] px-5 rounded-2xl ${t.primaryBtn} disabled:opacity-60 font-display text-base flex items-center justify-center gap-2 cursor-pointer`}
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
            <div className={`h-px flex-1 ${t.divider}`} />
            <span className={`text-xs font-medium ${t.mutedText}`}>or join a friend&apos;s table</span>
            <div className={`h-px flex-1 ${t.divider}`} />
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
                className={`flex-1 min-h-[48px] px-4 rounded-2xl ${t.input} font-mono-num text-center text-lg tracking-[0.25em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm`}
              />
              <button
                type="submit"
                disabled={isBusy || pinInput.length !== 4}
                className={`min-h-[48px] px-6 rounded-2xl ${t.secondaryBtn} disabled:opacity-50 text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer`}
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
                className={`flex-1 min-h-[48px] px-4 rounded-2xl ${t.input} font-mono-num text-center text-base sm:text-lg tracking-[0.16em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm`}
              />
              <button
                type="submit"
                disabled={isBusy || onlineCodeInput.length !== 8}
                className={`min-h-[48px] px-6 rounded-2xl ${t.secondaryBtn} disabled:opacity-50 text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer`}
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
                    className={`w-full min-h-[46px] px-3.5 rounded-2xl ${t.input} text-xs font-mono-num placeholder:font-sans`}
                  />
                  <button
                    type="button"
                    disabled={!tablePassInput.trim() || isBusy}
                    onClick={() => onJoinOfflineOffer(tablePassInput)}
                    className={`w-full min-h-[48px] px-5 rounded-2xl ${t.secondaryBtn} disabled:opacity-50 text-sm flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Join with Table Pass</span>
                  </button>
                </>
              ) : (
                <div className={`rounded-2xl ${t.subPanel} p-4 space-y-3 text-center`}>
                  <p className={`text-xs font-semibold ${t.accentText}`}>
                    Step 2: Copy &amp; send this Reply Pass back to the Host
                  </p>
                  <textarea
                    readOnly
                    rows={3}
                    value={offlineGuestAnswer}
                    onClick={(e) => e.currentTarget.select()}
                    className={`w-full p-2.5 rounded-xl ${t.input} text-[11px] font-mono-num resize-none`}
                    aria-label="Generated Reply Pass code"
                  />
                  <button
                    type="button"
                    onClick={handleCopyReply}
                    className={`w-full min-h-[44px] px-4 rounded-xl ${t.neutralBtn} text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer`}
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
        <p className={`text-xs ${t.mutedText}`}>Designed &amp; developed by Anurag jadoun</p>
      </footer>

      {/* Install Guidance Modal */}
      {showInstallGuide && (
        <div className={`fixed inset-0 z-50 ${t.modalBackdrop} flex items-center justify-center p-4`}>
          <div className={`w-full max-w-sm ${t.modalCard} rounded-3xl p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className={`font-display font-bold text-lg ${t.headingText}`}>
                {isIOS ? 'Install on iPhone / iPad' : 'Install letsplayuno'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className={`min-h-[40px] min-w-[40px] rounded-xl ${t.mutedText} hover:opacity-80 flex items-center justify-center cursor-pointer`}
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <p className={`text-xs ${t.bodyText} leading-relaxed`}>
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Tap <strong>Add</strong> to install <strong>letsplayuno</strong>.
              </p>
            ) : (
              <p className={`text-xs ${t.bodyText} leading-relaxed`}>
                Open your browser menu (<strong>⋮</strong> in Chrome or Edge) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong> to install <strong>letsplayuno</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className={`mt-4 w-full min-h-[44px] rounded-xl ${t.neutralBtn} text-xs font-semibold cursor-pointer`}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
