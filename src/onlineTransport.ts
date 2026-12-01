import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getDatabase,
  ref,
  set,
  get,
  push,
  remove,
  onValue,
  onChildAdded,
  onChildRemoved,
  onDisconnect,
  serverTimestamp,
  type Database,
  type Unsubscribe,
} from 'firebase/database';
import type {
  ActiveReaction,
  ClientToHostMessage,
  PublicGameState,
  UnoCard,
} from './types/uno';
import { cryptoRandomInt } from './utils/unoEngine';

/**
 * Paste your Firebase Realtime Database credentials below (or set VITE_FIREBASE_* env vars)
 * to enable the "Online" internet multiplayer tab.
 */
export const firebaseOnlineConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'PASTE_API_KEY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'PASTE_AUTH_DOMAIN',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'PASTE_DATABASE_URL',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'PASTE_PROJECT_ID',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'PASTE_STORAGE_BUCKET',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || 'PASTE_MESSAGING_SENDER_ID',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || 'PASTE_APP_ID',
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

export interface OnlineActionEnvelope {
  sessionId: string;
  msg: ClientToHostMessage;
  ts: number;
}

export function isOnlineFirebaseConfigured(): boolean {
  const { apiKey, databaseURL, projectId } = firebaseOnlineConfig;
  if (!apiKey || !databaseURL || !projectId) return false;
  if (
    apiKey.includes('PASTE_') ||
    databaseURL.includes('PASTE_') ||
    projectId.includes('PASTE_')
  ) {
    return false;
  }
  return databaseURL.startsWith('https://') || databaseURL.startsWith('http://');
}

export function generateOnlineRoomCode(): string {
  return String(10000 + cryptoRandomInt(90000));
}

function getOnlineDb(): Database {
  if (!isOnlineFirebaseConfigured()) {
    throw new Error(
      'Online mode is not configured yet. Add your Firebase Realtime Database credentials in src/onlineTransport.ts.'
    );
  }
  const app: FirebaseApp = getApps().length
    ? getApp()
    : initializeApp(firebaseOnlineConfig);
  return getDatabase(app);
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

export async function createOnlineHostRoom(options: {
  preferredCode?: string;
  initialState: OnlineSyncedState;
  onAction: (sessionId: string, msg: ClientToHostMessage) => void;
  onGuestDisconnect: (sessionId: string) => void;
  onConnectionChange: (connected: boolean) => void;
}): Promise<OnlineHostHandle> {
  const db = getOnlineDb();

  let roomCode = options.preferredCode || generateOnlineRoomCode();
  if (!options.preferredCode) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateOnlineRoomCode();
      const existing = await get(ref(db, `rooms/${candidate}/state`));
      if (!existing.exists()) {
        roomCode = candidate;
        break;
      }
    }
  }

  const roomRef = ref(db, `rooms/${roomCode}`);
  const stateRef = ref(db, `rooms/${roomCode}/state`);
  const actionsRef = ref(db, `rooms/${roomCode}/actions`);
  const presenceRef = ref(db, `rooms/${roomCode}/presence`);
  const connectedRef = ref(db, '.info/connected');

  const unsubs: Unsubscribe[] = [];
  let closed = false;

  // Ensure room pin in synced state matches allocated 5-digit code and strip undefined fields for RTDB
  const seedState = JSON.parse(
    JSON.stringify({
      ...options.initialState,
      publicState: {
        ...options.initialState.publicState,
        roomPin: roomCode,
      },
      updatedAt: Date.now(),
    })
  ) as OnlineSyncedState;

  await set(stateRef, seedState);

  const disconnectHook = onDisconnect(roomRef);
  await disconnectHook.remove();

  unsubs.push(
    onValue(connectedRef, (snap) => {
      if (closed) return;
      const isConn = Boolean(snap.val());
      options.onConnectionChange(isConn);
      if (isConn) {
        onDisconnect(roomRef).remove().catch(() => {});
      }
    })
  );

  unsubs.push(
    onChildAdded(actionsRef, (snap) => {
      if (closed) return;
      const val = snap.val() as OnlineActionEnvelope | null;
      remove(snap.ref).catch(() => {});
      if (val && val.sessionId && val.msg) {
        options.onAction(val.sessionId, val.msg);
      }
    })
  );

  unsubs.push(
    onChildRemoved(presenceRef, (snap) => {
      if (closed || !snap.key) return;
      options.onGuestDisconnect(snap.key);
    })
  );

  return {
    roomCode,
    publishState: async (nextState: OnlineSyncedState) => {
      if (closed) return;
      const sanitized = JSON.parse(
        JSON.stringify({
          ...nextState,
          updatedAt: Date.now(),
        })
      );
      await set(stateRef, sanitized);
    },
    close: async () => {
      if (closed) return;
      closed = true;
      for (const unsub of unsubs) {
        try {
          unsub();
        } catch {
          // ignore
        }
      }
      try {
        await disconnectHook.cancel();
      } catch {
        // ignore
      }
      try {
        await remove(roomRef);
      } catch {
        // ignore
      }
    },
  };
}

