/** GBC-style journey — camera viewport, original tiles & Sproutling. */

export const VIEW_W = 13;
export const VIEW_H = 9;
export const VIEW_ASPECT = `${VIEW_W} / ${VIEW_H}`;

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
const S = 3;
const TW = T * S;
const SPRITE_CELL = 3;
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
  win: '#9be7ff',
  door: '#6b3e1f',
  sign: '#f8b800',
  blk: '#111',
  trunk: '#6d4c2e',
};

let PATH;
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
      const onEdge = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
      if (onEdge && !PATH.has(key)) {
        TERRAIN.set(key, 'edgetree');
      } else if (x >= 1 && x <= 5 && y >= 12 && y <= 15) TERRAIN.set(key, 'water');
      else if (PATH.has(key)) TERRAIN.set(key, 'path');
      else if ((x + y * 3) % 11 === 0) TERRAIN.set(key, 'tall');
      else if ((x * 7 + y) % 17 === 0) TERRAIN.set(key, 'flower');
      else TERRAIN.set(key, (x + y) % 2 ? 'grass1' : 'grass0');
    }
  }
}

buildWorld();

const POND = { x: 1, y: 12, w: 5, h: 4 };
const FENCES = [
  [2, 6], [3, 6], [4, 6], [5, 6], [6, 6],
  [6, 5], [6, 4], [6, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [2, 5],
];
const SCATTER_TREES = [
  [10, 2], [18, 1], [23, 11], [7, 4], [25, 3],
];

const INN = { x: 2, y: 2, w: 5, h: 4 };
const HOUSES = [
  { x: 12, y: 2, w: 3, h: 3, roof: C.roof },
  { x: 22, y: 4, w: 3, h: 3, roof: '#1d4ed8' },
];

export function playerTile(days) {
  const keys = [...PATH].sort();
  const idx = Math.min(keys.length - 1, Math.max(0, Math.floor((days / 70) * keys.length)));
  const [x, y] = keys[idx].split(',').map(Number);
  return { x, y };
}

function cameraFor(player) {
  let cx = Math.floor(player.x - VIEW_W / 2);
  let cy = Math.floor(player.y - VIEW_H / 2);
  cx = Math.max(0, Math.min(MAP_W - VIEW_W, cx));
  cy = Math.max(0, Math.min(MAP_H - VIEW_H, cy));
  return { cx, cy };
}

function tileGrass(ctx, dx, dy, tw, variant) {
  ctx.fillStyle = variant === 'grass0' ? C.g0 : variant === 'grass1' ? C.g1 : C.g2;
  ctx.fillRect(dx, dy, tw, tw);
  const u = tw / T;
  ctx.fillStyle = C.gDark;
  ctx.fillRect(dx + 3 * u, dy + 5 * u, 2 * u, 2 * u);
  ctx.fillRect(dx + 11 * u, dy + 9 * u, 2 * u, 2 * u);
}

function tileTall(ctx, dx, dy, tw) {
  tileGrass(ctx, dx, dy, tw, 'grass1');
  const u = tw / T;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? C.tall : C.tallHi;
    ctx.fillRect(dx + (4 + i * 2) * u, dy + 4 * u, 2 * u, 10 * u);
  }
}

function tileFlower(ctx, dx, dy, tw) {
  tileGrass(ctx, dx, dy, tw, 'grass0');
  const u = tw / T;
  ctx.fillStyle = C.flowerP;
  ctx.fillRect(dx + 6 * u, dy + 7 * u, 3 * u, 3 * u);
  ctx.fillStyle = C.gDark;
  ctx.fillRect(dx + 7 * u, dy + 10 * u, 2 * u, 3 * u);
}

function tilePath(ctx, dx, dy, tw, wx, wy) {
  const u = tw / T;
  const north = PATH.has(`${wx},${wy - 1}`);
  const south = PATH.has(`${wx},${wy + 1}`);
  const west = PATH.has(`${wx - 1},${wy}`);
  const east = PATH.has(`${wx + 1},${wy}`);
  ctx.fillStyle = C.pathD;
  ctx.fillRect(dx, dy, tw, tw);
  ctx.fillStyle = C.path;
  ctx.fillRect(dx + 2 * u, dy + 2 * u, tw - 4 * u, tw - 4 * u);
  if (!north) ctx.fillRect(dx, dy, tw, 3 * u);
  if (!south) ctx.fillRect(dx, dy + tw - 3 * u, tw, 3 * u);
  if (!west) ctx.fillRect(dx, dy, 3 * u, tw);
  if (!east) ctx.fillRect(dx + tw - 3 * u, dy, 3 * u, tw);
}

