import Peer, { type DataConnection } from 'peerjs';
import type {
  ActiveReaction,
  ClientToHostMessage,
  PublicGameState,
  UnoCard,
} from './types/uno';
import { cryptoRandomInt } from './utils/unoEngine';

const ONLINE_PEER_PREFIX = 'letsplayuno-online-';
const HEARTBEAT_INTERVAL_MS = 3000;
const HEARTBEAT_TIMEOUT_MS = 12000;

const ONLINE_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
  iceCandidatePoolSize: 6,
};

export interface OnlineSyncedState {
  publicState: PublicGameState;
  hands: Record<string, UnoCard[]>;
  playerIdBySession: Record<string, string>;
  lastReaction?: ActiveReaction | null;
  errorNotice?: { sessionId: string; message: string; nonce: number } | null;
  kickedSessions?: Record<string, string>;
  updatedAt: number;
}

type OnlineWireMessage =
  | { type: '__online_action'; sessionId: string; msg: ClientToHostMessage }
  | { type: '__online_state'; state: OnlineSyncedState }
  | { type: '__hb_ping'; t: number }
  | { type: '__hb_pong'; t: number }
  | { type: '__room_closed' };

export function generateOnlineRoomCode(): string {
  return String(10000000 + cryptoRandomInt(90000000));
}

function sanitizeOnlineState(state: OnlineSyncedState): OnlineSyncedState {
  const cloned = JSON.parse(
    JSON.stringify({
      ...state,
      updatedAt: Date.now(),
    })
  ) as OnlineSyncedState;

  return {
    ...cloned,
    hands: cloned.hands || {},
    playerIdBySession: cloned.playerIdBySession || {},
    kickedSessions: cloned.kickedSessions || {},
    publicState: {
      ...cloned.publicState,
      players: Array.isArray(cloned.publicState.players) ? cloned.publicState.players : [],
      finishedRankings: Array.isArray(cloned.publicState.finishedRankings)
        ? cloned.publicState.finishedRankings
        : [],
    },
  };
}

export interface OnlineHostHandle {
  roomCode: string;
  publishState: (state: OnlineSyncedState) => Promise<void>;
  close: () => Promise<void>;
}

export interface OnlineGuestHandle {
  roomCode: string;
  sendAction: (msg: ClientToHostMessage) => Promise<void>;
  close: () => Promise<void>;
}

