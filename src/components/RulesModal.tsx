import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ArrowRight,
  Trophy,
  SkipForward,
  Hand,
  Megaphone,
  AlertTriangle,
  Skull,
  ArrowLeftRight,
  RefreshCw,
} from 'lucide-react';
import type { GameMode } from '../types/uno';
import { UnoCardView } from './UnoCardView';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: GameMode;
}

const TAB_BADGES: Record<GameMode, string> = {
  normal: 'Normal UNO • Easy Guide',
  flip: 'UNO Flip • Colorblind-Safe Guide',
  no_mercy: 'No Mercy • Brutal Rules',
};

const SCROLL_CONTAINER_STYLE = {
  WebkitOverflowScrolling: 'touch',
  transform: 'translateZ(0)',
  willChange: 'scroll-position',
} as React.CSSProperties;

const RULE_CARD_STYLE: React.CSSProperties = {
  contentVisibility: 'auto',
  containIntrinsicSize: '120px',
};

const SharedTableControlsSection = React.memo(() => (
  <section className="space-y-3 pb-2">
    <div className="flex items-center gap-2">
      <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
        D. Special Table Controls &amp; Penalties
      </span>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {/* 1. Combo Multi-Drop (Long Press) */}
      <div
        style={RULE_CARD_STYLE}
        className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2.5">
          <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
            1. Combo Multi-Drop (Long Press)
          </h3>
          <div className="flex items-center shrink-0">
            <div className="flex items-center -space-x-3 shrink-0">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'lp1', color: 'green', value: '7' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <div className="z-10 translate-x-1 translate-y-1 shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'lp2', color: 'green', value: '7' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
            <span className="pl-2.5 text-rose-300 shrink-0">
              <Hand className="w-4 h-4 text-[#FBBF24]" />
            </span>
          </div>
        </div>
        <p className="text-xs text-rose-200/80 leading-relaxed">
          Press and hold (long press ~450ms) any valid normal number card (0–9) to drop all identical copies (same color AND same number) at once. Special cards cannot be multi-dropped.
        </p>
        <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
          <strong className="text-[#FBBF24]">Example:</strong> Holding two Red 5 cards? Long-press one to drop both Red 5s together!
        </div>
      </div>

      {/* 2. Strict UNO! & Red CAUGHT! (+7 Penalty) */}
      <div
        style={RULE_CARD_STYLE}
        className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
            2. Strict UNO! &amp; Red CAUGHT! (+7)
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded-lg bg-[#200A10] border border-red-500/30 text-[10px] font-bold text-rose-200 flex items-center gap-1">
              <Megaphone className="w-3 h-3 text-rose-300" />
              <span>UNO!</span>
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-red-600 text-white text-[10px] font-bold flex items-center gap-1 shadow-sm shadow-red-600/50 animate-pulse">
              <AlertTriangle className="w-3 h-3 text-white" />
              <span>CAUGHT!</span>
            </span>
          </div>
        </div>
        <p className="text-xs text-rose-200/80 leading-relaxed">
          When you have 2 cards on your turn, tap <strong>UNO!</strong> BEFORE playing your card (or within 3s after). If you miss it, the <strong>CAUGHT!</strong> button turns bright RED for everyone else—whoever taps it first hits you with <strong>+7 penalty cards</strong>!
        </p>
        <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
          <strong className="text-[#FBBF24]">Example:</strong> You drop from 2 cards to 1 without calling UNO! → Your friend taps red CAUGHT! → You immediately draw +7 cards!
        </div>
      </div>

      {/* 3. False UNO! Penalty (+1 Card) */}
      <div
        style={RULE_CARD_STYLE}
        className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 md:col-span-2"
      >
        <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
          <div className="relative shrink-0 w-14 h-20 min-w-[56px]">
            <UnoCardView faceDown size="sm" className="shrink-0 w-full! h-full!" />
            <span className="absolute -top-2 -left-1.5 z-10 px-1.5 py-0.5 rounded-md bg-[#200A10] border border-red-400/60 text-[9px] font-bold text-rose-100 flex items-center gap-0.5 shadow-md whitespace-nowrap">
              <Megaphone className="w-2.5 h-2.5 text-rose-300" />
              <span>UNO!</span>
            </span>
            <span className="absolute -bottom-1.5 -right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-red-600 border border-white/90 text-white text-[11px] font-display font-black shadow-md">
              +1
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-bold text-sm text-white">
              3. False <span className="font-mono">UNO!</span> Penalty (+1 Card)
            </h3>
            <p className="text-xs text-rose-200/80 mt-1 leading-relaxed">
              If you tap <strong>UNO!</strong> on your turn with 2 cards and either draw from the stack OR tap <strong>Pass Turn</strong> without playing a card, you immediately get +1 penalty card and your UNO! call is cancelled.
            </p>
          </div>
        </div>
        <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
          <strong className="text-[#FBBF24]">Example:</strong> You have 1 card, draw 1 card (now 2 cards), tap UNO!, and then tap Pass Turn without playing—you immediately receive +1 penalty card (3 cards total)!
        </div>
      </div>
    </div>
  </section>
));
SharedTableControlsSection.displayName = 'SharedTableControlsSection';

const NormalRules = React.memo(() => (
  <>
    {/* SECTION A: HOW TO WIN & BASIC SETUP */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          A. How to Win &amp; Basic Setup
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col justify-between"
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
                1. Cards to Start (7 Cards)
              </h3>
              <div className="flex -space-x-5 shrink-0 pr-1">
                <div className="-rotate-12 shrink-0 w-12 h-18 min-w-[48px]">
                  <UnoCardView
                    card={{ id: 'r1', color: 'red', value: '3' }}
                    size="xs"
                    className="shrink-0 w-full! h-full!"
                  />
                </div>
                <div className="z-10 shrink-0 w-12 h-18 min-w-[48px]">
                  <UnoCardView
                    card={{ id: 'r2', color: 'blue', value: '7' }}
                    size="xs"
                    className="shrink-0 w-full! h-full!"
                  />
                </div>
                <div className="rotate-12 shrink-0 w-12 h-18 min-w-[48px]">
                  <UnoCardView
                    card={{ id: 'r3', color: 'green', value: '9' }}
                    size="xs"
                    className="shrink-0 w-full! h-full!"
                  />
                </div>
              </div>
            </div>
            <p className="text-xs text-rose-200/80 leading-relaxed">
              Every player starts with <strong>7 cards</strong> (or 5 / 10 if the Host changes it in the lobby).
            </p>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col justify-between"
        >
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
                2. Match Color, Number, or Symbol
              </h3>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="shrink-0 w-12 h-18 min-w-[48px]">
                  <UnoCardView
                    card={{ id: 'm1', color: 'red', value: '7' }}
                    size="xs"
                    className="shrink-0 w-full! h-full!"
                  />
                </div>
                <span className="text-[11px] font-semibold text-[#FBBF24] shrink-0">
                  matches
                </span>
                <div className="shrink-0 w-12 h-18 min-w-[48px]">
                  <UnoCardView
                    card={{ id: 'm2', color: 'blue', value: '7' }}
                    size="xs"
                    className="shrink-0 w-full! h-full!"
                  />
                </div>
              </div>
            </div>
            <p className="text-xs text-rose-200/80 leading-relaxed">
              Play a card that matches the top pile&apos;s <strong>color</strong>, <strong>number</strong>, or <strong>symbol</strong>. Cards do not glow or highlight—keep your eyes sharp!
            </p>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
              3. Cannot Win on a Special Card
            </h3>
            <div className="relative shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'sp1', color: 'red', value: 'skip' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow z-10">
                ✕
              </span>
            </div>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            Your final winning card must be a <strong>normal number (0–9)</strong>. Special cards cannot finish the game.
          </p>
          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
            <strong className="text-[#FBBF24]">Example:</strong> You have 1 card left and it is a Skip or Wild. You can play it, but you must immediately draw 1 card and stay in the game!
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col justify-between"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
                4. Play Until Only 1 Loser Remains
              </h3>
              <div className="flex items-center gap-1 text-[11px] font-bold text-[#FBBF24] shrink-0">
                <Trophy className="w-4 h-4 text-[#FBBF24]" />
                <span>1st • 2nd • 3rd</span>
              </div>
            </div>
            <p className="text-xs text-rose-200/80 leading-relaxed">
              The game does not stop at the first winner. Keep playing for <strong>1st, 2nd, and 3rd rank</strong> until only 1 final loser is left!
            </p>
          </div>
        </div>
      </div>
    </section>

    {/* SECTION B: HOW DRAW STACKING & DRAWING WORK */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          B. How Draw Stacking &amp; Drawing Work
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3"
        >
          <h3 className="font-display font-bold text-sm text-white">
            Visual Stacking Rules
          </h3>

          <div className="p-2.5 rounded-xl bg-[#100407] border border-red-500/20 space-y-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-rose-200/60 font-semibold">On</span>
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 's1', color: 'red', value: 'draw2' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 's2', color: 'blue', value: 'draw2' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
            <p className="text-[11px] text-rose-200/70">
              Stack another +2 to pass the penalty forward.
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-[#100407] border border-red-500/20 space-y-2">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-rose-200/60 font-semibold">On</span>
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 's4', color: 'wild', value: 'wild4' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 's5', color: 'wild', value: 'wild4' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
            <p className="text-[11px] text-rose-200/70">
              Only another +4 can be stacked on a +4—you cannot play +2 on it.
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
            <strong className="text-[#FBBF24]">Live Stacking Example:</strong> Player A drops +2 → Player B stacks +2 → Player C has no +2, so Player C draws 4 cards (2 + 2) and misses their turn!
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2.5">
              <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
                Draw 1 Card &amp; Pass Turn
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                <div className="shrink-0 w-14 h-20 min-w-[56px]">
                  <UnoCardView
                    faceDown
                    size="sm"
                    className="shrink-0 w-full! h-full!"
                  />
                </div>
                <span className="text-xs text-rose-200/40">+</span>
                <span className="px-2 py-1 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                  <SkipForward className="w-3 h-3" />
                  <span>Pass</span>
                </span>
              </div>
            </div>
            <p className="text-xs text-rose-200/80 leading-relaxed">
              On your turn, tap the Draw Pile once to pick 1 card (even if you already have a matching card). After drawing 1 card, either play a valid card or tap <strong>Pass Turn</strong>.
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-[#100407] border border-red-500/20 text-[11px] text-rose-200/70">
            <strong className="text-white">Draw Pile Lock:</strong> You can never draw more than 1 voluntary card per turn, preventing endless deck-draining stalls.
          </div>
        </div>
      </div>
    </section>

    {/* SECTION C: ACTION & WILD CARDS */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          C. Action &amp; Wild Cards
        </span>
      </div>

      <div className="space-y-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'c_skip', color: 'blue', value: 'skip' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Skip</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                The next player loses their turn and gets skipped.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> Player B is about to play their last card—drop a Skip to block them!
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'c_rev', color: 'red', value: 'reverse' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Reverse</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Reverses play direction (↻ ↔ ↺). In a 2-player match, Reverse works just like a Skip and gives you another turn immediately.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> Play Reverse when the person next to you is close to winning so the turn goes back the other way.
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'c_d2', color: 'green', value: 'draw2' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Draw Two (+2)</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Forces next player to draw 2 cards and skip their turn (unless they stack another +2).
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> Drop Green +2 so your friend has to pick 2 extra cards.
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'c_wild', color: 'wild', value: 'wild' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Wild</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Can be played on any card at any time. Pick whichever color (Red, Yellow, Green, or Blue) continues next.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> You have no Green cards left—drop a Wild and change the color to Red.
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'c_w4', color: 'wild', value: 'wild4' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Wild Draw Four (+4)</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Choose any color and force the next player to draw 4 cards and skip their turn (unless they stack another +4).
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> Switch the color to Yellow and hit the next player with +4 cards!
          </div>
        </div>
      </div>
    </section>

    <SharedTableControlsSection />
  </>
));
NormalRules.displayName = 'NormalRules';

const FlipRules = React.memo(() => (
  <>
    {/* SECTION A: LIGHT VS DARK SIDE + COLORBLIND SYMBOLS */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          A. Dual-Sided Deck &amp; Colorblind-Safe Dark Colors
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
              1. Two Sides on Every Card (112 Cards)
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'fl_l', color: 'red', value: '5' }}
                  activeSide="LIGHT"
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <RefreshCw className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  faceOverride={{ color: 'pink', value: '5' }}
                  activeSide="DARK"
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            Every card has a <strong>Light Side</strong> (Red, Yellow, Green, Blue) and a <strong>Dark Side</strong>. Everyone plays on the same active side until someone drops a <strong>Flip</strong> card!
          </p>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-2.5"
        >
          <h3 className="font-display font-bold text-sm text-white">
            2. Colorblind-Safe Dark Side Symbols
          </h3>
          <div className="grid grid-cols-4 gap-2 justify-items-center">
            <div className="flex flex-col items-center gap-1">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  faceOverride={{ color: 'pink', value: '7' }}
                  activeSide="DARK"
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <span className="text-[10px] font-bold text-[#ff75af]">◆ Pink</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  faceOverride={{ color: 'teal', value: '7' }}
                  activeSide="DARK"
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <span className="text-[10px] font-bold text-[#66e3ff]">▲ Cyan</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  faceOverride={{ color: 'orange', value: '7' }}
                  activeSide="DARK"
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <span className="text-[10px] font-bold text-[#ffa34d]">● Orange</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  faceOverride={{ color: 'purple', value: '7' }}
                  activeSide="DARK"
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <span className="text-[10px] font-bold text-purple-300">■ Violet</span>
            </div>
          </div>
          <p className="text-[11px] text-rose-200/75">
            Each Dark Side color carries a distinct geometric corner symbol (◆ ▲ ● ■) for effortless distinction.
          </p>
        </div>
      </div>
    </section>

    {/* SECTION B: FLIPPING & STACKING */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          B. Flip Cards &amp; Draw Rules
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
              Flip Card (Light ↔ Dark)
            </h3>
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'fl_f', color: 'blue', value: 'flip' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            Playing a <strong>Flip</strong> card immediately flips the discard pile, draw pile, and every player&apos;s hand to the opposite side.
          </p>
          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
            <strong className="text-[#FBBF24]">Example:</strong> Someone is about to win on Light Side? Drop Flip to switch everyone&apos;s hand to Dark Side!
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3"
        >
          <h3 className="font-display font-bold text-sm text-white">
            UNO Flip Draw Stacking
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="shrink-0 w-12 h-18 min-w-[48px]">
              <UnoCardView
                card={{ id: 'fl_d1', color: 'green', value: 'draw1' }}
                size="xs"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="shrink-0 w-12 h-18 min-w-[48px]">
              <UnoCardView
                card={{ id: 'fl_w2', color: 'wild', value: 'wild2' }}
                size="xs"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
            <div className="shrink-0 w-12 h-18 min-w-[48px]">
              <UnoCardView
                faceOverride={{ color: 'orange', value: 'draw5' }}
                activeSide="DARK"
                size="xs"
                className="shrink-0 w-full! h-full!"
              />
            </div>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            Stack matching draw cards on their active side: <strong>+1 on +1</strong>, <strong>Wild +2 on Wild +2</strong> (Light Side), and <strong>+5 on +5</strong> (Dark Side). Standard 1-card Draw &amp; Pass applies.
          </p>
        </div>
      </div>
    </section>

    {/* SECTION C: UNO FLIP SPECIAL CARDS */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          C. Light &amp; Dark Special Cards
        </span>
      </div>

      <div className="space-y-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'fl_c1', color: 'yellow', value: 'draw1' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'fl_c2', color: 'wild', value: 'wild2' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Draw One (+1) &amp; Wild +2 (Light)</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                On the Light Side, +1 forces 1 card (stackable) and Wild +2 lets you choose a Light color while hitting the next player with +2.
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                faceOverride={{ color: 'pink', value: 'draw5' }}
                activeSide="DARK"
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Draw Five (+5) — Dark Side</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Forces the next player to draw 5 cards and lose their turn (unless they stack another +5).
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                faceOverride={{ color: 'teal', value: 'skip_all' }}
                activeSide="DARK"
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Skip Everyone — Dark Side</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Skips every other player at the table so you immediately take another turn!
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                faceOverride={{ color: 'wild', value: 'wild_draw_color' }}
                activeSide="DARK"
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Wild Draw Color — Dark Side</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Pick a Dark Side color; the next player must draw cards until they reveal a card of that chosen color!
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <SharedTableControlsSection />
  </>
));
FlipRules.displayName = 'FlipRules';

const NoMercyRules = React.memo(() => (
  <>
    {/* SECTION A: MERCY RULE, DRAW UNTIL PLAYABLE, 0 & 7 SWAP */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          A. Brutal No Mercy Rules (168 Cards)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* 25-Card Knockout */}
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
              1. 25-Card Mercy Knockout (KO)
            </h3>
            <span className="px-2 py-0.5 rounded-lg bg-red-600/25 border border-red-500/50 text-[11px] font-mono-num font-black text-rose-200 flex items-center gap-1 shrink-0">
              <Skull className="w-3.5 h-3.5 text-rose-400" />
              <span>25+</span>
            </span>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            If your hand ever reaches <strong>25 or more cards</strong>, you are immediately <strong>KNOCKED OUT</strong>! Your cards are shuffled back into the deck, and the match continues until 1 survivor remains.
          </p>
          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
            <strong className="text-[#FBBF24]">Example:</strong> You hold 18 cards and get hit by a +10 stack (28 cards) → Instant KO!
          </div>
        </div>

        {/* Draw Until You Can Play */}
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display font-bold text-sm text-white flex-1 min-w-0">
              2. Draw Until You Can Play
            </h3>
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                faceDown
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            When you voluntarily tap the Draw Pile (with no active penalty stack), you draw cards <strong>1-by-1 automatically</strong> until you draw a playable card—or hit 25 cards and get knocked out!
          </p>
          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
            <strong className="text-[#FBBF24]">Example:</strong> You have no matching card, tap Draw once, and pull 4 cards until a playable Blue card appears.
          </div>
        </div>

        {/* Optional 0 & 7 Swap Rules */}
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-2.5 md:col-span-2"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5 flex-1 min-w-0">
              <ArrowLeftRight className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <span>3. Optional 0 &amp; 7 Swap Rules (Host Toggle — Default OFF)</span>
            </h3>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'nm_0', color: 'red', value: '0' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'nm_7', color: 'blue', value: '7' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-rose-200/80 leading-relaxed">
            If the Host enables <strong>0 &amp; 7 Swap Rules</strong> in the Lobby: playing a <strong>0</strong> rotates every active player&apos;s hand to the next player in turn order, and playing a <strong>7</strong> lets you choose any opponent to swap entire hands with!
          </p>
        </div>
      </div>
    </section>

    {/* SECTION B: ESCALATING STACKING */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          B. Escalating Draw Stacking (+2 ≤ +4 ≤ +6 ≤ +10)
        </span>
      </div>

      <div
        style={RULE_CARD_STYLE}
        className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 space-y-3"
      >
        <p className="text-xs text-rose-200/85 leading-relaxed">
          You can stack any draw card of <strong>equal OR higher value</strong> onto an incoming draw penalty! You can never step downward to a smaller draw card.
        </p>

        <div className="p-3 rounded-xl bg-[#100407] border border-red-500/20 flex items-center justify-center gap-2 flex-wrap">
          <div className="shrink-0 w-12 h-18 min-w-[48px]">
            <UnoCardView
              card={{ id: 'ns1', color: 'red', value: 'draw2' }}
              size="xs"
              className="shrink-0 w-full! h-full!"
            />
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
          <div className="shrink-0 w-12 h-18 min-w-[48px]">
            <UnoCardView
              card={{ id: 'ns2', color: 'blue', value: 'draw4' }}
              size="xs"
              className="shrink-0 w-full! h-full!"
            />
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
          <div className="shrink-0 w-12 h-18 min-w-[48px]">
            <UnoCardView
              card={{ id: 'ns3', color: 'wild', value: 'wild6' }}
              size="xs"
              className="shrink-0 w-full! h-full!"
            />
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
          <div className="shrink-0 w-12 h-18 min-w-[48px]">
            <UnoCardView
              card={{ id: 'ns4', color: 'wild', value: 'wild10' }}
              size="xs"
              className="shrink-0 w-full! h-full!"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-rose-200/80">
          <div className="p-2 rounded-xl bg-[#100407] border border-red-500/15">
            <strong className="text-white">On +2:</strong> Play +2, +4, ⇄+4, +6, or +10
          </div>
          <div className="p-2 rounded-xl bg-[#100407] border border-red-500/15">
            <strong className="text-white">On +4 / ⇄+4:</strong> Play +4, ⇄+4, +6, or +10
          </div>
          <div className="p-2 rounded-xl bg-[#100407] border border-red-500/15">
            <strong className="text-white">On Wild +6:</strong> Play +6 or +10
          </div>
          <div className="p-2 rounded-xl bg-[#100407] border border-red-500/15">
            <strong className="text-white">On Wild +10:</strong> Play +10 only!
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
          <strong className="text-[#FBBF24]">Example:</strong> Player A plays +4 → Player B stacks Wild +6 (STACKED: +10) → Player C stacks Wild +10 (STACKED: +20) → Player D draws 20 cards!
        </div>
      </div>
    </section>

    {/* SECTION C: NO MERCY POWER CARDS */}
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
          C. No Mercy Power &amp; Wild Cards
        </span>
      </div>

      <div className="space-y-3">
        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'nm_da', color: 'green', value: 'discard_all' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Discard All (Colored)</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Discards itself AND every other card of that exact color from your hand at once!
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> Drop Green Discard All while holding 5 Green cards—all 6 vanish immediately!
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'nm_sa', color: 'yellow', value: 'skip_all' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Skip Everyone</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Skips all other players at the table—you immediately get another turn!
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'nm_d4', color: 'red', value: 'draw4' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Draw Four (+4 Colored)</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Adds +4 to the stack without changing the active color. Stackable with +4, Wild Reverse +4, +6, or +10.
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'nm_wr4', color: 'wild', value: 'wild_reverse_draw4' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Wild Reverse Draw 4</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Pick any color, reverse turn direction, and add +4 to the stack! In a 2-player game, reversing rebounds the +4 back onto YOU unless you stack!
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'nm_w6', color: 'wild', value: 'wild6' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
              <div className="shrink-0 w-12 h-18 min-w-[48px]">
                <UnoCardView
                  card={{ id: 'nm_w10', color: 'wild', value: 'wild10' }}
                  size="xs"
                  className="shrink-0 w-full! h-full!"
                />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Wild Draw 6 (+6) &amp; Wild Draw 10 (+10)</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Pick any color and slam +6 or +10 onto the stack! Wild +10 can only be stacked with another Wild +10.
              </p>
            </div>
          </div>
        </div>

        <div
          style={RULE_CARD_STYLE}
          className="bg-[#16080C] border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3.5 w-full sm:flex-1 min-w-0">
            <div className="shrink-0 w-14 h-20 min-w-[56px]">
              <UnoCardView
                card={{ id: 'nm_wcr', color: 'wild', value: 'wild_color_roulette' }}
                size="sm"
                className="shrink-0 w-full! h-full!"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-display font-bold text-sm text-white">Wild Color Roulette</h4>
              <p className="text-xs text-rose-200/80 mt-0.5 leading-relaxed">
                Cannot be stacked! Forces the next player to pick a color and draw cards 1-by-1 until revealing a card of that color (Wilds do not count), ending their turn.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 md:w-72 p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
            <strong className="text-[#FBBF24]">Example:</strong> Victim picks Blue, draws Red 2, Wild +6, Green Skip, and finally Blue 9 → all 4 cards join their hand!
          </div>
        </div>
      </div>
    </section>

    <SharedTableControlsSection />
  </>
));
NoMercyRules.displayName = 'NoMercyRules';

export const RulesModal: React.FC<RulesModalProps> = React.memo(({
  isOpen,
  onClose,
  initialTab = 'normal',
}) => {
  const [activeTab, setActiveTab] = useState<GameMode>(initialTab);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0406]/92 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl bg-[#16080C] border border-red-500/25 border-t-red-400/35 shadow-[0_20px_50px_rgba(0,0,0,0.85)] rounded-3xl flex flex-col max-h-[92dvh] overflow-hidden">
        {/* Top Header & Navigation */}
        <header className="px-4 sm:px-5 py-3.5 border-b border-red-500/20 shrink-0 bg-[#120508] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-3 rounded-xl bg-[#200A10] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                aria-label="Back to match"
              >
                <X className="w-4 h-4 text-rose-300" />
                <span>Close</span>
              </button>

              <div className="inline-flex items-baseline font-display text-xl sm:text-2xl tracking-tight whitespace-nowrap">
                <span className="font-extrabold text-white">letsplay</span>
                <span className="relative font-black bg-gradient-to-r from-red-500 via-amber-400 to-rose-400 bg-clip-text text-transparent">
                  uno
                </span>
                <span className="ml-2 font-display font-bold text-sm sm:text-base text-rose-200/80">
                  Rules
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-[11px] font-semibold text-[#FBBF24] hidden sm:inline-block">
                {TAB_BADGES[activeTab]}
              </span>
            </div>
          </div>

          {/* 3-Mode Tab Bar */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0C0305] border border-red-500/20 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('normal')}
              className={`min-h-[38px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'normal'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                  : 'text-rose-200/70 hover:text-white'
              }`}
            >
              Normal UNO
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('flip')}
              className={`min-h-[38px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'flip'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                  : 'text-rose-200/70 hover:text-white'
              }`}
            >
              UNO Flip
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('no_mercy')}
              className={`min-h-[38px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'no_mercy'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/30'
                  : 'text-rose-200/70 hover:text-white'
              }`}
            >
              No Mercy
            </button>
          </div>
        </header>

        {/* Hardware-Accelerated Scrollable Rules Content */}
        <div
          ref={scrollContainerRef}
          style={SCROLL_CONTAINER_STYLE}
          className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6 space-y-6"
        >
          {activeTab === 'normal' && <NormalRules />}
          {activeTab === 'flip' && <FlipRules />}
          {activeTab === 'no_mercy' && <NoMercyRules />}
        </div>
      </div>
    </div>
  );
});
RulesModal.displayName = 'RulesModal';
