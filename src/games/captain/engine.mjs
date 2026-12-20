export const game = {
  id: 'captain',
  name: 'Kör Kaptan',
  group: 'Takım',
  team: true,
  min: 4,
  demoPlayers: 4,
  rapid: true,
  span: '77 sn',
  description: 'Gözcüler gizli haritayı paylaşıyor. Kaptan hazineye varabilecek mi?',
};

export const guide = [
  [
    'Gözcüysen aydınlık sütunlarının her birinde bir kareye dokun. İşaretin sadece ekibine görünür. Mayınları kaptana seslenerek bildir.',
    'Kaptansan soldan sağa, her sütunda bir kare seç. Düz veya çapraz ilerle. Önceki kareye dokunarak rotanı değiştir.',
    'Yelken açmadan önce ekibini dinle. Üç seferde kaptan değişir, süre kısalır. Kaptan yetişemezse işaretler gemiyi yönlendirir.',
  ],
  'Sandık 6, altın 3, açık deniz 1, mayın −5. En iyi rotaya oranla üç seferde en çok 25, 30 ve 45 puan kazanırsınız. Hiç hamle yapmayan puan alamaz.',
];

const legs = [
  { width: 5, duration: 24000, prize: 25, column: [6, 3, 1, 1, -5] },
  { width: 5, duration: 20000, prize: 30, column: [6, 3, 1, -5, -5] },
  { width: 6, duration: 18000, prize: 45, column: [6, 3, -5, -5, -5] },
];

export const startLane = 2;
export function legal(path, lane) {
  return Number.isInteger(lane) && lane >= 0 && lane < 5 && Math.abs(lane - (path.at(-1) ?? startLane)) <= 1;
}

// Best reachable reward per ending lane. Unknown cells are neutral for the autopilot.
function bestPath(map) {
  let paths = [{ route: [], value: 0 }];
  for (const column of map) {
    paths = column
      .map((tile, lane) => {
        const best = paths.filter((p) => legal(p.route, lane)).sort((a, b) => b.value - a.value)[0];
        return best && { route: [...best.route, lane], value: best.value + (tile ?? 0) };
      })
      .filter(Boolean);
  }
  return paths.sort((a, b) => b.value - a.value)[0];
}

function waters(leg, shuffle) {
  // Guarantee at least one profitable, navigable route even with an unlucky shuffle.
  const safe = [];
  return Array.from({ length: leg.width }, () => {
    const column = shuffle(leg.column);
    const lane = shuffle([0, 1, 2, 3, 4].filter((y) => legal(safe, y)))[0];
    const gold = column.indexOf(3);
    if (column[lane] < 3) [column[gold], column[lane]] = [column[lane], column[gold]];
    safe.push(lane);
    return column;
  });
}

function begin(r) {
  const leg = legs[r.leg];
  r.duration = leg.duration;
  r.prompt = ['İlk sefer', 'Mayın tarlası', 'Son geçit'][r.leg];
  r.reveal = false;
  const map = r.maps[r.leg];
  for (const [index, team] of r.teams.entries()) {
    // Mirror the two courses to give each crew the same attainable maximum.
    team.map = index === 0 ? map : map.map((c) => c.slice().reverse());
    team.captain = team.crew[r.leg % team.crew.length];
    const lookouts = team.crew.filter((id) => id !== team.captain);
    team.owners = map.map((_, i) => lookouts[i % lookouts.length]);
    team.signals = map.map(() => null);
    team.route = null;
    team.gain = 0;
  }
}

export function createRound(players, shuffle) {
  const teams = [0, 1].map((index) => ({
    crew: players.filter((p) => p.team === index).map((p) => p.id),
    total: 0,
    active: new Set(),
    log: [],
  }));
  const r = { teams, maps: legs.map((leg) => waters(leg, shuffle)), leg: 0, done: false };
  begin(r);
  return r;
}

function compass(team) {
  return team.map.map((col, x) => col.map((value, y) => (team.signals[x] === y ? value : null)));
}

function sail(r) {
  const leg = legs[r.leg];
  const maximum = bestPath(r.maps[r.leg]).value;
  for (const team of r.teams) {
    if (!team.route && team.signals.some((y) => y !== null)) team.route = bestPath(compass(team)).route;
    const value = (team.route || []).reduce((sum, y, x) => sum + team.map[x][y], 0);
    team.gain = Math.round((leg.prize * Math.max(0, value)) / maximum);
    team.total += team.gain;
    team.log.push(team.gain);
  }
  r.reveal = true;
  r.duration = 5000;
  r.prompt = 'Pruva açık!';
}

export function move(r, id, value) {
  const team = r.teams.find((t) => t.crew.includes(id));
  const error = { ok: false, error: 'Hamle geçersiz.' };
  if (!team || r.done || r.reveal || value?.leg !== r.leg || team.route) return error;
  if (id === team.captain) {
    const path = value.route;
    if (!Array.isArray(path) || path.length !== team.map.length) return error;
    for (let x = 0; x < path.length; x++) if (!legal(path.slice(0, x), path[x])) return error;
    team.route = path.slice();
  } else {
    const { x, y } = value;
    if (!Number.isInteger(x) || team.owners[x] !== id || !Number.isInteger(y) || y < 0 || y > 4) return error;
    if (team.signals[x] === y) return error;
    team.signals[x] = y;
  }
  team.active.add(id);
  if (r.teams.every((t) => t.route)) sail(r);
  return { ok: true, advance: r.reveal };
}

export function timeout(r) {
  if (r.done) return;
  if (!r.reveal) return sail(r);
  if (r.leg === legs.length - 1) r.done = true;
  else {
    r.leg++;
    begin(r);
  }
}

export function view(r, id) {
  const own = r.teams.findIndex((t) => t.crew.includes(id));
  const team = r.teams[own];
  const teams = r.teams.map((t) => ({
    crew: t.crew.slice(),
    captain: t.captain,
    total: t.total,
    log: t.log.slice(),
    locked: !!t.route,
    ...(r.reveal
      ? { map: t.map.map((col) => col.slice()), route: t.route?.slice() || [], gain: t.gain }
      : {}),
  }));
  const data = { leg: r.leg, reveal: r.reveal, teams, own };
  if (team && !r.reveal) {
    data.signals = team.signals.slice();
    data.map = compass(team);
    data.watch = team.owners.map((owner) => owner === id);
    data.watch.forEach((yes, x) => {
      if (yes) data.map[x] = team.map[x].slice();
    });
    data.route = team.route?.slice() || [];
  }
  return { card: r.leg * 3 + (r.reveal ? 2 : Number(!!team?.route)), captain: data };
}

export function score(r) {
  return { points: (id) => r.teams.find((team) => team.active.has(id))?.total || 0, result: {} };
}

export function botMoves(r, id) {
  if (r.done || r.reveal) return [];
  const team = r.teams.find((t) => t.crew.includes(id));
  if (!team) return [];
  const leg = r.leg;
  if (team.captain === id) {
    // Decide on the bell, using only signals that the captain was allowed to see.
    return [
      { delay: Math.round(r.duration * 0.68), value: () => ({ leg, route: bestPath(compass(team)).route }) },
    ];
  }
  const plans = [];
  let previous = startLane;
  team.owners.forEach((owner, x) => {
    if (owner !== id) return;
    const column = team.map[x];
    const value = (y) => column[y] - 4 * Math.max(0, Math.abs(previous - y) - 1);
    const y = [0, 1, 2, 3, 4].sort((a, b) => value(b) - value(a))[0];
    plans.push({ delay: 700 + x * 710, value: { leg, x, y } });
    previous = y;
  });
  return plans;
}
