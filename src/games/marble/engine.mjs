export const game = {
  id: 'marble',
  name: 'Misket Meydanı',
  group: 'Fizik',
  min: 2,
  span: '54 sn',
  description: 'Atışını gizlice ayarla. Çarpışmadan sonra hedefe en yakın sen kal.',
};
export const guide = [
  [
    'Masaya dokun veya parmağını sürükle. Kesikli çizgi, önün boşsa gideceğin yolu gösterir.',
    'Vur’a bas. Herkes aynı anda fırlar. Sert atışla duvardan sektir, tek demir bilyenle rakibini it.',
    'Her atışta hedef değişir. Kaldığın yerden oyna, hedefe en yakın sen kal.',
  ],
  'Üç atış 25, 30 ve 45 puan değerinde. En yakın tam puan alır. Diğerleri hedefe uzaklığına göre en fazla %80 kazanır. Atış yapmayan puan alamaz.',
];

export const radius = 5,
  ball = 0.34,
  peg = 0.38;
export const values = [25, 30, 45];
const shots = 13_000,
  playback = 5000;
const circle = (a, distance) => ({ x: Math.cos(a) * distance, z: Math.sin(a) * distance });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const polar = (i, n) => (i * 2 * Math.PI) / n;

export function createRound(players, shuffle) {
  const offset = shuffle([0, 0.36, 0.67, 1.15, 1.6])[0];
  const seats = shuffle(players).map(({ id }, i) => ({
    id,
    ...circle(polar(i, players.length) + Math.PI / 2, 4.25),
    score: 0,
    spent: false,
  }));
  const pegs = Array.from({ length: 4 }, (_, i) => circle(offset + polar(i, 4) + 0.23, 2.92));
  return {
    prompt: 'Nişan al',
    duration: shots,
    done: false,
    seats,
    pegs,
    phase: 0,
    targets: [{ x: 0, z: 0 }, circle(offset + Math.PI / 4, 1.8), circle(offset + Math.PI * 1.32, 1.85)],
    picks: new Map(),
    replay: null,
    history: [],
  };
}

// 120 Hz, exponential rolling resistance. A tap specifies the free-roll stopping point.
export function pathFor(start, target, power = 1) {
  const dx = target.x - start.x,
    dz = target.z - start.z;
  const k = Math.min(1, 11 / Math.max(0.01, Math.hypot(dx, dz))) * power;
  return { vx: dx * k * 1.85, vz: dz * k * 1.85 };
}
function collide(a, b) {
  const d = dist(a, b);
  const gap = ball + (b.fixed ? peg : ball) - d;
  if (gap <= 0) return;
  const nx = d ? (a.x - b.x) / d : 1,
    nz = d ? (a.z - b.z) / d : 0;
  const total = a.inv + b.inv;
  const relative = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  const kick = Math.max(0, (-1.91 * relative) / total);
  for (const [body, sign] of [
    [a, 1],
    [b, -1],
  ]) {
    if (!body.inv) continue;
    const scale = body.inv * sign;
    body.x += (nx * gap * scale) / total;
    body.z += (nz * gap * scale) / total;
    body.vx += nx * kick * scale;
    body.vz += nz * kick * scale;
  }
}

