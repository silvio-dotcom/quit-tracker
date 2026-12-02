/** Shared canvas drawing — original GBC-style tiles, companion, towns (no third-party IP). */

export const DEMO = {
  days: 48,
  milesstones: [
    { days: 7, label: 'Weekgate', x: 4, y: 3 },
    { days: 30, label: 'Monthton', x: 9, y: 5 },
    { days: 90, label: 'Quarterport', x: 14, y: 4 },
    { days: 365, label: 'Yearpeak', x: 18, y: 7 },
  ],
  evolution: (days) => {
    if (days < 7) return 'egg';
    if (days < 30) return 'baby';
    if (days < 90) return 'teen';
    return 'adult';
  },
  mood: 'happy',
};

const T = 16;
const COLORS = {
  grass: ['#5cb85c', '#4caf50'],
  grassAlt: ['#4caf50', '#2e7d32'],
  path: '#e8c878',
  pathEdge: '#b89558',
  water: '#38bdf8',
  roof: '#c84c0c',
  roofHi: '#e8845c',
  wall: '#fce0a8',
  wallSh: '#d4a574',
  tree: '#2e7d32',
  treeHi: '#4caf50',
};

export function tilesWide() { return 22; }
export function tilesHigh() { return 12; }

function tileGrass(ctx, x, y, alt) {
  const c = alt ? COLORS.grassAlt : COLORS.grass;
  ctx.fillStyle = c[0];
  ctx.fillRect(x * T, y * T, T, T);
  ctx.fillStyle = c[1];
  ctx.fillRect(x * T + 2, y * T + 2, 4, 4);
  ctx.fillRect(x * T + 10, y * T + 8, 3, 3);
}

function tilePath(ctx, x, y) {
  ctx.fillStyle = COLORS.path;
  ctx.fillRect(x * T, y * T, T, T);
  ctx.fillStyle = COLORS.pathEdge;
  ctx.fillRect(x * T, y * T, T, 2);
  ctx.fillRect(x * T, y * T + T - 2, T, 2);
}

function drawTree(ctx, tx, ty) {
  const x = tx * T;
  const y = ty * T;
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x + 6, y + 10, 4, 6);
  ctx.fillStyle = COLORS.tree;
  ctx.fillRect(x + 2, y + 4, 12, 8);
  ctx.fillStyle = COLORS.treeHi;
  ctx.fillRect(x + 4, y + 5, 5, 4);
}

function drawBuilding(ctx, tx, ty, w, h) {
  const x = tx * T;
  const y = ty * T;
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(x, y + 8, w * T, h * T - 8);
  ctx.fillStyle = COLORS.wallSh;
  ctx.fillRect(x + w * T - 4, y + 10, 4, h * T - 12);
  ctx.fillStyle = COLORS.roof;
  ctx.fillRect(x - 2, y, w * T + 4, 10);
  ctx.fillStyle = COLORS.roofHi;
  ctx.fillRect(x + 2, y + 2, w * T - 4, 4);
  ctx.fillStyle = '#1f3c8c';
  ctx.fillRect(x + 6, y + 14, 6, 8);
}

function pathTiles() {
  const path = new Set();
  const coords = [
    [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6],
    [8, 5], [8, 4], [9, 4], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4],
    [14, 5], [14, 6], [15, 6], [16, 6], [17, 6], [18, 6], [19, 6], [20, 6],
    [20, 7], [19, 7], [18, 7], [17, 7],
  ];
  coords.forEach(([x, y]) => path.add(`${x},${y}`));
  return path;
}

const PATH = pathTiles();

export function playerTile(days) {
  const keys = [...PATH].sort();
  const idx = Math.min(keys.length - 1, Math.max(0, Math.floor((days / 60) * keys.length)));
  const [x, y] = keys[idx].split(',').map(Number);
  return { x, y };
}

