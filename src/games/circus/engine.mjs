export const game = {
  id: 'circus',
  name: 'Cambazlar',
  group: 'Takım',
  min: 4,
  team: true,
  rapid: true,
  demoPlayers: 4,
  span: '55 sn',
  description: 'Ağın iki ucunu takımınla tut. Rüzgâr değişmeden kediyi yakala.',
};
export const guide = [
  [
    'Ağın bir ucunu sürüklüyorsun. Eşin diğer ucu tutuyor. Altın işaretli ucu kesikli iniş halkasının kendi tarafına getir.',
    'İki ucu da halkanın kenarlarına hizalayın. Ağ yeşile dönünce hazır! Aynı ucu tutanların hamleleri ortalanır.',
    'Rüzgâr halkayı kaydırabilir. Sekiz atlayış boyunca taraflar değişir, uçuş kısalır. Son ana kadar takip et.',
  ],
  'Merkez ve gerginlik isabeti puanı belirler. İki taraf da oynamalı. İlk iki atlayış 8, sonrakiler 11, 14 ve 17 puan değerinde. Hiç oynamayan puan alamaz.',
];

export const half = 16;
const prizes = [8, 8, 11, 11, 14, 14, 17, 17];
const durations = [7000, 6000, 5300, 5000, 4600, 4400, 4200, 4000];
const mean = (values) => values.reduce((total, v) => total + v, 0) / values.length;
const clamp = (value) => Math.max(18, Math.min(82, value));

function flight(index, shuffle) {
  const direction = shuffle([-1, 1])[0];
  const goal = shuffle([21, 30, 39, 48, 57, 66, 75, 80])[0];
  const initial = clamp(goal - direction * (index < 2 ? 0 : index < 4 ? 12 : 21));
  const changes = [{ at: 0, x: initial }];
  if (index > 1) changes.push({ at: 0.45, x: index < 6 ? goal : clamp(goal + 13 * direction) });
  if (index > 5) changes.push({ at: 0.72, x: goal });
  return { origin: direction === 1 ? 7 : 93, changes };
}

function begin(r) {
  r.duration = durations[r.jump];
  r.reveal = false;
  r.prompt = r.jump < 2 ? 'Ağı gerin' : r.jump < 6 ? 'Rüzgâra dikkat' : 'Çifte rüzgâr';
  for (const team of r.teams) {
    team.grips = new Map();
    team.gain = 0;
    team.caught = false;
  }
}

export function createRound(players, shuffle) {
  const teams = [0, 1].map((index) => ({
    ids: players.filter((p) => p.team === index).map((p) => p.id),
    total: 0,
    saves: 0,
    active: new Set(),
  }));
  const r = { jump: 0, done: false, teams, flights: prizes.map((_, i) => flight(i, shuffle)) };
  begin(r);
  return r;
}

const side = (team, id, jump) => (team.ids.indexOf(id) + jump) % 2;
function net(team, jump) {
  const ends = [[], []];
  for (const [id, x] of team.grips) ends[side(team, id, jump)].push(x);
  return {
    left: ends[0].length ? mean(ends[0]) : 25,
    right: ends[1].length ? mean(ends[1]) : 75,
    ready: ends.every((list) => list.length > 0),
  };
}

export function accuracy({ left, right, ready }, goal) {
  const miss = Math.abs((left + right) / 2 - goal);
  const slack = Math.abs((right - left) / 2 - half);
  if (!ready || miss > 11 || slack > 10) return 0;
  return Math.max(0.2, 1 - Math.max(0, miss - 2) * 0.06 - Math.max(0, slack - 2) * 0.047);
}

export function move(r, id, value) {
  const team = r.teams.find((t) => t.ids.includes(id));
  const invalid = { ok: false, error: 'Ağı geçerli bir konuma çek.' };
  if (!team || r.done || r.reveal || value?.jump !== r.jump) return invalid;
  const x = value.x;
  if (!Number.isInteger(x) || x < 0 || x > 100) return invalid;
  team.grips.set(id, x);
  team.active.add(id);
  return { ok: true };
}

export function timeout(r) {
  if (r.done) return;
  if (r.reveal) {
    if (r.jump === prizes.length - 1) r.done = true;
    else {
      r.jump++;
      begin(r);
    }
    return;
  }
  const goal = r.flights[r.jump].changes.at(-1).x;
  for (const team of r.teams) {
    const quality = accuracy(net(team, r.jump), goal);
    team.gain = Math.round(prizes[r.jump] * quality);
    team.caught = quality > 0;
    if (team.caught) team.saves++;
    team.total += team.gain;
  }
  r.reveal = true;
  r.duration = 1800;
  r.prompt = 'İniş!';
}

export function view(r, id) {
  const own = r.teams.findIndex((t) => t.ids.includes(id));
  const team = r.teams[own];
  const teams = r.teams.map((t) => ({
    crew: t.ids.slice(),
    ...net(t, r.jump),
    total: t.total,
    gain: t.gain,
    saves: t.saves,
    caught: t.caught,
  }));
  const flight = r.flights[r.jump];
  return {
    card: r.jump * 2 + Number(r.reveal),
    circus: {
      own,
      teams,
      jump: r.jump,
      reveal: r.reveal,
      prize: prizes[r.jump],
      origin: flight.origin,
      changes: flight.changes.map((c) => ({ ...c })),
      ...(team ? { side: side(team, id, r.jump), grip: team.grips.get(id) } : {}),
    },
  };
}
export function score(r) {
  return { points: (id) => r.teams.find((t) => t.active.has(id))?.total || 0, result: {} };
}
export function botMoves(r, id) {
  const team = r.teams.find((t) => t.ids.includes(id));
  if (!team || r.reveal || r.done) return [];
  const offset = side(team, id, r.jump) ? half : -half;
  return r.flights[r.jump].changes.map(({ at, x }) => ({
    delay: Math.round(at * r.duration + 420 + Math.random() * 490),
    value: {
      jump: r.jump,
      x: Math.max(0, Math.min(100, x + offset + Math.round((Math.random() - 0.5) * 14))),
    },
  }));
}
