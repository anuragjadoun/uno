import { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { type DataConnection } from 'peerjs';
import type {
  ActiveReaction,
  CardColor,
  ChatMessage,
  ChatPrivatePacket,
  ChatPublicPacket,
  ClientToHostMessage,
  ConnectionMode,
  HostPlayer,
  HostToClientMessage,
  HouseRules,
  PublicGameState,
  ReactionEmoji,
  UnoCard,
} from '../types/uno';
import { pickUniqueAvatarId, type AvatarId } from '../data/avatars';
import {
  AVATAR_PALETTE,
  applyCallUno,
  applyCatchUno,
  applyChooseFirstWildColor,
  applyDrawCard,
  applyPassTurn,
  applyPlayCard,
  applyPlayMultipleCards,
  applyResolveColorRoulette,
  applyTimeoutSkip,
  generateId,
  generateRoomPin,
  getDeckCountForPlayers,
  startNewMatch,
  syncPublicPlayers,
  type HostMatchState,
} from '../utils/unoEngine';
import { decodeSignal, encodeSignal } from '../utils/sdpCodec';
import {
  clearActiveRoom,
  clearHostSnapshot,
  getOrCreateSessionId,
  loadHostSnapshot,
  saveActiveRoom,
  saveHostSnapshot,
} from '../utils/storage';
import { soundEngine } from '../utils/soundEngine';
import {
  createOnlineHostRoom,
  generateOnlineRoomCode,
  joinOnlineGuestRoom,
  type OnlineGuestHandle,
  type OnlineHostHandle,
  type OnlineSyncedState,
} from '../onlineTransport';

const DEFAULT_RULES: HouseRules = {
  gameMode: 'normal',
  stackDrawCards: true,
  drawUntilPlayable: false,
  startingCards: 7,
  turnTimerEnabled: false,
  zeroSevenSwapEnabled: false,
  chatEnabled: true,
};

const PEER_PREFIX = 'uno-lan-room-';

const LAN_RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  iceCandidatePoolSize: 4,
};

interface PeerChannel {
  id: string;
  playerId: string | null;
  send: (msg: HostToClientMessage) => void;
  close: () => void;
}

export interface OfflinePendingSlot {
  slotId: string;
  offerToken: string;
  status: 'gathering' | 'awaiting_answer' | 'connected';
}

