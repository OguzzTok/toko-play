import { esc } from '../../ui.mjs';
import { fly, origin, steps } from './physics.mjs';

const colors = [
  '#ff7554',
  '#88f9d1',
  '#ffc94b',
  '#b4b3ff',
  '#ff9cc3',
  '#77e3ff',
  '#dded73',
  '#ffe7bf',
  '#99b8ff',
  '#79cf7b',
  '#c789ee',
  '#ffae6d',
];
const polar = (x, y) => `translate(${x} ${y})`;
const dots = Array.from(
  { length: 98 },
  (_, i) =>
    `<circle cx="${(i * 137) % 353}" cy="${(i * i * 211 + 28) % 347}" r="${i % 5 === 0 ? 1.3 : 0.7}" fill="#ffda94" opacity=".58"/>`,
).join('');
function planet([x, y, r], i) {
  const [light, shade] = [
    ['#d36c3d', '#922f23'],
    ['#559fa2', '#296077'],
    ['#dda455', '#995532'],
  ][i];
  return `<g transform="${polar(x, y)} scale(${r / 32}) rotate(${i === 1 ? 24 : -22})">
    <ellipse rx="49" ry="9" stroke="#ffe4ac" stroke-width="2" fill="none"/>
    <circle r="32" fill="${light}" stroke="#f6cd8f" stroke-width="1.3"/>
    <path d="M-30 -11 Q-12 -22 26 -18 M-32 -2 Q-12 -10 31 -9 M-29 15 Q-13 18 29 14" fill="none" stroke="${shade}" stroke-width="3"/>
    <path d="M-3 -32 A32 32 0 0 1 -9 31 Q34 3 -3 -32" fill="#111b30" opacity=".29"/>
    <path d="M-49 0 A49 9 0 0 0 49 0" fill="none" stroke="#ffe4ac" stroke-width="2"/>
  </g>`;
}
function rocket(color) {
  return `<g fill="${colors[color]}" stroke="#10283a" stroke-width="1">
    <path d="M-3 7L0 21L3 7" fill="#ffc659"/>
    <path d="M-4 0L-9 10L0 7L9 10L4 0"/>
    <path d="M0 -16Q9 -6 4 7H-4Q-9 -6 0 -16" fill="#ffefd0"/>
    <path d="M0 -16L5 -6H-5Z"/><circle cy="-1" r="3.3"/>
  </g>`;
}
function board(o, aim) {
  const { planets, stars } = o.field;
  return `<svg class="ob-sky" viewBox="0 0 360 360" aria-label="Yörünge haritası" ${aim ? 'data-ob-sky' : ''}>
    ${dots}
    <rect x="6" y="6" width="348" height="348" fill="none" stroke="#e9b966" opacity=".65" rx="16"/>
    <path d="M83 358Q180 299 277 358" fill="#275a70" stroke="#f2ca83" stroke-width="2"/>
    ${planets.map(planet).join('')}
    ${stars
      .map(
        ({ x, y, value }, i) => `<g transform="${polar(x, y)}" data-ob-star="${i}">
      <circle r="17" fill="none" stroke="#fef0bf" stroke-width="2" stroke-dasharray="3 2"/>
      <path d="M0 -15L5 -6L15 -4L8 4L9 14L0 10L-9 14L-8 4L-15 -4L-5 -6Z" fill="${value === 6 ? '#ff9f47' : '#ffdc80'}" stroke="#ffe8a9"/>
      <text y="6" text-anchor="middle" fill="#2a2234" font-weight="900" font-size="15">${value}</text>
    </g>`,
      )
      .join('')}
    <g data-ob-surface></g>
  </svg>`;
}
function ledger(s, done = false) {
  const { racers, standings } = s.round.orbit;
  const info = [...(racers || standings)].sort((a, b) => b.total - a.total);
  return `<div class="ob-ledger">${info
    .map(
      (p) => `<span class="${p.id === s.self?.id ? 'ob-self' : ''}">
    <i style="background:${colors[p.color]}"></i>${esc(s.players.find((q) => q.id === p.id)?.name)}
    ${racers && !done ? `<b data-ob-gain="${p.color}">+0</b>` : `<b>${p.total} ★</b>`}
  </span>`,
    )
    .join('')}</div>`;
}
function display(s) {
  const o = s.round.orbit;
  const heading = o.racers ? 'Kalkış!' : o.own ? 'Rotan hazır' : 'Göğe dokun, nişan al';
  const aim = !!s.self && !o.racers && !o.own;
  return `<div class="ob-stage ${s.self ? '' : 'ob-wide'}">
    ${s.self ? `<h1 id="player-heading" tabindex="-1">${heading} <span>${o.leg + 1}/3</span></h1>` : ''}
    ${board(o, aim)}
    ${
      aim
        ? `<div class="ob-hud">
      <label>Yön <input data-ob-angle type="range" min="-65" max="65" step="1" value="-5"><output>−5°</output></label>
      <label>İtiş <input data-ob-power type="range" min="0" max="100" value="72"><output>72</output></label>
      <div><button data-ob-double aria-label="İki kat puan" aria-pressed="false" ${o.pilot.used ? 'disabled' : ''}>×2</button>
        <b data-ob-sum></b><button data-ob-fire>Fırlat ↗</button></div>
    </div>`
        : `<div class="ob-race">
      ${o.racers ? '' : `<b><span data-ob-wait>${o.pending}</span> pilot bekleniyor</b>`}
      ${ledger(s)}
    </div>`
    }
  </div>`;
}
export const hostView = display;
export const phoneView = display;
export function resultView(s) {
  return ledger(s, true);
}
export function sync(root, s) {
  const wait = root.querySelector('[data-ob-wait]');
  if (wait) wait.textContent = s.round.orbit.pending;
}

