import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, move, view, score, timeout, intro, tolerance } from './engine.mjs';
import { phoneView, hostView, resultView } from './ui.mjs';

const players = Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, name: '<span-test> ' + i }));
const round = (n = 2) => createRound(players.slice(0, n), (x) => x.slice());
function tap(r, id, index, lane, offset = 0, lag = 25) {
  const at = intro + index * r.interval + offset;
  return move(r, id, { step: r.step, index, lane, at }, at + lag);
}

test('A gold choice changes only the targeted track and only after the current score ends', () => {
  const r = round(3);
  assert.equal(view(r, 'p1').beat.track[0], 0);
  assert.ok(tap(r, 'p0', 3, 1).ok);
  assert.equal(view(r, 'p1').beat.track[0], 0);
  assert.equal(view(r, null).beat.track, undefined);
  assert.equal(view(r, 'spectator').beat.track, undefined);
  timeout(r);
  assert.deepEqual(view(r, 'p1').beat.track.slice(0, 4), [1, 0, 1, 2]);
  assert.deepEqual(view(r, 'p2').beat.track.slice(0, 4), [0, 1, 0, 2]);
});

test('Boundary timing, wrong lane, replay protection, stale phases, fabricated client clocks', () => {
  const r = round();
  assert.ok(!tap(r, 'p0', 0, 0, tolerance + 1).ok);
  assert.ok(!tap(r, 'p0', 0, 0, 0, 650).ok);
  assert.ok(!tap(r, 'p0', 0, 0, 0, -500).ok);
  assert.ok(!tap(r, 'p0', 0, 2).ok);
  assert.ok(tap(r, 'p0', 0, 0, -tolerance).ok);
  assert.equal(r.band.get('p0').raw, 4);
  assert.ok(tap(r, 'p0', 1, 0).ok);
  assert.ok(!tap(r, 'p0', 1, 1).ok);
  assert.ok(!tap(r, 'p0', 16, 0).ok);
  assert.equal(r.band.get('p0').raw, 4);
  timeout(r);
  assert.ok(!move(r, 'p0', { step: 0, index: 0, at: intro, lane: 0 }, intro).ok);
  assert.ok(!move(r, 'p0', null, intro).ok);
  assert.ok(!tap(r, 'missing', 0, 0).ok);
});

test('Combo starts on the fourth note and breaks when a beat is skipped', () => {
  const r = round();
  for (const [i, lane] of [0, 1, 0, 1].entries()) assert.ok(tap(r, 'p0', i, lane).ok);
  assert.equal(r.band.get('p0').raw, 34);
  assert.ok(tap(r, 'p0', 5, 0).ok);
  assert.equal(r.band.get('p0').raw, 42);
  assert.equal(r.band.get('p0').combo, 1);
  assert.equal(r.band.get('p0').best, 4);
});

test('Three weighted solos, one to six pairs, muted idle participants score zero', () => {
  for (let n = 2; n <= 12; n++) {
    const r = round(n);
    for (const [step, want] of [25, 55, 100].entries()) {
      assert.equal(view(r, 'p1').card, step);
      for (let i = 0; i < 16; i++)
        for (const p of players.slice(0, n - 1)) {
          const lane = view(r, p.id).beat.track[i];
          assert.ok(tap(r, p.id, i, lane === 2 ? 1 : lane).ok);
        }
      timeout(r);
      for (const p of players.slice(0, n - 1)) assert.equal(score(r).points(p.id), want);
      assert.equal(score(r).points('p' + (n - 1)), 0);
    }
    assert.ok(r.done);
    assert.ok(!tap(r, 'p1', 0, 0).ok);
  }
});

test('Every name is escaped in live views and on the podium', () => {
  const r = round();
  tap(r, 'p0', 0, 0);
  const state = { players, round: view(r, 'p0'), self: { id: 'p0' } };
  assert.doesNotMatch(phoneView(state), /<span-test>|undefined/);
  state.self = null;
  assert.doesNotMatch(hostView(state), /<span-test>|undefined/);
  assert.doesNotMatch(resultView(state), /<span-test>|undefined/);
});

test('Host clock, reconnect state and point award work through PartyGame', async () => {
  const { PartyGame } = await import('../../game.mjs');
  const room = new PartyGame('ABCD23', { mode: 'manual', games: ['beat'], rounds: 1 });
  room.addPlayer('p0', 'Arda');
  room.addPlayer('p1', 'Selin');
  assert.ok(room.start(1000));
  for (let step = 0; step < 3; step++) {
    const from = room.deadline - room.duration;
    const data = room.snapshot('p0', from).round.beat;
    for (const [index, side] of data.track.entries()) {
      const at = intro + index * data.interval;
      assert.ok(room.submit('p0', room.roundId, { index, lane: side % 2, step, at }, from + at + 30).ok);
      if (step === 0 && index === 7) {
        room.setOffline('p0');
        room.addPlayer('p0', 'Arda');
        assert.equal(room.snapshot('p0', from + at + 50).round.beat.last, 7);
      }
    }
    room.tick(room.deadline);
  }
  assert.deepEqual(
    room.result.rows.map((p) => p.base),
    [100, 0],
  );
});
