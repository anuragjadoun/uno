import type { ConnectionMode, TableTheme } from '../types/uno';
import { AVATAR_IDS, isValidAvatarId, type AvatarId } from '../data/avatars';
import { cryptoRandomInt, generateId } from './unoEngine';

const KEYS = {
  SESSION_ID: 'uno_lan_session_id',
  PLAYER_NAME: 'uno_lan_player_name',
  AVATAR_ID: 'uno_lan_avatar_id',
  ACTIVE_ROOM: 'uno_lan_active_room',
  HOST_SNAPSHOT: 'uno_lan_host_snapshot',
  TABLE_THEME: 'uno_table_theme',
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

export function getSavedAvatarId(): AvatarId {
  try {
    const saved = localStorage.getItem(KEYS.AVATAR_ID);
    if (isValidAvatarId(saved)) return saved;
    const picked = AVATAR_IDS[cryptoRandomInt(AVATAR_IDS.length)];
    localStorage.setItem(KEYS.AVATAR_ID, picked);
    return picked;
  } catch {
    return AVATAR_IDS[0];
  }
}

export function saveAvatarId(avatarId: AvatarId): void {
  try {
    localStorage.setItem(KEYS.AVATAR_ID, avatarId);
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

export function getSavedTheme(): TableTheme {
  try {
    const raw = localStorage.getItem(KEYS.TABLE_THEME);
    if (raw === 'velvet' || raw === 'emerald' || raw === 'cream') return raw;
    return 'velvet';
  } catch {
    return 'velvet';
  }
}

export function saveTheme(theme: TableTheme): void {
  try {
    localStorage.setItem(KEYS.TABLE_THEME, theme);
  } catch {
    // ignore
  }
}
