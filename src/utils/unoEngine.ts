import type {
  CardColor,
  CardValue,
  HostPlayer,
  HouseRules,
  PublicGameState,
  SoundEvent,
  UnoCard,
} from '../types/uno';

export const CARD_COLORS: CardColor[] = ['red', 'yellow', 'green', 'blue'];

export const AVATAR_PALETTE = [
  '#EF4444', // Red
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#84CC16', // Lime
  '#6366F1', // Indigo
  '#14B8A6', // Teal
  '#E11D48', // Rose
];

/**
 * Unbiased cryptographic random integer in [0, max).
 * Uses window.crypto.getRandomValues() with rejection sampling to eliminate modulo bias.
 */
export function cryptoRandomInt(max: number): number {
  if (max <= 1) return 0;
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % max);
  const buf = new Uint32Array(1);
  let rand: number;
  do {
    window.crypto.getRandomValues(buf);
    rand = buf[0];
  } while (rand >= limit);
  return rand % max;
}

export function generateRoomPin(): string {
  return String(1000 + cryptoRandomInt(9000));
}

export function generateId(prefix = 'id'): string {
  const bytes = new Uint8Array(6);
  window.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

/**
 * Strict Triple-Pass Fisher-Yates Shuffle powered by window.crypto.getRandomValues().
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let pass = 0; pass < 3; pass++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = cryptoRandomInt(i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }
  return arr;
}

/**
 * Auto-scaling deck multiplier:
 * 2-5 players -> 1 deck (108 cards)
 * 6-10 players -> 2 decks (216 cards)
 * 11+ players -> 3 decks (324 cards)
 */
export function getDeckCountForPlayers(playerCount: number): number {
  if (playerCount <= 5) return 1;
  if (playerCount <= 10) return 2;
  return 3;
}

/**
 * Builds complete 108-card standard UNO decks.
 * Per deck:
 * - For each color (4): one 0, two each of 1-9, two Skip, two Reverse, two Draw Two (+2) = 25 * 4 = 100
 * - 4 Wild, 4 Wild Draw Four (+4) = 8
 * Total = 108 cards per deck.
 */
export function buildUnoDeck(deckCount: number): UnoCard[] {
  const deck: UnoCard[] = [];
  const pairedNumbers: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const actions: CardValue[] = ['skip', 'reverse', 'draw2'];

  for (let d = 0; d < deckCount; d++) {
    for (const color of CARD_COLORS) {
      deck.push({ id: `d${d}_${color}_0`, color, value: '0' });

      for (const num of pairedNumbers) {
        deck.push({ id: `d${d}_${color}_${num}_a`, color, value: num });
        deck.push({ id: `d${d}_${color}_${num}_b`, color, value: num });
      }

      for (const act of actions) {
        deck.push({ id: `d${d}_${color}_${act}_a`, color, value: act });
        deck.push({ id: `d${d}_${color}_${act}_b`, color, value: act });
      }
    }

    for (let w = 0; w < 4; w++) {
      deck.push({ id: `d${d}_wild_${w}`, color: 'wild', value: 'wild' });
      deck.push({ id: `d${d}_wild4_${w}`, color: 'wild', value: 'wild4' });
    }
  }

  return fisherYatesShuffle(deck);
}

export function formatCardLabel(card: UnoCard): string {
  const colorMap: Record<string, string> = {
    red: 'Red',
    yellow: 'Yellow',
    green: 'Green',
    blue: 'Blue',
    wild: '',
  };
  const valueMap: Record<CardValue, string> = {
    '0': '0',
    '1': '1',
    '2': '2',
    '3': '3',
    '4': '4',
    '5': '5',
    '6': '6',
    '7': '7',
    '8': '8',
    '9': '9',
    skip: 'Skip',
    reverse: 'Reverse',
    draw2: '+2',
    wild: 'Wild',
    wild4: 'Wild +4',
  };
  return `${colorMap[card.color] ? colorMap[card.color] + ' ' : ''}${valueMap[card.value]}`.trim();
}

export function isCardPlayable(
  card: UnoCard,
  topDiscard: UnoCard | null,
  activeColor: CardColor,
  pendingDrawCount: number,
  pendingDrawType: 'draw2' | 'wild4' | null,
  rules: HouseRules,
  awaitingFirstWildColor: boolean
): boolean {
  if (!topDiscard || awaitingFirstWildColor) return false;

  if (pendingDrawCount > 0) {
    if (!rules.stackDrawCards) return false;
    if (pendingDrawType === 'draw2') return card.value === 'draw2';
    if (pendingDrawType === 'wild4') return card.value === 'wild4';
    return false;
  }

  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topDiscard.value) return true;

  return false;
}

