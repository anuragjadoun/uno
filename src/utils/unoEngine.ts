import type {
  CardColor,
  CardValue,
  ConnectionMode,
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

export function formatOrdinalRank(rank: number): string {
  const mod100 = rank % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rank}th`;
  switch (rank % 10) {
    case 1:
      return `${rank}st`;
    case 2:
      return `${rank}nd`;
    case 3:
      return `${rank}rd`;
    default:
      return `${rank}th`;
  }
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

export function isSpecialCard(card: UnoCard): boolean {
  return (
    card.value === 'skip' ||
    card.value === 'reverse' ||
    card.value === 'draw2' ||
    card.value === 'wild' ||
    card.value === 'wild4'
  );
}

export function isNumberCard(card: UnoCard): boolean {
  return !isSpecialCard(card) && card.color !== 'wild';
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

/**
 * Advances `steps` active (non-finished) seats from `fromIndex` in `direction`.
 */
function advanceActiveIndex(
  players: readonly HostPlayer[],
  fromIndex: number,
  steps: number,
  direction: 1 | -1
): number {
  const total = players.length;
  if (total === 0) return 0;

  let idx = fromIndex;
  let remaining = steps;
  let guard = 0;
  const maxGuard = total * (steps + 2);

  while (remaining > 0 && guard < maxGuard) {
    idx = (((idx + direction) % total) + total) % total;
    if (!players[idx].isFinished) {
      remaining -= 1;
    }
    guard += 1;
  }
  return idx;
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
        break;
      }
      const topCard = currentDiscard[currentDiscard.length - 1];
      const recyclable = currentDiscard.slice(0, -1).map((c) =>
        c.value === 'wild' || c.value === 'wild4'
          ? { ...c, color: 'wild' as const }
          : c
      );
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

function normalizeUnoFlags(player: HostPlayer): HostPlayer {
  if (player.hand.length >= 2) {
    return {
      ...player,
      cardCount: player.hand.length,
      calledUno: false,
      unoVulnerable: false,
    };
  }
  return {
    ...player,
    cardCount: player.hand.length,
  };
}

export function startNewMatch(
  existingPlayers: HostPlayer[],
  roomPin: string,
  mode: ConnectionMode,
  rules: HouseRules
): HostMatchState {
  const deckCount = getDeckCountForPlayers(existingPlayers.length);
  let drawPile = buildUnoDeck(deckCount);

  const players: HostPlayer[] = existingPlayers.map((p) => ({
    ...p,
    hand: [],
    cardCount: 0,
    calledUno: false,
    unoVulnerable: false,
    isFinished: false,
    finishRank: null,
  }));

  for (let c = 0; c < rules.startingCards; c++) {
    for (let i = 0; i < players.length; i++) {
      const card = drawPile.pop();
      if (card) {
        players[i].hand.push(card);
        players[i].cardCount = players[i].hand.length;
      }
    }
  }

  let firstCard = drawPile.pop()!;
  while (firstCard.value === 'wild4') {
    drawPile.unshift(firstCard);
    drawPile = fisherYatesShuffle(drawPile);
    firstCard = drawPile.pop()!;
  }

  const discardPile: UnoCard[] = [firstCard];
  let currentPlayerIndex = 0;
  let direction: 1 | -1 = 1;
  const activeColor: CardColor =
    firstCard.color === 'wild' ? CARD_COLORS[cryptoRandomInt(4)] : firstCard.color;
  let pendingDrawCount = 0;
  let pendingDrawType: 'draw2' | 'wild4' | null = null;
  let awaitingFirstWildColor = false;
  let lastActionText = `Match started · First card: ${formatCardLabel(firstCard)}`;

  if (firstCard.value === 'skip') {
    const skipped = players[0].name;
    currentPlayerIndex = advanceActiveIndex(players, 0, 1, direction);
    lastActionText = `First card Skip · ${skipped} skipped, ${players[currentPlayerIndex].name} starts`;
  } else if (firstCard.value === 'reverse') {
    direction = -1;
    if (players.length === 2) {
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
      players[0] = normalizeUnoFlags(players[0]);
      currentPlayerIndex = advanceActiveIndex(players, 0, 1, direction);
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
      finishedRankings: [],
      winnerId: null,
      lastActionText,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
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
      players: match.players.map(({ hand, ...pub }) => ({
        ...pub,
        cardCount: hand.length,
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
      lastNoticePlayerId: null,
      lastNoticeKind: null,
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

  const currentIdx = publicState.currentPlayerIndex;
  const currentPlayer = match.players[currentIdx];
  if (!currentPlayer || currentPlayer.id !== playerId || currentPlayer.isFinished) {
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
    return { match, error: "Doesn't match! Pick another card or draw." };
  }

  if (card.color === 'wild' && !chosenColor) {
    return { match, error: 'Please select a color for the Wild card' };
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const actor = players[currentIdx];
  const initialHandLength = actor.hand.length;
  actor.hand.splice(cardIdx, 1);
  actor.cardCount = actor.hand.length;

  const discardPile = [...match.discardPile, card];
  let drawPile = [...match.drawPile];
  const nextActiveColor: CardColor = card.color === 'wild' ? chosenColor! : card.color;

  // Rule 2: Cannot win on a special / action card! Force drawing 1 card after resolving its effect.
  const playedSpecialAsLastCard = actor.hand.length === 0 && isSpecialCard(card);

  // Rule 4: Player finishes ONLY on a standard number card (0-9)
  if (actor.hand.length === 0 && !playedSpecialAsLastCard) {
    const finishedRankings = [...publicState.finishedRankings, actor.id];
    const rank = finishedRankings.length;
    actor.isFinished = true;
    actor.finishRank = rank;
    actor.calledUno = false;
    actor.unoVulnerable = false;

    const remainingActive = players.filter((p) => !p.isFinished);

    if (remainingActive.length <= 1) {
      // Only 1 active player remains -> assign them the final loser rank and end match!
      if (remainingActive.length === 1) {
        const loser = remainingActive[0];
        const loserRank = finishedRankings.length + 1;
        loser.isFinished = true;
        loser.finishRank = loserRank;
        loser.calledUno = false;
        loser.unoVulnerable = false;
        finishedRankings.push(loser.id);
      }

      const finished: HostMatchState = {
        players,
        drawPile,
        discardPile,
        publicState: {
          ...publicState,
          phase: 'finished',
          finishedRankings,
          winnerId: finishedRankings[0] ?? actor.id,
          activeColor: nextActiveColor,
          pendingDrawCount: 0,
          pendingDrawType: null,
          hasDrawnThisTurn: false,
          lastActionText: `🏆 ${actor.name} finished ${formatOrdinalRank(rank)}! Match complete!`,
          lastNoticePlayerId: null,
          lastNoticeKind: null,
          lastSoundEvent: 'victory',
          turnNonce: publicState.turnNonce + 1,
        },
      };
      return { match: syncPublicPlayers(finished) };
    }

    // 2+ active players still remain -> celebrate & advance to next active player
    const nextIndex = advanceActiveIndex(players, currentIdx, 1, publicState.direction);
    if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
      players[nextIndex].calledUno = false;
    }
    const updated: HostMatchState = {
      players,
      drawPile,
      discardPile,
      publicState: {
        ...publicState,
        currentPlayerIndex: nextIndex,
        activeColor: nextActiveColor,
        pendingDrawCount: 0,
        pendingDrawType: null,
        hasDrawnThisTurn: false,
        finishedRankings,
        winnerId: finishedRankings[0] ?? null,
        lastActionText: `🏆 ${actor.name} finished #${rank}! Match continues...`,
        lastNoticePlayerId: null,
        lastNoticeKind: null,
        lastSoundEvent: 'rankup',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // Normal play (or special card played as last card)
  if (playedSpecialAsLastCard) {
    const forcedDraw = drawFromPiles(drawPile, discardPile, 1);
    drawPile = forcedDraw.drawPile;
    actor.hand.push(...forcedDraw.drawn);
    actor.cardCount = actor.hand.length;
    if (actor.hand.length === 1) {
      actor.unoVulnerable = !actor.calledUno;
    } else {
      actor.calledUno = false;
      actor.unoVulnerable = false;
    }
  } else if (actor.hand.length === 1) {
    if (actor.calledUno) {
      actor.unoVulnerable = false;
    } else if (initialHandLength === 2) {
      actor.unoVulnerable = true;
      actor.calledUno = false;
    } else {
      actor.unoVulnerable = false;
      actor.calledUno = false;
    }
  } else {
    actor.calledUno = false;
    actor.unoVulnerable = false;
  }

  const activePlayerCount = players.filter((p) => !p.isFinished).length;
  let direction = publicState.direction;
  let step = 1;
  let pendingDrawCount = publicState.pendingDrawCount;
  let pendingDrawType = publicState.pendingDrawType;
  let sound: SoundEvent = 'card';
  let actionText = `${actor.name} played ${formatCardLabel(card)}`;

  if (card.value === 'reverse') {
    direction = (direction * -1) as 1 | -1;
    sound = 'special';
    if (activePlayerCount === 2) {
      step = 2;
      actionText = `${actor.name} played ${formatCardLabel(card)} · Extra turn!`;
    } else {
      actionText = `${actor.name} played ${formatCardLabel(card)} · Direction reversed`;
    }
  } else if (card.value === 'skip') {
    step = 2;
    sound = 'special';
    const skippedIdx = advanceActiveIndex(players, currentIdx, 1, direction);
    actionText = `${actor.name} skipped ${players[skippedIdx].name}`;
  } else if (card.value === 'draw2') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 2;
      pendingDrawType = 'draw2';
      actionText = `${actor.name} played +2 (Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 2);
      drawPile = res.drawPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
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
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 4);
      drawPile = res.drawPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with Wild +4 (${nextActiveColor.toUpperCase()})`;
    }
  }

  if (playedSpecialAsLastCard) {
    actionText = `${actor.name} played a special card as their last card and had to draw 1 card!`;
  }

  const nextIndex = advanceActiveIndex(players, currentIdx, step, direction);
  if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
    players[nextIndex].calledUno = false;
  }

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
      lastActionText: actionText,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
      lastSoundEvent: sound,
      turnNonce: publicState.turnNonce + 1,
    },
  };

  return { match: syncPublicPlayers(updated) };
}