export function createOnlineHostRoom(options: {
  preferredCode?: string;
  initialState: OnlineSyncedState;
  onAction: (sessionId: string, msg: ClientToHostMessage) => void;
  onGuestDisconnect: (sessionId: string) => void;
  onConnectionChange: (connected: boolean) => void;
}): Promise<OnlineHostHandle> {
  return new Promise((resolve, reject) => {
    let closed = false;
    let settled = false;
    let currentPeer: Peer | null = null;
    let latestState = sanitizeOnlineState(options.initialState);

    const connMeta = new Map<
      DataConnection,
      { sessionId: string | null; lastSeenAt: number }
    >();

    const heartbeatTimer = window.setInterval(() => {
      if (closed) return;
      const now = Date.now();
      for (const [conn, meta] of connMeta.entries()) {
        if (!conn.open) continue;
        if (now - meta.lastSeenAt > HEARTBEAT_TIMEOUT_MS) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          continue;
        }
        try {
          conn.send({ type: '__hb_ping', t: now } satisfies OnlineWireMessage);
        } catch {
          // ignore
        }
      }
    }, HEARTBEAT_INTERVAL_MS);

    const cleanupPeer = () => {
      window.clearInterval(heartbeatTimer);
      for (const conn of connMeta.keys()) {
        try {
          if (conn.open) {
            conn.send({ type: '__room_closed' } satisfies OnlineWireMessage);
          }
          conn.close();
        } catch {
          // ignore
        }
      }
      connMeta.clear();
      if (currentPeer) {
        try {
          currentPeer.destroy();
        } catch {
          // ignore
        }
        currentPeer = null;
      }
    };

    const startHostPeer = (attemptCode: string, retriesLeft: number) => {
      if (closed) return;
      const peer = new Peer(`${ONLINE_PEER_PREFIX}${attemptCode}`, {
        debug: 0,
        config: ONLINE_RTC_CONFIG,
      });
      currentPeer = peer;

      peer.on('open', () => {
        if (closed || currentPeer !== peer) return;
        latestState = sanitizeOnlineState({
          ...latestState,
          publicState: {
            ...latestState.publicState,
            roomPin: attemptCode,
          },
        });
        options.onConnectionChange(true);

        if (!settled) {
          settled = true;
          resolve({
            roomCode: attemptCode,
            publishState: async (nextState: OnlineSyncedState) => {
              if (closed) return;
              latestState = sanitizeOnlineState({
                ...nextState,
                publicState: {
                  ...nextState.publicState,
                  roomPin: attemptCode,
                },
              });
              const packet: OnlineWireMessage = {
                type: '__online_state',
                state: latestState,
              };
              for (const conn of connMeta.keys()) {
                if (conn.open) {
                  try {
                    conn.send(packet);
                  } catch {
                    // ignore
                  }
                }
              }
            },
            close: async () => {
              if (closed) return;
              closed = true;
              cleanupPeer();
            },
          });
        }
      });

      peer.on('connection', (conn) => {
        if (closed) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          return;
        }

        const meta = { sessionId: null as string | null, lastSeenAt: Date.now() };
        connMeta.set(conn, meta);

        const handleDisconnect = () => {
          const existing = connMeta.get(conn);
          connMeta.delete(conn);
          if (closed || !existing?.sessionId) return;

          // Only fire disconnect if no newer open connection holds this sessionId
          for (const [otherConn, otherMeta] of connMeta.entries()) {
            if (otherMeta.sessionId === existing.sessionId && otherConn.open) {
              return;
            }
          }
          options.onGuestDisconnect(existing.sessionId);
        };

        conn.on('open', () => {
          meta.lastSeenAt = Date.now();
          if (latestState) {
            try {
              conn.send({
                type: '__online_state',
                state: latestState,
              } satisfies OnlineWireMessage);
            } catch {
              // ignore
            }
          }
        });

        conn.on('data', (raw) => {
          if (closed) return;
          meta.lastSeenAt = Date.now();
          const packet = raw as OnlineWireMessage;
          if (!packet || typeof packet !== 'object') return;

          if (packet.type === '__hb_ping') {
            if (conn.open) {
              try {
                conn.send({ type: '__hb_pong', t: packet.t } satisfies OnlineWireMessage);
              } catch {
                // ignore
              }
            }
            return;
          }

          if (packet.type === '__hb_pong') {
            return;
          }

          if (packet.type === '__online_action' && packet.sessionId && packet.msg) {
            meta.sessionId = packet.sessionId;
            // Evict stale duplicate connections for this same sessionId
            for (const [otherConn, otherMeta] of connMeta.entries()) {
              if (otherConn !== conn && otherMeta.sessionId === packet.sessionId) {
                otherMeta.sessionId = null;
                connMeta.delete(otherConn);
                try {
                  otherConn.close();
                } catch {
                  // ignore
                }
              }
            }
            options.onAction(packet.sessionId, packet.msg);
          }
        });

        conn.on('close', handleDisconnect);
        conn.on('error', handleDisconnect);
      });

      peer.on('disconnected', () => {
        if (closed) return;
        options.onConnectionChange(false);
        window.setTimeout(() => {
          if (!closed && currentPeer === peer && !peer.destroyed) {
            try {
              peer.reconnect();
            } catch {
              // ignore
            }
          }
        }, 1200);
      });

      peer.on('error', (err) => {
        if (closed) return;
        if (err.type === 'unavailable-id' && !options.preferredCode && retriesLeft > 0) {
          try {
            peer.destroy();
          } catch {
            // ignore
          }
          startHostPeer(generateOnlineRoomCode(), retriesLeft - 1);
          return;
        }

        if (!settled) {
          settled = true;
          closed = true;
          cleanupPeer();
          reject(
            new Error(
              err.type === 'network' || err.type === 'server-error'
                ? 'Unable to reach Online signaling. Check your internet connection and try again.'
                : `Online room error: ${err.message}`
            )
          );
        } else {
          options.onConnectionChange(false);
        }
      });
    };

    startHostPeer(options.preferredCode || generateOnlineRoomCode(), 4);
  });
}

