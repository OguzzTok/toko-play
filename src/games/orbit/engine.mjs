import { fly, sky } from './physics.mjs';

export const game = {
  id: 'orbit',
  name: 'Ay Avcısı',
  group: 'Yörünge',
  min: 2,
  demoPlayers: 4,
  span: '69 sn',
  description: 'Roketini gezegenlerin çekimiyle döndür. Yıldızlara ilk sen ulaş.',
};
export const guide = [
  [
    'Gökyüzüne dokunarak yönü belirle. İzi izle, itişi değiştir. Gezegenlere çarparsan uçuşun biter.',
    'Roketler aynı anda kalkar. Yıldızın üzerindeki puanı ilk varan kapar, arkadan gelen yarısını alır.',
    'Üç uçuştan yalnız birinde ×2 kullanabilirsin. Onu en iyi rotana sakla.',
  ],
  'En çok yıldız puanı toplayan 100, diğerleri topladıkları oranda puan alır. Aynı anda varanlar tam puan kazanır.',
];

function prepare(r) {
  r.field = sky(r.leg, r.shuffle([true, false])[0], r.shuffle);
  r.shots = new Map();
  r.phase = 'aim';
  r.prompt = 'Yıldızlara yarış · ' + (r.leg + 1) + '/3';
  r.duration = 18000;
}
export function createRound(players, shuffle) {
  const r = {
    shuffle,
    leg: 0,
    done: false,
    pilots: players.map(({ id }, color) => ({ id, color, total: 0, used: false })),
  };
  prepare(r);
  return r;
}
export function move(r, id, shot) {
  const pilot = r.pilots.find((p) => p.id === id);
  if (
    r.done ||
    !pilot ||
    r.phase !== 'aim' ||
    shot?.leg !== r.leg ||
    r.shots.has(id) ||
    !Number.isInteger(shot.angle) ||
    Math.abs(shot.angle) > 65 ||
    !Number.isInteger(shot.power) ||
    shot.power < 0 ||
    shot.power > 100 ||
    typeof shot.double !== 'boolean' ||
    (shot.double && pilot.used)
  )
    return { ok: false, error: 'Atış geçersiz.' };
  const { angle, power, double } = shot;
  r.shots.set(id, { angle, power, double });
  if (double) pilot.used = true;
  const advance = r.shots.size === r.pilots.length;
  if (advance) timeout(r);
  return { ok: true, advance };
}

function race(r) {
  const flights = r.pilots.map((p) => (r.shots.has(p.id) ? fly(r.field, r.shots.get(p.id)) : null));
  const first = r.field.stars.map((_, index) => Math.min(...flights.map((f) => f?.hits[index] ?? Infinity)));
  r.racers = r.pilots.map((pilot, i) => {
    const shot = r.shots.get(pilot.id);
    const prizes = [];
    flights[i]?.hits.forEach((step, index) => {
      const amount = r.field.stars[index].value * (step === first[index] ? 1 : 0.5) * (shot.double ? 2 : 1);
      prizes.push({ index, step, amount });
    });
    const earned = prizes.reduce((sum, p) => sum + p.amount, 0);
    pilot.total += earned;
    return { id: pilot.id, color: pilot.color, shot, prizes, earned, total: pilot.total };
  });
}
export function timeout(r) {
  if (r.done) return;
  if (r.phase === 'aim') {
    race(r);
    r.phase = 'race';
    r.duration = 5000;
    r.prompt = 'Kalkış!';
  } else if (r.leg === 2) r.done = true;
  else {
    r.leg++;
    prepare(r);
  }
}

export function view(r, id) {
  const pilot = r.pilots.find((p) => p.id === id);
  const race = r.phase === 'race';
  const own = r.shots.get(id);
  return {
    card: r.leg * 3 + (race ? 2 : Number(!!own)),
    orbit: {
      leg: r.leg,
      field: r.field,
      pending: r.pilots.length - r.shots.size,
      pilot,
      own,
      racers: race ? r.racers : undefined,
      standings: r.pilots.map(({ id, total, color }) => ({ id, total, color })),
    },
  };
}
export function score(r) {
  const best = Math.max(1, ...r.pilots.map((p) => p.total));
  return {
    points: (id) => Math.round(((r.pilots.find((p) => p.id === id)?.total ?? 0) * 100) / best),
    result: {},
  };
}

export function botMoves(r, id) {
  if (r.phase !== 'aim') return [];
  const pilot = r.pilots.find((p) => p.id === id);
  // Different pilots explore different sectors without looking at human moves.
  const candidates = [];
  for (let angle = -54 + (pilot.color % 6); angle < 55; angle += 6) {
    for (const power of [42, 73, 97]) {
      const hits = fly(r.field, { angle, power }).hits;
      const value = hits.reduce((sum, _, i) => sum + r.field.stars[i].value, 0);
      candidates.push({ angle, power, value });
    }
  }
  const top = candidates.sort((a, b) => b.value - a.value).slice(0, 5);
  const { angle, power } = r.shuffle(top)[0];
  return [
    {
      delay: 3700 + 290 * pilot.color,
      value: { angle, power, leg: r.leg, double: pilot.color % 3 === r.leg },
    },
  ];
}
