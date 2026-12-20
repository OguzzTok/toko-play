import { esc } from '../../ui.mjs';
import { leadIn } from './engine.mjs';

const colors = ['#ec6244', '#6ecdb8', '#fac55f', '#bb9edb'];
const instruments = ['Davul', 'Borazan', 'Mandolin', 'Davul zili'];
const decorations = [
  '<path fill="#dd4732" d="M18 50Q13 3 63 10L55 28Z"/><path fill="#122f46" d="M18 40 71 17 65 28Z"/><circle cx="68" cy="16" r="6" fill="#ffe39c"/>',
  '<path fill="#162941" d="M16 40 35 5 56 24 81 19 69 30Z"/><path fill="#e14f29" d="M30 28 58 17 58 23 27 34Z"/>',
  '<path fill="#f2a63b" stroke="#7c3020" d="M23 29 13 8 34 17 41 3 54 16 65 8 64 27Z"/><path fill="#b43424" d="m40 11 6 5-3 6-5-4Z"/>',
  '<path fill="#9b4f90" d="M32 24 17 3 42 15 63 4 59 27 43 21Z"/><circle cx="43" cy="17" r="7" fill="#ffda74"/>',
];
const props = [
  '<path d="M28 67 69 73 67 97 26 91Z" fill="#c84428"/><path d="m28 67 7 25 12-22 8 24 14-21" stroke="#fdf0bd" stroke-width="3" fill="none"/><ellipse cx="49" cy="69" rx="21" ry="6" fill="#ffd996"/><path d="m13 50 28 15m41-13L58 66" stroke="#e9ad66" stroke-width="4"/>',
  '<path d="M48 56C46 97 66 61 31 74S80 98 79 60" fill="none" stroke="#ea9743" stroke-width="7"/><path fill="#f3bf61" d="M73 77 61 51 95 64 80 80Z"/><ellipse cx="78" cy="58" rx="19" ry="6" fill="#874122" stroke="#ffc558" stroke-width="3" transform="rotate(22 78 58)"/>',
  '<ellipse cx="34" cy="78" rx="21" ry="16" fill="#da5328" stroke="#964024" stroke-width="3"/><path d="M35 78 85 43" stroke="#502d2d" stroke-width="10"/><circle cx="36" cy="77" r="7" fill="#102537"/><path d="M24 86 88 41" stroke="#ffd279" stroke-width="3"/><path d="m76 42 8-6 7 10-9 6Z" fill="#8e3023"/>',
  '<g stroke="#964123" stroke-width="2" fill="#ffc860"><ellipse cx="38" cy="77" rx="10" ry="21" transform="rotate(-18 38 77)"/><ellipse cx="64" cy="77" rx="10" ry="21" transform="rotate(18 64 77)"/></g><path d="M11 65 34 76m57-11L66 77" stroke="#ffc860" stroke-width="6"/>',
];
function ghost(i) {
  return `<svg viewBox="0 0 100 106" aria-hidden="true">
    <path d="M6 97C25 74 5 19 46 17Q81 12 80 54Q78 88 96 98L76 91 64 102 47 94 33 102 25 93Z" fill="currentColor" stroke="#ffedc6" stroke-width="2"/>
    <path d="M26 48Q42 28 69 41Q66 67 50 63Q32 67 26 48Z" fill="#102335"/>
    <ellipse cx="39" cy="51" rx="4" ry="7" fill="#ffefd5"/><ellipse cx="58" cy="49" rx="4" ry="7" fill="#ffefd5"/>
    ${decorations[i]}${props[i]}
  </svg>`;
}
function steps(length) {
  return `<div class="ec-strip">${Array.from({ length }, () => '<span>·</span>').join('')}</div>`;
}
function theatre(s, phone) {
  const e = s.round.echo;
  const playing = e.phase === 'play',
    showing = e.phase === 'reveal';
  const label = showing ? 'Doğrusu' : playing ? e.title : 'Dinle';
  return `<div class="ec-hall">
    <div class="ec-title">
      <span>${e.step + 1}/3</span><b data-ec-label>${label}</b>
      <button type="button" data-ec-sound aria-label="Sesi aç" aria-pressed="${sound}">♫</button>
    </div>
    <div class="ec-cast">${colors
      .map(
        (color, i) => `
      <button type="button" data-ec-key="${i}" aria-label="${i + 1} · ${instruments[i]}" style="--ec-ink:${color}" ${phone && playing ? '' : 'disabled'}>
        ${ghost(i)}<b>${i + 1}</b>
      </button>`,
      )
      .join('')}
    </div>
    ${e.phase === 'listen' ? `<div class="ec-rule">${['→', '←', '⇄'][e.step]} ${e.title}</div>` : ''}
    ${showing ? `<div class="ec-goal">${steps(e.length)}</div>` : ''}
    ${phone ? `<div class="ec-personal">${steps(e.length)}</div>` : ''}
  </div>`;
}
export function phoneView(s) {
  return '<h1 class="sr-only" id="player-heading" tabindex="-1">Hayalet Orkestra</h1>' + theatre(s, true);
}
export function hostView(s) {
  return `<div class="ec-host">${theatre(s, false)}
    <div class="ec-fans">${s.round.echo.band
      .map(
        (p) => `
      <div><strong>${esc(s.players.find((q) => q.id === p.id)?.name)}</strong><span></span></div>`,
      )
      .join('')}</div></div>`;
}
export function resultView(s) {
  const { band } = s.round.echo;
  const self = band.find((p) => p.id === s.self?.id);
  return `<p class="result-callout">♫ ${self ? self.hits + ' / 15 nota' : 'En çok isabet · ' + Math.max(...band.map((p) => p.hits)) + ' / 15'}</p>`;
}

