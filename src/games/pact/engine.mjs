export const game = {
  id: 'pact',
  name: 'Gece Pazarı',
  group: 'Pazarlık',
  min: 2,
  demoPlayers: 4,
  span: '84 sn',
  description: 'Arkadaşınla pazarlık et. Kendi siparişini tamamlarken rakibine son meyveyi verme.',
};
export const guide = [
  [
    'Gizli siparişindeki eksik meyveleri bul. Bir meyveni seç ve istediğin meyveye arkadaşının tezgâhında dokun.',
    'Masada pazarlık et ve teklif yolla. Ters yönde aynı teklifi verdiyseniz doğrudan anlaşırsınız.',
    'Diğer tekliflerden birini kabul edebilirsin. Teklife koyduğun meyve ayrılır. İstemiyorsan pas geç.',
  ],
  'Üç pazardan sonra siparişe uyan her meyve 12, tamamlanan her meyve grubu 10 puan. İlk iki takasın her biri 10 puan getirir. Takas yapmayan puan alamaz.',
];
export const fruits = ['Kiraz', 'Limon', 'Armut', 'Mor üzüm'];

export function createRound(players, shuffle) {
  const order = shuffle([0, 1, 2, 3]);
  const seats = shuffle(players).map(({ id }, i) => {
    const first = order[i % 4],
      second = order[(i + 2) % 4];
    const stock = [1, 1, 1, 1],
      target = [0, 0, 0, 0];
    stock[first]++;
    target[first] = 3;
    target[second] = 2;
    return { id, stock, target, trades: 0 };
  });
  return {
    seats,
    wave: 0,
    phase: 'offer',
    offers: new Map(),
    answers: new Map(),
    deals: [],
    prompt: 'Tezgâhlar açık',
    duration: 15000,
    done: false,
  };
}

function mirrored(r, i) {
  const a = r.offers.get(i);
  const b = a && r.offers.get(a.to);
  return b?.to === i && b.give === a.want && b.want === a.give;
}

// Outgoing units are reserved, so accepting an incoming bid can never oversell.
function inbox(r, i) {
  const own = r.offers.get(i);
  return [...r.offers]
    .filter(([from, o]) => o?.to === i && !mirrored(r, from))
    .map(([from, o]) => ({ from, ...o, available: r.seats[i].stock[o.want] > Number(own?.give === o.want) }));
}

function settle(r) {
  r.deals = [];
  for (const [from, o] of r.offers) {
    if (!o || !(mirrored(r, from) ? from < o.to : r.answers.get(o.to) === from)) continue;
    const a = r.seats[from],
      b = r.seats[o.to];
    a.stock[o.give]--;
    a.stock[o.want]++;
    b.stock[o.want]--;
    b.stock[o.give]++;
    a.trades++;
    b.trades++;
    r.deals.push({ from, ...o });
  }
  r.phase = 'settle';
  r.duration = 4000;
  r.prompt = r.deals.length ? 'El sıkıştık!' : 'Pazar kapandı';
}

export function timeout(r) {
  if (r.done) return;
  if (r.phase === 'offer') {
    r.phase = 'accept';
    r.duration = 9000;
    r.prompt = 'Anlaştık mı?';
    r.seats.forEach((_, i) => {
      if (!inbox(r, i).some((o) => o.available)) r.answers.set(i, null);
    });
    if (r.answers.size === r.seats.length) settle(r);
  } else if (r.phase === 'accept') settle(r);
  else if (r.wave === 2) r.done = true;
  else {
    r.phase = 'offer';
    r.wave++;
    r.offers.clear();
    r.answers.clear();
    r.deals = [];
    r.duration = 15000;
    r.prompt = r.wave === 2 ? 'Son pazar' : 'Tezgâhlar açık';
  }
}

export function move(r, id, v) {
  const i = r.seats.findIndex((p) => p.id === id);
  const fail = { ok: false, error: 'Teklif geçersiz.' };
  if (i < 0 || r.done || v?.phase !== r.phase || v.wave !== r.wave || r.phase === 'settle') return fail;
  const offering = r.phase === 'offer';
  const decisions = offering ? r.offers : r.answers;
  if (decisions.has(i)) return fail;
  if (v.pass === true) decisions.set(i, null);
  else if (offering) {
    const { give, want, to } = v;
    if (
      ![give, want, to].every(Number.isInteger) ||
      i === to ||
      give === want ||
      !r.seats[i].stock[give] ||
      !r.seats[to]?.stock[want]
    )
      return fail;
    decisions.set(i, { to, give, want });
  } else {
    if (!inbox(r, i).some((o) => o.from === v.from && o.available)) return fail;
    decisions.set(i, v.from);
  }
  const advance = decisions.size === r.seats.length;
  if (advance) timeout(r);
  return { ok: true, advance };
}

function points(p) {
  if (!p?.trades) return 0;
  return p.target.reduce(
    (sum, n, i) => sum + Math.min(n, p.stock[i]) * 12 + (n && p.stock[i] >= n ? 10 : 0),
    10 * Math.min(p.trades, 2),
  );
}

export function view(r, id) {
  const index = r.seats.findIndex((p) => p.id === id);
  const me = r.seats[index];
  const decisions = r.phase === 'offer' ? r.offers : r.answers;
  const locked = decisions.has(index);
  return {
    card: r.wave + ':' + r.phase + ':' + locked,
    pact: {
      index,
      phase: r.phase,
      wave: r.wave,
      locked,
      seats: r.seats.map(({ id, stock, trades }, i) => ({
        id,
        stock: [...stock],
        trades,
        ready: decisions.has(i),
      })),
      ...(me && {
        target: me.target.slice(),
        own: r.offers.get(index),
        points: points(me),
        ...(r.phase === 'accept' && { incoming: inbox(r, index), paired: !!mirrored(r, index) }),
      }),
      deals: r.deals,
    },
  };
}
export function score(r) {
  return { points: (id) => points(r.seats.find((p) => p.id === id)), result: {} };
}

export function botMoves(r, id) {
  if (r.done || r.phase === 'settle') return [];
  const { pact: a } = view(r, id);
  if (a.locked) return [];
  const me = a.seats[a.index];
  const worth = (give, want) =>
    Number(me.stock[want] < a.target[want]) - Number(me.stock[give] <= a.target[give]);
  const choices = [];
  if (a.phase === 'offer') {
    a.seats.forEach((p, to) => {
      if (to === a.index) return;
      me.stock.forEach((amount, give) =>
        p.stock.forEach((count, want) => {
          if (count && amount && give !== want)
            choices.push({ give, want, to, weight: worth(give, want) + Math.random() });
        }),
      );
    });
  } else
    for (const o of a.incoming) {
      if (o.available) choices.push({ from: o.from, weight: worth(o.want, o.give) + Math.random() });
    }
  const best = choices.sort((x, y) => y.weight - x.weight)[0];
  const action = best && best.weight >= 0 ? best : { pass: true };
  return [
    { delay: 1800 + Math.floor(Math.random() * 2900), value: { phase: a.phase, wave: a.wave, ...action } },
  ];
}
