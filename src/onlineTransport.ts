import Peer, { type DataConnection } from 'peerjs';
import type {
  ActiveReaction,
  ClientToHostMessage,
  HostToClientMessage,
  PublicGameState,
  UnoCard,
} from './types/uno';
import { cryptoRandomInt } from './utils/unoEngine';

const ONLINE_PEER_PREFIX = 'letsplayuno-online-';
const HEARTBEAT_INTERVAL_MS = 5000;
const HEARTBEAT_TIMEOUT_MS = 15000;

const ONLINE_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
  iceCandidatePoolSize: 4,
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
  | { type: '__online_msg'; msg: HostToClientMessage }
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
  connectionsRef: { current: Map<string, DataConnection> };
  publishState: (state: OnlineSyncedState) => Promise<void>;
  sendToAll: (msg: HostToClientMessage) => void;
  sendToSession: (targetSessionId: string, msg: HostToClientMessage) => void;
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
  connectionsRef?: { current: Map<string, DataConnection> };
  onAction: (sessionId: string, msg: ClientToHostMessage) => void;
  onGuestDisconnect: (sessionId: string) => void;
  onConnectionChange: (connected: boolean) => void;
}): Promise<OnlineHostHandle> {
  return new Promise((resolve, reject) => {
    let closed = false;
    let settled = false;
    let currentPeer: Peer | null = null;
    let latestState = sanitizeOnlineState(options.initialState);

    const connectionsRef = options.connectionsRef || {
      current: new Map<string, DataConnection>(),
    };
    const lastSeenMap = new Map<string, number>();
    const sessionByPeer = new Map<string, string>();
    const peerBySession = new Map<string, string>();

    const heartbeatTimer = window.setInterval(() => {
      if (closed) return;
      const now = Date.now();
      for (const [peerId, conn] of connectionsRef.current.entries()) {
        if (!conn || !conn.open) {
          connectionsRef.current.delete(peerId);
          lastSeenMap.delete(peerId);
          continue;
        }
        const lastSeen = lastSeenMap.get(peerId) ?? now;
        if (now - lastSeen > HEARTBEAT_TIMEOUT_MS) {
          try {
            conn.close();
          } catch {
            // ignore
          }
          connectionsRef.current.delete(peerId);
          lastSeenMap.delete(peerId);
          const sessId = sessionByPeer.get(peerId);
          sessionByPeer.delete(peerId);
          if (sessId && peerBySession.get(sessId) === peerId) {
            peerBySession.delete(sessId);
            options.onGuestDisconnect(sessId);
          }
          continue;
        }
        try {
          conn.send({ type: '__hb_ping', t: now } satisfies OnlineWireMessage);
        } catch {
          // isolated error handling
        }
      }
    }, HEARTBEAT_INTERVAL_MS);

    const cleanupPeer = () => {
      window.clearInterval(heartbeatTimer);
      for (const conn of connectionsRef.current.values()) {
        try {
          if (conn && conn.open) {
            conn.send({ type: '__room_closed' } satisfies OnlineWireMessage);
          }
          conn.close();
        } catch {
          // ignore
        }
      }
      connectionsRef.current.clear();
      lastSeenMap.clear();
      sessionByPeer.clear();
      peerBySession.clear();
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
            connectionsRef,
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
              for (const [peerId, conn] of connectionsRef.current.entries()) {
                if (conn && conn.open) {
                  try {
                    conn.send(packet);
                  } catch {
                    // isolated error handling: one player's slow network never blocks others
                  }
                } else {
                  connectionsRef.current.delete(peerId);
                  lastSeenMap.delete(peerId);
                }
              }
            },
            sendToAll: (msg: HostToClientMessage) => {
              if (closed) return;
              const packet: OnlineWireMessage = { type: '__online_msg', msg };
              for (const [peerId, conn] of connectionsRef.current.entries()) {
                if (conn && conn.open) {
                  try {
                    conn.send(packet);
                  } catch {
                    // isolated error handling
                  }
                } else {
                  connectionsRef.current.delete(peerId);
                  lastSeenMap.delete(peerId);
                }
              }
            },
            sendToSession: (targetSessionId: string, msg: HostToClientMessage) => {
              if (closed || !targetSessionId) return;
              const peerId = peerBySession.get(targetSessionId);
              if (!peerId) return;
              const conn = connectionsRef.current.get(peerId);
              if (conn && conn.open) {
                try {
                  conn.send({ type: '__online_msg', msg } satisfies OnlineWireMessage);
                } catch {
                  // isolated error handling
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

        const peerId = conn.peer;
        connectionsRef.current.set(peerId, conn);
        lastSeenMap.set(peerId, Date.now());

        const handleDisconnect = () => {
          connectionsRef.current.delete(peerId);
          lastSeenMap.delete(peerId);
          const sessId = sessionByPeer.get(peerId);
          sessionByPeer.delete(peerId);
          if (sessId && peerBySession.get(sessId) === peerId) {
            peerBySession.delete(sessId);
            if (!closed) {
              options.onGuestDisconnect(sessId);
            }
          }
        };

        conn.on('open', () => {
          connectionsRef.current.set(peerId, conn);
          lastSeenMap.set(peerId, Date.now());
          if (latestState) {
            if (conn && conn.open) {
              try {
                conn.send({
                  type: '__online_state',
                  state: latestState,
                } satisfies OnlineWireMessage);
              } catch {
                // ignore
              }
            }
            const packet: OnlineWireMessage = {
              type: '__online_state',
              state: latestState,
            };
            for (const [otherPeerId, otherConn] of connectionsRef.current.entries()) {
              if (otherPeerId !== peerId && otherConn && otherConn.open) {
                try {
                  otherConn.send(packet);
                } catch {
                  // ignore
                }
              }
            }
          }
        });

        conn.on('data', (raw) => {
          if (closed) return;
          lastSeenMap.set(peerId, Date.now());
          const packet = raw as OnlineWireMessage;
          if (!packet || typeof packet !== 'object') return;

          if (packet.type === '__hb_ping') {
            if (conn && conn.open) {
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
            sessionByPeer.set(peerId, packet.sessionId);

            // Evict stale duplicate connections for this same sessionId
            const previousPeerId = peerBySession.get(packet.sessionId);
            if (previousPeerId && previousPeerId !== peerId) {
              const prevConn = connectionsRef.current.get(previousPeerId);
              connectionsRef.current.delete(previousPeerId);
              lastSeenMap.delete(previousPeerId);
              sessionByPeer.delete(previousPeerId);
              if (prevConn && prevConn.open) {
                try {
                  prevConn.close();
                } catch {
                  // ignore
                }
              }
            }
            peerBySession.set(packet.sessionId, peerId);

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
  onMessage?: (msg: HostToClientMessage) => void;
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
                if (activeConn && activeConn.open) {
                  try {
                    activeConn.send({
                      type: '__online_action',
                      sessionId: options.sessionId,
                      msg,
                    } satisfies OnlineWireMessage);
                  } catch {
                    // isolated send error
                  }
                }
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

          if (packet.type === '__online_msg' && packet.msg) {
            options.onMessage?.(packet.msg);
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
