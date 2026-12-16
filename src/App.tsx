import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Subtitles,
  Maximize,
  Minimize,
  SkipBack,
  SkipForward,
  Copy,
  Check,
  Music,
  Download,
  Image as ImageIcon,
} from 'lucide-react';
import {
  CHAPTERS,
  SCRIPT_BEATS,
  TOTAL_DURATION,
  getBeatAtTime,
  getChapterAtTime,
} from './data/videoScript';
import { BroadcastOverlay } from './components/ScoreboardBug';
import { IntroScene, CampeonatoScene } from './components/scenes/IntroAndCampeonato';
import { EuropaScene, TrintaAnosScene } from './components/scenes/EuropaAndTrintaAnos';
import { AdeptosScene, FormacaoScene } from './components/scenes/AdeptosAndFormacao';
import { DesempateScene, OutroScene } from './components/scenes/DesempateAndOutro';
import { motion, AnimatePresence } from 'motion/react';
import { ClubCrest } from './components/ClubCrests';
import { StageEffects } from './components/StageEffects';
import { ExportModal } from './components/ExportModal';
import { ThumbnailModal } from './components/ThumbnailModal';
import { soundEngine } from './utils/soundEngine';

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const NARRATION_AUDIO_SRC = '/assets/aistudio/Generated_Audio_December_14__2026_-_7_01PM_ec8bce66.wav';

