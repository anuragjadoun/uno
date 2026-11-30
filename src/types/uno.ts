export type CardColor = 'red' | 'yellow' | 'green' | 'blue';
export type WildColor = CardColor | 'wild';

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
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: WildColor;
  value: CardValue;
}

export interface HouseRules {
  stackDrawCards: boolean;
  drawUntilPlayable: boolean;
  startingCards: 5 | 7 | 10;
}

export type ConnectionMode = 'lan' | 'offline';
export type GamePhase = 'lobby' | 'playing' | 'finished';
export type ReactionEmoji = '😂' | '🔥' | '😭' | '😱' | '👏';

export interface PublicPlayer {
  id: string;
  sessionId: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  connected: boolean;
  cardCount: number;
  saidUno: boolean;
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

export interface PublicGameState {
  phase: GamePhase;
  roomPin: string;
  mode: ConnectionMode;
  rules: HouseRules;
  players: PublicPlayer[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  topDiscard: UnoCard | null;
  prevDiscard: UnoCard | null;
  discardCount: number;
  drawPileCount: number;
  activeColor: CardColor;
  pendingDrawCount: number;
  pendingDrawType: 'draw2' | 'wild4' | null;
  awaitingFirstWildColor: boolean;
  hasDrawnThisTurn: boolean;
  unoVulnerablePlayerId: string | null;
  catchablePlayerId: string | null;
  winnerId: string | null;
  lastActionText: string;
  lastSoundEvent: SoundEvent | null;
  turnNonce: number;
  deckCount: number;
}

export type SoundEvent =
  | 'shuffle'
  | 'card'
  | 'special'
  | 'uno'
  | 'catch'
  | 'victory'
  | 'reaction';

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
    }
  | {
      type: 'update_name';
      name: string;
    }
  | {
      type: 'play_card';
      cardId: string;
      chosenColor?: CardColor;
    }
  | {
      type: 'choose_first_wild_color';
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
      targetPlayerId: string;
    }
  | {
      type: 'reaction';
      emoji: ReactionEmoji;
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
