import { PartyGame } from './game.mjs';
import { tables } from './games/engines.mjs';

const names = [
  'Toko',
  'Kızıl Tilki',
  'Gece Kuşu',
  'Mavi Balık',
  'Atlas',
  'Ada',
  'Kivi',
  'Güneş',
  'Gölge',
  'Luna',
  'Nane',
];

// Practice runs the multiplayer engine locally, including all input validation and deadlines.
export function practiceRoom(game, { update, ack }) {
  const engine = tables[game];
  const room = new PartyGame('PROVA', { mode: 'manual', games: [game], rounds: 1 });
  const me = 'player';
  const size = Math.max(engine.game.min, engine.game.demoPlayers || 2);
  room.addPlayer(me, 'Sen');
  const bots = names.slice(0, size - 1).map((name, i) => {
    const id = 'bot' + i;
    room.addPlayer(id, name);
    return id;
  });

  let clock,
    phase,
    closed = false;
  const timers = new Set();
  function clearBots() {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }
  function schedule() {
    clearBots();
    for (const id of bots) {
      for (const { delay, value } of engine.botMoves(room.round, id)) {
        const timer = setTimeout(
          () => {
            timers.delete(timer);
            if (closed || room.stage !== 'table') return;
            const input = typeof value === 'function' ? value() : value;
            if (input != null && room.submit(id, room.roundId, input).ok) publish();
          },
          Math.max(0, delay),
        );
        timers.add(timer);
      }
    }
  }
  function publish() {
    if (closed) return;
    clearTimeout(clock);
    room.tick();
    if (room.stage === 'result') for (const id of bots) room.markNext(id, room.roundId);
    if (room.stage !== 'table') clearBots();
    else if (phase !== room.windowId) {
      phase = room.windowId;
      schedule();
    }
    if (room.deadline) clock = setTimeout(publish, Math.max(1, room.deadline - Date.now()));
    update(room.snapshot(me));
  }
  return {
    open() {
      if (!room.start()) throw new Error('Prova için yeterli oyuncu yok.');
      engine.prepareDemo?.(room.round, me);
      publish();
    },
    transmit(type, { value, roundId }) {
      if (closed) return false;
      if (type === 'answer') {
        const response = room.submit(me, roundId, value);
        queueMicrotask(() => {
          if (!closed) {
            ack(response.error);
            publish();
          }
        });
      } else if (type === 'next-ready') {
        room.markNext(me, roundId);
        publish();
      }
      return true;
    },
    close() {
      closed = true;
      clearTimeout(clock);
      clearBots();
    },
  };
}
