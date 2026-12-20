import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyGame } from '../src/game.mjs';
import { tables } from '../src/games/engines.mjs';
import { tableViews } from '../src/games/views.mjs';

function party(n, settings = {}) {
  const room = new PartyGame('ABCDEF', settings);
  for (let i = 0; i < n; i++) assert.ok(room.addPlayer('p' + i, 'Oyuncu ' + i));
  return room;
}
const single = (id) => ({ mode: 'manual', games: [id], rounds: 1 });

function runRound(room) {
  let phases = 0;
  while (room.stage === 'table') {
    assert.ok(++phases <= 100);
    const { deadline } = room;
    assert.ok(room.snapshot().round);
    assert.ok(room.tick(deadline));
    assert.ok(room.deadline > deadline);
  }
  assert.equal(room.stage, 'result');
  for (const row of room.result.rows) assert.ok(row.points >= 0 && row.points <= 180);
}
for (const id of Object.keys(tables)) {
  test(id + ' asgari ve on iki kişiyle süre sonunda biter, seyirciler puana dahil edilmez', () => {
    for (const n of [tables[id].game.min, 12]) {
      const r = party(n, single(id));
      assert.equal(r.start(1000), true);
      if (id === 'marble') assert.match(tableViews.marble.hostView(r.snapshot()), /mb-table/);
      assert.equal(r.addPlayer('late', 'Geç Gelen'), n < 12);
      if (n < 12) {
        assert.equal(r.snapshot('late').self.eligible, false);
        assert.equal(r.submit('late', r.roundId, {}, 1001).ok, false);
      }
      runRound(r);
      for (const player of [null, 'p0', ...(n < 12 ? ['late'] : [])]) {
        const s = r.snapshot(player);
        assert.equal(s.result.rows.length, n);
        assert.equal(typeof tableViews[id].resultView(s), 'string');
      }
      r.tick(r.deadline);
      assert.equal(r.stage, 'finished');
      assert.equal(r.lobby(), true);
    }
  });
}

test('Oylanan dört oyun birer kez gelir, yalnızca dördüncü tur finaldir', () => {
  const r = party(2);
  r.start(1000);
  const seen = new Set();
  for (let i = 0; i < 4; i++) {
    const id = r.gameChoices[0];
    assert.ok(!seen.has(id));
    seen.add(id);
    const when = r.deadline - 1;
    for (const p of ['p0', 'p1']) assert.ok(r.vote(p, r.roundId, id, when));
    if (i) r.tick(r.deadline);
    assert.equal(r.game.id, id);
    assert.equal(r.finalRound(), i === 3);
    runRound(r);
  }
  assert.equal(seen.size, 4);
  r.tick(r.deadline);
  assert.equal(r.completedRounds, 4);
  assert.equal(r.stage, 'finished');
});

test('Bağlantısı kopan oyuncunun koltuğu tur sonuna kadar korunur', () => {
  const r = party(2, { ...single('post'), capacity: 2 });
  r.start(1000);
  r.setOffline('p0');
  assert.equal(r.addPlayer('late', 'Ziyaretçi'), false);
  assert.equal(r.addPlayer('p0', 'Yeni isim'), true);
  assert.equal(r.snapshot('p0').self.name, 'Oyuncu 0');
  assert.equal(r.snapshot('p0').self.eligible, true);
  r.setOffline('p0');
  runRound(r);
  r.tick(r.deadline);
  assert.equal(r.addPlayer('late', 'Ziyaretçi'), true);
});

test('Bir oyunluk provada en fazla 100 puan, çok turlu finalde %50 bonus ve seri', () => {
  for (const rounds of [1, 2]) {
    const r = party(2, { ...single('marble'), rounds });
    r.start(1000);
    for (let i = 1; i <= rounds; i++) {
      for (let phase = 0; phase < 3; phase++) {
        const move = { phase, x: 0, z: 0, power: 1, iron: false };
        assert.ok(r.submit('p0', r.roundId, move, r.deadline - 1).ok);
        r.tick(r.deadline);
        r.tick(r.deadline);
      }
      assert.equal(r.result.rows[0].points, i === 1 ? 100 : 160);
      r.tick(r.deadline);
    }
    assert.equal(r.stage, 'finished');
  }
});

test('Podyumdaki eşitlikte her isim bir kez görünür, sonraki sıra atlanmaz', async () => {
  const { finishSummary } = await import('../src/live-ui.mjs');
  const scores = [31, 31, 30, 26, 26, 22];
  const players = scores.map((gameScore, i) => ({
    inMatch: true,
    online: true,
    gameScore,
    name: 'Kişi ' + i,
  }));
  const html = finishSummary({ players });
  for (const p of players) assert.equal(html.split(p.name).length, 2);
  assert.match(html, /place-3/);
  assert.match(html, /class="rank" aria-label="4\. sıra"/);
  assert.match(html, /class="rank" aria-label="6\. sıra"/);
});

test('İki kişiye Maskeli Balo seçilmez, üçüncü gelince tek oyunlu masa açılır', () => {
  const r = party(2, single('mask'));
  assert.equal(r.start(1000), false);
  assert.equal(r.addPlayer('p2', 'Can'), true);
  assert.equal(r.start(1000), true);
  assert.equal(r.game.id, 'mask');
  const both = party(2, { mode: 'manual', games: ['mask', 'pisti'] });
  assert.ok(both.start(1000));
  assert.equal(both.game.id, 'pisti');
});

test('Pişti animasyonunda hamle kilitlidir, bağlantı geri geldiğinde efektin yeri korunur', async () => {
  const { prepareDemo } = await import('../src/games/pisti/engine.mjs');
  const { phoneView, hostView } = await import('../src/games/pisti/ui.mjs');
  const r = party(2, single('pisti'));
  r.start(1000);
  prepareDemo(r.round, 'p0');
  const submit = (id, choice, time) => r.submit(id, r.roundId, choice, time).ok;
  assert.ok(submit('p0', '0:26', 1100));
  assert.equal(submit('p1', '1:33', 1200), false);
  r.tick(r.deadline);
  assert.ok(submit('p1', '1:33', r.deadline - 9000));
  r.tick(r.deadline);
  assert.match(phoneView(r.snapshot('p0')), /pi-chance/);
  assert.ok(submit('p0', '2:32', r.deadline - 9000));
  const capture = r.snapshot(null, r.deadline - 1400);
  assert.equal(capture.remaining, 1400);
  assert.match(hostView(capture), /data-pi-bonus="10"/);
  assert.doesNotMatch(hostView(capture), /data-pi-card=/);
  assert.equal(capture.round.pisti.last.id, 'p0');
  r.setOffline('p0');
  assert.ok(r.addPlayer('p0', 'Oyuncu 0'));
  const back = r.snapshot('p0', r.deadline - 600);
  assert.equal(back.remaining, 600);
  assert.match(phoneView(back), /data-pi-recipient="p0"/);
  assert.equal(back.round.pisti.seats[0].collected, 7);
  r.tick(r.deadline);
  assert.equal(r.snapshot().round.pisti.turn, 'p1');
});
