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

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName() || 'Player');
  const [avatarId, setAvatarId] = useState<AvatarId>(() => getSavedAvatarId());
  const [mode, setMode] = useState<ConnectionMode>('lan');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [savedRoom, setSavedRoom] = useState<ActiveRoomSession | null>(() => getActiveRoom());
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [localToast, setLocalToast] = useState<string | null>(null);

  useEffect(() => {
    if (!localToast) return;
    const t = window.setTimeout(() => setLocalToast(null), 2600);
    return () => window.clearTimeout(t);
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
    offlineSlot,
    offlineGuestAnswer,
    createTable,
    joinLanTable,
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
    drawCard,
    passTurn,
    callUno,
    catchUno,
    sendReaction,
  } = session;

  // Handle ?room=XXXX auto-join on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomPin = params.get('room');
    if (roomPin && /^\d{4}$/.test(roomPin)) {
      window.history.replaceState({}, '', window.location.pathname);
      setMode('lan');
      joinLanTable(roomPin);
    }
  }, [joinLanTable]);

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
    }
  }, [createTable, joinLanTable, savedRoom]);

  const handleDismissSaved = useCallback(() => {
    clearActiveRoom();
    setSavedRoom(null);
  }, []);

  const handleConfirmedLeave = useCallback(() => {
    setConfirmLeaveOpen(false);
    leaveSession();
    setSavedRoom(getActiveRoom());
  }, [leaveSession]);

  return (
    <>
      {showSplash && <LaunchSplash onComplete={() => setShowSplash(false)} />}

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
          isHost={role === 'host'}
          isReconnecting={status === 'reconnecting'}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPlayCard={playCard}
          onPlayMultiCards={playMultiCards}
          onChooseFirstWildColor={chooseFirstWildColor}
          onDrawCard={drawCard}
          onPassTurn={passTurn}
          onCallUno={callUno}
          onCatchUno={catchUno}
          onInvalidTap={(msg) => setLocalToast(msg)}
          onSendReaction={sendReaction}
          onPlayAgain={startGame}
          onReturnToLobby={returnToLobby}
          onRequestLeave={() => setConfirmLeaveOpen(true)}
        />
      )}

      {/* Non-blocking Toast Alert */}
      {(toastMsg || localToast) && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-slate-900 border border-amber-400/50 text-amber-200 text-xs font-semibold shadow-2xl pointer-events-none">
          {localToast || toastMsg}
        </div>
      )}

      {/* Leave Active Match Confirmation Modal */}
      {confirmLeaveOpen && (
        <div className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl text-center">
            <h3 className="font-display font-bold text-lg text-white">Leave active match?</h3>
            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
              {role === 'host'
                ? 'As Host, leaving will end the current table for connected players.'
                : 'You can rejoin quickly using the same PIN and name if needed.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmLeaveOpen(false)}
                className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={handleConfirmedLeave}
                className="min-h-[44px] rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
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
