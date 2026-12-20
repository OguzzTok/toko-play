export const game = {
  id: 'garden',
  name: 'Dikenli Bahçe',
  group: 'Taktik',
  min: 2,
  demoPlayers: 4,
  span: '60 sn',
  description: 'Kök sal, altın çiçekleri kap ve tek sarmaşığınla rakibinin yapraklarını ele geçir.',
};
export const guide = [
  [
    'Bir kare seç, önizlemeye bak ve ek. Kökün o kareyi alır, dört yöne yaprak yayar. Eski kökler dokunulmaz.',
    'Aynı kareye ekilen tohumlar birbirini söndürür. Çakışan yapraklar kareyi alamaz. Rakibinin yaprağına doğrudan kök dikebilirsin.',
    'Sarmaşık tek kullanımlık. Normal yaprakları yener ve komşu yaprakları çalar. Altın çiçeklere ulaşmak için sakla.',
  ],
  'Dört mevsimin her birinde sahip olduğun kareler 1, altın çiçekli kareler 3 değerinde. Son mevsim iki kat. En çok değer toplayan 100 puan, diğerleri orantılı puan alır.',
];

export const seasons = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'];

export function neighbors(cell, size) {
  const col = cell % size;
  const cells = [];
  if (col > 0) cells.push(cell - 1);
  if (col < size - 1) cells.push(cell + 1);
  if (cell >= size) cells.push(cell - size);
  if (cell < size * (size - 1)) cells.push(cell + size);
  return cells;
}

export function createRound(players, shuffle) {
  const size = players.length <= 5 ? 6 : players.length <= 8 ? 7 : 8;
  const cells = Array.from({ length: size * size }, (_, i) => i);
  return {
    size,
    board: cells.map(() => null),
    flowers: shuffle(cells).slice(0, size),
    seats: players.map(({ id }) => ({ id, used: false, total: 0 })),
    picks: new Map(),
    season: 0,
    reveal: false,
    duration: 11000,
    prompt: seasons[0],
    done: false,
  };
}

function claims(r) {
  const centers = new Map();
  for (const [seat, pick] of r.picks) {
    const origins = centers.get(pick.cell) || [];
    origins.push(seat);
    centers.set(pick.cell, origins);
  }
  return centers;
}

function grow(r) {
  // Plant all roots before spreading any leaves. Incoming packets cannot win by arriving first.
  const centers = claims(r);
  const spread = new Map();
  r.clashes = [];
  r.changed = [];
  for (const [cell, owners] of centers) {
    if (owners.length > 1) {
      r.clashes.push(cell);
      continue;
    }
    const seat = owners[0];
    r.board[cell] = { seat, root: true };
    r.changed.push(cell);
    const ivy = r.picks.get(seat).ivy;
    for (const other of neighbors(cell, r.size)) {
      if (centers.has(other) || r.board[other]?.root || (r.board[other] && !ivy)) continue;
      const leaves = spread.get(other) || [];
      leaves.push({ seat, ivy });
      spread.set(other, leaves);
    }
  }
  for (const [cell, leaves] of spread) {
    const strong = leaves.filter((l) => l.ivy);
    const competing = strong.length ? strong : leaves;
    if (competing.length > 1) {
      r.clashes.push(cell);
      continue;
    }
    const { seat } = competing[0];
    if (r.board[cell]?.seat !== seat) r.changed.push(cell);
    r.board[cell] = { seat, root: false };
  }
  r.seats.forEach((seat, i) => {
    const area = r.board.reduce(
      (sum, c, k) => sum + (c?.seat === i ? (r.flowers.includes(k) ? 3 : 1) : 0),
      0,
    );
    seat.gain = area * (r.season === 3 ? 2 : 1);
    seat.total += seat.gain;
  });
  r.reveal = true;
  r.duration = 4000;
  r.prompt = r.season === 3 ? 'Son hasat' : 'Hasat';
}

export function move(r, id, v) {
  const seat = r.seats.findIndex((s) => s.id === id);
  if (seat < 0 || r.reveal || r.done || r.picks.has(seat) || v?.season !== r.season)
    return { ok: false, error: 'Bu mevsim kapandı.' };
  const { cell, ivy } = v;
  if (!Number.isInteger(cell) || cell < 0 || cell >= r.board.length || r.board[cell]?.root)
    return { ok: false, error: 'Köksüz bir kare seç.' };
  if (typeof ivy !== 'boolean' || (ivy && r.seats[seat].used))
    return { ok: false, error: 'Sarmaşığın kalmadı.' };
  r.seats[seat].used ||= ivy;
  r.picks.set(seat, { cell, ivy });
  if (r.picks.size === r.seats.length) grow(r);
  return { ok: true, advance: r.reveal };
}

export function timeout(r) {
  if (r.done) return;
  if (!r.reveal) return grow(r);
  if (r.season === 3) {
    r.done = true;
    return;
  }
  r.season++;
  r.reveal = false;
  r.picks.clear();
  r.duration = 11000;
  r.prompt = seasons[r.season];
}

export function view(r, id) {
  const index = r.seats.findIndex((s) => s.id === id);
  const own = r.picks.get(index);
  return {
    card: r.season * 3 + (r.reveal ? 2 : Number(!!own)),
    garden: {
      season: r.season,
      size: r.size,
      flowers: r.flowers.slice(),
      reveal: r.reveal,
      index,
      board: r.board.map((c) => c && { ...c }),
      seats: r.seats.map(({ id, total, gain }, i) => ({ id, total, gain, ready: r.picks.has(i) })),
      ...(index >= 0 && { used: r.seats[index].used, own: own && { ...own } }),
      ...(r.reveal && { clashes: r.clashes, changed: r.changed }),
    },
  };
}

export function score(r) {
  const best = Math.max(1, ...r.seats.map((s) => s.total));
  return {
    points: (id) => Math.round((100 * (r.seats.find((s) => s.id === id)?.total || 0)) / best),
    result: {},
  };
}

export function botMoves(r, id) {
  const seat = r.seats.findIndex((s) => s.id === id);
  if (seat < 0 || r.reveal || r.done) return [];
  const ivy = !r.seats[seat].used && (r.season === 3 || (r.season > 0 && Math.random() < 0.26));
  const candidates = [];
  r.board.forEach((tile, cell) => {
    if (tile?.root) return;
    const gains = [cell, ...neighbors(cell, r.size)].reduce((n, k) => {
      const spot = r.board[k];
      if (spot?.seat === seat || spot?.root || (spot && k !== cell && !ivy)) return n;
      return n + (r.flowers.includes(k) ? 3 : 1) + (spot ? 0.5 : 0);
    }, 0);
    candidates.push({ cell, value: gains + Math.random() * 4 });
  });
  const { cell } = candidates.sort((a, b) => b.value - a.value)[0];
  return [{ delay: 1900 + Math.floor(Math.random() * 2550), value: { season: r.season, cell, ivy } }];
}