export function applyPlayMultipleCards(
  match: HostMatchState,
  playerId: string,
  cardId: string
): { match: HostMatchState; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing') {
    return { match, error: 'Match is not active' };
  }

  const currentIdx = publicState.currentPlayerIndex;
  const currentPlayer = match.players[currentIdx];
  if (!currentPlayer || currentPlayer.id !== playerId || currentPlayer.isFinished) {
    return { match, error: 'Wait for your turn' };
  }

  const clickedCard = currentPlayer.hand.find((c) => c.id === cardId);
  if (!clickedCard) {
    return { match, error: 'Card not found in hand' };
  }

  if (!isNumberCard(clickedCard)) {
    return { match, error: 'Only normal number cards (0–9) can be multi-dropped!' };
  }

  const valid = isCardPlayable(
    clickedCard,
    publicState.topDiscard,
    publicState.activeColor,
    publicState.pendingDrawCount,
    publicState.pendingDrawType,
    publicState.rules,
    publicState.awaitingFirstWildColor
  );

  if (!valid) {
    return { match, error: "Doesn't match! Pick another card or draw." };
  }

  const matchingOtherCards = currentPlayer.hand.filter(
    (c) =>
      c.id !== clickedCard.id &&
      c.color === clickedCard.color &&
      c.value === clickedCard.value
  );

  if (matchingOtherCards.length === 0) {
    return { match, error: 'Need 2 or more identical number cards to multi-drop' };
  }

  const droppedCards = [...matchingOtherCards, clickedCard];
  const dropIds = new Set(droppedCards.map((c) => c.id));
  const dropCount = droppedCards.length;

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const actor = players[currentIdx];
  const initialHandLength = actor.hand.length;

  actor.hand = actor.hand.filter((c) => !dropIds.has(c.id));
  actor.cardCount = actor.hand.length;

  const discardPile = [...match.discardPile, ...droppedCards];
  const drawPile = [...match.drawPile];
  const nextActiveColor = clickedCard.color as CardColor;
  const cardLabel = formatCardLabel(clickedCard);

  // Player drops to 0 cards on standard number cards -> legal finish!
  if (actor.hand.length === 0) {
    const finishedRankings = [...publicState.finishedRankings, actor.id];
    const rank = finishedRankings.length;
    actor.isFinished = true;
    actor.finishRank = rank;
    actor.calledUno = false;
    actor.unoVulnerable = false;

    const remainingActive = players.filter((p) => !p.isFinished);

    if (remainingActive.length <= 1) {
      if (remainingActive.length === 1) {
        const loser = remainingActive[0];
        const loserRank = finishedRankings.length + 1;
        loser.isFinished = true;
        loser.finishRank = loserRank;
        loser.calledUno = false;
        loser.unoVulnerable = false;
        finishedRankings.push(loser.id);
      }

      const finished: HostMatchState = {
        players,
        drawPile,
        discardPile,
        publicState: {
          ...publicState,
          phase: 'finished',
          finishedRankings,
          winnerId: finishedRankings[0] ?? actor.id,
          activeColor: nextActiveColor,
          pendingDrawCount: 0,
          pendingDrawType: null,
          hasDrawnThisTurn: false,
          lastActionText: `🏆 ${actor.name} dropped ${dropCount}x ${cardLabel} and finished ${formatOrdinalRank(rank)}! Match complete!`,
          lastNoticePlayerId: null,
          lastNoticeKind: null,
          lastSoundEvent: 'victory',
          turnNonce: publicState.turnNonce + 1,
        },
      };
      return { match: syncPublicPlayers(finished) };
    }

    const nextIndex = advanceActiveIndex(players, currentIdx, 1, publicState.direction);
    if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
      players[nextIndex].calledUno = false;
    }
    const updated: HostMatchState = {
      players,
      drawPile,
      discardPile,
      publicState: {
        ...publicState,
        currentPlayerIndex: nextIndex,
        activeColor: nextActiveColor,
        pendingDrawCount: 0,
        pendingDrawType: null,
        hasDrawnThisTurn: false,
        finishedRankings,
        winnerId: finishedRankings[0] ?? null,
        lastActionText: `🏆 ${actor.name} dropped ${dropCount}x ${cardLabel} and finished #${rank}! Match continues...`,
        lastNoticePlayerId: null,
        lastNoticeKind: null,
        lastSoundEvent: 'rankup',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // UNO edge-case safety: only vulnerable if started with exact 2 cards (impossible for >=2 multi-drop to leave 1)
  if (actor.hand.length === 1 && initialHandLength === 2 && !actor.calledUno) {
    actor.unoVulnerable = true;
  } else {
    actor.calledUno = false;
    actor.unoVulnerable = false;
  }

  const nextIndex = advanceActiveIndex(players, currentIdx, 1, publicState.direction);
  if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
    players[nextIndex].calledUno = false;
  }
  const updated: HostMatchState = {
    players,
    drawPile,
    discardPile,
    publicState: {
      ...publicState,
      currentPlayerIndex: nextIndex,
      activeColor: nextActiveColor,
      hasDrawnThisTurn: false,
      lastActionText: `${actor.name} dropped ${dropCount}x ${cardLabel} together!`,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
      lastSoundEvent: 'card',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyDrawCard(
  match: HostMatchState,
  playerId: string
): { match: HostMatchState; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing' || publicState.awaitingFirstWildColor) {
    return { match, error: 'Cannot draw right now' };
  }

  const currentIdx = publicState.currentPlayerIndex;
  const currentPlayer = match.players[currentIdx];
  if (!currentPlayer || currentPlayer.id !== playerId || currentPlayer.isFinished) {
    return { match, error: 'Wait for your turn' };
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));

  // Case 1: Drawing pending penalty (+2 / +4 stack)
  if (publicState.pendingDrawCount > 0) {
    const count = publicState.pendingDrawCount;
    const res = drawFromPiles(match.drawPile, match.discardPile, count);
    players[currentIdx].hand.push(...res.drawn);
    players[currentIdx] = normalizeUnoFlags(players[currentIdx]);

    const nextIndex = advanceActiveIndex(players, currentIdx, 1, publicState.direction);
    if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
      players[nextIndex].calledUno = false;
    }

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
        lastActionText: `${players[currentIdx].name} drew ${res.drawn.length} penalty cards`,
        lastNoticePlayerId: null,
        lastNoticeKind: null,
        lastSoundEvent: res.reshuffled ? 'shuffle' : 'card',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // Case 2: Strict 1-card voluntary draw limit per turn
  if (publicState.hasDrawnThisTurn) {
    return { match, error: 'Draw Pile locked — play a card or tap Pass Turn' };
  }

  const res = drawFromPiles(match.drawPile, match.discardPile, 1);
  if (res.drawn.length === 0) {
    if (players[currentIdx].hand.length >= 2) {
      players[currentIdx].calledUno = false;
    }
    const nextIndex = advanceActiveIndex(players, currentIdx, 1, publicState.direction);
    if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
      players[nextIndex].calledUno = false;
    }
    const updated: HostMatchState = {
      players,
      drawPile: res.drawPile,
      discardPile: res.discardPile,
      publicState: {
        ...publicState,
        currentPlayerIndex: nextIndex,
        hasDrawnThisTurn: false,
        lastActionText: `Deck empty · ${players[currentIdx].name} passed`,
        lastNoticePlayerId: null,
        lastNoticeKind: null,
        lastSoundEvent: 'card',
        turnNonce: publicState.turnNonce + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  players[currentIdx].hand.push(res.drawn[0]);
  players[currentIdx] = normalizeUnoFlags(players[currentIdx]);

  const updated: HostMatchState = {
    players,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    publicState: {
      ...publicState,
      hasDrawnThisTurn: true,
      lastActionText: `${players[currentIdx].name} drew 1 card`,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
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

  const currentIdx = publicState.currentPlayerIndex;
  const currentPlayer = match.players[currentIdx];
  if (!currentPlayer || currentPlayer.id !== playerId || currentPlayer.isFinished) {
    return { match, error: 'Not your turn' };
  }

  if (!publicState.hasDrawnThisTurn) {
    return { match, error: 'Draw 1 card first before passing' };
  }

  const players = match.players.map((p) => ({ ...p }));
  if (players[currentIdx].hand.length >= 2) {
    players[currentIdx].calledUno = false;
  }

  const nextIndex = advanceActiveIndex(players, currentIdx, 1, publicState.direction);
  if (players[nextIndex] && players[nextIndex].hand.length >= 2) {
    players[nextIndex].calledUno = false;
  }

  const updated: HostMatchState = {
    ...match,
    players,
    publicState: {
      ...publicState,
      currentPlayerIndex: nextIndex,
      hasDrawnThisTurn: false,
      lastActionText: `${currentPlayer.name} passed their turn`,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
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
  if (match.publicState.phase !== 'playing') return { match };

  const players = match.players.map((p) => ({ ...p }));
  const actor = players[match.publicState.currentPlayerIndex];
  if (!actor || actor.id !== playerId || actor.isFinished) {
    return { match, error: 'You can only call UNO on your own turn' };
  }

  if (match.publicState.awaitingFirstWildColor) {
    return { match, error: 'Choose the starting color first' };
  }

  if (actor.hand.length !== 2) {
    return { match, error: 'You need exactly 2 cards to call UNO' };
  }

  if (actor.calledUno) {
    return { match, error: 'You already called UNO!' };
  }

  actor.calledUno = true;
  actor.unoVulnerable = false;

  const updated: HostMatchState = {
    ...match,
    players,
    publicState: {
      ...match.publicState,
      lastActionText: `${actor.name} called UNO!`,
      lastNoticePlayerId: actor.id,
      lastNoticeKind: 'uno',
      lastSoundEvent: 'uno',
      turnNonce: match.publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyCatchUno(
  match: HostMatchState,
  catcherId: string
): { match: HostMatchState; error?: string } {
  const { publicState } = match;
  if (publicState.phase !== 'playing') return { match };

  const catcher = match.players.find((p) => p.id === catcherId);
  if (!catcher) return { match };

  const targetIdx = match.players.findIndex(
    (p) =>
      !p.isFinished &&
      p.id !== catcherId &&
      p.unoVulnerable &&
      p.hand.length === 1 &&
      !p.calledUno
  );

  if (targetIdx === -1) {
    return { match, error: 'No one is vulnerable right now!' };
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const res = drawFromPiles(match.drawPile, match.discardPile, 7);
  players[targetIdx].hand.push(...res.drawn);
  players[targetIdx] = normalizeUnoFlags({
    ...players[targetIdx],
    unoVulnerable: false,
    calledUno: false,
  });

  const updated: HostMatchState = {
    players,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    publicState: {
      ...publicState,
      lastActionText: `CAUGHT! ${players[targetIdx].name} forgot UNO and got +7 cards!`,
      lastNoticePlayerId: players[targetIdx].id,
      lastNoticeKind: 'catch',
      lastSoundEvent: 'catch',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}
