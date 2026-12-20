import { lineup } from '../../teams/ui.mjs';
import { accuracy, half } from './engine.mjs';

import { crews as names } from '../../teams/roster.mjs';
function standings(c) {
  return `<div class="ac-scores">${c.teams.map((team, i) => `<span class="ac-team${i}">${names[i]} <b>${team.total}</b></span>`).join('<i>✦</i>')}</div>`;
}

function tent() {
  const stripes = Array.from(
    { length: 16 },
    (_, i) =>
      `<path d="M180 -65L${i * 112 - 720} 140H${i * 112 - 608}Z" fill="${i % 2 ? '#a93322' : '#f8b558'}"/>`,
  ).join('');
  return `<svg class="ac-canopy" viewBox="0 0 360 300" preserveAspectRatio="none" aria-hidden="true">
    ${stripes}
    <path d="M0 25Q30 70 60 25Q90 70 120 25Q150 70 180 25Q210 70 240 25Q270 70 300 25Q330 70 360 25V300H0Z" fill="#112837" stroke="#ffd67c" stroke-width="4"/>
    <path d="M25 300L80 48L135 300 M210 300L275 50L341 300" fill="#315665" opacity=".45"/>
    <path d="M0 28Q36 68 7 177L20 296H0Z M360 28Q324 68 353 177L340 296H360Z" fill="#b93523"/>
    <path d="M36 300Q179 264 324 300" fill="#e18741"/>
    <path d="M0 260Q30 230 48 266T104 267Q131 240 151 271T205 270Q232 245 254 265T307 264Q333 232 360 252V300H0Z" fill="#071821" />
    ${[37, 101, 151, 222, 261, 320].map((x, i) => `<path transform="translate(${x} ${77 + (i % 3) * 36})" d="M0 -6L2 -1L6 0L2 1L0 6L-2 1L-6 0L-2 -1Z" fill="#f6cc7a"/>`).join('')}
    <ellipse cx="180" cy="283" rx="150" ry="12" fill="#b73821" stroke="#ffbd68" stroke-width="3"/>
  </svg>`;
}

function cat() {
  return `<svg class="ac-cat" viewBox="0 0 72 78" aria-hidden="true">
    <path d="M32 59Q73 77 65 42" stroke="#fce5ae" stroke-width="10" fill="none"/>
    <path d="M32 59Q73 77 65 42" stroke="#211d22" stroke-width="7" fill="none"/>
    <path d="M29 36L17 72L31 72L34 65L39 72H53L42 36Z" fill="#211d22" stroke="#ffd795" stroke-width="2"/>
    <path d="M18 32L5 42L20 44L12 55L31 51L37 62L41 49L59 53L50 40L64 36L45 31Z" fill="#db4320" stroke="#ffbd68" stroke-width="2"/>
    <path d="M8 4L22 14Q35 7 48 14L62 3L58 30Q43 57 15 35Z" fill="#211d22" stroke="#fff3be" stroke-width="2"/>
    <path d="M16 22Q28 20 32 30Q21 34 16 22M52 22Q41 20 37 30Q46 34 52 22" fill="#f7c14a"/>
    <path d="M32 33H38L35 37Z" fill="#f87351"/>
    <path d="M3 46L65 40" stroke="#fada81" stroke-width="3"/>
  </svg>`;
}

function stage(c, i) {
  const team = c.teams[i];
  return `<section class="ac-ring ac-team${i}" data-ac-arena="${i}">
    ${tent()}<div class="ac-track">
      <div class="ac-goal"></div><div class="ac-net"><i></i><i></i></div>
      ${cat()}
    </div>
    <div class="ac-flash">${c.reveal ? (team.caught ? `✦ +${team.gain}` : 'Kaçtı!') : ''}</div>
    <div class="ac-wind" aria-hidden="true"></div>
  </section>`;
}

export function hostView(s) {
  const c = s.round.circus;
  return `<div class="ac-twins">${stage(c, 0)}${stage(c, 1)}</div>${standings(c)}`;
}

export function phoneView(s) {
  const c = s.round.circus;
  const side = c.side ? 'Sağ' : 'Sol';
  return `<div class="ac-phone">
    <div class="ac-header"><b>${c.jump + 1}/8</b><h1 id="player-heading" tabindex="-1">${c.reveal ? 'İniş' : side + ' uç sende'}</h1><b>★ ${c.prize}</b></div>
    ${stage(c, c.own)}
    <div class="ac-console">
      <input type="range" min="0" max="100" value="${c.grip ?? (c.side ? 75 : 25)}" aria-label="${side} ucu sürükle" data-ac-grip ${c.reveal ? 'disabled' : ''}>
      <span>${c.reveal ? '✦' : 'Altın ucu kesikli çizgiye çek'}</span>
    </div>${standings(c)}
  </div>`;
}
export function resultView(s) {
  return `<div class="ac-last">${s.round.circus.teams
    .map((t, i) => `<b class="ac-team${i}">${'●'.repeat(t.saves)}${'○'.repeat(8 - t.saves)}</b>`)
    .join('')}</div>`;
}

