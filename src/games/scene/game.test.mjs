import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, move, timeout, score, view } from './engine.mjs';
import { phoneView, hostView, resultView } from './ui.mjs';

const players = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: String(i), name: '<img onerror=bad>' + i }));
const deal = (n) => createRound(players(n), (list) => list.slice());
const dots = [
  [96, 78],
  [170, 175],
  [290, 145],
];
const build = { phase: 'build', step: 0, dots };
const seek = { phase: 'seek', step: 0, point: dots[0] };

test('Only the author sees their set before the curtain opens', () => {
  const r = deal(3);
  assert.ok(move(r, '0', build).ok);
  assert.equal(view(r, null).scene.set, undefined);
  assert.equal(view(r, '4').scene.set, undefined);
  assert.equal(view(r, '0').scene.set.missing, undefined);
  assert.ok(!move(r, '0', build).ok);
  move(r, '1', build);
  assert.equal(move(r, '2', build).advance, true);
  assert.deepEqual(view(r, '1').scene.set.dots, [null, ...dots.slice(1)]);
  move(r, '1', seek);
  assert.equal(view(r, '0').scene.set.dots[0], null);
  assert.equal(view(r, null).scene.gallery, undefined);
  timeout(r);
  assert.equal(view(r, null).scene.gallery, undefined);
  assert.equal(view(r, '1').scene.set.dots[0], null);
  assert.ok(!move(r, '1', seek).ok);
  assert.equal(r.step, 1);
});

test('Invalid, overlapping or duplicate placements are rejected', () => {
  const r = deal(2);
  for (const value of [
    null,
    'build',
    seek,
    { ...build, dots: [[0, 0]] },
    { ...build, dots: dots.map(() => dots[0]) },
    { ...build, dots: [[-1, 130], ...dots.slice(1)] },
    { ...build, dots: [[NaN, 90], ...dots.slice(1)] },
  ]) {
    assert.equal(move(r, '0', value).ok, false);
  }
  assert.equal(move(r, 'outsider', build).ok, false);
  move(r, '0', build);
  move(r, '1', build);
  assert.equal(move(r, '1', build).ok, false);
  assert.equal(move(r, '1', { ...seek, point: [180, -7] }).ok, false);
  assert.equal(move(r, '1', seek).ok, true);
  assert.equal(move(r, '1', seek).ok, false);
});

test('Distance rewards detective and director separately', () => {
  const r = deal(2);
  r.ids.forEach((id) => move(r, id, build));
  move(r, '0', seek);
  move(r, '1', { ...seek, point: [300, 195] });
  assert.equal(score(r).points('0'), 70);
  assert.equal(score(r).points('1'), 30);
  assert.equal(r.phase, 'show');
  timeout(r);
  assert.ok(r.done);
});

test('All party sizes finish even on timeout and all placements stay bounded', () => {
  for (let n = 2; n <= 12; n++)
    for (const play of [true, false]) {
      const r = deal(n);
      for (let stage = 0; stage < 6 && !r.done; stage++) {
        const host = { players: players(n), round: view(r, null) };
        assert.doesNotMatch(hostView(host), /<img|undefined|NaN/);
        for (const id of r.ids) {
          const state = { players: players(n), round: view(r, id), self: { id } };
          assert.doesNotMatch(phoneView(state), /<img|undefined|NaN/);
          if (play && r.phase !== 'show')
            assert.equal(move(r, id, r.phase === 'build' ? build : { ...seek, step: r.step }).ok, true);
        }
        if (!play || host.round.scene.phase === 'show') timeout(r);
      }
      assert.ok(r.done);
      assert.doesNotMatch(resultView({ players: players(n), round: view(r, null) }), /<img|undefined|NaN/);
      for (const id of r.ids) assert.equal(score(r).points(id), play ? 100 : 0);
    }
});
