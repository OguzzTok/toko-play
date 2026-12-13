import { PEER_OPTIONS } from './config.mjs';
import { PartyGame } from './game.mjs?v=6';

const VERSION = 6;
const CODE_LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function randomId() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function cleanCode(value) {
  return value.toUpperCase().replace(/[^23456789ABCDEFGHJKMNPQRSTUVWXYZ]/g, '').slice(0, 6);
}

function randomCode() {
  return [...crypto.getRandomValues(new Uint8Array(6))].map(byte => CODE_LETTERS[byte % CODE_LETTERS.length]).join('');
}

function peerId(code) {
  return `oyunluk-v${VERSION}-${code}`;
}

function wrapMessage(type, content) {
  return { v: VERSION, type, ...content };
}

function send(connection, type, content) {
  if (connection?.open) connection.send(wrapMessage(type, content));
}

function connectionText(error) {
  switch (error?.type) {
    case 'peer-unavailable': return 'Oda bulunamadı. Kodu ve moderatör ekranını kontrol et.';
    case 'browser-incompatible': return 'Bu tarayıcı cihaz bağlantısını desteklemiyor. Güncel Safari, Chrome, Firefox veya Edge’i dene.';
    default: return 'Bağlantı kurulamadı. İnternet bağlantını kontrol edip tekrar dene.';
  }
}

function validNickname(value) {
  const name = typeof value === 'string' ? value.replace(/[\x00-\x1f\x7f]/g, '').trim() : '';
  return name && name.length <= 22 ? name : '';
}

export class HostRoom {
  constructor(settings, { onState, onError, onReady, onSignal, onInk, onChat }) {
    this.settings = settings;
    this.onState = onState;
    this.onError = onError;
    this.onReady = onReady;
    this.onSignal = onSignal;
    this.onInk = onInk;
    this.onChat = onChat;
    this.members = new Map();
    this.connections = new Set();
    this.attempts = 0;
    this.stopped = false;
  }

  open() {
    if (!globalThis.Peer) {
      this.onError('Bağlantı bileşeni yüklenemedi. Sayfayı yenileyip tekrar dene.');
      return;
    }
    this.attempts++;
    const code = randomCode();
    const peer = new globalThis.Peer(peerId(code), PEER_OPTIONS);
    this.peer = peer;
    const timeout = setTimeout(() => {
      if (this.peer === peer && !this.game) {
        this.close();
        this.onError('Oda açılırken bağlantı zaman aşımına uğradı. Tekrar dene.');
      }
    }, 13000);
    this.openTimeout = timeout;

    peer.on('open', () => {
      if (this.stopped || this.peer !== peer) return;
      clearTimeout(timeout);
      clearTimeout(this.reconnectTimer);
      if (this.game) {
        this.onSignal(true);
        return;
      }
      this.game = new PartyGame(code, this.settings);
      this.onReady(this.game);
      this.publish();
    });

    peer.on('connection', connection => this.accept(connection));
    peer.on('disconnected', () => this.reconnect());
    peer.on('error', error => {
      if (this.stopped || this.peer !== peer) return;
      if (this.game) {
        if (peer.disconnected) this.reconnect();
        return;
      }
      clearTimeout(timeout);
      this.peer = null;
      peer.destroy();
      if (error.type === 'unavailable-id' && this.attempts < 4) this.open();
      else this.onError(connectionText(error));
    });
  }

