import { useCallback, useEffect, useState } from 'react';
import type { ConnectionMode } from './types/uno';
import type { AvatarId } from './data/avatars';
import { useUnoSession } from './hooks/useUnoSession';
import { soundEngine } from './utils/soundEngine';
import {
  clearActiveRoom,
  getActiveRoom,
  getSavedAvatarId,
  getSavedPlayerName,
  saveAvatarId,
  savePlayerName,
  type ActiveRoomSession,
} from './utils/storage';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { GameTable } from './components/GameTable';
import { LaunchSplash } from './components/LaunchSplash';

const SPLASH_SEEN_KEY = 'letsplayuno_splash_seen';

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName() || 'Player');
  const [avatarId, setAvatarId] = useState<AvatarId>(() => getSavedAvatarId());
  const [mode, setMode] = useState<ConnectionMode>('lan');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [savedRoom, setSavedRoom] = useState<ActiveRoomSession | null>(() => getActiveRoom());
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [localToast, setLocalToast] = useState<string | null>(null);

  useEffect(() => {
    if (!localToast) return;
    const timer = window.setTimeout(() => setLocalToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [localToast]);

  const session = useUnoSession(playerName, avatarId);
  const {
    role,
    status,
    errorMsg,
    toastMsg,
    gameState,
    myPlayerId,
    myHand,
    reactions,
    chatMessages,
    offlineSlot,
    offlineGuestAnswer,
    createTable,
    joinLanTable,
    joinOnlineTable,
    createOfflineOffer,
    acceptOfflineAnswer,
    joinOfflineWithOffer,
    leaveSession,
    updateHouseRules,
    kickPlayer,
    startGame,
    returnToLobby,
    updateNameInLobby,
    updateAvatarInLobby,
    playCard,
    playMultiCards,
    chooseFirstWildColor,
    resolveColorRoulette,
    drawCard,
    passTurn,
    callUno,
    catchUno,
    sendReaction,
    sendChatMessage,
  } = session;

  // Handle ?room=XXXX (LAN) or ?room=XXXXXXXX (Online) auto-join on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomPin = params.get('room');
    if (roomPin && /^\d{4}$/.test(roomPin)) {
      window.history.replaceState({}, '', window.location.pathname);
      setMode('lan');
      joinLanTable(roomPin);
    } else if (roomPin && /^\d{8}$/.test(roomPin)) {
      window.history.replaceState({}, '', window.location.pathname);
      setMode('online');
      joinOnlineTable(roomPin);
    }
  }, [joinLanTable, joinOnlineTable]);

  // Mobile hardware Back-Button protection during active lobby/match
  useEffect(() => {
    if (!gameState) return;
    window.history.pushState({ unoActive: true }, '');

    const onPopState = () => {
      if (gameState.phase === 'playing') {
        window.history.pushState({ unoActive: true }, '');
        setConfirmLeaveOpen(true);
      } else {
        leaveSession();
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [gameState, leaveSession]);

  const handleNameChange = useCallback(
    (next: string) => {
      setPlayerName(next);
      savePlayerName(next);
      if (gameState && gameState.phase === 'lobby') {
        updateNameInLobby(next);
      }
    },
    [gameState, updateNameInLobby]
  );

  const handleAvatarChange = useCallback(
    (nextAvatar: AvatarId) => {
      setAvatarId(nextAvatar);
      saveAvatarId(nextAvatar);
      if (gameState && gameState.phase === 'lobby') {
        updateAvatarInLobby(nextAvatar);
      }
    },
    [gameState, updateAvatarInLobby]
  );

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  }, [muted]);

  const handleRejoinSaved = useCallback(() => {
    if (!savedRoom) return;
    if (savedRoom.isHost) {
      createTable(savedRoom.mode, savedRoom.pin);
    } else if (savedRoom.mode === 'lan') {
      joinLanTable(savedRoom.pin);
    } else if (savedRoom.mode === 'online') {
      joinOnlineTable(savedRoom.pin);
    }
  }, [createTable, joinLanTable, joinOnlineTable, savedRoom]);

  const handleDismissSaved = useCallback(() => {
    clearActiveRoom();
    setSavedRoom(null);
  }, []);

  const handleConfirmedLeave = useCallback(() => {
    setConfirmLeaveOpen(false);
    leaveSession();
    setSavedRoom(getActiveRoom());
  }, [leaveSession]);

  const handleSplashComplete = useCallback(() => {
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    setShowSplash(false);
  }, []);

  return (
    <>
      {showSplash && <LaunchSplash onComplete={handleSplashComplete} />}

      {!gameState ? (
        <HomeScreen
          playerName={playerName}
          onChangeName={handleNameChange}
          avatarId={avatarId}
          onChangeAvatar={handleAvatarChange}
          mode={mode}
          onChangeMode={setMode}
          status={status}
          errorMsg={errorMsg}
          savedRoom={savedRoom}
          offlineGuestAnswer={offlineGuestAnswer}
          muted={muted}
          onToggleMute={handleToggleMute}
          onCreateTable={() => {
            soundEngine.unlock();
            createTable(mode);
          }}
          onJoinLan={(pin) => {
            soundEngine.unlock();
            joinLanTable(pin);
          }}
          onJoinOnline={(code) => {
            soundEngine.unlock();
            joinOnlineTable(code);
          }}
          onJoinOfflineOffer={(offer) => {
            soundEngine.unlock();
            joinOfflineWithOffer(offer);
          }}
          onRejoinSaved={handleRejoinSaved}
          onDismissSaved={handleDismissSaved}
        />
      ) : gameState.phase === 'lobby' ? (
        <LobbyScreen
          gameState={gameState}
          myPlayerId={myPlayerId}
          playerName={playerName}
          isHost={role === 'host'}
          muted={muted}
          offlineSlot={offlineSlot}
          onToggleMute={handleToggleMute}
          onChangeName={handleNameChange}
          onUpdateRules={updateHouseRules}
          onKickPlayer={kickPlayer}
          onStartGame={startGame}
          onLeave={() => {
            leaveSession();
            setSavedRoom(getActiveRoom());
          }}
          onCreateOfflineOffer={createOfflineOffer}
          onAcceptOfflineAnswer={acceptOfflineAnswer}
        />
      ) : (
        <GameTable
          gameState={gameState}
          myPlayerId={myPlayerId}
          myHand={myHand}
          reactions={reactions}
          chatMessages={chatMessages}
          isHost={role === 'host'}
          isReconnecting={status === 'reconnecting'}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPlayCard={playCard}
          onPlayMultiCards={playMultiCards}
          onChooseFirstWildColor={chooseFirstWildColor}
          onResolveColorRoulette={resolveColorRoulette}
          onDrawCard={drawCard}
          onPassTurn={passTurn}
          onCallUno={callUno}
          onCatchUno={catchUno}
          onInvalidTap={(msg) => setLocalToast(msg)}
          onSendReaction={sendReaction}
          onSendChat={sendChatMessage}
          onPlayAgain={startGame}
          onReturnToLobby={returnToLobby}
          onRequestLeave={() => setConfirmLeaveOpen(true)}
        />
      )}

      {/* Non-blocking Toast Alert */}
      {(toastMsg || localToast) && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#210A11] to-[#110408] border border-amber-400/60 text-amber-200 text-xs font-semibold shadow-2xl pointer-events-none"
        >
          {localToast || toastMsg}
        </div>
      )}

      {/* Leave Active Match Confirmation Modal */}
      {confirmLeaveOpen && (
        <div className="fixed inset-0 z-[70] bg-black/82 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-gradient-to-b from-[#210A11] to-[#110408] border border-red-500/35 border-t-red-400/45 shadow-[0_12px_40px_rgba(0,0,0,0.88)] rounded-3xl p-5 text-center">
            <h3 className="font-display font-bold text-lg text-white">
              Leave active match?
            </h3>
            <p className="mt-1.5 text-xs text-rose-200/70 leading-relaxed">
              {role === 'host'
                ? 'As Host, leaving will end the current table for connected players.'
                : 'You can rejoin quickly using the same room code and name if needed.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmLeaveOpen(false)}
                className="min-h-[44px] rounded-xl bg-[#240C12] hover:bg-[#2F1018] text-rose-100 border border-red-500/35 border-b-4 border-b-red-950/80 active:border-b-0 active:translate-y-0.5 text-xs font-semibold cursor-pointer transition-all"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={handleConfirmedLeave}
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-600 text-white font-bold text-xs border-b-4 border-red-950 active:border-b-0 active:translate-y-0.5 shadow-lg shadow-red-600/30 cursor-pointer transition-all"
              >
                Leave Table
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
