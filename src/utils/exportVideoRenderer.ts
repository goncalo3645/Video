import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4ArrayBufferTarget } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmArrayBufferTarget } from 'webm-muxer';
import {
  ClubId,
  SCRIPT_BEATS,
  ScriptBeat,
  getBeatAtTime,
  getChapterAtTime,
} from '../data/videoScript';
import { buildCaptionChunks, isKeyEmphasisWord } from '../components/ScoreboardBug';
import { MixedStereoPcm, renderOfflineAudioMix } from './exportAudioMixer';

export type ExportResolution = '1080p' | '720p';

export interface ExportVideoOptions {
  resolution: ExportResolution;
  fps?: number;
  startTime: number;
  endTime: number;
  includeSubtitles: boolean;
  includeNarration: boolean;
  includeMusic: boolean;
  musicVolume: number;
  narrationUrl: string;
  signal?: AbortSignal;
  onProgress?: (info: {
    phase: 'audio' | 'video' | 'muxing';
    progress: number; // 0..1
    currentSeconds: number;
    totalSeconds: number;
    etaSeconds: number | null;
    formatLabel: string;
  }) => void;
}

export interface ExportVideoResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  filename: string;
  width: number;
  height: number;
  fps: number;
}

type LogoKey =
  | 'benfica'
  | 'porto'
  | 'sporting'
  | 'boavista'
  | 'ucl'
  | 'uel'
  | 'european_cup'
  | 'liga_portugal';

const LOGO_PATHS: Record<LogoKey, string> = {
  benfica: '/assets/logos/benfica.svg',
  porto: '/assets/logos/porto.svg',
  sporting: '/assets/logos/sporting.svg',
  boavista: '/assets/logos/boavista.svg',
  ucl: '/assets/logos/ucl.svg',
  uel: '/assets/logos/uel.svg',
  european_cup: '/assets/logos/european_cup.svg',
  liga_portugal: '/assets/logos/liga_portugal.svg',
};

type LogoAssets = Record<LogoKey, HTMLImageElement | null>;

const DISPLAY_FONT = '"Barlow Condensed", system-ui, sans-serif';
const SANS_FONT = '"Plus Jakarta Sans", system-ui, sans-serif';
const MONO_FONT = '"JetBrains Mono", ui-monospace, monospace';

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

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

async function loadLogoAssets(): Promise<LogoAssets> {
  const entries = await Promise.all(
    (Object.keys(LOGO_PATHS) as LogoKey[]).map(async (key) => {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = LOGO_PATHS[key];
        await img.decode();
        return [key, img] as const;
      } catch {
        return [key, null] as const;
      }
    })
  );
  return Object.fromEntries(entries) as LogoAssets;
}

function drawContainedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  grayscale = false,
  alpha = 1
) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const w = img.naturalWidth * ratio;
  const h = img.naturalHeight * ratio;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (grayscale) {
    ctx.filter = 'grayscale(1) contrast(1.1)';
  }
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

function drawArenaCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 7);
  ctx.lineTo(-17, -7);
  ctx.lineTo(-7, 0);
  ctx.lineTo(0, -10);
  ctx.lineTo(7, 0);
  ctx.lineTo(17, -7);
  ctx.lineTo(14, 7);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.lineTo(13, 12);
  ctx.stroke();
  ctx.restore();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: 'white' | 'crimson' = 'white',
  len = 20
) {
  ctx.save();
  ctx.strokeStyle = accent === 'crimson' ? '#B91C3C' : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawArenaDebateLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  showWordmark = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer arena ellipses
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 2, 54, 28, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 2, 44, 21, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Crimson speech bubble (right)
  ctx.fillStyle = '#B91C3C';
  ctx.beginPath();
  ctx.roundRect(-3, -29, 36, 32, 9);
  ctx.fill();

  // White-outlined speech bubble (left)
  ctx.fillStyle = '#050505';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-33, -29, 36, 32, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 16px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', 0, -12);

  if (showWordmark) {
    ctx.font = `800 18px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('A R E N A D E B A T E', 0, 48);
  }
  ctx.restore();
}

function drawCrossedSlash(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const half = size * 0.42;
  ctx.save();
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - half, cy - half);
  ctx.lineTo(cx + half, cy + half);
  ctx.moveTo(cx + half, cy - half);
  ctx.lineTo(cx - half, cy + half);
  ctx.stroke();
  ctx.restore();
}

function drawBallonDor(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Golden ball
  ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -6, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Base
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.strokeStyle = '#A1A1AA';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, 18);
  ctx.lineTo(-5, 9);
  ctx.lineTo(5, 9);
  ctx.lineTo(8, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSectionTag(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, crimson = false) {
  ctx.save();
  ctx.font = crimson ? `700 19px ${DISPLAY_FONT}` : `600 18px ${MONO_FONT}`;
  const metrics = ctx.measureText(text);
  const pw = metrics.width + 36;
  const ph = 38;
  if (crimson) {
    ctx.fillStyle = '#B91C3C';
    ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
    ctx.strokeRect(cx - pw / 2, cy - ph / 2, pw, ph);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

/**
 * Draws a single 1920x1080 virtual frame of the ArenaDebate 16:9 documentary at timestamp `t`.
 */
function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  assets: LogoAssets,
  includeSubtitles: boolean
) {
  const beat = getBeatAtTime(t);
  const chapter = getChapterAtTime(t);
  const elapsed = Math.max(0, t - beat.start);
  const beatDur = Math.max(0.1, beat.end - beat.start);
  const progressInBeat = clamp01(elapsed / beatDur);
  const chapterElapsed = Math.max(0, t - chapter.start);
  const cue = beat.visualCue;
  const isVintage = cue === 'camp-bw';

  ctx.save();
  ctx.scale(width / 1920, height / 1080);

  // Apply B&W archival filter for 1960s/70s segment
  if (isVintage) {
    ctx.filter = 'grayscale(1) contrast(1.42)';
  }

  // 1. Pitch-black Arena void
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 1920, 1080);

  // Subtle 64px broadcast grid
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.025)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= 1920; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 1080);
    ctx.stroke();
  }
  for (let gy = 0; gy <= 1080; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(1920, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Drifting Arena Spotlight
  const driftX = 960 + Math.sin(t * 0.55) * 90;
  const driftY = 460 + Math.cos(t * 0.42) * 35;
  const spotColor =
    beat.scoreFlash === 'benfica'
      ? 'rgba(225, 29, 72, 0.28)'
      : beat.scoreFlash === 'porto'
      ? 'rgba(37, 99, 235, 0.30)'
      : beat.scoreFlash === 'sporting'
      ? 'rgba(22, 163, 74, 0.28)'
      : cue === 'ver-winner'
      ? 'rgba(37, 99, 235, 0.26)'
      : 'rgba(185, 28, 60, 0.14)';

  const grad = ctx.createRadialGradient(driftX, driftY, 30, driftX, driftY, 760);
  grad.addColorStop(0, spotColor);
  grad.addColorStop(0.42, 'rgba(255,255,255,0.03)');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1920, 1080);

  // Score shockwave ring
  if (beat.scoreFlash && elapsed < 1.2) {
    const p = easeOutCubic(elapsed / 1.2);
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.strokeStyle =
      beat.scoreFlash === 'benfica'
        ? '#E11D48'
        : beat.scoreFlash === 'porto'
        ? '#3B82F6'
        : '#22C55E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(960, 520, 160 + p * 480, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Render Active Scene Graphic inside safe middle zone (y: 120..890)
  drawSceneGraphic(ctx, beat, elapsed, t, assets);

  // 3. Vintage scanlines + archival tag
  if (isVintage) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let y = 0; y < 1080; y += 4) {
      ctx.fillRect(0, y, 1920, 1.2);
    }
    ctx.filter = 'none';
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(1620, 130, 230, 38);
    ctx.strokeRect(1620, 130, 230, 38);
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#FFFFFF' : '#71717A';
    ctx.beginPath();
    ctx.arc(1644, 149, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E4E4E7';
    ctx.font = `600 16px ${MONO_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARQUIVO · 1960–79', 1662, 150);
    ctx.restore();
  }

  ctx.filter = 'none';

  // 4. Cinema vignette
  const vig = ctx.createRadialGradient(960, 520, 560, 960, 520, 1180);
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(0.72, 'rgba(0,0,0,0.45)');
  vig.addColorStop(1, 'rgba(0,0,0,0.9)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1920, 1080);

  // 5. Chapter crimson laser wipe at chapter boundary
  if (chapterElapsed < 0.6) {
    const p = easeOutCubic(chapterElapsed / 0.6);
    const wx = -350 + p * 2600;
    const wg = ctx.createLinearGradient(wx - 280, 0, wx, 0);
    wg.addColorStop(0, 'transparent');
    wg.addColorStop(1, 'rgba(225, 29, 72, 0.32)');
    ctx.fillStyle = wg;
    ctx.fillRect(wx - 280, 0, 280, 1080);
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(wx - 3, 0, 3, 1080);
  }

  // 6. Top ArenaDebate HUD (Chapter tag + Live Scorebug)
  drawBroadcastHud(ctx, chapter.index, chapter.title, chapter.id !== 'intro', beat, elapsed, assets);

  // 7. Bottom Safe-Lane Borderless Cinema Subtitles
  if (includeSubtitles) {
    drawSubtitles(ctx, beat.text, progressInBeat);
  }

  ctx.restore();
}

function drawBroadcastHud(
  ctx: CanvasRenderingContext2D,
  chapterIndex: string,
  chapterTitle: string,
  showScorebug: boolean,
  beat: ScriptBeat,
  elapsed: number,
  assets: LogoAssets
) {
  // Top-left Chapter HUD
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.font = `700 22px ${DISPLAY_FONT}`;
  const titleW = ctx.measureText(chapterTitle.toUpperCase()).width;
  const hudW = 148 + titleW;
  ctx.fillRect(50, 42, hudW, 50);
  ctx.strokeRect(50, 42, hudW, 50);

  drawArenaDebateLogo(ctx, 84, 70, 0.36, false);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(116, 55, 1.5, 24);

  ctx.font = `700 19px ${MONO_FONT}`;
  ctx.fillStyle = '#E11D48';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(chapterIndex, 130, 68);

  ctx.font = `700 22px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(chapterTitle.toUpperCase(), 172, 68);
  ctx.restore();

  if (!showScorebug) return;

  // Top-right Live Scorebug
  const clubs: Array<{ id: ClubId; label: string; color: string; score: number }> = [
    { id: 'benfica', label: 'SLB', color: '#B91C3C', score: beat.scores.benfica },
    { id: 'porto', label: 'FCP', color: '#2563EB', score: beat.scores.porto },
    { id: 'sporting', label: 'SCP', color: '#16A34A', score: beat.scores.sporting },
  ];

  const cellW = 128;
  const totalW = cellW * 3;
  const startX = 1920 - 50 - totalW;
  const startY = 42;
  const boxH = 50;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.fillRect(startX, startY, totalW, boxH);
  ctx.strokeRect(startX, startY, totalW, boxH);

  clubs.forEach((c, idx) => {
    const cx = startX + idx * cellW;
    const isFlash = beat.scoreFlash === c.id;
    const isZero = c.score === 0;

    if (idx > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(cx, startY, 1.5, boxH);
    }

    if (isFlash) {
      ctx.fillStyle = `${c.color}55`;
      ctx.fillRect(cx, startY, cellW, boxH);
      ctx.fillStyle = c.color;
      ctx.fillRect(cx, startY + boxH - 3, cellW, 3);

      if (elapsed < 1.5) {
        const popAlpha = elapsed < 0.2 ? elapsed / 0.2 : Math.max(0, 1 - (elapsed - 0.8) / 0.7);
        ctx.save();
        ctx.globalAlpha = popAlpha;
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(cx + 22, startY + boxH + 6, 84, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 13px ${MONO_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+1 PONTO', cx + cellW / 2, startY + boxH + 18);
        ctx.restore();
      }
    }

    drawContainedImage(ctx, assets[c.id], cx + 28, startY + 25, 28, 28, isZero, isZero ? 0.45 : 1);

    ctx.font = `700 22px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label, cx + 50, startY + 26);

    ctx.font = `800 25px ${MONO_FONT}`;
    ctx.fillStyle = isZero ? '#71717A' : '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.fillText(String(c.score), cx + cellW - 18, startY + 26);
  });

  ctx.restore();
}

