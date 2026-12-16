import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChapterId, ClubId } from '../data/videoScript';

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  format?: (n: number) => string;
  className?: string;
}

/**
 * Smooth count-up numeric counter for documentary stats (titles, members, trophies).
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 750,
  format = (n) => Math.round(n).toString(),
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let rafId: number;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(value * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return <span className={className}>{format(displayValue)}</span>;
};

interface StageEffectsProps {
  chapterId: ChapterId;
  visualCue: string;
  scoreFlash?: ClubId | null;
  isPlaying: boolean;
}

const AMBIENT_MOTES = [
  { left: '12%', top: '76%', size: 2, dur: '7.5s', delay: '0s' },
  { left: '24%', top: '62%', size: 3, dur: '9s', delay: '1.2s' },
  { left: '38%', top: '82%', size: 2, dur: '6.8s', delay: '2.4s' },
  { left: '53%', top: '70%', size: 2.5, dur: '8.2s', delay: '0.7s' },
  { left: '67%', top: '78%', size: 2, dur: '7.1s', delay: '3.1s' },
  { left: '79%', top: '64%', size: 3, dur: '8.8s', delay: '1.8s' },
  { left: '88%', top: '74%', size: 2, dur: '6.4s', delay: '0.4s' },
  { left: '18%', top: '34%', size: 2, dur: '9.5s', delay: '2.1s' },
  { left: '83%', top: '32%', size: 2, dur: '8.4s', delay: '2.9s' },
];

const CLUB_ACCENT: Record<ClubId, string> = {
  benfica: 'rgba(225, 29, 72, 0.32)',
  porto: 'rgba(37, 99, 235, 0.34)',
  sporting: 'rgba(22, 163, 74, 0.32)',
};

/**
 * Post-production cinema & broadcast effects layered cleanly inside the 16:9 stage:
 * - Drifting Arena spotlight & subtle dust motes
 * - Score-point shockwave pulse & laser flash
 * - Vintage 1960s film grain + flicker during B&W segment
 * - Chapter transition wipe bar
 * - Championship beam glow on final verdict
 */
export const StageEffects: React.FC<StageEffectsProps> = ({
  chapterId,
  visualCue,
  scoreFlash,
  isPlaying,
}) => {
  const isVintage = visualCue === 'camp-bw';
  const isWinner = visualCue === 'ver-winner';
  const isPointCue = Boolean(scoreFlash);

  const spotlightColor = scoreFlash
    ? CLUB_ACCENT[scoreFlash]
    : isWinner
    ? 'rgba(37, 99, 235, 0.28)'
    : visualCue === 'euro-guttmann' || visualCue === '30y-benfica-2026'
    ? 'rgba(185, 28, 60, 0.24)'
    : 'rgba(185, 28, 60, 0.14)';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-20" aria-hidden="true">
      {/* Drifting Arena Spotlight */}
      <div
        className={`absolute -inset-[12%] transition-colors duration-700 ${
          isPlaying ? 'animate-spotlight-drift' : ''
        }`}
        style={{
          background: `radial-gradient(circle at 50% 42%, ${spotlightColor}, rgba(255,255,255,0.03) 34%, transparent 66%)`,
        }}
      />

      {/* Subtle Diagonal Broadcast Sheen Sweep */}
      {isPlaying && !isVintage && (
        <div className="absolute inset-y-0 w-[26%] bg-gradient-to-r from-transparent via-white/[0.028] to-transparent animate-light-sweep" />
      )}

      {/* Ambient Arena Floating Motes */}
      {isPlaying &&
        AMBIENT_MOTES.map((m, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-white/35 animate-ember"
            style={
              {
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                '--ember-dur': m.dur,
                '--ember-delay': m.delay,
              } as React.CSSProperties
            }
          />
        ))}

      {/* Score Point Shockwave Burst */}
      <AnimatePresence>
        {isPointCue && scoreFlash && (
          <motion.div
            key={`shockwave-${visualCue}-${scoreFlash}`}
            initial={{ opacity: 0.9, scale: 0.45 }}
            animate={{ opacity: 0, scale: 2.15 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[38%] aspect-square rounded-full border-2"
            style={{
              borderColor:
                scoreFlash === 'benfica'
                  ? 'rgba(225, 29, 72, 0.75)'
                  : scoreFlash === 'porto'
                  ? 'rgba(59, 130, 246, 0.75)'
                  : 'rgba(34, 197, 94, 0.75)',
              boxShadow: `0 0 60px ${CLUB_ACCENT[scoreFlash]}`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Final Verdict Dual Championship Beams */}
      <AnimatePresence>
        {isWinner && (
          <motion.div
            key="winner-beams"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0"
          >
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[55%] h-[55%] rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(37,99,235,0.28) 0%, rgba(185,28,60,0.12) 48%, transparent 72%)',
              }}
            />
            <motion.div
              initial={{ scaleX: 0, opacity: 0.9 }}
              animate={{ scaleX: 1, opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 top-1/2 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Vintage 1960s Archival Film Grain & Flicker */}
      {isVintage && (
        <>
          <div
            className="absolute -inset-6 opacity-[0.14] animate-grain-shift"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.55) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.35) 1px, transparent 0)',
              backgroundSize: '18px 18px, 13px 13px',
              backgroundPosition: '0 0, 7px 9px',
            }}
          />
          <div className="absolute inset-0 bg-white animate-film-flicker" />
          <div className="absolute top-[13%] right-[3.5%] flex items-center gap-2 border border-white/30 bg-black/80 px-2.5 py-1">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="font-mono-tabular text-[10px] tracking-widest text-zinc-200 uppercase">
              ARQUIVO · 1960–79
            </span>
          </div>
        </>
      )}

      {/* Chapter Transition Crimson Laser Wipe */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`wipe-${chapterId}`}
          initial={{ x: '-100%', opacity: 0.95 }}
          animate={{ x: '110%', opacity: 0 }}
          transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 w-[18%] bg-gradient-to-r from-transparent via-[#E11D48]/30 to-transparent border-r-2 border-[#E11D48]"
        />
      </AnimatePresence>

      {/* Cinema Vignette */}
      <div className="absolute inset-0 stage-vignette" />
    </div>
  );
};
