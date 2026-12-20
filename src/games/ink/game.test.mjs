import test from 'node:test';
import assert from 'node:assert/strict';
import { botMoves, createRound, move, score, timeout, view } from './engine.mjs';
import { example, subjects } from './sketches.mjs';

const players = ['ali', 'eda', 'cem'].map((id) => ({ id }));
const copy = (items) => [...items];
const ready = (r, id) => move(r, id, botMoves(r, id)[0].value);

test('Kaçak Çizgi · çizer, sabotajcı ve dedektif ayrı. Çözüme kadar moderatör de cevabı göremez', () => {
  const r = createRound(players, copy);
  const [first] = r.sheets;
  assert.equal(view(r, 'ali').ink.word, first.word);
  assert.equal(view(r, null).ink.word, undefined);
  for (const id of r.ids) assert.ok(ready(r, id).ok);
  assert.equal(r.phase, 'forge');
  assert.deepEqual(view(r, 'eda').ink.lines, example(first.word));
  assert.equal(view(r, 'eda').ink.word, undefined);
  assert.equal(view(r, null).ink.lines, undefined);
  for (const id of r.ids) assert.ok(ready(r, id).ok);
  assert.equal(r.phase, 'solve');
  const choice = view(r, 'cem').ink;
  assert.equal(choice.lines.length, 4);
  assert.equal(choice.options.length, 5);
  assert.equal(choice.fake, undefined);
  assert.equal(choice.word, undefined);
  assert.equal(view(r, 'late').ink.options, undefined);
  assert.equal(view(r, null).ink.lines, undefined);
  for (const sheet of r.sheets) {
    const { solver, word } = sheet;
    const line = solver === 'cem' ? 1 : 0;
    assert.ok(move(r, solver, { phase: 'solve', guess: word, line }).ok);
  }
  assert.equal(view(r, null).ink.gallery[0].fake, 0);
  timeout(r);
  assert.equal(r.done, true);
  assert.deepEqual(r.ids.map(score(r).points), [80, 100, 65]);
});

test('Kalem girdileri sınırlandırılır, boş kalan kâğıtlar doldurulur ve hareketsiz oyuncuya puan verilmez', () => {
  const r = createRound(players, copy);
  for (const line of [
    [0, 0],
    [0, 0, 101, 80],
    [3, 3, 3, 3],
    [0, 0.1, 1, 2],
    [0, 0, 4, NaN],
    Array(122).fill(0),
  ]) {
    assert.equal(move(r, 'ali', { phase: 'draw', lines: [line] }).ok, false);
  }
  for (const word of subjects) {
    const fresh = createRound(players, copy);
    assert.equal(move(fresh, 'ali', { phase: 'draw', lines: example(word) }).ok, true, word);
  }
  assert.equal(ready(r, 'ali').ok, true);
  assert.equal(ready(r, 'ali').ok, false);
  timeout(r);
  assert.equal(move(r, 'eda', { phase: 'draw', lines: [[1, 1, 5, 5]] }).ok, false);
  timeout(r);
  assert.equal(view(r, 'ali').ink.lines.length, 4);
  assert.equal(move(r, 'ali', { phase: 'solve', guess: 'hatalı', line: 0 }).ok, false);
  timeout(r);
  timeout(r);
  assert.deepEqual(r.ids.map(score(r).points), [0, 0, 0]);
});
