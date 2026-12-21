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

test('Çakışan kök, sarmaşık ve kapalı seçim', () => {
  const { r } = table(2);
  const pick = (id, cell, ivy = false) => move(r, id, { season: r.season, cell, ivy }).ok;
  assert.ok(!pick('0', -1));
  assert.ok(pick('0', 7));
  assert.equal(view(r, '1').garden.own, undefined);
  assert.ok(pick('1', 7));
  assert.deepEqual(r.clashes, [7]);
  assert.ok(r.board.every((c) => !c));
  timeout(r);
  assert.ok(pick('0', 7));
  assert.ok(pick('1', 9));
  assert.equal(r.board[8], null);
  assert.equal(r.board[13].seat, 0);
  timeout(r);
  assert.ok(!pick('1', 7, true));
  assert.ok(pick('1', 14, true));
  timeout(r);
  assert.equal(r.board[13].seat, 1);
  assert.equal(r.board[7].seat, 0);
  timeout(r);
  assert.ok(!pick('1', 18, true));
});
