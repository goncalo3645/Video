import React from 'react';
import { motion } from 'motion/react';
import { ClubCrest } from '../ClubCrests';
import { ArenaCornerBrackets, ArenaCrown, BallonDorIcon } from '../ArenaMotifs';
import { AnimatedNumber } from '../StageEffects';
import { ScriptBeat } from '../../data/videoScript';

interface SceneProps {
  beat: ScriptBeat;
  currentTime: number;
}

export const AdeptosScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;

  return (
    <div className="relative w-full h-full flex flex-col justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      {cue === 'fans-intro' && (
        <motion.div
          key="fans-intro"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 text-center max-w-4xl mx-auto"
        >
          <span className="inline-block border border-white/30 font-mono-tabular uppercase tracking-[0.22em] text-zinc-200 px-3.5 py-1 text-[clamp(10px,1.1vw,14px)] mb-4">
            CRITÉRIO 04 · DIMENSÃO SOCIAL
          </span>
          <h2 className="font-display font-extrabold uppercase text-[clamp(38px,5.8vw,82px)] text-white leading-none">
            A FORÇA DOS <span className="text-zinc-500">ADEPTOS</span>
          </h2>
          <p className="font-display font-bold uppercase tracking-wide text-zinc-300 text-[clamp(16px,2vw,28px)] mt-5">
            «Um clube sem adeptos é só uma empresa com um relvado.»
          </p>
        </motion.div>
      )}

      {cue === 'fans-socios' && (
        <motion.div
          key="fans-socios"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-6"
        >
          <div className="flex items-end justify-between border-b border-white/20 pb-3">
            <div>
              <span className="font-mono-tabular uppercase tracking-[0.2em] text-[#E11D48] text-xs font-bold">
                DADOS OFICIAIS · SET–NOV 2026
              </span>
              <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,44px)] leading-none mt-1">
                Número de Sócios
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/20 border-b border-white/20 pb-6">
            {[
              {
                club: 'benfica' as const,
                name: 'SL BENFICA',
                numValue: 321438,
                prefix: '',
                note: 'Nov 2026 · Após renumeração',
                barPct: 100,
                leader: true,
              },
              {
                club: 'sporting' as const,
                name: 'SPORTING CP',
                numValue: 200000,
                prefix: '> ',
                note: 'Set 2026 · Marco histórico',
                barPct: 63,
                leader: false,
              },
              {
                club: 'porto' as const,
                name: 'FC PORTO',
                numValue: 187500,
                prefix: '~',
                note: 'Out 2026 · Crescimento rápido',
                barPct: 58,
                leader: false,
              },
            ].map((item, i) => (
              <motion.div
                key={item.club}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.12 }}
                className="px-6 flex flex-col items-center text-center"
              >
                <div className="h-5 mb-1 flex items-center justify-center">
                  {item.leader && <ArenaCrown className="w-5 h-4" />}
                </div>
                <ClubCrest club={item.club} className="w-11 h-11 mb-3" />
                <p className="font-mono-tabular font-extrabold text-white text-[clamp(28px,3.8vw,52px)] leading-none tracking-tight">
                  {item.prefix}
                  <AnimatedNumber
                    value={item.numValue}
                    duration={900}
                    format={(n) => Math.round(n).toLocaleString('pt-PT').replace(/\u00a0/g, ' ')}
                  />
                </p>
                <p className="font-display font-bold uppercase tracking-widest text-zinc-300 text-[clamp(14px,1.6vw,22px)] mt-2">
                  {item.name}
                </p>
                <p className="text-zinc-500 text-[clamp(10px,1.05vw,13px)] mt-1">{item.note}</p>
                <div className="w-full h-1.5 bg-zinc-900 mt-4 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.barPct}%` }}
                    transition={{ duration: 0.85, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full"
                    style={{
                      backgroundColor: item.leader ? '#B91C3C' : '#FFFFFF',
                      boxShadow: item.leader ? '0 0 12px rgba(225,29,72,0.65)' : 'none',
                    }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {cue === 'fans-stadiums' && (
        <motion.div
          key="fans-stadiums"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto grid grid-cols-2 divide-x divide-white/20 border-y border-white/20 py-7"
        >
          <div className="pr-8 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <ClubCrest club="benfica" className="w-11 h-11" />
              <div>
                <p className="font-display font-extrabold uppercase text-white text-[clamp(20px,2.5vw,34px)] leading-none">
                  ESTÁDIO DA LUZ
                </p>
                <p className="font-mono-tabular text-[#E11D48] text-xs font-bold mt-1">ÉPOCA 2024–25</p>
              </div>
            </div>
            <div className="mt-6">
              <p className="font-mono-tabular font-extrabold text-white text-[clamp(38px,5.2vw,72px)] leading-none">
                ~<AnimatedNumber value={59000} duration={850} format={(n) => Math.round(n).toLocaleString('pt-PT').replace(/\u00a0/g, ' ')} />
              </p>
              <p className="text-zinc-400 text-[clamp(12px,1.25vw,16px)] mt-2">
                Média de espectadores por jogo — outra escala em Portugal.
              </p>
            </div>
          </div>

          <div className="pl-8 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <ClubCrest club="porto" className="w-11 h-11" />
              <div>
                <p className="font-display font-extrabold uppercase text-white text-[clamp(20px,2.5vw,34px)] leading-none">
                  ESTÁDIO DO DRAGÃO
                </p>
                <p className="font-mono-tabular text-zinc-400 text-xs font-bold mt-1">ÉPOCA 2025–26</p>
              </div>
            </div>
            <div className="mt-6">
              <p className="font-display font-extrabold uppercase text-white text-[clamp(28px,3.8vw,52px)] leading-none">
                LUGARES ANUAIS ESGOTADOS
              </p>
              <p className="text-zinc-400 text-[clamp(12px,1.25vw,16px)] mt-2">
                Casa cheia constante e forte mobilização nas bancadas.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {cue === 'fans-intercampus' && (
        <motion.div
          key="fans-intercampus"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-4xl mx-auto flex flex-col gap-6"
        >
          <div className="flex items-end justify-between border-b border-white/20 pb-3">
            <div>
              <span className="font-mono-tabular uppercase tracking-[0.2em] text-[#E11D48] text-xs font-bold">
                SONDAGEM NACIONAL · INTERCAMPUS (2019)
              </span>
              <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,42px)] leading-none mt-1">
                Distribuição no País Inteiro
              </h2>
            </div>
          </div>

          <div className="w-full h-16 overflow-hidden flex border border-white/25 bg-black">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '46%' }}
              transition={{ duration: 0.8 }}
              className="bg-[#B91C3C] flex items-center justify-center font-mono-tabular font-extrabold text-white text-[clamp(15px,2vw,26px)]"
            >
              SLB 46%
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '25%' }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="bg-zinc-800 flex items-center justify-center font-mono-tabular font-bold text-white text-[clamp(14px,1.8vw,24px)] border-l border-black"
            >
              FCP ~25%
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '24%' }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="bg-zinc-900 flex items-center justify-center font-mono-tabular font-bold text-zinc-300 text-[clamp(14px,1.8vw,24px)] border-l border-black"
            >
              SCP 24%
            </motion.div>
            <div className="flex-1 bg-black flex items-center justify-center font-mono-tabular text-zinc-600 text-xs border-l border-white/10">
              5%
            </div>
          </div>

          <p className="text-zinc-300 text-center font-display uppercase tracking-wide text-[clamp(15px,1.8vw,24px)]">
            Diferença larga a nível nacional — <span className="text-white font-bold">quase metade do país</span>.
          </p>
        </motion.div>
      )}

      {cue === 'fans-pitagorica' && (
        <motion.div
          key="fans-pitagorica"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-5"
        >
          <div className="border-b border-white/20 pb-3">
            <span className="font-mono-tabular uppercase tracking-[0.2em] text-zinc-400 text-xs">
              DETALHE REGIONAL · PITAGÓRICA (2025)
            </span>
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,42px)] leading-none mt-1">
              Cada Um é Rei Nalgum Sítio
            </h2>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/20 border-b border-white/20 pb-5">
            <div className="px-5 flex flex-col gap-3">
              <p className="font-mono-tabular text-zinc-400 text-xs uppercase">Concelho de Lisboa</p>
              <div className="flex items-center gap-3">
                <ClubCrest club="sporting" className="w-10 h-10" />
                <p className="font-display font-extrabold uppercase text-white text-[clamp(18px,2.2vw,28px)] leading-tight">
                  Sporting à frente
                </p>
              </div>
              <p className="text-zinc-400 text-[clamp(11px,1.15vw,15px)]">
                Na capital, os leões apareceram à frente do Benfica.
              </p>
            </div>

            <div className="px-5 flex flex-col gap-3">
              <p className="font-mono-tabular text-zinc-400 text-xs uppercase">Concelho do Porto</p>
              <div className="flex items-center gap-3">
                <ClubCrest club="porto" className="w-10 h-10" />
                <p className="font-display font-extrabold uppercase text-white text-[clamp(20px,2.5vw,34px)] leading-tight">
                  FC Porto 63%
                </p>
              </div>
              <p className="text-zinc-400 text-[clamp(11px,1.15vw,15px)]">
                Domínio claro dos dragões na sua cidade.
              </p>
            </div>

            <div className="px-5 flex flex-col gap-3">
              <p className="font-mono-tabular text-[#E11D48] text-xs font-bold uppercase">Conjunto do País</p>
              <div className="flex items-center gap-3">
                <ClubCrest club="benfica" className="w-10 h-10" />
                <p className="font-display font-extrabold uppercase text-white text-[clamp(18px,2.2vw,28px)] leading-tight">
                  Benfica é Rei
                </p>
              </div>
              <p className="text-zinc-200 text-[clamp(11px,1.15vw,15px)]">
                No agregado nacional, a liderança continua encarnada.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {cue === 'fans-point' && (
        <motion.div
          key="fans-point"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative z-10 max-w-4xl mx-auto w-full flex flex-col items-center gap-6"
        >
          <span className="bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.22em] px-4 py-1 text-xs">
            SEM PRECISAR DE PROLONGAMENTO · PONTO PARA O SL BENFICA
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
                2
              </motion.span>
            </div>

            <div className="col-span-6 flex items-center justify-center gap-5 pl-6">
              <span className="font-mono-tabular font-extrabold text-zinc-400 text-[clamp(44px,6vw,84px)] leading-none">
                2·0
              </span>
              <div className="flex flex-col gap-3">
                <ClubCrest club="porto" className="w-11 h-11 opacity-75" />
                <ClubCrest club="sporting" className="w-11 h-11 grayscale opacity-35" />
              </div>
            </div>
          </div>

          <p className="font-display font-extrabold uppercase tracking-wider text-white text-[clamp(22px,2.8vw,38px)]">
            SLB 2 <span className="text-zinc-500">·</span> FCP 2 <span className="text-zinc-500">·</span> SCP 0
          </p>
        </motion.div>
      )}
    </div>
  );
};