function tileWater(ctx, dx, dy, tw, wx, wy) {
  const u = tw / T;
  const edge =
    wx === POND.x || wy === POND.y || wx === POND.x + POND.w - 1 || wy === POND.y + POND.h - 1;
  if (edge) {
    ctx.fillStyle = C.shore;
    ctx.fillRect(dx, dy, tw, tw);
    ctx.fillStyle = C.gDark;
    ctx.fillRect(dx + 2 * u, dy + 10 * u, 4 * u, 2 * u);
    return;
  }
  ctx.fillStyle = C.water;
  ctx.fillRect(dx, dy, tw, tw);
  ctx.fillStyle = C.waterD;
  ctx.fillRect(dx + 4 * u, dy + 5 * u, 3 * u, 2 * u);
}

function drawTreeRound(ctx, dx, dy, tw) {
  const cx = dx + tw / 2;
  const cy = dy + tw / 2;
  const r = tw * 0.38;
  ctx.fillStyle = C.trunk;
  ctx.fillRect(cx - tw * 0.1, dy + tw * 0.52, tw * 0.2, tw * 0.36);
  ctx.fillStyle = C.gDark;
  ctx.beginPath();
  ctx.arc(cx, cy - tw * 0.06, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.tallHi;
  ctx.beginPath();
  ctx.arc(cx - tw * 0.14, cy - tw * 0.1, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + tw * 0.12, cy - tw * 0.02, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.blk;
  ctx.lineWidth = 1;
  ctx.strokeRect(dx + 0.5, dy + 0.5, tw - 1, tw - 1);
}

function drawWorldTile(ctx, dx, dy, wx, wy) {
  const t = TERRAIN.get(`${wx},${wy}`) || 'grass0';
  if (t === 'edgetree') {
    tileGrass(ctx, dx, dy, TW, 'grass1');
    drawTreeRound(ctx, dx, dy, TW);
    return;
  }
  if (t === 'water') tileWater(ctx, dx, dy, TW, wx, wy);
  else if (t === 'path') tilePath(ctx, dx, dy, TW, wx, wy);
  else if (t === 'tall') tileTall(ctx, dx, dy, TW);
  else if (t === 'flower') tileFlower(ctx, dx, dy, TW);
  else tileGrass(ctx, dx, dy, TW, t);
}

function drawFence(ctx, dx, dy) {
  const u = TW / T;
  ctx.fillStyle = C.fenceD;
  ctx.fillRect(dx + 2 * u, dy + 6 * u, 12 * u, 4 * u);
  ctx.fillStyle = C.fence;
  ctx.fillRect(dx + 3 * u, dy + 4 * u, 2 * u, 10 * u);
  ctx.fillRect(dx + 11 * u, dy + 4 * u, 2 * u, 10 * u);
  ctx.fillRect(dx + 3 * u, dy + 7 * u, 10 * u, 2 * u);
}

function drawHouseAt(ctx, wx, wy, w, h, roofColor) {
  const dx = (wx - cameraRef.cx) * TW;
  const dy = (wy - cameraRef.cy) * TW;
  const u = TW / T;
  const bw = w * TW;
  const bh = h * TW;
  ctx.fillStyle = roofColor;
  ctx.fillRect(dx - 2 * u, dy, bw + 4 * u, 12 * u);
  ctx.fillStyle = C.roofHi;
  ctx.fillRect(dx + 2 * u, dy + 2 * u, bw - 2 * u, 5 * u);
  ctx.fillStyle = C.wall;
  ctx.fillRect(dx, dy + 10 * u, bw, bh - 10 * u);
  ctx.fillStyle = C.wallSh;
  ctx.fillRect(dx + bw - 4 * u, dy + 12 * u, 4 * u, bh - 14 * u);
  ctx.fillStyle = C.win;
  ctx.fillRect(dx + 6 * u, dy + 14 * u, 6 * u, 5 * u);
  ctx.fillStyle = C.door;
  ctx.fillRect(dx + bw / 2 - 5 * u, dy + bh - 14 * u, 10 * u, 12 * u);
}

function drawInnSign(ctx, wx, wy) {
  const dx = (wx - cameraRef.cx) * TW;
  const dy = (wy - cameraRef.cy) * TW;
  const u = TW / T;
  ctx.fillStyle = C.sign;
  ctx.fillRect(dx + 20 * u, dy - 4 * u, 36 * u, 10 * u);
  ctx.fillStyle = C.blk;
  ctx.fillRect(dx + 22 * u, dy - 2 * u, 32 * u, 6 * u);
  ctx.fillStyle = '#fff8e8';
  ctx.font = `bold ${7 * u}px monospace`;
  ctx.fillText('REST', dx + 28 * u, dy + 3 * u);
}

function drawSignpostAt(ctx, wx, wy, label, reached) {
  const dx = (wx - cameraRef.cx) * TW;
  const dy = (wy - cameraRef.cy) * TW;
  const u = TW / T;
  ctx.fillStyle = C.trunk;
  ctx.fillRect(dx + 7 * u, dy + 8 * u, 2 * u, 8 * u);
  ctx.fillStyle = reached ? C.sign : '#bbb';
  ctx.fillRect(dx + 1 * u, dy + 2 * u, 14 * u, 10 * u);
  ctx.strokeStyle = C.blk;
  ctx.strokeRect(dx + 1.5 * u, dy + 2.5 * u, 13 * u, 9 * u);
  ctx.fillStyle = C.blk;
  ctx.font = `bold ${6 * u}px monospace`;
  ctx.fillText(label, dx + 3 * u, dy + 8 * u);
}

function intersectsCamera(wx, wy, w = 1, h = 1) {
  return (
    wx + w > cameraRef.cx &&
    wx < cameraRef.cx + VIEW_W &&
    wy + h > cameraRef.cy &&
    wy < cameraRef.cy + VIEW_H
  );
}

let cameraRef = { cx: 0, cy: 0 };

function blitSprite(ctx, ox, oy, cell, rows, palette) {
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      ctx.fillStyle = palette[ch] ?? ch;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    });
  });
}

