/** GBC-style journey map — original tiles & Sproutling (no third-party IP). */

export const DEMO = {
  days: 48,
  milestones: [
    { days: 7, label: '1 WK', town: 'Weekgate', tx: 8, ty: 8 },
    { days: 30, label: '1 MO', town: 'Monthton', tx: 14, ty: 6 },
    { days: 90, label: '3 MO', town: 'Quarterport', tx: 20, ty: 8 },
    { days: 365, label: '1 YR', town: 'Yearpeak', tx: 26, ty: 10 },
  ],
  evolution: (days) => {
    if (days < 7) return 'egg';
    if (days < 30) return 'baby';
    if (days < 90) return 'teen';
    return 'adult';
  },
};

const T = 16;
export const MAP_W = 30;
export const MAP_H = 17;

const C = {
  g0: '#6bbf59',
  g1: '#56a746',
  g2: '#4a9940',
  gDark: '#3d7d36',
  tall: '#44883a',
  tallHi: '#62b856',
  flowerP: '#f472b6',
  flowerY: '#facc15',
  path: '#d9b56a',
  pathD: '#a68444',
  pathEdge: '#8b6914',
  water: '#4fc3f7',
  waterD: '#0288d1',
  shore: '#c2e879',
  fence: '#8b5a2b',
  fenceD: '#5c3d1e',
  roof: '#c84c0c',
  roofHi: '#f29a62',
  wall: '#fff1d6',
  wallSh: '#d4a574',
  trim: '#1f3c8c',
  win: '#9be7ff',
  door: '#6b3e1f',
  sign: '#f8b800',
  blk: '#111',
};

/** @type {Set<string>} */
let PATH;
/** @type {Map<string, string>} */
let TERRAIN;

function buildWorld() {
  PATH = new Set();
  TERRAIN = new Map();
  const pathCoords = [
    [2, 12], [3, 12], [4, 12], [5, 12], [6, 12], [7, 12], [8, 12], [9, 12],
    [9, 11], [9, 10], [9, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6], [15, 6], [16, 6], [17, 6], [18, 6], [19, 6], [20, 6], [20, 7],
    [20, 8], [21, 8], [22, 8], [23, 8], [24, 8], [25, 8], [26, 8], [26, 9], [26, 10],
    [27, 10], [28, 10],
  ];
  pathCoords.forEach(([x, y]) => PATH.add(`${x},${y}`));

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const key = `${x},${y}`;
      if (x >= 1 && x <= 5 && y >= 12 && y <= 15) TERRAIN.set(key, 'water');
      else if (PATH.has(key)) TERRAIN.set(key, 'path');
      else if ((x + y * 3) % 11 === 0) TERRAIN.set(key, 'tall');
      else if ((x * 7 + y) % 17 === 0) TERRAIN.set(key, 'flower');
      else TERRAIN.set(key, (x + y) % 2 ? 'grass1' : 'grass0');
    }
  }
  [[11, 4], [12, 4], [21, 3], [22, 3]].forEach((k) => TERRAIN.set(`${k[0]},${k[1]}`, 'grass0'));
}

buildWorld();

const POND = { x: 1, y: 12, w: 5, h: 4 };
const FENCES = [
  [2, 6], [3, 6], [4, 6], [5, 6], [6, 6],
  [6, 5], [6, 4], [6, 3],
  [2, 3], [3, 3], [4, 3], [5, 3],
  [2, 4], [2, 5],
];

export function playerTile(days) {
  const keys = [...PATH].sort();
  const idx = Math.min(keys.length - 1, Math.max(0, Math.floor((days / 70) * keys.length)));
  const [x, y] = keys[idx].split(',').map(Number);
  return { x, y };
}

function tileGrass(ctx, x, y, v) {
  const px = x * T;
  const py = y * T;
  ctx.fillStyle = v === 'grass0' ? C.g0 : v === 'grass1' ? C.g1 : C.g2;
  ctx.fillRect(px, py, T, T);
  ctx.fillStyle = C.gDark;
  ctx.fillRect(px + 3, py + 5, 2, 2);
  ctx.fillRect(px + 11, py + 9, 2, 2);
  ctx.fillRect(px + 7, py + 2, 1, 1);
}

