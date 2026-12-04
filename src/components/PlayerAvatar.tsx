import React from 'react';
import { AVATAR_CATALOG, isValidAvatarId, type AvatarId } from '../data/avatars';

interface PlayerAvatarProps {
  avatarId: AvatarId | string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

function AvatarGlyph({ id }: { id: AvatarId }) {
  switch (id) {
    case 'fox':
      return (
        <g>
          <polygon points="10,20 15,8 22,16" fill="#FB923C" />
          <polygon points="38,20 33,8 26,16" fill="#FB923C" />
          <polygon points="12,18 15,11 19,16" fill="#FEF3C7" />
          <polygon points="36,18 33,11 29,16" fill="#FEF3C7" />
          <ellipse cx="24" cy="27" rx="13" ry="11" fill="#EA580C" />
          <path d="M12 28 Q24 39 36 28 Q24 35 12 28 Z" fill="#FFF7ED" />
          <circle cx="19" cy="24" r="2.1" fill="#0F172A" />
          <circle cx="29" cy="24" r="2.1" fill="#0F172A" />
          <polygon points="22,30 26,30 24,33" fill="#0F172A" />
        </g>
      );
    case 'panda':
      return (
        <g>
          <circle cx="14" cy="14" r="5" fill="#0F172A" />
          <circle cx="34" cy="14" r="5" fill="#0F172A" />
          <circle cx="24" cy="26" r="12.5" fill="#F8FAFC" />
          <ellipse cx="18.5" cy="24" rx="3.8" ry="4.5" transform="rotate(-18 18.5 24)" fill="#0F172A" />
          <ellipse cx="29.5" cy="24" rx="3.8" ry="4.5" transform="rotate(18 29.5 24)" fill="#0F172A" />
          <circle cx="19" cy="23.5" r="1.3" fill="#FFFFFF" />
          <circle cx="29" cy="23.5" r="1.3" fill="#FFFFFF" />
          <ellipse cx="24" cy="29.5" rx="2.4" ry="1.6" fill="#0F172A" />
          <path d="M21 33 Q24 35.5 27 33" stroke="#0F172A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'tiger':
      return (
        <g>
          <circle cx="13" cy="15" r="4.5" fill="#D97706" />
          <circle cx="35" cy="15" r="4.5" fill="#D97706" />
          <circle cx="24" cy="26" r="12.5" fill="#FBBF24" />
          <path d="M24 14 V19 M19 15 L21 19 M29 15 L27 19" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 25 H16 M32 25 H36" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="24" cy="31" rx="6" ry="4.5" fill="#FEF3C7" />
          <circle cx="19" cy="24" r="2" fill="#0F172A" />
          <circle cx="29" cy="24" r="2" fill="#0F172A" />
          <polygon points="22,29 26,29 24,31.5" fill="#991B1B" />
        </g>
      );
    case 'ninja':
      return (
        <g>
          <circle cx="24" cy="25" r="12.5" fill="#1E293B" />
          <rect x="12" y="19" width="24" height="9" rx="4" fill="#FDE68A" />
          <rect x="11" y="14" width="26" height="5" rx="2.5" fill="#EF4444" />
          <path d="M35 16 L41 13 L39 18 Z" fill="#EF4444" />
          <circle cx="19" cy="23.5" r="2" fill="#0F172A" />
          <circle cx="29" cy="23.5" r="2" fill="#0F172A" />
          <path d="M16 20 L21 21.5 M32 20 L27 21.5" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'robot':
      return (
        <g>
          <line x1="24" y1="8" x2="24" y2="14" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="7.5" r="2.5" fill="#FACC15" />
          <rect x="12" y="14" width="24" height="21" rx="6" fill="#E2E8F0" />
          <rect x="15" y="19" width="18" height="8" rx="3.5" fill="#0F172A" />
          <circle cx="20" cy="23" r="2.2" fill="#38BDF8" />
          <circle cx="28" cy="23" r="2.2" fill="#38BDF8" />
          <rect x="18" y="30" width="12" height="2.5" rx="1.2" fill="#64748B" />
        </g>
      );
    case 'alien':
      return (
        <g>
          <path d="M16 14 L12 8 M32 14 L36 8" stroke="#86EFAC" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="8" r="2.2" fill="#FACC15" />
          <circle cx="36" cy="8" r="2.2" fill="#FACC15" />
          <path d="M12 23 C12 14 36 14 36 23 C36 32 28 38 24 38 C20 38 12 32 12 23 Z" fill="#4ADE80" />
          <ellipse cx="18.5" cy="24" rx="3.5" ry="4.8" transform="rotate(-15 18.5 24)" fill="#0F172A" />
          <ellipse cx="29.5" cy="24" rx="3.5" ry="4.8" transform="rotate(15 29.5 24)" fill="#0F172A" />
          <circle cx="19.5" cy="22.5" r="1.2" fill="#FFFFFF" />
          <circle cx="28.5" cy="22.5" r="1.2" fill="#FFFFFF" />
          <path d="M21 32 Q24 34 27 32" stroke="#065F46" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'astronaut':
      return (
        <g>
          <circle cx="24" cy="25" r="13.5" fill="#F8FAFC" />
          <rect x="14" y="17" width="20" height="14" rx="7" fill="#1E293B" />
          <path d="M17 20 Q21 18 25 19" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="24" r="1.8" fill="#F8FAFC" />
          <circle cx="28" cy="24" r="1.8" fill="#F8FAFC" />
          <rect x="17" y="34" width="14" height="4" rx="2" fill="#CBD5E1" />
        </g>
      );
    case 'cat':
      return (
        <g>
          <polygon points="12,21 14,10 21,16" fill="#F472B6" />
          <polygon points="36,21 34,10 27,16" fill="#F472B6" />
          <circle cx="24" cy="26" r="12" fill="#FBCFE8" />
          <circle cx="19.5" cy="24.5" r="2" fill="#0F172A" />
          <circle cx="28.5" cy="24.5" r="2" fill="#0F172A" />
          <polygon points="22.5,28 25.5,28 24,30" fill="#DB2777" />
          <path d="M10 27 H15 M10 30 H15 M33 27 H38 M33 30 H38" stroke="#9D174D" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      );
    case 'wolf':
      return (
        <g>
          <polygon points="11,22 14,8 21,16" fill="#475569" />
          <polygon points="37,22 34,8 27,16" fill="#475569" />
          <polygon points="12,25 24,14 36,25 31,37 17,37" fill="#94A3B8" />
          <polygon points="16,28 24,25 32,28 24,37" fill="#F1F5F9" />
          <circle cx="19" cy="24" r="2" fill="#FACC15" />
          <circle cx="29" cy="24" r="2" fill="#FACC15" />
          <polygon points="22,31 26,31 24,34" fill="#0F172A" />
        </g>
      );
    case 'dragon':
      return (
        <g>
          <polygon points="13,18 10,9 19,14" fill="#FACC15" />
          <polygon points="35,18 38,9 29,14" fill="#FACC15" />
          <rect x="13" y="14" width="22" height="22" rx="9" fill="#DC2626" />
          <rect x="17" y="27" width="14" height="9" rx="4" fill="#FCA5A5" />
          <circle cx="19" cy="22" r="2.1" fill="#FEF08A" />
          <circle cx="29" cy="22" r="2.1" fill="#FEF08A" />
          <circle cx="21" cy="30" r="1.2" fill="#7F1D1D" />
          <circle cx="27" cy="30" r="1.2" fill="#7F1D1D" />
        </g>
      );
    case 'owl':
      return (
        <g>
          <polygon points="12,18 14,10 20,15" fill="#A78BFA" />
          <polygon points="36,18 34,10 28,15" fill="#A78BFA" />
          <circle cx="24" cy="26" r="12" fill="#7C3AED" />
          <circle cx="19" cy="24" r="5" fill="#F8FAFC" />
          <circle cx="29" cy="24" r="5" fill="#F8FAFC" />
          <circle cx="19" cy="24" r="2.2" fill="#0F172A" />
          <circle cx="29" cy="24" r="2.2" fill="#0F172A" />
          <polygon points="22,28 26,28 24,33" fill="#FACC15" />
        </g>
      );
    case 'koala':
      return (
        <g>
          <circle cx="11" cy="21" r="6" fill="#94A3B8" />
          <circle cx="37" cy="21" r="6" fill="#94A3B8" />
          <circle cx="11" cy="21" r="3" fill="#E2E8F0" />
          <circle cx="37" cy="21" r="3" fill="#E2E8F0" />
          <circle cx="24" cy="26" r="11.5" fill="#CBD5E1" />
          <circle cx="19" cy="24" r="1.9" fill="#0F172A" />
          <circle cx="29" cy="24" r="1.9" fill="#0F172A" />
          <ellipse cx="24" cy="28" rx="3" ry="4.2" fill="#1E293B" />
        </g>
      );
    case 'pirate':
      return (
        <g>
          <circle cx="24" cy="26" r="11.5" fill="#FDE68A" />
          <path d="M12 22 C12 12 36 12 36 22 Z" fill="#0F172A" />
          <line x1="13" y1="21" x2="35" y2="25" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="28" cy="25" rx="3.4" ry="2.8" fill="#0F172A" />
          <circle cx="19" cy="25" r="1.9" fill="#0F172A" />
          <path d="M20 32 Q24 35 28 31" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'wizard':
      return (
        <g>
          <circle cx="24" cy="28" r="10" fill="#FDE68A" />
          <polygon points="24,6 12,22 36,22" fill="#4F46E5" />
          <ellipse cx="24" cy="22" rx="14" ry="3" fill="#4338CA" />
          <circle cx="24" cy="16" r="2" fill="#FACC15" />
          <circle cx="20" cy="27" r="1.8" fill="#0F172A" />
          <circle cx="28" cy="27" r="1.8" fill="#0F172A" />
          <path d="M17 32 L24 40 L31 32 Z" fill="#F8FAFC" />
        </g>
      );
    case 'cyber':
      return (
        <g>
          <circle cx="24" cy="25" r="12" fill="#0F172A" />
          <rect x="13" y="19" width="22" height="7.5" rx="3" fill="#22D3EE" />
          <line x1="15" y1="22.7" x2="33" y2="22.7" stroke="#083344" strokeWidth="1.8" />
          <path d="M19 31 H29" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 15 L19 12 H29 L33 15" stroke="#22D3EE" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'crown':
      return (
        <g>
          <polygon points="11,32 13,16 20,23 24,13 28,23 35,16 37,32" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="11" y="31" width="26" height="5" rx="2.5" fill="#F59E0B" />
          <circle cx="24" cy="26" r="2.2" fill="#EF4444" />
          <circle cx="17" cy="27" r="1.7" fill="#3B82F6" />
          <circle cx="31" cy="27" r="1.7" fill="#10B981" />
        </g>
      );
  }
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = React.memo(({
  avatarId,
  size = 'md',
  className = '',
}) => {
  const resolvedId: AvatarId = isValidAvatarId(avatarId) ? avatarId : 'fox';
  const meta = AVATAR_CATALOG.find((a) => a.id === resolvedId) || AVATAR_CATALOG[0];
  const gradId = `av-grad-${resolvedId}`;

  return (
    <div
      className={`${SIZE_MAP[size]} rounded-full overflow-hidden shrink-0 shadow-inner select-none ${className}`}
      title={meta.label}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full block" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={meta.bgFrom} />
            <stop offset="100%" stopColor={meta.bgTo} />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="24" fill={`url(#${gradId})`} />
        <AvatarGlyph id={resolvedId} />
      </svg>
    </div>
  );
});
PlayerAvatar.displayName = 'PlayerAvatar';
