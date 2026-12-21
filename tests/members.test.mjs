import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { cleanName, guestName, nameProblem } from '../src/names.mjs';
import { PartyGame } from '../src/game.mjs';
import { HostRoom } from '../src/network.mjs';
import { roster } from '../src/members.mjs';

function room(settings = {}) {
  const host = new HostRoom(settings, { onState() {} });
  host.game = new PartyGame('X23456', settings);
  return host;
}

function join(host, hex, name) {
  const connection = Object.assign(new EventEmitter(), {
    open: true,
    messages: [],
    send(message) {
      this.messages.push(message);
    },
    close() {
      this.open = false;
      this.emit('close');
    },
    transmit(type, content = {}) {
      this.emit('data', { v: 11, type, ...content });
    },
    last() {
      return this.messages.at(-1);
    },
  });
  host.accept(connection);
  connection.transmit('hello', { name, token: hex.repeat(32) });
  return connection;
}

test('Takma adlar Unicode ve Türkçe büyük/küçük harf farklarına göre denetlenir', () => {
  assert.equal(cleanName('  Aylin   \t Can   '), 'Aylin Can');
  for (const invalid of [null, 7, '', '    ', '\u200b\u2800\u3164', '\u202d\u202e', '***', 'a'.repeat(23)]) {
    assert.equal(cleanName(invalid), '');
  }
  assert.equal(cleanName('🎯'), '🎯');
  const players = new Map([['a', { id: 'a', name: 'İpek Uçar' }]]);
  for (const duplicate of ['ipek UÇAR', '  İpek   Uçar ', 'Ipek Uçar', 'ip\u200bek Uc\u0327ar']) {
    assert.ok(nameProblem(players, duplicate));
  }
  assert.equal(nameProblem(players, 'ipek uçar', 'a'), '');
  assert.equal(nameProblem(players, 'İpek Uçak'), '');
});

test('QR ile katılanlar farklı rumuz alır, isim ve oyuncu sınırı host tarafında korunur', () => {
  const host = room({ capacity: 2 });
  const a = join(host, 'a', '');
  const b = join(host, 'b', '');
  const first = a.last().state.self;
  assert.notEqual(first.name, b.last().state.self.name);
  assert.match(join(host, 'c', 'Ozan').last().error, /dolu/);
  a.transmit('nickname', { name: '    İpek  ' });
  b.transmit('nickname', { name: 'ipek' });
  assert.equal(b.last().type, 'nickname-error');
  assert.equal(host.rename(first.id, 'Arda'), '');
  assert.equal(a.last().state.self.name, 'Arda');
  assert.equal(host.removePlayer(first.id), true);
  assert.equal(a.last().type, 'rejected');
  a.transmit('nickname', { name: 'Eda' });
  assert.equal(host.members.size, 1);
  assert.equal(b.last().state.players.length, 1);
  assert.equal(join(host, 'd', 'Arda').last().state.self.name, 'Arda');
});

test('Rumuz üretimi geçmiş kayıtlar ve kullanıcı seçimiyle çakışmaz', () => {
  const players = new Map();
  for (let id = 0; id < 60; id++) {
    const name = id === 0 ? 'Uçan Balık' : guestName(players);
    assert.ok(name.length <= 22);
    assert.equal(nameProblem(players, name, id), '');
    players.set(id, { id, name });
  }
});

test('Rejoin puanı saklar ve eski sekmeyi devre dışı bırakır', () => {
  const host = room();
  const a = join(host, 'a', 'Can');
  const { id } = a.last().state.self;
  host.game.players.get(id).score = 140;
  const next = join(host, 'a', 'Cem');
  assert.equal(a.last().type, 'rejected');
  a.close();
  assert.equal(host.game.players.get(id).online, true);
  next.close();
  assert.equal(host.game.players.get(id).online, false);
  assert.equal(join(host, 'b', 'CAN').last().type, 'rejected');
  const restored = join(host, 'a', 'Can');
  assert.equal(restored.last().state.self.id, id);
  assert.equal(restored.last().state.players[0].score, 140);
  assert.equal(restored.last().state.self.name, 'Can');
});

test('Partideki oyuncu çıkarılamaz, kredili sandalye yeniden bağlanana ayrılır', () => {
  const host = room({ credits: true, capacity: 2 });
  const a = join(host, 'a', 'Ceren');
  const b = join(host, 'b', 'Ayşe');
  for (const player of [a, b]) player.transmit('ready', { ready: true });
  const { id } = a.last().state.self;
  assert.equal(host.game.start(), true);
  assert.ok(host.rename(id, 'Derya'));
  assert.equal(host.removePlayer(id), false);
  a.close();
  assert.match(join(host, 'c', 'Burak').last().error, /dolu/);
  assert.equal(join(host, 'a', 'Ceren').last().state.self.id, id);
  host.close();
});

test('Moderatör paneli adları güvenle gösterir ve çevrimdışı kayıtları yönetebilir', () => {
  const game = new PartyGame('X23456', {});
  game.addPlayer('a', '<b>Ali</b>');
  game.setOffline('a');
  const html = roster(game);
  assert.ok(html.includes('&lt;b&gt;Ali&lt;/b&gt;'));
  assert.ok(html.includes('member-remove'));
  assert.ok(!html.includes('member-rename'));
});
