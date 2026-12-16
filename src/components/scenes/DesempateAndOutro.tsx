import React from 'react';
import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { ClubCrest } from '../ClubCrests';
import {
  ArenaCornerBrackets,
  ArenaCrown,
  ArenaDebateLogo,
  ChampionsStarballIcon,
  EuropeanCupIcon,
} from '../ArenaMotifs';
import { AnimatedNumber } from '../StageEffects';
import { ScriptBeat } from '../../data/videoScript';

interface SceneProps {
  beat: ScriptBeat;
  currentTime: number;
  onReplay?: () => void;
}

export const DesempateScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;

  return (
    <div className="relative w-full h-full flex flex-col justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      {cue === 'ver-tie' && (
        <motion.div
          key="ver-tie"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 text-center max-w-4xl mx-auto"
        >
          <span className="bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.22em] px-4 py-1 text-xs">
            EMPATE NO FINAL DOS 5 CRITÉRIOS
          </span>

          <div className="flex items-center justify-center gap-8 my-7">
            <ArenaCornerBrackets className="px-6 py-4 flex items-center gap-5">
              <div className="flex items-center gap-3">
                <ClubCrest club="benfica" className="w-14 h-14 sm:w-16 sm:h-16" />
                <span className="font-mono-tabular font-extrabold text-white text-[clamp(40px,5.5vw,74px)] leading-none">
                  2
                </span>
              </div>
              <span className="h-12 w-px bg-white/25" aria-hidden="true" />
              <motion.span
                animate={{ scale: [1, 1.18, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                className="font-display font-extrabold text-[#E11D48] text-2xl drop-shadow-[0_0_12px_rgba(225,29,72,0.75)]"
              >
                VS
              </motion.span>
              <span className="h-12 w-px bg-white/25" aria-hidden="true" />
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular font-extrabold text-white text-[clamp(40px,5.5vw,74px)] leading-none">
                  2
                </span>
                <ClubCrest club="porto" className="w-14 h-14 sm:w-16 sm:h-16" />
              </div>
            </ArenaCornerBrackets>

            <div className="flex items-center gap-2 opacity-40">
              <ClubCrest club="sporting" className="w-10 h-10 grayscale" />
              <span className="font-mono-tabular font-bold text-zinc-400 text-2xl">1</span>
            </div>
          </div>

          <p className="font-display font-extrabold uppercase text-white text-[clamp(22px,2.8vw,38px)]">
            DESEMPATE: <span className="text-zinc-400">TOTAL DE TÍTULOS OFICIAIS</span>
          </p>
        </motion.div>
      )}

      {(cue === 'ver-totals' || cue === 'ver-ahead') && (
        <motion.div
          key="ver-totals"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-6"
        >
          <div className="flex items-end justify-between border-b border-white/20 pb-3">
            <div>
              <span className="font-mono-tabular uppercase tracking-[0.2em] text-[#E11D48] text-xs font-bold">
                PALMARÉS GLOBAL · DESEMPATE
              </span>
              <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,44px)] leading-none mt-1">
                Total de Títulos Oficiais
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/20 border-b border-white/20 pb-6 items-end">
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.05 }}
              className="px-6 text-center flex flex-col items-center"
            >
              <ArenaCornerBrackets className="p-3 mb-2 flex flex-col items-center">
                <ArenaCrown className="w-6 h-5 mb-1" />
                <ClubCrest club="porto" className="w-14 h-14" />
              </ArenaCornerBrackets>
              <p className="font-display font-extrabold uppercase text-white text-2xl">FC PORTO</p>
              <p className="font-mono-tabular font-extrabold text-white text-[clamp(48px,6.2vw,84px)] leading-none my-3">
                <AnimatedNumber value={88} duration={850} />
              </p>
              <p className="font-mono-tabular uppercase text-[#E11D48] text-xs font-bold">1.º LUGAR OFICIAL</p>
            </motion.div>

            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className={`px-6 text-center flex flex-col items-center transition-opacity ${
                cue === 'ver-ahead' ? 'opacity-55' : 'opacity-100'
              }`}
            >
              <ClubCrest club="benfica" className="w-14 h-14 mb-3" />
              <p className="font-display font-extrabold uppercase text-white text-2xl">SL BENFICA</p>
              <div className="flex items-baseline justify-center gap-2 my-3">
                <p className="font-mono-tabular font-extrabold text-white text-[clamp(44px,5.6vw,74px)] leading-none">
                  <AnimatedNumber value={86} duration={850} />
                </p>
                <span className="font-mono-tabular text-zinc-400 text-sm">ou 87*</span>
              </div>
              <p className="text-zinc-500 text-xs">*Supertaça 1980 (oficiosa)</p>
            </motion.div>

            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="px-6 text-center flex flex-col items-center opacity-40"
            >
              <ClubCrest club="sporting" className="w-12 h-12 mb-3 grayscale" />
              <p className="font-display font-extrabold uppercase text-zinc-300 text-xl">SPORTING CP</p>
              <p className="font-mono-tabular font-extrabold text-zinc-300 text-[clamp(36px,4.5vw,58px)] leading-none my-3">
                <AnimatedNumber value={57} duration={850} />
              </p>
              <p className="text-zinc-500 text-xs">Títulos Oficiais</p>
            </motion.div>
          </div>
        </motion.div>
      )}

      {cue === 'ver-winner' && (
        <motion.div
          key="ver-winner"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 max-w-4xl mx-auto w-full flex flex-col items-center text-center"
        >
          <span className="bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.22em] px-4 py-1 text-xs mb-5">
            VEREDICTO · 5 CRITÉRIOS + DESEMPATE
          </span>

          <ArenaCornerBrackets className="px-10 py-7 flex flex-col items-center bg-black/75 shadow-[0_0_50px_rgba(37,99,235,0.22)]">
            <motion.div
              initial={{ y: -22, opacity: 0, scale: 0.7 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 16 }}
            >
              <ArenaCrown className="w-8 h-6 mb-2" />
            </motion.div>
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.4 }}
            >
              <ClubCrest club="porto" className="w-20 h-20 sm:w-24 sm:h-24 mb-4" />
            </motion.div>
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(32px,5vw,70px)] leading-none">
              FUTEBOL CLUBE DO PORTO
            </h2>
            <motion.p
              initial={{ opacity: 0, letterSpacing: '0.35em' }}
              animate={{ opacity: 1, letterSpacing: '0.2em' }}
              transition={{ delay: 0.35, duration: 0.4 }}
              className="font-display font-bold uppercase text-zinc-400 text-[clamp(14px,1.6vw,20px)] mt-3"
            >
              PONTO FINAL.
            </motion.p>
          </ArenaCornerBrackets>

          <div className="flex flex-wrap items-center justify-center gap-6 mt-5 font-mono-tabular text-zinc-300 text-[clamp(12px,1.3vw,16px)]">
            <span className="inline-flex items-center gap-1.5">
              <EuropeanCupIcon className="w-5 h-5" />
              <span>Europa e Mundo (7)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Últimos 30 Anos (16)</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <ChampionsStarballIcon className="w-4 h-4" />
              <span>Total de Troféus (88)</span>
            </span>
          </div>
        </motion.div>
      )}

      {(cue === 'ver-nuance' || cue === 'ver-margin') && (
        <motion.div
          key="ver-nuance"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-6"
        >
          <div className="text-center">
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.4vw,46px)] leading-none">
              {cue === 'ver-margin' ? (
                <>
                  MARGEM CURTA: <span className="text-[#E11D48]">APENAS 2 TROFÉUS</span>
                </>
              ) : (
                <>
                  CADA GRANDE TEM <span className="text-zinc-500">O SEU ARGUMENTO</span>
                </>
              )}
            </h2>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/20 border-y border-white/20 py-6">
            <div className="px-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <ClubCrest club="porto" className="w-9 h-9" />
                <span className="font-display font-extrabold uppercase text-white text-2xl">MAIOR PALMARÉS</span>
              </div>
              <p className="text-zinc-400 text-[clamp(11px,1.15vw,15px)]">
                88 troféus oficiais, domínio europeu e hegemonia nas últimas três décadas.
              </p>
            </div>

            <div className="px-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <ClubCrest club="benfica" className="w-9 h-9" />
                <span className="font-display font-extrabold uppercase text-white text-2xl">MAIOR EM GENTE</span>
              </div>
              <p className="text-zinc-400 text-[clamp(11px,1.15vw,15px)]">
                321 mil sócios, 46% do país, quase 59 mil na Luz e 38 campeonatos.
              </p>
            </div>

            <div className="px-5 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <ClubCrest club="sporting" className="w-9 h-9" />
                <span className="font-display font-extrabold uppercase text-white text-2xl">MAIOR FORMAÇÃO</span>
              </div>
              <p className="text-zinc-400 text-[clamp(11px,1.15vw,15px)]">
                Figo, Cristiano Ronaldo (6 Bolas de Ouro) e 10 de 14 campeões europeus em 2016.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export const OutroScene: React.FC<SceneProps> = ({ beat, onReplay }) => {
  const cue = beat.visualCue;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center px-[8%] pt-[8%] pb-[14%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      {cue === 'outro-comments' && (
        <motion.div
          key="outro-comments"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 text-center max-w-4xl"
        >
          <span className="inline-block border border-white/30 font-mono-tabular uppercase tracking-[0.22em] text-zinc-200 px-3.5 py-1 text-xs mb-4">
            A TUA VEZ NA ARENA
          </span>
          <h2 className="font-display font-extrabold uppercase text-white text-[clamp(30px,4.8vw,66px)] leading-none">
            QUAL É O CRITÉRIO QUE FALTOU?
          </h2>
          <p className="font-display font-bold uppercase tracking-wide text-zinc-400 text-[clamp(16px,2vw,26px)] mt-5">
            Traz números. <span className="text-white">«Porque sim» não conta.</span>
          </p>
        </motion.div>
      )}

      {cue === 'outro-friends' && (
        <motion.div
          key="outro-friends"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl grid grid-cols-3 divide-x divide-white/20 border-y border-white/20 py-7"
        >
          {[
            { club: 'benfica' as const, title: 'AMIGO BENFIQUISTA', text: 'Envia-lhe isto com carinho.' },
            { club: 'porto' as const, title: 'AMIGO PORTISTA', text: 'Não precisas: já está a partilhar.' },
            { club: 'sporting' as const, title: 'AMIGO SPORTINGUISTA', text: 'Diz-lhe que ganhou a formação.' },
          ].map((card, i) => (
            <motion.div
              key={card.club}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.12 }}
              className="px-6 flex flex-col items-center text-center gap-3"
            >
              <ClubCrest club={card.club} className="w-12 h-12" />
              <h3 className="font-display font-extrabold uppercase text-white text-2xl">{card.title}</h3>
              <p className="text-zinc-400 text-[clamp(12px,1.25vw,16px)]">{card.text}</p>
            </motion.div>
          ))}
        </motion.div>
      )}

      {cue === 'outro-subscribe' && (
        <motion.div
          key="outro-subscribe"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative z-10 text-center flex flex-col items-center gap-5"
        >
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ArenaDebateLogo className="w-20 h-14" showWordmark />
          </motion.div>

          <ArenaCornerBrackets accent="crimson" className="px-10 py-5 bg-black/75 shadow-[0_0_32px_rgba(185,28,60,0.22)]">
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(30px,5vw,66px)] leading-none">
              SUBSCREVE O CANAL · ATÉ À PRÓXIMA
            </h2>
          </ArenaCornerBrackets>

          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="pointer-events-auto inline-flex items-center gap-2 bg-[#B91C3C] hover:bg-[#9F1239] text-white font-display font-bold uppercase tracking-wider px-6 py-2.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ver Vídeo Novamente</span>
            </button>
          )}
        </motion.div>
      )}
    </div>
  );
};
