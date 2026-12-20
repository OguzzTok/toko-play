import { subjects, example } from './sketches.mjs';

export const game = {
  id: 'ink',
  name: 'Kaçak Çizgi',
  group: 'Sabotaj',
  min: 3,
  demoPlayers: 4,
  span: '63 sn',
  description: 'Resmine biri fazladan bir çizgi ekledi. Dedektif onu bulabilecek mi?',
};
export const guide = [
  [
    'Sana gelen nesneyi en fazla üç çizgiyle anlat. Kalemi her kaldırdığında bir hakkın gider.',
    'Başkasının resmine tek bir yanıltıcı çizgi ekle. Aynı rengi kullanacaksın.',
    'Üçüncü resimde önce çizilen şeyi, sonra kaçak çizgiyi seç. Sonuçta yabancı çizgi kırmızıya döner.',
  ],
  'Resmin tanınırsa 35, nesneyi bilirsen 30, kaçak çizgiyi yakalarsan 15 puan alırsın. Eklediğin çizgi gözden kaçarsa 20 puan daha kazanırsın.',
];

const stages = [
  ['draw', 22000, 'Üç çizgiyle anlat'],
  ['forge', 13000, 'Araya bir çizgi sıkıştır'],
  ['solve', 19000, 'Hangi çizgi sonradan eklendi?'],
  ['show', 9000, 'Kaçak çizgiler'],
];
function setStage(r, index) {
  r.index = index;
  [r.phase, r.duration, r.prompt] = stages[index];
  r.ready.clear();
}
function sheetFor(r, id) {
  const i = r.ids.indexOf(id);
  return i < 0 ? null : r.sheets[(i - Math.min(2, r.index) + r.ids.length) % r.ids.length];
}
export function createRound(players, shuffle) {
  const ids = shuffle(players.map((p) => p.id));
  const order = shuffle(subjects);
  const sheets = ids.map((artist, i) => {
    const word = order[i];
    const others = shuffle(subjects.filter((x) => x !== word)).slice(0, 4);
    return {
      artist,
      word,
      options: shuffle([...others, word]),
      forger: ids[(i + 1) % ids.length],
      solver: ids[(i + 2) % ids.length],
      lines: [],
      fake: -1,
      answer: null,
      drawn: false,
    };
  });
  const r = { ids, sheets, shuffle, ready: new Set(), done: false };
  setStage(r, 0);
  return r;
}
function validLine(line) {
  if (!Array.isArray(line) || line.length < 4 || line.length > 120 || line.length % 2) return false;
  if (!line.every((x, i) => Number.isInteger(x) && x >= 0 && x <= (i % 2 ? 80 : 100))) return false;
  return line.some((n, i) => Math.abs(n - line[i % 2]) >= 2);
}
export function move(r, id, value) {
  const paper = sheetFor(r, id);
  const bad = { ok: false, error: 'Çizgiyi kontrol et.' };
  if (!paper || r.done || r.phase === 'show' || value?.phase !== r.phase || r.ready.has(id)) return bad;
  if (r.phase === 'solve') {
    const { guess, line } = value;
    if (!paper.options.includes(guess) || !Number.isInteger(line) || line < 0 || line >= paper.lines.length)
      return bad;
    paper.answer = { guess, line };
  } else {
    const { lines } = value;
    if (
      !Array.isArray(lines) ||
      !lines.length ||
      lines.length > (r.phase === 'draw' ? 3 : 1) ||
      !lines.every(validLine)
    )
      return bad;
    if (r.phase === 'draw') {
      paper.lines = lines.map((line) => line.slice());
      paper.drawn = true;
    } else paper.extra = lines[0].slice();
  }
  r.ready.add(id);
  const advance = r.ready.size === r.ids.length;
  if (advance) timeout(r);
  return { ok: true, advance };
}
export function timeout(r) {
  if (r.done) return;
  if (r.phase === 'show') {
    r.done = true;
    return;
  }
  for (const s of r.sheets) {
    if (r.phase === 'draw' && !s.drawn) s.lines = example(s.word);
    if (r.phase === 'forge') {
      const pos = r.shuffle(Array.from({ length: s.lines.length + 1 }, (_, i) => i))[0];
      s.fake = pos;
      s.lines.splice(pos, 0, s.extra || [12, 54, 28, 42, 51, 42, 70, 56, 86, 50]);
    }
  }
  setStage(r, r.index + 1);
}
export function view(r, id) {
  const sheet = sheetFor(r, id);
  const publicView = r.phase === 'show';
  const ready = r.ready.has(id);
  const ink = { phase: r.phase, ready, count: r.ready.size, total: r.ids.length };
  if (publicView)
    ink.gallery = r.sheets.map(({ artist, forger, solver, word, lines, fake, answer, drawn, extra }) => ({
      artist: drawn ? artist : null,
      forger: extra ? forger : null,
      solver,
      word,
      lines,
      fake,
      answer,
    }));
  else if (sheet) {
    if (r.phase === 'draw') ink.word = sheet.word;
    if (r.phase !== 'draw') ink.lines = sheet.lines;
    if (r.phase === 'solve') ink.options = sheet.options;
  }
  return { card: r.index * 2 + Number(ready), ink };
}
export function score(r) {
  const totals = new Map(r.ids.map((id) => [id, 0]));
  const add = (id, n) => totals.set(id, totals.get(id) + n);
  for (const s of r.sheets) {
    if (!s.answer) continue;
    if (s.answer.guess === s.word) {
      add(s.solver, 30);
      if (s.drawn) add(s.artist, 35);
    }
    if (s.answer.line === s.fake) add(s.solver, 15);
    else if (s.extra) add(s.forger, 20);
  }
  return { points: (id) => totals.get(id) ?? 0, result: {} };
}
export function botMoves(r, id) {
  const s = sheetFor(r, id);
  const { phase } = r;
  if (phase === 'draw') return [{ delay: 3500, value: { phase, lines: example(s.word) } }];
  if (phase === 'forge')
    return [
      {
        delay: 2700,
        value: {
          phase,
          lines: [
            r.shuffle([
              [18, 46, 7, 35, 30, 36, 41, 43],
              [38, 26, 52, 7, 69, 27],
              [10, 59, 33, 53, 65, 56, 91, 43],
            ])[0],
          ],
        },
      },
    ];
  if (phase !== 'solve') return [];
  // Compare the visible ink against the rehearsal sketchbook using coarse spatial occupancy.
  const bins = (lines) =>
    new Set(
      lines.flatMap((l) =>
        l.filter((_, i) => !(i % 2)).map((x, i) => Math.floor(x / 15) + 8 * Math.floor(l[i * 2 + 1] / 15)),
      ),
    );
  const samples = bins(s.lines);
  const similarity = (word) => {
    const ref = bins(example(word));
    return [...ref].filter((bin) => samples.has(bin)).length / (ref.size + samples.size);
  };
  const guess = [...s.options].sort((a, b) => similarity(b) - similarity(a))[0];
  const line = r.shuffle(s.lines.map((_, i) => i))[0];
  return [{ delay: 2900, value: { phase, guess, line } }];
}
