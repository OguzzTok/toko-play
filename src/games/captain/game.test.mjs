import assert from 'node:assert/strict';
import test from 'node:test';
import { createRound, move, timeout, score, view, botMoves } from './engine.mjs';
import { phoneView, hostView, resultView } from './ui.mjs';

const players = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, team: i % 2, name: '<i>' + i }));
const start = (n) => createRound(players(n), (a) => a.slice());
const route = { leg: 0, route: [2, 2, 2, 2, 2] };

test('Harita yalnız sorumlu gözcüye, işaret yalnız ekibine görünür', () => {
  const r = start(6);
  const read = (id) => view(r, id).captain;
  assert.equal(read(null).map, undefined);
  assert.equal(read('outsider').map, undefined);
  assert.equal(read('p0').map.flat().filter(Boolean).length, 0);
  assert.deepEqual(read('p2').map[0], r.teams[0].map[0]);
  assert.equal(read('p4').map[0][0], null);
  assert.equal(move(r, 'p4', { leg: 0, x: 0, y: 0 }).ok, false);
  assert.ok(move(r, 'p2', { leg: 0, x: 0, y: 0 }).ok);
  assert.equal(read('p0').map[0][0], r.teams[0].map[0][0]);
  assert.equal(read('p1').map[0][0], null);
  assert.equal(read('p3').signals[0], null);
  assert.equal(read(null).teams[0].route, undefined);
});

test('Dümen sırası, rota ve geçiş doğrulanır', () => {
  const r = start(4);
  for (const val of [
    null,
    { leg: 0, route: [4, 3, 2, 1, 0] },
    { leg: 1, route: route.route },
    { leg: 0, route: Array(5) },
  ])
    assert.equal(move(r, 'p0', val).ok, false);
  assert.equal(move(r, 'p3', route).ok, false);
  assert.equal(move(r, 'p0', route).advance, false);
  assert.equal(move(r, 'p0', route).ok, false);
  assert.equal(move(r, 'p1', route).advance, true);
  assert.equal(view(r, null).captain.teams[0].route.length, 5);
  timeout(r);
  assert.equal(view(r, 'p2').captain.teams[0].captain, 'p2');
  assert.equal(move(r, 'p2', route).ok, false);
});

test('Dengeli ve tek sayılı masalarda süre biter, katılmayan ödül alamaz', () => {
  for (let n = 4; n <= 12; n++) {
    const r = start(n);
    for (let i = 0; i < 3; i++) {
      for (const p of players(n).reverse()) {
        if (p.id === 'p0') continue;
        for (const act of botMoves(r, p.id))
          move(r, p.id, typeof act.value === 'function' ? act.value() : act.value);
      }
      if (!r.reveal) timeout(r);
      timeout(r);
    }
    assert.ok(r.done);
    assert.equal(score(r).points('p0'), 0);
    for (const p of players(n)) assert.ok(score(r).points(p.id) >= 0 && score(r).points(p.id) <= 100);
    const state = { players: players(n), round: view(r, 'p1'), self: { id: 'p1' } };
    for (const render of [phoneView, hostView, resultView]) assert.doesNotMatch(render(state), /<i>1/);
  }
});
