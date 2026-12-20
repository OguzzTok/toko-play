import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PartyGame } from '../src/game.mjs';
import { HostRoom } from '../src/network.mjs';
import { half } from '../src/games/circus/engine.mjs';

const settings = { mode: 'manual', games: ['captain', 'circus'], rounds: 2 };

function lobby(count, games = settings.games) {
  const room = new PartyGame('X23456', { ...settings, games });
  for (let i = 0; i < count; i++) assert.ok(room.addPlayer(String(i), 'Oyuncu ' + i));
  return room;
}

function sizes(room) {
  return [0, 1].map((team) => room.onlinePlayers().filter((p) => p.team === team).length);
}

function connect(host, key) {
  const client = Object.assign(new EventEmitter(), {
    open: true,
    send(message) {
      if (message.type === 'state') this.state = message.state;
    },
    close() {
      this.open = false;
      this.emit('close');
    },
    transmit(type, data) {
      this.emit('data', { v: 11, type, ...data });
    },
  });
  host.accept(client);
  client.transmit('hello', { token: key.repeat(32), name: 'Kaptan ' + key });
  return client;
}

test('Takım oyunları dört kişi ister, bireysel odada takım işlemleri kapalıdır', () => {
  assert.equal(lobby(3).start(), false);
  const solo = lobby(4, ['garden']);
  assert.equal(solo.snapshot().hasTeams, false);
  assert.equal(solo.setTeam('0', 1), false);
  assert.equal(solo.mixTeams(), false);
  assert.ok(solo.start());
});

test('Yeni oyuncu küçük takıma girer, dengesiz oda başlamaz, seçimler en az değişiklikle dengelenir', () => {
  for (let n = 4; n <= 12; n++) {
    const room = lobby(n);
    const expected = [Math.ceil(n / 2), Math.floor(n / 2)];
    assert.deepEqual(sizes(room), expected);
    assert.ok(room.setTeam('1', 0));
    assert.equal(room.start(), false);
    const before = room.snapshot().players;
    assert.ok(room.mixTeams());
    assert.deepEqual(sizes(room), expected);
    assert.equal(before.filter((p) => room.players.get(p.id).team !== p.team).length, 1);
    assert.ok(room.mixTeams());
    assert.deepEqual(sizes(room), expected);
    assert.ok(room.start());
    assert.equal(room.setTeam('0', 1 - room.players.get('0').team), false);
    assert.equal(room.mixTeams(), false);
  }
});

test('Host yalnız göndereni taşır, hatalı istekleri reddeder ve kopan oyuncunun yerini korur', (t) => {
  const options = { ...settings, games: ['captain'], capacity: 4 };
  const host = new HostRoom(options, { onState() {} });
  t.after(() => host.close());
  const room = (host.game = new PartyGame('X23456', options));
  const [a, b, c] = ['a', 'b', 'c', 'd'].map((key) => connect(host, key));
  const { id } = a.state.self;
  for (const team of [-1, 2, 0.5, null, '1', true, [1], {}]) {
    a.transmit('choose-side', { team });
    assert.equal(room.players.get(id).team, 0);
  }
  assert.equal(room.setTeam('unknown', 1), false);
  a.transmit('choose-side', { team: 1, id: c.state.self.id });
  assert.equal(a.state.self.team, 1);
  assert.equal(c.state.self.team, 0);
  assert.equal(b.state.players.find((p) => p.id === id).team, 1);
  b.transmit('choose-side', { team: 0 });
  a.close();
  assert.equal(room.setTeam(id, 0), false);
  const back = connect(host, 'a');
  assert.equal(back.state.self.team, 1);
  assert.ok(room.start());
  host.publish();
  back.transmit('choose-side', { team: 0 });
  assert.equal(room.mixTeams(), false);
  back.close();
  assert.equal(room.submit(id, room.roundId, { leg: 0, route: [2, 2, 2, 2, 2] }).ok, false);
  const resumed = connect(host, 'a').state;
  assert.equal(resumed.self.id, id);
  assert.equal(resumed.self.team, 1);
  assert.equal(resumed.round.captain.own, 1);
  assert.ok(resumed.round.captain.teams[1].crew.includes(id));
});

