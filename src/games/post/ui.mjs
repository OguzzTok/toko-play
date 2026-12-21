import { destinations } from './engine.mjs';
import { esc, icon } from '../../ui.mjs';

const colors = [
  '#ff784a',
  '#54e8d6',
  '#ffbd43',
  '#d69bfa',
  '#f590b6',
  '#8fc4ff',
  '#c2de5b',
  '#f6eaca',
  '#d86f60',
  '#8fc29e',
  '#baa8ff',
  '#ffd39a',
];
const fmt = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const points = Array.from({ length: 13 }, (_, index) => {
  if (!index) return [210, 210];
  const angle = ((index - 1 + (index > 6 ? 0.5 : 0)) * Math.PI) / 3;
  const radius = index > 6 ? 172 : 89;
  return [210 + Math.round(radius * Math.sin(angle)), 210 - Math.round(radius * Math.cos(angle))];
});
const path = (route) => [0, ...route].map((n) => points[n].join(',')).join(' ');
const spot = (index) => `left:${points[index][0] / 4.2}%;top:${points[index][1] / 4.2}%`;
const name = (state, id) => esc(state.players.find((p) => p.id === id)?.name);
const units = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const palette = (row) => colors[row.color];

function scenery() {
  const roofs = units(29, (i) => {
    const h = 35 + ((i * 43) % 62);
    return `<g transform="translate(${i * 15} ${422 - h})"><path d="M0 0h17v${h}H0z" fill="${i % 2 ? '#173548' : '#23485a'}"/>
      <path d="M4 5v19m7-12v27" stroke-dasharray="4 3" stroke-width="3" stroke="#f3b163" opacity=".58"/></g>`;
  });
  return `<defs>
    <linearGradient id="post-sky" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#0d2539"/><stop offset=".6" stop-color="#1a445b"/><stop offset="1" stop-color="#c45133"/>
    </linearGradient>
    <g id="post-airship" stroke="#061a28" stroke-width="1.5" stroke-linejoin="round">
      <path d="M-12 6l5 12H8l4-12Z" fill="#ebb467"/>
      <path d="M-25 0l-15-13h11l11 8m-7 5-15 13h11l11-8" fill="currentColor"/>
      <path d="M-34 0c18-22 62-20 68 0-6 20-50 22-68 0" fill="currentColor"/>
      <path d="M-34 0Q1-16 34 0Q1 16-34 0" fill="#ffdf9f"/>
      <path d="M-33 0h67M-4-8V8m7-16V8" fill="none" stroke="#9e5a35"/>
    </g>
    <g id="post-tower" fill="#091f30">
      <path d="M-15 0v-69l-6-9H-17L0-120 17-78h4l-6 9V0Z"/>
      <path d="M-19-77H19M0-115v-12" stroke="#d29e64" stroke-width="2"/>
      <path d="M-8-65v13M0-65v13M8-65v13" stroke="#eac77c" stroke-width="4"/>
    </g>
  </defs>
  <rect width="420" height="420" fill="url(#post-sky)"/>
  <circle cx="53" cy="59" r="33" fill="#ffe3a5"/>
  <circle cx="66" cy="45" r="30" fill="#102a3e"/>
  ${units(67, (i) => `<circle cx="${(i * 113) % 419}" cy="${(i * 37) % 311}" r="${i % 7 === 0 ? 1.9 : 0.85}" fill="#f9d496" opacity=".64"/>`)}
  <path d="M333 85l4 10 9 4-9 3-4 12-3-12-9-3 9-4Z M108 219l3 6 5 2-5 2-3 7-2-7-5-2 5-2Z" fill="#ffedbb"/>
  ${roofs}
  <path d="M0 373Q201 460 420 346V420H0" fill="#081e2b"/>
  <use href="#post-tower" transform="translate(46,420) scale(1.05)"/>
  <use href="#post-tower" transform="translate(372,420) scale(1.3)"/>
  <path d="M0 343Q23 357 46 327Q215 456 372 305Q393 334 420 309" stroke="#ffe09a" stroke-width="3" stroke-dasharray="2 5" fill="none"/>`;
}