  reconnect() {
    if (!this.game || this.stopped) return;
    this.onSignal(false);
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (this.peer?.disconnected && !this.peer.destroyed) this.peer.reconnect();
      if (this.peer?.disconnected && !this.peer.destroyed) this.reconnect();
    }, 3500);
  }

  accept(connection) {
    if (this.stopped || !this.game || this.connections.size >= 40) {
      connection.close();
      return;
    }
    this.connections.add(connection);
    let member = null;
    const handshake = setTimeout(() => connection.close(), 8000);
    const remove = () => {
      clearTimeout(handshake);
      this.connections.delete(connection);
      if (this.stopped || !member || member.connection !== connection) return;
      member.connection = null;
      this.game.setOffline(member.id);
      this.publish();
    };
    connection.on('close', remove);
    connection.on('error', () => {
      remove();
      connection.close();
    });
    connection.on('data', message => {
      if (this.stopped || !message || typeof message !== 'object' || message.v !== VERSION) return;
      if (!member) {
        if (message.type !== 'hello') return;
        clearTimeout(handshake);
        const response = this.register(connection, message);
        if (typeof response === 'string') {
          send(connection, 'rejected', { error: response });
          setTimeout(() => connection.close(), 300);
          return;
        }
        member = response;
        send(connection, 'joined', { id: member.id });
        this.publish();
        return;
      }
      if (member.connection !== connection) return;
      if (message.type === 'leave') {
        this.game.setOffline(member.id, true);
        remove();
        connection.close();
      } else if (message.type === 'answer') {
        const outcome = this.game.submit(member.id, message.roundId, message.value);
        send(connection, 'ack', { roundId: message.roundId, ...outcome });
        if (outcome.ok) this.publish();
      } else if (message.type === 'ready') {
        if (this.game.setReady(member.id, message.ready)) this.publish();
      } else if (message.type === 'vote') {
        if (this.game.vote(member.id, message.roundId, message.choice)) this.publish();
      } else if (message.type === 'next-ready') {
        if (this.game.markNext(member.id, message.roundId)) this.publish();
      } else if (message.type === 'nickname') {
        const name = validNickname(message.name);
        if (name && this.game.changeName(member.id, name)) this.publish();
        else send(connection, 'nickname-error', { error: name ? 'Takma adını lobide değiştirebilirsin.' : '1 ile 22 karakter arasında bir takma ad gir.' });
      } else if (message.type === 'draw') {
        const ink = this.game.draw(member.id, message.roundId, message.ink);
        if (ink !== undefined) this.broadcast('ink', { roundId: message.roundId, ink }, this.onInk);
      } else if (message.type === 'taboo-pass') {
        if (this.game.passTaboo(member.id, message.roundId, message.card)) this.publish();
      } else if (message.type === 'guess') {
        const { entry, ...outcome } = this.game.guess(member.id, message.roundId, message.value, Date.now(), message.card);
        send(connection, 'ack', { roundId: message.roundId, ...outcome });
        if (entry) this.broadcast('chat', { roundId: message.roundId, entry }, this.onChat);
        if (outcome.solved) this.publish();
      }
    });
  }

  register(connection, { token, name }) {
    if (typeof token !== 'string' || !/^[a-f0-9]{32}$/.test(token) || typeof name !== 'string') return 'Katılım bilgileri eksik.';
    const cleanName = validNickname(name);
    if (!cleanName) return '1 ile 22 karakter arasında bir takma ad gir.';
    let member = this.members.get(token);
    const priorConnection = member?.connection;
    if (!priorConnection?.open && !this.game.canJoin(member?.id)) return 'Bu oda dolu. Bir oyuncunun ayrılmasını bekle.';
    if (!member) {
      if (this.members.size >= 60) return 'Oda oyuncu sınırına ulaştı. Moderatör yeni bir oda açabilir.';
      member = { id: randomId(), connection };
      this.members.set(token, member);
    }
    member.connection = connection;
    priorConnection?.close();
    this.game.addPlayer(member.id, cleanName);
    return member;
  }

  publish() {
    if (this.stopped || !this.game) return;
    clearTimeout(this.timer);
    const now = Date.now();
    this.game.tick(now);
    if (this.game.deadline) this.timer = setTimeout(() => this.publish(), Math.max(0, this.game.deadline - Date.now()));
    this.onState(this.game.snapshot(null, now));
    for (const member of this.members.values()) {
      if (member.connection?.open) send(member.connection, 'state', { state: this.game.snapshot(member.id, now) });
    }
  }

  broadcast(type, message, onEvent) {
    onEvent(message);
    for (const member of this.members.values()) send(member.connection, type, message);
  }

  close() {
    this.stopped = true;
    clearTimeout(this.openTimeout);
    clearTimeout(this.reconnectTimer);
    clearTimeout(this.timer);
    for (const connection of this.connections) send(connection, 'ended');
    const peer = this.peer;
    if (peer) setTimeout(() => peer.destroy(), this.connections.size ? 160 : 0);
  }
}

