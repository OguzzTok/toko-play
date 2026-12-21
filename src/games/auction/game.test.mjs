import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, view, move, timeout, score, botMoves, game } from './engine.mjs';
import { phoneView, hostView, resultView } from './ui.mjs';

function table(n = 4) {
  const players = Array.from({ length: n }, (_, i) => ({ id: String(i), name: '<Ali>' + i }));
  return { r: createRound(players, (a) => a.slice()), players };
}

test(game.name + ' • 2–12 oyuncu, süre sonu ve botlar', () => {
  for (let n = 2; n <= 12; n++)
    for (const playing of [true, false]) {
      const { r, players } = table(n);
      let count = 0;
      while (!r.done) {
        assert.ok(++count < 18);
        const host = { players, self: null, round: view(r, null) };
        assert.ok(!hostView(host).includes('<Ali>'));
        assert.deepEqual(view(r, 'late'), host.round);
        let advance = false;
        for (const p of players) {
          const phone = { players, self: p, round: view(r, p.id) };
          assert.ok(!phoneView(phone).includes('<Ali>'));
          if (!playing) continue;
          for (const { value } of botMoves(r, p.id)) {
            const reply = move(r, p.id, value);
            assert.ok(reply.ok);
            assert.equal(move(r, p.id, value).ok, false);
            advance = reply.advance;
          }
          if (advance) break;
        }
        if (!advance) timeout(r);
      }
      const s = { players, round: view(r, null) };
      assert.ok(!resultView(s).includes('<Ali>'));
      for (const { id } of players) {
        const v = score(r).points(id);
        assert.ok(Number.isInteger(v) && v >= 0 && v <= 100);
        if (!playing) assert.equal(v, 0);
      }
    }
});

test('Gizli rapor, eşit teklif iptali ve sahte eserde sigorta', () => {
  const { r } = table();
  const offer = (id, lot, gold, insure = false) => move(r, id, { sale: 0, lot, gold, insure }).ok;
  assert.equal(view(r, null).auction.fake, undefined);
  assert.equal(view(r, null).auction.report, undefined);
  assert.ok(!offer('0', 1, 17));
  assert.ok(!offer('0', 1, 2.5));
  assert.ok(offer('0', 0, 15, true));
  assert.equal(view(r, '1').auction.bids, undefined);
  assert.equal(view(r, '1').auction.own, undefined);
  assert.ok(offer('1', 1, 9));
  assert.ok(offer('2', 1, 9));
  assert.ok(offer('3', 1, 1));
  assert.equal(r.seats[0].coins, 16);
  assert.equal(r.seats[0].total, 0);
  assert.equal(r.seats[3].total, 11);
  assert.equal(r.seats[3].coins, 15);
  timeout(r);
  assert.ok(!offer('0', 1, 1));
  assert.ok(!move(r, '0', { sale: 1, lot: 1, gold: 1, insure: true }).ok);
  assert.ok(move(r, '3', { sale: 1, lot: 1, gold: 1, insure: false }).ok);
  timeout(r);
  assert.equal(r.seats[3].total, 27);
});