function tileTall(ctx, x, y) {
  tileGrass(ctx, x, y, 'grass1');
  const px = x * T;
  const py = y * T;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? C.tall : C.tallHi;
    ctx.fillRect(px + 4 + i * 2, py + 4, 2, 10);
  }
}

function tileFlower(ctx, x, y) {
  tileGrass(ctx, x, y, 'grass0');
  const px = x * T;
  const py = y * T;
  ctx.fillStyle = (x + y) % 2 ? C.flowerP : C.flowerY;
  ctx.fillRect(px + 6, py + 7, 3, 3);
  ctx.fillStyle = C.gDark;
  ctx.fillRect(px + 7, py + 10, 2, 3);
}

function tilePath(ctx, x, y) {
  const px = x * T;
  const py = y * T;
  const north = PATH.has(`${x},${y - 1}`);
  const south = PATH.has(`${x},${y + 1}`);
  const west = PATH.has(`${x - 1},${y}`);
  const east = PATH.has(`${x + 1},${y}`);
  ctx.fillStyle = C.pathD;
  ctx.fillRect(px, py, T, T);
  ctx.fillStyle = C.path;
  ctx.fillRect(px + 2, py + 2, T - 4, T - 4);
  if (!north) {
    ctx.fillStyle = C.pathEdge;
    ctx.fillRect(px, py, T, 3);
  }
  if (!south) {
    ctx.fillStyle = C.pathEdge;
    ctx.fillRect(px, py + T - 3, T, 3);
  }
  if (!west) {
    ctx.fillStyle = C.pathEdge;
    ctx.fillRect(px, py, 3, T);
  }
  if (!east) {
    ctx.fillStyle = C.pathEdge;
    ctx.fillRect(px + T - 3, py, 3, T);
  }
}

function tileWater(ctx, x, y) {
  const px = x * T;
  const py = y * T;
  const onEdge =
    x === POND.x || y === POND.y || x === POND.x + POND.w - 1 || y === POND.y + POND.h - 1;
  if (onEdge) {
    ctx.fillStyle = C.shore;
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = C.gDark;
    ctx.fillRect(px + 2, py + 10, 4, 2);
    return;
  }
  ctx.fillStyle = C.water;
  ctx.fillRect(px, py, T, T);
  ctx.fillStyle = C.waterD;
  ctx.fillRect(px + 4, py + 5, 3, 2);
  ctx.fillRect(px + 10, py + 9, 2, 1);
}

function drawFence(ctx, tx, ty) {
  const px = tx * T;
  const py = ty * T;
  ctx.fillStyle = C.fenceD;
  ctx.fillRect(px + 2, py + 6, 12, 4);
  ctx.fillStyle = C.fence;
  ctx.fillRect(px + 3, py + 4, 2, 10);
  ctx.fillRect(px + 11, py + 4, 2, 10);
  ctx.fillRect(px + 3, py + 7, 10, 2);
}

function drawTree(ctx, tx, ty, big = false) {
  const px = tx * T;
  const py = ty * T;
  ctx.fillStyle = C.fenceD;
  ctx.fillRect(px + 6, py + 12, 4, 4);
  if (big) {
    ctx.fillStyle = C.gDark;
    ctx.fillRect(px + 1, py + 2, 14, 12);
    ctx.fillStyle = C.tallHi;
    ctx.fillRect(px + 3, py + 4, 10, 8);
    ctx.fillStyle = C.g1;
    ctx.fillRect(px + 5, py + 3, 6, 4);
  } else {
    ctx.fillStyle = C.gDark;
    ctx.fillRect(px + 3, py + 4, 10, 9);
    ctx.fillStyle = C.tallHi;
    ctx.fillRect(px + 5, py + 5, 6, 6);
  }
  ctx.strokeStyle = C.blk;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
}

