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

test('Hedef ve teklifler gizli, takas iki tarafın iznine bağlı', () => {
  const { r } = table(3);
  const offer = (id, to, give, want) => move(r, id, { phase: 'offer', wave: 0, to, give, want }).ok;
  assert.equal(view(r, null).pact.target, undefined);
  assert.ok(!offer('0', 0, 1, 2));
  assert.ok(offer('0', 1, 1, 2));
  assert.equal(view(r, '1').pact.own, undefined);
  assert.ok(offer('1', 2, 2, 3));
  timeout(r);
  assert.equal(view(r, '1').pact.incoming[0].available, false);
  assert.ok(!move(r, '1', { phase: 'accept', wave: 0, from: 0 }).ok);
  assert.ok(move(r, '2', { phase: 'accept', wave: 0, from: 1 }).ok);
  assert.equal(r.deals.length, 1);
  assert.equal(r.seats[0].trades, 0);
  assert.equal(r.seats[1].trades, 1);
  for (const seat of r.seats)
    assert.equal(
      seat.stock.reduce((a, b) => a + b),
      5,
    );
});
test('Karşılıklı teklif tek bir takas sayılır', () => {
  const { r } = table(2);
  for (let i = 0; i < 2; i++)
    move(r, String(i), { phase: 'offer', wave: 0, to: 1 - i, give: 1 - i, want: i });
  assert.equal(r.deals.length, 1);
  assert.equal(r.seats[0].stock[0], 3);
  assert.equal(r.seats[1].stock[1], 3);
});
