import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { SpiralLogo } from './SpiralLogo';

interface LaunchSplashProps {
  onComplete: () => void;
}

export const LaunchSplash: React.FC<LaunchSplashProps> = ({ onComplete }) => {
  const [timelineStarted, setTimelineStarted] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Visibility-synced 2500ms timer: only starts once a visible frame is painted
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
      }, 1950);

      doneTimer = window.setTimeout(() => {
        onComplete();
      }, 2500);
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
      animate={exiting ? { opacity: 0, scale: 1.03 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-0 z-50 bg-[#0A0406] flex flex-col items-center justify-center px-6 select-none ${
        exiting ? 'pointer-events-none' : 'cursor-pointer'
      }`}
    >
      {/* Subtle Crimson Velvet Radial Glow */}
      <div
        aria-hidden="true"
        className="absolute w-72 h-72 rounded-full bg-radial from-red-600/18 via-rose-600/8 to-transparent blur-2xl pointer-events-none"
      />

      {/* Animated 4-Blade UNO Spiral Vortex */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5, rotate: -180 }}
        animate={
          timelineStarted
            ? { opacity: 1, scale: 1, rotate: 0 }
            : { opacity: 0, scale: 0.5, rotate: -180 }
        }
        transition={{
          duration: 0.95,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative flex items-center justify-center"
      >
        <SpiralLogo size={104} className="drop-shadow-[0_0_28px_rgba(245,158,11,0.28)]" />
      </motion.div>

      {/* Bold "letsplayuno" Wordmark Fade-In */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.95 }}
        animate={
          timelineStarted
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 14, scale: 0.95 }
        }
        transition={{
          duration: 0.65,
          delay: 0.45,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="mt-6 text-center"
      >
        <div className="font-display font-black text-4xl sm:text-5xl tracking-tight leading-none">
          <span className="text-white">lets</span>
          <span className="text-[#F59E0B]">play</span>
          <span className="text-[#EF4444]">uno</span>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={timelineStarted ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
          transition={{ duration: 0.45, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2.5 text-xs sm:text-sm font-medium text-zinc-400 tracking-wide"
        >
          friends • cards • zero lag
        </motion.p>
      </motion.div>
    </motion.div>
  );
};
