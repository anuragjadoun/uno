import type {
  CardColor,
  CardFace,
  CardValue,
  ConnectionMode,
  DarkColor,
  FlipSide,
  HostPlayer,
  HouseRules,
  LightColor,
  PendingDrawType,
  PublicGameState,
  SoundEvent,
  UnoCard,
  UnoOffender,
} from '../types/uno';

export const LIGHT_COLORS: LightColor[] = ['red', 'yellow', 'green', 'blue'];
export const DARK_COLORS: DarkColor[] = ['pink', 'teal', 'orange', 'purple'];
export const CARD_COLORS: CardColor[] = LIGHT_COLORS;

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
 * 2-5 players -> 1 deck (108 Normal / 112 Flip)
 * 6-10 players -> 2 decks (216 Normal / 224 Flip)
 * 11+ players -> 3 decks (324 Normal / 336 Flip)
 */
export function getDeckCountForPlayers(playerCount: number): number {
  if (playerCount <= 5) return 1;
  if (playerCount <= 10) return 2;
  return 3;
}

export function getCardFace(card: UnoCard, activeSide: FlipSide = 'LIGHT'): CardFace {
  if (activeSide === 'DARK' && card.darkSide) {
    return card.darkSide;
  }
  return { color: card.color, value: card.value };
}

/**
 * Builds complete 108-card standard UNO decks.
 */