function drawHouse(ctx, tx, ty, w, h, roofColor = C.roof) {
  const px = tx * T;
  const py = ty * T;
  const bw = w * T;
  const bh = h * T;
  ctx.fillStyle = roofColor;
  ctx.fillRect(px - 2, py, bw + 4, 12);
  ctx.fillStyle = C.roofHi;
  ctx.fillRect(px + 2, py + 2, bw - 2, 5);
  ctx.fillStyle = C.wall;
  ctx.fillRect(px, py + 10, bw, bh - 10);
  ctx.fillStyle = C.wallSh;
  ctx.fillRect(px + bw - 4, py + 12, 4, bh - 14);
  ctx.fillStyle = C.win;
  ctx.fillRect(px + 6, py + 14, 6, 5);
  ctx.fillRect(px + bw - 14, py + 14, 6, 5);
  ctx.fillStyle = C.door;
  ctx.fillRect(px + Math.floor(w / 2) * T - 5, py + bh - 14, 10, 12);
  ctx.strokeStyle = C.blk;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 10.5, bw - 1, bh - 11);
}

function drawInn(ctx) {
  drawHouse(ctx, 2, 2, 5, 4, '#b91c1c');
  const px = 2 * T;
  const py = 2 * T;
  ctx.fillStyle = C.sign;
  ctx.fillRect(px + 20, py - 4, 36, 10);
  ctx.fillStyle = C.blk;
  ctx.fillRect(px + 22, py - 2, 32, 6);
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 8px monospace';
  ctx.fillText('REST', px + 28, py + 3);
}

function drawSignpost(ctx, tx, ty, label, town, reached) {
  const px = tx * T;
  const py = ty * T;
  ctx.fillStyle = C.fenceD;
  ctx.fillRect(px + 7, py + 8, 2, 8);
  ctx.fillStyle = reached ? C.sign : '#b0b0b0';
  ctx.fillRect(px + 1, py + 2, 14, 10);
  ctx.strokeStyle = C.blk;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 1.5, py + 2.5, 13, 9);
  ctx.fillStyle = C.blk;
  ctx.font = 'bold 7px monospace';
  ctx.fillText(label, px + 3, py + 8);
  if (reached && town) {
    ctx.fillStyle = '#fff';
    ctx.font = '6px monospace';
    ctx.fillText(town.slice(0, 8), px + 2, py + 16);
  }
}

function blitSprite(ctx, ox, oy, scale, rows, palette) {
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const color = palette[ch] || ch;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    });
  });
}

const SPRITE_PAL = {
  o: '#111',
  s: '#fce0a8',
  h: '#1f3c8c',
  j: '#5c94fc',
  p: '#7a2b00',
  w: '#fff',
  e: '#6ee7b7',
  d: '#10b981',
  g: '#9ca3af',
  l: '#22c55e',
  y: '#f8b800',
};

const PLAYER_SPRITE = [
  '.....oo.....',
  '....ohho....',
  '...ohjjho...',
  '..ohjjjjho..',
  '.ohjjjjjjho.',
  '.ohjjjjjjho.',
  '..ojjjjjho..',
  '..ojppjho...',
  '..oj..jho...',
  '.oopp.oppo..',
  '.oopp.oppo..',
  '............',
];

const COMPANION = {
  baby: [
    '....oooo....',
    '...oeeeo....',
    '...oeooeo...',
    '...oeeeo....',
    '..oeeeeeo...',
    '..oeddeo....',
    '...oeeeo....',
    '..ooppo.....',
    '..ooppo.....',
    '............',
    '............',
    '............',
  ],
  teen: [
    '....lll.....',
    '...oeeeo....',
    '...oeooeo...',
    '..oeeeeeeo..',
    '..oeddddeo..',
    '..oeeeeeeo..',
    '...oeeeee...',
    '..ooppo.....',
    '..ooppo.....',
    '............',
    '............',
    '............',
  ],
  adult: [
    '.yyyoeyyyy..',
    '...oeeeo....',
    '...oeooeo...',
    '..oeeeeeeo..',
    '..oeddddeo..',
    '..oeeeeeeo..',
    '...oeeeee...',
    '..ooppo.....',
    '..ooppo.....',
    '............',
    '............',
    '............',
  ],
};

