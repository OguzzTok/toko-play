export const game = {
  id: 'pisti',
  name: 'Pişti',
  group: 'İskambil',
  min: 2,
  span: '1 deste',
  description: 'Valeni sakla, tek kartı eşle ve pişti yap.',
};

export const guide = [
  [
    'Sıran gelince bir karta dokun. 10 saniyede oynamazsan kartın otomatik atılır.',
    'Üsttekiyle aynı değeri veya bir vale atıp masayı topla. Tek kartı eşlersen pişti!',
    'Eller bitince yeniden kart dağıtılır. Deste bittiğinde kalanları son toplayan alır.',
  ],
  'Pişti +10, vale üstüne vale ile pişti +20. As ve vale +1, ♣2 +2, ♦10 +3. En çok kart tek kişideyse +3. En yüksek el 100 parti puanı alır, diğerleri orantılı puan kazanır. Hiç kart oynamayan puan alamaz.',
];

// A, 2, ..., J, Q, K. Each rank is ordered ♣ ♦ ♥ ♠.
export const rank = (card) => Math.floor(card / 4);
const jack = 10;
function value(card) {
  if (card === 4) return 2;
  if (card === 37) return 3;
  return Number(rank(card) === 0 || rank(card) === jack);
}

function stage(r, phase, duration, prompt) {
  r.phase = phase;
  r.duration = duration;
  r.prompt = prompt;
}

function deal(r) {
  const size = Math.min(4, r.stock.length / r.seats.length);
  for (const { id } of r.seats) r.hands.set(id, r.stock.splice(0, size));
}

export function createRound(eligible, shuffle) {
  const seats = shuffle(eligible).map(({ id }) => ({
    id,
    collected: 0,
    tally: 0,
    bonus: 0,
    played: false,
  }));
  const stock = shuffle(Array.from({ length: 52 }, (_, i) => i));
  // Keep extra cards face down under the opening pile so everyone plays equally often.
  const pile = stock.splice(0, 4 + (48 % seats.length));
  if (rank(pile.at(-1)) === jack) {
    const index = stock.findIndex((card) => rank(card) !== jack);
    [stock[index], pile[pile.length - 1]] = [pile.at(-1), stock[index]];
  }
  const r = {
    seats,
    hands: new Map(),
    stock,
    pile,
    seq: 0,
    total: stock.length,
    collector: null,
    last: null,
    done: false,
    winners: [],
    majority: null,
  };
  deal(r);
  stage(r, 'turn', 10000, 'Kart sırası');
  return r;
}

// Solo rehearsal only. The second move teaches a pişti following a normal capture.
// The remainder of the shuffled deck stays in order with no replacement cards.
export function prepareDemo(r, playerId) {
  if (r.seats.length !== 2 || r.seq !== 0 || !r.hands.has(playerId)) return;
  if (r.seats[0].id !== playerId) r.seats.reverse();
  const deck = [...r.pile, ...[...r.hands.values()].flat(), ...r.stock];
  const human = [26, 32, 9, 46]; // 7♥ takes the opening 7♠, then 9♣ takes 9♦.
  const top = 27,
    hiddenTen = 37;
  r.demoDiscard = 33;
  const scripted = new Set([top, hiddenTen, r.demoDiscard, ...human]);
  r.stock = deck.filter((card) => !scripted.has(card));
  r.pile = [hiddenTen, ...r.stock.splice(0, 2), top];
  r.hands.set(playerId, human);
  r.hands.set(r.seats[1].id, [r.demoDiscard, ...r.stock.splice(0, 3)]);
}

function current(r) {
  return r.phase === 'turn' ? r.seats[r.seq % r.seats.length] : null;
}

function choose(r, id) {
  const hand = r.hands.get(id);
  if (r.demoDiscard !== undefined && r.seq === 1 && !r.pile.length) return r.demoDiscard;
  if (r.pile.length) {
    const match = hand.find((card) => rank(card) === rank(r.pile.at(-1)));
    if (match !== undefined) return match;
    const wild = hand.find((card) => rank(card) === jack);
    if (wild !== undefined) return wild;
  }
  // Prefer an ordinary discard. Save a jack for a later capture.
  const cost = (card) => (rank(card) === jack ? 4 : value(card));
  return hand.reduce((best, card) => (cost(card) < cost(best) ? card : best));
}

