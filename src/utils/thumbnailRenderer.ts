export type ThumbnailPresetId = 'quem-maior' | 'so-um' | 'resposta-doer';
export type ThumbnailFormat = 'png' | 'jpeg';

export interface ThumbnailConfig {
  preset: ThumbnailPresetId;
  headline: string;
  showCriteriaBadge: boolean;
  showChannelTag: boolean;
}

export const THUMBNAIL_PRESETS: Record<
  ThumbnailPresetId,
  {
    id: ThumbnailPresetId;
    name: string;
    subtitle: string;
    defaultHeadline: string;
  }
> = {
  'quem-maior': {
    id: 'quem-maior',
    name: 'Quem é o Maior?',
    subtitle: '3 painéis verticais · Vermelho, Azul e Verde',
    defaultHeadline: 'QUEM É O MAIOR?',
  },
  'so-um': {
    id: 'so-um',
    name: 'Só Um É Maior',
    subtitle: 'Cortes diagonais dinâmicos · Alto contraste',
    defaultHeadline: 'SÓ UM É MAIOR',
  },
  'resposta-doer': {
    id: 'resposta-doer',
    name: 'A Resposta Vai Doer',
    subtitle: 'Feixes de estádio · Gancho de curiosidade',
    defaultHeadline: 'A RESPOSTA VAI DOER',
  },
};

type ClubLogoKey = 'benfica' | 'porto' | 'sporting';

const LOGO_PATHS: Record<ClubLogoKey, string> = {
  benfica: '/assets/logos/benfica.svg',
  porto: '/assets/logos/porto.svg',
  sporting: '/assets/logos/sporting.svg',
};

export type ThumbnailAssets = Record<ClubLogoKey, HTMLImageElement | null>;

const DISPLAY_FONT = '"Barlow Condensed", system-ui, sans-serif';

let cachedAssets: ThumbnailAssets | null = null;