function formatDurationLabel(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins} min ${String(secs).padStart(2, '0')} s`;
}

export default function App() {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(TOTAL_DURATION);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(0.65);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isThumbnailOpen, setIsThumbnailOpen] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const prevBeatIdRef = useRef<string | null>(null);
  const prevChapterIdRef = useRef<string | null>(null);

  const currentBeat = getBeatAtTime(currentTime);
  const currentChapter = getChapterAtTime(currentTime);
  const progressInBeat =
    (currentTime - currentBeat.start) / Math.max(0.1, currentBeat.end - currentBeat.start);

  // Sync audio playback rate & mute state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    audio.muted = isMuted;
  }, [playbackRate, isMuted]);

  // Sync play/pause state with HTML5 audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.playbackRate = playbackRate;
      audio.muted = isMuted;
      audio.play().catch(() => {
        // Fallback loop continues driving visuals if autoplay is blocked
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, playbackRate, isMuted]);

  // Sync dynamic documentary background soundtrack with playback & chapter mood
  useEffect(() => {
    soundEngine.updateMusicState({
      playing: isPlaying,
      enabled: musicEnabled,
      volume: musicVolume,
      chapterId: currentChapter.id,
      visualCue: currentBeat.visualCue,
      playbackRate,
    });
  }, [isPlaying, musicEnabled, musicVolume, currentChapter.id, currentBeat.visualCue, playbackRate]);

  // Stop background music cleanly on unmount
  useEffect(() => {
    return () => {
      soundEngine.updateMusicState({ playing: false });
    };
  }, []);

  // 60fps smooth timeline loop driven by the audio clock (with delta fallback)
  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId: number;
    const tick = (timestamp: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = timestamp;
      }
      const delta = ((timestamp - lastFrameRef.current) / 1000) * playbackRate;
      lastFrameRef.current = timestamp;

      const audio = audioRef.current;
      if (audio && !audio.paused && audio.readyState >= 1) {
        const audioTime = audio.currentTime;
        setCurrentTime(audioTime);
        if (audio.ended || audioTime >= duration) {
          setIsPlaying(false);
          setCurrentTime(duration);
          return;
        }
      } else {
        setCurrentTime((prev) => {
          const next = prev + delta;
          if (next >= duration) {
            setIsPlaying(false);
            return duration;
          }
          return next;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackRate, duration]);

  // Trigger subtle score chime on score flashes without clashing with narration voice
  useEffect(() => {
    const beatChanged = prevBeatIdRef.current !== currentBeat.id;
    const chapterChanged = prevChapterIdRef.current !== currentChapter.id;

    if (beatChanged) {
      prevBeatIdRef.current = currentBeat.id;

      if (isPlaying && currentBeat.scoreFlash) {
        soundEngine.playPointChime(!isMuted);
      }
    }

    if (chapterChanged) {
      prevChapterIdRef.current = currentChapter.id;
      if (isPlaying) {
        soundEngine.playChapterTransition(!isMuted);
      }
    }
  }, [currentBeat, currentChapter, isPlaying, isMuted]);

  const startPlaybackFromGesture = useCallback((targetTime?: number) => {
    const audio = audioRef.current;
    if (audio) {
      if (typeof targetTime === 'number') {
        audio.currentTime = targetTime;
      }
      audio.playbackRate = playbackRate;
      audio.muted = isMuted;
      audio.play().catch(() => {});
    }
    const beatAtStart = getBeatAtTime(typeof targetTime === 'number' ? targetTime : currentTime);
    soundEngine.updateMusicState({
      playing: true,
      enabled: musicEnabled,
      volume: musicVolume,
      chapterId: beatAtStart.chapterId,
      visualCue: beatAtStart.visualCue,
      playbackRate,
    });
    setIsPlaying(true);
  }, [playbackRate, isMuted, currentTime, musicEnabled, musicVolume]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    const restartNeeded = currentTime >= duration - 0.1;
    const nextTime = restartNeeded ? 0 : currentTime;
    if (restartNeeded) {
      setCurrentTime(0);
    }
    startPlaybackFromGesture(restartNeeded ? 0 : nextTime);
  }, [isPlaying, currentTime, duration, startPlaybackFromGesture]);

  const seekTo = useCallback((seconds: number) => {
    const clamped = Math.max(0, Math.min(seconds, duration));
    if (audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
    setCurrentTime(clamped);
    const targetBeat = getBeatAtTime(clamped);
    prevBeatIdRef.current = targetBeat.id;
    prevChapterIdRef.current = targetBeat.chapterId;
  }, [duration]);

  const handleRestart = useCallback(() => {
    setCurrentTime(0);
    const firstBeat = getBeatAtTime(0);
    prevBeatIdRef.current = firstBeat.id;
    prevChapterIdRef.current = firstBeat.chapterId;
    startPlaybackFromGesture(0);
  }, [startPlaybackFromGesture]);

  const toggleFullscreen = useCallback(() => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTime - 5);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setShowSubtitles((s) => !s);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setIsMuted((m) => !m);
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setMusicEnabled((eMusic) => !eMusic);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, seekTo, currentTime, toggleFullscreen]);

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  const handleTimelineMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime(ratio * duration);
  };

  const handleCopyScript = () => {
    const fullText = SCRIPT_BEATS.map((b) => b.text).join('\n\n');
    navigator.clipboard.writeText(fullText).then(() => {
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    });
  };

  const renderActiveScene = () => {
    switch (currentBeat.chapterId) {
      case 'intro':
        return <IntroScene beat={currentBeat} currentTime={currentTime} />;
      case 'campeonato':
        return <CampeonatoScene beat={currentBeat} currentTime={currentTime} />;
      case 'europa':
        return <EuropaScene beat={currentBeat} currentTime={currentTime} />;
      case 'trinta_anos':
        return <TrintaAnosScene beat={currentBeat} currentTime={currentTime} />;
      case 'adeptos':
        return <AdeptosScene beat={currentBeat} currentTime={currentTime} />;
      case 'formacao':
        return <FormacaoScene beat={currentBeat} currentTime={currentTime} />;
      case 'desempate':
        return <DesempateScene beat={currentBeat} currentTime={currentTime} />;
      case 'outro':
        return <OutroScene beat={currentBeat} currentTime={currentTime} onReplay={handleRestart} />;
      default:
        return <IntroScene beat={currentBeat} currentTime={currentTime} />;
    }
  };

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col">
      <audio
        ref={audioRef}
        src={NARRATION_AUDIO_SRC}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const audio = e.currentTarget;
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            setDuration(audio.duration);
          }
          audio.playbackRate = playbackRate;
          audio.muted = isMuted;
        }}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(duration);
        }}
      />
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-white/15 bg-black/95 backdrop-blur-md">
        <div className="max-w-[1320px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#player"
            className="font-display font-extrabold uppercase tracking-wider text-xl text-white whitespace-nowrap shrink-0"
          >
            ArenaDebate
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <a href="#player" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Vídeo 16:9
            </a>
            <a href="#capitulos" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capítulos
            </a>
            <a href="#marcador" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Marcador
            </a>
            <a href="#roteiro" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Roteiro
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  audioRef.current?.pause();
                  setIsPlaying(false);
                }
                setIsExportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B91C3C] hover:bg-[#9F1239] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar 16:9</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="px-3.5 py-2 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ecrã Inteiro
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-10">
        {/* 16:9 Video Cinema Frame */}
        <section id="player" ref={playerContainerRef} className="flex flex-col bg-black rounded-xl border border-white/15 overflow-hidden shadow-2xl">
          {/* 16:9 Stage */}
          <div
            onClick={togglePlay}
            className={`relative w-full aspect-video bg-black overflow-hidden select-none cursor-pointer ${
              isFullscreen ? 'flex-1' : ''
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentBeat.chapterId}
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full"
              >
                {renderActiveScene()}
              </motion.div>
            </AnimatePresence>

            <StageEffects
              chapterId={currentChapter.id}
              visualCue={currentBeat.visualCue}
              scoreFlash={currentBeat.scoreFlash}
              isPlaying={isPlaying}
            />

            <BroadcastOverlay
              chapter={currentChapter}
              scores={currentBeat.scores}
              scoreFlash={currentBeat.scoreFlash}
              captionText={currentBeat.text}
              showSubtitles={showSubtitles}
              progressInBeat={progressInBeat}
            />

            {/* Initial / Paused Overlay Prompt */}
            {!isPlaying && currentTime === 0 && (
              <div className="absolute inset-0 z-40 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                  }}
                  aria-label="Reproduzir vídeo"
                  className="w-20 h-20 rounded-full bg-[#B91C3C] hover:bg-[#9F1239] text-white flex items-center justify-center shadow-2xl transition-transform hover:scale-105 cursor-pointer"
                >
                  <Play className="w-9 h-9 fill-current ml-1" />
                </button>
                <p className="text-sm font-medium text-zinc-200">
                  Clica para reproduzir o vídeo em 16:9 ({formatDurationLabel(duration)})
                </p>
              </div>
            )}
          </div>

          {/* Player Controls & Interactive Chapter Timeline */}
          <div className="bg-zinc-950 border-t border-white/15 px-4 sm:px-5 py-3.5 flex flex-col gap-3">
            {/* Scrubber Bar */}
            <div
              ref={timelineRef}
              onClick={handleTimelineClick}
              onMouseMove={handleTimelineMove}
              onMouseLeave={() => setHoverTime(null)}
              className="relative h-2.5 w-full bg-zinc-800 cursor-pointer group flex items-center"
              role="slider"
              aria-label="Linha temporal do vídeo"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
            >
              {/* Chapter segment dividers */}
              {CHAPTERS.slice(1).map((ch) => (
                <div
                  key={ch.id}
                  className="absolute top-0 bottom-0 w-0.5 bg-black z-20 pointer-events-none"
                  style={{ left: `${(ch.start / duration) * 100}%` }}
                />
              ))}

              {/* Progress fill */}
              <div
                className="h-full bg-[#B91C3C] transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />

              {/* Playhead thumb */}
              <div
                className="absolute w-3.5 h-3.5 bg-white rounded-full shadow -ml-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-30"
                style={{ left: `${progressPct}%` }}
              />

              {/* Hover timestamp preview */}
              {hoverTime !== null && (
                <div
                  className="absolute -top-9 -translate-x-1/2 bg-black border border-white/20 px-2.5 py-1 text-xs font-mono-tabular text-white whitespace-nowrap pointer-events-none z-40"
                  style={{ left: `${(hoverTime / duration) * 100}%` }}
                >
                  {formatTime(hoverTime)} · {getChapterAtTime(hoverTime).shortTitle}
                </div>
              )}
            </div>

            {/* Bottom Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                  className="p-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(currentTime - 10)}
                  aria-label="Recuar 10 segundos"
                  className="p-2 rounded-md hover:bg-zinc-900 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(currentTime + 10)}
                  aria-label="Avançar 10 segundos"
                  className="p-2 rounded-md hover:bg-zinc-900 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Reiniciar vídeo"
                  className="p-2 rounded-md hover:bg-zinc-900 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <span className="font-mono-tabular text-xs sm:text-sm text-zinc-300 ml-2">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <div
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    musicEnabled
                      ? 'bg-zinc-900 text-white border-white/20'
                      : 'bg-zinc-950 text-zinc-400 border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setMusicEnabled((eMusic) => !eMusic)}
                    aria-label={musicEnabled ? 'Desativar música de fundo' : 'Ativar música de fundo'}
                    className="inline-flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors"
                  >
                    <Music className={`w-3.5 h-3.5 ${musicEnabled ? 'text-[#E11D48]' : 'text-zinc-500'}`} />
                    <span>Música</span>
                  </button>
                  {musicEnabled && (
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      aria-label="Volume da música de fundo"
                      className="w-14 sm:w-16 h-1 accent-[#E11D48] cursor-pointer"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  aria-label={isMuted ? 'Ativar som da narração' : 'Silenciar narração'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    !isMuted
                      ? 'bg-zinc-900 text-white border-white/20'
                      : 'bg-zinc-950 text-zinc-400 border-white/10'
                  }`}
                >
                  {!isMuted ? <Volume2 className="w-4 h-4 text-[#E11D48]" /> : <VolumeX className="w-4 h-4" />}
                  <span>{isMuted ? 'Sem voz' : 'Narração'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSubtitles((s) => !s)}
                  aria-label="Alternar legendas"
                  className={`p-2 rounded-md border transition-colors cursor-pointer ${
                    showSubtitles
                      ? 'bg-zinc-900 text-white border-[#B91C3C]'
                      : 'bg-zinc-950 text-zinc-400 border-white/10'
                  }`}
                >
                  <Subtitles className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPlaybackRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 1.5 : 1))
                  }
                  className="px-2.5 py-1.5 rounded-md bg-zinc-900 border border-white/15 text-xs font-mono-tabular text-zinc-200 hover:text-white transition-colors cursor-pointer"
                >
                  {playbackRate}×
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      audioRef.current?.pause();
                      setIsPlaying(false);
                    }
                    setIsThumbnailOpen(true);
                  }}
                  aria-label="Criar thumbnail do vídeo"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#E11D48]" />
                  <span className="hidden sm:inline">Thumbnail</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      audioRef.current?.pause();
                      setIsPlaying(false);
                    }
                    setIsExportOpen(true);
                  }}
                  aria-label="Exportar vídeo 16:9"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#B91C3C] hover:bg-[#9F1239] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Exportar</span>
                </button>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Ecrã inteiro"
                  className="p-2 rounded-md bg-zinc-900 border border-white/15 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter Jump Strip */}
        <section id="capitulos" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display font-extrabold uppercase tracking-wide text-2xl text-white">Capítulos do Vídeo</h2>
            <span className="text-xs text-zinc-400">
              Clica em qualquer critério para saltar diretamente
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {CHAPTERS.map((ch) => {
              const isActive = ch.id === currentChapter.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    seekTo(ch.start);
                    startPlaybackFromGesture(ch.start);
                  }}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#B91C3C]/20 border-[#B91C3C] text-white'
                      : 'bg-zinc-950 border-white/12 text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono-tabular mb-1">
                    <span className={isActive ? 'text-[#E11D48] font-bold' : 'text-zinc-500'}>
                      {ch.index}
                    </span>
                    <span className="text-zinc-500">{formatTime(ch.start)}</span>
                  </div>
                  <p className="font-display font-bold uppercase text-base leading-tight truncate">
                    {ch.shortTitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Summary Scoreboard & Synchronized Script */}
        <section id="marcador" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Criteria Breakdown Table */}
          <div className="lg:col-span-5 bg-zinc-950 border border-white/15 rounded-xl p-6 flex flex-col gap-5">
            <div className="border-b border-white/15 pb-3">
              <h2 className="font-display font-extrabold uppercase tracking-wide text-2xl text-white">Resumo dos 5 Critérios</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Pontuação atual no minuto {formatTime(currentTime)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'benfica' as const, name: 'Benfica', score: currentBeat.scores.benfica, titles: '86/87' },
                { id: 'porto' as const, name: 'FC Porto', score: currentBeat.scores.porto, titles: '88' },
                { id: 'sporting' as const, name: 'Sporting', score: currentBeat.scores.sporting, titles: '57' },
              ].map((club) => (
                <div
                  key={club.id}
                  className="bg-black border border-white/15 rounded-lg p-3.5 flex flex-col items-center text-center"
                >
                  <ClubCrest club={club.id} className="w-9 h-9 mb-2" />
                  <span className="font-display font-bold uppercase text-base text-white">{club.name}</span>
                  <span className="font-mono-tabular font-extrabold text-3xl text-white my-1">
                    {club.score}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-zinc-500">
                    {club.titles} troféus
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col divide-y divide-white/10 text-sm">
              {[
                { label: '01. Campeonato', winner: 'SL Benfica (38 vs 31 vs 21)', time: CHAPTERS[1].start },
                { label: '02. Europa e Mundo', winner: 'FC Porto (7 títulos int.)', time: CHAPTERS[2].start },
                { label: '03. Últimos 30 Anos', winner: 'FC Porto (16 de 30 ligas)', time: CHAPTERS[3].start },
                { label: '04. Força dos Adeptos', winner: 'SL Benfica (321 mil sócios)', time: CHAPTERS[4].start },
                { label: '05. Formação', winner: 'Sporting CP (6 Bolas de Ouro)', time: CHAPTERS[5].start },
                { label: 'Desempate Oficiais', winner: 'FC Porto (88 vs 86/87 vs 57)', time: CHAPTERS[6].start },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => {
                    seekTo(row.time);
                    startPlaybackFromGesture(row.time);
                  }}
                  className="py-2.5 flex items-center justify-between gap-4 text-left hover:text-[#E11D48] transition-colors cursor-pointer"
                >
                  <span className="font-medium text-zinc-200">{row.label}</span>
                  <span className="font-mono-tabular text-xs text-zinc-400">{row.winner}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Synchronized Full Script */}
          <div id="roteiro" className="lg:col-span-7 bg-zinc-950 border border-white/15 rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div>
                <h2 className="font-display font-extrabold uppercase tracking-wide text-2xl text-white">Roteiro Sincronizado</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Clica em qualquer parágrafo para avançar o vídeo para esse momento
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black border border-white/15 text-xs font-medium text-zinc-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? 'Copiado' : 'Copiar Roteiro'}</span>
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto pr-2 flex flex-col gap-2">
              {SCRIPT_BEATS.map((beat) => {
                const active = beat.id === currentBeat.id;
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => {
                      seekTo(beat.start);
                      startPlaybackFromGesture(beat.start);
                    }}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer flex gap-3 items-baseline ${
                      active
                        ? 'bg-[#B91C3C]/15 border-[#B91C3C]/60 text-white'
                        : 'bg-transparent border-transparent hover:bg-white/5 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs text-zinc-500 shrink-0">
                      {formatTime(beat.start)}
                    </span>
                    <span className="text-sm leading-relaxed">{beat.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        totalDuration={duration}
        currentChapter={currentChapter}
        narrationUrl={NARRATION_AUDIO_SRC}
        defaultSubtitles={showSubtitles}
        defaultNarration={!isMuted}
        defaultMusic={musicEnabled}
        musicVolume={musicVolume}
      />

      <ThumbnailModal
        isOpen={isThumbnailOpen}
        onClose={() => setIsThumbnailOpen(false)}
      />
    </div>
  );
}
