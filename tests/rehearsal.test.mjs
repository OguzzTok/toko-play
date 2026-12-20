import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyGame } from '../src/game.mjs';
import { tables } from '../src/games/engines.mjs';
import { tableViews } from '../src/games/views.mjs';
import { collections } from '../src/playbill.mjs';
import { setupSelections } from '../src/setup.mjs';
import { roomSettings } from '../src/settings.mjs';

test('Katalog, filtreler, kurulum sayfaları, oyun motorları ve görünümler aynı oyunları gösterir', () => {
  const games = Object.keys(tables);
  assert.deepEqual(Object.keys(tableViews), games);
  const byGenre = collections.slice(1).flatMap(([, ids]) => ids);
  assert.deepEqual(byGenre.sort(), [...games].sort());
  const selected = roomSettings();
  const pages = [0, 1].map((page) => setupSelections(selected, page)).join('');
  assert.deepEqual(
    [...pages.matchAll(/data-game="(\w+)"/g)].map((m) => m[1]),
    games,
  );
  for (const id of games) {
    assert.equal(tables[id].game.id, id);
    assert.equal(tables[id].guide[0].length, 3);
    assert.ok(tables[id].guide[1]);
    assert.equal(typeof tables[id].botMoves, 'function');
  }
});

function rehearse(game, size) {
  const engine = tables[game],
    screens = tableViews[game];
  const room = new PartyGame('SAHNE1', { mode: 'manual', games: [game], rounds: 1 });
  const ids = Array.from({ length: size }, (_, i) => 'pilot' + i);
  ids.forEach((id) => assert.ok(room.addPlayer(id, id)));
  assert.equal(room.start(1000), true);
  let played = 0;
  while (room.stage === 'table') {
    const { windowId, deadline, duration } = room;
    assert.ok(windowId <= 96);
    assert.ok(screens.hostView(room.snapshot(null, deadline - duration)));
    const plans = ids
      .flatMap((id) => {
        const phone = room.snapshot(id, deadline - duration);
        assert.ok(screens.phoneView(JSON.parse(JSON.stringify(phone))));
        return engine.botMoves(room.round, id).map((plan) => ({ id, ...plan }));
      })
      .sort((a, b) => a.delay - b.delay);
    for (const { id, delay, value } of plans) {
      if (windowId !== room.windowId || delay >= duration) break;
      const answer = typeof value === 'function' ? value() : value;
      if (answer == null) continue;
      const result = room.submit(id, room.roundId, answer, deadline - duration + delay);
      if (result.ok) played++;
    }
    if (room.windowId === windowId) room.tick(deadline);
  }
  assert.ok(played > 0);
  assert.equal(room.stage, 'result');
  assert.equal(room.result.rows.length, size);
  for (const row of room.result.rows)
    assert.ok(Number.isInteger(row.base) && row.base >= 0 && row.base <= 100);
  assert.ok(screens.resultView(room.snapshot(null, room.deadline - 1)));
}

for (const id of [
  'ink',
  'orbit',
  'pact',
  'garden',
  'auction',
  'mirror',
  'echo',
  'escape',
  'captain',
  'circus',
]) {
  test(tables[id].game.name + ' · tüm aşamalar, prova ve 12 kişilik masa', () => {
    const { min, demoPlayers } = tables[id].game;
    for (const count of new Set([min, demoPlayers || min, 12])) rehearse(id, count);
  });
}