function drawSubtitles(ctx: CanvasRenderingContext2D, captionText: string, progressInBeat: number) {
  // Smooth bottom gradient scrim
  ctx.save();
  const scrim = ctx.createLinearGradient(0, 1080 - 250, 0, 1080);
  scrim.addColorStop(0, 'transparent');
  scrim.addColorStop(0.5, 'rgba(0,0,0,0.75)');
  scrim.addColorStop(1, '#000000');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 1080 - 250, 1920, 250);

  const chunks = buildCaptionChunks(captionText);
  const clamped = Math.max(0, Math.min(0.9999, progressInBeat));
  const activeIdx = Math.max(
    0,
    chunks.findIndex((c) => clamped >= c.startRatio && clamped < c.endRatio)
  );
  const activeChunk = chunks[activeIdx >= 0 ? activeIdx : chunks.length - 1];
  const chunkSpan = Math.max(0.01, activeChunk.endRatio - activeChunk.startRatio);
  const progressInChunk = clamp01((clamped - activeChunk.startRatio) / chunkSpan);
  const activeWordIdx = Math.min(
    activeChunk.words.length - 1,
    Math.floor(progressInChunk * activeChunk.words.length)
  );

  ctx.font = `700 36px ${SANS_FONT}`;
  ctx.textBaseline = 'middle';

  // Wrap into max 2 balanced lines if width > 1360px
  const maxLineW = 1360;
  const lines: Array<{ word: string; origIdx: number }[]> = [[]];
  let curW = 0;
  activeChunk.words.forEach((word, wIdx) => {
    const wWidth = ctx.measureText(`${word} `).width;
    if (curW + wWidth > maxLineW && lines[lines.length - 1].length > 0) {
      lines.push([{ word, origIdx: wIdx }]);
      curW = wWidth;
    } else {
      lines[lines.length - 1].push({ word, origIdx: wIdx });
      curW += wWidth;
    }
  });

  const lineHeight = 48;
  const baseY = lines.length === 1 ? 1004 : 978;

  lines.forEach((line, lIdx) => {
    const lineText = line.map((w) => w.word).join(' ');
    const totalLineW = ctx.measureText(lineText).width;
    let cursorX = 960 - totalLineW / 2;
    const y = baseY + lIdx * lineHeight;

    line.forEach((item, i) => {
      const isSpoken = item.origIdx <= activeWordIdx;
      const isCurrent = item.origIdx === activeWordIdx;
      const isEmphasis = isKeyEmphasisWord(item.word);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.98)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 3;

      ctx.fillStyle = isCurrent
        ? isEmphasis
          ? '#FB7185'
          : '#FFFFFF'
        : isSpoken
        ? isEmphasis
          ? '#FDA4AF'
          : '#FFFFFF'
        : 'rgba(255,255,255,0.42)';

      ctx.textAlign = 'left';
      ctx.fillText(item.word, cursorX, y);
      ctx.restore();

      cursorX += ctx.measureText(item.word + (i < line.length - 1 ? ' ' : '')).width;
    });
  });

  ctx.restore();
}

function drawPointCard(
  ctx: CanvasRenderingContext2D,
  badge: string,
  winnerClub: ClubId,
  winnerDisplayValue: string,
  losersDisplayValue: string,
  loserClubs: [ClubId, ClubId],
  summaryLine: string,
  accentColor: string,
  elapsed: number,
  assets: LogoAssets
) {
  drawSectionTag(ctx, badge, 960, 225, true);

  // Horizontal rules
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(260, 300);
  ctx.lineTo(1660, 300);
  ctx.moveTo(260, 680);
  ctx.lineTo(1660, 680);
  ctx.moveTo(960, 300);
  ctx.lineTo(960, 680);
  ctx.stroke();

  // Winner side
  ctx.fillStyle = `${accentColor}1C`;
  ctx.fillRect(435, 365, 195, 250);
  drawCornerBrackets(ctx, 435, 365, 195, 250, 'crimson', 22);
  drawArenaCrown(ctx, 532, 405, 1.35);
  drawContainedImage(ctx, assets[winnerClub], 532, 515, 130, 130);

  const scaleAnim = elapsed < 0.35 ? 1 + (1 - easeOutCubic(elapsed / 0.35)) * 0.25 : 1;
  ctx.save();
  ctx.translate(745, 495);
  ctx.scale(scaleAnim, scaleAnim);
  ctx.font = `800 148px ${MONO_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(winnerDisplayValue, 0, 0);
  ctx.restore();

  // Loser side
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.font = `800 120px ${MONO_FONT}`;
  ctx.fillStyle = '#A1A1AA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(losersDisplayValue, 1185, 495);
  drawContainedImage(ctx, assets[loserClubs[0]], 1390, 440, 74, 74, true);
  drawContainedImage(ctx, assets[loserClubs[1]], 1390, 545, 74, 74, true);
  ctx.restore();

  ctx.font = `800 46px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(summaryLine, 960, 765);
}

