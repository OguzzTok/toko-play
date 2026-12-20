import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRound, timeout, pass, move, view, score } from './engine.mjs';
import { hostView, phoneView, resultView } from './ui.mjs';
const players = Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, name: '<Kedi>' + i }));
const game = () => createRound(players, (items) => items.slice());

test('Gece Kaçışı • her engelde altın yolu ile 100 puan mümkün', () => {
  const r = game();
  r.gates.forEach(({ gold, at, barriers }, index) => {
    assert.ok(move(r, 'p0', { index, lane: gold, jump: barriers.includes(gold) }, at + 50).ok);
  });
  timeout(r);
  assert.equal(score(r).points('p0'), 100);
  assert.equal(score(r).points('p2'), 0);
  assert.equal(view(r, 'p0').escape.own.coins, 24);
  const state = { players, round: view(r, 'p0') };
  assert.doesNotMatch(hostView(state), /<Kedi>/);
  assert.match(resultView(state), /24 \/ 24/);
  assert.match(phoneView(state), /data-es-jump/);
});
test('Gece Kaçışı • zaman ve sıçrama denetimi', () => {
  const r = game(),
    tap = { index: 0, lane: 1, jump: true };
  const { at } = r.gates[0];
  for (const time of [0, at - 110, at + 600, NaN]) assert.equal(move(r, 'p0', tap, time).ok, false);
  assert.equal(move(r, 'late', tap, at).ok, false);
  assert.equal(move(r, 'p0', { ...tap, index: { toString: null } }, at).ok, false);
  assert.equal(move(r, 'p0', tap, at).ok, true);
  assert.equal(move(r, 'p0', tap, at).ok, false);
  assert.equal(move(r, 'p0', { ...tap, index: 1 }, r.gates[1].at).ok, false);
  assert.equal(move(r, 'p0', { ...tap, index: 3 }, r.gates[3].at).ok, true);
  timeout(r);
  assert.equal(move(r, 'p0', { ...tap, index: 9 }, r.gates[9].at).ok, false);
});
test('Gece Kaçışı • çarpışma seriyi sıfırlar, atlanan kapıdan seri kazanılmaz', () => {
  const r = game();
  const gate = r.gates[3];
  assert.deepEqual(pass(gate, gate.gold, false, 5), { gain: 0, coin: false, streak: 0 });
  assert.equal(pass(gate, gate.gold, true, 5).gain, 5);
  for (const index of [0, 1, 2, 4]) {
    const { gold, at } = r.gates[index];
    move(r, 'p1', { index, lane: gold, jump: false }, at);
  }
  assert.equal(view(r, 'p1').escape.own.combo, 1);
});
