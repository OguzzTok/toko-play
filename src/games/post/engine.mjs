export const game = {
  id: 'post',
  name: 'Gece Postası',
  group: 'Strateji',
  min: 2,
  span: '57 sn',
  tone: 'blue',
  description: 'Zeplinine gizli bir rota çiz, değerli postayı rakiplerinden önce kap.',
};

export const guide = [
  [
    'Merkezden üç bağlı durağa rota çiz. 14 saniyede Uçur’a bas.',
    'Paketi ilk varan kapar. Berabere kalırsanız bölüşürsünüz. Bir kez damga basıp damgasız rakiplerini geçebilirsin.',
    'Yıldızlı durağın boş olsa da sana +5 verir. Alınmayan paketlerin değeri her seferde 3 artar.',
  ],
  'Üç seferin sonunda en çok posta toplayan 100 puan alır. Diğerleri topladıkları değerle orantılı puan kazanır. Seferi kaçırırsan o seferden puan alamazsın.',
];

const planning = 14000;
const flying = 5000;
const inner = [1, 2, 3, 4, 5, 6];
const outer = [7, 8, 9, 10, 11, 12];

// Six spokes, then two concentric rings offset by half a sector.
const links = [inner];
for (let i = 0; i < inner.length; i++) {
  const prev = (i + 5) % 6;
  const next = (i + 1) % 6;
  links[inner[i]] = [inner[prev], inner[next], outer[prev], outer[i]];
  links[outer[i]] = [outer[prev], outer[next], inner[i], inner[next]];
}

export function destinations(route) {
  if (route.length >= 3) return [];
  return links[route.at(-1) || 0].filter((stop) => !route.includes(stop));
}

function prepare(r, shuffle) {
  const cargo = shuffle([3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9, 10]);
  const drop = shuffle(outer);
  return {
    cargo: [0, ...cargo],
    goals: new Map(r.ids.map((id, i) => [id, drop[i % drop.length]])),
  };
}

export function createRound(eligible, shuffle) {
  const ids = shuffle(eligible.map((p) => p.id));
  const stages = Array.from({ length: 3 }, () => prepare({ ids }, shuffle));
  return {
    ids,
    stages,
    index: 0,
    show: false,
    done: false,
    prompt: 'İlk sefer',
    duration: planning,
    picks: new Map(),
    rows: ids.map((id) => ({ id, spent: false, total: 0, deliveries: 0 })),
  };
}

function resolve(r) {
  const { cargo, goals } = r.stages[r.index];
  const claims = new Set();
  for (const row of r.rows) {
    const pick = r.picks.get(row.id);
    row.route = pick?.route || [];
    row.stamp = Boolean(pick?.stamp);
    row.spent ||= row.stamp;
    row.gains = [0, 0, 0];
    row.bonus = row.route.includes(goals.get(row.id)) ? 5 : 0;
  }
  for (let step = 0; step < 3; step++) {
    const arrivals = new Map();
    for (const row of r.rows) {
      const port = row.route[step];
      if (!port || claims.has(port)) continue;
      if (!arrivals.has(port)) arrivals.set(port, []);
      arrivals.get(port).push(row);
    }
    for (const [port, pilots] of arrivals) {
      const priority = pilots.filter((p) => p.stamp);
      const winners = priority.length ? priority : pilots;
      for (const p of winners) p.gains[step] = cargo[port] / winners.length;
      claims.add(port);
    }
  }
  for (const row of r.rows) {
    row.gain = row.gains.reduce((sum, n) => sum + n, row.bonus);
    row.deliveries += row.gains.filter((n) => n > 0).length;
    row.total += row.gain;
  }
  const next = r.stages[r.index + 1];
  if (next)
    cargo.forEach((value, i) => {
      if (i && !claims.has(i)) next.cargo[i] = value + 3;
    });
  r.show = true;
  r.prompt = 'Havada kapışma';
  r.duration = flying;
}

export function move(r, id, value) {
  const row = r.rows.find((p) => p.id === id);
  if (!row || r.done || r.show || r.picks.has(id) || value?.flight !== r.index) {
    return { ok: false, error: 'Bu sefer kapandı.' };
  }
  const { route, stamp } = value;
  if (typeof stamp !== 'boolean' || (stamp && row.spent)) return { ok: false, error: 'Damganı kullandın.' };
  if (!Array.isArray(route) || route.length !== 3) return { ok: false, error: 'Üç durak seç.' };
  for (let i = 0; i < 3; i++) {
    if (!destinations(route.slice(0, i)).includes(route[i]))
      return { ok: false, error: 'Bağlı durakları izle.' };
  }
  r.picks.set(id, { route: route.slice(), stamp });
  if (r.picks.size === r.ids.length) resolve(r);
  return { ok: true, advance: r.show };
}

export function timeout(r) {
  if (r.done) return;
  if (!r.show) return resolve(r);
  if (r.index === 2) {
    r.done = true;
    return;
  }
  r.index++;
  r.show = false;
  r.picks.clear();
  r.duration = planning;
  r.prompt = r.index === 1 ? 'İkinci sefer' : 'Son sefer';
}

export function view(r, id) {
  const { cargo, goals } = r.stages[r.index];
  const own = r.picks.get(id);
  return {
    card: r.index * 3 + (r.show ? 2 : Number(Boolean(own))),
    post: {
      index: r.index,
      cargo: cargo.slice(),
      goal: goals.get(id),
      own,
      reveal: r.show,
      rows: r.rows.map((row, color) => ({
        id: row.id,
        color,
        total: row.total,
        spent: row.spent,
        deliveries: row.deliveries,
        locked: r.picks.has(row.id),
        ...(r.show ? row : {}),
      })),
    },
  };
}

export function score(r) {
  const best = Math.max(...r.rows.map((p) => p.total));
  return {
    points: (id) => (best ? Math.round((100 * (r.rows.find((p) => p.id === id)?.total || 0)) / best) : 0),
    result: {},
  };
}

export function botMoves(round, id) {
  const post = view(round, id).post;
  if (post.reveal) return [];
  const route = [];
  for (let i = 0; i < 3; i++) {
    const next = destinations(route);
    route.push(next[Math.floor(Math.random() * next.length)]);
  }
  return [{ delay: 1500, value: { flight: post.index, route, stamp: post.index === 1 } }];
}
