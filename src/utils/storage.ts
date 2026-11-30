import type { ConnectionMode } from '../types/uno';
import { generateId } from './unoEngine';

const KEYS = {
  SESSION_ID: 'uno_lan_session_id',
  PLAYER_NAME: 'uno_lan_player_name',
  ACTIVE_ROOM: 'uno_lan_active_room',
  HOST_SNAPSHOT: 'uno_lan_host_snapshot',
};

export interface ActiveRoomSession {
  pin: string;
  mode: ConnectionMode;
  isHost: boolean;
  updatedAt: number;
}

export function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem(KEYS.SESSION_ID);
    if (existing && existing.length >= 6) return existing;
    const fresh = generateId('sess');
    localStorage.setItem(KEYS.SESSION_ID, fresh);
    return fresh;
  } catch {
    return generateId('sess');
  }
}

export function getSavedPlayerName(): string {
  try {
    return localStorage.getItem(KEYS.PLAYER_NAME) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(KEYS.PLAYER_NAME, name);
  } catch {
    // ignore
  }
}

export function saveActiveRoom(room: ActiveRoomSession): void {
  try {
    localStorage.setItem(KEYS.ACTIVE_ROOM, JSON.stringify(room));
  } catch {
    // ignore
  }
}

export function getActiveRoom(): ActiveRoomSession | null {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVE_ROOM);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveRoomSession;
    // Expire saved room after 4 hours
    if (Date.now() - parsed.updatedAt > 4 * 60 * 60 * 1000) {
      localStorage.removeItem(KEYS.ACTIVE_ROOM);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveRoom(): void {
  try {
    localStorage.removeItem(KEYS.ACTIVE_ROOM);
  } catch {
    // ignore
  }
}

export function saveHostSnapshot(snapshotJson: string): void {
  try {
    localStorage.setItem(KEYS.HOST_SNAPSHOT, snapshotJson);
  } catch {
    // ignore
  }
}

export function loadHostSnapshot(): string | null {
  try {
    return localStorage.getItem(KEYS.HOST_SNAPSHOT);
  } catch {
    return null;
  }
}

export function clearHostSnapshot(): void {
  try {
    localStorage.removeItem(KEYS.HOST_SNAPSHOT);
  } catch {
    // ignore
  }
}
