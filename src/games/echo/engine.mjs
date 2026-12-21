export const game = {
  id: 'echo',
  name: 'Hayalet Orkestra',
  group: 'Hafıza',
  min: 2,
  span: '57 sn',
  rapid: true,
  description: 'Hayaletleri dinle. Sonra sırayı düz, tersten ve aynadan çal.',
};
export const guide = [
  [
    'Parlayan hayaletlerin sırasını ezberle. Ses isteğe bağlı. Sıra sana gelince hayaletlere dokun veya 1–4 tuşlarını kullan.',
    'İlk diziyi aynen çal. İkinciyi son notadan başlayarak geriye doğru çal.',
    'Finalde sıra aynı, taraflar değişir. Sol üst yerine sağ üst, sol alt yerine sağ alt çal.',
  ],
  'Her doğru konum puan getirir. Eksiksiz çalarsan bölüm puanının son %25’ini de kazanırsın. Bölümler 24, 32 ve 44 puandır.',
];

const weights = [24, 32, 44];
const titles = ['Aynen çal', 'Tersten çal', 'Sağ ↔ Sol'];
const tempos = [780, 680, 610];
export const leadIn = 2050;

export function transform(notes, step) {
  if (step === 1) return notes.slice().reverse();
  if (step === 2) return notes.map((key) => key ^ 1);
  return notes.slice();
}

function begin(r) {
  r.phase = 'listen';
  r.tempo = tempos[r.step];
  r.prompt = 'Dinle · ' + titles[r.step];
  r.duration = leadIn + r.tempo * r.phrase.length + 500;
  for (const p of r.seats.values()) p.notes = [];
}

export function createRound(eligible, shuffle) {
  const phrases = [4, 5, 6].map((length) => {
    const notes = shuffle([0, 1, 2, 3]);
    while (notes.length < length) notes.push(shuffle([0, 1, 2, 3].filter((key) => key !== notes.at(-1)))[0]);
    return notes;
  });
  const r = {
    step: 0,
    phrases,
    phrase: phrases[0],
    done: false,
    seats: new Map(eligible.map(({ id }) => [id, { score: 0, hits: 0 }])),
  };
  begin(r);
  return r;
}

export function timeout(r) {
  if (r.done) return;
  if (r.phase === 'listen') {
    r.phase = 'play';
    r.prompt = titles[r.step];
    r.duration = 8500 + r.step * 800;
    return;
  }
  if (r.phase === 'play') {
    const goal = transform(r.phrase, r.step);
    for (const p of r.seats.values()) {
      const hits = p.notes.filter((key, i) => key === goal[i]).length;
      p.gain = Math.round(weights[r.step] * (hits === goal.length ? 1 : (0.75 * hits) / goal.length));
      p.hits += hits;
      p.score += p.gain;
    }
    r.phase = 'reveal';
    r.prompt = 'Doğru dizi';
    r.duration = 3500;
    return;
  }
  if (r.step === 2) r.done = true;
  else {
    r.phrase = r.phrases[++r.step];
    begin(r);
  }
}

export function move(r, id, value) {
  const p = r.seats.get(id);
  const key = value?.key;
  if (
    !p ||
    r.phase !== 'play' ||
    r.done ||
    value?.step !== r.step ||
    value?.index !== p.notes.length ||
    p.notes.length >= r.phrase.length ||
    !Number.isInteger(key) ||
    key < 0 ||
    key > 3
  )
    return { ok: false, error: 'Bu nota kaydedilemedi.' };
  p.notes.push(key);
  const advance = [...r.seats.values()].every((player) => player.notes.length === r.phrase.length);
  if (advance) timeout(r);
  return { ok: true, advance };
}

export function view(r, id) {
  const p = r.seats.get(id);
  const reveal = r.phase === 'reveal';
  return {
    card: r.step + ':' + r.phase,
    echo: {
      phase: r.phase,
      step: r.step,
      title: titles[r.step],
      tempo: r.tempo,
      length: r.phrase.length,
      ...(r.phase === 'listen' ? { melody: r.phrase.slice() } : {}),
      ...(reveal ? { goal: transform(r.phrase, r.step) } : {}),
      ...(p ? { notes: p.notes.slice() } : {}),
      band: [...r.seats].map(([id, p]) => ({
        id,
        hits: p.hits,
        filled: p.notes.length,
        ...(reveal ? { gain: p.gain } : {}),
      })),
    },
  };
}
export function score(r) {
  return { points: (id) => r.seats.get(id)?.score ?? 0, result: {} };
}
export function botMoves(r, id) {
  if (r.phase !== 'play' || !r.seats.has(id)) return [];
  return transform(r.phrase, r.step).map((note, index) => ({
    delay: 1300 + index * 680,
    value: { index, key: Math.random() < 0.82 ? note : note ^ 2, step: r.step },
  }));
}
