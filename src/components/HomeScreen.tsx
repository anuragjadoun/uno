import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  Plus,
  LogIn,
  Volume2,
  VolumeX,
  RotateCcw,
  Copy,
  Check,
  User,
  Download,
  Smartphone,
  X,
} from 'lucide-react';
import type { ConnectionMode } from '../types/uno';
import type { ActiveRoomSession } from '../utils/storage';
import type { SessionStatus } from '../hooks/useUnoSession';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { UnoCardView } from './UnoCardView';

interface HomeScreenProps {
  playerName: string;
  onChangeName: (name: string) => void;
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
  onJoinOfflineOffer: (offerToken: string) => void;
  onRejoinSaved: () => void;
  onDismissSaved: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  playerName,
  onChangeName,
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
  onJoinOfflineOffer,
  onRejoinSaved,
  onDismissSaved,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [offerInput, setOfferInput] = useState('');
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [installHelpModal, setInstallHelpModal] = useState<'none' | 'pwa_guide' | 'apk_missing'>('none');

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const isBusy = status === 'creating' || status === 'connecting';

  const handleCopyAnswer = async () => {
    if (!offlineGuestAnswer) return;
    try {
      await navigator.clipboard.writeText(offlineGuestAnswer);
      setCopiedAnswer(true);
      window.setTimeout(() => setCopiedAnswer(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleInstallAppClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setInstallHelpModal('pwa_guide');
  };

  const handleApkDownloadClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    try {
      const res = await fetch('/uno-lan.apk', { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && !contentType.includes('text/html')) {
        const a = document.createElement('a');
        a.href = '/uno-lan.apk';
        a.download = 'UNO-LAN.apk';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
    } catch {
      // fall through to modal
    }
    setInstallHelpModal('apk_missing');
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
          <span className="relative font-black bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 bg-clip-text text-transparent">
            uno
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 opacity-90"
            />
          </span>
        </a>

        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-200 hover:bg-slate-700/80 flex items-center gap-2 text-xs font-medium transition-colors shrink-0"
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
          <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound On'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-5xl mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero / Tabletop Preview */}
        <section className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start -space-x-5 mb-6 pt-2">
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

          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-md leading-relaxed">
            Zero servers, zero accounts, instant phone-to-phone play over your local router or mobile hotspot.
          </p>

          <p className="mt-4 text-xs text-slate-400">
            2–12+ Players <span aria-hidden="true">·</span> Auto-Scaling 108–324 Cards <span aria-hidden="true">·</span> Direct WebRTC
          </p>

          {/* Reconnect Banner if previous session saved */}
          {savedRoom && (
            <div className="mt-5 w-full max-w-md bg-slate-800/90 border border-amber-400/40 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="text-left min-w-0">
                <p className="text-xs font-semibold text-amber-300">
                  Previous table found · PIN {savedRoom.pin}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {savedRoom.isHost ? 'Restore hosted match' : 'Rejoin to recover your hand'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onRejoinSaved}
                  className="min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Rejoin
                </button>
                <button
                  type="button"
                  onClick={onDismissSaved}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-700/70 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Install App / Download APK Section */}
          <div className="mt-6 w-full max-w-md bg-slate-900/75 border border-slate-800 rounded-2xl p-4 text-left">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display font-bold text-sm text-white">
                  Install App / Download APK
                </h2>
                <p className="text-xs text-slate-400">
                  Launch letsplayuno full-screen from your home screen
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {!isInstalled ? (
                <button
                  type="button"
                  onClick={handleInstallAppClick}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Install App</span>
                </button>
              ) : (
                <div className="min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-2 whitespace-nowrap">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>App Installed</span>
                </div>
              )}

              <a
                href="/uno-lan.apk"
                download="UNO-LAN.apk"
                onClick={handleApkDownloadClick}
                className="min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Download APK</span>
              </a>
            </div>
          </div>
        </section>

        {/* Right Interactive Setup Card */}
        <section className="lg:col-span-7 w-full max-w-lg mx-auto lg:max-w-none bg-slate-900/90 border border-slate-700/70 rounded-3xl p-5 sm:p-7 shadow-2xl">
          {/* Editable Display Name */}
          <div>
            <label
              htmlFor="home-player-name"
              className="block text-xs font-semibold text-slate-300 mb-2"
            >
              Your Display Name
            </label>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0 shadow-inner">
                {playerName.trim() ? playerName.trim()[0].toUpperCase() : <User className="w-5 h-5" />}
              </div>
              <input
                id="home-player-name"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Enter your name"
                className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Connection Mode Selector */}
          <div className="mt-5">
            <span className="block text-xs font-semibold text-slate-300 mb-2">
              Connection Mode
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-800 rounded-2xl border border-slate-700/70">
              <button
                type="button"
                onClick={() => onChangeMode('lan')}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  mode === 'lan'
                    ? 'bg-slate-950 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Wifi className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Fast LAN Code</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('offline')}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  mode === 'offline'
                    ? 'bg-slate-950 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <WifiOff className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Pure Offline Hotspot</span>
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {mode === 'lan'
                ? 'Quick 4-digit Room PIN. Game data stays direct over local Wi-Fi or Hotspot.'
                : '100% internet-free raw WebRTC (iceServers: []). Uses compact copy-paste Offer/Answer codes.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-2xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {/* Create Table CTA */}
          <div className="mt-5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onCreateTable}
              className="w-full min-h-[50px] px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] disabled:opacity-60 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>{status === 'creating' ? 'Creating Table...' : 'Create Table (Host)'}</span>
            </button>
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-xs font-medium text-slate-500">or join a friend&apos;s table</span>
            <div className="h-px flex-1 bg-slate-800" />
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
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-slate-800 border border-slate-700 text-white font-mono-num text-center text-lg tracking-[0.25em] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                type="submit"
                disabled={isBusy || pinInput.length !== 4}
                className="min-h-[48px] px-6 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{status === 'connecting' ? 'Joining...' : 'Join Table'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {!offlineGuestAnswer ? (
                <>
                  <input
                    type="text"
                    value={offerInput}
                    onChange={(e) => setOfferInput(e.target.value)}
                    placeholder="Paste Host Offer code..."
                    aria-label="Host Offer code"
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs font-mono-num placeholder:font-sans placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    disabled={!offerInput.trim() || isBusy}
                    onClick={() => onJoinOfflineOffer(offerInput)}
                    className="w-full min-h-[46px] px-5 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Accept Offer &amp; Generate Answer</span>
                  </button>
                </>
              ) : (
                <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 space-y-3 text-center">
                  <p className="text-xs font-semibold text-amber-300">
                    Step 2: Copy &amp; send this Answer code back to the Host
                  </p>
                  <textarea
                    readOnly
                    rows={3}
                    value={offlineGuestAnswer}
                    onClick={(e) => e.currentTarget.select()}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-mono-num text-slate-200 resize-none focus:outline-none"
                    aria-label="Generated Answer code"
                  />
                  <button
                    type="button"
                    onClick={handleCopyAnswer}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {copiedAnswer ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedAnswer ? 'Answer Copied!' : 'Copy Answer Code'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="w-full max-w-5xl mx-auto text-center py-2">
        <p className="text-xs text-slate-500">Designed &amp; developed by Anurag jadoun</p>
      </footer>

      {/* Install / APK Guidance Modal */}
      {installHelpModal !== 'none' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg text-white">
                {installHelpModal === 'apk_missing'
                  ? 'Use 1-Tap App Install'
                  : isIOS
                    ? 'Install on iPhone / iPad'
                    : 'Install letsplayuno'}
              </h3>
              <button
                type="button"
                onClick={() => setInstallHelpModal('none')}
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {installHelpModal === 'apk_missing' ? (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  The standalone <span className="font-mono-num text-white">/uno-lan.apk</span> package is not hosted on this server yet.
                </p>
                <p>
                  For full-screen offline play right now, tap <strong>Install App</strong> above to add <strong>letsplayuno</strong> directly to your Android or iOS home screen.
                </p>
                {isInstallable && (
                  <button
                    type="button"
                    onClick={async () => {
                      setInstallHelpModal('none');
                      await install();
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Install App Now</span>
                  </button>
                )}
              </div>
            ) : isIOS ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.<br />
                3. Tap <strong>Add</strong> to install <strong>letsplayuno</strong>.
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Open your browser menu (<strong>⋮</strong> in Chrome or Edge) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong> to install <strong>letsplayuno</strong>.
              </p>
            )}

            <button
              type="button"
              onClick={() => setInstallHelpModal('none')}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