export function botMove(r, id) {
  if (current(r)?.id !== id || !r.hands.has(id)) return null;
  return `${r.seq}:${choose(r, id)}`;
}

// Store both ends of the play for the shared screen and reconnecting players.
function event(r, seat, card, auto) {
  return {
    id: seat.id,
    card,
    auto,
    prevTop: r.pile.at(-1) ?? null,
    prevCount: r.pile.length,
    taken: 0,
    bonus: 0,
    gain: 0,
  };
}

function collect(r, seat, bonus) {
  const gain = r.pile.reduce((sum, card) => sum + value(card), bonus);
  Object.assign(r.last, { taken: r.pile.length, gain, bonus });
  seat.tally += gain;
  seat.bonus += bonus;
  seat.collected += r.pile.length;
  r.collector = seat;
  r.pile = [];
}

function play(r, seat, card, auto) {
  const hand = r.hands.get(seat.id);
  hand.splice(hand.indexOf(card), 1);
  if (!auto) seat.played = true;
  r.last = event(r, seat, card, auto);
  const match = r.last.prevCount > 0 && rank(card) === rank(r.last.prevTop);
  const wild = rank(card) === jack;
  r.pile.push(card);
  r.seq++;
  if (match || (wild && r.last.prevCount > 0)) {
    const bonus = match && r.last.prevCount === 1 ? (wild ? 20 : 10) : 0;
    collect(r, seat, bonus);
    stage(r, 'take', bonus ? 3200 : 2450, bonus ? 'Pişti!' : 'Masa alındı');
  } else {
    stage(r, 'play', 650, 'Kart atıldı');
  }
}

export function move(r, id, input) {
  const seat = current(r);
  if (!seat || seat.id !== id) return { ok: false, error: 'Sıranı bekle.' };
  const card = r.hands.get(id).find((c) => input === `${r.seq}:${c}`);
  if (card === undefined) return { ok: false, error: 'Elinden bir kart seç.' };
  play(r, seat, card, false);
  return { ok: true, advance: true };
}

function finish(r) {
  const most = Math.max(...r.seats.map((s) => s.collected));
  const leaders = r.seats.filter((s) => s.collected === most);
  if (leaders.length === 1 && leaders[0].played) {
    r.majority = leaders[0].id;
    leaders[0].tally += 3;
  }
  for (const seat of r.seats) if (!seat.played) seat.tally = 0;
  const best = Math.max(...r.seats.map((s) => s.tally));
  r.winners = r.seats.filter((s) => s.played && s.tally === best && best > 0).map((s) => s.id);
  stage(r, 'finish', 4800, 'El sonucu');
}

export function timeout(r) {
  if (r.done) return;
  if (r.phase === 'turn') {
    const seat = current(r);
    play(r, seat, choose(r, seat.id), true);
  } else if (r.phase === 'finish') {
    r.done = true;
  } else if (r.seq < r.total) {
    const next = r.seats[r.seq % r.seats.length];
    if (!r.hands.get(next.id).length) deal(r);
    stage(r, 'turn', 10000, 'Kart sırası');
  } else if (r.pile.length && r.collector) {
    r.last = event(r, r.collector, null, false);
    collect(r, r.collector, 0);
    stage(r, 'sweep', 2200, 'Son kartlar');
  } else {
    finish(r);
  }
}

export function view(r, id) {
  return {
    card: `${r.seq}:${r.phase}`,
    pisti: {
      phase: r.phase,
      seq: r.seq,
      total: r.total,
      turn: current(r)?.id ?? null,
      hand: r.hands.get(id)?.slice() ?? [],
      top: r.pile.at(-1) ?? null,
      pileSize: r.pile.length,
      stock: r.stock.length,
      seats: r.seats.map(({ id, collected, tally, bonus }) => ({
        id,
        left: r.hands.get(id).length,
        collected,
        tally,
        bonus,
      })),
      last: r.last && { ...r.last },
      winners: r.winners.slice(),
      majority: r.majority,
    },
  };
}

export function score(r) {
  const best = Math.max(1, ...r.seats.map((s) => s.tally));
  const points = new Map(r.seats.map((s) => [s.id, s.played ? Math.round((s.tally * 100) / best) : 0]));
  return {
    points: (id) => points.get(id) ?? 0,
    result: { winners: r.winners.slice(), majority: r.majority },
  };
}

export function botMoves(round, id) {
  const value = botMove(round, id);
  return value ? [{ delay: 1030, value }] : [];
}
