import React from 'react';
import { motion } from 'motion/react';
import { ClubCrest } from '../ClubCrests';
import {
  ArenaCornerBrackets,
  ArenaCrown,
  ArenaTrophyIcon,
  ChampionsStarballIcon,
  EuropaLeagueIcon,
  EuropeanCupIcon,
} from '../ArenaMotifs';
import { AnimatedNumber } from '../StageEffects';
import { ScriptBeat } from '../../data/videoScript';

interface SceneProps {
  beat: ScriptBeat;
  currentTime: number;
}

export const EuropaScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;

  return (
    <div className="relative w-full h-full flex flex-col justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      {cue === 'euro-intro' && (
        <motion.div
          key="euro-intro"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 text-center max-w-4xl mx-auto"
        >
          <span className="inline-block border border-white/30 font-mono-tabular uppercase tracking-[0.22em] text-zinc-200 px-3.5 py-1 text-[clamp(10px,1.1vw,14px)] mb-4">
            CRITÉRIO 02 · PRESTÍGIO INTERNACIONAL
          </span>
          <h2 className="font-display font-extrabold uppercase text-[clamp(38px,6vw,84px)] text-white leading-none">
            EUROPA <span className="text-zinc-500">E MUNDO</span>
          </h2>
          <p className="font-display font-bold uppercase tracking-wide text-zinc-300 text-[clamp(18px,2.2vw,30px)] mt-5">
            Ganhar em casa é importante. <span className="text-white">E lá fora?</span>
          </p>
        </motion.div>
      )}

      {cue === 'euro-porto' && (
        <motion.div
          key="euro-porto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-6"
        >
          <div className="flex items-center justify-between border-b border-white/20 pb-4">
            <div className="flex items-center gap-4">
              <ArenaCornerBrackets className="p-2 flex flex-col items-center">
                <ArenaCrown className="w-5 h-4 mb-1" />
                <ClubCrest club="porto" className="w-11 h-11 sm:w-13 sm:h-13" />
              </ArenaCornerBrackets>
              <div>
                <span className="font-mono-tabular uppercase tracking-[0.2em] text-zinc-400 text-xs">
                  TRÊS GERAÇÕES DIFERENTES
                </span>
                <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,44px)] leading-none mt-1">
                  FC Porto · Títulos Internacionais
                </h2>
              </div>
            </div>
            <span className="font-mono-tabular font-extrabold text-white text-[clamp(44px,6vw,80px)] leading-none">
              <AnimatedNumber value={7} duration={650} />
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/20 border-b border-white/20 pb-5">
            {[
              {
                era: 'ANOS 80',
                titles: [
                  { name: 'Taça dos Campeões 1987', kind: 'ucl' as const },
                  { name: 'Supertaça Europeia 1987', kind: 'star' as const },
                  { name: 'Taça Intercontinental 1987', kind: 'star' as const },
                ],
              },
              {
                era: 'ANOS 2000',
                titles: [
                  { name: 'Taça UEFA 2003', kind: 'uel' as const },
                  { name: 'Liga dos Campeões 2004', kind: 'ucl' as const },
                  { name: 'Taça Intercontinental 2004', kind: 'star' as const },
                ],
              },
              {
                era: '2011',
                titles: [{ name: 'Liga Europa 2011', kind: 'uel' as const }],
              },
            ].map((block, i) => (
              <motion.div
                key={block.era}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.12 }}
                className="px-5 flex flex-col gap-3"
              >
                <span className="font-mono-tabular font-bold text-[#E11D48] text-[clamp(13px,1.4vw,18px)] tracking-wider">
                  {block.era}
                </span>
                <ul className="flex flex-col gap-2">
                  {block.titles.map((t) => (
                    <li key={t.name} className="text-white font-medium text-[clamp(12px,1.3vw,17px)] flex items-center gap-2.5">
                      {t.kind === 'ucl' ? (
                        <EuropeanCupIcon className="w-5 h-5 shrink-0" />
                      ) : t.kind === 'uel' ? (
                        <EuropaLeagueIcon className="w-5 h-5 shrink-0" />
                      ) : (
                        <ChampionsStarballIcon className="w-4 h-4 shrink-0 opacity-80" />
                      )}
                      <span>{t.name}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {(cue === 'euro-benfica' || cue === 'euro-guttmann') && (
        <motion.div
          key="euro-benfica"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-5"
        >
          <div className="flex items-center justify-between border-b border-white/20 pb-3">
            <div className="flex items-center gap-4">
              <ClubCrest
                club="benfica"
                className={`w-11 h-11 sm:w-12 sm:h-12 ${cue === 'euro-guttmann' ? 'grayscale opacity-75' : ''}`}
              />
              <h2 className="font-display font-extrabold uppercase text-white text-[clamp(22px,3vw,40px)] leading-none">
                SL Benfica · Europa
              </h2>
            </div>
            <span className="font-mono-tabular font-extrabold text-zinc-300 text-[clamp(22px,3vw,42px)]">
              2 <span className="text-[#E11D48]">/ 10 FINAIS</span>
            </span>
          </div>

          <div className="grid grid-cols-12 items-stretch border-b border-white/15 pb-5">
            <div className="col-span-4 pr-5 border-r border-white/20 flex flex-col justify-center">
              <span className="font-mono-tabular uppercase tracking-widest text-zinc-400 text-xs">
                O TOPO DA EUROPA
              </span>
              <p className="font-mono-tabular font-extrabold text-white text-[clamp(30px,3.8vw,50px)] leading-none mt-2">
                1961 · 1962
              </p>
              <div className="flex items-center gap-2 mt-3">
                <EuropeanCupIcon className="w-7 h-7" />
                <EuropeanCupIcon className="w-7 h-7" />
                <span className="text-zinc-300 text-xs font-medium">2 Taças dos Campeões</span>
              </div>
            </div>

            <div className="col-span-8 pl-6 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="font-display font-extrabold uppercase text-[#E11D48] text-[clamp(16px,2vw,26px)]">
                  8 FINAIS EUROPEIAS · 8 DERROTAS
                </span>
                <span className="font-mono-tabular text-zinc-500 text-xs">DESDE 1962</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { label: '1963 CCE', type: 'ucl' as const },
                  { label: '1965 CCE', type: 'ucl' as const },
                  { label: '1968 CCE', type: 'ucl' as const },
                  { label: '1983 UEFA', type: 'uel' as const },
                  { label: '1988 CCE', type: 'ucl' as const },
                  { label: '1990 CCE', type: 'ucl' as const },
                  { label: '2013 UEL', type: 'uel' as const },
                  { label: '2014 UEL', type: 'uel' as const },
                ].map((fin, idx) => (
                  <motion.div
                    key={fin.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    className="border border-white/15 bg-zinc-950 px-2.5 py-2 flex items-center justify-center gap-1.5"
                  >
                    {fin.type === 'ucl' ? (
                      <EuropeanCupIcon crossed className="w-5 h-5 shrink-0" />
                    ) : (
                      <EuropaLeagueIcon crossed className="w-5 h-5 shrink-0" />
                    )}
                    <span className="font-mono-tabular text-zinc-300 text-[clamp(10px,1vw,13px)]">
                      {fin.label}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {cue === 'euro-guttmann' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between border border-[#B91C3C]/60 bg-zinc-950 px-6 py-4 shadow-[0_0_28px_rgba(185,28,60,0.18)]"
            >
              <div>
                <p className="font-display font-extrabold uppercase text-white text-[clamp(18px,2.2vw,28px)]">
                  A Maldição de Béla Guttmann <span className="text-[#E11D48]">(1962)</span>
                </p>
                <p className="text-zinc-400 text-[clamp(11px,1.2vw,15px)]">
                  «Sem mim, o Benfica não voltará a ganhar na Europa durante cem anos.»
                </p>
              </div>
              <div className="text-right shrink-0 pl-4 border-l border-white/15">
                <motion.p
                  animate={{ opacity: [1, 0.55, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="font-mono-tabular font-extrabold text-[#E11D48] text-[clamp(24px,3.2vw,42px)] leading-none"
                >
                  ZERO.
                </motion.p>
                <p className="font-mono-tabular text-zinc-500 text-xs mt-1">1962 → 2062</p>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}

      {cue === 'euro-sporting' && (
        <motion.div
          key="euro-sporting"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto grid grid-cols-2 divide-x divide-white/20 border-y border-white/20 py-6"
        >
          <div className="pr-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <ClubCrest club="sporting" className="w-10 h-10" />
                <span className="font-mono-tabular uppercase tracking-widest text-zinc-300 text-xs">
                  1964 · TAÇA DAS TAÇAS
                </span>
              </div>
              <h3 className="font-display font-extrabold uppercase text-white text-[clamp(26px,3.2vw,42px)] leading-none">
                O CANTO DIRETO DE MORAIS
              </h3>
            </div>
            <svg viewBox="0 0 260 88" className="w-full h-24 mt-5">
              <rect x="4" y="6" width="252" height="76" fill="#09090B" stroke="rgba(255,255,255,0.22)" />
              <motion.path
                d="M 18 74 Q 112 10 222 44"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.circle
                cx="222"
                cy="44"
                r="5"
                fill="#E11D48"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.6, 1], opacity: 1 }}
                transition={{ delay: 1.0, duration: 0.45 }}
              />
              <motion.circle
                cx="222"
                cy="44"
                r="11"
                fill="none"
                stroke="#E11D48"
                strokeWidth="1.5"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1.6, opacity: [0, 0.85, 0] }}
                transition={{ delay: 1.05, duration: 0.9, repeat: Infinity, repeatDelay: 1.2 }}
              />
              <rect x="228" y="31" width="8" height="26" fill="none" stroke="#FFFFFF" strokeWidth="2" />
            </svg>
          </div>

          <div className="pl-8 flex flex-col justify-between">
            <div>
              <span className="font-mono-tabular uppercase tracking-widest text-[#E11D48] text-xs font-bold">
                2005 · ESTÁDIO JOSÉ ALVALADE
              </span>
              <h3 className="font-display font-extrabold uppercase text-white text-[clamp(26px,3.2vw,42px)] leading-none mt-2">
                A FERIDA DA TAÇA UEFA
              </h3>
            </div>
            <div className="border border-white/20 bg-zinc-950 p-5 mt-5 flex items-center justify-between">
              <div>
                <p className="font-mono-tabular text-zinc-500 text-xs uppercase">Intervalo</p>
                <p className="font-mono-tabular font-extrabold text-white text-3xl">1 – 0</p>
              </div>
              <span className="text-zinc-500 font-display text-2xl">→</span>
              <div className="flex items-center gap-3 text-right">
                <div>
                  <p className="font-mono-tabular text-zinc-500 text-xs uppercase">CSKA Moscovo</p>
                  <p className="font-mono-tabular font-extrabold text-[#E11D48] text-3xl">1 – 3</p>
                </div>
                <ArenaTrophyIcon crossed className="w-8 h-8" />
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {cue === 'euro-point' && (
        <motion.div
          key="euro-point"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative z-10 max-w-4xl mx-auto w-full flex flex-col items-center gap-6"
        >
          <span className="bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.22em] px-4 py-1 text-xs">
            CRITÉRIO 02 · PONTO CLARO PARA O FC PORTO
          </span>

          <div className="w-full grid grid-cols-12 items-center border-y border-white/20 py-6">
            <div className="col-span-6 flex items-center justify-center gap-5 pr-6 border-r border-white/20">
              <ArenaCornerBrackets className="p-4 flex flex-col items-center bg-blue-600/10">
                <motion.div
                  initial={{ y: -14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 280, damping: 16 }}
                >
                  <ArenaCrown className="w-6 h-5 mb-1" />
                </motion.div>
                <ClubCrest club="porto" className="w-16 h-16 sm:w-20 sm:h-20" />
              </ArenaCornerBrackets>
              <motion.span
                initial={{ scale: 1.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, type: 'spring', stiffness: 220, damping: 16 }}
                className="font-mono-tabular font-extrabold text-white text-[clamp(56px,7.5vw,104px)] leading-none"
              >
                <AnimatedNumber value={7} duration={650} />
              </motion.span>
            </div>

            <div className="col-span-6 flex items-center justify-center gap-5 pl-6 opacity-40">
              <span className="font-mono-tabular font-extrabold text-zinc-400 text-[clamp(44px,6vw,84px)] leading-none">
                2·1
              </span>
              <div className="flex flex-col gap-3">
                <ClubCrest club="benfica" className="w-11 h-11 grayscale" />
                <ClubCrest club="sporting" className="w-11 h-11 grayscale" />
              </div>
            </div>
          </div>

          <p className="font-display font-extrabold uppercase tracking-wider text-white text-[clamp(22px,2.8vw,38px)]">
            SLB 1 <span className="text-zinc-500">·</span> FCP 1 <span className="text-zinc-500">·</span> SCP 0
          </p>
        </motion.div>
      )}
    </div>
  );
};

// 30 seasons from 1996-97 to 2025-26: 16 Porto, 8 Benfica, 5 Sporting, 1 Boavista
const THIRTY_SEASONS: Array<{ season: string; winner: 'porto' | 'benfica' | 'sporting' | 'boavista' }> = [
  { season: '96/97', winner: 'porto' },
  { season: '97/98', winner: 'porto' },
  { season: '98/99', winner: 'porto' },
  { season: '99/00', winner: 'sporting' },
  { season: '00/01', winner: 'boavista' },
  { season: '01/02', winner: 'sporting' },
  { season: '02/03', winner: 'porto' },
  { season: '03/04', winner: 'porto' },
  { season: '04/05', winner: 'benfica' },
  { season: '05/06', winner: 'porto' },
  { season: '06/07', winner: 'porto' },
  { season: '07/08', winner: 'porto' },
  { season: '08/09', winner: 'porto' },
  { season: '09/10', winner: 'benfica' },
  { season: '10/11', winner: 'porto' },
  { season: '11/12', winner: 'porto' },
  { season: '12/13', winner: 'porto' },
  { season: '13/14', winner: 'benfica' },
  { season: '14/15', winner: 'benfica' },
  { season: '15/16', winner: 'benfica' },
  { season: '16/17', winner: 'benfica' },
  { season: '17/18', winner: 'porto' },
  { season: '18/19', winner: 'benfica' },
  { season: '19/20', winner: 'porto' },
  { season: '20/21', winner: 'sporting' },
  { season: '21/22', winner: 'porto' },
  { season: '22/23', winner: 'benfica' },
  { season: '23/24', winner: 'sporting' },
  { season: '24/25', winner: 'sporting' },
  { season: '25/26', winner: 'porto' },
];

export const TrintaAnosScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;

  const colorMap = {
    porto: 'bg-blue-700/90 border-blue-400/70 text-white',
    benfica: 'bg-[#B91C3C]/90 border-rose-400/70 text-white',
    sporting: 'bg-emerald-700/90 border-emerald-400/70 text-white',
    boavista: 'bg-white border-white text-black',
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-4">
        <div className="flex items-end justify-between border-b border-white/20 pb-3">
          <div>
            <span className="inline-block border border-white/30 font-mono-tabular uppercase tracking-[0.2em] text-zinc-200 px-2.5 py-0.5 text-[11px] mb-2">
              1996–97 — 2025–26
            </span>
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.4vw,46px)] leading-none">
              OS ÚLTIMOS 30 CAMPEONATOS
            </h2>
          </div>

          <div className="flex items-center gap-4 font-mono-tabular text-[clamp(13px,1.5vw,20px)]">
            <span className="text-white font-extrabold">FCP 16</span>
            <span className="text-zinc-600">|</span>
            <span className="text-zinc-300 font-bold">SLB 8</span>
            <span className="text-zinc-600">|</span>
            <span className="text-zinc-400 font-bold">SCP 5</span>
            <span className="text-zinc-600">|</span>
            <span className="text-zinc-500 font-bold">BFC 1</span>
          </div>
        </div>

        {/* 30-season Matrix */}
        <div className="grid grid-cols-10 gap-1.5">
          {THIRTY_SEASONS.map((item, idx) => {
            const isLastSix = idx >= 24;
            const isPortoStreak =
              cue === '30y-porto-dominance' &&
              (idx <= 2 || (idx >= 9 && idx <= 12));
            const dimOther =
              (cue === '30y-sporting-surge' && !isLastSix) ||
              (cue === '30y-porto-dominance' && item.winner !== 'porto') ||
              (cue === '30y-benfica-2026' && idx !== 29);

            return (
              <motion.div
                key={item.season}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{
                  opacity: dimOther ? 0.16 : 1,
                  scale: isPortoStreak || (cue === '30y-sporting-surge' && isLastSix) ? 1.05 : 1,
                }}
                transition={{ delay: idx * 0.015, duration: 0.28 }}
                className={`border px-1.5 py-2 flex flex-col items-center justify-center ${colorMap[item.winner]} ${
                  isPortoStreak || (cue === '30y-sporting-surge' && isLastSix)
                    ? 'ring-2 ring-white shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                    : ''
                }`}
              >
                <span className="font-mono-tabular font-bold text-[clamp(9px,1vw,13px)]">
                  {item.season}
                </span>
                <span className="font-display font-bold uppercase text-[clamp(9px,0.9vw,11px)] opacity-90">
                  {item.winner === 'porto'
                    ? 'FCP'
                    : item.winner === 'benfica'
                    ? 'SLB'
                    : item.winner === 'sporting'
                    ? 'SCP'
                    : 'BFC'}
                </span>
              </motion.div>
            );
          })}
        </div>

        {cue === '30y-grid' && (
          <div className="border border-white/20 bg-zinc-950 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ClubCrest club="boavista" className="w-7 h-7" />
              <span className="text-zinc-200 font-medium text-[clamp(12px,1.25vw,16px)]">
                2000–01: O título do Boavista que merece sempre ser lembrado.
              </span>
            </div>
            <span className="font-mono-tabular text-zinc-400 text-xs">1 / 30</span>
          </div>
        )}

        {cue === '30y-porto-dominance' && (
          <div className="border border-white/25 bg-zinc-950 px-5 py-3 flex items-center justify-between">
            <span className="font-display font-bold uppercase tracking-wide text-white text-[clamp(13px,1.4vw,18px)]">
              PENTACAMPEONATO (ANOS 90) + TETRACAMPEONATO (2006–2009)
            </span>
            <span className="font-mono-tabular font-extrabold text-[#E11D48] text-[clamp(13px,1.4vw,18px)]">
              16 VS 8 (O DOBRO)
            </span>
          </div>
        )}

        {cue === '30y-sporting-surge' && (
          <div className="border border-white/25 bg-zinc-950 px-5 py-3 flex items-center justify-between">
            <span className="font-display font-bold uppercase tracking-wide text-white text-[clamp(13px,1.4vw,18px)]">
              ÚLTIMAS 6 ÉPOCAS · REGRESSO APÓS 19 ANOS
            </span>
            <span className="font-mono-tabular font-extrabold text-emerald-400 text-[clamp(13px,1.4vw,18px)]">
              SCP 3 · FCP 2 · SLB 1
            </span>
          </div>
        )}

        {cue === '30y-benfica-2026' && (
          <div className="border border-[#B91C3C] bg-zinc-950 px-5 py-3 flex items-center justify-between">
            <span className="font-display font-bold uppercase tracking-wide text-white text-[clamp(13px,1.4vw,18px)]">
              BENFICA 2025–26 · ÉPOCA INSÓLITA
            </span>
            <span className="font-mono-tabular font-extrabold text-[#E11D48] text-[clamp(13px,1.4vw,18px)]">
              0 DERROTAS · 11 EMPATES · 3.º LUGAR
            </span>
          </div>
        )}

        {cue === '30y-point' && (
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="border border-white/30 bg-zinc-950 px-6 py-3.5 flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <ArenaCrown className="w-5 h-4" />
              <ClubCrest club="porto" className="w-8 h-8" />
              <span className="font-display font-extrabold uppercase text-white text-[clamp(18px,2.2vw,28px)]">
                PONTO PARA O FC PORTO
              </span>
            </div>
            <span className="font-mono-tabular font-extrabold text-white text-[clamp(15px,1.7vw,22px)]">
              FCP 2 · SLB 1 · SCP 0
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
};