export class GuestRoom {
  constructor(code, name, token, events) {
    Object.assign(this, { code, name, token, events, stopped: false, joined: false });
  }

  open() {
    if (!globalThis.Peer) {
      this.events.onError('Bağlantı bileşeni yüklenemedi. Sayfayı yenileyip tekrar dene.');
      return;
    }
    this.attempt(0);
  }

  attempt(retries) {
    if (this.stopped) return;
    const peer = new globalThis.Peer(PEER_OPTIONS);
    this.peer = peer;
    this.connection = null;
    const fail = (error, permanent = false) => {
      if (this.stopped || this.peer !== peer) return;
      this.peer = null;
      clearTimeout(this.timeout);
      peer.destroy();
      if (this.joined && !permanent && retries < 3) {
        this.events.onReconnect();
        this.retry = setTimeout(() => this.attempt(retries + 1), 1500);
      } else {
        this.events.onError(error);
      }
    };
    this.timeout = setTimeout(() => fail(this.joined ? 'Moderatöre yeniden ulaşılamadı. Odaya tekrar katılmayı dene.' :
      'Oda yanıt vermedi. Moderatörün ekranı açıkken tekrar dene.'), 10000);
    peer.on('error', error => {
      if (this.connection?.open) return;
      fail(connectionText(error), error.type === 'browser-incompatible');
    });
    peer.on('open', () => {
      if (this.stopped || this.peer !== peer) return;
      const connection = peer.connect(peerId(this.code), { reliable: true, serialization: 'json' });
      if (!connection) {
        fail('Oda bağlantısı başlatılamadı. Tekrar dene.');
        return;
      }
      this.connection = connection;
      let accepted = false;
      connection.on('open', () => send(connection, 'hello', { token: this.token, name: this.name }));
      connection.on('close', () => {
        if (accepted && this.joined) this.restart(peer);
        else fail('Oda bağlantısı kapandı. Tekrar dene.');
      });
      connection.on('error', () => {
        if (accepted && this.joined) this.restart(peer);
        else fail('Cihazlar birbirine bağlanamadı. Aynı Wi‑Fi ağına bağlanıp tekrar dene.');
      });
      connection.on('data', message => {
        if (this.stopped || this.peer !== peer || message?.v !== VERSION) return;
        if (message.type === 'rejected') fail(message.error, true);
        if (message.type === 'joined') {
          clearTimeout(this.timeout);
          accepted = true;
          this.joined = true;
        }
        if (!accepted) return;
        if (message.type === 'state') this.events.onState(message.state);
        if (message.type === 'ack') this.events.onAck(message);
        if (message.type === 'ink') this.events.onInk(message);
        if (message.type === 'chat') this.events.onChat(message);
        if (message.type === 'nickname-error') this.events.onNicknameError(message.error);
        if (message.type === 'ended') fail('Moderatör odayı kapattı.', true);
      });
    });
  }

  restart(peer) {
    if (this.stopped || this.peer !== peer) return;
    this.peer = null;
    this.connection = null;
    clearTimeout(this.timeout);
    peer.destroy();
    this.events.onReconnect();
    this.retry = setTimeout(() => this.attempt(0), 1000);
  }

  transmit(type, content) {
    if (!this.connection?.open || this.stopped) return false;
    try {
      send(this.connection, type, content);
      return true;
    } catch {
      return false;
    }
  }

  close() {
    this.stopped = true;
    clearTimeout(this.retry);
    clearTimeout(this.timeout);
    send(this.connection, 'leave');
    const peer = this.peer;
    if (peer) setTimeout(() => peer.destroy(), this.connection?.open ? 120 : 0);
  }
}