export interface HostMatchState {
  publicState: PublicGameState;
  players: HostPlayer[];
  drawPile: UnoCard[];
  discardPile: UnoCard[];
}

function advanceIndex(current: number, step: number, direction: 1 | -1, total: number): number {
  if (total <= 0) return 0;
  return (((current + step * direction) % total) + total) % total;
}

function drawFromPiles(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  count: number
): { drawn: UnoCard[]; drawPile: UnoCard[]; discardPile: UnoCard[]; reshuffled: boolean } {
  let currentDraw = [...drawPile];
  let currentDiscard = [...discardPile];
  const drawn: UnoCard[] = [];
  let reshuffled = false;

  for (let i = 0; i < count; i++) {
    if (currentDraw.length === 0) {
      if (currentDiscard.length <= 1) {
        break; // No cards left anywhere
      }
      const topCard = currentDiscard[currentDiscard.length - 1];
      const recyclable = currentDiscard.slice(0, -1);
      currentDraw = fisherYatesShuffle(recyclable);
      currentDiscard = [topCard];
      reshuffled = true;
    }
    const nextCard = currentDraw.pop();
    if (nextCard) {
      drawn.push(nextCard);
    }
  }

  return { drawn, drawPile: currentDraw, discardPile: currentDiscard, reshuffled };
}

export function startNewMatch(
  existingPlayers: HostPlayer[],
  roomPin: string,
  mode: 'lan' | 'offline',
  rules: HouseRules
): HostMatchState {
  const deckCount = getDeckCountForPlayers(existingPlayers.length);
  let drawPile = buildUnoDeck(deckCount);

  const players: HostPlayer[] = existingPlayers.map((p) => ({
    ...p,
    hand: [],
    cardCount: 0,
    saidUno: false,
  }));

  // Deal starting cards round-robin
  for (let c = 0; c < rules.startingCards; c++) {
    for (let i = 0; i < players.length; i++) {
      const card = drawPile.pop();
      if (card) {
        players[i].hand.push(card);
        players[i].cardCount = players[i].hand.length;
      }
    }
  }

  // First Card Rule: If Wild Draw Four, return to deck and reshuffle until non-Wild4
  let firstCard = drawPile.pop()!;
  while (firstCard.value === 'wild4') {
    drawPile.unshift(firstCard);
    drawPile = fisherYatesShuffle(drawPile);
    firstCard = drawPile.pop()!;
  }

  const discardPile: UnoCard[] = [firstCard];
  let currentPlayerIndex = 0;
  let direction: 1 | -1 = 1;
  let activeColor: CardColor =
    firstCard.color === 'wild' ? CARD_COLORS[cryptoRandomInt(4)] : firstCard.color;
  let pendingDrawCount = 0;
  let pendingDrawType: 'draw2' | 'wild4' | null = null;
  let awaitingFirstWildColor = false;
  let lastActionText = `Match started · First card: ${formatCardLabel(firstCard)}`;

  // Apply first-card effects properly to the first player
  if (firstCard.value === 'skip') {
    const skipped = players[0].name;
    currentPlayerIndex = advanceIndex(0, 1, direction, players.length);
    lastActionText = `First card Skip · ${skipped} skipped, ${players[currentPlayerIndex].name} starts`;
  } else if (firstCard.value === 'reverse') {
    direction = -1;
    if (players.length === 2) {
      // In 2-player UNO, Reverse acts like Skip
      currentPlayerIndex = 1;
      lastActionText = `First card Reverse · ${players[0].name} skipped, ${players[1].name} starts`;
    } else {
      currentPlayerIndex = players.length - 1;
      lastActionText = `First card Reverse · Direction flipped, ${players[currentPlayerIndex].name} starts`;
    }
  } else if (firstCard.value === 'draw2') {
    if (rules.stackDrawCards) {
      pendingDrawCount = 2;
      pendingDrawType = 'draw2';
      lastActionText = `First card +2 · ${players[0].name} must stack +2 or draw 2`;
    } else {
      const res = drawFromPiles(drawPile, discardPile, 2);
      drawPile = res.drawPile;
      players[0].hand.push(...res.drawn);
      players[0].cardCount = players[0].hand.length;
      currentPlayerIndex = advanceIndex(0, 1, direction, players.length);
      lastActionText = `First card +2 · ${players[0].name} drew 2, ${players[currentPlayerIndex].name} starts`;
    }
  } else if (firstCard.value === 'wild') {
    awaitingFirstWildColor = true;
    lastActionText = `First card Wild · ${players[0].name} chooses the starting color`;
  }

  return {
    players,
    drawPile,
    discardPile,
    publicState: {
      phase: 'playing',
      roomPin,
      mode,
      rules,
      players: players.map(({ hand: _hand, ...pub }) => pub),
      currentPlayerIndex,
      direction,
      topDiscard: firstCard,
      prevDiscard: null,
      discardCount: discardPile.length,
      drawPileCount: drawPile.length,
      activeColor,
      pendingDrawCount,
      pendingDrawType,
      awaitingFirstWildColor,
      hasDrawnThisTurn: false,
      unoVulnerablePlayerId: null,
      catchablePlayerId: null,
      winnerId: null,
      lastActionText,
      lastSoundEvent: 'shuffle',
      turnNonce: 1,
      deckCount,
    },
  };
}