function fleet(rows, self) {
  const pilots = rows
    .filter((row) => row.route.length)
    .sort((a, b) => Number(a.id === self) - Number(b.id === self));
  return pilots
    .map((row) => {
      const coords = row.route
        .map((n, i) => {
          const convoy = pilots.filter((p) => p.route[i] === n);
          const angle = (convoy.indexOf(row) * Math.PI * 2) / convoy.length;
          const offset = convoy.length > 1 ? Math.min(38, 10 + convoy.length * 3) : 0;
          return `--x${i}:${Math.min(388, Math.max(32, points[n][0] + Math.cos(angle) * offset))}px;--y${i}:${points[n][1] + Math.sin(angle) * offset}px`;
        })
        .join(';');
      return `<g style="color:${palette(row)};opacity:${self && row.id !== self ? '.55' : 1}">
      <polyline points="${path(row.route)}" fill="none" stroke="currentColor" stroke-width="${row.id === self ? 8 : 5}" stroke-linejoin="round" class="post-trail" pathLength="100"/>
      <g class="post-flight" style="${coords}"><use href="#post-airship" transform="scale(.92)"/>
        <circle cy="-16" r="11" fill="currentColor" stroke="#0c2736"/>
        <text y="-11" text-anchor="middle" fill="#0c2736" font-weight="900" font-size="14">${row.color + 1}</text>
      </g></g>`;
    })
    .join('');
}

function map(data, pilot) {
  const route = data.own?.route || [];
  const plan = pilot && !data.reveal && !data.own;
  const ports = data.cargo
    .map((value, index) => {
      if (!index) return '';
      const goal = pilot && index === data.goal;
      const tag = plan ? 'button' : 'span';
      return `<${tag} class="post-port${goal ? ' post-goal' : ''}" style="${spot(index)}" data-post-port="${index}"
      ${plan ? `type="button" aria-label="${index}. durak, ${value} posta${goal ? ', özel teslimat artı 5' : ''}"` : ''}>
      ${value}${goal ? '<i>★</i>' : ''}<small></small></${tag}>`;
    })
    .join('');
  return `<div class="post-map ${data.reveal ? 'post-flying' : ''}">
    <svg viewBox="0 0 420 420" aria-hidden="true">
      ${scenery()}
      ${points
        .map((xy, i) =>
          destinations(i ? [i] : [])
            .filter((j) => j > i)
            .map(
              (j) =>
                `<line x1="${xy[0]}" y1="${xy[1]}" x2="${points[j][0]}" y2="${points[j][1]}" stroke="#ecdeba" stroke-width="2" stroke-dasharray="4 5" opacity=".65"/>`,
            )
            .join(''),
        )
        .join('')}
      <polyline data-post-line points="${path(data.reveal ? [] : route)}" fill="none" stroke="#ff7145" stroke-width="7" stroke-linejoin="round"/>
      ${data.reveal ? '' : '<g transform="translate(210,210)"><use class="post-idle" href="#post-airship" color="#ef5c38"/></g>'}
    </svg>
    ${ports}
    ${data.reveal ? `<svg viewBox="0 0 420 420" aria-hidden="true">${fleet(data.rows, pilot?.id)}</svg>` : ''}
  </div>`;
}

export function hostView(state) {
  const d = state.round.post;
  return `<div class="post-host">${map(d)}
    <div class="post-board">${d.rows
      .map(
        (row) =>
          `<div><i style="background:${palette(row)}">${row.color + 1}</i>
        <b>${d.reveal && row.stamp ? '✦ ' : ''}${name(state, row.id)}</b>
        <strong>${d.reveal ? `<span>+${fmt(row.gain)} · </span>` : row.locked ? '✓ ' : ''}${fmt(row.total)}</strong></div>`,
      )
      .join('')}
    </div></div>`;
}

function report(state, me) {
  const rows = state.round.post.rows;
  for (const [step, port] of me.route.entries()) {
    const rivals = rows.filter((row) => row.id !== me.id && row.route.includes(port));
    if (!rivals.length) continue;
    const winner = rivals.find((row) => row.gains[row.route.indexOf(port)] > 0);
    if (winner && me.gains[step] > 0) return `${name(state, winner.id)} ile paylaştın`;
    if (winner) return `${name(state, winner.id)} postayı kaptı`;
    const rival = rivals[0];
    return rival.route[step] === port ? 'Öncelik damgan işe yaradı!' : 'Paketi önce sen kaptın!';
  }
  return 'Toplam · ' + fmt(me.total);
}

