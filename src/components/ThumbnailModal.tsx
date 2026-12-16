import React, { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, RotateCcw, X } from 'lucide-react';
import {
  THUMBNAIL_PRESETS,
  ThumbnailAssets,
  ThumbnailFormat,
  ThumbnailPresetId,
  loadThumbnailAssets,
  renderThumbnailToCanvas,
} from '../utils/thumbnailRenderer';

interface ThumbnailModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThumbnailModal: React.FC<ThumbnailModalProps> = ({ isOpen, onClose }) => {
  const [preset, setPreset] = useState<ThumbnailPresetId>('quem-maior');
  const [headline, setHeadline] = useState(THUMBNAIL_PRESETS['quem-maior'].defaultHeadline);
  const [showCriteriaBadge, setShowCriteriaBadge] = useState(true);
  const [showChannelTag, setShowChannelTag] = useState(false);
  const [format, setFormat] = useState<ThumbnailFormat>('png');
  const [assets, setAssets] = useState<ThumbnailAssets | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    loadThumbnailAssets().then((loaded) => {
      if (active) setAssets(loaded);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !assets || !canvasRef.current) return;
    renderThumbnailToCanvas(canvasRef.current, assets, {
      preset,
      headline,
      showCriteriaBadge,
      showChannelTag,
    });
  }, [isOpen, assets, preset, headline, showCriteriaBadge, showChannelTag]);

  if (!isOpen) return null;

  const handleSelectPreset = (id: ThumbnailPresetId) => {
    setPreset(id);
    setHeadline(THUMBNAIL_PRESETS[id].defaultHeadline);
  };

  const handleResetText = () => {
    setHeadline(THUMBNAIL_PRESETS[preset].defaultHeadline);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const quality = format === 'jpeg' ? 0.95 : undefined;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ArenaDebate_Thumbnail_${preset}.${format === 'png' ? 'png' : 'jpg'}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      mime,
      quality
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="thumbnail-modal-title"
    >
      <div className="w-full max-w-4xl bg-zinc-950 border border-white/20 rounded-xl shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-black">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-5 h-5 text-[#E11D48]" />
            <h2
              id="thumbnail-modal-title"
              className="font-display font-extrabold uppercase tracking-wide text-xl text-white"
            >
              Thumbnail YouTube 16:9
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {/* Live 1280x720 Canvas Preview */}
          <div className="relative w-full aspect-video bg-black rounded-lg border border-white/15 overflow-hidden shadow-lg">
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              className="w-full h-full block object-contain"
            />
          </div>

          {/* Presets */}
          <div>
            <p className="font-mono-tabular uppercase tracking-wider text-xs text-zinc-400 mb-2">
              Composição Tricolor (Vermelho · Azul · Verde)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(Object.keys(THUMBNAIL_PRESETS) as ThumbnailPresetId[]).map((id) => {
                const item = THUMBNAIL_PRESETS[id];
                const active = preset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectPreset(id)}
                    className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B91C3C]/20 border-[#B91C3C] text-white'
                        : 'bg-black border-white/15 text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    <p className="font-display font-bold uppercase text-base leading-tight">
                      {item.name}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-zinc-400 mt-1">
                      {item.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Curiosity Hook */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="thumb-headline"
                className="font-mono-tabular uppercase tracking-wider text-xs text-zinc-400"
              >
                Gancho de Curiosidade (3 a 5 palavras)
              </label>
              <button
                type="button"
                onClick={handleResetText}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Repor frase</span>
              </button>
            </div>
            <input
              id="thumb-headline"
              type="text"
              maxLength={28}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Ex.: QUEM É O MAIOR?"
              className="w-full px-3.5 py-2.5 rounded-md bg-black border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-[#B91C3C]"
            />
          </div>

          {/* Options + Format + Download */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer select-none ${
                  showCriteriaBadge
                    ? 'bg-zinc-900 border-white/25 text-white'
                    : 'bg-black border-white/10 text-zinc-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={showCriteriaBadge}
                  onChange={() => setShowCriteriaBadge((v) => !v)}
                  className="accent-[#E11D48] cursor-pointer"
                />
                <span>Selo «5 Critérios»</span>
              </label>

              <label
                className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer select-none ${
                  showChannelTag
                    ? 'bg-zinc-900 border-white/25 text-white'
                    : 'bg-black border-white/10 text-zinc-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={showChannelTag}
                  onChange={() => setShowChannelTag((v) => !v)}
                  className="accent-[#E11D48] cursor-pointer"
                />
                <span>Assinatura ArenaDebate</span>
              </label>

              <div className="inline-flex rounded-md border border-white/15 bg-black p-0.5">
                {(
                  [
                    { id: 'png' as const, label: 'PNG' },
                    { id: 'jpeg' as const, label: 'JPG' },
                  ]
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormat(fmt.id)}
                    className={`px-2.5 py-1 rounded text-xs font-mono-tabular transition-colors cursor-pointer ${
                      format === fmt.id
                        ? 'bg-[#B91C3C] text-white font-bold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md border border-white/15 bg-black hover:bg-zinc-900 text-xs font-semibold text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-[#B91C3C] hover:bg-[#9F1239] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descarregar 1280×720</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