export function syncPublicPlayers(match: HostMatchState): HostMatchState {
  return {
    ...match,
    publicState: {
      ...match.publicState,
      players: match.players.map(({ hand: _hand, ...pub }) => ({
        ...pub,
        cardCount: _hand.length,
      })),
      drawPileCount: match.drawPile.length,
      discardCount: match.discardPile.length,
      topDiscard: match.discardPile[match.discardPile.length - 1] ?? null,
      prevDiscard:
        match.discardPile.length >= 2
          ? match.discardPile[match.discardPile.length - 2]
          : null,
    },
  };
}

export function applyChooseFirstWildColor(
  match: HostMatchState,
  playerId: string,
  chosenColor: CardColor
): { match: HostMatchState; error?: string } {
  const { publicState, players } = match;
  if (publicState.phase !== 'playing' || !publicState.awaitingFirstWildColor) {
    return { match, error: 'No wild color selection pending' };
  }
  const currentPlayer = players[publicState.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { match, error: 'Not your turn' };
  }

  const next: HostMatchState = {
    ...match,
    publicState: {
      ...publicState,
      activeColor: chosenColor,
      awaitingFirstWildColor: false,
      lastActionText: `${currentPlayer.name} chose ${chosenColor.toUpperCase()} to start`,
      lastSoundEvent: 'special',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(next) };
}

export function applyPlayCard(
  match: HostMatchState,
  playerId: string,
  cardId: string,
  chosenColor?: CardColor
): { match: HostMatchState; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing') {
    return { match, error: 'Match is not active' };
  }

  const currentPlayer = match.players[publicState.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { match, error: 'Wait for your turn' };
  }

  const cardIdx = currentPlayer.hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) {
    return { match, error: 'Card not found in hand' };
  }

  const card = currentPlayer.hand[cardIdx];
  const valid = isCardPlayable(
    card,
    publicState.topDiscard,
    publicState.activeColor,
    publicState.pendingDrawCount,
    publicState.pendingDrawType,
    publicState.rules,
    publicState.awaitingFirstWildColor
  );

  if (!valid) {
    return { match, error: 'That card cannot be played right now' };
  }

  if (card.color === 'wild' && !chosenColor) {
    return { match, error: 'Please select a color for the Wild card' };
  }

  // Clone mutable structures cleanly
  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const actor = players[publicState.currentPlayerIndex];
  actor.hand.splice(cardIdx, 1);
  actor.cardCount = actor.hand.length;

  // If actor previously left UNO vulnerable and someone else is now playing, promote previous vulnerable to catchable!
  let nextCatchable = publicState.catchablePlayerId;
  if (
    publicState.unoVulnerablePlayerId &&
    publicState.unoVulnerablePlayerId !== actor.id
  ) {
    const prevPlayer = players.find((p) => p.id === publicState.unoVulnerablePlayerId);
    if (prevPlayer && prevPlayer.hand.length === 1 && !prevPlayer.saidUno) {
      nextCatchable = prevPlayer.id;
    }
  } else if (publicState.unoVulnerablePlayerId === actor.id) {
    // Actor played again (e.g. won or drew), clear old vulnerable flag
  }

  // Check if actor just went from 2 -> 1 card
  let nextVulnerable: string | null = null;
  if (actor.hand.length === 1) {
    actor.saidUno = false;
    nextVulnerable = actor.id;
  } else {
    actor.saidUno = false;
  }

  const discardPile = [...match.discardPile, card];
  let drawPile = [...match.drawPile];

  const nextActiveColor: CardColor =
    card.color === 'wild' ? chosenColor! : card.color;

  // Win check!
  if (actor.hand.length === 0) {
    const finished: HostMatchState = {
      players,
      drawPile,
      discardPile,
      publicState: {
        ...publicState,
        phase: 'finished',
        winnerId: actor.id,
        activeColor: nextActiveColor,
        pendingDrawCount: 0,
        pendingDrawType: null,
        hasDrawnThisTurn: false,
        unoVulnerablePlayerId: null,
        catchablePlayerId: null,
        lastActionText: `${actor.name} played ${formatCardLabel(card)} and WON the match!`,
        lastSoundEvent: 'victory',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(finished) };
  }

  let direction = publicState.direction;
  let step = 1;
  let pendingDrawCount = publicState.pendingDrawCount;
  let pendingDrawType = publicState.pendingDrawType;
  let sound: SoundEvent = 'card';
  let actionText = `${actor.name} played ${formatCardLabel(card)}`;

  if (card.value === 'reverse') {
    direction = (direction * -1) as 1 | -1;
    sound = 'special';
    if (players.length === 2) {
      // 2-Player Reverse Rule: acts like Skip, current player goes again
      step = 2;
      actionText = `${actor.name} played ${formatCardLabel(card)} · Extra turn!`;
    } else {
      actionText = `${actor.name} played ${formatCardLabel(card)} · Direction reversed`;
    }
  } else if (card.value === 'skip') {
    step = 2;
    sound = 'special';
    const skippedIdx = advanceIndex(publicState.currentPlayerIndex, 1, direction, players.length);
    actionText = `${actor.name} skipped ${players[skippedIdx].name}`;
  } else if (card.value === 'draw2') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 2;
      pendingDrawType = 'draw2';
      actionText = `${actor.name} played +2 (Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceIndex(publicState.currentPlayerIndex, 1, direction, players.length);
      const res = drawFromPiles(drawPile, discardPile, 2);
      drawPile = res.drawPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx].cardCount = players[targetIdx].hand.length;
      players[targetIdx].saidUno = false;
      if (nextCatchable === players[targetIdx].id) nextCatchable = null;
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with +2`;
    }
  } else if (card.value === 'wild') {
    sound = 'special';
    actionText = `${actor.name} played Wild · Color is ${nextActiveColor.toUpperCase()}`;
  } else if (card.value === 'wild4') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 4;
      pendingDrawType = 'wild4';
      actionText = `${actor.name} played Wild +4 (${nextActiveColor.toUpperCase()}, Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceIndex(publicState.currentPlayerIndex, 1, direction, players.length);
      const res = drawFromPiles(drawPile, discardPile, 4);
      drawPile = res.drawPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx].cardCount = players[targetIdx].hand.length;
      players[targetIdx].saidUno = false;
      if (nextCatchable === players[targetIdx].id) nextCatchable = null;
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with Wild +4 (${nextActiveColor.toUpperCase()})`;
    }
  }

  const nextIndex = advanceIndex(publicState.currentPlayerIndex, step, direction, players.length);

  // If the new current player was somehow catchable or vulnerable, keep catchable intact until caught or they play
  const updated: HostMatchState = {
    players,
    drawPile,
    discardPile,
    publicState: {
      ...publicState,
      currentPlayerIndex: nextIndex,
      direction,
      activeColor: nextActiveColor,
      pendingDrawCount,
      pendingDrawType,
      hasDrawnThisTurn: false,
      unoVulnerablePlayerId: nextVulnerable,
      catchablePlayerId: nextCatchable,
      lastActionText: actionText,
      lastSoundEvent: sound,
      turnNonce: publicState.turnNonce + 1,
    },
  };

  return { match: syncPublicPlayers(updated) };
}