const SPRITE_PAL = {
  o: '#111',
  k: '#fce0a8',
  h: '#5c3c18',
  f: '#1f3c8c',
  b: '#5c94fc',
  p: '#5c4037',
  w: '#fff',
  e: '#6ee7b7',
  d: '#10b981',
  g: '#9ca3af',
  l: '#22c55e',
  y: '#f8b800',
  r: '#c84c0c',
};

const PLAYER_16 = [
  '....hhhh....',
  '...kohhok...',
  '..kobbbbok..',
  '..kbbbbbbok.',
  '.kkbbbbbbokk',
  '.kkbssssbok',
  '.kbbbbbbbbok',
  '..kbbbbbbok.',
  '..kbpppbbok.',
  '..kbp..pbok.',
  '..opp..oppo.',
  '..opp..oppo.',
  '............',
  '............',
  '............',
  '............',
];

const COMPANION_16 = {
  baby: [
    '....oooo....',
    '..ooeeeeoo..',
    '.ooeeeeeeo..',
    '.ooeoooeoo..',
    '.oeeeeeeeeo.',
    '.oedddddeeo.',
    '.ooeeeeeeo..',
    '..oeeeeeo...',
    '..opp..oppo.',
    '..opp..oppo.',
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
  ],
  teen: [
    '....llll....',
    '...lleeell..',
    '..ooeeeeoo..',
    '.ooeoooeoo..',
    '.oeeeeeeeeo.',
    '.oedddddeeo.',
    '.ooeeeeeeo..',
    '..oeeeeeo...',
    '..opp..oppo.',
    '..opp..oppo.',
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
  ],
  adult: [
    '.yyyyllyyyy.',
    '..lllleell..',
    '..ooeeeeoo..',
    '.ooeoooeoo..',
    '.oeeeeeeeeo.',
    '.oedddddeeo.',
    '.ooeeeeeeo..',
    '..oeeeeeo...',
    '..opp..oppo.',
    '..opp..oppo.',
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
  ],
};

const EGG_16 = [
  '.....oooo.....',
  '....okkkkoo...',
  '...okprrpko...',
  '...okppppko...',
  '...okppppko...',
  '...okprrpko...',
  '....okkkkoo...',
  '.....oooo.....',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
];

