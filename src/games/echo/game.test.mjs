import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRound, timeout, transform, move, view, score } from './engine.mjs';
import { hostView, resultView } from './ui.mjs';
const players = Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, name: '<Kedi>' + i }));
const game = () => createRound(players, (a) => a.slice());

test('Hayalet Orkestra • aynen, tersten ve aynadan', () => {
  const notes = [0, 1, 2, 3, 1];
  assert.deepEqual(transform(notes, 0), notes);
  assert.deepEqual(transform(notes, 1), [1, 3, 2, 1, 0]);
  assert.deepEqual(transform(notes, 2), [1, 0, 3, 2, 0]);
});
test('Hayalet Orkestra • dinlerken ve aynı konuma ikinci giriş reddedilir', () => {
  const r = game(),
    tap = { step: 0, index: 0, key: 2 };
  assert.equal(move(r, 'p0', tap).ok, false);
  timeout(r);
  for (const key of [-1, 5, '3', NaN]) assert.equal(move(r, 'p0', { ...tap, key }).ok, false);
  assert.equal(move(r, 'p0', { ...tap, index: 1 }).ok, false);
  assert.equal(move(r, 'p0', tap).ok, true);
  assert.equal(move(r, 'p0', tap).ok, false);
  for (const id of ['p1', null, 'late']) {
    const e = view(r, id).echo;
    assert.equal(e.melody, undefined);
    assert.equal(e.goal, undefined);
    assert.equal(e.notes?.length ?? 0, 0);
  }
  assert.deepEqual(view(r, 'p0').echo.notes, [2]);
});
test('Hayalet Orkestra • eksiksiz dizi 100, hareketsiz oyuncu 0 alır', () => {
  const r = game();
  for (let step = 0; step < 3; step++) {
    timeout(r);
    const goal = transform(r.phrase, step);
    goal.forEach((key, index) => assert.ok(move(r, 'p0', { step, index, key }).ok));
    timeout(r);
    assert.deepEqual(view(r, null).echo.goal, goal);
    timeout(r);
  }
  assert.ok(r.done);
  assert.equal(score(r).points('p0'), 100);
  assert.equal(score(r).points('p1'), 0);
  const state = { round: view(r, null), players };
  assert.doesNotMatch(hostView(state), /<Kedi>/);
  assert.match(resultView(state), /15 \/ 15/);
});
