import { lineup } from '../../teams/ui.mjs';
import { esc } from '../../ui.mjs';
import { legal } from './engine.mjs';

import { crews as crewNames } from '../../teams/roster.mjs';
const sailor = (s, id) => esc(s.players.find((p) => p.id === id)?.name);
const symbols = {
  6: '<path d="M4 19V9Q4 3 11 3H21Q28 3 28 9V19" fill="#e76029" stroke="#ffda77" stroke-width="2"/><path d="M3 14H29V26L25 29H7L3 26Z" fill="#b94b23" stroke="#ffd568" stroke-width="2"/><path d="M9 4V28M23 4V28M4 15H28" stroke="#ffd568" stroke-width="3"/><rect x="13" y="12" width="6" height="9" fill="#182e38"/>',
  3: '<circle cx="16" cy="16" r="12" fill="#ed9225" stroke="#ffd878" stroke-width="3"/><path d="M16 6L19 13L25 16L19 19L16 26L13 19L7 16L13 13Z" fill="#fff4bb"/>',
  1: '<path d="M2 13Q6 9 11 13T20 13T30 13M5 21Q9 17 13 21T21 21T29 21" fill="none" stroke="#94d7c4" stroke-linecap="round" stroke-width="3"/>',
  '-5': '<path d="M16 1V31M1 16H31M5 5L27 27M5 27L27 5" stroke="#ff9174" stroke-width="3"/><circle cx="16" cy="16" r="10" fill="#202333" stroke="#ff8253" stroke-width="2"/><path d="M12 12L20 20M12 20L20 12" stroke="#ff9f79" stroke-width="3"/>',
  null: '<path d="M5 12H23Q29 12 24 7M12 19H28M3 25H19" fill="none" stroke="#b2d9d5" opacity=".34" stroke-width="2.5" stroke-linecap="round"/>',
};
function tile(value) {
  return `<svg aria-hidden="true" viewBox="0 0 32 32">${symbols[value]}</svg>`;
}
const labels = { 6: 'Sandık', 3: 'Altın', 1: 'Deniz', '-5': 'Mayın', null: 'Sis' };
function boat(index) {
  return `<svg class="cp-boat cp-side-${index}" viewBox="0 0 120 90" aria-hidden="true">
    <path d="M55 67V3M92 68V19" stroke="#f9db9c" stroke-width="4"/>
    <path d="M58 12Q84 30 85 57H57ZM51 8Q37 36 8 57H51Z" fill="#fff4cb"/>
    <path d="M57 13Q81 28 83 54L66 43L67 30Z M51 14L38 57H25Z" fill="currentColor"/>
    <path d="M52 1H22L33 7L22 13H52ZM95 24L112 56H95Z" fill="#ffc65c"/>
    <path d="M5 62L112 60L95 80L22 82Z" fill="currentColor" stroke="#ffdda1" stroke-width="3"/>
    <path d="M14 71H101" stroke="#fcebb7" stroke-dasharray="4 10" stroke-width="5"/>
    <path d="M1 87Q12 76 24 84T50 84T74 84T98 84T118 84" fill="none" stroke="#a0ece0" stroke-width="4"/>
  </svg>`;
}

function chart({ map, signals, watch, route }, index, mode) {
  const active = mode === 'helm' || mode === 'watch';
  const width = map.length;
  const size = 100 / width;
  const buttons = map
    .map(
      (column, x) => `<div class="cp-column ${watch?.[x] ? 'cp-bright' : ''}">
    ${column
      .map((value, y) => {
        const flag = signals?.[x] === y;
        const chosen = route[x] === y;
        const body = `${tile(value)}${chosen && !active ? `<b style="--step:${x}">${value > 0 ? '+' : ''}${value}</b>` : ''}`;
        const cls = `cp-tile ${flag ? 'cp-signal' : ''} ${chosen ? 'cp-route' : ''}`;
        if (!active) return `<span class="${cls}">${body}</span>`;
        return `<button type="button" class="${cls}" data-cap-x="${x}" data-cap-y="${y}" ${watch[x] ? 'data-cap-watch' : ''}
        ${mode === 'watch' && !watch[x] ? 'disabled' : ''} aria-label="${x + 1}. sütun ${y + 1}. sıra, ${labels[value]}">${body}</button>`;
      })
      .join('')}
  </div>`,
    )
    .join('');
  return `<div class="cp-map cp-side-${index} cp-${mode}" style="--cols:${width}">
    ${buttons}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="cp-trail"><polyline points="${trail(route, size)}"/></svg>
    <div class="cp-prow">${boat(index)}</div>
  </div>`;
}

