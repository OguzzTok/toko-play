export const game = {
  id: 'auction',
  name: 'Sahte Müzayede',
  group: 'Blöf',
  min: 2,
  demoPlayers: 4,
  span: '76 sn',
  description: 'Üç antikadan biri sahte. Rakibinin sözünü tart, altınlarını koru.',
};

export const guide = [
  [
    'Dört satış için 16 altının var. Her satışta üç eserden biri sahte. Sadece birinin raporunu görürsün. Masada doğruyu söylemek zorunda değilsin.',
    'Bir esere gizli teklif ver. Aynı eserde eşit teklifler elenir. Kalan en yüksek teklif kazanır ve ödenir.',
    'Bir kez sigorta kullanabilirsin. Kazandığın eser sahte çıkarsa altınların geri gelir. Aynı türden iki gerçek eser topla.',
  ],
  'Gerçek eser yıldız değerini getirir. Aynı türün ikinci, üçüncü ve dördüncü kopyaları +5. Sahte eser 0. En zengin koleksiyon 100 puan, diğerleri değeriyle orantılı puan alır.',
];

export const names = ['Kedi Saati', 'Çay Balinası', 'Ay Mandolini'];
const sales = 4;
const bidding = 14_000;

export function createRound(players, shuffle) {
  const gallery = Array.from({ length: sales }, () => ({
    prices: shuffle([8, 11, 14]),
    fake: shuffle([0, 1, 2])[0],
    reports: new Map(shuffle(players).map(({ id }, i) => [id, i % 3])),
  }));
  return {
    gallery,
    index: 0,
    bids: new Map(),
    reveal: false,
    done: false,
    duration: bidding,
    prompt: 'Kapalı teklifler',
    seats: players.map(({ id }) => ({ id, coins: 16, total: 0, insured: false, collection: [0, 0, 0] })),
  };
}

function resolve(r) {
  const { prices, fake } = r.gallery[r.index];
  const frequency = new Map();
  const key = (bid) => bid.lot + ':' + bid.gold;
  for (const bid of r.bids.values()) {
    frequency.set(key(bid), (frequency.get(key(bid)) || 0) + 1);
  }
  for (const bid of r.bids.values()) bid.tied = frequency.get(key(bid)) > 1;
  r.sales = prices.map((price, lot) => {
    const winner = [...r.bids.values()]
      .filter((b) => b.lot === lot && !b.tied)
      .sort((a, b) => b.gold - a.gold)[0];
    if (!winner) return null;
    const seat = r.seats.find((s) => s.id === winner.id);
    const refunded = winner.insure && lot === fake;
    const gain = lot === fake ? 0 : price + (seat.collection[lot] ? 5 : 0);
    if (lot !== fake) seat.collection[lot]++;
    if (!refunded) seat.coins -= winner.gold;
    seat.total += gain;
    return { id: seat.id, paid: winner.gold, gain, refunded };
  });
  r.reveal = true;
  r.duration = 5000;
  r.prompt = r.sales.some(Boolean) ? 'Satıldı!' : 'Satış yok';
}

export function move(r, id, value) {
  const seat = r.seats.find((s) => s.id === id);
  if (!seat || r.done || r.reveal || value?.sale !== r.index || r.bids.has(id))
    return { ok: false, error: 'Bu satış kapandı.' };
  const { lot, gold, insure } = value;
  if (![0, 1, 2].includes(lot) || !Number.isInteger(gold) || gold < 1 || gold > seat.coins)
    return { ok: false, error: 'Eseri ve teklifini kontrol et.' };
  if (typeof insure !== 'boolean' || (insure && seat.insured))
    return { ok: false, error: 'Sigorta hakkın kalmadı.' };
  seat.insured ||= insure;
  r.bids.set(id, { id, lot, gold, insure });
  if (r.seats.every((s) => !s.coins || r.bids.has(s.id))) resolve(r);
  return { ok: true, advance: r.reveal };
}

export function timeout(r) {
  if (r.done) return;
  if (!r.reveal) return resolve(r);
  if (r.index === sales - 1 || r.seats.every((p) => !p.coins)) {
    r.done = true;
    return;
  }
  r.index++;
  r.reveal = false;
  r.bids.clear();
  r.prompt = 'Kapalı teklifler';
  r.duration = bidding;
}

export function view(r, id) {
  const { prices, fake, reports } = r.gallery[r.index];
  const report = reports.get(id);
  const own = r.bids.get(id);
  const self = r.seats.find((s) => s.id === id);
  return {
    card: r.index * 3 + (r.reveal ? 2 : Number(!!own)),
    auction: {
      index: r.index,
      prices: [...prices],
      reveal: r.reveal,
      seats: r.seats.map(({ id, coins, total, collection }) => ({
        id,
        coins,
        total,
        collection: [...collection],
        ready: !coins || r.bids.has(id),
      })),
      ...(self && { insured: self.insured, report, authentic: report !== fake, own: own && { ...own } }),
      ...(r.reveal && { fake, sales: r.sales, bids: [...r.bids.values()].map((b) => ({ ...b })) }),
    },
  };
}

export function score(r) {
  const best = Math.max(1, ...r.seats.map((s) => s.total));
  return {
    points: (id) => Math.round((100 * (r.seats.find((s) => s.id === id)?.total || 0)) / best),
    result: {},
  };
}

export function botMoves(r, id) {
  const { auction: a } = view(r, id);
  const seat = a.seats.find((s) => s.id === id);
  if (!seat?.coins || r.reveal || r.done) return [];
  const value = (i) =>
    a.prices[i] + (seat.collection[i] ? 5 : 0) + (i === a.report ? 7 : 0) + Math.random() * 8;
  const choices = [0, 1, 2].filter((i) => i !== a.report || a.authentic).map((i) => ({ i, w: value(i) }));
  const lot = choices.sort((a, b) => b.w - a.w)[0].i;
  const gold = Math.min(
    seat.coins,
    Math.max(1, Math.round(seat.coins / (sales - r.index) + Math.random() * 4 - 2)),
  );
  return [
    {
      delay: 1800 + Math.floor(Math.random() * 3200),
      value: {
        sale: r.index,
        lot,
        gold,
        insure: lot !== a.report && !a.insured && gold >= 4,
      },
    },
  ];
}
