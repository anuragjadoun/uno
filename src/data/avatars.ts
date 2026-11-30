export const AVATAR_IDS = [
  'fox',
  'panda',
  'tiger',
  'ninja',
  'robot',
  'alien',
  'astronaut',
  'cat',
  'wolf',
  'dragon',
  'owl',
  'koala',
  'pirate',
  'wizard',
  'cyber',
  'crown',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export interface AvatarMeta {
  id: AvatarId;
  label: string;
  bgFrom: string;
  bgTo: string;
}

export const AVATAR_CATALOG: AvatarMeta[] = [
  { id: 'fox', label: 'Fox', bgFrom: '#F97316', bgTo: '#C2410C' },
  { id: 'panda', label: 'Panda', bgFrom: '#475569', bgTo: '#1E293B' },
  { id: 'tiger', label: 'Tiger', bgFrom: '#F59E0B', bgTo: '#B45309' },
  { id: 'ninja', label: 'Ninja', bgFrom: '#334155', bgTo: '#0F172A' },
  { id: 'robot', label: 'Robot', bgFrom: '#0EA5E9', bgTo: '#0369A1' },
  { id: 'alien', label: 'Alien', bgFrom: '#22C55E', bgTo: '#15803D' },
  { id: 'astronaut', label: 'Astronaut', bgFrom: '#6366F1', bgTo: '#3730A3' },
  { id: 'cat', label: 'Cat', bgFrom: '#EC4899', bgTo: '#9D174D' },
  { id: 'wolf', label: 'Wolf', bgFrom: '#64748B', bgTo: '#334155' },
  { id: 'dragon', label: 'Dragon', bgFrom: '#EF4444', bgTo: '#991B1B' },
  { id: 'owl', label: 'Owl', bgFrom: '#8B5CF6', bgTo: '#5B21B6' },
  { id: 'koala', label: 'Koala', bgFrom: '#14B8A6', bgTo: '#0F766E' },
  { id: 'pirate', label: 'Pirate', bgFrom: '#E11D48', bgTo: '#881337' },
  { id: 'wizard', label: 'Wizard', bgFrom: '#7C3AED', bgTo: '#4C1D95' },
  { id: 'cyber', label: 'Cyber', bgFrom: '#06B6D4', bgTo: '#1D4ED8' },
  { id: 'crown', label: 'Crown', bgFrom: '#EAB308', bgTo: '#A16207' },
];

export function isValidAvatarId(val: unknown): val is AvatarId {
  return typeof val === 'string' && (AVATAR_IDS as readonly string[]).includes(val);
}

export function pickUniqueAvatarId(
  preferred: AvatarId | undefined,
  usedIds: Iterable<AvatarId>
): AvatarId {
  const used = new Set(usedIds);
  if (preferred && isValidAvatarId(preferred) && !used.has(preferred)) {
    return preferred;
  }
  const available = AVATAR_IDS.find((id) => !used.has(id));
  if (available) return available;
  // Fallback if 17+ players join
  return AVATAR_IDS[used.size % AVATAR_IDS.length];
}