function trail(route, size) {
  return ['0,50', ...route.map((y, x) => `${size * (x + 0.5)},${20 * (y + 0.5)}`)].join(' ');
}

function tally(c) {
  const [red, blue] = c.teams;
  return `<div class="cp-score"><span>${crewNames[0]} <b>${red.total}</b></span><i>⚓</i><span><b>${blue.total}</b> ${crewNames[1]}</span></div>`;
}

function logbook(c, index) {
  const team = c.teams[index];
  return `<div class="cp-voyage"><strong>${crewNames[index]} <b>+${team.gain}</b></strong>
    ${chart(team, index, 'replay')}</div>`;
}

export function hostView(s) {
  const c = s.round.captain;
  if (c.reveal) return `<div class="cp-both">${logbook(c, 0)}${logbook(c, 1)}</div>${tally(c)}`;
  return `<div class="cp-harbour">
    <svg class="cp-sky" viewBox="0 0 420 155" aria-hidden="true">
      <circle cx="210" cy="96" r="76" fill="#f69b48"/>
      <path d="M0 133H420V155H0" fill="#0f5a64"/>
      <path d="M12 143L408 143M128 104H292M90 122H330" stroke="#163948" stroke-width="4"/>
      <path d="M35 80q14 -9 21 2q4 -14 19 -12M317 61q14 -9 21 2q4 -14 19 -12" fill="none" stroke="#fff3c5" stroke-width="3"/>
      <path d="M198 115L204 52H216L222 115Z" fill="#fff3c5"/>
      <path d="M202 78L217 69V83L201 92Z M198 52V47L210 35L222 47V52Z" fill="#b2351f"/>
      <path d="M162 131L188 110H227L267 131Z" fill="#132c37"/>
    </svg>
    ${c.teams
      .map(
        (team, i) => `<div class="cp-crew">${boat(i)}
      <b>${crewNames[i]} · ${sailor(s, team.captain)}</b><span data-cp-lock="${i}">${team.locked ? '✓ Hazır' : '•••'}</span></div>`,
      )
      .join('')}
  </div>${tally(c)}`;
}

export function phoneView(s) {
  const c = s.round.captain;
  const team = c.teams[c.own];
  const mode = team.locked ? 'locked' : team.captain === s.self.id ? 'helm' : 'watch';
  const role = mode === 'helm' ? 'Dümen sende' : mode === 'watch' ? 'Gözcüsün' : 'Rota hazır';
  const title = c.reveal ? 'Yelkenler fora!' : role;
  const text =
    mode === 'watch'
      ? 'Her aydınlık sütunda bir yer işaretle'
      : mode === 'helm'
        ? 'Soldan sağa düz veya çapraz ilerle'
        : 'Diğer gemi bekleniyor';
  return `<section class="cp-private">
    <div class="cp-title"><h1 id="player-heading" tabindex="-1">${title}</h1><b>${c.leg + 1}/3</b></div>
    ${
      c.reveal
        ? logbook(c, c.own)
        : `
      <p class="cp-instruction">${text}</p>
      ${chart(c, c.own, mode)}
      <div class="cp-ledger">${[6, 3, 1, -5].map((value) => `<span>${tile(value)} ${value > 0 ? '+' : ''}${value}</span>`).join('')}</div>
      ${
        mode === 'helm'
          ? `<div class="cp-tools"><button aria-label="Geri al" data-cap-undo disabled>↶</button>
        <button data-cap-launch disabled>Yelken aç</button></div>`
          : mode === 'watch'
            ? `<div class="cp-report">⚓ ${sailor(s, team.captain)} <b data-cp-count></b></div>`
            : ''
      }
    `
    }
    ${tally(c)}
  </section>`;
}