test('Oylamada kopanlar kadroya girmez, kalanlar dengelenir veya parti yeter sayı yoksa biter', () => {
  for (const n of [5, 6]) {
    const room = lobby(n);
    assert.ok(room.start(0));
    room.setOffline('1');
    room.setOffline('3');
    for (const { id } of room.onlinePlayers()) assert.ok(room.vote(id, room.roundId, 'captain', 1));
    if (n === 5) {
      assert.equal(room.stage, 'finished');
      assert.equal(room.snapshot().teamScores, null);
      continue;
    }
    assert.deepEqual(sizes(room), [2, 2]);
    assert.equal(room.stage, 'table');
    for (const { id, team } of room.onlinePlayers()) {
      assert.equal(room.snapshot(id).round.captain.own, team);
    }
    assert.ok(room.addPlayer('1', 'Oyuncu 1'));
    assert.equal(room.snapshot('1').self.eligible, false);
    assert.equal(room.snapshot('1').round.captain.own, -1);
  }
});

// Play the best legal route on each generated map without depending on a fixed shuffle.
function bestRoute(columns, lane = 2) {
  if (!columns.length) return { value: 0, route: [] };
  const [column, ...rest] = columns;
  const options = [];
  for (let y = Math.max(lane - 1, 0); y <= Math.min(lane + 1, 4); y++) {
    const next = bestRoute(rest, y);
    options.push({ value: column[y] + next.value, route: [y, ...next.route] });
  }
  return options.sort((a, b) => b.value - a.value)[0];
}

test('Kör Kaptan ve Cambazlar toplamı kişi sayısını, seri ve final bonuslarını çarpan olarak kullanmaz', () => {
  const room = lobby(5);
  const ids = room.onlinePlayers().map((p) => p.id);
  const play = (id, value) => assert.ok(room.submit(id, room.roundId, value, room.deadline - 1).ok);
  const next = () => ids.forEach((id) => assert.ok(room.markNext(id, room.roundId, room.deadline - 1)));
  assert.ok(room.start(0));
  for (const id of ids) assert.ok(room.vote(id, room.roundId, 'captain', 1));

  for (let leg = 0; leg < 3; leg++) {
    const [nar, gece] = room.round.teams;
    play(nar.captain, { leg, route: bestRoute(nar.map).route });
    if (leg === 0) play(gece.captain, { leg, route: bestRoute(gece.map).route });
    else room.tick(room.deadline);
    room.tick(room.deadline);
  }
  assert.equal(room.stage, 'result');
  assert.deepEqual(room.snapshot().result.sides, [100, 25]);
  assert.equal(room.result.rows.find((row) => row.id === '3').points, 0);
  assert.equal(room.setTeam('0', 1), false);
  next();
  assert.equal(room.game.id, 'circus');
  assert.deepEqual(room.snapshot().teamScores, [100, 25]);

  for (let jump = 0; jump < 8; jump++) {
    for (const id of ids) {
      const { own, side, changes } = room.snapshot(id).round.circus;
      if (own === 0 && jump === 7) continue;
      play(id, { jump, x: changes.at(-1).x + (side ? half : -half) });
    }
    room.tick(room.deadline);
    room.tick(room.deadline);
  }
  assert.deepEqual(room.snapshot().result.sides, [83, 100]);
  assert.ok(room.result.rows.some((row) => row.bonus > 0 && row.finalBonus > 0));
  next();
  assert.equal(room.stage, 'finished');
  for (const id of [null, ...ids]) assert.deepEqual(room.snapshot(id).teamScores, [183, 125]);
  assert.ok(room.lobby());
  assert.equal(room.snapshot().teamScores, null);
});
