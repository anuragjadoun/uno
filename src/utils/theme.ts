import type { TableTheme } from '../types/uno';

export const THEME_ORDER: TableTheme[] = ['velvet', 'emerald', 'cream'];

export interface ThemeTokens {
  id: TableTheme;
  label: string;
  metaColor: string;
  swatchClass: string;
  isLight: boolean;
  panel: string;
  subPanel: string;
  headerBar: string;
  footerBar: string;
  headingText: string;
  bodyText: string;
  mutedText: string;
  accentText: string;
  divider: string;
  input: string;
  tabTrack: string;
  tabActive: string;
  tabInactive: string;
  iconBtn: string;
  primaryBtn: string;
  secondaryBtn: string;
  emeraldBtn: string;
  neutralBtn: string;
  neutralOutlineBtn: string;
  modalBackdrop: string;
  modalCard: string;
  playerPillIdle: string;
  playerPillTurn: string;
  playerPillFinished: string;
  playerCountIdle: string;
  drawStackBack: string;
  unoNeutralBtn: string;
  unoNeutralIcon: string;
  caughtIdleBtn: string;
  caughtIdleIcon: string;
  bannerBorder: string;
  bannerBg: string;
  toggleOff: string;
}

export const THEME_TOKENS: Record<TableTheme, ThemeTokens> = {
  velvet: {
    id: 'velvet',
    label: 'Velvet Arcade',
    metaColor: '#160E29',
    swatchClass: 'bg-gradient-to-br from-purple-500 to-rose-500',
    isLight: false,
    panel: 'bg-[#1E1636]/85 border border-purple-400/20 backdrop-blur-md shadow-2xl',
    subPanel: 'bg-[#140E26]/90 border border-purple-400/20',
    headerBar: 'bg-[#110B22]/80 border-b border-purple-400/20 backdrop-blur-md',
    footerBar: 'bg-[#100A20]/85 border-t border-purple-400/20 backdrop-blur-md',
    headingText: 'text-white',
    bodyText: 'text-purple-100',
    mutedText: 'text-purple-200/70',
    accentText: 'text-amber-300',
    divider: 'bg-purple-400/20',
    input:
      'bg-[#130D24]/95 border border-purple-400/25 text-white placeholder-purple-300/45 focus:outline-none focus:ring-2 focus:ring-cyan-400',
    tabTrack: 'bg-[#130D24]/95 border border-purple-400/25',
    tabActive: 'bg-[#2B1F4C] text-white shadow-md border border-purple-300/25',
    tabInactive: 'text-purple-200/70 hover:text-white',
    iconBtn:
      'bg-[#1E1636]/90 border border-purple-400/25 text-purple-100 hover:bg-[#291F48] backdrop-blur-md',
    primaryBtn:
      'bg-amber-400 hover:bg-amber-300 text-zinc-950 border-b-4 border-amber-600 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-lg',
    secondaryBtn:
      'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-b-4 border-cyan-700 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-lg',
    emeraldBtn:
      'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-b-4 border-emerald-700 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-lg',
    neutralBtn:
      'bg-[#281E46] hover:bg-[#332757] border border-purple-400/25 text-purple-100',
    neutralOutlineBtn:
      'bg-[#1E1636]/90 hover:bg-[#291F48] border border-purple-400/25 text-purple-100',
    modalBackdrop: 'bg-[#080510]/80 backdrop-blur-sm',
    modalCard: 'bg-[#1A1230] border border-purple-400/25 shadow-2xl',
    playerPillIdle: 'bg-[#1B1332]/85 border-purple-400/20 text-white',
    playerPillTurn:
      'bg-[#2A1E4A] border-amber-400 ring-2 ring-amber-400/90 shadow-[0_0_16px_rgba(251,191,36,0.35)] text-white',
    playerPillFinished: 'bg-emerald-950/45 border-emerald-400/40 opacity-90 text-white',
    playerCountIdle: 'bg-[#120C24] text-purple-100',
    drawStackBack: 'bg-[#1A1230] border-purple-400/30',
    unoNeutralBtn:
      'bg-[#22193E] hover:bg-[#2C2150] disabled:hover:bg-[#22193E] border border-purple-400/25 text-purple-100',
    unoNeutralIcon: 'text-purple-200',
    caughtIdleBtn: 'bg-[#22193E] border-purple-400/25 text-purple-100',
    caughtIdleIcon: 'text-purple-200',
    bannerBorder: 'border-amber-400/40',
    bannerBg: 'bg-[#1E1636]/90',
    toggleOff: 'bg-[#130D24] text-purple-300/75 border border-purple-400/25',
  },

  emerald: {
    id: 'emerald',
    label: 'Emerald Table',
    metaColor: '#072A20',
    swatchClass: 'bg-gradient-to-br from-emerald-500 to-amber-400',
    isLight: false,
    panel: 'bg-[#0A3226]/88 border border-amber-400/25 backdrop-blur-md shadow-2xl',
    subPanel: 'bg-[#062219]/90 border border-amber-400/20',
    headerBar: 'bg-[#041B14]/85 border-b border-amber-400/25 backdrop-blur-md',
    footerBar: 'bg-[#041A13]/90 border-t border-amber-400/25 backdrop-blur-md',
    headingText: 'text-[#FAF7F0]',
    bodyText: 'text-emerald-50/90',
    mutedText: 'text-emerald-200/75',
    accentText: 'text-amber-300',
    divider: 'bg-amber-400/20',
    input:
      'bg-[#052018]/95 border border-amber-400/25 text-[#FAF7F0] placeholder-emerald-200/40 focus:outline-none focus:ring-2 focus:ring-amber-400',
    tabTrack: 'bg-[#051F17]/95 border border-amber-400/25',
    tabActive: 'bg-[#0F4636] text-[#FAF7F0] shadow-md border border-amber-400/35',
    tabInactive: 'text-emerald-200/70 hover:text-white',
    iconBtn:
      'bg-[#0A3226]/90 border border-amber-400/25 text-[#FAF7F0] hover:bg-[#104233] backdrop-blur-md',
    primaryBtn:
      'bg-amber-400 hover:bg-amber-300 text-emerald-950 border-b-4 border-amber-600 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-lg',
    secondaryBtn:
      'bg-rose-600 hover:bg-rose-500 text-white border-b-4 border-rose-800 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-lg',
    emeraldBtn:
      'bg-emerald-500 hover:bg-emerald-400 text-emerald-950 border-b-4 border-emerald-700 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-lg',
    neutralBtn:
      'bg-[#104434] hover:bg-[#155642] border border-amber-400/25 text-[#FAF7F0]',
    neutralOutlineBtn:
      'bg-[#0A3226]/90 hover:bg-[#104233] border border-amber-400/25 text-[#FAF7F0]',
    modalBackdrop: 'bg-[#02110C]/80 backdrop-blur-sm',
    modalCard: 'bg-[#082B21] border border-amber-400/30 shadow-2xl',
    playerPillIdle: 'bg-[#092E23]/88 border-amber-400/20 text-[#FAF7F0]',
    playerPillTurn:
      'bg-[#114A38] border-amber-400 ring-2 ring-amber-400/90 shadow-[0_0_16px_rgba(245,158,11,0.38)] text-[#FAF7F0]',
    playerPillFinished: 'bg-emerald-900/50 border-amber-300/45 opacity-90 text-[#FAF7F0]',
    playerCountIdle: 'bg-[#052018] text-amber-100',
    drawStackBack: 'bg-[#082B21] border-amber-400/30',
    unoNeutralBtn:
      'bg-[#0C392C] hover:bg-[#124B3A] disabled:hover:bg-[#0C392C] border border-amber-400/25 text-[#FAF7F0]',
    unoNeutralIcon: 'text-amber-100',
    caughtIdleBtn: 'bg-[#0C392C] border-amber-400/25 text-[#FAF7F0]',
    caughtIdleIcon: 'text-amber-100',
    bannerBorder: 'border-amber-400/45',
    bannerBg: 'bg-[#0A3226]/92',
    toggleOff: 'bg-[#052018] text-emerald-200/70 border border-amber-400/25',
  },

  cream: {
    id: 'cream',
    label: 'Retro Cream',
    metaColor: '#F6F2E9',
    swatchClass: 'bg-gradient-to-br from-amber-300 to-stone-200 border border-stone-400',
    isLight: true,
    panel: 'bg-white border border-stone-200 shadow-md',
    subPanel: 'bg-stone-50 border border-stone-200',
    headerBar: 'bg-white/90 border-b border-stone-200 backdrop-blur-md shadow-xs',
    footerBar: 'bg-white/95 border-t border-stone-200 backdrop-blur-md',
    headingText: 'text-[#18181B]',
    bodyText: 'text-stone-700',
    mutedText: 'text-stone-500',
    accentText: 'text-amber-700',
    divider: 'bg-stone-200',
    input:
      'bg-stone-50 border border-stone-300 text-[#18181B] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500',
    tabTrack: 'bg-stone-100 border border-stone-200',
    tabActive: 'bg-white text-[#18181B] shadow-sm border border-stone-200',
    tabInactive: 'text-stone-500 hover:text-[#18181B]',
    iconBtn:
      'bg-white border border-stone-200 text-[#18181B] hover:bg-stone-100 shadow-xs',
    primaryBtn:
      'bg-amber-400 hover:bg-amber-300 text-zinc-950 border-b-4 border-amber-600 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-md',
    secondaryBtn:
      'bg-blue-600 hover:bg-blue-500 text-white border-b-4 border-blue-800 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-md',
    emeraldBtn:
      'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 border-b-4 border-emerald-700 active:border-b-0 active:translate-y-0.5 transition-all font-bold tracking-wide shadow-md',
    neutralBtn:
      'bg-stone-100 hover:bg-stone-200 border border-stone-300 text-[#18181B]',
    neutralOutlineBtn:
      'bg-white hover:bg-stone-100 border border-stone-300 text-[#18181B]',
    modalBackdrop: 'bg-stone-900/50 backdrop-blur-sm',
    modalCard: 'bg-white border border-stone-200 shadow-2xl',
    playerPillIdle: 'bg-white border-stone-200 text-[#18181B] shadow-xs',
    playerPillTurn:
      'bg-amber-50 border-amber-500 ring-2 ring-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.3)] text-[#18181B]',
    playerPillFinished: 'bg-emerald-50 border-emerald-300 text-emerald-950',
    playerCountIdle: 'bg-stone-100 text-stone-800',
    drawStackBack: 'bg-stone-200 border-stone-300',
    unoNeutralBtn:
      'bg-stone-100 hover:bg-stone-200 disabled:hover:bg-stone-100 border border-stone-300 text-[#18181B]',
    unoNeutralIcon: 'text-stone-700',
    caughtIdleBtn: 'bg-stone-100 border-stone-300 text-[#18181B]',
    caughtIdleIcon: 'text-stone-700',
    bannerBorder: 'border-amber-300',
    bannerBg: 'bg-white shadow-sm',
    toggleOff: 'bg-stone-100 text-stone-600 border border-stone-300',
  },
};

export function getNextTheme(current: TableTheme): TableTheme {
  const idx = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
}