export function applyDrawCard(
  match: HostMatchState,
  playerId: string
): { match: HostMatchState; autoPass?: boolean; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing' || publicState.awaitingFirstWildColor) {
    return { match, error: 'Cannot draw right now' };
  }

  const currentPlayer = match.players[publicState.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { match, error: 'Wait for your turn' };
  }

  // Promote previous vulnerable player to catchable when next player takes a draw action
  let nextCatchable = publicState.catchablePlayerId;
  let nextVulnerable = publicState.unoVulnerablePlayerId;
  if (nextVulnerable && nextVulnerable !== currentPlayer.id) {
    const prevPlayer = match.players.find((p) => p.id === nextVulnerable);
    if (prevPlayer && prevPlayer.hand.length === 1 && !prevPlayer.saidUno) {
      nextCatchable = prevPlayer.id;
    }
    nextVulnerable = null;
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const actor = players[publicState.currentPlayerIndex];

  // Case 1: Drawing pending penalty (+2 / +4 stack)
  if (publicState.pendingDrawCount > 0) {
    const count = publicState.pendingDrawCount;
    const res = drawFromPiles(match.drawPile, match.discardPile, count);
    actor.hand.push(...res.drawn);
    actor.cardCount = actor.hand.length;
    actor.saidUno = false;
    if (nextCatchable === actor.id) nextCatchable = null;
    if (nextVulnerable === actor.id) nextVulnerable = null;

    const nextIndex = advanceIndex(
      publicState.currentPlayerIndex,
      1,
      publicState.direction,
      players.length
    );

    const updated: HostMatchState = {
      players,
      drawPile: res.drawPile,
      discardPile: res.discardPile,
      publicState: {
        ...publicState,
        currentPlayerIndex: nextIndex,
        pendingDrawCount: 0,
        pendingDrawType: null,
        hasDrawnThisTurn: false,
        unoVulnerablePlayerId: nextVulnerable,
        catchablePlayerId: nextCatchable,
        lastActionText: `${actor.name} drew ${res.drawn.length} penalty cards`,
        lastSoundEvent: res.reshuffled ? 'shuffle' : 'card',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // Case 2: Standard single draw (Draw Until Playable OFF and already drew 1 card)
  if (!publicState.rules.drawUntilPlayable && publicState.hasDrawnThisTurn) {
    return { match, error: 'Already drew a card this turn' };
  }

  const res = drawFromPiles(match.drawPile, match.discardPile, 1);
  if (res.drawn.length === 0) {
    // Deck + discard completely exhausted -> pass turn
    const nextIndex = advanceIndex(
      publicState.currentPlayerIndex,
      1,
      publicState.direction,
      players.length
    );
    const updated: HostMatchState = {
      players,
      drawPile: res.drawPile,
      discardPile: res.discardPile,
      publicState: {
        ...publicState,
        currentPlayerIndex: nextIndex,
        hasDrawnThisTurn: false,
        unoVulnerablePlayerId: nextVulnerable,
        catchablePlayerId: nextCatchable,
        lastActionText: `Deck empty · ${actor.name} passed`,
        lastSoundEvent: 'card',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  const drawnCard = res.drawn[0];
  actor.hand.push(drawnCard);
  actor.cardCount = actor.hand.length;
  actor.saidUno = false;
  if (nextCatchable === actor.id) nextCatchable = null;
  if (nextVulnerable === actor.id) nextVulnerable = null;

  const drawnIsPlayable = isCardPlayable(
    drawnCard,
    publicState.topDiscard,
    publicState.activeColor,
    0,
    null,
    publicState.rules,
    false
  );

  // If Draw Until Playable is OFF and drawn card is NOT playable -> advance turn automatically
  if (!publicState.rules.drawUntilPlayable && !drawnIsPlayable) {
    const nextIndex = advanceIndex(
      publicState.currentPlayerIndex,
      1,
      publicState.direction,
      players.length
    );
    const updated: HostMatchState = {
      players,
      drawPile: res.drawPile,
      discardPile: res.discardPile,
      publicState: {
        ...publicState,
        currentPlayerIndex: nextIndex,
        hasDrawnThisTurn: false,
        unoVulnerablePlayerId: nextVulnerable,
        catchablePlayerId: nextCatchable,
        lastActionText: `${actor.name} drew 1 card and passed`,
        lastSoundEvent: res.reshuffled ? 'shuffle' : 'card',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated), autoPass: true };
  }

  // Otherwise player keeps turn (can play drawn card, or draw again if Draw Until Playable is ON)
  const updated: HostMatchState = {
    players,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    publicState: {
      ...publicState,
      hasDrawnThisTurn: true,
      unoVulnerablePlayerId: nextVulnerable,
      catchablePlayerId: nextCatchable,
      lastActionText: drawnIsPlayable
        ? `${actor.name} drew a playable card`
        : `${actor.name} drew a card`,
      lastSoundEvent: res.reshuffled ? 'shuffle' : 'card',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyPassTurn(
  match: HostMatchState,
  playerId: string
): { match: HostMatchState; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing') return { match };

  const currentPlayer = match.players[publicState.currentPlayerIndex];
  if (!currentPlayer || currentPlayer.id !== playerId) {
    return { match, error: 'Not your turn' };
  }

  if (!publicState.hasDrawnThisTurn) {
    return { match, error: 'Draw a card first before passing' };
  }

  const nextIndex = advanceIndex(
    publicState.currentPlayerIndex,
    1,
    publicState.direction,
    match.players.length
  );

  const updated: HostMatchState = {
    ...match,
    publicState: {
      ...publicState,
      currentPlayerIndex: nextIndex,
      hasDrawnThisTurn: false,
      lastActionText: `${currentPlayer.name} passed their turn`,
      lastSoundEvent: 'card',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyCallUno(
  match: HostMatchState,
  playerId: string
): { match: HostMatchState; error?: string } {
  const players = match.players.map((p) => ({ ...p }));
  const actor = players.find((p) => p.id === playerId);
  if (!actor) return { match };

  if (actor.hand.length !== 1) {
    return { match, error: 'You can only call UNO! when down to 1 card' };
  }

  actor.saidUno = true;
  const updated: HostMatchState = {
    ...match,
    players,
    publicState: {
      ...match.publicState,
      unoVulnerablePlayerId:
        match.publicState.unoVulnerablePlayerId === actor.id
          ? null
          : match.publicState.unoVulnerablePlayerId,
      catchablePlayerId:
        match.publicState.catchablePlayerId === actor.id
          ? null
          : match.publicState.catchablePlayerId,
      lastActionText: `${actor.name} shouted UNO!`,
      lastSoundEvent: 'uno',
      turnNonce: match.publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyCatchUno(
  match: HostMatchState,
  catcherId: string,
  targetPlayerId: string
): { match: HostMatchState; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing') return { match };
  if (catcherId === targetPlayerId) return { match, error: 'Cannot catch yourself' };

  const targetIdx = match.players.findIndex((p) => p.id === targetPlayerId);
  const catcher = match.players.find((p) => p.id === catcherId);
  if (targetIdx === -1 || !catcher) return { match };

  const isTargetCatchable =
    publicState.catchablePlayerId === targetPlayerId &&
    match.players[targetIdx].hand.length === 1 &&
    !match.players[targetIdx].saidUno;

  if (!isTargetCatchable) {
    return { match, error: 'Too late — they already called UNO!' };
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const target = players[targetIdx];
  const res = drawFromPiles(match.drawPile, match.discardPile, 2);
  target.hand.push(...res.drawn);
  target.cardCount = target.hand.length;
  target.saidUno = false;

  const updated: HostMatchState = {
    players,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    publicState: {
      ...publicState,
      catchablePlayerId: null,
      unoVulnerablePlayerId:
        publicState.unoVulnerablePlayerId === targetPlayerId
          ? null
          : publicState.unoVulnerablePlayerId,
      lastActionText: `${catcher.name} caught ${target.name} forgetting UNO! (+2 penalty)`,
      lastSoundEvent: 'catch',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}
