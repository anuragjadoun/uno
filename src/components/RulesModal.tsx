import React from 'react';
import {
  X,
  BookOpen,
  ArrowRight,
  Trophy,
  SkipForward,
  Hand,
  Megaphone,
  AlertTriangle,
} from 'lucide-react';
import { UnoCardView } from './UnoCardView';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0406]/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-3xl my-auto bg-[#16080C]/95 border border-red-500/25 border-t-red-400/35 shadow-[0_20px_50px_rgba(0,0,0,0.85)] rounded-3xl flex flex-col max-h-[92dvh] overflow-hidden">
        {/* Top Header & Navigation */}
        <header className="px-5 py-4 border-b border-red-500/20 flex items-center justify-between gap-3 shrink-0 bg-[#120508]/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-3 rounded-xl bg-[#200A10] hover:bg-[#2A0E15] border border-red-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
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

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-[11px] font-semibold text-[#FBBF24] hidden xs:inline-block">
              Normal UNO • Easy Guide
            </span>
          </div>
        </header>

        {/* Scrollable Rules Content */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 space-y-6">
          {/* SECTION A: HOW TO WIN & BASIC SETUP */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
                A. How to Win &amp; Basic Setup
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Rule 1: 7 Cards to Start */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-bold text-sm text-white">
                      1. Cards to Start (7 Cards)
                    </h3>
                    <div className="flex -space-x-3 shrink-0">
                      <div className="-rotate-12">
                        <UnoCardView card={{ id: 'r1', color: 'red', value: '3' }} size="xxs" />
                      </div>
                      <div className="z-10">
                        <UnoCardView card={{ id: 'r2', color: 'blue', value: '7' }} size="xxs" />
                      </div>
                      <div className="rotate-12">
                        <UnoCardView card={{ id: 'r3', color: 'green', value: '9' }} size="xxs" />
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-rose-200/80 leading-relaxed">
                    Every player starts with <strong>7 cards</strong> (or 5 / 10 if the Host changes it in the lobby).
                  </p>
                </div>
              </div>

              {/* Rule 2: Match Color, Number, or Symbol */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-bold text-sm text-white">
                      2. Match Color, Number, or Symbol
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <UnoCardView card={{ id: 'm1', color: 'red', value: '7' }} size="xxs" />
                      <span className="text-xs text-[#FBBF24]">matches</span>
                      <UnoCardView card={{ id: 'm2', color: 'blue', value: '7' }} size="xxs" />
                    </div>
                  </div>
                  <p className="text-xs text-rose-200/80 leading-relaxed">
                    Play a card that matches the top pile&apos;s <strong>color</strong>, <strong>number</strong>, or <strong>symbol</strong>. Cards do not glow or highlight—keep your eyes sharp!
                  </p>
                </div>
              </div>

              {/* Rule 3: Cannot Win on a Special Card */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-white">
                    3. Cannot Win on a Special Card
                  </h3>
                  <div className="relative shrink-0">
                    <UnoCardView card={{ id: 'sp1', color: 'red', value: 'skip' }} size="xxs" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow">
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

              {/* Rule 4: Play Until Only 1 Loser Remains */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-bold text-sm text-white">
                      4. Play Until Only 1 Loser Remains
                    </h3>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-[#FBBF24]">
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
              {/* Visual Stacking Diagram Card */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-white">
                  Visual Stacking Rules
                </h3>

                {/* Row 1: +2 Stacking */}
                <div className="p-2.5 rounded-xl bg-[#100407]/80 border border-red-500/20 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-rose-200/60 font-semibold">On</span>
                    <UnoCardView card={{ id: 's1', color: 'red', value: 'draw2' }} size="xxs" />
                    <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <UnoCardView card={{ id: 's2', color: 'blue', value: 'draw2' }} size="xxs" />
                    <span className="text-rose-200/60">or</span>
                    <UnoCardView card={{ id: 's3', color: 'wild', value: 'wild4' }} size="xxs" />
                  </div>
                  <p className="text-[11px] text-rose-200/70">
                    Stack another +2 or +4 to pass the penalty forward.
                  </p>
                </div>

                {/* Row 2: +4 Stacking */}
                <div className="p-2.5 rounded-xl bg-[#100407]/80 border border-red-500/20 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-rose-200/60 font-semibold">On</span>
                    <UnoCardView card={{ id: 's4', color: 'wild', value: 'wild4' }} size="xxs" />
                    <ArrowRight className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <UnoCardView card={{ id: 's5', color: 'wild', value: 'wild4' }} size="xxs" />
                  </div>
                  <p className="text-[11px] text-rose-200/70">
                    Only another +4 can be stacked on a +4—you cannot play +2 on it.
                  </p>
                </div>

                {/* Live Stacking Example */}
                <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
                  <strong className="text-[#FBBF24]">Live Stacking Example:</strong> Player A drops +2 → Player B stacks +2 → Player C has no +2 or +4, so Player C draws 4 cards (2 + 2) and misses their turn!
                </div>
              </div>

              {/* Draw 1 Card & Pass Turn Card */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-white">
                      Draw 1 Card &amp; Pass Turn
                    </h3>
                    <div className="flex items-center gap-2">
                      <UnoCardView faceDown size="xxs" />
                      <span className="text-xs text-rose-200/40">+</span>
                      <span className="px-2 py-0.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                        <SkipForward className="w-3 h-3" />
                        <span>Pass</span>
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-rose-200/80 leading-relaxed">
                    On your turn, you can tap the Draw Pile once to pick 1 card (even if you already have a matching card). After drawing 1 card, either play a valid card or tap <strong>Pass Turn</strong>.
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-[#100407]/80 border border-red-500/20 text-[11px] text-rose-200/70">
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
              {/* 1. Skip */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <UnoCardView card={{ id: 'c_skip', color: 'blue', value: 'skip' }} size="sm" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-white">Skip</h4>
                    <p className="text-xs text-rose-200/80 mt-0.5">
                      The next player loses their turn and gets skipped.
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-auto sm:max-w-xs p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
                  <strong className="text-[#FBBF24]">Example:</strong> Player B is about to play their last card—drop a Skip to block them!
                </div>
              </div>

              {/* 2. Reverse */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <UnoCardView card={{ id: 'c_rev', color: 'red', value: 'reverse' }} size="sm" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-white">Reverse</h4>
                    <p className="text-xs text-rose-200/80 mt-0.5">
                      Reverses play direction (↻ ↔ ↺). In a 2-player match, Reverse works just like a Skip and gives you another turn immediately.
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-auto sm:max-w-xs p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
                  <strong className="text-[#FBBF24]">Example:</strong> Play Reverse when the person next to you is close to winning so the turn goes back the other way.
                </div>
              </div>

              {/* 3. Draw Two / +2 */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <UnoCardView card={{ id: 'c_d2', color: 'green', value: 'draw2' }} size="sm" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-white">Draw Two (+2)</h4>
                    <p className="text-xs text-rose-200/80 mt-0.5">
                      Forces next player to draw 2 cards and skip their turn (unless they stack another +2 or +4).
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-auto sm:max-w-xs p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
                  <strong className="text-[#FBBF24]">Example:</strong> Drop Green +2 so your friend has to pick 2 extra cards.
                </div>
              </div>

              {/* 4. Wild */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <UnoCardView card={{ id: 'c_wild', color: 'wild', value: 'wild' }} size="sm" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-white">Wild</h4>
                    <p className="text-xs text-rose-200/80 mt-0.5">
                      Can be played on any card at any time. Pick whichever color (Red, Yellow, Green, or Blue) continues next.
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-auto sm:max-w-xs p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
                  <strong className="text-[#FBBF24]">Example:</strong> You have no Green cards left—drop a Wild and change the color to Red.
                </div>
              </div>

              {/* 5. Wild Draw Four / +4 */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <UnoCardView card={{ id: 'c_w4', color: 'wild', value: 'wild4' }} size="sm" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-white">Wild Draw Four (+4)</h4>
                    <p className="text-xs text-rose-200/80 mt-0.5">
                      Choose any color and force the next player to draw 4 cards and skip their turn (unless they stack another +4).
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-auto sm:max-w-xs p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200 shrink-0">
                  <strong className="text-[#FBBF24]">Example:</strong> Switch the color to Yellow and hit the next player with +4 cards!
                </div>
              </div>
            </div>
          </section>

          {/* SECTION D: SPECIAL letsplayuno TABLE CONTROLS */}
          <section className="space-y-3 pb-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-display font-extrabold text-xs shadow-sm shadow-red-600/30">
                D. Special Table Controls &amp; Penalties
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* 1. Combo Multi-Drop (Long Press) */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-white">
                    1. Combo Multi-Drop (Long Press)
                  </h3>
                  <div className="flex items-center -space-x-3">
                    <UnoCardView card={{ id: 'lp1', color: 'green', value: '7' }} size="xxs" />
                    <div className="z-10 translate-x-1 translate-y-1">
                      <UnoCardView card={{ id: 'lp2', color: 'green', value: '7' }} size="xxs" />
                    </div>
                    <span className="pl-3 text-rose-300">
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
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-white">
                    2. Strict UNO! &amp; Red CAUGHT! (+7)
                  </h3>
                  <div className="flex items-center gap-1.5">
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
                  When you have 2 cards on your turn, tap <strong>UNO!</strong> BEFORE playing your card. If you forget and drop to 1 card, the <strong>CAUGHT!</strong> button turns bright RED for everyone else—whoever taps it first forces you to draw <strong>+7 penalty cards</strong>!
                </p>
                <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
                  <strong className="text-[#FBBF24]">Example:</strong> You drop from 2 cards to 1 without tapping UNO! → Your friend taps the red CAUGHT! button → You immediately draw +7 cards!
                </div>
              </div>

              {/* 3. False UNO! + Stack Draw (+1 Penalty) */}
              <div className="bg-[#16080C]/90 border border-red-500/25 rounded-2xl p-4 space-y-3 md:col-span-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-white">
                    3. False <span className="font-mono">UNO!</span> + Stack Draw (+1 Penalty)
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg bg-[#200A10] border border-red-500/30 text-[10px] font-bold text-rose-200 flex items-center gap-1">
                      <Megaphone className="w-3 h-3 text-rose-300" />
                      <span>UNO!</span>
                    </span>
                    <UnoCardView card={{ id: 'rule_d3', color: 'red', value: '1' }} size="xxs" />
                    <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold shadow">
                      +1
                    </span>
                  </div>
                </div>
                <p className="text-xs text-rose-200/80 leading-relaxed">
                  If you have 2 cards, press <strong>UNO!</strong>, and then draw from the stack instead of playing a card, you get +1 extra penalty card (2 cards total) and your UNO! call is cancelled.
                </p>
                <div className="p-2.5 rounded-xl bg-amber-950/40 border border-[#FBBF24]/50 text-[11px] text-amber-200">
                  <strong className="text-[#FBBF24]">Example:</strong> You hold 2 cards, tap UNO!, and then tap the Draw Pile—you immediately receive 1 drawn card + 1 penalty card (4 cards total)!
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
