export const game = {
  id: 'scene',
  name: 'Kayıp Sahne',
  group: 'Yaratıcılık',
  min: 2,
  span: '33–46 sn',
  tone: 'peach',
  description: 'Üç kuklayla bir anı dondur. Rakibinin sahnesinden silinen parçayı bul.',
};

export const guide = [
  [
    'Cümleni üç kuklayı sürükleyerek canlandır. Sonra perdeyi aç.',
    'Rakibinin sahnesinde eksik bir kukla var. Cümleden ve kalan iki kukladan yerini tahmin et.',
    'Kesikli iz tahminini, düz çizgi gerçek yeri gösterir. En az üç kişiyseniz bir sahne daha çözersiniz.',
  ],
  'Yakın tahmin sana 70, sahneyi kurana 30 puana kadar kazandırır. Birden çok sahnede ortalama alınır. Süresinde gönderilmeyen hamle puan getirmez.',
];

// The first prop is the one that goes missing. The phone shuffles its position in the cast.
const scripts = [
  ['Kedi balığa taç taktı.', 'crown', 'fish', 'cat'],
  ['Hayalet, kedinin şapkasından çıktı.', 'ghost', 'hat', 'cat'],
  ['Kedi, ayı şapka diye taktı.', 'moon', 'cat', 'hat'],
  ['Balık, ayın ucunda uyuyor. Kedi pusuda.', 'fish', 'moon', 'cat'],
  ['Kral kedi balonu patlatmak üzere.', 'balloon', 'cat', 'crown'],
  ['Hayaletin şapkası aya uçtu.', 'hat', 'ghost', 'moon'],
  ['Kediyle balık bir kalbi paylaşıyor.', 'heart', 'fish', 'cat'],
  ['Balık bir hayalete âşık oldu.', 'heart', 'fish', 'ghost'],
  ['Kedi, kral hayaletin üstüne atladı.', 'cat', 'ghost', 'crown'],
  ['Büyücü kedi, şapkadan balık çıkardı.', 'fish', 'hat', 'cat'],
  ['Balık, kedinin balonunu ısırdı.', 'fish', 'cat', 'balloon'],
  ['Ay, kralla kedinin arasına girdi.', 'moon', 'crown', 'cat'],
  ['Kedi, hayaletin arkasına saklandı. Ay doğdu.', 'cat', 'ghost', 'moon'],
  ['Balık uçan balona tutunup ayı yakaladı.', 'balloon', 'fish', 'moon'],
  ['Kral hayalet aya taç takıyor.', 'crown', 'moon', 'ghost'],
  ['Kedinin şapkası balonun ipine takıldı.', 'hat', 'balloon', 'cat'],
  ['Balığın kalbi aya uçtu.', 'heart', 'moon', 'fish'],
  ['Hayalet balığı şapkasına sakladı.', 'hat', 'ghost', 'fish'],
  ['Balon, iki âşığın arasına girdi.', 'balloon', 'cat', 'ghost'],
  ['Kedi, aya çıkan balonun ipini çekti.', 'cat', 'balloon', 'moon'],
];

export const limits = { x: [44, 316], y: [48, 224] };
// If a director drops out, a legible understudy arrangement keeps the next player in the game.
const understudies = [
  [
    [136, 110],
    [136, 156],
    [250, 174],
  ],
  [
    [110, 95],
    [110, 156],
    [252, 177],
  ],
  [
    [101, 111],
    [101, 176],
    [241, 180],
  ],
  [
    [174, 113],
    [147, 152],
    [262, 177],
  ],
  [
    [205, 118],
    [130, 173],
    [130, 118],
  ],
  [
    [242, 98],
    [100, 174],
    [261, 133],
  ],
  [
    [180, 155],
    [249, 162],
    [111, 165],
  ],
  [
    [180, 140],
    [106, 178],
    [254, 166],
  ],
  [
    [170, 86],
    [202, 177],
    [202, 121],
  ],
  [
    [206, 124],
    [105, 179],
    [206, 172],
  ],
  [
    [224, 127],
    [103, 178],
    [178, 117],
  ],
  [
    [182, 150],
    [96, 155],
    [258, 155],
  ],
  [
    [140, 153],
    [169, 177],
    [264, 80],
  ],
  [
    [168, 79],
    [168, 145],
    [232, 91],
  ],
  [
    [228, 73],
    [228, 122],
    [136, 180],
  ],
  [
    [159, 161],
    [159, 111],
    [258, 174],
  ],
  [
    [191, 115],
    [104, 165],
    [240, 86],
  ],
  [
    [177, 142],
    [99, 173],
    [176, 179],
  ],
  [
    [178, 132],
    [98, 177],
    [262, 177],
  ],
  [
    [164, 159],
    [164, 101],
    [226, 91],
  ],
];
const initial = [
  [83, 179],
  [180, 179],
  [277, 179],
];
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const valid = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every((x, i) => Number.isInteger(x) && x >= limits[i ? 'y' : 'x'][0] && x <= limits[i ? 'y' : 'x'][1]);
const ready = (dots) =>
  Array.isArray(dots) &&
  dots.length === 3 &&
  dots.every((p, i) => valid(p) && dots.slice(0, i).every((other) => gap(p, other) >= 25)) &&
  dots.some((p, i) => gap(p, initial[i]) > 10);

