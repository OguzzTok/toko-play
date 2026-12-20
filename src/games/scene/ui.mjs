import { limits } from './engine.mjs';
import { esc } from '../../ui.mjs';

const names = {
  cat: 'Kedi',
  fish: 'Balık',
  crown: 'Taç',
  ghost: 'Hayalet',
  moon: 'Ay',
  balloon: 'Balon',
  heart: 'Kalp',
  hat: 'Şapka',
};
const puppets = {
  cat: `<path fill="#1a1c26" d="M28 31 24 9l18 11q6-2 13 0L76 7l-4 26q5 17-11 24l6 24c16 0 3-28 19-26 9 0 9 14 2 16-4 0 0-12-4-9-4 4 5 27-18 29H29q-7-5 6-11l3-23Q20 49 28 31Z"/>
    <path fill="#f6da92" d="M30 32q10-2 15 10-11 1-15-10M68 32q-10-2-15 10 11 1 15-10"/>
    <path stroke="#ffddb5" fill="none" stroke-width="1.5" d="m46 46 3 2 3-2M36 49l-20 4m19-7-22-1m49 4 20 4m-19-7 22-1M47 76l-2 12m9-12 2 12"/>
    <path fill="#d54525" d="m49 63-16-7 2 14 14-4 14 4 1-14Z"/>`,
  fish: `<path fill="#dd512d" d="M16 48Q45 10 75 45L94 27q-6 24 0 42L75 56Q45 86 16 51Z"/>
    <path fill="#f6af44" d="M42 32 52 20 67 38M42 65l12 12 12-16"/>
    <path fill="#ffdb87" d="M17 47q8-12 20-14-9 17 2 32-17-4-22-18M47 37q20 18-1 22l-5-10Z"/>
    <circle fill="#11293b" cx="28" cy="45" r="4"/><path stroke="#712522" fill="none" stroke-width="2" d="M15 51q11 5 14 1m30-12q10 5 0 10 10 5 0 10m9-16q8 6-1 10"/>`,
  crown: `<path fill="#fac352" d="M21 74 10 29l23 16 17-24 17 24 23-16-12 45Q48 68 21 74"/>
    <path fill="#a53324" d="M43 52 50 41 57 52 50 62ZM21 63h57l-2 5H23Z"/>
    <g fill="#ffe8a5"><circle cx="10" cy="28" r="5"/><circle cx="90" cy="28" r="5"/><circle cx="50" cy="20" r="6"/><circle cx="30" cy="54" r="4"/><circle cx="70" cy="54" r="4"/></g>`,
  ghost: `<path fill="#ffefcf" d="M12 80Q22 74 22 43C23 4 80 5 80 46q1 30 9 32l-13 9L60 75 47 88 31 76 17 86Z"/>
    <g fill="#312836"><ellipse cx="43" cy="39" rx="5" ry="9"/><ellipse cx="62" cy="39" rx="5" ry="9"/><ellipse cx="52" cy="59" rx="6" ry="8"/></g>
    <path stroke="#da5e37" stroke-width="5" d="M30 51h9m27 0h9"/>`,
  moon: `<path fill="#ffdc79" d="M63 9C-4 1-2 95 56 89Q79 86 90 61C38 91 22 24 63 9Z"/>
    <path stroke="#57372a" stroke-width="2.5" fill="none" d="M26 41q5 8 11-1m-5 16q5 7 11 2"/>
    <circle fill="#e59842" cx="30" cy="49" r="4"/><path fill="#fff2bb" d="m75 18 3 11 12 4-12 3-4 11-3-11-12-4 12-3Z"/>`,
  balloon: `<path fill="none" stroke="#ffe5ad" stroke-width="2" d="M48 61c-9 14 14 20-6 32"/>
    <path fill="#df482c" d="M48 64C30 56 14 9 49 8c38 1 22 48 2 56l4 6H44Z"/><path fill="none" stroke="#ffb681" stroke-width="5" d="M36 30q0-8 9-11"/>`,
  heart: `<path fill="#dd4324" d="M50 84C-36 26 30 1 50 31 70 1 136 26 50 84"/>
    <path stroke="#ffba74" fill="none" stroke-width="5" d="M24 38q1-10 10-10"/>`,
  hat: `<g transform="rotate(-12 50 50)"><path fill="#151b26" d="M27 60 20 18q30-6 60 0l-7 42C158 82-58 82 27 60"/>
    <path fill="#c83923" d="m25 47 2 13q23 7 46 0l2-13q-24 7-50 0"/><path fill="#f5c261" d="m51 51 7 6-7 7-7-7Z"/></g>`,
};
const name = (state, id) => esc(state.players.find((p) => p.id === id)?.name || 'Oyuncu');