const EURO_2016_PLAYERS = [
  { name: 'Rui Patrício', sporting: true },
  { name: 'Cédric', sporting: true },
  { name: 'Pepe', sporting: false },
  { name: 'José Fonte', sporting: true },
  { name: 'R. Guerreiro', sporting: false },
  { name: 'William', sporting: true },
  { name: 'Adrien Silva', sporting: true },
  { name: 'Renato Sanches', sporting: false },
  { name: 'João Mário', sporting: true },
  { name: 'Nani', sporting: true },
  { name: 'C. Ronaldo', sporting: true },
  { name: 'Quaresma', sporting: true },
  { name: 'João Moutinho', sporting: true },
  { name: 'Éder', sporting: false },
];

export const FormacaoScene: React.FC<SceneProps> = ({ beat }) => {
  const cue = beat.visualCue;

  return (
    <div className="relative w-full h-full flex flex-col justify-center px-[7%] pt-[8%] pb-[13.5%] overflow-hidden bg-black">
      <div className="absolute inset-0 broadcast-grid opacity-80" />

      {cue === 'acad-intro' && (
        <motion.div
          key="acad-intro"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 text-center max-w-4xl mx-auto"
        >
          <span className="inline-block border border-white/30 font-mono-tabular uppercase tracking-[0.22em] text-zinc-200 px-3.5 py-1 text-[clamp(10px,1.1vw,14px)] mb-4">
            CRITÉRIO 05 · O ÚLTIMO PONTO
          </span>
          <h2 className="font-display font-extrabold uppercase text-[clamp(40px,6vw,88px)] text-white leading-none">
            A FORMAÇÃO
          </h2>
          <p className="font-display font-bold uppercase tracking-wide text-zinc-400 text-[clamp(18px,2.2vw,30px)] mt-5">
            Não quem compra melhor: <span className="text-white">quem forma.</span>
          </p>
        </motion.div>
      )}

      {cue === 'acad-ballondor' && (
        <motion.div
          key="acad-ballondor"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center text-center gap-6"
        >
          <div className="flex items-center gap-3">
            <ArenaCrown className="w-6 h-5" />
            <ClubCrest club="sporting" className="w-11 h-11" />
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(26px,3.6vw,48px)]">
              ACADEMIA SPORTING · 6 BOLAS DE OURO
            </h2>
          </div>

          <div className="grid grid-cols-2 divide-x divide-white/20 border-y border-white/20 w-full py-6">
            <div className="px-6 flex items-center justify-between">
              <div className="text-left">
                <p className="font-display font-extrabold uppercase text-white text-[clamp(24px,3vw,40px)]">Luís Figo</p>
                <p className="font-mono-tabular text-zinc-400 text-xs mt-1">BOLA DE OURO · 2000</p>
              </div>
              <div className="flex items-center gap-2 relative">
                <span className="pointer-events-none absolute -inset-2 rounded-full bg-amber-400/15 blur-md" />
                <BallonDorIcon className="w-9 h-9 relative" />
                <motion.span
                  initial={{ scale: 1.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 240 }}
                  className="font-mono-tabular font-extrabold text-white text-[clamp(40px,5vw,68px)] relative"
                >
                  1×
                </motion.span>
              </div>
            </div>

            <div className="px-6 flex items-center justify-between">
              <div className="text-left">
                <p className="font-display font-extrabold uppercase text-white text-[clamp(24px,3vw,40px)]">Cristiano Ronaldo</p>
                <p className="font-mono-tabular text-zinc-400 text-xs mt-1">2008 · 2013 · 2014 · 2016 · 2017</p>
              </div>
              <div className="flex items-center gap-2 relative">
                <span className="pointer-events-none absolute -inset-2 rounded-full bg-amber-400/20 blur-md animate-pulse" />
                <BallonDorIcon className="w-9 h-9 relative" />
                <motion.span
                  initial={{ scale: 1.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3, type: 'spring', stiffness: 240 }}
                  className="font-mono-tabular font-extrabold text-[#E11D48] text-[clamp(40px,5vw,68px)] relative"
                >
                  5×
                </motion.span>
              </div>
            </div>
          </div>

          <p className="font-display uppercase tracking-wider text-zinc-300 text-[clamp(14px,1.6vw,22px)]">
            Nenhum outro clube português se aproxima disto.
          </p>
        </motion.div>
      )}

      {cue === 'acad-euro2016' && (
        <motion.div
          key="acad-euro2016"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-5"
        >
          <div className="flex items-end justify-between border-b border-white/20 pb-3">
            <div>
              <span className="font-mono-tabular uppercase tracking-[0.2em] text-zinc-400 text-xs">
                FINAL DO EURO 2016 · SAINT-DENIS
              </span>
              <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,42px)] leading-none mt-1">
                Seleção Portuguesa
              </h2>
            </div>
            <span className="font-mono-tabular font-extrabold text-white text-[clamp(18px,2.2vw,30px)]">
              <AnimatedNumber value={10} duration={700} /> <span className="text-zinc-500">DE</span> 14{' '}
              <span className="text-emerald-400">ALCOCHETE</span>
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {EURO_2016_PLAYERS.map((p, idx) => (
              <motion.div
                key={p.name}
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: idx * 0.04, duration: 0.25 }}
                className={`border p-2.5 text-center flex flex-col items-center justify-center min-h-[72px] ${
                  p.sporting
                    ? 'bg-emerald-950/50 border-emerald-400/75 text-white shadow-[0_0_16px_rgba(52,211,153,0.18)]'
                    : 'bg-zinc-950 border-white/10 text-zinc-600'
                }`}
              >
                <span className="font-display font-bold uppercase text-[clamp(11px,1.15vw,15px)] leading-tight">
                  {p.name}
                </span>
                <span className="font-mono-tabular text-[10px] mt-1 opacity-80">
                  {p.sporting ? 'SPORTING' : '—'}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {cue === 'acad-seixal' && (
        <motion.div
          key="acad-seixal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-5xl mx-auto flex flex-col gap-5"
        >
          <div className="flex items-center gap-3 border-b border-white/20 pb-3">
            <ClubCrest club="benfica" className="w-10 h-10" />
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(22px,3vw,40px)]">
              SEIXAL · ACADEMIA DE ELITE EUROPEIA
            </h2>
          </div>

          <div className="grid grid-cols-4 divide-x divide-white/20 border-b border-white/20 pb-5">
            {['Bernardo Silva', 'Rúben Dias', 'João Félix', 'João Neves'].map((player, i) => (
              <motion.div
                key={player}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="px-4 py-3 text-center"
              >
                <p className="font-display font-extrabold uppercase text-white text-[clamp(18px,2vw,26px)]">{player}</p>
                <p className="font-mono-tabular text-[#E11D48] text-xs mt-1">SEIXAL</p>
              </motion.div>
            ))}
          </div>

          <div className="border border-white/20 bg-zinc-950 px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BallonDorIcon className="w-8 h-8 shrink-0" />
              <div>
                <p className="font-display font-extrabold uppercase text-white text-[clamp(16px,1.9vw,24px)]">
                  EUSÉBIO <span className="text-zinc-500">· BOLA DE OURO 1965</span>
                </p>
                <p className="text-zinc-400 text-[clamp(11px,1.2vw,15px)]">
                  Chegou do Sporting de Lourenço Marques — essa parte talvez se lembre mais baixinho.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {cue === 'acad-porto' && (
        <motion.div
          key="acad-porto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 w-full max-w-4xl mx-auto flex flex-col gap-6 text-center"
        >
          <div className="flex items-center justify-center gap-3">
            <ClubCrest club="porto" className="w-10 h-10" />
            <h2 className="font-display font-extrabold uppercase text-white text-[clamp(24px,3.2vw,42px)]">
              OLIVAL · FC PORTO
            </h2>
          </div>
          <div className="grid grid-cols-2 divide-x divide-white/20 border-y border-white/20 max-w-2xl mx-auto w-full py-6">
            <div className="px-6">
              <p className="font-display font-extrabold uppercase text-white text-3xl">VITINHA</p>
              <p className="font-mono-tabular text-zinc-400 text-xs mt-1">FORMAÇÃO FC PORTO</p>
            </div>
            <div className="px-6">
              <p className="font-display font-extrabold uppercase text-white text-3xl">DIOGO COSTA</p>
              <p className="font-mono-tabular text-zinc-400 text-xs mt-1">FORMAÇÃO FC PORTO</p>
            </div>
          </div>
          <p className="font-display font-bold uppercase tracking-wider text-zinc-300 text-[clamp(16px,1.9vw,24px)]">
            No conjunto da história, <span className="text-white">este ponto tem dono.</span>
          </p>
        </motion.div>
      )}

      {cue === 'acad-point' && (
        <motion.div
          key="acad-point"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative z-10 max-w-4xl mx-auto w-full flex flex-col items-center gap-6"
        >
          <span className="bg-[#B91C3C] text-white font-display font-bold uppercase tracking-[0.22em] px-4 py-1 text-xs">
            CRITÉRIO 05 · O SPORTING MARCA
          </span>

          <div className="w-full grid grid-cols-12 items-center border-y border-white/20 py-6">
            <div className="col-span-6 flex items-center justify-center gap-5 pr-6 border-r border-white/20">
              <ArenaCornerBrackets className="p-4 flex flex-col items-center bg-emerald-600/10">
                <motion.div
                  initial={{ y: -14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 280, damping: 16 }}
                >
                  <ArenaCrown className="w-6 h-5 mb-1" />
                </motion.div>
                <ClubCrest club="sporting" className="w-16 h-16 sm:w-20 sm:h-20" />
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

            <div className="col-span-6 flex items-center justify-center gap-5 pl-6">
              <span className="font-mono-tabular font-extrabold text-zinc-300 text-[clamp(44px,6vw,84px)] leading-none">
                2·2
              </span>
              <div className="flex flex-col gap-3">
                <ClubCrest club="benfica" className="w-11 h-11 opacity-75" />
                <ClubCrest club="porto" className="w-11 h-11 opacity-75" />
              </div>
            </div>
          </div>

          <p className="font-display font-extrabold uppercase tracking-wider text-white text-[clamp(22px,2.8vw,38px)]">
            SLB 2 <span className="text-zinc-500">·</span> FCP 2 <span className="text-zinc-500">·</span> SCP 1
          </p>
        </motion.div>
      )}
    </div>
  );
};
