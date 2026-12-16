import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChapterMeta, ClubId, ScoreState } from '../data/videoScript';
import { ClubCrest } from './ClubCrests';
import { ArenaDebateLogo } from './ArenaMotifs';

interface BroadcastOverlayProps {
  chapter: ChapterMeta;
  scores: ScoreState;
  scoreFlash?: ClubId | null;
  captionText: string;
  showSubtitles: boolean;
  progressInBeat: number;
}

interface CaptionChunk {
  text: string;
  words: string[];
  startRatio: number;
  endRatio: number;
}

/**
 * Splits a full narration paragraph into punchy, natural 1-line (or compact 2-line)
 * broadcast subtitle chunks weighted by spoken length, avoiding 1-word orphans.
 */
export function buildCaptionChunks(text: string): CaptionChunk[] {
  const rawClauses = text
    .split(/(?<=[.!?…:;])\s+|(?<=,)\s+(?=.{12,})/)
    .map((s) => s.trim())
    .filter(Boolean);

  const balancedPhrases: string[] = [];
  const MAX_WORDS = 6;
  const MAX_CHARS = 38;

  for (const clause of rawClauses) {
    const words = clause.split(/\s+/);
    if (words.length <= MAX_WORDS && clause.length <= MAX_CHARS) {
      balancedPhrases.push(clause);
      continue;
    }

    const numParts = Math.ceil(Math.max(words.length / 5.5, clause.length / 36));
    const perPart = Math.ceil(words.length / numParts);
    for (let i = 0; i < words.length; i += perPart) {
      const slice = words.slice(i, i + perPart);
      // Avoid 1-word orphan chunk at the end of a clause
      if (slice.length === 1 && balancedPhrases.length > 0) {
        balancedPhrases[balancedPhrases.length - 1] += ` ${slice[0]}`;
      } else {
        const part = slice.join(' ').trim();
        if (part) balancedPhrases.push(part);
      }
    }
  }

  if (balancedPhrases.length === 0) {
    return [{ text, words: text.split(/\s+/), startRatio: 0, endRatio: 1 }];
  }

  const weights = balancedPhrases.map((phrase) => {
    const pauseBonus = /[.!?]$/.test(phrase) ? 6 : /[,:;—]$/.test(phrase) ? 3 : 0;
    return Math.max(8, phrase.length + pauseBonus);
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cursor = 0;
  return balancedPhrases.map((phrase, idx) => {
    const share = weights[idx] / totalWeight;
    const startRatio = cursor;
    const endRatio = idx === balancedPhrases.length - 1 ? 1 : cursor + share;
    cursor = endRatio;
    return {
      text: phrase,
      words: phrase.split(/\s+/),
      startRatio,
      endRatio,
    };
  });
}

export function isKeyEmphasisWord(rawWord: string): boolean {
  const clean = rawWord.replace(/[«».,!?:;()—–-]/g, '').toLowerCase();
  if (!clean) return false;
  if (/^\d+([.,–-]\d+)?%?$/.test(clean)) return true;
  return [
    'benfica',
    'benfiquista',
    'porto',
    'portista',
    'sporting',
    'sportinguista',
    'boavista',
    'eusébio',
    'eusebio',
    'ronaldo',
    'figo',
    'guttmann',
    'morais',
    'zero',
    'penta',
    'tetra',
    'veredicto',
    'europa',
    'campeões',
    'champions',
    'alcochete',
    'seixal',
    'olival',
  ].includes(clean);
}

export const BroadcastOverlay: React.FC<BroadcastOverlayProps> = ({
  chapter,
  scores,
  scoreFlash,
  captionText,
  showSubtitles,
  progressInBeat,
}) => {
  const showScorebug = chapter.id !== 'intro';
  const clampedProgress = Math.max(0, Math.min(0.9999, progressInBeat));

  const chunks = useMemo(() => buildCaptionChunks(captionText), [captionText]);

  const activeChunkIndex = useMemo(() => {
    const idx = chunks.findIndex(
      (c) => clampedProgress >= c.startRatio && clampedProgress < c.endRatio
    );
    return idx >= 0 ? idx : chunks.length - 1;
  }, [chunks, clampedProgress]);

  const activeChunk = chunks[activeChunkIndex];
  const chunkSpan = Math.max(0.01, activeChunk.endRatio - activeChunk.startRatio);
  const progressInChunk = Math.max(
    0,
    Math.min(1, (clampedProgress - activeChunk.startRatio) / chunkSpan)
  );
  const activeWordIndex = Math.min(
    activeChunk.words.length - 1,
    Math.floor(progressInChunk * activeChunk.words.length)
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between">
      {/* Smooth lower-third broadcast scrim when subtitles are active */}
      {showSubtitles && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[23%] bg-gradient-to-t from-black via-black/75 to-transparent"
          aria-hidden="true"
        />
      )}

      {/* Top ArenaDebate HUD */}
      <div className="relative z-10 flex items-start justify-between gap-4 p-[2.6%] pb-0">
        {/* Channel Emblem + Chapter Index */}
        <motion.div
          key={chapter.id}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-3 bg-black/85 border border-white/15 px-3 py-1.5"
        >
          <ArenaDebateLogo className="w-7 h-5 shrink-0" />
          <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
          <span className="font-mono-tabular text-[clamp(10px,1vw,13px)] font-bold text-[#E11D48]">
            {chapter.index}
          </span>
          <span className="font-display font-bold uppercase tracking-wider text-[clamp(11px,1.1vw,14px)] text-white">
            {chapter.title}
          </span>
        </motion.div>

        {/* Live ArenaDebate Scorebug */}
        <AnimatePresence>
          {showScorebug && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center bg-black/90 border border-white/15 shadow-2xl"
            >
              {(
                [
                  { id: 'benfica', label: 'SLB', color: '#B91C3C', score: scores.benfica },
                  { id: 'porto', label: 'FCP', color: '#2563EB', score: scores.porto },
                  { id: 'sporting', label: 'SCP', color: '#16A34A', score: scores.sporting },
                ] as const
              ).map((club, idx) => {
                const isFlashing = scoreFlash === club.id;
                const isZero = club.score === 0;
                return (
                  <div
                    key={club.id}
                    className={`relative flex items-center gap-2 px-3 py-1.5 overflow-visible ${
                      idx > 0 ? 'border-l border-white/15' : ''
                    } transition-colors duration-300`}
                    style={{
                      backgroundColor: isFlashing ? `${club.color}4D` : 'transparent',
                      boxShadow: isFlashing ? `inset 0 -2px 0 ${club.color}` : 'none',
                    }}
                  >
                    <AnimatePresence>
                      {isFlashing && (
                        <motion.span
                          key={`plus-${club.id}-${club.score}`}
                          initial={{ opacity: 0, y: 6, scale: 0.8 }}
                          animate={{ opacity: [0, 1, 1, 0], y: -18, scale: 1.05 }}
                          transition={{ duration: 1.4, ease: 'easeOut' }}
                          className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-[#E11D48] text-white font-mono-tabular font-extrabold text-[10px] px-1.5 py-0.5 tracking-wider shadow-lg whitespace-nowrap"
                        >
                          +1 PONTO
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <ClubCrest
                      club={club.id}
                      className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-opacity ${
                        isZero ? 'grayscale opacity-45' : 'opacity-100'
                      }`}
                    />
                    <span className="font-display font-bold text-[clamp(11px,1.1vw,15px)] tracking-wider text-zinc-300">
                      {club.label}
                    </span>
                    <motion.span
                      key={`${club.id}-${club.score}`}
                      initial={{ scale: 1.65, color: '#E11D48' }}
                      animate={{ scale: 1, color: isZero ? '#71717A' : '#FFFFFF' }}
                      transition={{ duration: 0.45, type: 'spring', stiffness: 260, damping: 18 }}
                      className="font-mono-tabular font-extrabold text-[clamp(12px,1.25vw,17px)] w-4 text-center"
                    >
                      {club.score}
                    </motion.span>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Safe-Lane Borderless Cinema Subtitles */}
      <div className="relative z-10 flex justify-center px-[8%] pb-[2.8%]">
        <AnimatePresence mode="wait">
          {showSubtitles && (
            <motion.div
              key={`${captionText}-${activeChunkIndex}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="max-w-[76%] text-center"
            >
              <p className="font-sans text-[clamp(14px,1.72vw,25px)] leading-[1.28] font-bold tracking-[0.008em] [text-shadow:0_2px_4px_rgba(0,0,0,1),0_0_16px_rgba(0,0,0,0.95)]">
                {activeChunk.words.map((word, wIdx) => {
                  const isSpoken = wIdx <= activeWordIndex;
                  const isCurrent = wIdx === activeWordIndex;
                  const isEmphasis = isKeyEmphasisWord(word);

                  const wordColor = isCurrent
                    ? isEmphasis
                      ? 'text-[#FB7185]'
                      : 'text-white'
                    : isSpoken
                    ? isEmphasis
                      ? 'text-[#FDA4AF]'
                      : 'text-white'
                    : 'text-white/40';

                  return (
                    <span
                      key={`${wIdx}-${word}`}
                      className={`inline-block transition-all duration-100 ${wordColor} ${
                        isCurrent ? 'scale-[1.03]' : 'scale-100'
                      }`}
                    >
                      {word}
                      {wIdx < activeChunk.words.length - 1 ? '\u00A0' : ''}
                    </span>
                  );
                })}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
