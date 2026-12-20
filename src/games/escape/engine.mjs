export const game = {
  id: 'escape',
  name: 'Gece Kaçışı',
  group: 'Refleks',
  min: 2,
  span: '21 sn',
  rapid: true,
  demoPlayers: 3,
  description: 'Gece trafiğini yar, altınları topla ve son düzlükte öne geç.',
};
export const guide = [
  [
    'Üç şeritten birine dokun veya ← → ile kaç. Altın her kapıda başka şeride geçer. Yol gitgide hızlanır.',
    'Bariyerden hemen önce zıpla. Boşluk tuşunu da kullanabilirsin. Tekrar zıplamak için üç kapı gerekir.',
    'Üstünde yıldız olan bariyeri aşarsan altın da senin. Yeni bir hamle yapmadan üç kapıdan fazla ilerlersen puan akışı durur.',
  ],
  '24 kapı var. Temiz geçiş +2, altın +2, arka arkaya her altı temiz geçiş +1. Bariyer seriyi kırar. En fazla 100 puan.',
];

export const firstGate = 3000;
export const jumpCooldown = 3;
export const speed = (gate) => (gate < 8 ? 930 : gate < 16 ? 695 : 525);

function course(shuffle) {
  let at = firstGate,
    previous = 1;
  return Array.from({ length: 24 }, (_, i) => {
    if (i) at += speed(i);
    const lanes = shuffle([0, 1, 2].filter((l) => l !== previous));
    const gold = (previous = lanes[0]);
    const other = shuffle([0, 1, 2].filter((l) => l !== gold));
    // Red-and-gold jumps are spaced so a perfect path is always possible.
    const risky = i % 5 === 3;
    const barriers = risky ? [gold] : other.slice(0, i < 8 ? 1 : 2);
    return { at, gold, barriers };
  });
}

export function createRound(eligible, shuffle) {
  const gates = course(shuffle);
  return {
    gates,
    duration: gates.at(-1).at + 1100,
    prompt: 'Çatılarda son sürat',
    done: false,
    racers: new Map(
      eligible.map(({ id }) => [id, { id, last: -1, lane: 1, score: 0, combo: 0, coins: 0, jumpAt: 0 }]),
    ),
  };
}

export function pass(gate, lane, jump, combo) {
  if (!jump && gate.barriers.includes(lane)) return { gain: 0, coin: false, streak: 0 };
  const coin = gate.gold === lane;
  return { gain: 2 + Number(coin) * 2 + Number((combo + 1) % 6 === 0), coin, streak: combo + 1 };
}

// The phone sends its lane at each crossing. Gate timings, collision, cooldown,
// streak and score are verified on the moderator's clock.
export function move(r, id, value, elapsed) {
  const racer = r.racers.get(id);
  const { index, lane, jump } = value ?? {};
  const gate = Number.isInteger(index) && r.gates[index];
  if (
    !racer ||
    r.done ||
    !gate ||
    index <= racer.last ||
    !Number.isInteger(lane) ||
    lane < 0 ||
    lane > 2 ||
    typeof jump !== 'boolean' ||
    (jump && index < racer.jumpAt) ||
    !Number.isFinite(elapsed) ||
    elapsed < gate.at - 80 ||
    elapsed > gate.at + 480
  )
    return { ok: false, error: 'Kapı kaçtı.' };
  const combo = racer.last + 1 === index ? racer.combo : 0;
  const { gain, coin, streak } = pass(gate, lane, jump, combo);
  Object.assign(racer, {
    last: index,
    lane,
    combo: streak,
    score: racer.score + gain,
    coins: racer.coins + Number(coin),
  });
  if (jump) racer.jumpAt = index + jumpCooldown;
  return { ok: true };
}

export function timeout(r) {
  r.done = true;
}
export function view(r, id) {
  const own = r.racers.get(id);
  return {
    card: 0,
    escape: {
      gates: r.gates,
      own: own && { ...own },
      racers: [...r.racers.values()].map(({ id, score, coins, last }) => ({ id, score, coins, last })),
    },
  };
}
export function score(r) {
  return { points: (id) => r.racers.get(id)?.score ?? 0, result: {} };
}
export function botMoves(r, id) {
  if (!r.racers.has(id)) return [];
  return r.gates.map(({ at, gold, barriers }, index) => {
    const lane = Math.random() < 0.77 ? gold : (gold + 1) % 3;
    const jump = barriers.includes(gold) && Math.random() < 0.8;
    return { delay: at + 30, value: { index, lane, jump } };
  });
}
