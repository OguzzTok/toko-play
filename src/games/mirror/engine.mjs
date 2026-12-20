export const game = {
  id: 'mirror',
  name: 'Işık Ustası',
  group: 'Mantık',
  min: 2,
  span: '75 sn',
  rapid: true,
  description: 'Aynaları çevir, tek ışınla bütün yıldızları yak ve elmasa ulaş.',
};
export const guide = [
  [
    'Işık soldan çıkar. Yuvarlak aynalara dokunarak ışını yönlendir.',
    'Tüm yıldızları aynı anda yakıp ışını sağdaki elmasa ulaştır. Boş halkalar ışığı yutar.',
    'Üç sahne giderek zorlaşır. En hızlı çözen ve az hamle yapan avantajlı.',
  ],
  'Sahneler 25, 33 ve 42 puan. En çok yaktığın yıldız oranı puanın %40’ını kazandırır. Çözüm %35, kalan süre ve az hamle %25 daha getirir.',
];

// Cells are row-major. Each bit represents one reflector's orientation, 0 = /, 1 = \.
// The solution is kept off the wire until the interlude.
export const boards = [
  [
    {
      size: 5,
      start: 3,
      end: 4,
      mirrors: [24, 0, 7, 13, 15, 9, 2],
      walls: [23, 21, 6],
      lights: [14, 1],
      initial: 2,
      solution: 101,
    },
    {
      size: 5,
      start: 3,
      end: 1,
      mirrors: [9, 24, 11, 0, 10, 16, 4],
      walls: [19, 8, 13],
      lights: [1, 2],
      initial: 0,
      solution: 85,
    },
    {
      size: 5,
      start: 4,
      end: 3,
      mirrors: [7, 18, 9, 3, 5, 2, 20],
      walls: [16, 21, 14],
      lights: [6, 10],
      initial: 64,
      solution: 10,
    },
    {
      size: 5,
      start: 3,
      end: 1,
      mirrors: [6, 24, 5, 15, 7, 2, 1],
      walls: [23, 21, 11],
      lights: [10, 8],
      initial: 8,
      solution: 48,
    },
  ],
  [
    {
      size: 6,
      start: 4,
      end: 3,
      mirrors: [17, 20, 21, 18, 24, 5, 2, 15, 29],
      walls: [0, 10, 31],
      lights: [11, 14, 3],
      initial: 11,
      solution: 36,
    },
    {
      size: 6,
      start: 1,
      end: 5,
      mirrors: [10, 16, 12, 18, 34, 14, 2, 4, 20],
      walls: [24, 26, 17],
      lights: [15, 35, 22],
      initial: 64,
      solution: 154,
    },
    {
      size: 6,
      start: 1,
      end: 2,
      mirrors: [27, 29, 25, 11, 15, 9, 12, 31, 6],
      walls: [35, 7, 4],
      lights: [13, 14, 23],
      initial: 2,
      solution: 329,
    },
    {
      size: 6,
      start: 4,
      end: 5,
      mirrors: [3, 29, 24, 6, 9, 25, 1, 27, 33],
      walls: [20, 21, 17],
      lights: [18, 13, 26],
      initial: 4,
      solution: 417,
    },
  ],
  [
    {
      size: 6,
      start: 0,
      end: 3,
      mirrors: [14, 9, 32, 12, 6, 20, 30, 0, 10, 3, 2],
      walls: [17, 28, 4],
      lights: [23, 26, 7, 8],
      initial: 3,
      solution: 720,
    },
    {
      size: 6,
      start: 5,
      end: 1,
      mirrors: [12, 31, 20, 9, 23, 19, 0, 2, 14, 4, 15],
      walls: [32, 16, 17],
      lights: [6, 8, 1, 13],
      initial: 14,
      solution: 385,
    },
    {
      size: 6,
      start: 1,
      end: 4,
      mirrors: [14, 23, 24, 22, 13, 19, 28, 7, 26, 6, 20],
      walls: [8, 30, 10],
      lights: [21, 25, 18, 29],
      initial: 1280,
      solution: 588,
    },
    {
      size: 6,
      start: 2,
      end: 1,
      mirrors: [12, 22, 10, 24, 4, 9, 21, 27, 2, 6, 8],
      walls: [35, 14, 19],
      lights: [16, 15, 11, 3],
      initial: 39,
      solution: 80,
    },
  ],
];
const weights = [25, 33, 42];

