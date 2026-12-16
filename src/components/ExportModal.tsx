import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, Loader2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { ChapterMeta } from '../data/videoScript';
import {
  ExportResolution,
  ExportVideoResult,
  exportVideo16x9,
} from '../utils/exportVideoRenderer';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalDuration: number;
  currentChapter: ChapterMeta;
  narrationUrl: string;
  defaultSubtitles: boolean;
  defaultNarration: boolean;
  defaultMusic: boolean;
  musicVolume: number;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  totalDuration,
  currentChapter,
  narrationUrl,
  defaultSubtitles,
  defaultNarration,
  defaultMusic,
  musicVolume,
}) => {
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [fps, setFps] = useState<30 | 60>(60);
  const [scope, setScope] = useState<'full' | 'chapter'>('full');
  const [includeSubtitles, setIncludeSubtitles] = useState(defaultSubtitles);
  const [includeNarration, setIncludeNarration] = useState(defaultNarration);
  const [includeMusic, setIncludeMusic] = useState(defaultMusic);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [currentSec, setCurrentSec] = useState(0);
  const [totalSec, setTotalSec] = useState(totalDuration);
  const [etaSec, setEtaSec] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ExportVideoResult | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIncludeSubtitles(defaultSubtitles);
      setIncludeNarration(defaultNarration);
      setIncludeMusic(defaultMusic);
    }
  }, [isOpen, defaultSubtitles, defaultNarration, defaultMusic]);

  useEffect(() => {
    return () => {
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }
      abortRef.current?.abort();
    };
  }, [downloadUrl]);

  if (!isOpen) return null;

  const startTime = scope === 'full' ? 0 : currentChapter.start;
  const endTime =
    scope === 'full' ? totalDuration : Math.min(totalDuration, currentChapter.end);

  const triggerBrowserDownload = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleStartExport = async () => {
    setErrorMsg(null);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    setResult(null);
    setProgress(0);
    setIsExporting(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await exportVideo16x9({
        resolution,
        fps,
        startTime,
        endTime,
        includeSubtitles,
        includeNarration,
        includeMusic,
        musicVolume,
        narrationUrl,
        signal: controller.signal,
        onProgress: (info) => {
          setProgress(info.progress);
          setStatusLabel(info.formatLabel);
          setCurrentSec(info.currentSeconds);
          setTotalSec(info.totalSeconds);
          setEtaSec(info.etaSeconds);
        },
      });

      const url = URL.createObjectURL(res.blob);
      setResult(res);
      setDownloadUrl(url);
      setProgress(1);
      triggerBrowserDownload(url, res.filename);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMsg('Exportação cancelada.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Ocorreu um erro ao renderizar o vídeo 16:9.'
        );
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    if (isExporting) {
      abortRef.current?.abort();
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg bg-zinc-950 border border-white/20 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-black">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-[#E11D48]" />
            <h2
              id="export-modal-title"
              className="font-display font-extrabold uppercase tracking-wide text-xl text-white"
            >
              Exportar Vídeo 16:9
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Fechar"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {/* Resolution */}
          <div>
            <p className="font-mono-tabular uppercase tracking-wider text-xs text-zinc-400 mb-2">
              Resolução 16:9
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: '1080p', label: '1080p Full HD', sub: `1920 × 1080 · ${fps} fps` },
                  { id: '720p', label: '720p HD', sub: `1280 × 720 · ${fps} fps` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => setResolution(opt.id)}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                    resolution === opt.id
                      ? 'bg-[#B91C3C]/20 border-[#B91C3C] text-white'
                      : 'bg-black border-white/15 text-zinc-300 hover:border-white/30'
                  }`}
                >
                  <p className="font-display font-bold uppercase text-base leading-tight">
                    {opt.label}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-zinc-400 mt-1">
                    {opt.sub}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Framerate */}
          <div>
            <p className="font-mono-tabular uppercase tracking-wider text-xs text-zinc-400 mb-2">
              Fluidez (FPS)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 60 as const, label: '60 FPS', sub: 'Ultra fluido · Ideal YouTube' },
                  { id: 30 as const, label: '30 FPS', sub: 'Padrão · Render 2× mais rápido' },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => setFps(opt.id)}
                  className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                    fps === opt.id
                      ? 'bg-[#B91C3C]/20 border-[#B91C3C] text-white'
                      : 'bg-black border-white/15 text-zinc-300 hover:border-white/30'
                  }`}
                >
                  <p className="font-display font-bold uppercase text-base leading-tight">
                    {opt.label}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-zinc-400 mt-0.5">
                    {opt.sub}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Scope */}
          <div>
            <p className="font-mono-tabular uppercase tracking-wider text-xs text-zinc-400 mb-2">
              Intervalo a Exportar
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setScope('full')}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                  scope === 'full'
                    ? 'bg-[#B91C3C]/20 border-[#B91C3C] text-white'
                    : 'bg-black border-white/15 text-zinc-300 hover:border-white/30'
                }`}
              >
                <p className="font-display font-bold uppercase text-base leading-tight">
                  Vídeo Completo
                </p>
                <p className="font-mono-tabular text-[11px] text-zinc-400 mt-1">
                  00:00 → {formatClock(totalDuration)}
                </p>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => setScope('chapter')}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                  scope === 'chapter'
                    ? 'bg-[#B91C3C]/20 border-[#B91C3C] text-white'
                    : 'bg-black border-white/15 text-zinc-300 hover:border-white/30'
                }`}
              >
                <p className="font-display font-bold uppercase text-base leading-tight truncate">
                  Cap. {currentChapter.index}: {currentChapter.shortTitle}
                </p>
                <p className="font-mono-tabular text-[11px] text-zinc-400 mt-1">
                  {formatClock(currentChapter.start)} →{' '}
                  {formatClock(Math.min(totalDuration, currentChapter.end))}
                </p>
              </button>
            </div>
          </div>

          {/* Audio & Subtitles Checkboxes */}
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                label: 'Legendas',
                checked: includeSubtitles,
                onChange: () => setIncludeSubtitles((v) => !v),
              },
              {
                label: 'Narração',
                checked: includeNarration,
                onChange: () => setIncludeNarration((v) => !v),
              },
              {
                label: 'Música',
                checked: includeMusic,
                onChange: () => setIncludeMusic((v) => !v),
              },
            ].map((item) => (
              <label
                key={item.label}
                className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer select-none ${
                  item.checked
                    ? 'bg-zinc-900 border-white/25 text-white'
                    : 'bg-black border-white/10 text-zinc-400'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={isExporting}
                  checked={item.checked}
                  onChange={item.onChange}
                  className="accent-[#E11D48] cursor-pointer"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>

          {/* Progress UI */}
          {isExporting && (
            <div className="bg-black border border-white/15 rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-white">
                  <Loader2 className="w-3.5 h-3.5 text-[#E11D48] animate-spin" />
                  <span>{statusLabel || 'A renderizar vídeo 16:9...'}</span>
                </span>
                <span className="font-mono-tabular font-bold text-[#E11D48]">
                  {Math.round(progress * 100)}%
                </span>
              </div>
              <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B91C3C] transition-[width] duration-150"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between font-mono-tabular text-[11px] text-zinc-400">
                <span>
                  {formatClock(currentSec)} / {formatClock(totalSec)}
                </span>
                <span>
                  {etaSec !== null ? `~${Math.ceil(etaSec)}s restantes` : 'A preparar...'}
                </span>
              </div>
            </div>
          )}

          {/* Error message */}
          {errorMsg && (
            <div className="flex items-center gap-2.5 bg-red-950/40 border border-[#B91C3C]/60 rounded-lg px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success result */}
          {result && downloadUrl && !isExporting && (
            <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-lg p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Vídeo 16:9 pronto ({result.width}×{result.height} · {result.fps} fps ·{' '}
                    {result.extension.toUpperCase()})
                  </p>
                  <p className="font-mono-tabular text-xs text-zinc-400">
                    {(result.blob.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => triggerBrowserDownload(downloadUrl, result.filename)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descarregar</span>
              </button>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 rounded-md border border-white/15 bg-black hover:bg-zinc-900 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              {isExporting ? 'Cancelar' : 'Fechar'}
            </button>
            {!isExporting && (
              <button
                type="button"
                onClick={handleStartExport}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-[#B91C3C] hover:bg-[#9F1239] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{result ? 'Exportar Novamente' : 'Gerar & Descarregar 16:9'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