let audio;
let sound = false;
function play(key) {
  if (!sound || audio?.state !== 'running') return;
  const note = audio.createOscillator(),
    gain = audio.createGain();
  const start = audio.currentTime;
  note.type = ['triangle', 'sine', 'triangle', 'sine'][key];
  note.frequency.value = [196, 293.66, 392, 493.88][key];
  gain.gain.setValueAtTime(0.01, start);
  gain.gain.linearRampToValueAtTime(0.135, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
  note.connect(gain).connect(audio.destination);
  note.start(start);
  note.stop(start + 0.4);
}
function mark(strip, notes, correct) {
  if (!strip) return;
  [...strip.children].forEach((node, i) => {
    const key = notes[i];
    node.textContent = key === undefined ? '·' : key + 1;
    node.style.color = colors[key] || '';
    node.classList.toggle('ec-wrong', !!correct && correct[i] !== key);
    node.classList.toggle('ec-right', !!correct && correct[i] === key);
  });
}

export function sync(root, s) {
  const e = s.round.echo;
  mark(root.querySelector('.ec-goal .ec-strip'), e.goal);
  mark(root.querySelector('.ec-personal .ec-strip'), e.notes, e.goal);
  const done = e.notes?.length === e.length;
  if (e.phase === 'play' && done) {
    root.querySelector('[data-ec-label]').textContent = 'Hazır!';
    root.querySelectorAll('[data-ec-key]').forEach((key) => (key.disabled = true));
  }
  if (e.phase === 'reveal' && s.self) {
    root.querySelector('[data-ec-label]').textContent =
      'Doğrusu · +' + e.band.find((p) => p.id === s.self.id).gain;
  }
  root.querySelectorAll('.ec-fans span').forEach((el, i) => {
    const p = e.band[i];
    el.textContent =
      e.phase === 'reveal' ? '+' + p.gain : e.phase === 'play' ? p.filled + '/' + e.length : p.hits + ' ♫';
  });
}

export function mount(root, s, send) {
  const e = s.round.echo;
  const keys = [...root.querySelectorAll('[data-ec-key]')];
  const speaker = root.querySelector('[data-ec-sound]');
  const abort = new AbortController();
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  let index = e.notes?.length ?? 0;
  function light(i, length) {
    keys[i].classList.add('ec-lit');
    play(i);
    later(() => keys[i]?.classList.remove('ec-lit'), length);
  }
  speaker.hidden = !window.AudioContext;
  const updateSpeaker = () => {
    speaker.setAttribute('aria-pressed', String(sound));
    speaker.setAttribute('aria-label', sound ? 'Sesi kapat' : 'Sesi aç');
  };
  speaker.onclick = () => {
    audio ??= new AudioContext();
    sound = !sound;
    if (sound) {
      audio.resume();
      play(0);
    } else audio.suspend();
    updateSpeaker();
  };
  updateSpeaker();
  if (e.phase === 'listen') {
    const elapsed = s.duration - s.remaining;
    e.melody.forEach((key, i) => {
      const delay = leadIn + e.tempo * i - elapsed;
      if (delay + e.tempo * 0.7 <= 0) return;
      later(() => light(key, e.tempo * 0.7 + Math.min(0, delay)), Math.max(0, delay));
    });
  }
  if (e.phase === 'play' && s.self) {
    const tap = (i) => {
      if (index >= e.length || !send({ step: e.step, key: i, index })) return;
      index++;
      light(i, 170);
    };
    keys.forEach((button, i) => (button.onclick = () => tap(i)));
    document.addEventListener(
      'keydown',
      (event) => {
        if (!event.repeat && /^[1-4]$/.test(event.key) && !document.querySelector('dialog[open]'))
          tap(+event.key - 1);
      },
      { signal: abort.signal },
    );
  }
  sync(root, s);
  return () => {
    abort.abort();
    timers.forEach(clearTimeout);
  };
}
