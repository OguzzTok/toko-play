import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, move, score, timeout, view } from './engine.mjs';
import { fly, sky } from './physics.mjs';

const copy = (items) => [...items];
const round = () =>
  createRound(
    ['a', 'b', 'c'].map((id) => ({ id })),
    copy,
  );
const launch = { leg: 0, angle: 0, power: 100, double: false };
const straight = { planets: [], stars: [{ x: 180, y: 220, value: 6 }] };

test('Ay Avcısı · uçuşta ilk ulaşanlar tam, geç gelen yarım alır. Çarpışma rotayı keser', () => {
  const r = round();
  r.field = straight;
  assert.ok(move(r, 'a', { ...launch, double: true }).ok);
  assert.equal(view(r, null).orbit.own, undefined);
  assert.equal(view(r, 'b').orbit.racers, undefined);
  assert.equal(view(r, 'a').orbit.own.double, true);
  assert.equal(move(r, 'a', launch).ok, false);
  assert.ok(move(r, 'b', { ...launch, power: 17 }).ok);
  assert.ok(move(r, 'c', launch).advance);
  assert.deepEqual(
    r.racers.map((p) => p.earned),
    [12, 3, 6],
  );
  const impact = fly({ ...straight, planets: [[180, 269, 20]] }, launch);
  assert.ok(impact.crash);
  assert.equal(impact.hits.length, 0);
  timeout(r);
  assert.equal(move(r, 'a', { ...launch, leg: 1, double: true }).ok, false);
  assert.equal(move(r, 'a', launch).ok, false);
  for (let i = 0; i < 4; i++) timeout(r);
  assert.ok(r.done);
  assert.deepEqual(['a', 'b', 'c'].map(score(r).points), [100, 25, 50]);
});

test('Ay Avcısı · her sahnede yıldızlara ulaşılabilir, aynı yıldıza geri dönüş ikinci kez puan getirmez', () => {
  for (let i = 0; i < 3; i++)
    for (const flip of [true, false]) {
      const field = sky(i, flip, copy);
      assert.equal(field.stars.length, 7);
      const reached = new Set();
      for (let angle = -54; angle <= 54; angle += 3) {
        for (const power of [35, 60, 83, 100]) {
          const { hits } = fly(field, { angle, power });
          hits.forEach((step, index) => reached.add(index));
        }
      }
      assert.equal(reached.size, field.stars.length);
    }
  const single = fly(straight, { power: 0, angle: 0 });
  assert.equal(single.hits.filter(Boolean).length, 1);
});
test('Ay Avcısı · sınır dışı atış, sahte oyuncu, bozuk veri ve pas', () => {
  const r = round();
  for (const patch of [
    { power: 101 },
    { angle: -66 },
    { angle: NaN },
    { power: null },
    { double: 1 },
    { power: 2.2 },
  ])
    assert.equal(move(r, 'a', { ...launch, ...patch }).ok, false);
  assert.equal(move(r, 'visitor', launch).ok, false);
  for (let i = 0; i < 6; i++) timeout(r);
  assert.equal(score(r).points('b'), 0);
});
