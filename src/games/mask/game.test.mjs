import test from 'node:test';
import assert from 'node:assert/strict';
import { createRound, move, view, score, timeout, botMove } from './engine.mjs';
import { hostView, phoneView, resultView } from './ui.mjs';

const make = (n = 4) =>
  createRound(
    Array.from({ length: n }, (_, i) => ({ id: 'player' + i })),
    (list) => list.slice(),
  );
const clue = (r, i, text) => move(r, r.ids[i], { phase: 'clue', clue: text });
const vote = (r, i, target) => move(r, r.ids[i], { phase: 'vote', target: r.ids[target] });
function writeAll(r) {
  for (const id of r.ids) assert.ok(move(r, id, botMove(r, id)).ok);
  assert.equal(r.phase, 'vote');
}

test('Dört kişide üç aynı kelime ve bir farklı kelime var. İpuçları birlikte açılır.', () => {
  const r = make();
  const words = r.ids.map((id) => view(r, id).mask.word);
  assert.equal(words.filter((word) => word === words[0]).length, 1);
  assert.equal(words.filter((word) => word === words[1]).length, 3);
  assert.ok(clue(r, 2, 'güverte').ok);
  assert.equal(view(r, r.ids[2]).mask.mine, 'güverte');
  for (const id of [null, 'seyirci', r.ids[0], r.ids[1]]) {
    const m = view(r, id).mask;
    assert.equal(m.seats[2].ready, true);
    assert.ok(!JSON.stringify(m).includes('güverte'));
    assert.ok(!Object.hasOwn(m, 'spy'));
    if (!r.ids.includes(id)) assert.ok(!Object.hasOwn(m, 'word'));
  }
  timeout(r);
  assert.equal(view(r, null).mask.seats[2].clue, 'güverte');
});

test('Mühürlü hamle, gizli kelime, geçersiz ipucu ve kendine oy reddedilir', () => {
  const r = make();
  for (const word of ['HAVUZ', '    ', 'iki kelime', 'x'.repeat(19), '*', '<b>', 'a\u200bb', {}, 42]) {
    assert.equal(clue(r, 0, word).ok, false);
  }
  assert.ok(clue(r, 0, ' İğde ').ok);
  assert.equal(view(r, r.ids[0]).mask.mine, 'İğde');
  assert.equal(clue(r, 0, 'kimse').ok, false);
  assert.equal(move(r, 'yabancı', { phase: 'clue', clue: 'güverte' }).ok, false);
  assert.equal(vote(r, 1, 0).ok, false);
  timeout(r);
  assert.equal(clue(r, 1, 'okul').ok, false);
  assert.equal(vote(r, 1, 1).ok, false);
  assert.equal(vote(r, 1, 8).ok, false);
  assert.equal(vote(r, 1, 0).ok, true);
  assert.equal(vote(r, 1, 2).ok, false);
});

test('Oylar son mühre kadar gizli kalır, yakalayanlara ve takıma ayrı puan verilir', () => {
  const r = make();
  writeAll(r);
  vote(r, 1, 0);
  assert.equal(view(r, r.ids[1]).mask.vote, r.ids[0]);
  for (const id of [null, r.ids[0], 'seyirci']) {
    const m = view(r, id).mask;
    assert.equal(m.vote, undefined);
    assert.equal(m.spy, undefined);
    assert.equal(m.seats[0].voters, undefined);
  }
  vote(r, 2, 0);
  vote(r, 3, 1);
  assert.equal(vote(r, 0, 2).advance, true);
  assert.equal(r.phase, 'reveal');
  const reveal = view(r, null).mask;
  assert.equal(reveal.spy, r.ids[0]);
  assert.equal(reveal.caught, true);
  assert.deepEqual(reveal.seats[0].voters, r.ids.slice(1, 3));
  assert.equal(r.done, false);
  assert.equal(r.duration, 8000);
  timeout(r);
  assert.equal(r.done, true);
  assert.deepEqual(r.ids.map(score(r).points), [0, 100, 100, 40]);
});

test('Oy eşitliğinde kaçış, doğru oy ve eksik hamleler', () => {
  const r = make(3);
  writeAll(r);
  vote(r, 0, 1);
  vote(r, 1, 2);
  vote(r, 2, 0);
  assert.equal(r.suspect, null);
  timeout(r);
  assert.deepEqual(r.ids.map(score(r).points), [100, 0, 60]);
  const silent = make(3);
  timeout(silent);
  timeout(silent);
  timeout(silent);
  assert.deepEqual(silent.ids.map(score(silent).points), [0, 0, 0]);
});

test('Prova botları 3–12 kişide oynar, görüntüleme kullanıcı adlarını güvenle işler', () => {
  for (let count = 3; count <= 12; count++) {
    const r = make(count);
    const players = r.ids.map((id) => ({ id, name: '<script>' }));
    for (const phase of ['clue', 'vote', 'reveal']) {
      assert.equal(r.phase, phase);
      const state = { players, round: view(r, null), self: null };
      const host = hostView(state);
      assert.ok(!host.includes('<script>'));
      for (const id of r.ids) {
        const mine = { players, round: view(r, id), self: { id } };
        assert.ok(!phoneView(mine).includes('<script>'));
        const action = botMove(r, id);
        if (phase === 'reveal') {
          assert.equal(action, null);
          assert.ok(!resultView(mine).includes('<script>'));
        } else assert.ok(move(r, id, action).ok);
      }
    }
    timeout(r);
    assert.equal(r.done, true);
  }
});