export function simulate(seats, pegs, picks) {
  const posts = pegs.map((p) => ({ ...p, fixed: true, inv: 0, vx: 0, vz: 0 }));
  const bodies = seats.map((p) => {
    const aim = picks.get(p.id);
    return {
      x: p.x,
      z: p.z,
      inv: aim?.iron ? 0.4 : 1,
      ...(aim ? pathFor(p, aim, aim.power) : { vx: 0, vz: 0 }),
    };
  });
  const frames = [];
  const record = () => frames.push(bodies.map(({ x, z }) => [+x.toFixed(3), +z.toFixed(3)]));
  record();
  for (let i = 1; i <= 360; i++) {
    for (const a of bodies) {
      a.x += a.vx / 120;
      a.z += a.vz / 120;
      a.vx *= 0.9847;
      a.vz *= 0.9847;
      for (const p of posts) collide(a, p);
    }
    for (let j = 0; j < bodies.length; j++) {
      const a = bodies[j];
      for (let k = j + 1; k < bodies.length; k++) collide(a, bodies[k]);
      const d = Math.hypot(a.x, a.z);
      if (d > radius - ball) {
        const nx = a.x / d,
          nz = a.z / d;
        const out = Math.max(0, a.vx * nx + a.vz * nz);
        a.x = nx * (radius - ball);
        a.z = nz * (radius - ball);
        a.vx -= 1.87 * out * nx;
        a.vz -= 1.87 * out * nz;
      }
    }
    if (i % 6 === 0) record();
  }
  return frames;
}

function roll(r) {
  const frames = simulate(r.seats, r.pegs, r.picks);
  const target = r.targets[r.phase];
  const finish = frames.at(-1).map(([x, z]) => ({ x, z }));
  const distances = r.seats.map((p, i) => (r.picks.has(p.id) ? dist(finish[i], target) : Infinity));
  const best = Math.min(...distances);
  const gains = distances.map((d) =>
    !Number.isFinite(d)
      ? 0
      : d - best < 0.01
        ? values[r.phase]
        : Math.round(values[r.phase] * 0.8 * Math.max(0, 1 - d / 5)),
  );
  r.replay = { frames, gains, iron: r.seats.map((p) => !!r.picks.get(p.id)?.iron) };
  r.history.push(gains);
  r.duration = playback;
  r.prompt = 'Çarpışma!';
}
export function move(r, id, aim) {
  const user = r.seats.find((p) => p.id === id);
  if (
    !user ||
    r.done ||
    r.replay ||
    r.picks.has(id) ||
    aim?.phase !== r.phase ||
    !Number.isFinite(aim.x) ||
    !Number.isFinite(aim.z) ||
    Math.hypot(aim.x, aim.z) > 5.01 ||
    ![1, 1.65].includes(aim.power) ||
    typeof aim.iron !== 'boolean' ||
    (aim.iron && user.spent)
  )
    return { ok: false, error: 'Bu atış geçerli değil.' };
  r.picks.set(id, { x: aim.x, z: aim.z, iron: aim.iron, power: aim.power });
  if (r.seats.length === r.picks.size) roll(r);
  return { ok: true, advance: !!r.replay };
}
export function timeout(r) {
  if (r.done) return;
  if (!r.replay) return roll(r);
  r.seats.forEach((seat, i) => {
    [seat.x, seat.z] = r.replay.frames.at(-1)[i];
    seat.score += r.replay.gains[i];
    seat.spent ||= r.replay.iron[i];
  });
  if (r.phase === 2) {
    r.done = true;
    return;
  }
  r.phase++;
  r.picks.clear();
  r.replay = null;
  r.prompt = 'Hedef değişti';
  r.duration = shots;
}
export function view(r, id) {
  const own = r.picks.get(id);
  return {
    card: r.phase * 3 + (r.replay ? 2 : Number(!!own)),
    marble: {
      seats: r.seats.map((s) => ({ ...s, ready: r.picks.has(s.id) })),
      pegs: r.pegs,
      phase: r.phase,
      target: r.targets[r.phase],
      replay: r.replay,
      own,
    },
  };
}
export function score(r) {
  return { points: (id) => r.seats.find((p) => p.id === id).score, result: { shots: r.history } };
}

export function botMoves(round, id) {
  const { phase, target, replay } = view(round, id).marble;
  if (replay) return [];
  return [
    {
      delay: 1150,
      value: {
        phase,
        x: target.x + Math.random() - 0.5,
        z: target.z + Math.random() - 0.5,
        iron: phase === 1,
        power: 1,
      },
    },
  ];
}
