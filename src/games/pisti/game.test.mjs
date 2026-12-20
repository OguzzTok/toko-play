import test from 'node:test';
import assert from 'node:assert/strict';
import { botMove, createRound, move, prepareDemo, rank, score, timeout, view } from './engine.mjs';

const players = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i }));
const ordered = (values) => [...values];
const pack = Array.from({ length: 52 }, (_, i) => i);
const sortCards = (r) => [...r.stock, ...r.pile, ...[...r.hands.values()].flat()].sort((a, b) => a - b);
const snapshot = (r, id) => view(r, id).pisti;

test('Pişti • yalnız kendi elin görünür, sıran ve kartın doğrulanır', () => {
  const r = createRound(players(2), ordered);
  const first = snapshot(r, 'p0');
  assert.equal(first.top, 3);
  assert.equal(first.turn, 'p0');
  assert.equal(first.pileSize, 4);
  assert.equal(first.stock, 40);
  assert.equal(r.duration, 10000);
  for (const id of [null, 'spectator']) {
    const state = snapshot(r, id);
    assert.deepEqual(state.hand, []);
    assert.equal(state.pile, undefined);
    assert.equal(state.hands, undefined);
    assert.deepEqual(
      state.seats.map((s) => s.left),
      [4, 4],
    );
  }
  assert.equal(botMove(r, 'p1'), null);
  assert.equal(move(r, 'p1', '0:8').ok, false);
  for (const bad of [null, 4, {}, '0:8', '0:3', '0:04', '1:4']) {
    assert.equal(move(r, 'p0', bad).ok, false);
  }
  assert.deepEqual(sortCards(r), pack);
  assert.deepEqual(move(r, 'p0', '0:4'), { ok: true, advance: true });
  assert.equal(view(r, null).card, '1:play');
  assert.equal(r.duration, 650);
  assert.equal(snapshot(r).turn, null);
  assert.equal(move(r, 'p1', '1:8').ok, false);
  assert.equal(snapshot(r, 'p0').hand.length, 3);
  timeout(r);
  assert.equal(view(r, null).card, '1:turn');
  assert.equal(move(r, 'p1', '0:8').ok, false);
  assert.equal(snapshot(r).turn, 'p1');
});

test('Pişti • prova oynayanla başlar, ilk iki hamlede normal alma ve pişti gösterir', () => {
  const r = createRound(players(2), ordered);
  assert.equal(snapshot(r).top, 3);
  prepareDemo(r, 'p1');
  assert.deepEqual(sortCards(r), pack);
  assert.equal(snapshot(r).turn, 'p1');
  assert.equal(snapshot(r).top, 27);
  assert.ok(move(r, 'p1', '0:26').ok);
  assert.equal(r.duration, 2450);
  assert.equal(r.phase, 'take');
  const capture = snapshot(r);
  assert.equal(capture.top, null);
  assert.equal(capture.pileSize, 0);
  assert.equal(capture.last.taken, 5);
  assert.equal(capture.last.prevTop, 27);
  assert.equal(capture.last.prevCount, 4);
  assert.equal(capture.last.bonus, 0);
  assert.ok(capture.last.gain >= 3);
  timeout(r);
  assert.equal(botMove(r, 'p0'), '1:33');
  move(r, 'p0', botMove(r, 'p0'));
  timeout(r);
  assert.ok(move(r, 'p1', '2:32').ok);
  assert.equal(r.duration, 3200);
  assert.deepEqual(snapshot(r).last, {
    id: 'p1',
    card: 32,
    auto: false,
    prevTop: 33,
    prevCount: 1,
    taken: 2,
    bonus: 10,
    gain: 10,
  });
  assert.equal(snapshot(r).seats[0].bonus, 10);
  assert.equal(snapshot(r).seats[0].tally, capture.last.gain + 10);
});

function position(pile, card) {
  const r = createRound(players(2), ordered);
  r.pile = pile.slice();
  r.hands.set('p0', [card]);
  assert.ok(move(r, 'p0', `0:${card}`).ok);
  return r;
}

test('Pişti • vale tek kartta yalnız vale üstüne çift pişti yapar', () => {
  const both = position([40], 41);
  assert.equal(both.phase, 'take');
  assert.equal(both.last.bonus, 20);
  assert.equal(both.last.gain, 22);
  assert.equal(both.last.taken, 2);
  const lone = position([4], 41);
  assert.equal(lone.phase, 'take');
  assert.equal(lone.last.bonus, 0);
  assert.equal(lone.last.gain, 3);
  assert.equal(position([5, 40], 41).last.gain, 2);
  assert.equal(position([5, 40], 41).last.bonus, 0);
  assert.equal(position([], 41).phase, 'play');
  assert.equal(position([0], 1).last.gain, 12);
  assert.equal(position([4, 37, 0, 13], 12).last.gain, 6);
});

