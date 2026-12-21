import { esc } from '../../ui.mjs';
import { seasons, neighbors } from './engine.mjs';

const colors = [
  '#ffc15c',
  '#fd8468',
  '#8acdfa',
  '#ffbdd6',
  '#cca1ff',
  '#9ce99b',
  '#eeedf9',
  '#f19b47',
  '#bfedeb',
  '#ed6c88',
  '#d7e663',
  '#c6b19c',
];
const petal =
  '<path d="M4 32Q2 5 35 4Q34 39 4 32" fill="currentColor"/><path d="M4 32 25 13" stroke="#112b36" stroke-width="2"/>';
const bloom = Array.from(
  { length: 6 },
  (_, i) =>
    `<ellipse cx="20" cy="10" rx="6" ry="10" transform="rotate(${i * 60} 20 20)" fill="currentColor"/>`,
).join('');
const name = (s, id) => esc(s.players.find((p) => p.id === id)?.name);
function token(i) {
  return `<b class="gd-token" style="--gd:${colors[i]}">${i + 1}</b>`;
}

function tile(a, c, i, select) {
  const active = select && !c?.root;
  const tag = active ? 'button' : 'span';
  const gold = a.flowers.includes(i);
  const who = c?.seat;
  const changed = a.changed?.includes(i);
  const clash = a.clashes?.includes(i);
  const label = [i + 1, gold ? 'Altın' : '', c ? 'Oyuncu ' + (who + 1) : 'Boş'].join(' ');
  return `<${tag} class="gd-tile ${gold ? 'gd-gold' : ''} ${changed ? 'gd-grow' : ''} ${clash ? 'gd-clash' : ''}" data-gd-at="${i}"
    ${active ? `data-gd-cell="${i}" aria-pressed="false"` : ''} aria-label="${label}">
    ${
      c
        ? `<svg viewBox="0 0 40 40" style="color:${colors[who]}" aria-hidden="true">
      ${c.root ? bloom : petal}<circle cx="20" cy="20" r="10.5" fill="#122b30"/>
      <text x="20" y="25" text-anchor="middle" font-size="14" font-weight="900" fill="#fff6db">${who + 1}</text>
    </svg>`
        : ''
    }
    ${gold ? '<i>✦</i>' : ''}${clash ? '<em>×</em>' : ''}
  </${tag}>`;
}

function greenhouse(s, phone) {
  const a = s.round.garden;
  const me = a.seats[a.index];
  const choosing = phone && !a.reveal && !a.own;
  const show = phone && a.reveal;
  const status = show ? `+${me.gain} ★` : a.own ? 'Tohum hazır' : 'Kökünü yerleştir';
  return `<div class="gd-field" data-gd-season="${a.season}">
    ${phone ? `<h1 id="player-heading" tabindex="-1">${token(a.index)} ${status}</h1>` : ''}
    <div class="gd-strip"><b>${seasons[a.season]}${a.season === 3 ? ' ×2' : ''}</b><span>✦ 3</span>
    ${me ? `<span>★ ${me.total}</span>` : ''}<span data-gd-ready>${a.seats.filter((p) => p.ready).length}/${a.seats.length}</span></div>
    <div class="gd-grid" style="--gd-size:${a.size};--gd-mine:${colors[a.index] || '#fff'}">${a.board.map((c, i) => tile(a, c, i, choosing)).join('')}</div>
    ${
      choosing
        ? `<div class="gd-tools">
      <button data-gd-ivy aria-pressed="false" ${a.used ? 'disabled' : ''}>❧ Sarmaşık ×${Number(!a.used)}</button>
      <button data-gd-send disabled>Ek</button>
    </div>`
        : ''
    }
    ${
      !phone || a.reveal
        ? `<div class="gd-list">${a.seats
            .map(
              (p, i) => `<span>${token(i)} ${name(s, p.id)}
      <strong>${a.reveal ? '+' + p.gain : p.total}</strong></span>`,
            )
            .join('')}</div>`
        : ''
    }
  </div>`;
}
export const hostView = (s) => greenhouse(s, false);
export const phoneView = (s) => greenhouse(s, true);
export function resultView(s) {
  const a = s.round.garden;
  const best = Math.max(...a.seats.map((p) => p.total));
  return `<div class="gd-best">${best ? a.seats.map((p, i) => (p.total === best ? token(i) + ' ' + name(s, p.id) : '')).join(' ') : '—'} ★ ${best}</div>`;
}
export function sync(root, s) {
  const n = root.querySelector('[data-gd-ready]');
  const { seats } = s.round.garden;
  if (n) n.textContent = seats.filter((p) => p.ready).length + '/' + seats.length;
}
export function mount(root, s, send) {
  const a = s.round.garden;
  if (!s.self || a.reveal) return;
  const action = root.querySelector('[data-gd-send]');
  const ivy = root.querySelector('[data-gd-ivy]');
  const cells = root.querySelectorAll('[data-gd-at]');
  const selection = a.own || { season: a.season, ivy: false };
  function preview() {
    const adjacent = Number.isInteger(selection.cell) ? neighbors(selection.cell, a.size) : [];
    cells.forEach((node, i) => {
      const willSpread = adjacent.includes(i) && !a.board[i]?.root && (!a.board[i] || selection.ivy);
      node.classList.toggle('gd-spread', willSpread);
      node.classList.toggle('gd-center', selection.cell === i);
      if (node.tagName === 'BUTTON') node.setAttribute('aria-pressed', i === selection.cell);
    });
  }
  if (a.own) {
    preview();
    return;
  }
  cells.forEach((node, i) => {
    if (node.tagName === 'BUTTON')
      node.onclick = () => {
        selection.cell = i;
        action.disabled = false;
        preview();
      };
  });
  ivy.onclick = () => {
    selection.ivy = !selection.ivy;
    ivy.setAttribute('aria-pressed', selection.ivy);
    preview();
  };
  action.onclick = () => send(selection);
}