const screens = new WeakMap();
export function sync(root, s) {
  screens.get(root)?.(s.round.circus);
}

export function mount(root, s, send) {
  let current = s.round.circus;
  const stages = [...root.querySelectorAll('[data-ac-arena]')].map((stage) => ({
    index: Number(stage.dataset.acArena),
    stage,
    goal: stage.querySelector('.ac-goal'),
    net: stage.querySelector('.ac-net'),
    cat: stage.querySelector('.ac-cat'),
    wind: stage.querySelector('.ac-wind'),
  }));
  const range = root.querySelector('[data-ac-grip]');
  const start = performance.now() - (s.duration - s.remaining);
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let frame,
    timer,
    lastSent = -1,
    lastAt = -Infinity;
  let t = 0;

  function draw() {
    const c = current;
    const progress = c.reveal ? 1 : t;
    const target = c.changes.filter((p) => p.at <= progress).at(-1).x;
    for (const { index, stage, goal, net, cat, wind } of stages) {
      const team = c.teams[index];
      const safe = accuracy(team, target) > 0;
      const left = Math.min(team.left, team.right);
      const width = Math.abs(team.left - team.right);
      net.style.left = left + '%';
      net.style.width = width + '%';
      net.classList.toggle('ac-good', safe);
      if (range) {
        const end = team.left > team.right ? 1 - c.side : c.side;
        net.children[0].classList.toggle('ac-yours', end === 0);
        net.children[1].classList.toggle('ac-yours', end === 1);
      }
      goal.style.left = target - half + '%';
      goal.style.width = half * 2 + '%';
      const flight = c.origin + (target - c.origin) * progress;
      cat.style.left = flight + '%';
      cat.style.top = 16 + 65 * progress * progress - 17 * Math.sin(Math.PI * progress) + '%';
      const roll = c.origin === 7 ? 360 : -360;
      cat.style.rotate = (reduced ? 0 : roll * progress) + 'deg';
      stage.classList.toggle('ac-saved', c.reveal && team.caught);
      stage.classList.toggle('ac-fell', c.reveal && !team.caught);
      const last = c.changes.filter((p) => p.at <= progress).at(-1);
      wind.textContent =
        !c.reveal && last.at > 0 && progress - last.at < 0.18
          ? last.x > c.changes[c.changes.indexOf(last) - 1].x
            ? '➜'
            : '⬅'
          : '';
    }
  }
  function tick() {
    t = Math.max(0, Math.min(1, (performance.now() - start) / s.duration));
    draw();
    if (t < 1) frame = requestAnimationFrame(tick);
  }
  screens.set(root, (c) => {
    current = c;
    draw();
  });
  if (range && !current.reveal) {
    const transmit = () => {
      clearTimeout(timer);
      const x = Number(range.value);
      if (x === lastSent) return;
      if (send({ jump: current.jump, x })) {
        lastAt = performance.now();
        lastSent = x;
      }
    };
    range.oninput = () => {
      clearTimeout(timer);
      const wait = 110 - (performance.now() - lastAt);
      if (wait <= 0) transmit();
      else timer = setTimeout(transmit, wait);
    };
    const track = stages[0].stage.querySelector('.ac-track');
    const direct = (e) => {
      const rect = track.getBoundingClientRect();
      range.value = Math.round(((e.clientX - rect.left) / rect.width) * 100);
      range.oninput();
    };
    track.onpointerdown = (e) => {
      track.setPointerCapture(e.pointerId);
      direct(e);
    };
    track.onpointermove = (e) => {
      if (track.hasPointerCapture(e.pointerId)) direct(e);
    };
    track.onpointerup = transmit;
    range.onchange = transmit;
    range.onclick = transmit;
  }
  if (current.reveal) draw();
  else tick();
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    screens.delete(root);
  };
}

export function liveScore(state) {
  const { teams, jump } = state.round.circus;
  return lineup(state, teams, (_team, _id, seat) => ((seat + jump) % 2 ? 'Sağ uç →' : '← Sol uç'));
}