function theatre() {
  const curtain = `<path fill="#932623" d="M0 0h124Q114 67 26 118q20 24 16 100L0 238Z"/>
    <path fill="#d34326" d="M0 0h111Q91 72 16 112q16 41 12 107L0 233V0Z"/>
    <path fill="#8c2525" d="M18 0Q15 55 8 93L51 0Zm58 0Q62 51 14 105 68 66 90 0M7 122l11 99L6 230Z"/>
    <path fill="#e8ad53" d="m0 108 27 5v8l-27-5Zm26 8q18 19 4 37l14-2q-3-28-18-35"/>`;
  return `<svg class="sc-decor" viewBox="0 0 360 270" aria-hidden="true">
    <path fill="#163952" d="M0 0H360V270H0Z"/>
    <g class="sc-stars" fill="#ffd78e">${[
      [69, 102],
      [188, 91],
      [234, 56],
      [121, 65],
      [303, 139],
      [83, 169],
      [252, 158],
      [282, 96],
      [175, 28],
      [135, 128],
    ]
      .map(
        ([x, y], i) =>
          `<path transform="translate(${x} ${y}) scale(${i % 2 ? 0.45 : 1})" d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"/>`,
      )
      .join('')}</g>
    <g fill="#ffe2a9" opacity=".11"><path class="sc-beam" d="M93 9h15l170 197H114Z"/><path d="M250 7h14l-18 199H81Z"/></g>
    <path fill="#875039" d="M0 206H360V270H0Z"/><ellipse cx="180" cy="218" rx="114" ry="11" fill="#cd8751"/>
    <path stroke="#6c3525" d="M0 233H360M0 245H360M65 206l-43 49m100-49-22 49m80-49v49m54-49 22 49m40-49 44 49"/>
    ${curtain}<g transform="translate(360) scale(-1 1)">${curtain}</g>
    <path fill="#ac2e20" stroke="#f7bd69" stroke-width="3" d="M0-4H360V43Q292 52 268 12 180 55 92 12 70 54 0 43Z"/>
    <path fill="#df4827" d="M0 0H360V20Q305 35 275 0 186 38 85 0 60 33 0 20Z"/>
    <path fill="#201c29" d="M0 252H360V270H0Z"/>
    ${Array.from({ length: 12 }, (_, i) => `<circle cx="${15 + i * 30}" cy="261" r="4" fill="#ffcd79"/>`).join('')}
    </svg>`;
}

function puppet(role) {
  return `<svg aria-hidden="true" viewBox="0 0 100 100" stroke-width="1.5" stroke="#ffe5ad" stroke-linejoin="round" stroke-linecap="round">${puppets[role]}</svg>`;
}

function stage(set, mode) {
  const guess = set.guess;
  const location = set.dots[set.missing];
  return `<div class="sc-board">${theatre()}
    ${set.cast
      .map((role, i) => {
        const [x, y] = set.dots[i] || [180, 215];
        const live = mode === 'build' || (mode === 'seek' && set.missing === i);
        const attrs = `class="sc-actor ${mode === 'seek' && live ? 'sc-absent' : ''}" style="left:${x / 3.6}%;top:${y / 2.7}%" aria-label="${names[role]}"`;
        return live
          ? `<button type="button" ${attrs} data-sc-actor="${i}">${puppet(role)}</button>`
          : `<span ${attrs}>${puppet(role)}</span>`;
      })
      .join('')}
    ${
      guess
        ? `<svg class="sc-result" viewBox="0 0 360 270" aria-hidden="true">
      <path d="M${guess.join(' ')}L${location.join(' ')}" stroke="#fff5ce" stroke-width="3"/>
      <circle cx="${guess[0]}" cy="${guess[1]}" r="34" stroke-dasharray="6 4" stroke="#fff5ce" stroke-width="3" fill="#fff5ce24"/>
      <circle cx="${location[0]}" cy="${location[1]}" r="35" stroke="#ffba4e" stroke-width="3" fill="none"/></svg>`
        : ''
    }
  </div>`;
}

function highlight(state) {
  const shots = state.round.scene.gallery;
  const best = shots.reduce((a, b) => (a.detective > b.detective ? a : b));
  return best.detective
    ? `<p class="sc-highlight">${name(state, best.id)} · +${best.detective} <span>${best.title}</span></p>`
    : '';
}

export function hostView(state) {
  const { gallery, ready, total, phase } = state.round.scene;
  if (gallery)
    return `<div class="sc-gallery" style="--cols:${gallery.length <= 2 ? 2 : gallery.length <= 6 ? 3 : 4}">${gallery
      .map(
        (s) =>
          `<figure>${stage(s)}<figcaption>${name(state, s.id)} <b>+${s.detective}</b></figcaption></figure>`,
      )
      .join('')}</div>${highlight(state)}`;
  return `<div class="sc-board sc-wait">${theatre()}
    <span class="sc-parade">${puppet('cat')}${puppet('balloon')}${puppet('ghost')}${puppet('fish')}</span>
    <div>
    <strong>${ready} <i>/ ${total}</i></strong>
    <span>${phase === 'build' ? 'Sahne hazır' : 'Tahmin geldi'}</span>
  </div></div>`;
}

export function phoneView(state) {
  const { phase, set, submitted, gallery, step, total } = state.round.scene;
  const title = (text) => `<h1 tabindex="-1" id="player-heading">${text}</h1>`;
  if (gallery) {
    const own = gallery.find((g) => g.id === state.self.id);
    const received = gallery.find((g) => g.writer === state.self.id);
    return `<div class="sc-player">${title(own.title)}${stage(own)}
      <div class="sc-score"><span>Tahminin <b>+${own.detective}</b></span><span>Sahnen <b>+${received.director}</b></span></div></div>`;
  }
  const build = phase === 'build';
  const cue = build ? 'Kuklaları sürükle' : 'Kayıp kuklayı yerleştir';
  return `<div class="sc-player">
    <span class="sc-note">${submitted ? 'Perde kapandı' : cue}${!build && total > 2 ? ' · ' + (step + 1) + '/2' : ''}</span>
    ${title(set.title)}${stage(set, submitted ? 'wait' : phase)}
    ${
      submitted
        ? `<div class="sc-sealed">✦ &nbsp; ${build ? 'Sahnen hazır' : 'Tahminin alındı'} &nbsp; ✦</div>`
        : `<button type="button" data-sc-submit disabled>${build ? 'Perdeyi aç' : 'İşte burada!'}</button>`
    }
    <div class="sc-hint" role="status"></div>
  </div>`;
}

export function resultView(state) {
  return highlight(state);
}

export function mount(root, state, send) {
  const board = root.querySelector('.sc-player .sc-board');
  const submit = root.querySelector('[data-sc-submit]');
  if (!board || !submit) return;
  const { phase, step, set } = state.round.scene;
  const dots = set.dots.map((p) => p?.slice() || null);
  const build = phase === 'build';
  const hint = root.querySelector('.sc-hint');
  const place = (actor, x, y) => {
    const i = +actor.dataset.scActor;
    dots[i] = [x, y].map((v, axis) => {
      const [min, max] = limits[axis ? 'y' : 'x'];
      return Math.round(Math.min(max, Math.max(min, v)));
    });
    actor.style.left = dots[i][0] / 3.6 + '%';
    actor.style.top = dots[i][1] / 2.7 + '%';
    actor.classList.remove('sc-absent');
    submit.disabled = false;
    hint.textContent = '';
  };
  let drag;
  function drop(e) {
    const box = board.getBoundingClientRect();
    place(
      drag.actor,
      ((e.clientX - box.left) * 360) / box.width - drag.dx,
      ((e.clientY - box.top) * 270) / box.height - drag.dy,
    );
  }
  board.onpointerdown = (e) => {
    const actor = e.target.closest('[data-sc-actor]') || (!build && board.querySelector('[data-sc-actor]'));
    if (!actor || drag || e.button !== 0) return;
    const box = actor.getBoundingClientRect();
    const direct = actor.contains(e.target);
    drag = {
      actor,
      id: e.pointerId,
      dx: direct ? ((e.clientX - box.left - box.width / 2) * 360) / board.clientWidth : 0,
      dy: direct ? ((e.clientY - box.top - box.height / 2) * 270) / board.clientHeight : 0,
    };
    board.setPointerCapture(e.pointerId);
    actor.classList.add('sc-grab');
    drop(e);
  };
  board.onpointermove = (e) => {
    if (drag?.id === e.pointerId) drop(e);
  };
  board.onlostpointercapture = (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.actor.classList.remove('sc-grab');
    drag = null;
  };
  board.onkeydown = (e) => {
    const actor = e.target.closest('[data-sc-actor]');
    const dir = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] }[e.key];
    if (!actor || !dir) return;
    e.preventDefault();
    const [x, y] = dots[+actor.dataset.scActor] || [180, 215];
    place(actor, x + dir[0], y + dir[1]);
  };
  submit.onclick = () => {
    const value = build ? { phase, step, dots } : { phase, step, point: dots[set.missing] };
    if (!send(value)) hint.textContent = 'Bir an bekle.';
  };
}
