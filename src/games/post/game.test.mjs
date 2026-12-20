import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, move, score, timeout, view, destinations } from './engine.mjs';
import { hostView, phoneView, resultView } from './ui.mjs';

const players = Array.from({ length: 12 }, (_, i) => ({ id: String(i), name: '<img>' + i }));
const game = (n = 2) => createRound(players.slice(0, n), (a) => a);
const pick = (route, stamp = false, flight = 0) => ({ flight, route, stamp });

test('Gece Postası — invalid routes, late submissions and secrecy', () => {
  const r = game();
  for (const route of [[9, 1, 2], [1, 2, 1], [1, 3, 4], [1], [1, 2, 3, 4], [1, 2, '8'], null, 'abc']) {
    assert.equal(move(r, '0', pick(route)).ok, false);
  }
  assert.equal(move(r, '99', pick([1, 2, 8])).ok, false);
  assert.equal(move(r, '0', pick([1, 2, 8], true)).ok, true);
  assert.equal(move(r, '0', pick([1, 2, 3])).ok, false);
  for (const id of ['1', null, 'spectator']) {
    const snap = view(r, id).post;
    assert.equal(snap.own, undefined);
    assert.equal(snap.rows[0].route, undefined);
    assert.equal(snap.rows[0].spent, false);
    assert.notEqual(snap.goal, 7);
  }
  timeout(r);
  assert.equal(view(r, null).post.rows[0].spent, true);
  timeout(r);
  assert.equal(move(r, '0', pick([1, 2, 8])).ok, false);
  assert.equal(move(r, '0', pick([1, 2, 8], true, 1)).ok, false);
});

test('Gece Postası — stamp breaks ties, delayed arrivals lose, special delivery still pays', () => {
  const r = game();
  move(r, '0', pick([1, 2, 8], true));
  assert.equal(move(r, '1', pick([3, 2, 8])).advance, true);
  assert.deepEqual(r.rows[0].gains, [3, 4, 7]);
  assert.deepEqual(r.rows[1].gains, [4, 0, 0]);
  assert.equal(r.rows[1].bonus, 5);
  timeout(r);
  assert.equal(view(r, '1').post.cargo[9], 10);
  move(r, '1', pick([2, 3, 4], false, 1));
  move(r, '0', pick([1, 2, 3], false, 1));
  assert.deepEqual(r.rows[0].gains, [3, 0, 0]);
});

test('Gece Postası — simultaneous parcels split for every player count, all routes extend', () => {
  for (const a of destinations([])) for (const b of destinations([a])) assert.ok(destinations([a, b]).length);
  for (let n = 2; n <= 12; n++) {
    const r = game(n);
    for (let i = 0; i < n; i++) move(r, String(i), pick([1, 2, 8]));
    assert.equal(r.rows[0].gains[0], 3 / n);
    assert.equal(r.rows[0].deliveries, 3);
    for (let i = 0; i < 5; i++) timeout(r);
    assert.ok(r.done);
    assert.equal(score(r).points('1'), 100);
  }
});

test('Gece Postası — escaped names, timeout and renderer', () => {
  const r = game();
  for (let i = 0; i < 6; i++) {
    const state = { players, round: view(r, null) };
    assert.doesNotMatch(hostView(state), /<img>|NaN|undefined/);
    assert.doesNotMatch(
      phoneView({ ...state, self: players[0], round: view(r, '0') }),
      /<img>|NaN|undefined/,
    );
    timeout(r);
  }
  assert.equal(score(r).points('0'), 0);
  assert.equal(resultView({ players, round: view(r, null) }), '');
});