function line(path) {
  return 'M' + path.map((p) => Math.round(p.x) + ',' + Math.round(p.y)).join(' ');
}
function launchpad(root, o, send) {
  const svg = root.querySelector('.ob-sky');
  const layer = svg.querySelector('[data-ob-surface]');
  const angle = root.querySelector('[data-ob-angle]');
  const power = root.querySelector('[data-ob-power]');
  const boost = root.querySelector('[data-ob-double]');
  const shot = () =>
    o.own || { leg: o.leg, angle: +angle.value, power: +power.value, double: boost.ariaPressed === 'true' };
  function preview() {
    const current = shot();
    const { path, hits, crash } = fly(o.field, current);
    const end = path.at(-1);
    layer.innerHTML = `<path d="${line(path)}" stroke="#fff0ba" stroke-width="3" stroke-linecap="round" fill="none" stroke-dasharray="1 8"/>
      <g transform="${polar(origin.x, origin.y)} rotate(${current.angle}) scale(1.5)">${rocket(o.pilot.color)}</g>
      ${crash ? `<path transform="${polar(end.x, end.y)}" d="M-5 -5L5 5M5 -5L-5 5" fill="none" stroke="#ff6645" stroke-width="4"/>` : ''}`;
    svg.querySelectorAll('[data-ob-star]').forEach((star, i) => star.classList.toggle('ob-hit', !!hits[i]));
    if (!angle) return;
    angle.nextElementSibling.value = angle.value + '°';
    power.nextElementSibling.value = power.value;
    const sum = hits.reduce((n, _, i) => n + o.field.stars[i].value, 0);
    root.querySelector('[data-ob-sum]').textContent = '≤ ' + sum * (current.double ? 2 : 1) + ' ★';
  }
  preview();
  if (!angle) return;
  angle.oninput = power.oninput = preview;
  boost.onclick = () => {
    boost.ariaPressed = String(boost.ariaPressed !== 'true');
    preview();
  };
  root.querySelector('[data-ob-fire]').onclick = () => send(shot());
  svg.onpointerdown = (e) => {
    svg.setPointerCapture(e.pointerId);
    svg.onpointermove(e);
  };
  svg.onpointermove = (e) => {
    if (!svg.hasPointerCapture(e.pointerId)) return;
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    angle.value = Math.round(
      (Math.atan2(point.x - origin.x, Math.max(1, origin.y - point.y)) * 180) / Math.PI,
    );
    preview();
  };
}

export function mount(root, s, send) {
  const o = s.round.orbit;
  if (!o.racers) {
    if (s.self) launchpad(root, o, send);
    return;
  }
  const layer = root.querySelector('[data-ob-surface]');
  const stars = root.querySelectorAll('[data-ob-star]');
  const pilots = o.racers
    .filter((p) => p.shot)
    .sort((a, b) => Number(a.id === s.self?.id) - Number(b.id === s.self?.id));
  layer.innerHTML = pilots
    .map(
      (p) => `<g opacity="${!s.self || p.id === s.self.id ? 1 : 0.62}">
    <path stroke="${colors[p.color]}" stroke-width="2" opacity=".85" fill="none"/>
    <g>${rocket(p.color)}</g><text font-size="25" fill="#ffb159"></text></g>`,
    )
    .join('');
  const tracks = pilots.map((p, i) => ({
    ...fly(o.field, p.shot),
    pilot: p,
    group: layer.children[i],
    gain: root.querySelector(`[data-ob-gain="${p.color}"]`),
  }));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now() - (s.duration - s.remaining);
  let frame;
  function animate() {
    const step = still ? steps : Math.min(steps, Math.floor((performance.now() - start) / 21));
    for (const { group, path, crash, pilot, gain } of tracks) {
      const pos = Math.min(path.length - 1, step);
      const p = path[pos],
        q = path[Math.max(0, pos - 1)];
      const angle = (Math.atan2(p.x - q.x, q.y - p.y) * 180) / Math.PI;
      const [tail, ship, bang] = group.children;
      tail.setAttribute('d', line(path.slice(0, pos + 1)));
      ship.setAttribute('transform', polar(p.x, p.y) + ' rotate(' + angle + ')');
      if (crash && pos === path.length - 1) {
        ship.setAttribute('visibility', 'hidden');
        bang.setAttribute('transform', polar(p.x - 10, p.y + 9));
        bang.textContent = '✹';
      }
      let sum = 0;
      for (const prize of pilot.prizes) {
        if (prize.step > step) continue;
        const star = stars[prize.index];
        star.classList.add('ob-hit');
        if (pilot.id === s.self?.id && star.lastElementChild.textContent !== '+' + prize.amount) {
          star.lastElementChild.textContent = '+' + prize.amount;
        }
        sum += prize.amount;
      }
      if (gain.textContent !== '+' + sum) gain.textContent = '+' + sum;
    }
    if (step < steps) frame = requestAnimationFrame(animate);
  }
  animate();
  return () => cancelAnimationFrame(frame);
}