export async function joinOnlineGuestRoom(options: {
  roomCode: string;
  sessionId: string;
  helloMsg: Extract<ClientToHostMessage, { type: 'hello' }>;
  onState: (state: OnlineSyncedState) => void;
  onRoomMissing: () => void;
  onConnectionChange: (connected: boolean) => void;
}): Promise<OnlineGuestHandle> {
  const db = getOnlineDb();
  const cleanCode = options.roomCode.replace(/\D/g, '').slice(0, 5);
  if (cleanCode.length !== 5) {
    throw new Error('Enter a valid 5-digit Online Room Code');
  }

  const stateRef = ref(db, `rooms/${cleanCode}/state`);
  const actionsRef = ref(db, `rooms/${cleanCode}/actions`);
  const myPresenceRef = ref(db, `rooms/${cleanCode}/presence/${options.sessionId}`);
  const connectedRef = ref(db, '.info/connected');

  const initialSnap = await get(stateRef);
  if (!initialSnap.exists()) {
    throw new Error(`Online room ${cleanCode} not found. Check the 5-digit code with the Host.`);
  }

  const unsubs: Unsubscribe[] = [];
  let closed = false;
  let seenInitialState = false;

  await set(myPresenceRef, { connected: true, ts: serverTimestamp() });
  const disconnectHook = onDisconnect(myPresenceRef);
  await disconnectHook.remove();

  unsubs.push(
    onValue(connectedRef, (snap) => {
      if (closed) return;
      const isConn = Boolean(snap.val());
      options.onConnectionChange(isConn);
      if (isConn) {
        set(myPresenceRef, { connected: true, ts: serverTimestamp() }).catch(() => {});
        onDisconnect(myPresenceRef).remove().catch(() => {});
      }
    })
  );

  unsubs.push(
    onValue(stateRef, (snap) => {
      if (closed) return;
      const val = snap.val() as OnlineSyncedState | null;
      if (!val || !val.publicState) {
        if (seenInitialState) {
          options.onRoomMissing();
        }
        return;
      }
      seenInitialState = true;
      const normalized: OnlineSyncedState = {
        ...val,
        hands: val.hands || {},
        playerIdBySession: val.playerIdBySession || {},
        kickedSessions: val.kickedSessions || {},
        publicState: {
          ...val.publicState,
          players: Array.isArray(val.publicState.players)
            ? val.publicState.players
            : Object.values(val.publicState.players || {}),
          finishedRankings: Array.isArray(val.publicState.finishedRankings)
            ? val.publicState.finishedRankings
            : [],
        },
      };
      options.onState(normalized);
    })
  );

  await push(
    actionsRef,
    JSON.parse(
      JSON.stringify({
        sessionId: options.sessionId,
        msg: options.helloMsg,
        ts: Date.now(),
      } satisfies OnlineActionEnvelope)
    )
  );

  return {
    roomCode: cleanCode,
    sendAction: async (msg: ClientToHostMessage) => {
      if (closed) return;
      await push(
        actionsRef,
        JSON.parse(
          JSON.stringify({
            sessionId: options.sessionId,
            msg,
            ts: Date.now(),
          } satisfies OnlineActionEnvelope)
        )
      );
    },
    close: async () => {
      if (closed) return;
      closed = true;
      for (const unsub of unsubs) {
        try {
          unsub();
        } catch {
          // ignore
        }
      }
      try {
        await disconnectHook.cancel();
      } catch {
        // ignore
      }
      try {
        await remove(myPresenceRef);
      } catch {
        // ignore
      }
    },
  };
}
