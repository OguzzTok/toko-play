import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boards, trace, createRound, move, view, timeout, score } from './engine.mjs';
import { hostView, phoneView, resultView } from './ui.mjs';
const players = Array.from({ length: 12 }, (_, i) => ({ id: String(i), name: '<Kedi>' + i }));
const game = () => createRound(players, (a) => a.slice());

test('Işık Ustası • 12 tahta da çözülebilir, zorluk kademeli artar', () => {
  boards.forEach((pack, step) =>
    pack.forEach((board) => {
      assert.equal(trace(board, board.initial).stars.length, 0);
      assert.ok(trace(board, board.solution).solved);
      const changes = [3, 5, 6][step];
      for (let code = 0; code < 2 ** board.mirrors.length; code++) {
        const distance = (code ^ board.initial).toString(2).replaceAll('0', '').length;
        if (distance < changes) assert.equal(trace(board, code).solved, false);
      }
    }),
  );
});
test('Işık Ustası • bitmeyen çözüm gizli kalır ve yanlış hamleler reddedilir', () => {
  const r = game();
  for (const index of [999, -1, NaN, 3.1, '3', null])
    assert.equal(move(r, '0', { step: 0, index }, 10).ok, false);
  assert.equal(move(r, '0', { step: 2, index: 0 }, 10).ok, false);
  assert.equal(move(r, 'late', { step: 0, index: 0 }, 10).ok, false);
  assert.ok(move(r, '0', { step: 0, index: 0 }, 10).ok);
  for (const id of [null, 'late', '1']) {
    const state = view(r, id).mirror;
    assert.equal(state.board.solution, undefined);
    assert.equal(state.bits, r.board.initial);
  }
  assert.notEqual(view(r, '0').mirror.bits, r.board.initial);
});
test('Işık Ustası • üç aşamada çözüm, açıklama ve on iki oyuncu', () => {
  const r = game();
  for (let step = 0; step < 3; step++) {
    for (const [index] of r.board.mirrors.entries()) {
      if ((r.board.solution ^ r.board.initial) & (1 << index)) move(r, '0', { step, index }, 5000);
    }
    assert.equal(view(r, '0').mirror.own.solved, true);
    assert.equal(move(r, '0', { step, index: 0 }, 6000).ok, false);
    timeout(r);
    assert.equal(view(r, null).mirror.bits, r.board.solution);
    timeout(r);
  }
  assert.ok(r.done);
  assert.ok(score(r).points('0') > 80);
  assert.equal(score(r).points('1'), 0);
  const state = { round: view(r, '0'), players, self: { id: '0' } };
  assert.match(phoneView(state), /mi-hall/);
  assert.doesNotMatch(hostView(state), /<Kedi>/);
  assert.match(resultView(state), /3 \/ 3/);
});