export function joinOnlineGuestRoom(options: {
  roomCode: string;
  sessionId: string;
  helloMsg: Extract<ClientToHostMessage, { type: 'hello' }>;
  onState: (state: OnlineSyncedState) => void;
  onRoomMissing: () => void;
  onConnectionChange: (connected: boolean) => void;
}): Promise<OnlineGuestHandle> {
  const cleanCode = options.roomCode.replace(/\D/g, '').slice(0, 8);
  if (cleanCode.length !== 8) {
    return Promise.reject(new Error('Enter a valid 8-digit Online PIN'));
  }

  return new Promise((resolve, reject) => {
    let closed = false;
    let settled = false;
    let peer: Peer | null = null;
    let activeConn: DataConnection | null = null;
    let reconnectTimer: number | null = null;
    let lastPongAt = Date.now();

    const clearTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    };

    const cleanupAll = () => {
      closed = true;
      clearTimers();
      window.clearInterval(heartbeatTimer);
      if (activeConn) {
        try {
          activeConn.close();
        } catch {
          // ignore
        }
        activeConn = null;
      }
      if (peer) {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
        peer = null;
      }
    };

    const scheduleSilentReconnect = (delayMs = 1800) => {
      if (closed || reconnectTimer !== null) return;
      options.onConnectionChange(false);
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        if (!closed) {
          connectAttempt(false);
        }
      }, delayMs);
    };

    const heartbeatTimer = window.setInterval(() => {
      if (closed || !activeConn || !activeConn.open) return;
      const now = Date.now();
      if (now - lastPongAt > HEARTBEAT_TIMEOUT_MS) {
        try {
          activeConn.close();
        } catch {
          // ignore
        }
        scheduleSilentReconnect(1200);
        return;
      }
      try {
        activeConn.send({ type: '__hb_ping', t: now } satisfies OnlineWireMessage);
      } catch {
        // ignore
      }
    }, HEARTBEAT_INTERVAL_MS);

    const connectAttempt = (isInitialAttempt: boolean) => {
      if (closed) return;

      if (activeConn) {
        try {
          activeConn.close();
        } catch {
          // ignore
        }
        activeConn = null;
      }
      if (peer) {
        try {
          peer.destroy();
        } catch {
          // ignore
        }
        peer = null;
      }

      const nextPeer = new Peer({
        debug: 0,
        config: ONLINE_RTC_CONFIG,
      });
      peer = nextPeer;

      const connectTimeout = window.setTimeout(() => {
        if (closed || peer !== nextPeer) return;
        if (!activeConn?.open) {
          if (isInitialAttempt && !settled) {
            settled = true;
            cleanupAll();
            reject(
              new Error(
                `Online room ${cleanCode} not found or unreachable. Check the 8-digit PIN with the Host.`
              )
            );
          } else {
            scheduleSilentReconnect(2200);
          }
        }
      }, 10000);

      nextPeer.on('open', () => {
        if (closed || peer !== nextPeer) return;
        const conn = nextPeer.connect(`${ONLINE_PEER_PREFIX}${cleanCode}`, {
          reliable: true,
        });
        activeConn = conn;

        conn.on('open', () => {
          window.clearTimeout(connectTimeout);
          if (closed || activeConn !== conn) return;
          lastPongAt = Date.now();
          options.onConnectionChange(true);

          try {
            conn.send({
              type: '__online_action',
              sessionId: options.sessionId,
              msg: options.helloMsg,
            } satisfies OnlineWireMessage);
          } catch {
            // ignore
          }

          if (!settled) {
            settled = true;
            resolve({
              roomCode: cleanCode,
              sendAction: async (msg: ClientToHostMessage) => {
                if (closed) return;
                if (!activeConn || !activeConn.open) {
                  throw new Error('Reconnecting to Online Room...');
                }
                activeConn.send({
                  type: '__online_action',
                  sessionId: options.sessionId,
                  msg,
                } satisfies OnlineWireMessage);
              },
              close: async () => {
                cleanupAll();
              },
            });
          }
        });

        conn.on('data', (raw) => {
          if (closed || activeConn !== conn) return;
          lastPongAt = Date.now();
          const packet = raw as OnlineWireMessage;
          if (!packet || typeof packet !== 'object') return;

          if (packet.type === '__hb_ping') {
            if (conn.open) {
              try {
                conn.send({ type: '__hb_pong', t: packet.t } satisfies OnlineWireMessage);
              } catch {
                // ignore
              }
            }
            return;
          }

          if (packet.type === '__hb_pong') {
            return;
          }

          if (packet.type === '__room_closed') {
            cleanupAll();
            options.onRoomMissing();
            return;
          }

          if (packet.type === '__online_state' && packet.state?.publicState) {
            options.onState(sanitizeOnlineState(packet.state));
          }
        });

        conn.on('close', () => {
          window.clearTimeout(connectTimeout);
          if (closed || activeConn !== conn) return;
          if (settled) {
            scheduleSilentReconnect(1600);
          }
        });

        conn.on('error', () => {
          window.clearTimeout(connectTimeout);
          if (closed || activeConn !== conn) return;
          if (settled) {
            scheduleSilentReconnect(2000);
          }
        });
      });

      nextPeer.on('disconnected', () => {
        if (closed || peer !== nextPeer) return;
        options.onConnectionChange(false);
        window.setTimeout(() => {
          if (!closed && peer === nextPeer && !nextPeer.destroyed) {
            try {
              nextPeer.reconnect();
            } catch {
              scheduleSilentReconnect(2000);
            }
          }
        }, 1200);
      });

      nextPeer.on('error', (err) => {
        window.clearTimeout(connectTimeout);
        if (closed || peer !== nextPeer) return;

        if (err.type === 'peer-unavailable') {
          if (isInitialAttempt && !settled) {
            settled = true;
            cleanupAll();
            reject(
              new Error(`Online room ${cleanCode} not found. Check the 8-digit PIN with the Host.`)
            );
            return;
          }
          // Host signal momentarily unavailable during mobile drop — retry silently a bit slower
          scheduleSilentReconnect(2800);
          return;
        }

        if (isInitialAttempt && !settled) {
          settled = true;
          cleanupAll();
          reject(
            new Error(
              err.type === 'network' || err.type === 'server-error'
                ? 'Cannot reach Online matchmaking. Check your internet connection and try again.'
                : `Online connection error: ${err.message}`
            )
          );
          return;
        }

        scheduleSilentReconnect(2200);
      });
    };

    connectAttempt(true);
  });
}
