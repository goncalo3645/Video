import React from 'react';
import { motion } from 'motion/react';
import { ClubCrest } from '../ClubCrests';
import { ArenaCornerBrackets, ArenaCrown, ArenaDebateLogo, LigaTrophyIcon } from '../ArenaMotifs';
import { AnimatedNumber } from '../StageEffects';
import { ScriptBeat } from '../../data/videoScript';

interface SceneProps {
  beat: ScriptBeat;
  currentTime: number;
}

export const IntroScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      {cue === 'intro-hook' && (
        <motion.div
          key="intro-hook"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col items-center text-center max-w-4xl"
        >
          {/* Subtle expanding Arena pulse ring behind crests */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0.5 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            className="pointer-events-none absolute top-[22%] w-52 h-52 rounded-full border border-[#B91C3C]/35"
          />

          <ArenaDebateLogo className="w-16 h-11 mb-3" showWordmark />

          <ArenaCornerBrackets className="px-8 py-5 my-4 bg-black/50 backdrop-blur-[2px]">
            <div className="flex items-center justify-center gap-6 sm:gap-8">
              <motion.div
                initial={{ x: -28, opacity: 0, scale: 0.85 }}
                animate={{ x: 0, opacity: 1, scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 18 }}
              >
                <ClubCrest club="benfica" className="w-12 h-12 sm:w-16 sm:h-16" />
              </motion.div>
              <span className="h-10 w-px bg-white/25" aria-hidden="true" />
              <motion.div
                initial={{ y: -20, opacity: 0, scale: 0.85 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ delay: 0.22, type: 'spring', stiffness: 220, damping: 18 }}
              >
                <ClubCrest club="porto" className="w-12 h-12 sm:w-16 sm:h-16" />
              </motion.div>
              <span className="h-10 w-px bg-white/25" aria-hidden="true" />
              <motion.div
                initial={{ x: 28, opacity: 0, scale: 0.85 }}
                animate={{ x: 0, opacity: 1, scale: 1 }}
                transition={{ delay: 0.34, type: 'spring', stiffness: 220, damping: 18 }}
              >
                <ClubCrest club="sporting" className="w-12 h-12 sm:w-16 sm:h-16" />
              </motion.div>
            </div>
          </ArenaCornerBrackets>

          <motion.h1
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.28, duration: 0.45 }}
            className="font-display font-extrabold uppercase tracking-tight text-[clamp(28px,5.2vw,74px)] leading-[0.94] text-balance mt-2"
          >
            <span className="text-white">QUAL É O MAIOR CLUBE </span>
            <span className="text-zinc-500">DE PORTUGAL?</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.4 }}
            className="mt-5 flex items-center gap-3 text-zinc-400 text-[clamp(11px,1.15vw,15px)] font-mono-tabular uppercase tracking-widest"
          >
            <span>Jantares de Natal</span>
            <span aria-hidden="true" className="text-[#E11D48]">·</span>
            <span>Amizades</span>
            <span aria-hidden="true" className="text-[#E11D48]">·</span>
            <span>Um Casamento</span>
          </motion.div>
        </motion.div>
      )}

      {cue === 'intro-stereotypes' && (
        <motion.div
          key="intro-stereotypes"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl grid grid-cols-3 divide-x divide-white/20 border-y border-white/15 py-6"
        >
          {[
            {
              club: 'benfica' as const,
              name: 'O BENFIQUISTA',
              quote: 'Responde antes de acabares a frase.',
              delay: 0.05,
            },
            {
              club: 'porto' as const,
              name: 'O PORTISTA',
              quote: '«Maior em quê?»',
              delay: 0.2,
            },
            {
              club: 'sporting' as const,
              name: 'O SPORTINGUISTA',
              quote: '«Há coisas que não se medem em troféus.»',
              delay: 0.35,
            },
          ].map((item) => (
            <motion.div
              key={item.club}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: item.delay, duration: 0.35 }}
              className="px-[6%] flex flex-col items-center text-center"
            >
              <ArenaCornerBrackets className="p-3 mb-4">
                <ClubCrest club={item.club} className="w-12 h-12 sm:w-16 sm:h-16" />
              </ArenaCornerBrackets>
              <h2 className="font-display font-extrabold uppercase tracking-wide text-[clamp(18px,2.2vw,30px)] text-white mb-2">
                {item.name}
              </h2>
              <p className="text-zinc-400 text-[clamp(11px,1.25vw,17px)] leading-snug">
                {item.quote}
              </p>
            </motion.div>
          ))}
        </motion.div>
      )}

      {cue === 'intro-premise' && (
        <motion.div
          key="intro-premise"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 flex flex-col items-center text-center max-w-4xl"
        >
          <div className="flex flex-wrap justify-center gap-6 mb-8 text-zinc-500 font-display font-bold uppercase tracking-wide text-[clamp(18px,2.5vw,34px)]">
            {[
              { text: 'Sem «mística»', delay: 0.15 },
              { text: 'Sem «raça»', delay: 0.4 },
              { text: 'Sem o tio do Eusébio', delay: 0.65 },
            ].map((item, idx) => (
              <React.Fragment key={item.text}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className="relative inline-block">
                  <span>{item.text}</span>
                  <motion.span
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: item.delay, duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 right-0 top-1/2 h-[3px] bg-[#E11D48] origin-left -translate-y-1/2 shadow-[0_0_10px_rgba(225,29,72,0.7)]"
                  />
                </span>
              </React.Fragment>
            ))}
          </div>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.45, type: 'spring', stiffness: 220, damping: 20 }}
          >
            <ArenaCornerBrackets accent="crimson" className="bg-black/90 px-10 py-6">
              <p className="font-display font-extrabold uppercase tracking-tight text-[clamp(30px,4.8vw,68px)] leading-none">
                <span className="text-white">5 CRITÉRIOS </span>
                <span className="text-[#E11D48]">·</span>
                <span className="text-white"> 1 PONTO CADA </span>
                <span className="text-[#E11D48]">·</span>
                <span className="text-zinc-400"> 1 VEREDICTO</span>
              </p>
            </ArenaCornerBrackets>
          </motion.div>
        </motion.div>
      )}

      {cue === 'intro-rules' && (
        <motion.div
          key="intro-rules"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl flex flex-col gap-5"
        >
          <div className="text-center">
            <span className="inline-block bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.2em] px-4 py-1 text-xs mb-3">
              REGRAS DEFINIDAS À PARTIDA
            </span>
            <h2 className="font-display font-extrabold uppercase text-[clamp(24px,3.2vw,44px)] text-white leading-none">
              Os Cinco Critérios
            </h2>
          </div>

          <div className="grid grid-cols-5 border border-white/20 divide-x divide-white/20 bg-black">
            {[
              { num: '01', label: 'Campeonato' },
              { num: '02', label: 'Europa e Mundo' },
              { num: '03', label: 'Últimos 30 Anos' },
              { num: '04', label: 'Força dos Adeptos' },
              { num: '05', label: 'Formação' },
            ].map((rule, i) => (
              <motion.div
                key={rule.num}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.12 }}
                className="relative p-4 sm:p-5 flex flex-col justify-between min-h-[120px] overflow-hidden"
              >
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: i * 0.12 + 0.15, duration: 0.35 }}
                  className="absolute top-0 inset-x-0 h-[2px] bg-[#E11D48] origin-left"
                />
                <span className="font-mono-tabular text-[#E11D48] font-bold text-[clamp(14px,1.5vw,20px)]">
                  {rule.num}
                </span>
                <span className="font-display font-extrabold uppercase text-white text-[clamp(14px,1.7vw,24px)] leading-tight mt-4">
                  {rule.label}
                </span>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
            className="text-center border border-white/15 py-2.5 px-5 bg-zinc-950"
          >
            <span className="font-mono-tabular uppercase tracking-widest text-zinc-400 text-[clamp(10px,1.1vw,14px)]">
              Desempate Oficial:{' '}
            </span>
            <span className="font-display font-bold uppercase tracking-wider text-white text-[clamp(13px,1.4vw,19px)]">
              Total de Títulos Oficiais
            </span>
          </motion.div>
        </motion.div>
      )}

      {cue === 'intro-start' && (
        <motion.div
          key="intro-start"
          initial={{ scale: 1.18, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 text-center"
        >
          <motion.div
            initial={{ scale: 0.6, opacity: 0.85 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 border-2 border-[#E11D48]"
          />
          <ArenaCornerBrackets accent="crimson" className="px-10 py-6 bg-black/80">
            <p className="font-display font-extrabold uppercase text-[clamp(20px,2.4vw,32px)] text-zinc-500 tracking-wider mb-1">
              ACABOU A INTRODUÇÃO.
            </p>
            <p className="font-display font-extrabold uppercase text-[clamp(40px,7vw,96px)] text-white tracking-tight leading-none">
              VAMOS A CONTAS.
            </p>
          </ArenaCornerBrackets>
        </motion.div>
      )}
    </div>
  );
};

export const CampeonatoScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;
  const isBW = cue === 'camp-bw';
  const showNumbers = cue !== 'camp-intro';

  const standings = [
    { id: 'benfica' as const, name: 'SL BENFICA', titles: 38, max: 38, leader: true, delay: 0.05 },
    { id: 'porto' as const, name: 'FC PORTO', titles: 31, max: 38, leader: false, delay: 0.15 },
    { id: 'sporting' as const, name: 'SPORTING CP', titles: 21, max: 38, leader: false, delay: 0.25 },
  ];

  return (
    <div
      className={`relative w-full h-full flex flex-col justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden transition-all duration-500 ${
        isBW ? 'bg-black grayscale contrast-150' : 'bg-black'
      }`}
    >
      <div className="absolute inset-0 broadcast-grid opacity-80" />
      {isBW && <div className="absolute inset-0 vintage-scanlines pointer-events-none z-20 opacity-90" />}

      {cue === 'camp-intro' && (
        <motion.div
          key="camp-intro"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-4xl mx-auto text-center"
        >
          <span className="inline-block border border-white/30 font-mono-tabular uppercase tracking-[0.22em] text-zinc-200 px-3.5 py-1 text-[clamp(10px,1.1vw,14px)] mb-4">
            CRITÉRIO 01 · PROVA DE REGULARIDADE
          </span>
          <h2 className="font-display font-extrabold uppercase text-[clamp(36px,5.6vw,78px)] text-white leading-[0.95] mb-6">
            HISTÓRIA NO <span className="text-zinc-500">CAMPEONATO</span>
          </h2>
          <div className="grid grid-cols-3 border-t border-b border-white/20 divide-x divide-white/20 py-5 text-center">
            {[
              { label: 'MESES À CHUVA', detail: 'Inverno, campos difíceis e lesões' },
              { label: 'SEM SORTEIOS', detail: 'Todos contra todos em duas voltas' },
              { label: 'A PROVA REAL', detail: 'Regularidade de agosto a maio' },
            ].map((box) => (
              <div key={box.label} className="px-4">
                <p className="font-display font-extrabold text-white text-[clamp(16px,1.9vw,26px)]">{box.label}</p>
                <p className="text-zinc-400 text-[clamp(11px,1.1vw,14px)] mt-1">{box.detail}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {showNumbers && cue !== 'camp-point' && (
        <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-6">
          <div className="flex items-end justify-between border-b border-white/20 pb-3">
            <div className="flex items-center gap-3">
              <LigaTrophyIcon className="w-9 h-9 shrink-0" />
              <div>
                <span className="font-mono-tabular uppercase tracking-[0.2em] text-[#E11D48] text-xs font-bold">
                  {isBW ? 'ARQUIVO P&B · ANOS 60 E 70' : 'CRITÉRIO 01 · CAMPEONATOS NACIONAIS'}
                </span>
                <h2 className="font-display font-extrabold uppercase text-[clamp(24px,3.4vw,46px)] text-white leading-none mt-1">
                  Títulos de Campeão
                </h2>
              </div>
            </div>
            {cue === 'camp-60s70s' && (
              <span className="font-mono-tabular uppercase tracking-wider text-zinc-300 text-[clamp(11px,1.2vw,15px)]">
                +7 DE VANTAGEM · QUASE O DOBRO DO 3.º
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/20 items-center py-2">
            {standings.map((club) => {
              const dim = (cue === 'camp-60s70s' || isBW) && !club.leader;
              return (
                <motion.div
                  key={club.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: dim ? 0.35 : 1, y: 0 }}
                  transition={{ delay: club.delay, duration: 0.35 }}
                  className="px-5 flex flex-col items-center text-center"
                >
                  <div className="h-6 flex items-center justify-center mb-1">
                    {club.leader && <ArenaCrown className="w-6 h-5" />}
                  </div>
                  <ClubCrest
                    club={club.id}
                    className={`w-12 h-12 sm:w-14 sm:h-14 mb-2 ${dim ? 'grayscale' : ''}`}
                  />
                  <span className="font-mono-tabular font-extrabold text-white text-[clamp(44px,6.5vw,88px)] leading-none tracking-tight">
                    <AnimatedNumber value={club.titles} duration={800} />
                  </span>
                  <span className="font-display font-bold uppercase tracking-widest text-zinc-400 text-[clamp(12px,1.4vw,18px)] mt-2">
                    {club.name}
                  </span>
                  <div className="w-full h-1.5 bg-zinc-900 mt-4 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(club.titles / club.max) * 100}%` }}
                      transition={{ duration: 0.85, delay: club.delay, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full relative"
                      style={{
                        backgroundColor: club.leader ? '#B91C3C' : '#FFFFFF',
                        boxShadow: club.leader ? '0 0 12px rgba(225,29,72,0.65)' : 'none',
                      }}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>

          {cue === 'camp-60s70s' && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="border border-white/20 bg-zinc-950 px-5 py-3 flex items-center justify-between"
            >
              <span className="font-display font-bold uppercase tracking-wide text-white text-[clamp(13px,1.5vw,20px)]">
                ANOS 60 E 70: SER CAMPEÃO ERA QUASE ROTINA NA LUZ
              </span>
              <span className="font-mono-tabular font-bold text-[#E11D48] text-[clamp(12px,1.3vw,17px)]">
                +7 SOBRE O PORTO
              </span>
            </motion.div>
          )}

          {isBW && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="border border-white/35 bg-black px-6 py-3.5 text-center"
            >
              <p className="font-display font-extrabold uppercase text-white text-[clamp(16px,2.1vw,28px)]">
                «A história não perde validade só porque a imagem tem pouca qualidade.»
              </p>
            </motion.div>
          )}
        </div>
      )}

      {cue === 'camp-point' && (
        <motion.div
          key="camp-point"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center gap-6"
        >
          <span className="bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.22em] px-4 py-1 text-xs">
            PRIMEIRO PONTO · CAMPEONATO
          </span>

          <div className="w-full grid grid-cols-12 items-center border-y border-white/20 py-6">
            <div className="col-span-6 flex items-center justify-center gap-5 pr-6 border-r border-white/20">
              <ArenaCornerBrackets accent="crimson" className="p-4 flex flex-col items-center bg-[#B91C3C]/10">
                <motion.div
                  initial={{ y: -14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 280, damping: 16 }}
                >
                  <ArenaCrown className="w-6 h-5 mb-1" />
                </motion.div>
                <ClubCrest club="benfica" className="w-16 h-16 sm:w-20 sm:h-20" />
              </ArenaCornerBrackets>
              <motion.span
                initial={{ scale: 1.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, type: 'spring', stiffness: 240, damping: 16 }}
                className="font-mono-tabular font-extrabold text-white text-[clamp(56px,7.5vw,104px)] leading-none"
              >
                1
              </motion.span>
            </div>

            <div className="col-span-6 flex items-center justify-center gap-5 pl-6 opacity-40">
              <span className="font-mono-tabular font-extrabold text-zinc-400 text-[clamp(56px,7.5vw,104px)] leading-none">
                0
              </span>
              <div className="flex flex-col gap-3">
                <ClubCrest club="porto" className="w-11 h-11 grayscale" />
                <ClubCrest club="sporting" className="w-11 h-11 grayscale" />
              </div>
            </div>
          </div>

          <p className="font-display font-extrabold uppercase tracking-wider text-white text-[clamp(22px,2.8vw,38px)]">
            SLB 1 <span className="text-zinc-500">·</span> FCP 0 <span className="text-zinc-500">·</span> SCP 0
          </p>
        </motion.div>
      )}
    </div>
  );
};