export function drawMap(canvas, { days = 48, showCompanion = true, companionStage = null, mood = 'happy' } = {}) {
  const tw = tilesWide();
  const th = tilesHigh();
  canvas.width = tw * T;
  canvas.height = th * T;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      if (PATH.has(`${x},${y}`)) tilePath(ctx, x, y);
      else tileGrass(ctx, x, y, (x + y) % 2 === 0);
    }
  }

  ctx.fillStyle = COLORS.water;
  ctx.fillRect(0, 9 * T, 4 * T, 3 * T);
  drawBuilding(ctx, 1, 2, 3, 3);
  drawBuilding(ctx, 16, 2, 3, 3);
  drawTree(ctx, 0, 4);
  drawTree(ctx, 21, 3);
  drawTree(ctx, 19, 8);

  DEMO.milesstones.forEach((m) => {
    const reached = days >= m.days;
    drawTownMarker(ctx, m.x, m.y, m.label, reached);
  });

  const p = playerTile(days);
  const stage = companionStage || DEMO.evolution(days);
  if (showCompanion) {
    drawCompanion(ctx, p.x * T - T * 0.85, p.y * T + T * 0.15, stage, mood, 0.85);
  }
  drawPlayer(ctx, p.x * T, p.y * T);
  if (showCompanion) {
    drawCompanion(ctx, p.x * T + T * 0.2, p.y * T + T * 0.2, stage, mood, 1);
  }
}

function drawTownMarker(ctx, tx, ty, label, reached) {
  const x = tx * T;
  const y = ty * T;
  ctx.fillStyle = reached ? '#f8b800' : '#888';
  ctx.fillRect(x + 2, y + 2, 12, 12);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, 12, 12);
  if (reached) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 5, y + 5, 6, 6);
  }
}

function drawPlayer(ctx, px, py) {
  ctx.fillStyle = '#1f3c8c';
  ctx.fillRect(px + 4, py + 2, 8, 4);
  ctx.fillStyle = '#5c94fc';
  ctx.fillRect(px + 3, py + 6, 10, 6);
  ctx.fillStyle = '#fce0a8';
  ctx.fillRect(px + 5, py + 12, 3, 4);
  ctx.fillRect(px + 8, py + 12, 3, 4);
}

/** Original "Sproutling" companion — blob with leaf, not any known creature. */
export function drawCompanion(ctx, px, py, stage, mood, scale = 1) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(scale, scale);
  const sad = mood === 'sad';
  const body = sad ? '#9ca3af' : '#6ee7b7';
  const bodyD = sad ? '#6b7280' : '#10b981';

  if (stage === 'egg') {
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.ellipse(8, 10, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#c84c0c';
    ctx.fillRect(6, 4, 4, 4);
    return ctx.restore();
  }

  const h = stage === 'baby' ? 10 : stage === 'teen' ? 13 : 15;
  ctx.fillStyle = body;
  ctx.fillRect(3, 16 - h, 10, h);
  ctx.fillStyle = bodyD;
  ctx.fillRect(3, 16 - 4, 10, 4);
  ctx.fillStyle = '#111';
  const eyeY = 16 - h + 4;
  if (sad) {
    ctx.fillRect(5, eyeY + 1, 2, 1);
    ctx.fillRect(9, eyeY + 1, 2, 1);
  } else {
    ctx.fillRect(5, eyeY, 2, 2);
    ctx.fillRect(9, eyeY, 2, 2);
  }
  if (stage !== 'baby') {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(10, eyeY - 2, 4, 6);
    ctx.fillRect(9, eyeY - 4, 3, 3);
  }
  if (stage === 'adult') {
    ctx.fillStyle = '#f8b800';
    ctx.fillRect(4, eyeY - 6, 2, 2);
    ctx.fillRect(7, eyeY - 7, 3, 2);
    ctx.fillRect(10, eyeY - 6, 2, 2);
  }
  ctx.restore();
}

export function drawCompanionOnly(canvas, stage, mood = 'happy') {
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#fff8e8';
  ctx.fillRect(0, 0, 48, 48);
  drawCompanion(ctx, 8, 8, stage, mood, 2);
}