export type SessionStatus =
  | 'idle'
  | 'creating'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export function useUnoSession(playerName: string, avatarId: AvatarId) {
  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const playerNameRef = useRef<string>(playerName);
  playerNameRef.current = playerName;
  const avatarIdRef = useRef<AvatarId>(avatarId);
  avatarIdRef.current = avatarId;

  const [role, setRole] = useState<'none' | 'host' | 'guest'>('none');
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [myHand, setMyHand] = useState<UnoCard[]>([]);
  const [reactions, setReactions] = useState<ActiveReaction[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const myPlayerIdRef = useRef<string | null>(null);
  myPlayerIdRef.current = myPlayerId;
  const gameStateRef = useRef<PublicGameState | null>(null);
  gameStateRef.current = gameState;
  const seenChatIdsRef = useRef<Set<string>>(new Set());

  // Offline hotspot pairing state
  const [offlineSlot, setOfflineSlot] = useState<OfflinePendingSlot | null>(null);
  const [offlineGuestAnswer, setOfflineGuestAnswer] = useState<string>('');

  // Host refs
  const hostMatchRef = useRef<HostMatchState | null>(null);
  const hostPeerRef = useRef<Peer | null>(null);
  const channelsRef = useRef<Map<string, PeerChannel>>(new Map());
  const offlinePendingPcRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  // Guest refs
  const guestPeerRef = useRef<Peer | null>(null);
  const guestConnRef = useRef<DataConnection | null>(null);
  const guestOfflinePcRef = useRef<RTCPeerConnection | null>(null);
  const guestOfflineDcRef = useRef<RTCDataChannel | null>(null);
  const guestTargetPinRef = useRef<string | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionallyLeavingRef = useRef<boolean>(false);
  const lastPlayedNonceRef = useRef<number>(0);

  // Isolated Online transport refs
  const onlineHostRef = useRef<OnlineHostHandle | null>(null);
  const onlineGuestRef = useRef<OnlineGuestHandle | null>(null);
  const onlineConnectionsRef = useRef<Map<string, DataConnection>>(new Map());
  const onlineErrorNonceRef = useRef<number>(0);
  const onlineKickedSessionsRef = useRef<Record<string, string>>({});
  const onlineLatestReactionRef = useRef<ActiveReaction | null>(null);
  const onlineSeenReactionIdRef = useRef<string | null>(null);
  const onlineSeenErrorNonceRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const pushReaction = useCallback((reaction: ActiveReaction) => {
    setReactions((prev) => [...prev.slice(-15), reaction]);
    soundEngine.playEvent('reaction');
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
    }, 2400);
  }, []);

  const appendChatMessage = useCallback((msg: ChatMessage, playPopIfIncoming: boolean) => {
    if (seenChatIdsRef.current.has(msg.id)) return;
    seenChatIdsRef.current.add(msg.id);
    if (seenChatIdsRef.current.size > 120) {
      const oldest = seenChatIdsRef.current.values().next().value;
      if (oldest !== undefined) seenChatIdsRef.current.delete(oldest);
    }
    setChatMessages((prev) => {
      const next = [...prev, msg];
      return next.length > 60 ? next.slice(-60) : next;
    });
    if (playPopIfIncoming && msg.senderId !== myPlayerIdRef.current) {
      soundEngine.playEvent('chat');
    }
  }, []);

  const routeHostChat = useCallback(
    (
      match: HostMatchState,
      senderId: string,
      msgId: string,
      targetId: string | null | undefined,
      rawText: string
    ) => {
      if (match.publicState.rules.chatEnabled === false) return;
      const cleanText = rawText.trim().slice(0, 200);
      if (!cleanText) return;
      const sender = match.players.find((p) => p.id === senderId);
      if (!sender) return;

      if (!targetId) {
        const packet: ChatPublicPacket = {
          type: 'CHAT_PUBLIC',
          id: msgId,
          senderId: sender.id,
          senderName: sender.name,
          text: cleanText,
          timestamp: Date.now(),
        };
        appendChatMessage(packet, true);
        for (const ch of channelsRef.current.values()) {
          if (ch.playerId) {
            ch.send(packet);
          }
        }
        if (onlineHostRef.current) {
          onlineHostRef.current.sendToAll(packet);
        }
        return;
      }

      const target = match.players.find((p) => p.id === targetId);
      if (!target || target.id === sender.id) return;

      const packet: ChatPrivatePacket = {
        type: 'CHAT_PRIVATE',
        id: msgId,
        senderId: sender.id,
        senderName: sender.name,
        targetId: target.id,
        targetName: target.name,
        text: cleanText,
        timestamp: Date.now(),
      };

      if (target.isHost) {
        // Guest -> Host whisper: store only on Host, forward to NOBODY else
        appendChatMessage(packet, true);
        return;
      }

      // Host -> Guest B stores on Host; Guest A -> Guest B is NEVER stored on Host
      if (sender.isHost) {
        appendChatMessage(packet, false);
      }

      for (const ch of channelsRef.current.values()) {
        if (ch.playerId === target.id) {
          ch.send(packet);
        }
      }
      if (onlineHostRef.current && target.sessionId) {
        onlineHostRef.current.sendToSession(target.sessionId, packet);
      }
    },
    [appendChatMessage]
  );

  const buildOnlinePayload = useCallback(
    (
      synced: HostMatchState,
      errorNotice?: { sessionId: string; message: string; nonce: number } | null
    ): OnlineSyncedState => {
      const hands: Record<string, UnoCard[]> = {};
      const playerIdBySession: Record<string, string> = {};
      for (const p of synced.players) {
        hands[p.id] = p.hand;
        playerIdBySession[p.sessionId] = p.id;
      }
      return {
        publicState: synced.publicState,
        hands,
        playerIdBySession,
        lastReaction: onlineLatestReactionRef.current,
        errorNotice: errorNotice ?? null,
        kickedSessions: onlineKickedSessionsRef.current,
        updatedAt: Date.now(),
      };
    },
    []
  );

  // Broadcast authoritative state from Host to Host UI + all connected peers (personalized hand!)
  const broadcastHostState = useCallback(
    (
      nextMatch: HostMatchState,
      onlineErrorNotice?: { sessionId: string; message: string; nonce: number } | null
    ) => {
      const synced = syncPublicPlayers(nextMatch);
      hostMatchRef.current = synced;

      // Persist snapshot for host accidental refresh protection
      if (synced.publicState.phase === 'playing') {
        saveHostSnapshot(JSON.stringify(synced));
      } else {
        clearHostSnapshot();
      }

      const hostPlayer = synced.players.find((p) => p.isHost);
      if (hostPlayer) {
        setMyPlayerId(hostPlayer.id);
        setMyHand(hostPlayer.hand);
      }
      setGameState(synced.publicState);

      if (
        synced.publicState.lastSoundEvent &&
        synced.publicState.turnNonce !== lastPlayedNonceRef.current
      ) {
        lastPlayedNonceRef.current = synced.publicState.turnNonce;
        soundEngine.playEvent(synced.publicState.lastSoundEvent);
      }

      // Send personalized state to each connected WebRTC peer
      for (const ch of channelsRef.current.values()) {
        if (!ch.playerId) continue;
        const peerPlayer = synced.players.find((p) => p.id === ch.playerId);
        if (!peerPlayer) continue;
        ch.send({
          type: 'state_sync',
          payload: {
            state: synced.publicState,
            myPlayerId: peerPlayer.id,
            myHand: peerPlayer.hand,
          },
        });
      }

      // Publish compact state to Online transport if hosting an Online room
      if (onlineHostRef.current) {
        onlineHostRef.current
          .publishState(buildOnlinePayload(synced, onlineErrorNotice))
          .catch(() => {});
      }
    },
    [buildOnlinePayload]
  );

  const broadcastReaction = useCallback(
    (reaction: ActiveReaction) => {
      pushReaction(reaction);
      for (const ch of channelsRef.current.values()) {
        ch.send({ type: 'reaction_broadcast', reaction });
      }
      if (onlineHostRef.current && hostMatchRef.current) {
        onlineLatestReactionRef.current = reaction;
        onlineHostRef.current
          .publishState(buildOnlinePayload(hostMatchRef.current))
          .catch(() => {});
      }
    },
    [buildOnlinePayload, pushReaction]
  );

  // Process messages coming into Host from any guest DataChannel
  const handleHostIncomingMessage = useCallback(
    (channelId: string, msg: ClientToHostMessage) => {
      const ch = channelsRef.current.get(channelId);
      const match = hostMatchRef.current;
      if (!ch || !match) return;

      if (msg.type === 'ping') {
        ch.send({ type: 'pong', t: msg.t });
        return;
      }

      if (msg.type === 'hello') {
        const cleanName = (msg.name || 'Player').trim().slice(0, 18) || 'Player';
        const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));

        // Check reconnect by sessionId first, or by exact name if that slot is disconnected
        let existingIdx = players.findIndex((p) => p.sessionId === msg.sessionId);
        if (existingIdx === -1) {
          existingIdx = players.findIndex(
            (p) => !p.connected && p.name.toLowerCase() === cleanName.toLowerCase()
          );
        }

        if (existingIdx !== -1) {
          const existing = players[existingIdx];
          existing.connected = true;
          existing.sessionId = msg.sessionId;
          if (match.publicState.phase === 'lobby') {
            existing.name = cleanName;
          }
          ch.playerId = existing.id;

          // Evict any stale channel bound to this same playerId
          for (const [otherId, otherCh] of channelsRef.current.entries()) {
            if (otherId !== channelId && otherCh.playerId === existing.id) {
              otherCh.playerId = null;
              try {
                otherCh.close();
              } catch {
                // ignore
              }
              channelsRef.current.delete(otherId);
            }
          }

          broadcastHostState({
            ...match,
            players,
            publicState: {
              ...match.publicState,
              lastActionText: `${existing.name} reconnected`,
            },
          });
          return;
        }

        // New player joining
        if (match.publicState.phase !== 'lobby') {
          ch.send({
            type: 'kicked',
            reason: 'This match has already started. Wait for the next round.',
          });
          return;
        }

        const uniqueAvatar = pickUniqueAvatarId(
          msg.avatarId,
          players.map((p) => p.avatarId)
        );

        const newPlayer: HostPlayer = {
          id: generateId('pl'),
          sessionId: msg.sessionId,
          name: cleanName,
          avatarId: uniqueAvatar,
          avatarColor: AVATAR_PALETTE[players.length % AVATAR_PALETTE.length],
          isHost: false,
          connected: true,
          cardCount: 0,
          isFinished: false,
          finishRank: null,
          calledUno: false,
          unoVulnerable: false,
          hand: [],
        };
        players.push(newPlayer);
        ch.playerId = newPlayer.id;

        broadcastHostState({
          ...match,
          players,
          publicState: {
            ...match.publicState,
            deckCount: getDeckCountForPlayers(players.length, match.publicState.rules.gameMode),
            lastActionText: `${cleanName} joined the table`,
          },
        });
        return;
      }

      // All subsequent messages require bound playerId
      const playerId = ch.playerId;
      if (!playerId) return;

      if (msg.type === 'update_name') {
        if (match.publicState.phase !== 'lobby') return;
        const cleanName = (msg.name || 'Player').trim().slice(0, 18) || 'Player';
        const players = match.players.map((p) =>
          p.id === playerId ? { ...p, name: cleanName } : p
        );
        broadcastHostState({ ...match, players });
        return;
      }

      if (msg.type === 'update_avatar') {
        if (match.publicState.phase !== 'lobby') return;
        const otherAvatars = match.players
          .filter((p) => p.id !== playerId)
          .map((p) => p.avatarId);
        const uniqueAvatar = pickUniqueAvatarId(msg.avatarId, otherAvatars);
        const players = match.players.map((p) =>
          p.id === playerId ? { ...p, avatarId: uniqueAvatar } : p
        );
        broadcastHostState({ ...match, players });
        return;
      }

      if (msg.type === 'reaction') {
        broadcastReaction({
          id: generateId('rx'),
          playerId,
          emoji: msg.emoji,
          timestamp: Date.now(),
        });
        return;
      }

      if (msg.type === 'chat_send') {
        routeHostChat(match, playerId, msg.id, msg.targetId, msg.text);
        return;
      }

      if (msg.type === 'play_card') {
        const res = applyPlayCard(match, playerId, msg.cardId, msg.chosenColor, msg.swapTargetId);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'play_multi_cards') {
        const res = applyPlayMultipleCards(match, playerId, msg.cardId, msg.swapTargetId);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'choose_first_wild_color') {
        const res = applyChooseFirstWildColor(match, playerId, msg.chosenColor);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'resolve_color_roulette') {
        const res = applyResolveColorRoulette(match, playerId, msg.chosenColor);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'draw_card') {
        const res = applyDrawCard(match, playerId);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'pass_turn') {
        const res = applyPassTurn(match, playerId);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'call_uno') {
        const res = applyCallUno(match, playerId);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'catch_uno') {
        const res = applyCatchUno(match, playerId);
        if (res.error) {
          ch.send({ type: 'error_toast', message: res.error });
          return;
        }
        broadcastHostState(res.match);
      }
    },
    [broadcastHostState, broadcastReaction, routeHostChat]
  );

  // Process action events pushed to Online room by joined players
  const handleOnlineAction = useCallback(
    (senderSessionId: string, msg: ClientToHostMessage) => {
      const match = hostMatchRef.current;
      if (!match) return;

      const sendOnlineError = (message: string) => {
        onlineErrorNonceRef.current += 1;
        broadcastHostState(match, {
          sessionId: senderSessionId,
          message,
          nonce: onlineErrorNonceRef.current,
        });
      };

      if (msg.type === 'hello') {
        const cleanName = (msg.name || 'Player').trim().slice(0, 18) || 'Player';
        const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));

        let existingIdx = players.findIndex((p) => p.sessionId === senderSessionId);
        if (existingIdx === -1) {
          existingIdx = players.findIndex(
            (p) => !p.connected && p.name.toLowerCase() === cleanName.toLowerCase()
          );
        }

        if (existingIdx !== -1) {
          const existing = players[existingIdx];
          existing.connected = true;
          existing.sessionId = senderSessionId;
          if (match.publicState.phase === 'lobby') {
            existing.name = cleanName;
          }
          delete onlineKickedSessionsRef.current[senderSessionId];
          broadcastHostState({
            ...match,
            players,
            publicState: {
              ...match.publicState,
              deckCount: getDeckCountForPlayers(players.length, match.publicState.rules.gameMode),
              lastActionText: `${existing.name} reconnected`,
            },
          });
          return;
        }

        if (match.publicState.phase !== 'lobby') {
          onlineKickedSessionsRef.current[senderSessionId] =
            'This match has already started. Wait for the next round.';
          broadcastHostState(match);
          return;
        }

        const uniqueAvatar = pickUniqueAvatarId(
          msg.avatarId,
          players.map((p) => p.avatarId)
        );
        const newPlayer: HostPlayer = {
          id: generateId('pl'),
          sessionId: senderSessionId,
          name: cleanName,
          avatarId: uniqueAvatar,
          avatarColor: AVATAR_PALETTE[players.length % AVATAR_PALETTE.length],
          isHost: false,
          connected: true,
          cardCount: 0,
          isFinished: false,
          finishRank: null,
          calledUno: false,
          unoVulnerable: false,
          hand: [],
        };
        players.push(newPlayer);
        delete onlineKickedSessionsRef.current[senderSessionId];

        broadcastHostState({
          ...match,
          players,
          publicState: {
            ...match.publicState,
            deckCount: getDeckCountForPlayers(players.length, match.publicState.rules.gameMode),
            lastActionText: `${cleanName} joined the table`,
          },
        });
        return;
      }

      const sender = match.players.find((p) => p.sessionId === senderSessionId);
      if (!sender) return;
      const playerId = sender.id;

      if (msg.type === 'update_name') {
        if (match.publicState.phase !== 'lobby') return;
        const cleanName = (msg.name || 'Player').trim().slice(0, 18) || 'Player';
        const players = match.players.map((p) =>
          p.id === playerId ? { ...p, name: cleanName } : p
        );
        broadcastHostState({ ...match, players });
        return;
      }

      if (msg.type === 'update_avatar') {
        if (match.publicState.phase !== 'lobby') return;
        const otherAvatars = match.players
          .filter((p) => p.id !== playerId)
          .map((p) => p.avatarId);
        const uniqueAvatar = pickUniqueAvatarId(msg.avatarId, otherAvatars);
        const players = match.players.map((p) =>
          p.id === playerId ? { ...p, avatarId: uniqueAvatar } : p
        );
        broadcastHostState({ ...match, players });
        return;
      }

      if (msg.type === 'reaction') {
        broadcastReaction({
          id: generateId('rx'),
          playerId,
          emoji: msg.emoji,
          timestamp: Date.now(),
        });
        return;
      }

      if (msg.type === 'chat_send') {
        routeHostChat(match, playerId, msg.id, msg.targetId, msg.text);
        return;
      }

      if (msg.type === 'play_card') {
        const res = applyPlayCard(match, playerId, msg.cardId, msg.chosenColor, msg.swapTargetId);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'play_multi_cards') {
        const res = applyPlayMultipleCards(match, playerId, msg.cardId, msg.swapTargetId);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'choose_first_wild_color') {
        const res = applyChooseFirstWildColor(match, playerId, msg.chosenColor);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'resolve_color_roulette') {
        const res = applyResolveColorRoulette(match, playerId, msg.chosenColor);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'draw_card') {
        const res = applyDrawCard(match, playerId);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'pass_turn') {
        const res = applyPassTurn(match, playerId);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'call_uno') {
        const res = applyCallUno(match, playerId);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
        return;
      }

      if (msg.type === 'catch_uno') {
        const res = applyCatchUno(match, playerId);
        if (res.error) {
          sendOnlineError(res.error);
          return;
        }
        broadcastHostState(res.match);
      }
    },
    [broadcastHostState, broadcastReaction, routeHostChat]
  );

  const registerHostChannel = useCallback(
    (channelId: string, ch: PeerChannel) => {
      channelsRef.current.set(channelId, ch);
    },
    []
  );

  const unregisterHostChannel = useCallback(
    (channelId: string) => {
      const ch = channelsRef.current.get(channelId);
      channelsRef.current.delete(channelId);
      const match = hostMatchRef.current;
      if (ch?.playerId && match) {
        const targetId = ch.playerId;
        const player = match.players.find((p) => p.id === targetId);
        if (player) {
          const players = match.players.map((p) =>
            p.id === targetId ? { ...p, connected: false } : p
          );
          broadcastHostState({
            ...match,
            players,
            publicState: {
              ...match.publicState,
              lastActionText: `${player.name} disconnected (slot saved)`,
            },
          });
        }
      }
    },
    [broadcastHostState]
  );

  // Clean up all connections
  const leaveSession = useCallback(() => {
    intentionallyLeavingRef.current = true;
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    for (const ch of channelsRef.current.values()) {
      try {
        ch.close();
      } catch {
        // ignore
      }
    }
    channelsRef.current.clear();

    for (const pc of offlinePendingPcRef.current.values()) {
      try {
        pc.close();
      } catch {
        // ignore
      }
    }
    offlinePendingPcRef.current.clear();

    if (hostPeerRef.current) {
      try {
        hostPeerRef.current.destroy();
      } catch {
        // ignore
      }
      hostPeerRef.current = null;
    }

    if (guestConnRef.current) {
      try {
        guestConnRef.current.close();
      } catch {
        // ignore
      }
      guestConnRef.current = null;
    }
    if (guestPeerRef.current) {
      try {
        guestPeerRef.current.destroy();
      } catch {
        // ignore
      }
      guestPeerRef.current = null;
    }
    if (guestOfflineDcRef.current) {
      try {
        guestOfflineDcRef.current.close();
      } catch {
        // ignore
      }
      guestOfflineDcRef.current = null;
    }
    if (guestOfflinePcRef.current) {
      try {
        guestOfflinePcRef.current.close();
      } catch {
        // ignore
      }
      guestOfflinePcRef.current = null;
    }

    if (onlineHostRef.current) {
      const handle = onlineHostRef.current;
      onlineHostRef.current = null;
      handle.close().catch(() => {});
    }
    onlineConnectionsRef.current.clear();
    if (onlineGuestRef.current) {
      const handle = onlineGuestRef.current;
      onlineGuestRef.current = null;
      handle.close().catch(() => {});
    }
    onlineKickedSessionsRef.current = {};
    onlineLatestReactionRef.current = null;
    onlineSeenReactionIdRef.current = null;
    onlineSeenErrorNonceRef.current = 0;

    hostMatchRef.current = null;
    guestTargetPinRef.current = null;
    clearActiveRoom();
    clearHostSnapshot();
    setRole('none');
    setStatus('idle');
    setGameState(null);
    setMyPlayerId(null);
    setMyHand([]);
    setChatMessages([]);
    seenChatIdsRef.current.clear();
    setOfflineSlot(null);
    setOfflineGuestAnswer('');
    setErrorMsg(null);
  }, []);

  // Create Host Table (Fast LAN via PeerJS OR Pure Offline Hotspot via Raw RTCPeerConnection)
  const createTable = useCallback(
    (mode: ConnectionMode, restorePin?: string) => {
      leaveSession();
      intentionallyLeavingRef.current = false;
      setRole('host');
      setErrorMsg(null);

      const cleanName = (playerNameRef.current || 'Host').trim().slice(0, 18) || 'Host';

      // Check if restoring snapshot from accidental refresh
      let initialMatch: HostMatchState | null = null;
      if (restorePin) {
        const snap = loadHostSnapshot();
        if (snap) {
          try {
            const parsed = JSON.parse(snap) as HostMatchState;
            if (parsed.publicState.roomPin === restorePin) {
              // Mark non-host players disconnected until they auto-reconnect
              parsed.players = parsed.players.map((p) =>
                p.isHost ? { ...p, connected: true } : { ...p, connected: false }
              );
              initialMatch = syncPublicPlayers(parsed);
            }
          } catch {
            initialMatch = null;
          }
        }
      }

      const pin =
        initialMatch?.publicState.roomPin ||
        restorePin ||
        (mode === 'online' ? generateOnlineRoomCode() : generateRoomPin());

      if (!initialMatch) {
        const hostAvatar = pickUniqueAvatarId(avatarIdRef.current, []);
        const hostPlayer: HostPlayer = {
          id: generateId('pl'),
          sessionId: sessionIdRef.current,
          name: cleanName,
          avatarId: hostAvatar,
          avatarColor: AVATAR_PALETTE[0],
          isHost: true,
          connected: true,
          cardCount: 0,
          isFinished: false,
          finishRank: null,
          calledUno: false,
          unoVulnerable: false,
          hand: [],
        };

        initialMatch = {
          players: [hostPlayer],
          drawPile: [],
          discardPile: [],
          publicState: {
            phase: 'lobby',
            roomPin: pin,
            mode,
            rules: { ...DEFAULT_RULES },
            activeSide: 'LIGHT',
            players: [
              {
                id: hostPlayer.id,
                sessionId: hostPlayer.sessionId,
                name: hostPlayer.name,
                avatarId: hostPlayer.avatarId,
                avatarColor: hostPlayer.avatarColor,
                isHost: true,
                connected: true,
                cardCount: 0,
                isFinished: false,
                finishRank: null,
                calledUno: false,
                unoVulnerable: false,
              },
            ],
            currentPlayerIndex: 0,
            direction: 1,
            topDiscard: null,
            prevDiscard: null,
            topDrawCardOppositeFace: null,
            discardCount: 0,
            drawPileCount: 0,
            activeColor: 'red',
            pendingDrawCount: 0,
            pendingDrawType: null,
            awaitingFirstWildColor: false,
            awaitingColorRoulette: false,
            hasDrawnThisTurn: false,
            finishedRankings: [],
            winnerId: null,
            unoOffender: null,
            lastActionText: 'Table created · Waiting for players',
            lastSoundEvent: null,
            turnNonce: 0,
            turnTimerNonce: 0,
            deckCount: 1,
          },
        };
      }

      if (mode === 'offline') {
        setStatus('connected');
        broadcastHostState(initialMatch);
        saveActiveRoom({ pin, mode: 'offline', isHost: true, updatedAt: Date.now() });
        return;
      }

      if (mode === 'online') {
        setStatus('creating');
        const syncedInitial = syncPublicPlayers(initialMatch);
        hostMatchRef.current = syncedInitial;

        createOnlineHostRoom({
          preferredCode: restorePin || undefined,
          initialState: buildOnlinePayload(syncedInitial),
          connectionsRef: onlineConnectionsRef,
          onAction: handleOnlineAction,
          onGuestDisconnect: (disconnectedSessionId) => {
            const current = hostMatchRef.current;
            if (!current) return;
            const target = current.players.find(
              (p) => p.sessionId === disconnectedSessionId
            );
            if (!target) return;
            const players = current.players.map((p) =>
              p.id === target.id ? { ...p, connected: false } : p
            );
            broadcastHostState({
              ...current,
              players,
              publicState: {
                ...current.publicState,
                lastActionText: `${target.name} disconnected (slot saved)`,
              },
            });
          },
          onConnectionChange: (connected) => {
            if (intentionallyLeavingRef.current) return;
            setStatus(connected ? 'connected' : 'reconnecting');
          },
        })
          .then((handle) => {
            if (intentionallyLeavingRef.current) {
              handle.close().catch(() => {});
              return;
            }
            onlineHostRef.current = handle;
            if (hostMatchRef.current) {
              hostMatchRef.current.publicState.roomPin = handle.roomCode;
              broadcastHostState(hostMatchRef.current);
            }
            setStatus('connected');
            saveActiveRoom({
              pin: handle.roomCode,
              mode: 'online',
              isHost: true,
              updatedAt: Date.now(),
            });
          })
          .catch((err: unknown) => {
            if (intentionallyLeavingRef.current) return;
            const message =
              err instanceof Error ? err.message : 'Unable to create Online room';
            leaveSession();
            setStatus('error');
            setErrorMsg(message);
          });
        return;
      }

      // Fast LAN mode using PeerJS
      setStatus('creating');
      const initLanPeer = (attemptPin: string, triesLeft: number) => {
        const peer = new Peer(`${PEER_PREFIX}${attemptPin}`, {
          debug: 0,
          config: LAN_RTC_CONFIG,
        });
        hostPeerRef.current = peer;

        peer.on('open', () => {
          if (hostPeerRef.current !== peer) return;
          if (initialMatch) {
            initialMatch.publicState.roomPin = attemptPin;
            broadcastHostState(initialMatch);
          }
          setStatus('connected');
          saveActiveRoom({
            pin: attemptPin,
            mode: 'lan',
            isHost: true,
            updatedAt: Date.now(),
          });
        });

        peer.on('connection', (conn) => {
          const chId = generateId('ch');
          conn.on('open', () => {
            registerHostChannel(chId, {
              id: chId,
              playerId: null,
              send: (msg) => {
                if (conn.open) conn.send(msg);
              },
              close: () => conn.close(),
            });
          });
          conn.on('data', (raw) => {
            handleHostIncomingMessage(chId, raw as ClientToHostMessage);
          });
          conn.on('close', () => {
            unregisterHostChannel(chId);
          });
          conn.on('error', () => {
            unregisterHostChannel(chId);
          });
        });

        peer.on('error', (err) => {
          if (err.type === 'unavailable-id' && triesLeft > 0) {
            try {
              peer.destroy();
            } catch {
              // ignore
            }
            const nextPin = generateRoomPin();
            initLanPeer(nextPin, triesLeft - 1);
            return;
          }
          setStatus('error');
          setErrorMsg(
            err.type === 'network' || err.type === 'server-error'
              ? 'Cannot reach LAN room signaling. Switch to "Pure Offline Hotspot" mode for internet-free play.'
              : `Connection error: ${err.message}`
          );
        });
      };

      initLanPeer(pin, 4);
    },
    [
      broadcastHostState,
      buildOnlinePayload,
      handleHostIncomingMessage,
      handleOnlineAction,
      leaveSession,
      registerHostChannel,
      unregisterHostChannel,
    ]
  );

  // Guest handling incoming Host messages
  const handleGuestMessage = useCallback(
    (msg: HostToClientMessage) => {
      if (msg.type === 'state_sync') {
        setGameState(msg.payload.state);
        setMyPlayerId(msg.payload.myPlayerId);
        setMyHand(msg.payload.myHand);
        setStatus('connected');
        setErrorMsg(null);

        if (
          msg.payload.state.lastSoundEvent &&
          msg.payload.state.turnNonce !== lastPlayedNonceRef.current
        ) {
          lastPlayedNonceRef.current = msg.payload.state.turnNonce;
          soundEngine.playEvent(msg.payload.state.lastSoundEvent);
        }
        return;
      }

      if (msg.type === 'reaction_broadcast') {
        pushReaction(msg.reaction);
        return;
      }

      if (msg.type === 'CHAT_PUBLIC') {
        if (gameStateRef.current?.rules.chatEnabled === false) return;
        appendChatMessage(msg, true);
        return;
      }

      if (msg.type === 'CHAT_PRIVATE') {
        if (gameStateRef.current?.rules.chatEnabled === false) return;
        if (
          msg.targetId !== myPlayerIdRef.current &&
          msg.senderId !== myPlayerIdRef.current
        ) {
          return;
        }
        appendChatMessage(msg, true);
        return;
      }

      if (msg.type === 'error_toast') {
        showToast(msg.message);
        return;
      }

      if (msg.type === 'kicked') {
        const reason = msg.reason || 'Removed from table by Host';
        leaveSession();
        setErrorMsg(reason);
      }
    },
    [appendChatMessage, leaveSession, pushReaction, showToast]
  );

  // Join Online Room by 8-digit PIN
  const joinOnlineTable = useCallback(
    (rawCode: string) => {
      const cleanCode = rawCode.replace(/\D/g, '').slice(0, 8);
      if (cleanCode.length !== 8) {
        setErrorMsg('Enter a valid 8-digit Online PIN');
        return;
      }

      leaveSession();
      intentionallyLeavingRef.current = false;
      setRole('guest');
      setStatus('connecting');
      setErrorMsg(null);

      joinOnlineGuestRoom({
        roomCode: cleanCode,
        sessionId: sessionIdRef.current,
        helloMsg: {
          type: 'hello',
          sessionId: sessionIdRef.current,
          name: playerNameRef.current || 'Player',
          avatarId: avatarIdRef.current,
        },
        onState: (synced) => {
          if (intentionallyLeavingRef.current) return;
          const kickReason = synced.kickedSessions?.[sessionIdRef.current];
          if (kickReason) {
            leaveSession();
            setErrorMsg(kickReason);
            return;
          }

          const pid = synced.playerIdBySession[sessionIdRef.current] || null;
          setGameState(synced.publicState);
          setMyPlayerId(pid);
          setMyHand(pid ? synced.hands[pid] || [] : []);
          setStatus('connected');
          setErrorMsg(null);

          if (
            synced.publicState.lastSoundEvent &&
            synced.publicState.turnNonce !== lastPlayedNonceRef.current
          ) {
            lastPlayedNonceRef.current = synced.publicState.turnNonce;
            soundEngine.playEvent(synced.publicState.lastSoundEvent);
          }

          if (
            synced.lastReaction &&
            synced.lastReaction.id !== onlineSeenReactionIdRef.current
          ) {
            onlineSeenReactionIdRef.current = synced.lastReaction.id;
            pushReaction(synced.lastReaction);
          }

          if (
            synced.errorNotice &&
            synced.errorNotice.sessionId === sessionIdRef.current &&
            synced.errorNotice.nonce !== onlineSeenErrorNonceRef.current
          ) {
            onlineSeenErrorNonceRef.current = synced.errorNotice.nonce;
            showToast(synced.errorNotice.message);
          }
        },
        onMessage: handleGuestMessage,
        onRoomMissing: () => {
          if (intentionallyLeavingRef.current) return;
          leaveSession();
          setErrorMsg('Online room was closed by the Host.');
        },
        onConnectionChange: (connected) => {
          if (intentionallyLeavingRef.current) return;
          setStatus(connected ? 'connected' : 'reconnecting');
        },
      })
        .then((handle) => {
          if (intentionallyLeavingRef.current) {
            handle.close().catch(() => {});
            return;
          }
          onlineGuestRef.current = handle;
          saveActiveRoom({
            pin: cleanCode,
            mode: 'online',
            isHost: false,
            updatedAt: Date.now(),
          });
        })
        .catch((err: unknown) => {
          if (intentionallyLeavingRef.current) return;
          const message =
            err instanceof Error ? err.message : 'Unable to join Online room';
          leaveSession();
          setStatus('error');
          setErrorMsg(message);
        });
    },
    [handleGuestMessage, leaveSession, pushReaction, showToast]
  );

  // Join Fast LAN Table by 4-digit PIN
  const joinLanTable = useCallback(
    (rawPin: string) => {
      const cleanPin = rawPin.replace(/\D/g, '').slice(0, 4);
      if (cleanPin.length !== 4) {
        setErrorMsg('Enter a valid 4-digit Room PIN');
        return;
      }

      leaveSession();
      intentionallyLeavingRef.current = false;
      guestTargetPinRef.current = cleanPin;
      setRole('guest');
      setStatus('connecting');
      setErrorMsg(null);

      const connectGuest = () => {
        if (intentionallyLeavingRef.current) return;

        if (guestPeerRef.current) {
          try {
            guestPeerRef.current.destroy();
          } catch {
            // ignore
          }
        }

        const peer = new Peer({
          debug: 0,
          config: LAN_RTC_CONFIG,
        });
        guestPeerRef.current = peer;

        peer.on('open', () => {
          if (guestPeerRef.current !== peer) return;
          const conn = peer.connect(`${PEER_PREFIX}${cleanPin}`, {
            reliable: true,
          });
          guestConnRef.current = conn;

          const timeoutId = window.setTimeout(() => {
            if (!conn.open && !intentionallyLeavingRef.current) {
              setStatus('error');
              setErrorMsg(`No table found with PIN ${cleanPin}. Check the Host's screen and Wi-Fi.`);
            }
          }, 9000);

          conn.on('open', () => {
            window.clearTimeout(timeoutId);
            setStatus('connected');
            setErrorMsg(null);
            saveActiveRoom({
              pin: cleanPin,
              mode: 'lan',
              isHost: false,
              updatedAt: Date.now(),
            });
            conn.send({
              type: 'hello',
              sessionId: sessionIdRef.current,
              name: playerNameRef.current || 'Player',
              avatarId: avatarIdRef.current,
            } satisfies ClientToHostMessage);
          });

          conn.on('data', (raw) => {
            handleGuestMessage(raw as HostToClientMessage);
          });

          conn.on('close', () => {
            window.clearTimeout(timeoutId);
            if (intentionallyLeavingRef.current) return;
            setStatus('reconnecting');
            reconnectTimerRef.current = window.setTimeout(() => {
              connectGuest();
            }, 2200);
          });

          conn.on('error', () => {
            window.clearTimeout(timeoutId);
          });
        });

        peer.on('error', (err) => {
          if (intentionallyLeavingRef.current) return;
          if (err.type === 'peer-unavailable') {
            setStatus('error');
            setErrorMsg(`Table ${cleanPin} not found. Verify the 4-digit PIN with the Host.`);
            return;
          }
          setStatus('reconnecting');
          reconnectTimerRef.current = window.setTimeout(() => {
            connectGuest();
          }, 2500);
        });
      };

      connectGuest();
    },
    [handleGuestMessage, leaveSession]
  );

  // --- PURE OFFLINE HOTSPOT MODE (iceServers: []) ---
  const createOfflineOffer = useCallback(async () => {
    const slotId = generateId('off');
    setOfflineSlot({ slotId, offerToken: '', status: 'gathering' });

    const pc = new RTCPeerConnection({ iceServers: [] });
    offlinePendingPcRef.current.set(slotId, pc);

    const dc = pc.createDataChannel('uno-data', { ordered: true });
    const chId = `off_${slotId}`;

    dc.onopen = () => {
      registerHostChannel(chId, {
        id: chId,
        playerId: null,
        send: (msg) => {
          if (dc.readyState === 'open') {
            dc.send(JSON.stringify(msg));
          }
        },
        close: () => {
          dc.close();
          pc.close();
        },
      });
      setOfflineSlot((prev) =>
        prev && prev.slotId === slotId ? { ...prev, status: 'connected' } : prev
      );
      showToast('Offline player connected!');
    };

    dc.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as ClientToHostMessage;
        handleHostIncomingMessage(chId, parsed);
      } catch {
        // ignore malformed
      }
    };

    dc.onclose = () => {
      unregisterHostChannel(chId);
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    await new Promise<void>((resolve) => {
      if (pc.iceGatheringState === 'complete') {
        resolve();
        return;
      }
      const timer = window.setTimeout(resolve, 1200);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          window.clearTimeout(timer);
          resolve();
        }
      };
    });

    const token = await encodeSignal({
      t: 'o',
      s: pc.localDescription?.sdp || offer.sdp || '',
    });
    setOfflineSlot({ slotId, offerToken: token, status: 'awaiting_answer' });
  }, [handleHostIncomingMessage, registerHostChannel, showToast, unregisterHostChannel]);

  const acceptOfflineAnswer = useCallback(
    async (answerToken: string) => {
      if (!offlineSlot) return;
      const pc = offlinePendingPcRef.current.get(offlineSlot.slotId);
      if (!pc) return;
      try {
        const decoded = await decodeSignal(answerToken);
        if (decoded.t !== 'a') {
          showToast('That looks like an Offer, not an Answer code');
          return;
        }
        await pc.setRemoteDescription({ type: 'answer', sdp: decoded.s });
      } catch {
        showToast('Invalid Answer code — ask guest to copy/show it again');
      }
    },
    [offlineSlot, showToast]
  );

  const joinOfflineWithOffer = useCallback(
    async (offerToken: string) => {
      try {
        const decoded = await decodeSignal(offerToken);
        if (decoded.t !== 'o') {
          setErrorMsg('That looks like an Answer code. Scan or paste the Host Offer code.');
          return;
        }

        leaveSession();
        intentionallyLeavingRef.current = false;
        setRole('guest');
        setStatus('connecting');
        setErrorMsg(null);

        const pc = new RTCPeerConnection({ iceServers: [] });
        guestOfflinePcRef.current = pc;

        pc.ondatachannel = (ev) => {
          const dc = ev.channel;
          guestOfflineDcRef.current = dc;
          dc.onopen = () => {
            setStatus('connected');
            setOfflineGuestAnswer('');
            dc.send(
              JSON.stringify({
                type: 'hello',
                sessionId: sessionIdRef.current,
                name: playerNameRef.current || 'Player',
                avatarId: avatarIdRef.current,
              } satisfies ClientToHostMessage)
            );
          };
          dc.onmessage = (msgEv) => {
            try {
              handleGuestMessage(JSON.parse(String(msgEv.data)) as HostToClientMessage);
            } catch {
              // ignore
            }
          };
          dc.onclose = () => {
            if (!intentionallyLeavingRef.current) {
              setStatus('error');
              setErrorMsg('Disconnected from Offline Host');
            }
          };
        };

        await pc.setRemoteDescription({ type: 'offer', sdp: decoded.s });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        await new Promise<void>((resolve) => {
          if (pc.iceGatheringState === 'complete') {
            resolve();
            return;
          }
          const timer = window.setTimeout(resolve, 1200);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === 'complete') {
              window.clearTimeout(timer);
              resolve();
            }
          };
        });

        const answerToken = await encodeSignal({
          t: 'a',
          s: pc.localDescription?.sdp || answer.sdp || '',
        });
        setOfflineGuestAnswer(answerToken);
      } catch {
        setStatus('error');
        setErrorMsg('Invalid Offer code. Scan or paste the exact Offer from the Host.');
      }
    },
    [handleGuestMessage, leaveSession]
  );

  // Unified action sender (Host executes locally & broadcasts; Guest sends via WebRTC DataChannel)
  const sendAction = useCallback(
    (msg: ClientToHostMessage) => {
      soundEngine.unlock();

      if (role === 'host') {
        const match = hostMatchRef.current;
        if (!match || !myPlayerId) return;

        if (msg.type === 'update_name') {
          if (match.publicState.phase !== 'lobby') return;
          const cleanName = (msg.name || 'Host').trim().slice(0, 18) || 'Host';
          const players = match.players.map((p) =>
            p.id === myPlayerId ? { ...p, name: cleanName } : p
          );
          broadcastHostState({ ...match, players });
          return;
        }
        if (msg.type === 'update_avatar') {
          if (match.publicState.phase !== 'lobby') return;
          const otherAvatars = match.players
            .filter((p) => p.id !== myPlayerId)
            .map((p) => p.avatarId);
          const uniqueAvatar = pickUniqueAvatarId(msg.avatarId, otherAvatars);
          const players = match.players.map((p) =>
            p.id === myPlayerId ? { ...p, avatarId: uniqueAvatar } : p
          );
          broadcastHostState({ ...match, players });
          return;
        }
        if (msg.type === 'reaction') {
          broadcastReaction({
            id: generateId('rx'),
            playerId: myPlayerId,
            emoji: msg.emoji,
            timestamp: Date.now(),
          });
          return;
        }
        if (msg.type === 'chat_send') {
          routeHostChat(match, myPlayerId, msg.id, msg.targetId, msg.text);
          return;
        }
        if (msg.type === 'play_card') {
          const res = applyPlayCard(match, myPlayerId, msg.cardId, msg.chosenColor, msg.swapTargetId);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'play_multi_cards') {
          const res = applyPlayMultipleCards(match, myPlayerId, msg.cardId, msg.swapTargetId);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'choose_first_wild_color') {
          const res = applyChooseFirstWildColor(match, myPlayerId, msg.chosenColor);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'resolve_color_roulette') {
          const res = applyResolveColorRoulette(match, myPlayerId, msg.chosenColor);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'draw_card') {
          const res = applyDrawCard(match, myPlayerId);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'pass_turn') {
          const res = applyPassTurn(match, myPlayerId);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'call_uno') {
          const res = applyCallUno(match, myPlayerId);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        if (msg.type === 'catch_uno') {
          const res = applyCatchUno(match, myPlayerId);
          if (res.error) {
            showToast(res.error);
            return;
          }
          broadcastHostState(res.match);
          return;
        }
        return;
      }

      if (role === 'guest') {
        if (onlineGuestRef.current) {
          onlineGuestRef.current.sendAction(msg).catch(() => {
            showToast('Connection paused — reconnecting...');
          });
        } else if (guestConnRef.current?.open) {
          guestConnRef.current.send(msg);
        } else if (guestOfflineDcRef.current?.readyState === 'open') {
          guestOfflineDcRef.current.send(JSON.stringify(msg));
        } else {
          showToast('Connection paused — reconnecting...');
        }
      }
    },
    [broadcastHostState, broadcastReaction, myPlayerId, role, routeHostChat, showToast]
  );

  // Host-only lobby controls
  const updateHouseRules = useCallback(
    (patch: Partial<HouseRules>) => {
      if (role !== 'host' || !hostMatchRef.current) return;
      const match = hostMatchRef.current;
      if (match.publicState.phase !== 'lobby') return;
      const nextRules = { ...match.publicState.rules, ...patch };
      broadcastHostState({
        ...match,
        publicState: {
          ...match.publicState,
          rules: nextRules,
          deckCount: getDeckCountForPlayers(match.players.length, nextRules.gameMode),
        },
      });
    },
    [broadcastHostState, role]
  );

  const kickPlayer = useCallback(
    (targetPlayerId: string) => {
      if (role !== 'host' || !hostMatchRef.current) return;
      const match = hostMatchRef.current;
      const target = match.players.find((p) => p.id === targetPlayerId);
      if (!target || target.isHost) return;

      for (const [chId, ch] of channelsRef.current.entries()) {
        if (ch.playerId === targetPlayerId) {
          ch.send({ type: 'kicked', reason: 'Removed from the table by the Host' });
          ch.playerId = null;
          window.setTimeout(() => {
            try {
              ch.close();
            } catch {
              // ignore
            }
          }, 100);
          channelsRef.current.delete(chId);
        }
      }

      if (onlineHostRef.current && target.sessionId) {
        onlineKickedSessionsRef.current[target.sessionId] =
          'Removed from the table by the Host';
      }

      const players = match.players.filter((p) => p.id !== targetPlayerId);
      broadcastHostState({
        ...match,
        players,
        publicState: {
          ...match.publicState,
          deckCount: getDeckCountForPlayers(players.length, match.publicState.rules.gameMode),
          lastActionText: `${target.name} was removed from the table`,
        },
      });
    },
    [broadcastHostState, role]
  );

  const startGame = useCallback(() => {
    if (role !== 'host' || !hostMatchRef.current) return;
    soundEngine.unlock();
    const match = hostMatchRef.current;
    if (match.players.length < 2) {
      showToast('Need at least 2 players to deal cards');
      return;
    }
    const started = startNewMatch(
      match.players,
      match.publicState.roomPin,
      match.publicState.mode,
      match.publicState.rules
    );
    broadcastHostState(started);
  }, [broadcastHostState, role, showToast]);

  const returnToLobby = useCallback(() => {
    if (role !== 'host' || !hostMatchRef.current) return;
    const match = hostMatchRef.current;
    const players = match.players.map((p) => ({
      ...p,
      hand: [],
      cardCount: 0,
      isFinished: false,
      isEliminated: false,
      finishRank: null,
      calledUno: false,
      unoVulnerable: false,
    }));
    broadcastHostState({
      players,
      drawPile: [],
      discardPile: [],
      publicState: {
        ...match.publicState,
        phase: 'lobby',
        activeSide: 'LIGHT',
        topDiscard: null,
        prevDiscard: null,
        topDrawCardOppositeFace: null,
        discardCount: 0,
        drawPileCount: 0,
        pendingDrawCount: 0,
        pendingDrawType: null,
        awaitingFirstWildColor: false,
        awaitingColorRoulette: false,
        hasDrawnThisTurn: false,
        finishedRankings: [],
        winnerId: null,
        unoOffender: null,
        lastActionText: 'Returned to lobby',
        lastSoundEvent: null,
        turnTimerNonce: 0,
        deckCount: getDeckCountForPlayers(players.length, match.publicState.rules.gameMode),
      },
    });
  }, [broadcastHostState, role]);

  const sendReaction = useCallback(
    (emoji: ReactionEmoji) => {
      sendAction({ type: 'reaction', emoji });
    },
    [sendAction]
  );

  const sendChatMessage = useCallback(
    (rawText: string, targetId?: string | null) => {
      const currentState = gameStateRef.current;
      const meId = myPlayerIdRef.current;
      if (!currentState || !meId || currentState.rules.chatEnabled === false) return;
      const cleanText = rawText.trim().slice(0, 200);
      if (!cleanText) return;

      const msgId = generateId('chat');
      if (role === 'guest') {
        const me = currentState.players.find((p) => p.id === meId);
        if (!me) return;
        if (!targetId) {
          appendChatMessage(
            {
              type: 'CHAT_PUBLIC',
              id: msgId,
              senderId: me.id,
              senderName: me.name,
              text: cleanText,
              timestamp: Date.now(),
            },
            false
          );
        } else {
          const target = currentState.players.find((p) => p.id === targetId);
          if (!target || target.id === me.id) return;
          appendChatMessage(
            {
              type: 'CHAT_PRIVATE',
              id: msgId,
              senderId: me.id,
              senderName: me.name,
              targetId: target.id,
              targetName: target.name,
              text: cleanText,
              timestamp: Date.now(),
            },
            false
          );
        }
      }

      sendAction({
        type: 'chat_send',
        id: msgId,
        targetId: targetId || null,
        text: cleanText,
      });
    },
    [appendChatMessage, role, sendAction]
  );

  const playCard = useCallback(
    (cardId: string, chosenColor?: CardColor, swapTargetId?: string) => {
      sendAction({ type: 'play_card', cardId, chosenColor, swapTargetId });
    },
    [sendAction]
  );

  const playMultiCards = useCallback(
    (cardId: string, swapTargetId?: string) => {
      sendAction({ type: 'play_multi_cards', cardId, swapTargetId });
    },
    [sendAction]
  );

  const chooseFirstWildColor = useCallback(
    (chosenColor: CardColor) => {
      sendAction({ type: 'choose_first_wild_color', chosenColor });
    },
    [sendAction]
  );

  const resolveColorRoulette = useCallback(
    (chosenColor: CardColor) => {
      sendAction({ type: 'resolve_color_roulette', chosenColor });
    },
    [sendAction]
  );

  const drawCard = useCallback(() => {
    sendAction({ type: 'draw_card' });
  }, [sendAction]);

  const passTurn = useCallback(() => {
    sendAction({ type: 'pass_turn' });
  }, [sendAction]);

  const callUno = useCallback(() => {
    sendAction({ type: 'call_uno' });
  }, [sendAction]);

  const catchUno = useCallback(() => {
    sendAction({ type: 'catch_uno' });
  }, [sendAction]);

  const updateNameInLobby = useCallback(
    (name: string) => {
      sendAction({ type: 'update_name', name });
    },
    [sendAction]
  );

  const updateAvatarInLobby = useCallback(
    (nextAvatarId: AvatarId) => {
      sendAction({ type: 'update_avatar', avatarId: nextAvatarId });
    },
    [sendAction]
  );

  // Host-authoritative 10s turn timer auto-skip enforcement
  const turnTimerEnabled = Boolean(gameState?.rules.turnTimerEnabled);
  const turnTimerNonce = gameState?.turnTimerNonce ?? 0;
  const gamePhase = gameState?.phase;

  useEffect(() => {
    if (role !== 'host' || gamePhase !== 'playing' || !turnTimerEnabled) {
      return;
    }

    const activeTurnTimerNonce = turnTimerNonce;
    const timeoutId = window.setTimeout(() => {
      const current = hostMatchRef.current;
      if (!current) return;
      if (
        current.publicState.phase !== 'playing' ||
        !current.publicState.rules.turnTimerEnabled ||
        (current.publicState.turnTimerNonce ?? 0) !== activeTurnTimerNonce
      ) {
        return;
      }
      const res = applyTimeoutSkip(current);
      broadcastHostState(res.match);
    }, 10000);

    return () => window.clearTimeout(timeoutId);
  }, [role, gamePhase, turnTimerEnabled, turnTimerNonce, broadcastHostState]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
    };
  }, []);

  return {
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
    setErrorMsg,
  };
}