test('Pişti • son hamleden sonra kalanlar ayrı olarak son toplayana gider', () => {
  const r = createRound(players(2), ordered);
  r.total = 2;
  r.pile = [0, 37, 4, 5];
  r.hands.set('p0', [7]);
  r.hands.set('p1', [1]);
  assert.ok(move(r, 'p0', '0:7').ok);
  assert.equal(snapshot(r).seats[0].tally, 6);
  timeout(r);
  assert.ok(move(r, 'p1', '1:1').ok);
  assert.equal(r.phase, 'play');
  assert.equal(r.last.id, 'p1');
  timeout(r);
  assert.equal(r.phase, 'sweep');
  assert.equal(r.duration, 2200);
  assert.deepEqual(snapshot(r).last, {
    id: 'p0',
    card: null,
    auto: false,
    prevTop: 1,
    prevCount: 1,
    taken: 1,
    bonus: 0,
    gain: 1,
  });
  assert.equal(snapshot(r).seats[0].collected, 6);
  assert.equal(snapshot(r).seats[0].tally, 7);
  timeout(r);
  assert.equal(r.phase, 'finish');
  assert.equal(r.duration, 4800);
  assert.equal(r.done, false);
  assert.equal(snapshot(r).majority, 'p0');
  assert.deepEqual(snapshot(r).winners, ['p0']);
  assert.equal(snapshot(r).seats[0].tally, 10);
  timeout(r);
  assert.equal(r.done, true);
  assert.equal(score(r).points('p0'), 100);
  assert.equal(score(r).points('p1'), 0);
  timeout(r);
  assert.equal(snapshot(r).seats[0].tally, 10);
});

test('Pişti • kart sayısı eşitse çoğunluk bonusu yok, liderler paylaşır', () => {
  const r = createRound(players(3), ordered);
  r.seq = r.total;
  r.phase = 'take';
  r.pile = [];
  for (const [i, s] of r.seats.entries())
    Object.assign(s, { played: true, collected: i === 2 ? 12 : 20, tally: i === 2 ? 3 : 5 });
  timeout(r);
  assert.equal(r.majority, null);
  assert.deepEqual(score(r).result.winners, ['p0', 'p1']);
  assert.equal(score(r).points('p2'), 60);
});

test('Pişti • 2–12 kişiye eşit dağıtılır, 52 kart ve hamle başına süre korunur', () => {
  for (let n = 2; n <= 12; n++) {
    // Include an attempted opening jack and force the face-up card to change.
    const shuffle = (a) =>
      a.length === 52 ? a.slice(40 - (3 + (48 % n))).concat(a.slice(0, 40 - (3 + (48 % n)))) : a.slice();
    const r = createRound(players(n), shuffle);
    assert.notEqual(rank(snapshot(r).top), 10);
    assert.deepEqual(sortCards(r), pack);
    const counts = new Map(r.seats.map((s) => [s.id, 0]));
    let phases = 0;
    while (!r.done) {
      assert.ok(++phases <= 98);
      const { turn, phase } = snapshot(r);
      if (phase === 'turn') {
        assert.equal(r.duration, 10000);
        const hand = snapshot(r, turn).hand;
        assert.ok(hand.length > 0 && hand.length <= 4);
        counts.set(turn, counts.get(turn) + 1);
        assert.ok(move(r, turn, botMove(r, turn)).ok);
      } else timeout(r);
      assert.equal(sortCards(r).length + r.seats.reduce((v, s) => v + s.collected, 0), 52);
    }
    for (const count of counts.values()) assert.equal(count, Math.floor(48 / n));
    assert.equal(r.stock.length, 0);
    assert.equal(r.pile.length, 0);
    assert.equal(
      r.seats.reduce((v, s) => v + s.tally - s.bonus, 0),
      r.majority === null ? 13 : 16,
    );
    assert.ok(r.winners.length > 0);
    assert.equal(Math.max(...r.seats.map((s) => score(r).points(s.id))), 100);
  }
});

test('Pişti • süre aşımı oyunu kilitlemez ve hiç oynamayan kazanamaz', () => {
  const r = createRound(players(4), ordered);
  let phases = 0;
  while (!r.done) {
    const turn = r.phase === 'turn';
    timeout(r);
    assert.ok(++phases <= 98);
    if (turn) assert.equal(r.last.auto, true);
  }
  assert.deepEqual(r.winners, []);
  assert.equal(r.majority, null);
  for (const seat of r.seats) assert.equal(score(r).points(seat.id), 0);
});