export async function loadThumbnailAssets(): Promise<ThumbnailAssets> {
  if (cachedAssets) return cachedAssets;

  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const entries = await Promise.all(
    (Object.keys(LOGO_PATHS) as ClubLogoKey[]).map(async (key) => {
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

  cachedAssets = Object.fromEntries(entries) as ThumbnailAssets;
  return cachedAssets;
}

function createWhiteSilhouetteCanvas(
  img: HTMLImageElement,
  w: number,
  h: number
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.ceil(w);
  off.height = Math.ceil(h);
  const octx = off.getContext('2d');
  if (octx) {
    octx.drawImage(img, 0, 0, off.width, off.height);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#FFFFFF';
    octx.fillRect(0, 0, off.width, off.height);
  }
  return off;
}

/**
 * Draws an enlarged equal-weight club crest with a crisp white sticker contour
 * + soft drop shadow so dark crests (like Sporting's SCP) stay razor-sharp on colored panels.
 */
function drawEqualCrest(
  ctx: CanvasRenderingContext2D,
  key: ClubLogoKey,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  maxBox: number
) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;

  // Give slightly taller shields (Sporting) balanced visual mass against wider eagles/shields
  const targetBox = key === 'sporting' ? maxBox * 0.96 : maxBox;
  const ratio = Math.min(targetBox / img.naturalWidth, targetBox / img.naturalHeight);
  const w = img.naturalWidth * ratio;
  const h = img.naturalHeight * ratio;
  const dx = cx - w / 2;
  const dy = cy - h / 2;

  // 1. Crisp white contour outline following the exact SVG silhouette
  const outlineRadius = key === 'sporting' ? 4.5 : 3.2;
  const whiteMask = createWhiteSilhouetteCanvas(img, w, h);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;

  const offsets = [
    [-outlineRadius, 0],
    [outlineRadius, 0],
    [0, -outlineRadius],
    [0, outlineRadius],
    [-outlineRadius * 0.72, -outlineRadius * 0.72],
    [outlineRadius * 0.72, -outlineRadius * 0.72],
    [-outlineRadius * 0.72, outlineRadius * 0.72],
    [outlineRadius * 0.72, outlineRadius * 0.72],
  ];
  for (const [ox, oy] of offsets) {
    ctx.drawImage(whiteMask, dx + ox, dy + oy, w, h);
  }
  ctx.restore();

  // 2. Actual full-color official crest (slightly brightened on Sporting for crisp SCP readability)
  ctx.save();
  if (key === 'sporting') {
    ctx.filter = 'brightness(1.12) contrast(1.08)';
  }
  ctx.drawImage(img, dx, dy, w, h);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCriteriaStamp(ctx: CanvasRenderingContext2D, canvasWidth: number) {
  const label = '5 CRITÉRIOS';
  ctx.save();
  ctx.font = `800 30px ${DISPLAY_FONT}`;
  const textW = ctx.measureText(label).width;
  const padX = 24;
  const w = textW + padX * 2 + 10;
  const h = 48;
  const x = canvasWidth / 2 - w / 2;
  const y = 20;

  drawRoundedRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Crimson accent bar inside stamp
  ctx.fillStyle = '#E11D48';
  ctx.fillRect(x + 12, y + 11, 5, h - 22);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 26, y + h / 2 + 2);
  ctx.restore();
}

function drawHeadlineBillboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  rawHeadline: string,
  centerY = 142
) {
  const headline = (rawHeadline.trim() || 'QUEM É O MAIOR?').toUpperCase();

  let fontSize = 112;
  ctx.font = `900 ${fontSize}px ${DISPLAY_FONT}`;
  while (ctx.measureText(headline).width > w - 110 && fontSize > 58) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px ${DISPLAY_FONT}`;
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(headline, w / 2, centerY);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(headline, w / 2, centerY);
  ctx.restore();
}

function drawBottomLeftChannelMark(ctx: CanvasRenderingContext2D, h: number) {
  // Positioned bottom-left so bottom-right stays 100% free for the YouTube duration timestamp
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = `800 18px ${DISPLAY_FONT}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  ctx.fillText('ARENADEBATE', 28, h - 22);
  ctx.restore();
}

const CLUB_PANELS: Array<{
  key: ClubLogoKey;
  topColor: string;
  midColor: string;
  bottomColor: string;
  glowColor: string;
}> = [
  {
    key: 'benfica',
    topColor: '#7F1D1D',
    midColor: '#DC2626',
    bottomColor: '#450A0A',
    glowColor: 'rgba(254, 202, 202, 0.36)',
  },
  {
    key: 'porto',
    topColor: '#1E3A8A',
    midColor: '#2563EB',
    bottomColor: '#0B1A44',
    glowColor: 'rgba(191, 219, 254, 0.36)',
  },
  {
    key: 'sporting',
    topColor: '#15803D',
    midColor: '#22C55E',
    bottomColor: '#064E3B',
    glowColor: 'rgba(220, 252, 231, 0.56)',
  },
];

export function renderThumbnailToCanvas(
  canvas: HTMLCanvasElement,
  assets: ThumbnailAssets,
  config: ThumbnailConfig
) {
  const w = 1280;
  const h = 720;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, w, h);

  const colW = w / 3;
  const crestBoxSize = 330; // ~38% larger crests so they dominate the frame
  const crestCenterY = 462;
  const headlineY = config.showCriteriaBadge ? 142 : 118;

  if (config.preset === 'quem-maior') {
    // 1. Three equal vertical color bands (Red / Blue / Green)
    CLUB_PANELS.forEach((panel, idx) => {
      const x = idx * colW;

      const grad = ctx.createLinearGradient(x, 0, x, h);
      grad.addColorStop(0, '#09090B');
      grad.addColorStop(0.24, panel.topColor);
      grad.addColorStop(0.62, panel.midColor);
      grad.addColorStop(1, panel.bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, colW + 1, h);

      const cx = x + colW / 2;
      const halo = ctx.createRadialGradient(cx, crestCenterY, 24, cx, crestCenterY, 265);
      halo.addColorStop(0, panel.glowColor);
      halo.addColorStop(0.55, 'rgba(255,255,255,0.1)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x, 180, colW + 1, h - 180);
    });

    // Crisp vertical separators
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.lineWidth = 6;
    [colW, colW * 2].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx, 200);
      ctx.lineTo(sx, h);
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    [colW, colW * 2].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx, 200);
      ctx.lineTo(sx, h);
      ctx.stroke();
    });
    ctx.restore();

    // Top dark scrim for billboard headline legibility
    const topScrim = ctx.createLinearGradient(0, 0, 0, 235);
    topScrim.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
    topScrim.addColorStop(0.7, 'rgba(0, 0, 0, 0.72)');
    topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, 235);

    CLUB_PANELS.forEach((panel, idx) => {
      drawEqualCrest(
        ctx,
        panel.key,
        assets[panel.key],
        idx * colW + colW / 2,
        crestCenterY,
        crestBoxSize
      );
    });

    drawHeadlineBillboard(ctx, w, config.headline, headlineY);
  } else if (config.preset === 'so-um') {
    // 2. Dynamic angled tri-color split with equal oversized crests
    const tilt = 64;
    const polygons: Array<[number, number][]> = [
      [
        [0, 0],
        [colW + tilt, 0],
        [colW - tilt, h],
        [0, h],
      ],
      [
        [colW + tilt, 0],
        [colW * 2 + tilt, 0],
        [colW * 2 - tilt, h],
        [colW - tilt, h],
      ],
      [
        [colW * 2 + tilt, 0],
        [w, 0],
        [w, h],
        [colW * 2 - tilt, h],
      ],
    ];

    CLUB_PANELS.forEach((panel, idx) => {
      const poly = polygons[idx];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
      ctx.closePath();
      ctx.clip();

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#09090B');
      grad.addColorStop(0.28, panel.topColor);
      grad.addColorStop(0.65, panel.midColor);
      grad.addColorStop(1, panel.bottomColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cx = idx * colW + colW / 2;
      const halo = ctx.createRadialGradient(cx, crestCenterY, 22, cx, crestCenterY, 265);
      halo.addColorStop(0, panel.glowColor);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    });

    ctx.save();
    [colW, colW * 2].forEach((bx) => {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(bx + tilt, 0);
      ctx.lineTo(bx - tilt, h);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + tilt, 0);
      ctx.lineTo(bx - tilt, h);
      ctx.stroke();
    });
    ctx.restore();

    const topScrim = ctx.createLinearGradient(0, 0, 0, 235);
    topScrim.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
    topScrim.addColorStop(0.7, 'rgba(0, 0, 0, 0.72)');
    topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, 235);

    CLUB_PANELS.forEach((panel, idx) => {
      drawEqualCrest(
        ctx,
        panel.key,
        assets[panel.key],
        idx * colW + colW / 2,
        crestCenterY,
        crestBoxSize - 6
      );
    });

    drawHeadlineBillboard(ctx, w, config.headline, headlineY);
  } else {
    // 3. Stadium beams rising behind oversized equal crests
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, w, h);

    CLUB_PANELS.forEach((panel, idx) => {
      const cx = idx * colW + colW / 2;

      const beam = ctx.createRadialGradient(cx, 580, 28, cx, 470, 355);
      beam.addColorStop(0, panel.midColor);
      beam.addColorStop(0.45, panel.topColor);
      beam.addColorStop(1, 'rgba(7, 7, 9, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(idx * colW - 40, 140, colW + 80, h - 140);

      const core = ctx.createRadialGradient(cx, crestCenterY, 20, cx, crestCenterY, 200);
      core.addColorStop(0, panel.glowColor);
      core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = core;
      ctx.fillRect(idx * colW, 200, colW, 490);

      ctx.fillStyle = panel.midColor;
      ctx.fillRect(idx * colW, h - 10, colW + 1, 10);
    });

    CLUB_PANELS.forEach((panel, idx) => {
      drawEqualCrest(
        ctx,
        panel.key,
        assets[panel.key],
        idx * colW + colW / 2,
        crestCenterY,
        crestBoxSize
      );
    });

    drawHeadlineBillboard(ctx, w, config.headline, headlineY);
  }

  if (config.showCriteriaBadge) {
    drawCriteriaStamp(ctx, w);
  }

  if (config.showChannelTag) {
    drawBottomLeftChannelMark(ctx, h);
  }
}
