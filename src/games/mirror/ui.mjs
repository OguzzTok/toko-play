import { esc } from '../../ui.mjs';
import { trace } from './engine.mjs';

const star = '<path d="M0-20 5-6 18 0 5 6 0 20-5 6-18 0-5-6Z"/>';
const at = (p, n) => [90 + (p % n) * 60, 30 + Math.floor(p / n) * 60];
const mirror = `<circle r="25" fill="#142435" stroke="#ddb87c" stroke-width="2"/>
  <circle r="21" fill="#243b52" stroke="#805332"/>
  <path d="M-23 3V-3L-17-5H17L23-3V3L17 5H-17Z" fill="#c4fff2" stroke="#f6d380" stroke-width="2"/>
  <path d="M-16-2H13" stroke="#fff" stroke-width="2"/>`;

function field(m, touch) {
  const { board } = m;
  const { size: n, start, end, mirrors, walls, lights } = board;
  const width = 60 * (n + 2),
    height = 60 * n;
  const art = (p, body, attrs = '') => `<g transform="translate(${at(p, n)})" ${attrs}>${body}</g>`;
  return `<div class="mi-board" style="--cells:${n}">
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">
      ${Array.from({ length: n * n }, (_, p) => art(p, '<circle r="2" fill="#f7d184" opacity=".4"/>')).join('')}
      <g transform="translate(30 ${30 + start * 60})">
        <path fill="#db6637" stroke="#ffc979" stroke-width="2" d="m-22-15 25-5v40l-25-5Z"/>
        <path fill="#ffe7b8" d="M0-14Q20 0 0 14Z"/><circle fill="#381a2b" cx="-10" r="6"/>
      </g>
      ${walls.map((p) => art(p, '<circle r="17" fill="#061423" stroke="#964833" stroke-width="4"/><circle r="11" stroke="#572b28"/>')).join('')}
      <g class="mi-beam"><polyline/><polyline/></g>
      ${mirrors.map((p, i) => art(p, `<g class="mi-lens" data-mi-index="${i}">${mirror}</g>`)).join('')}
      ${lights.map((p) => art(p, star, `class="mi-star" data-mi-light="${p}"`)).join('')}
      <g transform="translate(${width - 30} ${30 + end * 60})" class="mi-gem" stroke-width="2">
        <path d="M-22-6-12-18H12L22-6 0 20Z"/><path fill="none" d="M-22-6H22M0 20-9-6 0-18 9-6Z"/>
      </g>
    </svg>
    ${touch ? mirrors.map((p, i) => `<button type="button" data-mi-turn="${i}" aria-label="Ayna ${i + 1}" style="left:${(100 * (1 + (p % n))) / (n + 2)}%;top:${(100 * Math.floor(p / n)) / n}%"></button>`).join('') : ''}
  </div>`;
}

function scene(s, touch) {
  const m = s.round.mirror;
  return `<div class="mi-hall">
    <div class="mi-mast"><span>✧ ${m.step + 1}/3</span><b data-mi-count></b><span data-mi-turns></span></div>
    ${field(m, touch && !m.reveal)}
    <div class="mi-hint" aria-live="polite"></div>
  </div>`;
}

export function phoneView(s) {
  return '<h1 id="player-heading" class="sr-only" tabindex="-1">Işık Ustası</h1>' + scene(s, true);
}
export function hostView(s) {
  return `<div class="mi-host">${scene(s, false)}<div class="mi-race">${s.round.mirror.race
    .map((p) => `<div><b>${esc(s.players.find((a) => a.id === p.id)?.name)}</b><span></span></div>`)
    .join('')}</div></div>`;
}
export function resultView(s) {
  const { race } = s.round.mirror;
  const p = race.find((q) => q.id === s.self?.id);
  return `<p class="result-callout">◆ ${p ? p.cleared + ' / 3 çözüm' : race.filter((p) => p.cleared === 3).length + ' kişi üç elmas topladı'}</p>`;
}

export function sync(root, s) {
  const m = s.round.mirror;
  const ray = trace(m.board, m.bits);
  const hall = root.querySelector('.mi-hall');
  const path = ray.points.map(([x, y]) => [90 + x * 60, 30 + y * 60].join(',')).join(' ');
  hall.querySelectorAll('.mi-beam polyline').forEach((el) => el.setAttribute('points', path));
  hall
    .querySelectorAll('.mi-lens')
    .forEach((el, i) => (el.style.transform = `rotate(${m.bits & (1 << i) ? 45 : -45}deg)`));
  hall
    .querySelectorAll('.mi-star')
    .forEach((el) => el.classList.toggle('mi-lit', ray.stars.includes(+el.dataset.miLight)));
  hall.classList.toggle('mi-solved', ray.solved);
  hall.querySelectorAll('[data-mi-turn]').forEach((el) => (el.disabled = ray.solved));
  hall.querySelector('[data-mi-count]').textContent = '✦ ' + ray.stars.length + ' / ' + m.board.lights.length;
  hall.querySelector('[data-mi-turns]').textContent = m.own
    ? m.own.turns + ' hamle'
    : m.race.filter((p) => p.solved).length + ' çözüm';
  const label = m.reveal
    ? 'Çözüm'
    : ray.solved
      ? 'Parladı!'
      : ray.exit
        ? 'Eksik yıldız var'
        : m.own
          ? 'Aynaya dokun'
          : 'Yıldızları yak';
  hall.querySelector('.mi-hint').textContent =
    label + (m.own && (m.reveal || ray.solved) ? '  +' + m.own.gain : '');
  root.querySelectorAll('.mi-race span').forEach((el, i) => {
    const p = m.race[i];
    el.textContent = p.solved ? '◆' : '✦'.repeat(p.best) + '·'.repeat(m.board.lights.length - p.best);
  });
}
export function mount(root, s, send) {
  sync(root, s);
  root
    .querySelectorAll('[data-mi-turn]')
    .forEach((el) => (el.onclick = () => send({ step: s.round.mirror.step, index: +el.dataset.miTurn })));
}
