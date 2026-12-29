export const TURN_SECONDS = 60;
export const SABOTAGE_COOLDOWN_BUFFER_MS = 2000;

export const INK_COLORS = [
  { id: 'black', label: 'Nero biro', hex: '#1a1714' },
  { id: 'wine', label: 'Rosso vino', hex: '#a61c28' },
  { id: 'blue', label: 'Blu penna', hex: '#1d4ed8' },
  { id: 'amber', label: 'Ambra', hex: '#c26a0a' },
];

export const BRUSH_SIZES = [
  { id: 'thin', label: 'Fine', normWidth: 0.0065, previewPx: 6 },
  { id: 'thick', label: 'Spesso', normWidth: 0.0155, previewPx: 13 },
];

export const SABOTAGES = {
  drunk: {
    id: 'drunk',
    emoji: '🍺',
    name: 'VISTA SBRONZA',
    durationMs: 5000,
    durationSec: 5,
    color: '#d97706',
    short: 'Onde & vista doppia (5s)',
    desc: 'La tela ondeggia e si sdoppia sia sul proiettore che sul telefono del disegnatore!',
  },
  invisible: {
    id: 'invisible',
    emoji: '👻',
    name: 'INCHIOSTRO INVISIBILE',
    durationMs: 4000,
    durationSec: 4,
    color: '#6b2152',
    short: 'Tratti nascosti (4s)',
    desc: 'I nuovi tratti spariscono dal proiettore per 4 secondi, poi compaiono tutti insieme!',
  },
  flip: {
    id: 'flip',
    emoji: '🙃',
    name: 'TAVOLO CAPOVOLTO',
    durationMs: 5000,
    durationSec: 5,
    color: '#c83e2b',
    short: 'Tela a testa in giù (5s)',
    desc: 'Il tovagliolo sul proiettore si ribalta di 180° per 5 secondi!',
  },
};

export const SABOTAGE_LIST = [SABOTAGES.drunk, SABOTAGES.invisible, SABOTAGES.flip];

/**
 * Normalizza un array di tratti letto da Firebase (che può restituire oggetti o null).
 */
export function normalizeStrokes(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : Object.values(raw);
  return arr
    .filter((s) => s && s.pts)
    .map((s) => {
      const ptsArr = Array.isArray(s.pts) ? s.pts : Object.values(s.pts);
      return {
        id: s.id || '',
        c: s.c || '#1a1714',
        w: Number(s.w) || 0.008,
        pts: ptsArr
          .filter((p) => Array.isArray(p) && p.length >= 2)
          .map((p) => [Number(p[0]) || 0, Number(p[1]) || 0]),
      };
    });
}

/**
 * Disegna i tratti normalizzati (0..1) su un canvas HTML preservando proporzioni nitide.
 */
export function renderStrokesToCanvas(canvas, strokes = [], { ghostAlpha = 1 } = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!strokes || strokes.length === 0) return;

  ctx.save();
  ctx.globalAlpha = ghostAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  strokes.forEach((stroke) => {
    const pts = stroke.pts;
    if (!pts || pts.length === 0) return;

    const lineW = Math.max(2, (stroke.w || 0.008) * w);
    ctx.strokeStyle = stroke.c || '#1a1714';
    ctx.fillStyle = stroke.c || '#1a1714';
    ctx.lineWidth = lineW;

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0][0] * w, pts[0][1] * h, lineW / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (let i = 1; i < pts.length - 1; i += 1) {
      const currX = pts[i][0] * w;
      const currY = pts[i][1] * h;
      const nextX = pts[i + 1][0] * w;
      const nextY = pts[i + 1][1] * h;
      const midX = (currX + nextX) / 2;
      const midY = (currY + nextY) / 2;
      ctx.quadraticCurveTo(currX, currY, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0] * w, last[1] * h);
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Genera un disegnino procedurale da bar (boccale di birra + faccina) per simulare una Squadra Manichino.
 */
export function buildDummyDoodleStrokes() {
  return [
    {
      id: 'dummy_1',
      c: '#c26a0a',
      w: 0.0155,
      pts: [
        [0.34, 0.34],
        [0.34, 0.78],
        [0.62, 0.78],
        [0.62, 0.34],
      ],
    },
    {
      id: 'dummy_2',
      c: '#1a1714',
      w: 0.012,
      pts: [
        [0.62, 0.42],
        [0.73, 0.44],
        [0.74, 0.64],
        [0.62, 0.68],
      ],
    },
    {
      id: 'dummy_3',
      c: '#a61c28',
      w: 0.0155,
      pts: [
        [0.31, 0.33],
        [0.37, 0.24],
        [0.45, 0.28],
        [0.52, 0.22],
        [0.6, 0.27],
        [0.65, 0.33],
      ],
    },
    {
      id: 'dummy_4',
      c: '#1d4ed8',
      w: 0.008,
      pts: [
        [0.43, 0.5],
        [0.43, 0.54],
      ],
    },
    {
      id: 'dummy_5',
      c: '#1d4ed8',
      w: 0.008,
      pts: [
        [0.53, 0.5],
        [0.53, 0.54],
      ],
    },
    {
      id: 'dummy_6',
      c: '#1a1714',
      w: 0.009,
      pts: [
        [0.41, 0.62],
        [0.48, 0.68],
        [0.55, 0.61],
      ],
    },
  ];
}
