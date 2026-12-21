import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, move, timeout, view, simulate, radius, ball, score } from './engine.mjs';

const create = (n = 2) =>
  createRound(
    Array.from({ length: n }, (_, i) => ({ id: i + 1 })),
    (list) => list.slice(),
  );
const aim = { phase: 0, x: 0, z: 0, iron: false, power: 1 };

test('Nişan gizli kalır ve her atışta yalnızca bir hamle kabul edilir', () => {
  const r = create();
  // Isolate the head-on collision. A bumper can deflect both shots before contact.
  r.pegs = [];
  for (const bad of [{ phase: 1 }, { x: NaN }, { x: 4, z: 4 }, { power: 99 }, { iron: 'true' }]) {
    assert.equal(move(r, 1, { ...aim, ...bad }).ok, false);
  }
  assert.equal(move(r, 3, aim).ok, false);
  assert.equal(move(r, 1, { ...aim, iron: true }).advance, false);
  assert.equal(view(r, 1).marble.own.iron, true);
  for (const id of [null, 2]) {
    const other = view(r, id).marble;
    assert.equal(other.own, undefined);
    assert.equal(other.replay, null);
    assert.equal(other.seats[0].ready, true);
  }
  assert.equal(move(r, 1, aim).ok, false);
  assert.equal(move(r, 2, aim).advance, true);
  assert.equal(move(r, 2, aim).ok, false);
  const end = r.replay.frames.at(-1);
  assert.ok(r.replay.gains[0] > r.replay.gains[1]);
  timeout(r);
  assert.deepEqual(
    r.seats.map((p) => [p.x, p.z]),
    end,
  );
  assert.notDeepEqual(view(r, 1).marble.target, { x: 0, z: 0 });
  assert.equal(move(r, 1, { ...aim, phase: 1, iron: true }).ok, false);
  assert.equal(move(r, 1, { ...aim, phase: 1 }).ok, true);
});

test('12 bilyenin sert çarpışmaları tekrarlanabilir ve çemberin içinde kalır', () => {
  const r = create(12);
  const targets = new Map(r.seats.map((s) => [s.id, { ...aim, power: 1.65, iron: s.id % 3 === 0 }]));
  const frames = simulate(r.seats, r.pegs, targets);
  assert.equal(frames.length, 61);
  assert.deepEqual(frames, simulate(r.seats, r.pegs, targets));
  for (const positions of frames) {
    assert.equal(positions.length, 12);
    for (const [x, z] of positions) assert.ok(Math.hypot(x, z) <= radius - ball + 0.001);
  }
});

test('Üç atış 100 puan eder, atış yapmayan puan kazanmaz', () => {
  const r = create();
  for (let phase = 0; phase < 3; phase++) {
    assert.ok(move(r, 1, { ...aim, ...r.targets[phase], phase }).ok);
    timeout(r);
    timeout(r);
  }
  assert.equal(r.done, true);
  assert.deepEqual(score(r).result.shots, [
    [25, 0],
    [30, 0],
    [45, 0],
  ]);
  assert.equal(score(r).points(1), 100);
  assert.equal(score(r).points(2), 0);
});
