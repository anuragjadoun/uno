import React from 'react';
import { Palette } from 'lucide-react';
import type { TableTheme } from '../types/uno';
import { THEME_TOKENS } from '../utils/theme';

interface ThemeSwitchButtonProps {
  theme: TableTheme;
  onCycleTheme: () => void;
  compact?: boolean;
  showLabelOnDesktop?: boolean;
}

export const ThemeSwitchButton: React.FC<ThemeSwitchButtonProps> = ({
  theme,
  onCycleTheme,
  compact = false,
  showLabelOnDesktop = false,
}) => {
  const t = THEME_TOKENS[theme];
  const sizeClass = compact ? 'min-h-[38px] min-w-[38px] px-2' : 'min-h-[44px] min-w-[44px] px-3';

  return (
    <button
      type="button"
      onClick={onCycleTheme}
      title={`Theme: ${t.label} (tap to switch)`}
      aria-label={`Theme: ${t.label}. Tap to switch theme`}
      className={`${sizeClass} rounded-xl ${t.iconBtn} flex items-center justify-center gap-2 text-xs font-medium transition-colors shrink-0 cursor-pointer`}
    >
      <span className={`w-3 h-3 rounded-full shrink-0 ${t.swatchClass}`} aria-hidden="true" />
      <Palette className="w-4 h-4 shrink-0" />
      {showLabelOnDesktop && <span className="hidden sm:inline">{t.label}</span>}
    </button>
  );
};