function drawEntitySprite(ctx, centerX, centerY, rows, pal) {
  const rowsW = rows[0].length;
  const rowsH = rows.length;
  const w = rowsW * SPRITE_CELL;
  const h = rowsH * SPRITE_CELL;
  blitSprite(ctx, centerX - w / 2, centerY - h + 6, SPRITE_CELL, rows, pal);
}

function drawCompanionEntity(ctx, sx, sy, stage, mood) {
  const pal = { ...SPRITE_PAL };
  if (mood === 'sad') {
    pal.e = pal.g;
    pal.d = '#6b7280';
  }
  let rows;
  if (stage === 'egg') {
    const epal = { o: '#111', k: '#fff8e8', p: '#c84c0c', r: '#e8845c' };
    drawEntitySprite(ctx, sx - TW * 0.55, sy, EGG_16, epal);
    return;
  }
  rows = COMPANION_16[stage] || COMPANION_16.baby;
  drawEntitySprite(ctx, sx - TW * 0.55, sy, rows, pal);
}

function drawPlayerEntity(ctx, sx, sy) {
  drawEntitySprite(ctx, sx, sy, PLAYER_16, SPRITE_PAL);
}

export function drawMap(canvas, { days = 48, showCompanion = true, companionStage = null, mood = 'happy' } = {}) {
  canvas.width = VIEW_W * TW;
  canvas.height = VIEW_H * TW;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const player = playerTile(days);
  cameraRef = cameraFor(player);
  const { cx, cy } = cameraRef;

  for (let sy = 0; sy < VIEW_H; sy++) {
    for (let sx = 0; sx < VIEW_W; sx++) {
      drawWorldTile(ctx, sx * TW, sy * TW, cx + sx, cy + sy);
    }
  }

  FENCES.forEach(([wx, wy]) => {
    if (!intersectsCamera(wx, wy)) return;
    const dx = (wx - cx) * TW;
    const dy = (wy - cy) * TW;
    drawFence(ctx, dx, dy);
  });

  if (intersectsCamera(INN.x, INN.y, INN.w, INN.h)) {
    drawHouseAt(ctx, INN.x, INN.y, INN.w, INN.h, '#b91c1c');
    drawInnSign(ctx, INN.x, INN.y);
  }

  HOUSES.forEach((house) => {
    if (intersectsCamera(house.x, house.y, house.w, house.h)) {
      drawHouseAt(ctx, house.x, house.y, house.w, house.h, house.roof);
    }
  });

  SCATTER_TREES.forEach(([wx, wy]) => {
    if (!intersectsCamera(wx, wy)) return;
    const dx = (wx - cx) * TW;
    const dy = (wy - cy) * TW;
    drawTreeRound(ctx, dx, dy, TW);
  });

  DEMO.milestones.forEach((m) => {
    if (!intersectsCamera(m.tx, m.ty)) return;
    drawSignpostAt(ctx, m.tx, m.ty, m.label, days >= m.days);
  });

  const screenX = (player.x - cx) * TW + TW / 2;
  const screenY = (player.y - cy) * TW + TW / 2;
  const stage = companionStage || DEMO.evolution(days);
  if (showCompanion) drawCompanionEntity(ctx, screenX, screenY, stage, mood);
  drawPlayerEntity(ctx, screenX, screenY);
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

  const pal = { ...SPRITE_PAL };
  if (mood === 'sad') {
    pal.e = pal.g;
    pal.d = '#6b7280';
  }
  const rows = stage === 'egg' ? EGG_16 : COMPANION_16[stage] || COMPANION_16.baby;
  if (stage === 'egg') {
    pal.o = '#111';
    pal.k = '#fff8e8';
    pal.p = '#c84c0c';
    pal.r = '#e8845c';
  }
  const target = 96 * 0.7;
  const cell = Math.floor(target / 14);
  const w = rows[0].length * cell;
  const h = rows.length * cell;
  const ox = (96 - w) / 2;
  const oy = (96 - h) / 2;
  blitSprite(ctx, ox, oy, cell, rows, pal);
}

export function drawCompanionOnly(canvas, stage, mood) {
  drawEvolutionPortrait(canvas, stage, mood);
}