export function createRound(players, shuffle) {
  const ids = shuffle(players.map((p) => p.id));
  const deck = shuffle(scripts);
  const sets = new Map(
    ids.map((id, i) => {
      const [title, missing, a, b] = deck[i];
      const cast = shuffle([missing, a, b]);
      const layout = understudies[scripts.indexOf(deck[i])];
      const fallback = cast.map((role) => layout[deck[i].indexOf(role) - 1]);
      return [id, { title, cast, missing: cast.indexOf(missing), dots: fallback, built: false }];
    }),
  );
  return {
    ids,
    sets,
    guesses: new Map(),
    results: [],
    step: 0,
    phase: 'build',
    prompt: 'Kuklalar sahnede',
    duration: 20000,
    done: false,
  };
}

function author(r, id) {
  return r.ids[(r.ids.indexOf(id) + r.step + 1) % r.ids.length];
}

function openSearch(r) {
  r.phase = 'seek';
  r.prompt = 'Hangi parça kayıp?';
  r.duration = 8000;
  r.guesses.clear();
}

function resolve(r) {
  const shots = r.ids.map((id) => {
    const writer = author(r, id);
    const set = r.sets.get(writer);
    const target = set.dots[set.missing];
    const guess = r.guesses.get(id);
    const accuracy = guess ? Math.max(0, 1 - Math.max(0, gap(guess, target) - 16) / 115) : 0;
    return {
      id,
      writer,
      guess,
      detective: Math.round(70 * accuracy),
      director: set.built ? Math.round(30 * accuracy) : 0,
    };
  });
  r.results.push(shots);
  // Keep every set under wraps until the second audience has also played.
  if (r.ids.length > 2 && r.step === 0) {
    r.step = 1;
    return openSearch(r);
  }
  r.step = 0;
  r.phase = 'show';
  r.prompt = 'Perde açılıyor!';
  r.duration = 5000;
}

export function timeout(r) {
  if (r.done) return;
  if (r.phase === 'build') return openSearch(r);
  if (r.phase === 'seek') return resolve(r);
  if (r.step + 1 < r.results.length) {
    r.step++;
    return;
  }
  r.done = true;
}

export function move(r, id, value) {
  const fail = (error) => ({ ok: false, error });
  if (r.done || !r.sets.has(id) || !value || value.phase !== r.phase || value.step !== r.step)
    return fail('Bu sahne kapandı.');
  if (r.phase === 'build') {
    const set = r.sets.get(id);
    if (set.built) return fail('Perden açıldı.');
    if (!ready(value.dots)) return fail('Kuklaları biraz ayır ve yerlerini değiştir.');
    set.dots = value.dots.map((p) => p.slice());
    set.built = true;
    const advance = [...r.sets.values()].every((s) => s.built);
    if (advance) openSearch(r);
    return { ok: true, advance };
  }
  if (r.phase !== 'seek' || r.guesses.has(id) || !valid(value.point))
    return fail('Kayıp kuklayı sahneye koy.');
  r.guesses.set(id, value.point.slice());
  const advance = r.guesses.size === r.ids.length;
  if (advance) resolve(r);
  return { ok: true, advance };
}

export function view(r, id) {
  const { phase, step, ids } = r;
  const mine = r.sets.has(id);
  const build = phase === 'build';
  const show = phase === 'show';
  const submitted = mine && (build ? r.sets.get(id).built : r.guesses.has(id));
  const scene = {
    phase,
    step,
    submitted,
    total: ids.length,
    ready: build ? [...r.sets.values()].filter((s) => s.built).length : r.guesses.size,
  };
  if (show) {
    const shots = r.results[step];
    scene.gallery = shots.map((shot) => ({ ...shot, ...r.sets.get(shot.writer) }));
  } else if (mine) {
    const writer = build ? id : author(r, id);
    const { cast, title, missing, dots, built } = r.sets.get(writer);
    scene.set = {
      cast,
      title,
      writer,
      built,
      dots: build
        ? built
          ? dots
          : initial
        : dots.map((p, i) => (i === missing ? r.guesses.get(id) || null : p)),
    };
    if (!build) scene.set.missing = missing;
  }
  return { card: build ? Number(submitted) : show ? 6 + step : 2 + step * 2 + Number(submitted), scene };
}

export function score(r) {
  return {
    points(id) {
      if (!r.results.length || !r.sets.has(id)) return 0;
      const gained = r.results.reduce(
        (sum, shots) =>
          sum + shots.find((s) => s.id === id).detective + shots.find((s) => s.writer === id).director,
        0,
      );
      return Math.round(gained / r.results.length);
    },
    result: {},
  };
}

export function botMoves(round, id) {
  const { phase, step } = view(round, id).scene;
  if (phase === 'build') return [{ delay: 1600, value: { phase, step, dots: round.sets.get(id).dots } }];
  if (phase === 'seek')
    return [{ delay: 1400, value: { phase, step, point: [100 + Math.round(Math.random() * 160), 130] } }];
  return [];
}
