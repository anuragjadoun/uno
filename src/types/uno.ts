import type { AvatarId } from '../data/avatars';

export type LightColor = 'red' | 'yellow' | 'green' | 'blue';
export type DarkColor = 'pink' | 'teal' | 'orange' | 'purple';
export type CardColor = LightColor | DarkColor;
export type WildColor = CardColor | 'wild';
export type FlipSide = 'LIGHT' | 'DARK';
export type GameMode = 'normal' | 'flip' | 'no_mercy';

export type CardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'skip_all'
  | 'reverse'
  | 'flip'
  | 'discard_all'
  | 'draw1'
  | 'draw2'
  | 'draw4'
  | 'draw5'
  | 'wild'
  | 'wild2'
  | 'wild4'
  | 'wild_reverse_draw4'
  | 'wild6'
  | 'wild10'
  | 'wild_draw_color'
  | 'wild_color_roulette';

export interface CardFace {
  color: WildColor;
  value: CardValue;
}

export interface UnoCard {
  id: string;
  color: WildColor;
  value: CardValue;
  darkSide?: CardFace;
}

export interface HouseRules {
  gameMode: GameMode;
  stackDrawCards: boolean;
  drawUntilPlayable: boolean;
  startingCards: 5 | 7 | 10;
  turnTimerEnabled?: boolean;
  zeroSevenSwapEnabled?: boolean;
  chatEnabled?: boolean;
}

export type ConnectionMode = 'lan' | 'offline' | 'online';
export type GamePhase = 'lobby' | 'playing' | 'finished';
export type ReactionEmoji = '😂' | '🔥' | '😭' | '😱' | '👏';

export interface PublicPlayer {
  id: string;
  sessionId: string;
  name: string;
  avatarId: AvatarId;
  avatarColor: string;
  isHost: boolean;
  connected: boolean;
  cardCount: number;
  isFinished: boolean;
  isEliminated?: boolean;
  finishRank: number | null;
  calledUno: boolean;
  unoVulnerable: boolean;
}

export interface HostPlayer extends PublicPlayer {
  hand: UnoCard[];
}

export interface ActiveReaction {
  id: string;
  playerId: string;
  emoji: ReactionEmoji;
  timestamp: number;
}

export type PendingDrawType =
  | 'draw1'
  | 'draw2'
  | 'draw4'
  | 'wild2'
  | 'wild4'
  | 'wild_reverse_draw4'
  | 'draw5'
  | 'wild6'
  | 'wild10'
  | null;

export interface UnoOffender {
  playerId: string;
  playerName: string;
  rescueExpiresAt: number;
}

export interface PublicGameState {
  phase: GamePhase;
  roomPin: string;
  mode: ConnectionMode;
  rules: HouseRules;
  activeSide: FlipSide;
  players: PublicPlayer[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  topDiscard: UnoCard | null;
  prevDiscard: UnoCard | null;
  topDrawCardOppositeFace: CardFace | null;
  discardCount: number;
  drawPileCount: number;
  activeColor: CardColor;
  pendingDrawCount: number;
  pendingDrawType: PendingDrawType;
  awaitingFirstWildColor: boolean;
  awaitingColorRoulette?: boolean;
  hasDrawnThisTurn: boolean;
  finishedRankings: string[];
  winnerId: string | null;
  unoOffender: UnoOffender | null;
  lastActionText: string;
  lastNoticePlayerId?: string | null;
  lastNoticeKind?: 'uno' | 'catch' | 'timeout' | 'knockout' | null;
  lastSoundEvent: SoundEvent | null;
  turnNonce: number;
  turnTimerNonce?: number;
  deckCount: number;
}

export type SoundEvent =
  | 'shuffle'
  | 'card'
  | 'special'
  | 'flip'
  | 'uno'
  | 'catch'
  | 'timeout'
  | 'rankup'
  | 'victory'
  | 'reaction'
  | 'chat';

export interface ChatPublicPacket {
  type: 'CHAT_PUBLIC';
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface ChatPrivatePacket {
  type: 'CHAT_PRIVATE';
  id: string;
  senderId: string;
  senderName: string;
  targetId: string;
  targetName: string;
  text: string;
  timestamp: number;
}

export type ChatMessage = ChatPublicPacket | ChatPrivatePacket;

export interface SyncPayload {
  state: PublicGameState;
  myPlayerId: string;
  myHand: UnoCard[];
}

export type ClientToHostMessage =
  | {
      type: 'hello';
      sessionId: string;
      name: string;
      avatarId: AvatarId;
    }
  | {
      type: 'update_name';
      name: string;
    }
  | {
      type: 'update_avatar';
      avatarId: AvatarId;
    }
  | {
      type: 'play_card';
      cardId: string;
      chosenColor?: CardColor;
      swapTargetId?: string;
    }
  | {
      type: 'play_multi_cards';
      cardId: string;
      swapTargetId?: string;
    }
  | {
      type: 'choose_first_wild_color';
      chosenColor: CardColor;
    }
  | {
      type: 'resolve_color_roulette';
      chosenColor: CardColor;
    }
  | {
      type: 'draw_card';
    }
  | {
      type: 'pass_turn';
    }
  | {
      type: 'call_uno';
    }
  | {
      type: 'catch_uno';
    }
  | {
      type: 'reaction';
      emoji: ReactionEmoji;
    }
  | {
      type: 'chat_send';
      id: string;
      targetId?: string | null;
      text: string;
    }
  | {
      type: 'ping';
      t: number;
    };

export type HostToClientMessage =
  | {
      type: 'state_sync';
      payload: SyncPayload;
    }
  | {
      type: 'reaction_broadcast';
      reaction: ActiveReaction;
    }
  | ChatPublicPacket
  | ChatPrivatePacket
  | {
      type: 'kicked';
      reason: string;
    }
  | {
      type: 'error_toast';
      message: string;
    }
  | {
      type: 'pong';
      t: number;
    };