export function buildUnoDeck(deckCount: number): UnoCard[] {
  const deck: UnoCard[] = [];
  const pairedNumbers: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const actions: CardValue[] = ['skip', 'reverse', 'draw2'];

  for (let d = 0; d < deckCount; d++) {
    for (const color of LIGHT_COLORS) {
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

/**
 * Builds complete 112-card dual-sided UNO Flip decks (112 / 224 / 336 cards).
 * Both Light faces (112) and Dark faces (112) are independently shuffled with Fisher-Yates
 * and paired onto double-sided cards before shuffling the full deck.
 */
export function buildUnoFlipDeck(deckCount: number): UnoCard[] {
  const deck: UnoCard[] = [];
  const numbers: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const lightActions: CardValue[] = ['draw1', 'skip', 'reverse', 'flip'];
  const darkActions: CardValue[] = ['draw5', 'skip_all', 'reverse', 'flip'];

  for (let d = 0; d < deckCount; d++) {
    const lightFaces: CardFace[] = [];
    for (const color of LIGHT_COLORS) {
      for (const num of numbers) {
        lightFaces.push({ color, value: num });
        lightFaces.push({ color, value: num });
      }
      for (const act of lightActions) {
        lightFaces.push({ color, value: act });
        lightFaces.push({ color, value: act });
      }
    }
    for (let w = 0; w < 4; w++) {
      lightFaces.push({ color: 'wild', value: 'wild' });
      lightFaces.push({ color: 'wild', value: 'wild2' });
    }

    const darkFaces: CardFace[] = [];
    for (const color of DARK_COLORS) {
      for (const num of numbers) {
        darkFaces.push({ color, value: num });
        darkFaces.push({ color, value: num });
      }
      for (const act of darkActions) {
        darkFaces.push({ color, value: act });
        darkFaces.push({ color, value: act });
      }
    }
    for (let w = 0; w < 4; w++) {
      darkFaces.push({ color: 'wild', value: 'wild' });
      darkFaces.push({ color: 'wild', value: 'wild_draw_color' });
    }

    const shuffledLight = fisherYatesShuffle(lightFaces);
    const shuffledDark = fisherYatesShuffle(darkFaces);

    for (let i = 0; i < shuffledLight.length; i++) {
      deck.push({
        id: `df${d}_${i}`,
        color: shuffledLight[i].color,
        value: shuffledLight[i].value,
        darkSide: shuffledDark[i],
      });
    }
  }

  return fisherYatesShuffle(deck);
}

export function isSpecialCard(card: UnoCard, activeSide: FlipSide = 'LIGHT'): boolean {
  const face = getCardFace(card, activeSide);
  return (
    face.value === 'skip' ||
    face.value === 'skip_all' ||
    face.value === 'reverse' ||
    face.value === 'flip' ||
    face.value === 'draw1' ||
    face.value === 'draw2' ||
    face.value === 'draw5' ||
    face.value === 'wild' ||
    face.value === 'wild2' ||
    face.value === 'wild4' ||
    face.value === 'wild_draw_color'
  );
}

export function isNumberCard(card: UnoCard, activeSide: FlipSide = 'LIGHT'): boolean {
  const face = getCardFace(card, activeSide);
  return !isSpecialCard(card, activeSide) && face.color !== 'wild';
}

export function formatCardLabel(card: UnoCard, activeSide: FlipSide = 'LIGHT'): string {
  const face = getCardFace(card, activeSide);
  const colorMap: Record<string, string> = {
    red: 'Red',
    yellow: 'Yellow',
    green: 'Green',
    blue: 'Blue',
    pink: 'Pink',
    teal: 'Teal',
    orange: 'Orange',
    purple: 'Purple',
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
    skip_all: 'Skip Everyone',
    reverse: 'Reverse',
    flip: 'Flip',
    draw1: '+1',
    draw2: '+2',
    draw5: '+5',
    wild: 'Wild',
    wild2: 'Wild +2',
    wild4: 'Wild +4',
    wild_draw_color: 'Wild Draw Color',
  };
  return `${colorMap[face.color] ? colorMap[face.color] + ' ' : ''}${valueMap[face.value]}`.trim();
}

export function isCardPlayable(
  card: UnoCard,
  topDiscard: UnoCard | null,
  activeColor: CardColor,
  pendingDrawCount: number,
  pendingDrawType: PendingDrawType,
  rules: HouseRules,
  awaitingFirstWildColor: boolean,
  activeSide: FlipSide = 'LIGHT'
): boolean {
  if (!topDiscard || awaitingFirstWildColor) return false;

  const face = getCardFace(card, activeSide);
  const topFace = getCardFace(topDiscard, activeSide);

  if (pendingDrawCount > 0) {
    if (!rules.stackDrawCards) return false;
    if (pendingDrawType === 'draw1') return face.value === 'draw1';
    if (pendingDrawType === 'draw2') return face.value === 'draw2';
    if (pendingDrawType === 'wild2') return face.value === 'wild2';
    if (pendingDrawType === 'wild4') return face.value === 'wild4';
    if (pendingDrawType === 'draw5') return face.value === 'draw5';
    return false;
  }

  if (face.color === 'wild') return true;
  if (face.color === activeColor) return true;
  if (face.value === topFace.value) return true;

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
        c.value === 'wild' || c.value === 'wild4' || c.value === 'wild2'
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

function drawUntilColor(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  targetColor: CardColor,
  activeSide: FlipSide
): { drawn: UnoCard[]; drawPile: UnoCard[]; discardPile: UnoCard[]; reshuffled: boolean } {
  let currentDraw = [...drawPile];
  let currentDiscard = [...discardPile];
  const drawn: UnoCard[] = [];
  let reshuffled = false;

  // Hard cap prevents any theoretical loop if deck is somehow exhausted
  const maxAttempts = currentDraw.length + currentDiscard.length + 5;
  for (let i = 0; i < maxAttempts; i++) {
    const res = drawFromPiles(currentDraw, currentDiscard, 1);
    currentDraw = res.drawPile;
    currentDiscard = res.discardPile;
    if (res.reshuffled) reshuffled = true;
    if (res.drawn.length === 0) break;

    const card = res.drawn[0];
    drawn.push(card);
    if (getCardFace(card, activeSide).color === targetColor) {
      break;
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
  const isFlipMode = rules.gameMode === 'flip';
  const deckCount = getDeckCountForPlayers(existingPlayers.length);
  let drawPile = isFlipMode ? buildUnoFlipDeck(deckCount) : buildUnoDeck(deckCount);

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
  while (
    firstCard.value === 'wild4' ||
    (isFlipMode && firstCard.value === 'wild2')
  ) {
    drawPile.unshift(firstCard);
    drawPile = fisherYatesShuffle(drawPile);
    firstCard = drawPile.pop()!;
  }

  const discardPile: UnoCard[] = [firstCard];
  let activeSide: FlipSide = 'LIGHT';
  let currentPlayerIndex = 0;
  let direction: 1 | -1 = 1;
  let activeColor: CardColor =
    firstCard.color === 'wild' ? LIGHT_COLORS[cryptoRandomInt(4)] : firstCard.color;
  let pendingDrawCount = 0;
  let pendingDrawType: PendingDrawType = null;
  let awaitingFirstWildColor = false;
  let lastActionText = `Match started · First card: ${formatCardLabel(firstCard, activeSide)}`;
  let startSound: SoundEvent = 'shuffle';

  if (isFlipMode && firstCard.value === 'flip') {
    activeSide = 'DARK';
    const flippedFace = getCardFace(firstCard, 'DARK');
    if (flippedFace.color === 'wild') {
      activeColor = DARK_COLORS[cryptoRandomInt(4)];
      awaitingFirstWildColor = true;
      lastActionText = `First card Flip · Flipped to DARK Side! ${players[0].name} chooses the starting color`;
    } else {
      activeColor = flippedFace.color;
      lastActionText = `First card Flip · Flipped to DARK Side! First card: ${formatCardLabel(firstCard, 'DARK')}`;
    }
    startSound = 'flip';
  } else if (firstCard.value === 'skip') {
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
  } else if (firstCard.value === 'draw1') {
    if (rules.stackDrawCards) {
      pendingDrawCount = 1;
      pendingDrawType = 'draw1';
      lastActionText = `First card +1 · ${players[0].name} must stack +1 or draw 1`;
    } else {
      const res = drawFromPiles(drawPile, discardPile, 1);
      drawPile = res.drawPile;
      players[0].hand.push(...res.drawn);
      players[0] = normalizeUnoFlags(players[0]);
      currentPlayerIndex = advanceActiveIndex(players, 0, 1, direction);
      lastActionText = `First card +1 · ${players[0].name} drew 1, ${players[currentPlayerIndex].name} starts`;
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

  const oppositeSide: FlipSide = activeSide === 'LIGHT' ? 'DARK' : 'LIGHT';
  const topDrawCardOppositeFace =
    isFlipMode && drawPile.length > 0
      ? getCardFace(drawPile[drawPile.length - 1], oppositeSide)
      : null;

  return {
    players,
    drawPile,
    discardPile,
    publicState: {
      phase: 'playing',
      roomPin,
      mode,
      rules,
      activeSide,
      players: players.map(({ hand: _hand, ...pub }) => pub),
      currentPlayerIndex,
      direction,
      topDiscard: firstCard,
      prevDiscard: null,
      topDrawCardOppositeFace,
      discardCount: discardPile.length,
      drawPileCount: drawPile.length,
      activeColor,
      pendingDrawCount,
      pendingDrawType,
      awaitingFirstWildColor,
      hasDrawnThisTurn: false,
      finishedRankings: [],
      winnerId: null,
      unoOffender: null,
      lastActionText,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
      lastSoundEvent: startSound,
      turnNonce: 1,
      turnTimerNonce: 1,
      deckCount,
    },
  };
}

export function syncPublicPlayers(match: HostMatchState): HostMatchState {
  const isFlipMode = match.publicState.rules.gameMode === 'flip';
  const activeSide: FlipSide = match.publicState.activeSide ?? 'LIGHT';
  const oppositeSide: FlipSide = activeSide === 'LIGHT' ? 'DARK' : 'LIGHT';
  const topDrawCardOppositeFace =
    isFlipMode && match.drawPile.length > 0
      ? getCardFace(match.drawPile[match.drawPile.length - 1], oppositeSide)
      : null;

  return {
    ...match,
    publicState: {
      ...match.publicState,
      activeSide,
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
      topDrawCardOppositeFace,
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
      lastActionText: `${currentPlayer.name} chose ${chosenColor.toUpperCase()}`,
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

  const activeSide: FlipSide = publicState.activeSide ?? 'LIGHT';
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
  const face = getCardFace(card, activeSide);
  const valid = isCardPlayable(
    card,
    publicState.topDiscard,
    publicState.activeColor,
    publicState.pendingDrawCount,
    publicState.pendingDrawType,
    publicState.rules,
    publicState.awaitingFirstWildColor,
    activeSide
  );

  if (!valid) {
    return { match, error: "Doesn't match! Pick another card or draw." };
  }

  if (face.color === 'wild' && !chosenColor) {
    return { match, error: 'Please select a color for the Wild card' };
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const actor = players[currentIdx];
  const initialHandLength = actor.hand.length;
  actor.hand.splice(cardIdx, 1);
  actor.cardCount = actor.hand.length;

  let discardPile = [...match.discardPile, card];
  let drawPile = [...match.drawPile];
  let nextActiveColor: CardColor = face.color === 'wild' ? chosenColor! : face.color;

  // Rule 2: Cannot win on a special / action card! Force drawing 1 card after resolving its effect.
  const playedSpecialAsLastCard = actor.hand.length === 0 && isSpecialCard(card, activeSide);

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
          unoOffender: null,
          lastActionText: `🏆 ${actor.name} finished ${formatOrdinalRank(rank)}! Match complete!`,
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
        unoOffender: null,
        lastActionText: `🏆 ${actor.name} finished #${rank}! Match continues...`,
        lastNoticePlayerId: null,
        lastNoticeKind: null,
        lastSoundEvent: 'rankup',
        turnNonce: publicState.turnNonce + 1,
        turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // Normal play (or special card played as last card)
  let nextUnoOffender: UnoOffender | null = null;
  if (playedSpecialAsLastCard) {
    const forcedDraw = drawFromPiles(drawPile, discardPile, 1);
    drawPile = forcedDraw.drawPile;
    discardPile = forcedDraw.discardPile;
    actor.hand.push(...forcedDraw.drawn);
    actor.cardCount = actor.hand.length;
    actor.calledUno = false;
    actor.unoVulnerable = false;
    nextUnoOffender = null;
  } else if (actor.hand.length === 1 && initialHandLength === 2) {
    if (actor.calledUno) {
      actor.calledUno = false;
      actor.unoVulnerable = false;
      nextUnoOffender = null;
    } else {
      actor.unoVulnerable = true;
      actor.calledUno = false;
      nextUnoOffender = {
        playerId: actor.id,
        playerName: actor.name,
        rescueExpiresAt: Date.now() + 3000,
      };
    }
  } else {
    actor.calledUno = false;
    actor.unoVulnerable = false;
    nextUnoOffender = null;
  }

  const activePlayerCount = players.filter((p) => !p.isFinished).length;
  let direction = publicState.direction;
  let step = 1;
  let nextSide: FlipSide = activeSide;
  let nextAwaitingFirstWildColor = false;
  let pendingDrawCount = publicState.pendingDrawCount;
  let pendingDrawType = publicState.pendingDrawType;
  let sound: SoundEvent = 'card';
  let actionText = `${actor.name} played ${formatCardLabel(card, activeSide)}`;

  if (face.value === 'reverse') {
    direction = (direction * -1) as 1 | -1;
    sound = 'special';
    if (activePlayerCount === 2) {
      step = 2;
      actionText = `${actor.name} played ${formatCardLabel(card, activeSide)} · Extra turn!`;
    } else {
      actionText = `${actor.name} played ${formatCardLabel(card, activeSide)} · Direction reversed`;
    }
  } else if (face.value === 'skip') {
    step = 2;
    sound = 'special';
    const skippedIdx = advanceActiveIndex(players, currentIdx, 1, direction);
    actionText = `${actor.name} skipped ${players[skippedIdx].name}`;
  } else if (face.value === 'skip_all') {
    step = 0;
    sound = 'special';
    actionText = `${actor.name} played Skip Everyone · Takes another turn!`;
  } else if (face.value === 'flip') {
    nextSide = activeSide === 'LIGHT' ? 'DARK' : 'LIGHT';
    sound = 'flip';
    const flippedTopFace = getCardFace(card, nextSide);
    if (flippedTopFace.color === 'wild') {
      nextActiveColor = (nextSide === 'DARK' ? DARK_COLORS : LIGHT_COLORS)[cryptoRandomInt(4)];
      nextAwaitingFirstWildColor = true;
    } else {
      nextActiveColor = flippedTopFace.color;
    }
    actionText = `🔄 ${actor.name} played FLIP! Everyone flipped to ${nextSide} Side!`;
  } else if (face.value === 'draw1') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 1;
      pendingDrawType = 'draw1';
      actionText = `${actor.name} played +1 (Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 1);
      drawPile = res.drawPile;
      discardPile = res.discardPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with +1`;
    }
  } else if (face.value === 'draw2') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 2;
      pendingDrawType = 'draw2';
      actionText = `${actor.name} played +2 (Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 2);
      drawPile = res.drawPile;
      discardPile = res.discardPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with +2`;
    }
  } else if (face.value === 'draw5') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 5;
      pendingDrawType = 'draw5';
      actionText = `${actor.name} played +5 (Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 5);
      drawPile = res.drawPile;
      discardPile = res.discardPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with +5`;
    }
  } else if (face.value === 'wild') {
    sound = 'special';
    actionText = `${actor.name} played Wild · Color is ${nextActiveColor.toUpperCase()}`;
  } else if (face.value === 'wild2') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 2;
      pendingDrawType = 'wild2';
      actionText = `${actor.name} played Wild +2 (${nextActiveColor.toUpperCase()}, Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 2);
      drawPile = res.drawPile;
      discardPile = res.discardPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with Wild +2 (${nextActiveColor.toUpperCase()})`;
    }
  } else if (face.value === 'wild4') {
    sound = 'special';
    if (publicState.rules.stackDrawCards) {
      pendingDrawCount += 4;
      pendingDrawType = 'wild4';
      actionText = `${actor.name} played Wild +4 (${nextActiveColor.toUpperCase()}, Stack at +${pendingDrawCount})`;
    } else {
      const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
      const res = drawFromPiles(drawPile, discardPile, 4);
      drawPile = res.drawPile;
      discardPile = res.discardPile;
      players[targetIdx].hand.push(...res.drawn);
      players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
      step = 2;
      actionText = `${actor.name} hit ${players[targetIdx].name} with Wild +4 (${nextActiveColor.toUpperCase()})`;
    }
  } else if (face.value === 'wild_draw_color') {
    sound = 'special';
    const targetIdx = advanceActiveIndex(players, currentIdx, 1, direction);
    const res = drawUntilColor(drawPile, discardPile, nextActiveColor, activeSide);
    drawPile = res.drawPile;
    discardPile = res.discardPile;
    players[targetIdx].hand.push(...res.drawn);
    players[targetIdx] = normalizeUnoFlags(players[targetIdx]);
    step = 2;
    actionText = `${actor.name} played Wild Draw ${nextActiveColor.toUpperCase()} · ${players[targetIdx].name} drew ${res.drawn.length} card${res.drawn.length === 1 ? '' : 's'}!`;
  }

  if (playedSpecialAsLastCard) {
    if (face.value === 'flip') {
      actionText = `🔄 ${actor.name} played FLIP as last card (+1 draw)! Everyone flipped to ${nextSide} Side!`;
    } else {
      actionText = `${actor.name} played a special card as their last card and had to draw 1 card!`;
    }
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
      activeSide: nextSide,
      currentPlayerIndex: nextIndex,
      direction,
      activeColor: nextActiveColor,
      pendingDrawCount,
      pendingDrawType,
      awaitingFirstWildColor: nextAwaitingFirstWildColor,
      hasDrawnThisTurn: false,
      unoOffender: nextUnoOffender,
      lastActionText: actionText,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
      lastSoundEvent: sound,
      turnNonce: publicState.turnNonce + 1,
      turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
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

  const activeSide: FlipSide = publicState.activeSide ?? 'LIGHT';
  const currentIdx = publicState.currentPlayerIndex;
  const currentPlayer = match.players[currentIdx];
  if (!currentPlayer || currentPlayer.id !== playerId || currentPlayer.isFinished) {
    return { match, error: 'Wait for your turn' };
  }

  const clickedCard = currentPlayer.hand.find((c) => c.id === cardId);
  if (!clickedCard) {
    return { match, error: 'Card not found in hand' };
  }

  if (!isNumberCard(clickedCard, activeSide)) {
    return { match, error: 'Only normal number cards can be multi-dropped!' };
  }

  const valid = isCardPlayable(
    clickedCard,
    publicState.topDiscard,
    publicState.activeColor,
    publicState.pendingDrawCount,
    publicState.pendingDrawType,
    publicState.rules,
    publicState.awaitingFirstWildColor,
    activeSide
  );

  if (!valid) {
    return { match, error: "Doesn't match! Pick another card or draw." };
  }

  const clickedFace = getCardFace(clickedCard, activeSide);
  const matchingOtherCards = currentPlayer.hand.filter((c) => {
    if (c.id === clickedCard.id) return false;
    const f = getCardFace(c, activeSide);
    return f.color === clickedFace.color && f.value === clickedFace.value;
  });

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
  const nextActiveColor = clickedFace.color as CardColor;
  const cardLabel = formatCardLabel(clickedCard, activeSide);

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
          unoOffender: null,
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
        unoOffender: null,
        lastActionText: `🏆 ${actor.name} dropped ${dropCount}x ${cardLabel} and finished #${rank}! Match continues...`,
        lastNoticePlayerId: null,
        lastNoticeKind: null,
        lastSoundEvent: 'rankup',
        turnNonce: publicState.turnNonce + 1,
        turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // UNO edge-case safety: only vulnerable if started with exact 2 cards (impossible for >=2 multi-drop to leave 1)
  let nextUnoOffender: UnoOffender | null = null;
  if (actor.hand.length === 1 && initialHandLength === 2 && !actor.calledUno) {
    actor.unoVulnerable = true;
    actor.calledUno = false;
    nextUnoOffender = {
      playerId: actor.id,
      playerName: actor.name,
      rescueExpiresAt: Date.now() + 3000,
    };
  } else {
    actor.calledUno = false;
    actor.unoVulnerable = false;
    nextUnoOffender = null;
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
      unoOffender: nextUnoOffender,
      lastActionText: `${actor.name} dropped ${dropCount}x ${cardLabel} together!`,
      lastNoticePlayerId: null,
      lastNoticeKind: null,
      lastSoundEvent: 'card',
      turnNonce: publicState.turnNonce + 1,
      turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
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

  // Case 1: Drawing pending penalty (+1 / +2 / +4 / +5 stack)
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
        turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  // Case 2: Strict 1-card voluntary draw limit per turn
  if (publicState.hasDrawnThisTurn) {
    return { match, error: 'Draw Pile locked — play a card or tap Pass Turn' };
  }

  const actor = players[currentIdx];
  const isFalseUnoCallDraw = actor.hand.length === 2 && actor.calledUno;
  const drawCount = isFalseUnoCallDraw ? 2 : 1;

  const res = drawFromPiles(match.drawPile, match.discardPile, drawCount);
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
        turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
      },
    };
    return { match: syncPublicPlayers(updated) };
  }

  players[currentIdx].hand.push(...res.drawn);
  players[currentIdx] = normalizeUnoFlags(players[currentIdx]);
  if (isFalseUnoCallDraw) {
    players[currentIdx].calledUno = false;
    players[currentIdx].unoVulnerable = false;
  }

  const actionText = isFalseUnoCallDraw
    ? `${players[currentIdx].name} called UNO! but drew from the stack — got +1 penalty card!`
    : `${players[currentIdx].name} drew 1 card`;
  const soundEvent = isFalseUnoCallDraw ? 'catch' : (res.reshuffled ? 'shuffle' : 'card');

  const updated: HostMatchState = {
    players,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    publicState: {
      ...publicState,
      hasDrawnThisTurn: true,
      unoOffender: null,
      lastActionText: actionText,
      lastNoticePlayerId: isFalseUnoCallDraw ? players[currentIdx].id : null,
      lastNoticeKind: isFalseUnoCallDraw ? 'catch' : null,
      lastSoundEvent: soundEvent,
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
      turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyCallUno(
  match: HostMatchState,
  playerId: string
): { match: HostMatchState; error?: string } {
  if (match.publicState.phase !== 'playing') return { match };

  const { publicState } = match;

  // Condition B: 3-second rescue window after playing down to 1 card
  if (publicState.unoOffender && publicState.unoOffender.playerId === playerId) {
    if (Date.now() <= publicState.unoOffender.rescueExpiresAt) {
      const players = match.players.map((p) => {
        if (p.id === playerId) {
          return {
            ...p,
            calledUno: true,
            unoVulnerable: false,
          };
        }
        return { ...p };
      });

      const updated: HostMatchState = {
        ...match,
        players,
        publicState: {
          ...publicState,
          unoOffender: null,
          lastActionText: `${publicState.unoOffender.playerName} called UNO just in time!`,
          lastNoticePlayerId: playerId,
          lastNoticeKind: 'uno',
          lastSoundEvent: 'uno',
          turnNonce: publicState.turnNonce + 1,
        },
      };
      return { match: syncPublicPlayers(updated) };
    }
    return { match, error: 'UNO rescue window expired!' };
  }

  // Condition A: Before playing on own turn
  const players = match.players.map((p) => ({ ...p }));
  const actor = players[publicState.currentPlayerIndex];
  if (!actor || actor.id !== playerId || actor.isFinished) {
    return { match, error: 'You can only call UNO on your own turn' };
  }

  if (publicState.awaitingFirstWildColor) {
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
      ...publicState,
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

  if (!publicState.unoOffender) {
    return { match, error: 'No one is vulnerable right now!' };
  }

  if (publicState.unoOffender.playerId === catcherId) {
    return { match, error: 'You cannot catch yourself!' };
  }

  const offenderId = publicState.unoOffender.playerId;
  const offenderName = publicState.unoOffender.playerName;
  const targetIdx = match.players.findIndex((p) => p.id === offenderId);

  if (targetIdx === -1) {
    return {
      match: syncPublicPlayers({
        ...match,
        publicState: { ...publicState, unoOffender: null },
      }),
    };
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
      unoOffender: null,
      lastActionText: `CAUGHT! ${offenderName} forgot UNO and drew +7 cards!`,
      lastNoticePlayerId: offenderId,
      lastNoticeKind: 'catch',
      lastSoundEvent: 'catch',
      turnNonce: publicState.turnNonce + 1,
    },
  };
  return { match: syncPublicPlayers(updated) };
}

export function applyTimeoutSkip(
  match: HostMatchState
): { match: HostMatchState } {
  const { publicState } = match;
  if (publicState.phase !== 'playing') return { match };

  const currentIdx = publicState.currentPlayerIndex;
  const currentPlayer = match.players[currentIdx];
  if (!currentPlayer || currentPlayer.isFinished) {
    return { match };
  }

  const players = match.players.map((p) => ({ ...p, hand: [...p.hand] }));
  let drawPile = [...match.drawPile];
  let discardPile = [...match.discardPile];

  if (publicState.pendingDrawCount > 0) {
    const res = drawFromPiles(drawPile, discardPile, publicState.pendingDrawCount);
    drawPile = res.drawPile;
    discardPile = res.discardPile;
    players[currentIdx].hand.push(...res.drawn);
    players[currentIdx] = normalizeUnoFlags(players[currentIdx]);
  }

  players[currentIdx].calledUno = false;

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
      pendingDrawCount: 0,
      pendingDrawType: null,
      awaitingFirstWildColor: false,
      hasDrawnThisTurn: false,
      lastActionText: `⏱️ ${currentPlayer.name} skipped — did not play a card within 10 seconds!`,
      lastNoticePlayerId: currentPlayer.id,
      lastNoticeKind: 'timeout',
      lastSoundEvent: 'timeout',
      turnNonce: publicState.turnNonce + 1,
      turnTimerNonce: (publicState.turnTimerNonce ?? 0) + 1,
    },
  };

  return { match: syncPublicPlayers(updated) };
}
