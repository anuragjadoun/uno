import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface LaunchSplashProps {
  onComplete: () => void;
}

const SPLASH_CARDS = [
  { color: '#EF4444', angle: -18, x: -42, y: 8, label: '7', delay: 0 },
  { color: '#3B82F6', angle: -6, x: -14, y: 1, label: '⇄', delay: 0.08 },
  { color: '#22C55E', angle: 6, x: 14, y: 1, label: '+2', delay: 0.16 },
  { color: '#FACC15', angle: 18, x: 42, y: 8, label: '+4', delay: 0.24 },
];

export const LaunchSplash: React.FC<LaunchSplashProps> = ({ onComplete }) => {
  const [timelineStarted, setTimelineStarted] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Visibility-synced 3000ms timer: only starts once a visible frame is painted
  useEffect(() => {
    let rafId = 0;
    let exitTimer = 0;
    let doneTimer = 0;
    let started = false;

    const beginTimeline = () => {
      if (started) return;
      started = true;
      setTimelineStarted(true);

      exitTimer = window.setTimeout(() => {
        setExiting(true);
      }, 2400);

      doneTimer = window.setTimeout(() => {
        onComplete();
      }, 3000);
    };

    const waitForVisibleFrame = () => {
      if (document.visibilityState === 'visible') {
        rafId = window.requestAnimationFrame(() => {
          if (document.visibilityState === 'visible') {
            beginTimeline();
          }
        });
      }
    };

    waitForVisibleFrame();
    document.addEventListener('visibilitychange', waitForVisibleFrame);

    return () => {
      document.removeEventListener('visibilitychange', waitForVisibleFrame);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (exitTimer) window.clearTimeout(exitTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onComplete, 180);
  };

  return (
    <motion.div
      onClick={handleSkip}
      role="button"
      tabIndex={0}
      aria-label="Skip launch animation"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSkip();
      }}
      initial={{ opacity: 1, scale: 1 }}
      animate={exiting ? { opacity: 0, scale: 1.04 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-0 z-50 bg-[#0B0F1A] flex flex-col items-center justify-center px-6 select-none ${
        exiting ? 'pointer-events-none' : 'cursor-pointer'
      }`}
    >
      {/* Fanned 4-Card Emblem (0.0s - 0.7s fan out, 1.4s - 2.4s gentle float) */}
      <motion.div
        animate={timelineStarted ? { y: [0, -6, 0] } : { y: 0 }}
        transition={{
          delay: 1.35,
          duration: 1.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative w-44 h-36 flex items-center justify-center"
      >
        {SPLASH_CARDS.map((card, i) => (
          <motion.div
            key={card.color}
            initial={{ opacity: 0, scale: 0.35, rotate: 0, x: 0, y: 24 }}
            animate={
              timelineStarted
                ? {
                    opacity: 1,
                    scale: 1,
                    rotate: card.angle,
                    x: card.x,
                    y: card.y,
                  }
                : { opacity: 0, scale: 0.35, rotate: 0, x: 0, y: 24 }
            }
            transition={{
              type: 'spring',
              stiffness: 260,
              damping: 20,
              delay: card.delay,
            }}
            style={{
              backgroundColor: card.color,
              zIndex: i + 1,
            }}
            className="absolute w-16 h-24 rounded-xl border-[3px] border-white shadow-2xl flex items-center justify-center"
          >
            <div className="w-[80%] h-[60%] rounded-[999px] border-2 border-white/85 bg-black/15 -rotate-24 flex items-center justify-center">
              <span className="rotate-24 font-display font-black text-xl text-white drop-shadow">
                {card.label}
              </span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Bold "letsplayuno" Wordmark (0.6s - 1.4s pop & slide in) */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.92 }}
        animate={
          timelineStarted
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 18, scale: 0.92 }
        }
        transition={{
          type: 'spring',
          stiffness: 280,
          damping: 22,
          delay: 0.6,
        }}
        className="mt-7 text-center"
      >
        <div className="font-display font-black text-4xl sm:text-5xl tracking-tight leading-none">
          <span className="text-white">lets</span>
          <span className="text-[#FACC15]">play</span>
          <span className="text-[#EF4444]">uno</span>
        </div>

        {/* Minimal Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={timelineStarted ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.45, delay: 1.05, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2.5 text-xs sm:text-sm font-medium text-slate-400 tracking-wide"
        >
          friends • cards • zero lag
        </motion.p>
      </motion.div>
    </motion.div>
  );
};
