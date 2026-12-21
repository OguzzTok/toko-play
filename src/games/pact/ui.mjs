import { esc } from '../../ui.mjs';
import { fruits } from './engine.mjs';

const symbols = [
  '<path d="M15 42Q31 27 34 7Q51 15 47 42" fill="none" stroke="#efe5a0" stroke-width="4"/><g fill="#d83625"><circle cx="16" cy="43" r="14"/><circle cx="45" cy="46" r="14"/></g><path d="M32 10Q21 0 5 9q15 14 27 1" fill="#6dd997"/>',
  '<path d="M5 46Q6 12 50 12L58 8 56 19Q60 50 14 53L4 57Z" fill="#ffca32"/><path d="M14 30Q20 18 39 18" stroke="#fff2aa" stroke-width="5" fill="none"/>',
  '<path d="M29 14Q28 2 42 2v5q-10-1-9 9" fill="#ecb574"/><path d="M23 16Q35 5 42 22T54 45Q53 60 33 60T9 45q1-11 14-29" fill="#87cf5b"/>',
  '<path d="M29 21Q8 12 17 2q25 2 12 19M30 23Q50 22 58 5q-17 1-28 18" fill="#73c88e"/><g fill="#a975e3" stroke="#502c71">' +
    [
      [20, 24],
      [43, 24],
      [32, 25],
      [23, 38],
      [42, 38],
      [32, 51],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/>`)
      .join('') +
    '</g>',
];
function fruit(i) {
  return `<svg class="pc-fruit" viewBox="0 0 64 64" role="img" aria-label="${fruits[i]}" stroke="#4a1917" stroke-width="1.5">${symbols[i]}<ellipse cx="${[12, 26, 22, 29][i]}" cy="${[38, 26, 37, 22][i]}" rx="4" ry="3" fill="#fffcda" stroke="none"/></svg>`;
}
const name = (s, i) => esc(s.players.find((p) => p.id === s.round.pact.seats[i].id)?.name);
const tag = (s, i) => (i === s.round.pact.index ? 'Sen' : name(s, i));

function order(a, me) {
  return `<div class="pc-order"><span>Siparişin</span>${a.target.map((n, i) => (n ? `<b>${fruit(i)}${Math.min(me.stock[i], n)}/${n}${me.stock[i] >= n ? ' ✓' : ''}</b>` : '')).join('')}</div>`;
}

function stock(a, i, select) {
  return a.seats[i].stock
    .map((n, k) =>
      select
        ? `<button data-pc-${i === a.index ? 'give' : 'want'}="${k}" data-pc-seat="${i}" aria-pressed="false" ${n ? '' : 'disabled'}>${fruit(k)}${n}</button>`
        : `<span>${fruit(k)}${n}</span>`,
    )
    .join('');
}

function requests(s, a) {
  if (a.locked) {
    const status = a.paired
      ? 'El sıkıştınız!'
      : a.incoming.length
        ? 'Kararlar bekleniyor'
        : 'Gelen teklif yok';
    return `<strong class="pc-wait">${status}</strong>`;
  }
  return a.incoming
    .map(
      (o) => `<button class="pc-message" data-pc-accept="${o.from}" ${o.available ? '' : 'disabled'}>
    <b>${name(s, o.from)}</b><span>${fruit(o.give)} → Sen</span><span>Sen → ${fruit(o.want)}</span>
    <em>${o.available ? 'Kabul et' : 'Ayrıldı'}</em>
  </button>`,
    )
    .join('');
}

function receipt(s) {
  const a = s.round.pact;
  return `<div class="pc-deals">${
    a.deals
      .map(
        (d) => `
    <div class="pc-swap ${[d.from, d.to].includes(a.index) ? 'pc-mine' : ''}">
      <b>${tag(s, d.from)}</b>${fruit(d.give)}<i>⇄</i>${fruit(d.want)}<b>${tag(s, d.to)}</b>
    </div>`,
      )
      .join('') || '<b>Bu kez takas yok</b>'
  }</div>`;
}

function market(s, phone) {
  const a = s.round.pact;
  const me = a.seats[a.index];
  const offer = a.phase === 'offer';
  const settled = a.phase === 'settle';
  const stands = a.seats
    .map((_, i) =>
      i === a.index ? '' : `<div class="pc-stall"><b>${name(s, i)}</b><div>${stock(a, i, phone)}</div></div>`,
    )
    .join('');
  const active = phone && !settled && !a.locked;
  let content;
  if (settled) content = receipt(s);
  else if (!phone) content = stands;
  else if (!offer) content = requests(s, a);
  else if (a.locked)
    content = a.own
      ? `<div class="pc-swap"><b>Sen</b>${fruit(a.own.give)}⇄${fruit(a.own.want)}<b>${name(s, a.own.to)}</b></div>`
      : 'Pas geçtin';
  else
    content = `<div class="pc-your">Ver <div>${stock(a, a.index, true)}</div></div>
     <h2>Kimden ne alırsın?</h2>${stands}`;
  return `<section class="pc-market">
    <div class="pc-awning"></div>
    <div class="pc-clock"><b>Pazar ${a.wave + 1}/3</b>${me ? `<b>★ ${a.points}</b>` : ''}
      ${settled ? '' : `<span data-pc-count>${a.seats.filter((p) => p.ready).length}/${a.seats.length}</span>`}</div>
    ${phone ? `<h1 id="player-heading" class="sr-only" tabindex="-1">${s.round.prompt}</h1>${order(a, me)}` : ''}
    <div class="pc-content">${content}</div>
    ${active ? `<div class="pc-actions"><button data-pc-pass>Pas</button>${offer ? '<button data-pc-send disabled>Teklif yolla</button>' : ''}</div>` : ''}
  </section>`;
}
export const phoneView = (s) => market(s, true);
export const hostView = (s) => market(s, false);
export function resultView(s) {
  const deals = s.round.pact.seats.reduce((n, p) => n + p.trades, 0) / 2;
  return `<div class="pc-result">${fruit(0)} ${deals} takas ${fruit(2)}</div>`;
}
export function sync(root, s) {
  const el = root.querySelector('[data-pc-count]');
  const { seats } = s.round.pact;
  if (el) el.textContent = seats.filter((p) => p.ready).length + '/' + seats.length;
}
export function mount(root, s, send) {
  const pass = root.querySelector('[data-pc-pass]');
  if (!pass) return;
  const a = s.round.pact;
  const stage = { phase: a.phase, wave: a.wave };
  pass.onclick = () => send({ ...stage, pass: true });
  if (a.phase === 'accept') {
    root
      .querySelectorAll('[data-pc-accept]')
      .forEach((btn) => (btn.onclick = () => send({ ...stage, from: Number(btn.dataset.pcAccept) })));
    return;
  }
  const action = root.querySelector('[data-pc-send]');
  const available = a.seats[a.index].stock;
  const value = { ...stage, give: available.findIndex((n, i) => n > a.target[i]) };
  const give = root.querySelectorAll('[data-pc-give]');
  const want = root.querySelectorAll('[data-pc-want]');
  function refresh() {
    give.forEach((btn, i) => btn.setAttribute('aria-pressed', value.give === i));
    want.forEach((btn) => {
      const i = Number(btn.dataset.pcWant),
        seat = Number(btn.dataset.pcSeat);
      btn.disabled = !a.seats[seat].stock[i] || value.give === i;
      btn.setAttribute('aria-pressed', !btn.disabled && value.to === seat && value.want === i);
    });
    action.disabled = value.want == null || value.want === value.give || value.give < 0;
  }
  give.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        value.give = i;
        refresh();
      }),
  );
  want.forEach(
    (btn) =>
      (btn.onclick = () => {
        value.to = Number(btn.dataset.pcSeat);
        value.want = Number(btn.dataset.pcWant);
        refresh();
      }),
  );
  refresh();
  action.onclick = () => send(value);
}
