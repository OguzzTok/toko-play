import { esc } from '../../ui.mjs';
import { names } from './engine.mjs';

const art = [
  `<path d="M26 96q19-8 0-47L17 9l27 13h13L83 9 74 49Q61 86 74 96Z" fill="#211a2a"/>
   <path d="m27 30 17 5-4 7q-10 0-13-12m46 0-17 5 4 7q10 0 13-12" fill="#ffe7a8"/>
   <circle cx="50" cy="67" r="25" fill="#b43a22"/><circle cx="50" cy="67" r="20" fill="#fff1be"/>
   <circle cx="50" cy="67" r="17" stroke="#723525" stroke-dasharray="2 7" stroke-width="4" fill="none"/>
   <path d="M39 59 50 67l8-12" stroke="#172739" stroke-width="4" fill="none"/>`,
  `<path d="M50 35Q33 2 18 24m33 10Q55 5 69 15" fill="none" stroke="#98d5ce" stroke-width="4"/>
   <path d="M12 57Q15 30 47 34q27 0 34 21l6-13-15-15 20 3 6-10q4 23-9 49Q61 96 20 80Z" fill="#419595"/>
   <path d="M13 66Q51 84 88 66 65 99 14 81Z" fill="#ffdf91"/>
   <path d="M19 56 1 45l9 25 13 5M27 36q20-19 43 0Z" fill="#c63426"/>
   <circle cx="32" cy="54" r="6" fill="#121829"/><path d="M56 57q4 11 24 15" fill="none" stroke-width="4"/>`,
  `<g transform="rotate(31 50 50)"><path d="M44 53V6h13v48" fill="#e9b462"/>
   <path d="M65 36a32 32 0 1 0 12 49Q40 78 65 36Z" fill="#f69c3f"/>
   <circle cx="47" cy="65" r="12" fill="#892623"/><path d="M47 10v69m5-69v69M39 79h21" fill="none" stroke="#fff2c5" stroke-width="2"/>
   <path d="M80 38l3 11 9 2-9 3-3 12-3-12-9-3 9-2Z" fill="#ffeb9a"/></g>`,
];
const name = (s, id) => esc(s.players.find((p) => p.id === id)?.name);

function display(s, phone) {
  const a = s.round.auction;
  const me = a.seats.find((p) => p.id === s.self?.id);
  const choosing = phone && !a.reveal && !a.own && me.coins;
  const lotTag = choosing ? 'button' : 'div';
  const objects = art
    .map((drawing, i) => {
      const sale = a.sales?.[i];
      const report = i === a.report;
      const mark = a.reveal || report ? ((a.reveal ? a.fake === i : !a.authentic) ? 'Sahte' : 'Gerçek') : '?';
      return `<${lotTag} class="au-item" data-au-lot="${i}" aria-label="${names[i]}, ${mark}" aria-pressed="${a.own?.lot === i}">
      <svg viewBox="0 0 100 110" stroke="#e4ad57" stroke-width="1.6" aria-hidden="true">${drawing}</svg>
      <span class="au-tag">${names[i]}</span><strong>★ ${a.prices[i]}${me?.collection[i] && !a.reveal ? '<small> +5</small>' : ''}</strong>
      <i class="au-report" data-mark="${mark}">${mark}</i>
      ${
        a.reveal
          ? `<span class="au-owner">${sale ? name(s, sale.id) : '—'}</span>
      ${sale ? `<b>${sale.refunded ? 'İade' : '+' + sale.gain + ' ★'}</b>` : ''}`
          : ''
      }
    </${lotTag}>`;
    })
    .join('');
  const tally = `<span data-au-count>${a.seats.filter((p) => p.ready).length}/${a.seats.length}</span>`;
  const bar = `<div class="au-bar"><b>${a.index + 1} / 4</b>${me ? `<strong>◉ ${me.coins}　★ ${me.total}</strong>` : ''}${a.reveal ? '' : tally}</div>`;
  const bids =
    a.reveal || !phone
      ? `<div class="au-bids">${a.seats
          .map((p) => {
            const b = a.bids?.find((b) => b.id === p.id);
            return `<span>${name(s, p.id)} ${a.reveal ? (b ? `<b class="${b.tied ? 'au-tied' : ''}">${names[b.lot].split(' ')[0]} ◉${b.gold}</b>` : '—') : `<b>◉${p.coins}</b>`}</span>`;
          })
          .join('')}</div>`
      : '';
  return `<div class="au-house">
    ${bar}
    ${phone ? `<h1 id="player-heading" tabindex="-1">${a.reveal ? (a.sales.some(Boolean) ? 'Satıldı!' : 'Satış yok') : a.own ? 'Teklifin mühürlendi' : me.coins ? 'Hangisi gerçek?' : 'Altının bitti'}</h1>` : ''}
    <div class="au-shelf">${objects}</div>
    ${
      choosing
        ? `<div class="au-desk">
        <label>◉ <output>1</output><input data-au-bid type="range" min="1" max="${me.coins}" value="1" aria-label="Teklifin"></label>
        <div><button data-au-insure aria-pressed="false" ${a.insured ? 'disabled' : ''}>♢ Sigorta ×${Number(!a.insured)}</button>
        <button data-au-send disabled>Teklif ver</button></div>
      </div>`
        : ''
    }
    ${a.own && !a.reveal ? `<strong>◉ ${a.own.gold} · ${names[a.own.lot]}</strong>` : ''}
    ${bids}
  </div>`;
}
export const hostView = (s) => display(s, false);
export const phoneView = (s) => display(s, true);
export function resultView(s) {
  const best = Math.max(...s.round.auction.seats.map((p) => p.total));
  return `<div class="au-final">★ ${best} · ${
    best
      ? s.round.auction.seats
          .filter((p) => p.total === best)
          .map((p) => name(s, p.id))
          .join(' · ')
      : 'Satış yok'
  }</div>`;
}
export function sync(root, s) {
  const count = root.querySelector('[data-au-count]');
  const { seats } = s.round.auction;
  if (count) count.textContent = seats.filter((p) => p.ready).length + '/' + seats.length;
}
export function mount(root, s, send) {
  const button = root.querySelector('[data-au-send]');
  if (!button) return;
  const slider = root.querySelector('[data-au-bid]');
  const insurance = root.querySelector('[data-au-insure]');
  const lots = root.querySelectorAll('[data-au-lot]');
  const value = { sale: s.round.auction.index, gold: 1, insure: false };
  lots.forEach(
    (item, lot) =>
      (item.onclick = () => {
        value.lot = lot;
        lots.forEach((el) => el.setAttribute('aria-pressed', el === item));
        button.disabled = false;
      }),
  );
  slider.oninput = () => {
    value.gold = Number(slider.value);
    root.querySelector('.au-desk output').textContent = value.gold;
  };
  insurance.onclick = () => insurance.setAttribute('aria-pressed', (value.insure = !value.insure));
  button.onclick = () => send(value);
}