function drawPlayer(ctx, tx, ty) {
  const scale = 2;
  const px = tx * T + T - 6 * scale;
  const py = ty * T + T - 12 * scale;
  blitSprite(ctx, px, py, scale, PLAYER_SPRITE, SPRITE_PAL);
}

function drawCompanionWalk(ctx, tx, ty, stage, mood) {
  const scale = 2;
  const px = tx * T - 4 * scale;
  const py = ty * T - 2 * scale;
  if (stage === 'egg') {
    blitSprite(ctx, px, py, scale, EGG_SPRITE, { o: '#111', s: '#fff8e8', p: '#c84c0c' });
    return;
  }
  const pal = { ...SPRITE_PAL };
  if (mood === 'sad') {
    pal.e = pal.g;
    pal.d = '#6b7280';
  }
  const rows = COMPANION[stage] || COMPANION.baby;
  blitSprite(ctx, px, py, scale, rows, pal);
}

const EGG_SPRITE = [
  '....oooo....',
  '...osssso...',
  '..ospsp.so..',
  '..osppps.so.',
  '..ospppp.so..',
  '..ospssp.so.',
  '...osssso...',
  '....oooo....',
  '............',
  '............',
  '............',
  '............',
];

export function drawMap(canvas, { days = 48, showCompanion = true, companionStage = null, mood = 'happy' } = {}) {
  canvas.width = MAP_W * T;
  canvas.height = MAP_H * T;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = TERRAIN.get(`${x},${y}`) || 'grass0';
      if (t === 'water') tileWater(ctx, x, y);
      else if (t === 'path') tilePath(ctx, x, y);
      else if (t === 'tall') tileTall(ctx, x, y);
      else if (t === 'flower') tileFlower(ctx, x, y);
      else tileGrass(ctx, x, y, t);
    }
  }

  FENCES.forEach(([x, y]) => drawFence(ctx, x, y));
  drawInn(ctx);
  drawHouse(ctx, 12, 2, 3, 3);
  drawHouse(ctx, 22, 4, 3, 3, '#1d4ed8');

  drawTree(ctx, 0, 2, true);
  drawTree(ctx, 1, 8);
  drawTree(ctx, 28, 3, true);
  drawTree(ctx, 27, 12);
  drawTree(ctx, 18, 2);
  drawTree(ctx, 24, 11);

  DEMO.milestones.forEach((m) => {
    const reached = days >= m.days;
    drawSignpost(ctx, m.tx, m.ty, m.label, m.town, reached);
  });

  const p = playerTile(days);
  const stage = companionStage || DEMO.evolution(days);
  if (showCompanion) {
    drawCompanionWalk(ctx, p.x, p.y, stage, mood);
  }
  drawPlayer(ctx, p.x, p.y);
}

export function drawEvolutionPortrait(canvas, stage, mood = 'happy') {
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#e8f4e8';
  ctx.fillRect(0, 0, 96, 96);
  ctx.strokeStyle = C.blk;
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 88, 88);

  const scale = 4;
  const pal = { ...SPRITE_PAL };
  if (mood === 'sad') {
    pal.e = pal.g;
    pal.d = '#6b7280';
  }
  const rows = stage === 'egg' ? EGG_SPRITE : COMPANION[stage] || COMPANION.baby;
  if (stage === 'egg') {
    pal.o = '#111';
    pal.s = '#fff8e8';
    pal.p = '#c84c0c';
  }
  const ox = (96 - 12 * scale) / 2;
  const oy = (96 - 12 * scale) / 2;
  blitSprite(ctx, ox, oy, scale, rows, pal);
}

export function drawCompanionOnly(canvas, stage, mood) {
  drawEvolutionPortrait(canvas, stage, mood);
}