export function resultView(s) {
  const teams = s.round.captain.teams;
  return `<div class="cp-final">${teams
    .map((team, i) => `<span>${boat(i)} ${team.log.join(' + ')}</span>`)
    .join('')}</div>`;
}

export function sync(root, s) {
  const c = s.round.captain;
  if (c.reveal) return;
  root.querySelectorAll('[data-cp-lock]').forEach((node) => {
    node.textContent = c.teams[Number(node.dataset.cpLock)].locked ? '✓ Hazır' : '•••';
  });
  root.querySelectorAll('[data-cap-x]').forEach((cell) => {
    const x = Number(cell.dataset.capX),
      y = Number(cell.dataset.capY);
    cell.classList.toggle('cp-signal', c.signals[x] === y);
    cell.innerHTML = tile(c.map[x][y]);
    cell.setAttribute('aria-label', `${x + 1}. sütun ${y + 1}. sıra, ${labels[c.map[x][y]]}`);
  });
  const sent = root.querySelector('[data-cp-count]');
  if (sent)
    sent.textContent =
      c.watch.filter((yes, x) => yes && c.signals[x] !== null).length +
      ' / ' +
      c.watch.filter(Boolean).length;
}

function replay(root, s) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const animations = [];
  root.querySelectorAll('.cp-replay').forEach((map) => {
    const cells = [...map.querySelectorAll('.cp-route')];
    if (!cells.length) return;
    const points = cells.map((cell) => ({
      left: cell.offsetLeft + cell.offsetWidth / 2 + 'px',
      top: cell.offsetTop + cell.offsetHeight / 2 + 'px',
    }));
    const ship = map.querySelector('.cp-prow');
    const a = ship.animate([{ left: '0px', top: '50%' }, ...points], {
      duration: 3400,
      fill: 'both',
      easing: 'linear',
    });
    a.currentTime = s.duration - s.remaining;
    animations.push(a);
  });
  return () => animations.forEach((a) => a.cancel());
}

export function mount(root, s, send) {
  const c = s.round.captain;
  if (c.reveal) return replay(root, s);
  if (c.own < 0 || c.teams[c.own].locked) return;
  const helm = c.teams[c.own].captain === s.self.id;
  const route = [];
  const launch = root.querySelector('[data-cap-launch]');
  const undo = root.querySelector('[data-cap-undo]');
  const cells = root.querySelectorAll('[data-cap-x]');
  function paint() {
    for (const cell of cells) {
      const x = Number(cell.dataset.capX),
        y = Number(cell.dataset.capY);
      const next = x === route.length && legal(route, y);
      cell.classList.toggle('cp-next', next);
      cell.classList.toggle('cp-route', route[x] === y);
      cell.disabled = !next && (x >= route.length || !legal(route.slice(0, x), y));
    }
    root.querySelector('.cp-trail polyline').setAttribute('points', trail(route, 100 / c.map.length));
    launch.disabled = route.length !== c.map.length;
    undo.disabled = !route.length;
  }
  sync(root, s);
  for (const cell of cells) {
    const x = Number(cell.dataset.capX),
      y = Number(cell.dataset.capY);
    cell.onclick = () => {
      if (!helm) {
        if (!cell.classList.contains('cp-signal')) send({ leg: c.leg, x, y });
        return;
      }
      route.splice(x, route.length, y);
      paint();
    };
  }
  if (helm) {
    undo.onclick = () => {
      route.pop();
      paint();
    };
    launch.onclick = () => send({ leg: c.leg, route: route.slice() });
    paint();
  }
}

export function liveScore(state) {
  return lineup(state, state.round.captain.teams, (team, id) =>
    team.captain === id ? '⚓ Kaptan' : 'Gözcü',
  );
}