export function phoneView(state) {
  const d = state.round.post;
  const me = d.rows.find((p) => p.id === state.self.id);
  const label = d.reveal ? `+${fmt(me.gain)} posta` : d.own ? 'Kalkışa hazır' : 'Üç durak seç';
  const controls = `<div class="post-tools">
    <button type="button" data-post-undo aria-label="Son durağı sil" disabled>${icon('undo')}</button>
    <button type="button" data-post-stamp aria-pressed="false" ${me.spent ? 'disabled' : ''}>${icon('award', 19)}${me.spent ? 'Kullanıldı' : 'Öncelik'}</button>
    <button type="button" data-post-launch disabled>Uçur ${icon('bolt', 19)}</button>
  </div>`;
  const receipt = d.reveal
    ? `<div class="post-receipt">${me.route.length ? me.gains.map((v) => `<b>+${fmt(v)}</b>`).join('') : 'Sefer kaçtı'}${me.bonus ? '<strong>★ +5</strong>' : ''}</div>`
    : '';
  return `<section class="post-phone">
    <div class="post-caption"><span>${d.index + 1}/3</span><h1 id="player-heading" tabindex="-1">${label}</h1>
    <i style="background:${palette(me)}">${me.color + 1}</i></div>
    ${map(d, me)}
    ${d.reveal ? receipt : d.own ? '' : controls}
    <p>${d.reveal ? report(state, me) : d.own ? 'Diğer pilotlar bekleniyor' : '★ Özel teslimat +5'}</p>
  </section>`;
}

export function resultView(state) {
  const rows = state.round.post.rows;
  const top = Math.max(...rows.map((row) => row.deliveries));
  if (!top) return '';
  return `<p class="result-callout">${top} teslimat · ${rows
    .filter((row) => row.deliveries === top)
    .map((row) => name(state, row.id))
    .join(' · ')}</p>`;
}

export function mount(root, state, send) {
  const board = root.querySelector('.post-phone');
  if (!board || state.round.post.reveal) return;
  const d = state.round.post;
  const route = d.own?.route.slice() || [];
  const nodes = board.querySelectorAll('[data-post-port]');
  const undo = board.querySelector('[data-post-undo]');
  const stamp = board.querySelector('[data-post-stamp]');
  const launch = board.querySelector('[data-post-launch]');
  const area = board.querySelector('.post-map');
  const hint = board.querySelector('p');
  const repaint = () => {
    const next = destinations(route);
    area.querySelector('[data-post-line]').setAttribute('points', path(route));
    for (const node of nodes) {
      const n = Number(node.dataset.postPort);
      const order = route.indexOf(n);
      node.classList.toggle('post-picked', order !== -1);
      node.classList.toggle('post-next', next.includes(n));
      node.querySelector('small').textContent = order < 0 ? '' : order + 1;
      if (launch) node.disabled = !next.includes(n) && order < 0;
    }
    if (launch) {
      undo.disabled = !route.length;
      launch.disabled = route.length < 3;
      board.querySelector('h1').textContent = route.length === 3 ? 'Rotan hazır' : 'Üç durak seç';
    }
  };
  repaint();
  if (!launch) return;
  const select = (node, dragging) => {
    if (!node || node.disabled) return;
    const n = Number(node.dataset.postPort);
    if (route.includes(n)) {
      if (dragging) return;
      route.splice(route.indexOf(n));
    } else if (destinations(route).includes(n)) route.push(n);
    repaint();
  };
  let pointer = null;
  area.onpointerdown = (event) => {
    if (pointer != null || event.button !== 0) return;
    pointer = event.pointerId;
    area.setPointerCapture(pointer);
    select(event.target.closest('[data-post-port]'), false);
  };
  area.onpointermove = (event) => {
    if (event.pointerId !== pointer) return;
    select(document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-post-port]'), true);
  };
  area.onlostpointercapture = () => {
    pointer = null;
  };
  area.onclick = (event) => {
    if (event.detail === 0) select(event.target.closest('[data-post-port]'), false);
  };
  undo.onclick = () => {
    route.pop();
    repaint();
  };
  stamp.onclick = () => {
    const active = stamp.getAttribute('aria-pressed') === 'false';
    stamp.setAttribute('aria-pressed', String(active));
    hint.textContent = active ? 'Eşitlikte önce sen alırsın · Tek kullanım' : '★ Özel teslimat +5';
  };
  launch.onclick = () => {
    if (route.length === 3)
      send({ flight: d.index, route: [...route], stamp: stamp.getAttribute('aria-pressed') === 'true' });
  };
}
