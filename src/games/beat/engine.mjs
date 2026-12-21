export const game = {
  id: 'beat',
  rapid: true,
  name: 'Ritim Korsanı',
  group: 'Ritim',
  tone: 'peach',
  min: 2,
  span: '34 sn',
  description: 'İki plak, üç tempo. Altın notalarla rakibinin ritmini yaz.',
};

export const guide = [
  [
    'Nota çizgiye değince o taraftaki plağa dokun. Klavyede F ve J kullan.',
    'Altın notada tarafı sen seç. Rakibin sonraki bölümdeki üçlüye o taraftan başlayıp orada bitirir.',
    'Tempo her bölümde artar. Son 16 vuruşta altın nota yok. Serini koru.',
  ],
  'Tam vuruş 8, yakın vuruş 4 ritim puanı. Dördüncü isabetten itibaren her kesintisiz vuruşa +2. Üç bölüm sırasıyla 25, 30 ve 45 taban puan üzerinden hesaplanır.',
];

export const intro = 3000;
export const tolerance = 185;
const speeds = [600, 500, 400];
const weights = [25, 30, 45];
const titles = ['İki plağı da çal', 'Rakibin ritmini yakala', 'Son 16 vuruş'];
const weightMax = 16 * 8 + 13 * 2;

function prepare(r) {
  r.interval = speeds[r.step];
  r.duration = intro + 15 * r.interval + 850;
  r.prompt = titles[r.step];
  for (const player of r.band.values()) {
    player.track = [];
    for (let i = 0; i < 4; i++) {
      const lane = r.step ? (r.band.get(player.from).gold[i] ?? r.defaults[r.step][i]) : r.defaults[0][i];
      player.track.push(lane, 1 - lane, lane, r.step < 2 ? 2 : r.coda[i]);
    }
    player.combo = 0;
    player.last = -1;
    player.raw = 0;
  }
  for (const player of r.band.values()) player.gold = [];
}

export function createRound(eligible, shuffle) {
  const ids = shuffle(eligible.map((p) => p.id));
  const mix = () => shuffle([0, 1, 0, 1]);
  const r = {
    step: 0,
    done: false,
    defaults: [[0, 1, ...shuffle([0, 1])], mix(), mix()],
    coda: mix(),
    band: new Map(
      ids.map((id, i) => [
        id,
        {
          from: ids.at(i - 1),
          to: ids[(i + 1) % ids.length],
          saved: 0,
          hits: 0,
          best: 0,
        },
      ]),
    ),
  };
  prepare(r);
  return r;
}

export function grade(note, lane, offset) {
  if ((note !== 2 && lane !== note) || Math.abs(offset) > tolerance) return 0;
  return Math.abs(offset) <= 85 ? 8 : 4;
}

function total(r, p) {
  return Math.round(p.saved + (p.raw * weights[r.step]) / weightMax);
}

export function move(r, id, value, elapsed) {
  const p = r.band.get(id);
  const fail = { ok: false, error: 'Bu vuruş geçersiz.' };
  if (r.done || !p || !value || value.step !== r.step || !Number.isFinite(elapsed)) return fail;
  const { index, lane, at } = value;
  // The tap uses the phone's playback clock. Limit transit skew and prevent playing either side twice.
  if (
    !Number.isInteger(index) ||
    index <= p.last ||
    index >= 16 ||
    (lane !== 0 && lane !== 1) ||
    !Number.isInteger(at) ||
    at > elapsed + 65 ||
    at < elapsed - 450 ||
    elapsed >= r.duration
  )
    return fail;
  const offset = at - (intro + index * r.interval);
  if (Math.abs(offset) > tolerance) return fail;
  const hit = grade(p.track[index], lane, offset);
  p.combo = hit ? (p.last === index - 1 ? p.combo + 1 : 1) : 0;
  p.last = index;
  if (hit) {
    p.raw += hit + (p.combo >= 4 ? 2 : 0);
    p.best = Math.max(p.best, p.combo);
    p.hits++;
    if (p.track[index] === 2) p.gold[Math.floor(index / 4)] = lane;
  }
  return { ok: true };
}

export function timeout(r) {
  if (r.done) return;
  if (r.step === 2) {
    r.done = true;
    return;
  }
  for (const p of r.band.values()) p.saved += (p.raw * weights[r.step]) / weightMax;
  r.step++;
  prepare(r);
}

export function view(r, id) {
  const own = r.band.get(id);
  return {
    card: r.step,
    beat: {
      step: r.step,
      interval: r.interval,
      ...(own ? { track: own.track.slice(), last: own.last, to: own.to, from: own.from } : {}),
      cast: [...r.band].map(([id, p]) => ({
        id,
        combo: p.combo,
        best: p.best,
        hits: p.hits,
        points: total(r, p),
      })),
    },
  };
}

export function score(r) {
  return { points: (id) => total(r, r.band.get(id)), result: {} };
}

export function botMoves(round, id) {
  const { track, interval, step } = view(round, id).beat;
  return track.flatMap((note, index) => {
    if (Math.random() < 0.28) return [];
    const at = intro + index * interval + Math.round(Math.random() * 200 - 100);
    return [{ delay: at, value: { step, index, lane: note === 2 ? index % 2 : note, at } }];
  });
}