export function trace(board, bits) {
  const { size, start, end, walls, lights, mirrors } = board;
  let x = -1,
    y = start,
    dx = 1,
    dy = 0;
  const points = [[-1, start]],
    stars = [];
  // A ray enters from outside and every reflector is reversible. The guard
  // bounds work even for a malformed level.
  for (let i = 0; i <= 4 * size * size; i++) {
    x += dx;
    y += dy;
    const p = x + y * size;
    if (x < 0 || x >= size || y < 0 || y >= size || walls.includes(p)) break;
    if (lights.includes(p) && !stars.includes(p)) stars.push(p);
    const index = mirrors.indexOf(p);
    if (index === -1) continue;
    points.push([x, y]);
    const sign = bits & (1 << index) ? 1 : -1;
    [dx, dy] = [sign * dy, sign * dx];
  }
  points.push([x, y]);
  const exit = x === size && y === end;
  return { stars, points, exit, solved: exit && stars.length === lights.length };
}

function start(r) {
  r.board = r.puzzles[r.step];
  r.duration = [18000, 22000, 26000][r.step];
  r.reveal = false;
  r.prompt = 'Işığı elmasa ulaştır';
  for (const p of r.players.values()) {
    Object.assign(p, { bits: r.board.initial, turns: 0, best: 0, solved: false, gain: 0 });
  }
}

export function createRound(eligible, shuffle) {
  const r = {
    puzzles: boards.map((pack) => shuffle(pack)[0]),
    step: 0,
    done: false,
    players: new Map(eligible.map(({ id }) => [id, { score: 0, cleared: 0 }])),
  };
  start(r);
  return r;
}

export function timeout(r) {
  if (r.done) return;
  if (!r.reveal) {
    for (const p of r.players.values()) p.score += p.gain;
    r.reveal = true;
    r.duration = 3000;
    r.prompt = 'Işık yolu';
  } else if (r.step === 2) r.done = true;
  else {
    r.step++;
    start(r);
  }
}

export function move(r, id, value, elapsed) {
  const p = r.players.get(id);
  const index = value?.index;
  if (
    !p ||
    r.reveal ||
    r.done ||
    p.solved ||
    value?.step !== r.step ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= r.board.mirrors.length ||
    !Number.isFinite(elapsed) ||
    elapsed < 0 ||
    elapsed >= r.duration
  )
    return { ok: false, error: 'Bu ayna artık çevrilemez.' };
  p.bits ^= 1 << index;
  p.turns++;
  const ray = trace(r.board, p.bits);
  p.best = Math.max(p.best, ray.stars.length);
  const effort = Math.max(0, 1 - p.turns / 24);
  const completion = ray.solved ? 0.35 + 0.15 * (1 - elapsed / r.duration) + 0.1 * effort : 0;
  p.gain = Math.round(weights[r.step] * ((0.4 * p.best) / r.board.lights.length + completion));
  if (ray.solved) {
    p.solved = true;
    p.cleared++;
  }
  const advance = [...r.players.values()].every((player) => player.solved);
  if (advance) timeout(r);
  return { ok: true, advance };
}

export function view(r, id) {
  const { solution, ...board } = r.board;
  const p = r.players.get(id);
  return {
    card: r.step * 2 + Number(r.reveal),
    mirror: {
      board,
      step: r.step,
      reveal: r.reveal,
      bits: r.reveal ? solution : (p?.bits ?? board.initial),
      own: p && { turns: p.turns, gain: p.gain, solved: p.solved },
      race: [...r.players].map(([id, q]) => ({ id, best: q.best, solved: q.solved, cleared: q.cleared })),
    },
  };
}

export function score(r) {
  return { points: (id) => r.players.get(id)?.score ?? 0, result: {} };
}

export function botMoves(r, id) {
  if (r.reveal || !r.players.has(id)) return [];
  const p = r.players.get(id);
  const changes = r.board.mirrors.map((_, i) => i).filter((i) => (p.bits ^ r.board.solution) & (1 << i));
  const finish = r.duration * (0.55 + Math.random() * 0.55);
  return changes
    .map((index, i) => ({
      delay: Math.round((finish * (i + 1)) / changes.length),
      value: { index, step: r.step },
    }))
    .filter((m) => m.delay < r.duration);
}