function drawSceneGraphic(
  ctx: CanvasRenderingContext2D,
  beat: ScriptBeat,
  elapsed: number,
  t: number,
  assets: LogoAssets
) {
  const cue = beat.visualCue;
  const isVintage = cue === 'camp-bw';
  const animIn = easeOutCubic(Math.min(1, elapsed / 0.45));

  ctx.save();
  ctx.globalAlpha = 0.15 + animIn * 0.85;

  // ==================== 1. INTRO ====================
  if (cue === 'intro-hook') {
    const pulse = (t * 0.45) % 1;
    ctx.save();
    ctx.strokeStyle = `rgba(185, 28, 60, ${(1 - pulse) * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(960, 385, 110 + pulse * 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawArenaDebateLogo(ctx, 960, 220, 1.0, true);
    drawCornerBrackets(ctx, 640, 320, 640, 165, 'white', 22);

    drawContainedImage(ctx, assets.benfica, 755, 402, 110, 110);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(855, 360, 2, 85);
    drawContainedImage(ctx, assets.porto, 960, 402, 110, 110);
    ctx.fillRect(1065, 360, 2, 85);
    drawContainedImage(ctx, assets.sporting, 1165, 402, 110, 110);

    ctx.font = `800 96px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('QUAL É O MAIOR CLUBE', 960, 585);
    ctx.fillStyle = '#71717A';
    ctx.fillText('DE PORTUGAL?', 960, 675);

    ctx.font = `600 22px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('JANTARES DE NATAL  ·  AMIZADES  ·  UM CASAMENTO', 960, 775);
  } else if (cue === 'intro-stereotypes') {
    const cols = [
      { club: 'benfica' as const, name: 'O BENFIQUISTA', quote: 'Responde antes de acabares a frase.' },
      { club: 'porto' as const, name: 'O PORTISTA', quote: '«Maior em quê?»' },
      { club: 'sporting' as const, name: 'O SPORTINGUISTA', quote: '«Há coisas que não se medem em troféus.»' },
    ];
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(220, 260);
    ctx.lineTo(1700, 260);
    ctx.moveTo(220, 720);
    ctx.lineTo(1700, 720);
    ctx.moveTo(713, 260);
    ctx.lineTo(713, 720);
    ctx.moveTo(1206, 260);
    ctx.lineTo(1206, 720);
    ctx.stroke();

    cols.forEach((c, idx) => {
      const cx = 466 + idx * 493;
      drawCornerBrackets(ctx, cx - 70, 325, 140, 140, 'white', 16);
      drawContainedImage(ctx, assets[c.club], cx, 395, 100, 100);
      ctx.font = `800 38px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.name, cx, 535);
      ctx.font = `500 23px ${SANS_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(c.quote, cx, 600, 420);
    });
  } else if (cue === 'intro-premise') {
    const items = ['Sem «mística»', 'Sem «raça»', 'Sem o tio do Eusébio'];
    ctx.font = `700 44px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const xs = [460, 810, 1280];
    items.forEach((txt, i) => {
      ctx.fillStyle = '#71717A';
      ctx.fillText(txt.toUpperCase(), xs[i], 370);
      const w = ctx.measureText(txt.toUpperCase()).width;
      const slashP = easeOutCubic(clamp01((elapsed - i * 0.25) / 0.3));
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(xs[i] - w / 2, 368, w * slashP, 4);
    });

    drawCornerBrackets(ctx, 260, 465, 1400, 195, 'crimson', 24);
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    ctx.fillRect(264, 469, 1392, 187);
    ctx.font = `800 84px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('5 CRITÉRIOS  ·  1 PONTO CADA  ·  1 VEREDICTO', 960, 562);
  } else if (cue === 'intro-rules') {
    drawSectionTag(ctx, 'REGRAS DEFINIDAS À PARTIDA', 960, 215, true);
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OS CINCO CRITÉRIOS', 960, 290);

    const rules = [
      { num: '01', label: 'CAMPEONATO' },
      { num: '02', label: 'EUROPA E MUNDO' },
      { num: '03', label: 'ÚLTIMOS 30 ANOS' },
      { num: '04', label: 'FORÇA DOS ADEPTOS' },
      { num: '05', label: 'FORMAÇÃO' },
    ];
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#050505';
    ctx.fillRect(210, 350, 1500, 240);
    ctx.strokeRect(210, 350, 1500, 240);

    rules.forEach((r, i) => {
      const rx = 210 + i * 300;
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(rx, 350);
        ctx.lineTo(rx, 590);
        ctx.stroke();
      }
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(rx, 350, 300, 4);
      ctx.font = `700 28px ${MONO_FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(r.num, rx + 28, 402);

      ctx.font = `800 32px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(r.label, rx + 28, 520, 244);
    });

    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(210, 625, 1500, 68);
    ctx.strokeRect(210, 625, 1500, 68);
    ctx.textAlign = 'center';
    ctx.font = `700 24px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('DESEMPATE OFICIAL:  TOTAL DE TÍTULOS OFICIAIS', 960, 660);
  } else if (cue === 'intro-start') {
    drawCornerBrackets(ctx, 430, 355, 1060, 270, 'crimson', 26);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 42px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#71717A';
    ctx.fillText('ACABOU A INTRODUÇÃO.', 960, 425);
    ctx.font = `800 124px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('VAMOS A CONTAS.', 960, 535);

    // ==================== 2. CAMPEONATO ====================
  } else if (cue === 'camp-intro') {
    drawSectionTag(ctx, 'CRITÉRIO 01 · PROVA DE REGULARIDADE', 960, 255);
    ctx.font = `800 96px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('HISTÓRIA NO CAMPEONATO', 960, 370);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(260, 470);
    ctx.lineTo(1660, 470);
    ctx.moveTo(260, 670);
    ctx.lineTo(1660, 670);
    ctx.moveTo(726, 470);
    ctx.lineTo(726, 670);
    ctx.moveTo(1193, 470);
    ctx.lineTo(1193, 670);
    ctx.stroke();

    const boxes = [
      { l: 'MESES À CHUVA', d: 'Inverno, campos difíceis e lesões' },
      { l: 'SEM SORTEIOS', d: 'Todos contra todos em duas voltas' },
      { l: 'A PROVA REAL', d: 'Regularidade de agosto a maio' },
    ];
    boxes.forEach((b, i) => {
      const cx = 493 + i * 467;
      ctx.font = `800 34px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(b.l, cx, 540);
      ctx.font = `500 20px ${SANS_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(b.d, cx, 600, 410);
    });
  } else if (cue === 'camp-numbers' || cue === 'camp-60s70s' || cue === 'camp-bw') {
    drawContainedImage(ctx, assets.liga_portugal, 250, 232, 60, 60);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText(
      isVintage ? 'ARQUIVO P&B · ANOS 60 E 70' : 'CRITÉRIO 01 · CAMPEONATOS NACIONAIS',
      300,
      210
    );
    ctx.font = `800 56px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TÍTULOS DE CAMPEÃO', 300, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 305);
    ctx.lineTo(1710, 305);
    ctx.moveTo(710, 330);
    ctx.lineTo(710, 700);
    ctx.moveTo(1210, 330);
    ctx.lineTo(1210, 700);
    ctx.stroke();

    const countP = easeOutCubic(Math.min(1, elapsed / 0.85));
    const clubs = [
      { id: 'benfica' as const, name: 'SL BENFICA', titles: 38, leader: true },
      { id: 'porto' as const, name: 'FC PORTO', titles: 31, leader: false },
      { id: 'sporting' as const, name: 'SPORTING CP', titles: 21, leader: false },
    ];
    clubs.forEach((c, idx) => {
      const cx = 460 + idx * 500;
      const dim = (cue === 'camp-60s70s' || isVintage) && !c.leader;
      ctx.save();
      if (dim) ctx.globalAlpha = 0.35;
      if (c.leader) drawArenaCrown(ctx, cx, 355, 1.05);
      drawContainedImage(ctx, assets[c.id], cx, 425, 86, 86, dim);
      ctx.font = `800 108px ${MONO_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.round(c.titles * countP)), cx, 540);
      ctx.font = `700 24px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(c.name, cx, 616);

      ctx.fillStyle = '#18181B';
      ctx.fillRect(cx - 180, 660, 360, 10);
      ctx.fillStyle = c.leader ? '#B91C3C' : '#FFFFFF';
      ctx.fillRect(cx - 180, 660, 360 * (c.titles / 38) * countP, 10);
      ctx.restore();
    });

    if (cue === 'camp-60s70s') {
      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(210, 735, 1500, 66);
      ctx.strokeRect(210, 735, 1500, 66);
      ctx.font = `700 26px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText('ANOS 60 E 70: SER CAMPEÃO ERA QUASE ROTINA NA LUZ', 245, 768);
      ctx.font = `700 22px ${MONO_FONT}`;
      ctx.fillStyle = '#E11D48';
      ctx.textAlign = 'right';
      ctx.fillText('+7 SOBRE O PORTO', 1675, 768);
    } else if (isVintage) {
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(210, 735, 1500, 68);
      ctx.strokeRect(210, 735, 1500, 68);
      ctx.font = `800 32px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText('«A HISTÓRIA NÃO PERDE VALIDADE SÓ PORQUE A IMAGEM TEM POUCA QUALIDADE.»', 960, 769);
    }
  } else if (cue === 'camp-point') {
    drawPointCard(
      ctx,
      'PRIMEIRO PONTO · CAMPEONATO',
      'benfica',
      '1',
      '0',
      ['porto', 'sporting'],
      'SLB 1  ·  FCP 0  ·  SCP 0',
      '#B91C3C',
      elapsed,
      assets
    );

    // ==================== 3. EUROPA ====================
  } else if (cue === 'euro-intro') {
    drawSectionTag(ctx, 'CRITÉRIO 02 · PRESTÍGIO INTERNACIONAL', 960, 340);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 108px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('EUROPA E MUNDO', 960, 465);
    ctx.font = `700 38px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('GANHAR EM CASA É IMPORTANTE. E LÁ FORA?', 960, 575);
  } else if (cue === 'euro-porto') {
    drawCornerBrackets(ctx, 210, 190, 96, 108, 'white', 14);
    drawArenaCrown(ctx, 258, 212, 0.85);
    drawContainedImage(ctx, assets.porto, 258, 260, 66, 66);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('TRÊS GERAÇÕES DIFERENTES', 330, 216);
    ctx.font = `800 54px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('FC PORTO · TÍTULOS INTERNACIONAIS', 330, 266);

    const countP = easeOutCubic(Math.min(1, elapsed / 0.7));
    ctx.font = `800 96px ${MONO_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(Math.round(7 * countP)), 1710, 248);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 325);
    ctx.lineTo(1710, 325);
    ctx.moveTo(210, 690);
    ctx.lineTo(1710, 690);
    ctx.moveTo(710, 325);
    ctx.lineTo(710, 690);
    ctx.moveTo(1210, 325);
    ctx.lineTo(1210, 690);
    ctx.stroke();

    const eras = [
      {
        era: 'ANOS 80',
        titles: [
          { name: 'Taça dos Campeões 1987', icon: 'european_cup' as const },
          { name: 'Supertaça Europeia 1987', icon: 'ucl' as const },
          { name: 'Taça Intercontinental 1987', icon: 'ucl' as const },
        ],
      },
      {
        era: 'ANOS 2000',
        titles: [
          { name: 'Taça UEFA 2003', icon: 'uel' as const },
          { name: 'Liga dos Campeões 2004', icon: 'european_cup' as const },
          { name: 'Taça Intercontinental 2004', icon: 'ucl' as const },
        ],
      },
      {
        era: '2011',
        titles: [{ name: 'Liga Europa 2011', icon: 'uel' as const }],
      },
    ];
    eras.forEach((b, i) => {
      const bx = 245 + i * 500;
      ctx.font = `700 24px ${MONO_FONT}`;
      ctx.fillStyle = '#E11D48';
      ctx.textAlign = 'left';
      ctx.fillText(b.era, bx, 385);
      b.titles.forEach((item, ti) => {
        const ty = 460 + ti * 65;
        drawContainedImage(ctx, assets[item.icon], bx + 18, ty, 32, 32);
        ctx.font = `600 25px ${SANS_FONT}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(item.name, bx + 48, ty);
      });
    });
  } else if (cue === 'euro-benfica' || cue === 'euro-guttmann') {
    drawContainedImage(ctx, assets.benfica, 250, 240, 74, 74, cue === 'euro-guttmann');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 50px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SL BENFICA · EUROPA', 310, 242);

    ctx.textAlign = 'right';
    ctx.font = `800 46px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('2 / 10 FINAIS', 1710, 242);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 300);
    ctx.lineTo(1710, 300);
    ctx.moveTo(210, 640);
    ctx.lineTo(1710, 640);
    ctx.moveTo(690, 300);
    ctx.lineTo(690, 640);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('O TOPO DA EUROPA', 220, 380);
    ctx.font = `800 64px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('1961 · 1962', 220, 455);
    drawContainedImage(ctx, assets.european_cup, 245, 535, 44, 44);
    drawContainedImage(ctx, assets.european_cup, 300, 535, 44, 44);
    ctx.font = `500 20px ${SANS_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('2 Taças dos Campeões', 340, 536);

    ctx.font = `800 34px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('8 FINAIS EUROPEIAS · 8 DERROTAS', 735, 355);

    const finals = [
      { l: '1963 CCE', icon: 'european_cup' as const },
      { l: '1965 CCE', icon: 'european_cup' as const },
      { l: '1968 CCE', icon: 'european_cup' as const },
      { l: '1983 UEFA', icon: 'uel' as const },
      { l: '1988 CCE', icon: 'european_cup' as const },
      { l: '1990 CCE', icon: 'european_cup' as const },
      { l: '2013 UEL', icon: 'uel' as const },
      { l: '2014 UEL', icon: 'uel' as const },
    ];
    finals.forEach((f, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const fx = 735 + col * 245;
      const fy = 405 + row * 105;
      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(fx, fy, 228, 80);
      ctx.strokeRect(fx, fy, 228, 80);
      drawContainedImage(ctx, assets[f.icon], fx + 40, fy + 40, 34, 34, true, 0.55);
      drawCrossedSlash(ctx, fx + 40, fy + 40, 34);
      ctx.font = `600 18px ${MONO_FONT}`;
      ctx.fillStyle = '#D4D4D8';
      ctx.textAlign = 'left';
      ctx.fillText(f.l, fx + 74, fy + 41);
    });

    if (cue === 'euro-guttmann') {
      ctx.fillStyle = '#09090B';
      ctx.strokeStyle = '#B91C3C';
      ctx.fillRect(210, 680, 1500, 118);
      ctx.strokeRect(210, 680, 1500, 118);
      ctx.textAlign = 'left';
      ctx.font = `800 36px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('A MALDIÇÃO DE BÉLA GUTTMANN (1962)', 250, 722);
      ctx.font = `500 22px ${SANS_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText('«Sem mim, o Benfica não voltará a ganhar na Europa durante cem anos.»', 250, 766);

      ctx.textAlign = 'right';
      ctx.font = `800 50px ${MONO_FONT}`;
      ctx.fillStyle = '#E11D48';
      ctx.fillText('ZERO.', 1675, 725);
      ctx.font = `600 18px ${MONO_FONT}`;
      ctx.fillStyle = '#71717A';
      ctx.fillText('1962 → 2062', 1675, 768);
    }
  } else if (cue === 'euro-sporting') {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 260);
    ctx.lineTo(1710, 260);
    ctx.moveTo(210, 710);
    ctx.lineTo(1710, 710);
    ctx.moveTo(960, 260);
    ctx.lineTo(960, 710);
    ctx.stroke();

    drawContainedImage(ctx, assets.sporting, 260, 340, 64, 64);
    ctx.textAlign = 'left';
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('1964 · TAÇA DAS TAÇAS', 315, 342);
    ctx.font = `800 54px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('O CANTO DIRETO DE MORAIS', 225, 425);

    // Animated Morais corner-kick quadratic curve
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(225, 495, 660, 165);
    ctx.strokeRect(225, 495, 660, 165);
    const arcP = easeOutCubic(Math.min(1, elapsed / 1.1));
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(260, 635);
    const steps = 40;
    const maxStep = Math.floor(steps * arcP);
    for (let s = 1; s <= maxStep; s++) {
      const u = s / steps;
      const x = (1 - u) * (1 - u) * 260 + 2 * (1 - u) * u * 500 + u * u * 785;
      const y = (1 - u) * (1 - u) * 635 + 2 * (1 - u) * u * 505 + u * u * 578;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    // Goal box
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.strokeRect(805, 545, 22, 66);
    if (arcP > 0.9) {
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.arc(785, 578, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right side: 2005 UEFA Cup
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('2005 · ESTÁDIO JOSÉ ALVALADE', 1020, 342);
    ctx.font = `800 54px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('A FERIDA DA TAÇA UEFA', 1020, 425);

    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(1020, 495, 660, 165);
    ctx.strokeRect(1020, 495, 660, 165);
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#71717A';
    ctx.fillText('INTERVALO', 1065, 545);
    ctx.font = `800 54px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('1 – 0', 1065, 602);
    ctx.fillStyle = '#71717A';
    ctx.fillText('→', 1290, 580);

    ctx.textAlign = 'right';
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillText('CSKA MOSCOVO', 1550, 545);
    ctx.font = `800 54px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('1 – 3', 1550, 602);
    drawContainedImage(ctx, assets.uel, 1620, 578, 56, 56, true, 0.55);
    drawCrossedSlash(ctx, 1620, 578, 52);
  } else if (cue === 'euro-point') {
    drawPointCard(
      ctx,
      'CRITÉRIO 02 · PONTO CLARO PARA O FC PORTO',
      'porto',
      '7',
      '2·1',
      ['benfica', 'sporting'],
      'SLB 1  ·  FCP 1  ·  SCP 0',
      '#2563EB',
      elapsed,
      assets
    );

    // ==================== 4. ÚLTIMOS 30 ANOS ====================
  } else if (beat.chapterId === 'trinta_anos') {
    drawSectionTag(ctx, '1996–97 — 2025–26', 325, 200);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('OS ÚLTIMOS 30 CAMPEONATOS', 210, 260);

    ctx.textAlign = 'right';
    ctx.font = `800 28px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('FCP 16  |  SLB 8  |  SCP 5  |  BFC 1', 1710, 260);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 305);
    ctx.lineTo(1710, 305);
    ctx.stroke();

    const cellW = 141;
    const cellH = 104;
    const gap = 10;
    THIRTY_SEASONS.forEach((item, idx) => {
      const col = idx % 10;
      const row = Math.floor(idx / 10);
      const x = 210 + col * (cellW + gap);
      const y = 335 + row * (cellH + gap);

      const isLastSix = idx >= 24;
      const isPortoStreak = cue === '30y-porto-dominance' && (idx <= 2 || (idx >= 9 && idx <= 12));
      const dim =
        (cue === '30y-sporting-surge' && !isLastSix) ||
        (cue === '30y-porto-dominance' && item.winner !== 'porto') ||
        (cue === '30y-benfica-2026' && idx !== 29);

      ctx.save();
      ctx.globalAlpha = dim ? 0.18 : 1;
      ctx.fillStyle =
        item.winner === 'porto'
          ? 'rgba(29, 78, 216, 0.9)'
          : item.winner === 'benfica'
          ? 'rgba(185, 28, 60, 0.9)'
          : item.winner === 'sporting'
          ? 'rgba(4, 120, 87, 0.9)'
          : '#FFFFFF';
      ctx.fillRect(x, y, cellW, cellH);

      if (isPortoStreak || (cue === '30y-sporting-surge' && isLastSix)) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(x, y, cellW, cellH);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = item.winner === 'boavista' ? '#000000' : '#FFFFFF';
      ctx.font = `700 20px ${MONO_FONT}`;
      ctx.fillText(item.season, x + cellW / 2, y + 40);
      ctx.font = `700 17px ${DISPLAY_FONT}`;
      ctx.fillText(
        item.winner === 'porto'
          ? 'FCP'
          : item.winner === 'benfica'
          ? 'SLB'
          : item.winner === 'sporting'
          ? 'SCP'
          : 'BFC',
        x + cellW / 2,
        y + 72
      );
      ctx.restore();
    });

    // Bottom bar per cue
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = cue === '30y-benfica-2026' ? '#B91C3C' : 'rgba(255,255,255,0.24)';
    ctx.fillRect(210, 710, 1500, 76);
    ctx.strokeRect(210, 710, 1500, 76);
    ctx.textBaseline = 'middle';

    if (cue === '30y-grid') {
      drawContainedImage(ctx, assets.boavista, 255, 748, 44, 44);
      ctx.textAlign = 'left';
      ctx.font = `500 24px ${SANS_FONT}`;
      ctx.fillStyle = '#E4E4E7';
      ctx.fillText('2000–01: O título do Boavista que merece sempre ser lembrado.', 298, 748);
      ctx.textAlign = 'right';
      ctx.font = `600 20px ${MONO_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText('1 / 30', 1675, 748);
    } else if (cue === '30y-porto-dominance') {
      ctx.textAlign = 'left';
      ctx.font = `700 28px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('PENTACAMPEONATO (ANOS 90) + TETRACAMPEONATO (2006–2009)', 245, 748);
      ctx.textAlign = 'right';
      ctx.font = `800 26px ${MONO_FONT}`;
      ctx.fillStyle = '#E11D48';
      ctx.fillText('16 VS 8 (O DOBRO)', 1675, 748);
    } else if (cue === '30y-sporting-surge') {
      ctx.textAlign = 'left';
      ctx.font = `700 28px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('ÚLTIMAS 6 ÉPOCAS · REGRESSO APÓS 19 ANOS', 245, 748);
      ctx.textAlign = 'right';
      ctx.font = `800 26px ${MONO_FONT}`;
      ctx.fillStyle = '#34D399';
      ctx.fillText('SCP 3 · FCP 2 · SLB 1', 1675, 748);
    } else if (cue === '30y-benfica-2026') {
      ctx.textAlign = 'left';
      ctx.font = `700 28px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('BENFICA 2025–26 · ÉPOCA INSÓLITA', 245, 748);
      ctx.textAlign = 'right';
      ctx.font = `800 26px ${MONO_FONT}`;
      ctx.fillStyle = '#E11D48';
      ctx.fillText('0 DERROTAS · 11 EMPATES · 3.º LUGAR', 1675, 748);
    } else if (cue === '30y-point') {
      drawArenaCrown(ctx, 255, 748, 0.8);
      drawContainedImage(ctx, assets.porto, 305, 748, 48, 48);
      ctx.textAlign = 'left';
      ctx.font = `800 36px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('PONTO PARA O FC PORTO', 350, 748);
      ctx.textAlign = 'right';
      ctx.font = `800 28px ${MONO_FONT}`;
      ctx.fillText('FCP 2 · SLB 1 · SCP 0', 1675, 748);
    }

    // ==================== 5. ADEPTOS ====================
  } else if (cue === 'fans-intro') {
    drawSectionTag(ctx, 'CRITÉRIO 04 · DIMENSÃO SOCIAL', 960, 340);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 108px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('A FORÇA DOS ADEPTOS', 960, 465);
    ctx.font = `700 36px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('«UM CLUBE SEM ADEPTOS É SÓ UMA EMPRESA COM UM RELVADO.»', 960, 575);
  } else if (cue === 'fans-socios') {
    ctx.textAlign = 'left';
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('DADOS OFICIAIS · SET–NOV 2026', 210, 215);
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('NÚMERO DE SÓCIOS', 210, 265);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 315);
    ctx.lineTo(1710, 315);
    ctx.moveTo(710, 340);
    ctx.lineTo(710, 725);
    ctx.moveTo(1210, 340);
    ctx.lineTo(1210, 725);
    ctx.stroke();

    const p = easeOutCubic(Math.min(1, elapsed / 0.9));
    const items = [
      { club: 'benfica' as const, name: 'SL BENFICA', num: 321438, prefix: '', note: 'Nov 2026 · Após renumeração', pct: 1.0, leader: true },
      { club: 'sporting' as const, name: 'SPORTING CP', num: 200000, prefix: '> ', note: 'Set 2026 · Marco histórico', pct: 0.63, leader: false },
      { club: 'porto' as const, name: 'FC PORTO', num: 187500, prefix: '~', note: 'Out 2026 · Crescimento rápido', pct: 0.58, leader: false },
    ];
    items.forEach((it, idx) => {
      const cx = 460 + idx * 500;
      if (it.leader) drawArenaCrown(ctx, cx, 365, 1.0);
      drawContainedImage(ctx, assets[it.club], cx, 435, 82, 82);
      const val = Math.round(it.num * p).toLocaleString('pt-PT').replace(/\u00a0/g, ' ');
      ctx.font = `800 66px ${MONO_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(`${it.prefix}${val}`, cx, 535);
      ctx.font = `700 28px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#D4D4D8';
      ctx.fillText(it.name, cx, 600);
      ctx.font = `500 18px ${SANS_FONT}`;
      ctx.fillStyle = '#71717A';
      ctx.fillText(it.note, cx, 636);

      ctx.fillStyle = '#18181B';
      ctx.fillRect(cx - 175, 675, 350, 10);
      ctx.fillStyle = it.leader ? '#B91C3C' : '#FFFFFF';
      ctx.fillRect(cx - 175, 675, 350 * it.pct * p, 10);
    });
  } else if (cue === 'fans-stadiums') {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 270);
    ctx.lineTo(1710, 270);
    ctx.moveTo(210, 710);
    ctx.lineTo(1710, 710);
    ctx.moveTo(960, 270);
    ctx.lineTo(960, 710);
    ctx.stroke();

    drawContainedImage(ctx, assets.benfica, 265, 360, 76, 76);
    ctx.textAlign = 'left';
    ctx.font = `800 48px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('ESTÁDIO DA LUZ', 325, 352);
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('ÉPOCA 2024–25', 325, 392);

    const att = Math.round(59000 * easeOutCubic(Math.min(1, elapsed / 0.85)))
      .toLocaleString('pt-PT')
      .replace(/\u00a0/g, ' ');
    ctx.font = `800 92px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`~${att}`, 225, 530);
    ctx.font = `500 22px ${SANS_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('Média de espectadores por jogo — outra escala em Portugal.', 225, 615);

    drawContainedImage(ctx, assets.porto, 1055, 360, 76, 76);
    ctx.font = `800 48px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('ESTÁDIO DO DRAGÃO', 1115, 352);
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('ÉPOCA 2025–26', 1115, 392);

    ctx.font = `800 66px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('LUGARES ANUAIS ESGOTADOS', 1020, 530, 680);
    ctx.font = `500 22px ${SANS_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('Casa cheia constante e forte mobilização nas bancadas.', 1020, 615);
  } else if (cue === 'fans-intercampus') {
    ctx.textAlign = 'left';
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('SONDAGEM NACIONAL · INTERCAMPUS (2019)', 240, 265);
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('DISTRIBUIÇÃO NO PAÍS INTEIRO', 240, 320);

    const barP = easeOutCubic(Math.min(1, elapsed / 0.85));
    const totalW = 1440;
    const x0 = 240;
    const y0 = 420;
    const h = 110;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(x0, y0, totalW, h);

    const w1 = totalW * 0.46 * barP;
    const w2 = totalW * 0.25 * barP;
    const w3 = totalW * 0.24 * barP;

    ctx.fillStyle = '#B91C3C';
    ctx.fillRect(x0, y0, w1, h);
    ctx.fillStyle = '#27272A';
    ctx.fillRect(x0 + w1, y0, w2, h);
    ctx.fillStyle = '#18181B';
    ctx.fillRect(x0 + w1 + w2, y0, w3, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 34px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    if (barP > 0.35) {
      ctx.fillText('SLB 46%', x0 + w1 / 2, y0 + h / 2);
      ctx.fillText('FCP ~25%', x0 + w1 + w2 / 2, y0 + h / 2);
      ctx.fillStyle = '#D4D4D8';
      ctx.fillText('SCP 24%', x0 + w1 + w2 + w3 / 2, y0 + h / 2);
    }

    ctx.font = `700 36px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('DIFERENÇA LARGA A NÍVEL NACIONAL — QUASE METADE DO PAÍS.', 960, 625);
  } else if (cue === 'fans-pitagorica') {
    ctx.textAlign = 'left';
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('DETALHE REGIONAL · PITAGÓRICA (2025)', 210, 235);
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('CADA UM É REI NALGUM SÍTIO', 210, 290);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 345);
    ctx.lineTo(1710, 345);
    ctx.moveTo(210, 680);
    ctx.lineTo(1710, 680);
    ctx.moveTo(710, 345);
    ctx.lineTo(710, 680);
    ctx.moveTo(1210, 345);
    ctx.lineTo(1210, 680);
    ctx.stroke();

    const cols = [
      { club: 'sporting' as const, reg: 'CONCELHO DE LISBOA', head: 'SPORTING À FRENTE', desc: 'Na capital, os leões à frente do Benfica.', accent: '#A1A1AA' },
      { club: 'porto' as const, reg: 'CONCELHO DO PORTO', head: 'FC PORTO 63%', desc: 'Domínio claro dos dragões na sua cidade.', accent: '#A1A1AA' },
      { club: 'benfica' as const, reg: 'CONJUNTO DO PAÍS', head: 'BENFICA É REI', desc: 'No agregado nacional, liderança encarnada.', accent: '#E11D48' },
    ];
    cols.forEach((c, idx) => {
      const bx = 240 + idx * 500;
      ctx.font = `700 18px ${MONO_FONT}`;
      ctx.fillStyle = c.accent;
      ctx.fillText(c.reg, bx, 405);
      drawContainedImage(ctx, assets[c.club], bx + 36, 485, 68, 68);
      ctx.font = `800 38px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(c.head, bx + 90, 486);
      ctx.font = `500 22px ${SANS_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(c.desc, bx, 580, 440);
    });
  } else if (cue === 'fans-point') {
    drawPointCard(
      ctx,
      'SEM PRECISAR DE PROLONGAMENTO · PONTO PARA O SL BENFICA',
      'benfica',
      '2',
      '2·0',
      ['porto', 'sporting'],
      'SLB 2  ·  FCP 2  ·  SCP 0',
      '#B91C3C',
      elapsed,
      assets
    );

    // ==================== 6. FORMAÇÃO ====================
  } else if (cue === 'acad-intro') {
    drawSectionTag(ctx, 'CRITÉRIO 05 · O ÚLTIMO PONTO', 960, 340);
    ctx.textAlign = 'center';
    ctx.font = `800 118px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('A FORMAÇÃO', 960, 465);
    ctx.font = `700 38px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('NÃO QUEM COMPRA MELHOR: QUEM FORMA.', 960, 575);
  } else if (cue === 'acad-ballondor') {
    drawArenaCrown(ctx, 435, 255, 1.0);
    drawContainedImage(ctx, assets.sporting, 505, 255, 68, 68);
    ctx.textAlign = 'left';
    ctx.font = `800 60px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('ACADEMIA SPORTING · 6 BOLAS DE OURO', 565, 258);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(260, 340);
    ctx.lineTo(1660, 340);
    ctx.moveTo(260, 620);
    ctx.lineTo(1660, 620);
    ctx.moveTo(960, 340);
    ctx.lineTo(960, 620);
    ctx.stroke();

    ctx.font = `800 50px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('LUÍS FIGO', 300, 445);
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('BOLA DE OURO · 2000', 300, 495);
    drawBallonDor(ctx, 745, 470, 1.7);
    ctx.font = `800 84px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('1×', 810, 475);

    ctx.font = `800 50px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('CRISTIANO RONALDO', 1005, 445);
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('2008 · 2013 · 2014 · 2016 · 2017', 1005, 495);
    drawBallonDor(ctx, 1465, 470, 1.7);
    ctx.font = `800 84px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('5×', 1530, 475);

    ctx.textAlign = 'center';
    ctx.font = `700 32px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('NENHUM OUTRO CLUBE PORTUGUÊS SE APROXIMA DISTO.', 960, 700);
  } else if (cue === 'acad-euro2016') {
    ctx.textAlign = 'left';
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('FINAL DO EURO 2016 · SAINT-DENIS', 210, 225);
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SELEÇÃO PORTUGUESA', 210, 280);

    ctx.textAlign = 'right';
    ctx.font = `800 36px ${MONO_FONT}`;
    ctx.fillStyle = '#34D399';
    ctx.fillText('10 DE 14 ALCOCHETE', 1710, 275);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 325);
    ctx.lineTo(1710, 325);
    ctx.stroke();

    const cw = 202;
    const ch = 150;
    const gap = 14;
    EURO_2016_PLAYERS.forEach((pl, idx) => {
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      const x = 210 + col * (cw + gap);
      const y = 365 + row * (ch + gap);
      ctx.fillStyle = pl.sporting ? 'rgba(6, 78, 59, 0.5)' : '#09090B';
      ctx.strokeStyle = pl.sporting ? 'rgba(52, 211, 153, 0.8)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeRect(x, y, cw, ch);

      ctx.textAlign = 'center';
      ctx.font = `700 22px ${DISPLAY_FONT}`;
      ctx.fillStyle = pl.sporting ? '#FFFFFF' : '#52525B';
      ctx.fillText(pl.name.toUpperCase(), x + cw / 2, y + 60, cw - 16);
      ctx.font = `600 14px ${MONO_FONT}`;
      ctx.fillStyle = pl.sporting ? '#6EE7B7' : '#3F3F46';
      ctx.fillText(pl.sporting ? 'SPORTING' : '—', x + cw / 2, y + 104);
    });
  } else if (cue === 'acad-seixal') {
    drawContainedImage(ctx, assets.benfica, 248, 250, 68, 68);
    ctx.textAlign = 'left';
    ctx.font = `800 54px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SEIXAL · ACADEMIA DE ELITE EUROPEIA', 305, 252);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 310);
    ctx.lineTo(1710, 310);
    ctx.moveTo(210, 520);
    ctx.lineTo(1710, 520);
    ctx.stroke();

    ['BERNARDO SILVA', 'RÚBEN DIAS', 'JOÃO FÉLIX', 'JOÃO NEVES'].forEach((name, i) => {
      const cx = 397 + i * 375;
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(210 + i * 375, 310);
        ctx.lineTo(210 + i * 375, 520);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.font = `800 38px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(name, cx, 395);
      ctx.font = `700 18px ${MONO_FONT}`;
      ctx.fillStyle = '#E11D48';
      ctx.fillText('SEIXAL', cx, 448);
    });

    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(210, 575, 1500, 128);
    ctx.strokeRect(210, 575, 1500, 128);
    drawBallonDor(ctx, 272, 640, 1.5);
    ctx.textAlign = 'left';
    ctx.font = `800 34px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('EUSÉBIO · BOLA DE OURO 1965', 325, 620);
    ctx.font = `500 22px ${SANS_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('Chegou do Sporting de Lourenço Marques — essa parte talvez se lembre mais baixinho.', 325, 666);
  } else if (cue === 'acad-porto') {
    drawContainedImage(ctx, assets.porto, 770, 285, 68, 68);
    ctx.textAlign = 'left';
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('OLIVAL · FC PORTO', 825, 288);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(460, 360);
    ctx.lineTo(1460, 360);
    ctx.moveTo(460, 580);
    ctx.lineTo(1460, 580);
    ctx.moveTo(960, 360);
    ctx.lineTo(960, 580);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 48px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('VITINHA', 710, 445);
    ctx.fillText('DIOGO COSTA', 1210, 445);
    ctx.font = `600 18px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('FORMAÇÃO FC PORTO', 710, 500);
    ctx.fillText('FORMAÇÃO FC PORTO', 1210, 500);

    ctx.font = `700 36px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('NO CONJUNTO DA HISTÓRIA, ESTE PONTO TEM DONO.', 960, 660);
  } else if (cue === 'acad-point') {
    drawPointCard(
      ctx,
      'CRITÉRIO 05 · O SPORTING MARCA',
      'sporting',
      '1',
      '2·2',
      ['benfica', 'porto'],
      'SLB 2  ·  FCP 2  ·  SCP 1',
      '#16A34A',
      elapsed,
      assets
    );

    // ==================== 7. DESEMPATE ====================
  } else if (cue === 'ver-tie') {
    drawSectionTag(ctx, 'EMPATE NO FINAL DOS 5 CRITÉRIOS', 960, 235, true);
    drawCornerBrackets(ctx, 410, 330, 820, 240, 'white', 22);

    drawContainedImage(ctx, assets.benfica, 520, 450, 115, 115);
    ctx.textAlign = 'center';
    ctx.font = `800 106px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('2', 665, 455);

    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(745, 385, 2, 130);
    ctx.font = `800 42px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('VS', 820, 452);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(893, 385, 2, 130);

    ctx.font = `800 106px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('2', 975, 455);
    drawContainedImage(ctx, assets.porto, 1120, 450, 115, 115);

    ctx.save();
    ctx.globalAlpha = 0.42;
    drawContainedImage(ctx, assets.sporting, 1380, 450, 80, 80, true);
    ctx.font = `700 44px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('1', 1465, 452);
    ctx.restore();

    ctx.font = `800 52px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('DESEMPATE: TOTAL DE TÍTULOS OFICIAIS', 960, 675);
  } else if (cue === 'ver-totals' || cue === 'ver-ahead') {
    ctx.textAlign = 'left';
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('PALMARÉS GLOBAL · DESEMPATE', 210, 215);
    ctx.font = `800 58px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TOTAL DE TÍTULOS OFICIAIS', 210, 265);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 315);
    ctx.lineTo(1710, 315);
    ctx.moveTo(210, 725);
    ctx.lineTo(1710, 725);
    ctx.moveTo(710, 315);
    ctx.lineTo(710, 725);
    ctx.moveTo(1210, 315);
    ctx.lineTo(1210, 725);
    ctx.stroke();

    const p = easeOutCubic(Math.min(1, elapsed / 0.85));
    // Porto
    drawCornerBrackets(ctx, 385, 345, 150, 145, 'white', 16);
    drawArenaCrown(ctx, 460, 376, 1.0);
    drawContainedImage(ctx, assets.porto, 460, 440, 86, 86);
    ctx.textAlign = 'center';
    ctx.font = `800 34px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('FC PORTO', 460, 520);
    ctx.font = `800 112px ${MONO_FONT}`;
    ctx.fillText(String(Math.round(88 * p)), 460, 620);
    ctx.font = `700 18px ${MONO_FONT}`;
    ctx.fillStyle = '#E11D48';
    ctx.fillText('1.º LUGAR OFICIAL', 460, 695);

    // Benfica
    ctx.save();
    if (cue === 'ver-ahead') ctx.globalAlpha = 0.55;
    drawContainedImage(ctx, assets.benfica, 960, 420, 86, 86);
    ctx.font = `800 34px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SL BENFICA', 960, 520);
    ctx.font = `800 98px ${MONO_FONT}`;
    ctx.fillText(`${Math.round(86 * p)}`, 925, 620);
    ctx.font = `600 22px ${MONO_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('ou 87*', 1040, 636);
    ctx.font = `500 18px ${SANS_FONT}`;
    ctx.fillStyle = '#71717A';
    ctx.fillText('*Supertaça 1980 (oficiosa)', 960, 695);
    ctx.restore();

    // Sporting
    ctx.save();
    ctx.globalAlpha = 0.4;
    drawContainedImage(ctx, assets.sporting, 1460, 425, 76, 76, true);
    ctx.font = `800 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('SPORTING CP', 1460, 520);
    ctx.font = `800 82px ${MONO_FONT}`;
    ctx.fillText(String(Math.round(57 * p)), 1460, 620);
    ctx.font = `500 18px ${SANS_FONT}`;
    ctx.fillStyle = '#71717A';
    ctx.fillText('Títulos Oficiais', 1460, 695);
    ctx.restore();
  } else if (cue === 'ver-winner') {
    drawSectionTag(ctx, 'VEREDICTO · 5 CRITÉRIOS + DESEMPATE', 960, 215, true);
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(380, 275, 1160, 415);
    drawCornerBrackets(ctx, 380, 275, 1160, 415, 'white', 24);
    drawArenaCrown(ctx, 960, 325, 1.45);
    drawContainedImage(ctx, assets.porto, 960, 435, 155, 155);
    ctx.textAlign = 'center';
    ctx.font = `800 96px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('FUTEBOL CLUBE DO PORTO', 960, 585);
    ctx.font = `700 28px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('P O N T O   F I N A L .', 960, 646);

    ctx.font = `600 24px ${MONO_FONT}`;
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('Europa e Mundo (7)   ·   Últimos 30 Anos (16)   ·   Total de Troféus (88)', 960, 755);
  } else if (cue === 'ver-nuance' || cue === 'ver-margin') {
    ctx.textAlign = 'center';
    ctx.font = `800 62px ${DISPLAY_FONT}`;
    ctx.fillStyle = cue === 'ver-margin' ? '#E11D48' : '#FFFFFF';
    ctx.fillText(
      cue === 'ver-margin' ? 'MARGEM CURTA: APENAS 2 TROFÉUS' : 'CADA GRANDE TEM O SEU ARGUMENTO',
      960,
      270
    );

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 345);
    ctx.lineTo(1710, 345);
    ctx.moveTo(210, 680);
    ctx.lineTo(1710, 680);
    ctx.moveTo(710, 345);
    ctx.lineTo(710, 680);
    ctx.moveTo(1210, 345);
    ctx.lineTo(1210, 680);
    ctx.stroke();

    const cards = [
      { club: 'porto' as const, t: 'MAIOR PALMARÉS', d1: '88 troféus oficiais, domínio europeu', d2: 'e hegemonia nos últimos 30 anos.' },
      { club: 'benfica' as const, t: 'MAIOR EM GENTE', d1: '321 mil sócios, 46% do país,', d2: '59 mil na Luz e 38 campeonatos.' },
      { club: 'sporting' as const, t: 'MAIOR FORMAÇÃO', d1: 'Figo, Ronaldo (6 Bolas de Ouro)', d2: 'e 10 de 14 campeões europeus em 2016.' },
    ];
    cards.forEach((c, idx) => {
      const bx = 240 + idx * 500;
      drawContainedImage(ctx, assets[c.club], bx + 32, 435, 58, 58);
      ctx.textAlign = 'left';
      ctx.font = `800 36px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(c.t, bx + 78, 436);
      ctx.font = `500 22px ${SANS_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(c.d1, bx, 520, 440);
      ctx.fillText(c.d2, bx, 558, 440);
    });

    // ==================== 8. OUTRO ====================
  } else if (cue === 'outro-comments') {
    drawSectionTag(ctx, 'A TUA VEZ NA ARENA', 960, 330);
    ctx.textAlign = 'center';
    ctx.font = `800 88px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('QUAL É O CRITÉRIO QUE FALTOU?', 960, 455);
    ctx.font = `700 36px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('TRAZ NÚMEROS. «PORQUE SIM» NÃO CONTA.', 960, 560);
  } else if (cue === 'outro-friends') {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.moveTo(210, 290);
    ctx.lineTo(1710, 290);
    ctx.moveTo(210, 690);
    ctx.lineTo(1710, 690);
    ctx.moveTo(710, 290);
    ctx.lineTo(710, 690);
    ctx.moveTo(1210, 290);
    ctx.lineTo(1210, 690);
    ctx.stroke();

    const friends = [
      { club: 'benfica' as const, title: 'AMIGO BENFIQUISTA', text: 'Envia-lhe isto com carinho.' },
      { club: 'porto' as const, title: 'AMIGO PORTISTA', text: 'Não precisas: já está a partilhar.' },
      { club: 'sporting' as const, title: 'AMIGO SPORTINGUISTA', text: 'Diz-lhe que ganhou a formação.' },
    ];
    friends.forEach((f, idx) => {
      const cx = 460 + idx * 500;
      drawContainedImage(ctx, assets[f.club], cx, 405, 84, 84);
      ctx.textAlign = 'center';
      ctx.font = `800 36px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(f.title, cx, 515);
      ctx.font = `500 22px ${SANS_FONT}`;
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText(f.text, cx, 575, 420);
    });
  } else if (cue === 'outro-subscribe') {
    drawArenaDebateLogo(ctx, 960, 315, 1.35, true);
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(360, 445, 1200, 155);
    drawCornerBrackets(ctx, 360, 445, 1200, 155, 'crimson', 24);
    ctx.textAlign = 'center';
    ctx.font = `800 84px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SUBSCREVE O CANAL · ATÉ À PRÓXIMA', 960, 522);
  }

  ctx.restore();
}

async function pickMp4Codecs(width: number, height: number, fps: number) {
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    return null;
  }
  const avcCandidates = [
    'avc1.640032',
    'avc1.4d0032',
    'avc1.64002a',
    'avc1.4d002a',
    'avc1.42002a',
    'avc1.42001f',
  ];
  const is60 = fps >= 50;
  const bitrate = width >= 1920 ? (is60 ? 9_000_000 : 6_000_000) : is60 ? 5_500_000 : 3_500_000;

  let videoCodec: string | null = null;
  for (const codec of avcCandidates) {
    try {
      const sup = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (sup.supported) {
        videoCodec = codec;
        break;
      }
    } catch {
      // Try next codec
    }
  }
  if (!videoCodec) return null;

  try {
    const aSup = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 192_000,
    });
    if (!aSup.supported) return null;
  } catch {
    return null;
  }

  return { videoCodec, bitrate };
}

async function pickWebmCodecs(width: number, height: number, fps: number) {
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    return null;
  }
  const candidates = [
    { webCodecs: 'vp09.00.41.08', muxer: 'V_VP9' },
    { webCodecs: 'vp09.00.10.08', muxer: 'V_VP9' },
    { webCodecs: 'vp8', muxer: 'V_VP8' },
  ];
  const is60 = fps >= 50;
  const bitrate = width >= 1920 ? (is60 ? 8_500_000 : 5_500_000) : is60 ? 5_000_000 : 3_200_000;

  let chosen: { webCodecs: string; muxer: string } | null = null;
  for (const c of candidates) {
    try {
      const sup = await VideoEncoder.isConfigSupported({
        codec: c.webCodecs,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (sup.supported) {
        chosen = c;
        break;
      }
    } catch {
      // Try next
    }
  }
  if (!chosen) return null;

  try {
    const aSup = await AudioEncoder.isConfigSupported({
      codec: 'opus',
      sampleRate: 48000,
      numberOfChannels: 2,
      bitrate: 192_000,
    });
    if (!aSup.supported) return null;
  } catch {
    return null;
  }

  return { ...chosen, bitrate };
}

async function encodeAudioBufferWithEncoder(
  audioEncoder: AudioEncoder,
  mixedAudio: MixedStereoPcm,
  signal?: AbortSignal,
  onProgress?: (ratio: number) => void
) {
  const sampleRate = mixedAudio.sampleRate;
  const totalFrames = mixedAudio.length;
  const chunkFrames = 2048;

  const ch0 = mixedAudio.left;
  const ch1 = mixedAudio.right;
  const yieldEveryChunks = 512;
  let chunkIndex = 0;

  for (let offset = 0; offset < totalFrames; offset += chunkFrames) {
    if (signal?.aborted) {
      throw new DOMException('Exportação cancelada', 'AbortError');
    }
    const count = Math.min(chunkFrames, totalFrames - offset);
    const planar = new Float32Array(count * 2);
    planar.set(ch0.subarray(offset, offset + count), 0);
    planar.set(ch1.subarray(offset, offset + count), count);

    const timestampUs = Math.round((offset / sampleRate) * 1_000_000);
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfFrames: count,
      numberOfChannels: 2,
      timestamp: timestampUs,
      data: planar,
    });
    audioEncoder.encode(audioData);
    audioData.close();

    chunkIndex++;
    if (chunkIndex % yieldEveryChunks === 0) {
      onProgress?.(Math.min(1, (offset + count) / totalFrames));
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}

export async function exportVideo16x9(opts: ExportVideoOptions): Promise<ExportVideoResult> {
  const width = opts.resolution === '1080p' ? 1920 : 1280;
  const height = opts.resolution === '1080p' ? 1080 : 720;
  const fps = opts.fps ?? 30;
  const duration = Math.max(0.5, opts.endTime - opts.startTime);

  const checkAbort = () => {
    if (opts.signal?.aborted) {
      throw new DOMException('Exportação cancelada pelo utilizador.', 'AbortError');
    }
  };

  checkAbort();

  // Wait for fonts & load official crest/logo SVGs
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }
  const assets = await loadLogoAssets();
  checkAbort();

  // 1. Offline audio render (narration + adaptive documentary music + SFX)
  opts.onProgress?.({
    phase: 'audio',
    progress: 0.01,
    currentSeconds: 0,
    totalSeconds: duration,
    etaSeconds: null,
    formatLabel: 'A preparar áudio...',
  });

  const mixedAudio = await renderOfflineAudioMix({
    narrationUrl: opts.narrationUrl,
    startTime: opts.startTime,
    endTime: opts.endTime,
    includeNarration: opts.includeNarration,
    includeMusic: opts.includeMusic,
    musicVolume: opts.musicVolume,
    sampleRate: 48000,
    signal: opts.signal,
    onProgress: (ratio, label) => {
      opts.onProgress?.({
        phase: 'audio',
        progress: 0.01 + ratio * 0.06,
        currentSeconds: 0,
        totalSeconds: duration,
        etaSeconds: null,
        formatLabel: label,
      });
    },
  });
  checkAbort();

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Não foi possível inicializar o contexto de renderização 2D.');
  }

  // Probe MP4 (H.264 + AAC) first, then WebM (VP9/VP8 + Opus)
  const mp4Config = await pickMp4Codecs(width, height, fps);
  const webmConfig = mp4Config ? null : await pickWebmCodecs(width, height, fps);

  if (mp4Config || webmConfig) {
    const isMp4 = Boolean(mp4Config);
    const formatLabel = isMp4
      ? `MP4 16:9 (${opts.resolution} · ${fps} fps)`
      : `WebM 16:9 (${opts.resolution} · ${fps} fps)`;

    const mp4Target = isMp4 ? new Mp4ArrayBufferTarget() : null;
    const webmTarget = !isMp4 ? new WebmArrayBufferTarget() : null;

    const mp4Muxer =
      isMp4 && mp4Target
        ? new Mp4Muxer({
            target: mp4Target,
            video: { codec: 'avc', width, height, frameRate: fps },
            audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 },
            fastStart: 'in-memory',
          })
        : null;

    const webmMuxer =
      !isMp4 && webmTarget && webmConfig
        ? new WebmMuxer({
            target: webmTarget,
            video: { codec: webmConfig.muxer, width, height, frameRate: fps },
            audio: { codec: 'A_OPUS', numberOfChannels: 2, sampleRate: 48000 },
          })
        : null;

    let encoderError: Error | null = null;

    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (mp4Muxer) mp4Muxer.addVideoChunk(chunk, meta);
        else if (webmMuxer) webmMuxer.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });

    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        if (mp4Muxer) mp4Muxer.addAudioChunk(chunk, meta);
        else if (webmMuxer) webmMuxer.addAudioChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });

    if (isMp4 && mp4Config) {
      videoEncoder.configure({
        codec: mp4Config.videoCodec,
        width,
        height,
        bitrate: mp4Config.bitrate,
        framerate: fps,
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 192_000,
      });
    } else if (webmConfig) {
      videoEncoder.configure({
        codec: webmConfig.webCodecs,
        width,
        height,
        bitrate: webmConfig.bitrate,
        framerate: fps,
      });
      audioEncoder.configure({
        codec: 'opus',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 192_000,
      });
    }

    // Encode full audio mix asynchronously with progress
    opts.onProgress?.({
      phase: 'audio',
      progress: 0.075,
      currentSeconds: 0,
      totalSeconds: duration,
      etaSeconds: null,
      formatLabel: 'A codificar áudio...',
    });
    await encodeAudioBufferWithEncoder(audioEncoder, mixedAudio, opts.signal, (r) => {
      opts.onProgress?.({
        phase: 'audio',
        progress: 0.075 + r * 0.025,
        currentSeconds: 0,
        totalSeconds: duration,
        etaSeconds: null,
        formatLabel: 'A codificar áudio...',
      });
    });

    // Encode frames faster-than-realtime with drift-free timestamps
    const totalFrames = Math.max(1, Math.ceil(duration * fps));
    const progressInterval = Math.max(15, Math.round(fps / 2));
    const renderStartWall = performance.now();

    for (let f = 0; f < totalFrames; f++) {
      checkAbort();
      if (encoderError) throw encoderError;

      while (videoEncoder.encodeQueueSize > 6) {
        await new Promise((r) => setTimeout(r, 4));
        checkAbort();
        if (encoderError) throw encoderError;
      }

      const localSeconds = f / fps;
      const absTime = Math.min(opts.endTime, opts.startTime + localSeconds);

      renderVideoFrame(ctx, width, height, absTime, assets, opts.includeSubtitles);

      const timestampUs = Math.round((f * 1_000_000) / fps);
      const nextTimestampUs = Math.round(((f + 1) * 1_000_000) / fps);
      const frame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: Math.max(1, nextTimestampUs - timestampUs),
      });
      videoEncoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
      frame.close();

      if (f % progressInterval === 0 || f === totalFrames - 1) {
        const ratio = (f + 1) / totalFrames;
        const elapsedWall = (performance.now() - renderStartWall) / 1000;
        const eta = ratio > 0.02 ? (elapsedWall / ratio) * (1 - ratio) : null;
        opts.onProgress?.({
          phase: 'video',
          progress: 0.1 + ratio * 0.86,
          currentSeconds: localSeconds,
          totalSeconds: duration,
          etaSeconds: eta,
          formatLabel,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    opts.onProgress?.({
      phase: 'muxing',
      progress: 0.97,
      currentSeconds: duration,
      totalSeconds: duration,
      etaSeconds: 0,
      formatLabel,
    });

    await videoEncoder.flush();
    await audioEncoder.flush();
    if (encoderError) throw encoderError;
    videoEncoder.close();
    audioEncoder.close();

    if (mp4Muxer && mp4Target) {
      mp4Muxer.finalize();
      const blob = new Blob([mp4Target.buffer], { type: 'video/mp4' });
      return {
        blob,
        mimeType: 'video/mp4',
        extension: 'mp4',
        filename: `ArenaDebate_Maior_Clube_Portugal_16x9_${opts.resolution}_${fps}fps.mp4`,
        width,
        height,
        fps,
      };
    }

    if (webmMuxer && webmTarget) {
      webmMuxer.finalize();
      const blob = new Blob([webmTarget.buffer], { type: 'video/webm' });
      return {
        blob,
        mimeType: 'video/webm',
        extension: 'webm',
        filename: `ArenaDebate_Maior_Clube_Portugal_16x9_${opts.resolution}_${fps}fps.webm`,
        width,
        height,
        fps,
      };
    }
  }

  // Fallback: MediaRecorder real-time capture if WebCodecs is unavailable
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const playCtx = new AudioCtx({ sampleRate: 48000 });
  const fallbackBuffer = playCtx.createBuffer(2, mixedAudio.length, mixedAudio.sampleRate);
  fallbackBuffer.getChannelData(0).set(mixedAudio.left);
  fallbackBuffer.getChannelData(1).set(mixedAudio.right);
  const dest = playCtx.createMediaStreamDestination();
  const bufSrc = playCtx.createBufferSource();
  bufSrc.buffer = fallbackBuffer;
  bufSrc.connect(dest);

  const stream = canvas.captureStream(fps);
  dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: width >= 1920 ? 5_000_000 : 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Falha ao gravar o vídeo no navegador.'));
  });

  recorder.start(250);
  bufSrc.start(0);
  const startWall = performance.now();

  while (true) {
    if (opts.signal?.aborted) {
      recorder.stop();
      bufSrc.stop();
      await playCtx.close();
      throw new DOMException('Exportação cancelada pelo utilizador.', 'AbortError');
    }
    const elapsedSec = (performance.now() - startWall) / 1000;
    if (elapsedSec >= duration) break;
    renderVideoFrame(ctx, width, height, opts.startTime + elapsedSec, assets, opts.includeSubtitles);
    opts.onProgress?.({
      phase: 'video',
      progress: 0.05 + (elapsedSec / duration) * 0.92,
      currentSeconds: elapsedSec,
      totalSeconds: duration,
      etaSeconds: Math.max(0, duration - elapsedSec),
      formatLabel: `WebM 16:9 (${opts.resolution} · ${fps} fps)`,
    });
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  bufSrc.stop();
  const finalBlob = await stopped;
  await playCtx.close();

  return {
    blob: finalBlob,
    mimeType,
    extension: 'webm',
    filename: `ArenaDebate_Maior_Clube_Portugal_16x9_${opts.resolution}_${fps}fps.webm`,
    width,
    height,
    fps,
  };
}

export function getBeatCount() {
  return SCRIPT_BEATS.length;
}
