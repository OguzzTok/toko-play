import assert from 'node:assert/strict';
import test from 'node:test';
import { accuracy, createRound, move, timeout, view, score, botMoves } from './engine.mjs';
import { phoneView, hostView, resultView } from './ui.mjs';

const players = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, team: i % 2 }));
const start = (n) => createRound(players(n), (a) => a.slice());

test('Doğru merkez, iki tutuş ve doğru gerginlik birlikte gerekli', () => {
  const net = { left: 34, right: 66, ready: true };
  assert.equal(accuracy(net, 50), 1);
  assert.equal(accuracy(net, 63), 0);
  assert.equal(accuracy({ ...net, ready: false }, 50), 0);
  assert.equal(accuracy({ ...net, left: 49, right: 51 }, 50), 0);
  assert.equal(accuracy({ ...net, left: 66, right: 34 }, 50), 0);
});

test('Taraflar değişir, eş tutuşlar ortalanır, bayat ve hatalı hamleler reddedilir', () => {
  const r = start(5);
  for (const x of [-1, 101, 1.1, NaN, '50']) assert.equal(move(r, 'p0', { jump: 0, x }).ok, false);
  assert.equal(move(r, 'outsider', { jump: 0, x: 1 }).ok, false);
  assert.ok(move(r, 'p0', { jump: 0, x: 20 }).ok);
  assert.ok(move(r, 'p4', { jump: 0, x: 40 }).ok);
  assert.equal(view(r, 'p0').circus.grip, 20);
  assert.equal(view(r, null).circus.grip, undefined);
  assert.equal(view(r, 'p1').circus.teams[0].left, 30);
  assert.equal(view(r, 'p0').circus.side, 0);
  timeout(r);
  assert.equal(move(r, 'p0', { jump: 0, x: 50 }).ok, false);
  timeout(r);
  assert.equal(view(r, 'p0').circus.side, 1);
  assert.equal(move(r, 'p0', { jump: 0, x: 50 }).ok, false);
});

test('Sekiz atlayışta 100 puan, hareketsiz oyuncuya sıfır', () => {
  for (let n = 4; n <= 12; n++) {
    const r = start(n);
    for (let jump = 0; jump < 8; jump++) {
      const goal = r.flights[jump].changes.at(-1).x;
      for (const p of players(n)) {
        if (p.team === 1) continue;
        const { side } = view(r, p.id).circus;
        assert.ok(move(r, p.id, { jump, x: goal + (side ? 16 : -16) }).ok);
        assert.ok(botMoves(r, p.id).every((m) => m.delay < r.duration));
      }
      timeout(r);
      timeout(r);
    }
    assert.equal(r.done, true);
    assert.equal(score(r).points('p0'), 100);
    assert.equal(score(r).points('p1'), 0);
    const state = { round: view(r, 'p0') };
    for (const render of [hostView, phoneView, resultView]) assert.ok(render(state).length);
  }
});
