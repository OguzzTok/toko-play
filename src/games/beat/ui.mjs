import { esc } from '../../ui.mjs';
import { intro, grade, tolerance } from './engine.mjs';

const name = (state, id) => esc(state.players.find((p) => p.id === id)?.name);
const symbols = ['●', '▲', '✦'];

function record(i) {
  return `<svg class="beat-record" viewBox="0 0 140 140" aria-hidden="true">
    <circle cx="70" cy="70" r="66" fill="#081821" stroke="#e7ca89" stroke-width="2"/>
    <g class="beat-spin">
      <path d="M70 70 21 30Q38 9 61 8L70 70 119 110Q100 131 79 132Z" fill="#405568"/>
      ${[37, 41, 45, 51, 55, 59].map((r) => `<circle cx="70" cy="70" r="${r}" stroke="#577280" fill="none" opacity=".54"/>`).join('')}
      <circle cx="70" cy="70" r="32" fill="currentColor" stroke="#ffe4ac" stroke-width="2"/>
      <circle cx="70" cy="70" r="27" stroke="#132d3a" stroke-width="3" stroke-dasharray="1 6" fill="none"/>
      <circle cx="70" cy="46" r="2.5" fill="#ffe4ac"/>
    </g>
    <path fill="#ffefc8" stroke="#142d35" stroke-width="2" d="${i === 0 ? 'M70 55a15 15 0 1 0 .1 0' : 'M70 53 87 83H53Z'}"/>
    <circle cx="70" cy="70" r="4" fill="#142d35"/>
    <g transform="${i === 0 ? 'translate(140 0) scale(-1 1)' : ''}">
      <path stroke="#071923" stroke-width="9" fill="none" d="M126 15V62L111 82"/>
      <path stroke="#edc476" stroke-width="5" fill="none" d="M126 15V62L111 82"/>
      <circle cx="126" cy="15" r="8" fill="#ffefc8" stroke="#172730" stroke-width="2"/>
      <path d="m110 72 10 8-10 13-10-8z" fill="#e25a36" stroke="#071923" stroke-width="2"/>
    </g>
  </svg>`;
}

function bars() {
  return `<span class="beat-bars" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<i style="--i:${i};--h:${18 + Math.round(65 * Math.abs(Math.sin(i * 1.7)))}%"></i>`).join('')}</span>`;
}

function spot(b) {
  return `<span class="beat-tempo">${Math.round(60000 / b.interval)} <small>BPM</small></span>`;
}

export function hostView(state) {
  const b = state.round.beat;
  return `<div class="beat-stage" style="--tempo:${b.interval}ms">
    <div class="beat-broadcast">${bars()}<div>${record(b.step % 2)}${spot(b)}</div>${bars()}</div>
    <ul class="beat-crew">${b.cast
      .map(
        (p) => `<li>
      <b>${name(state, p.id)}</b><meter min="0" max="48" value="${p.hits}"></meter>
      <strong><span>${p.hits}</span><small>/48</small></strong>
    </li>`,
      )
      .join('')}</ul></div>`;
}

export function phoneView(state) {
  const b = state.round.beat;
  const p = b.cast.find((p) => p.id === state.self.id);
  return `<div class="beat-booth" style="--tempo:${b.interval}ms">
    <h1 class="sr-only" id="player-heading" tabindex="-1">Notaları çizgide yakala</h1>
    <div class="beat-strip">${spot(b)}<span class="beat-hits">${p.hits} / 48</span>
      <button type="button" data-beat-audio aria-label="Müziği aç" aria-pressed="false">
        <svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="off" d="m16 9 6 6m0-6-6 6"/><path class="on" d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>
      </button>
    </div>
    <div class="beat-field">
      <div class="beat-axis"></div>
      <div class="beat-gate"><i>●</i><i>▲</i></div>
      ${b.track.map((lane, i) => `<div class="beat-dot beat-lane-${lane}" data-note="${i}" aria-hidden="true" hidden>${symbols[lane]}</div>`).join('')}
      <div class="beat-feedback"></div>
    </div>
    <div class="beat-turntables">${['Sol', 'Sağ'].map((side, i) => `<button type="button" data-lane="${i}" class="beat-deck beat-lane-${i}" aria-label="${side} plak">${record(i)}</button>`).join('')}</div>
    <div class="beat-tip">${b.step < 2 ? `<b>✦</b> İstediğin plak → ${name(state, b.to)}` : `Son solo · ${name(state, b.from)}`}</div>
  </div>`;
}

export function resultView(state) {
  const band = state.round.beat.cast;
  const p = state.self && band.find((p) => p.id === state.self.id);
  if (p) return `<p class="result-callout">${p.hits}/48 isabet · En uzun seri ${p.best}</p>`;
  const best = Math.max(...band.map((p) => p.best));
  return best
    ? `<p class="result-callout">En uzun seri · ${best} · ${band
        .filter((p) => p.best === best)
        .map((p) => name(state, p.id))
        .join(', ')}</p>`
    : '';
}

let audio;
let enabled = false;
function synth(at, pitch, length, gain, type) {
  const osc = audio.createOscillator(),
    env = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(pitch, at);
  if (pitch < 100) osc.frequency.exponentialRampToValueAtTime(42, at + 0.085);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(audio.destination);
  osc.start(at);
  osc.stop(at + length);
}

const running = new WeakMap();
export function sync(root, state) {
  const b = state.round.beat;
  const phone = running.get(root);
  if (phone) return phone(b);
  root.querySelectorAll('.beat-crew li').forEach((li, i) => {
    const p = b.cast[i];
    const meter = li.querySelector('meter');
    if (meter.value === p.hits) return;
    meter.value = p.hits;
    li.querySelector('strong span').textContent = p.hits;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      li.querySelector('strong').animate(
        [{ transform: 'scale(1.19)', color: '#fff' }, { transform: 'none' }],
        { duration: 230 },
      );
  });
}

export function mount(root, state, send) {
  const desk = root.querySelector('.beat-booth');
  if (!desk) return;
  const { interval, track, step } = state.round.beat;
  const deck = [...desk.querySelectorAll('.beat-deck')];
  const dots = [...desk.querySelectorAll('.beat-dot')];
  const label = desk.querySelector('.beat-feedback');
  const score = desk.querySelector('.beat-hits');
  const sound = desk.querySelector('[data-beat-audio]');
  const start = performance.now() - (state.duration - state.remaining);
  const now = () => Math.round(performance.now() - start);
  const at = (i) => intro + i * interval;
  let last = state.round.beat.last;
  let combo = state.round.beat.cast.find((p) => p.id === state.self.id).combo;
  let frame,
    music = -3,
    hideAt = 0;
  const abort = new AbortController();
  const opt = { signal: abort.signal };
  running.set(root, (data) => {
    const me = data.cast.find((p) => p.id === state.self.id);
    score.textContent = me.hits + ' / 48';
    if (data.last > last) last = data.last;
  });

  function audioStatus() {
    sound.setAttribute('aria-pressed', String(enabled));
    sound.setAttribute('aria-label', enabled ? 'Müziği kapat' : 'Müziği aç');
  }
  sound.hidden = !window.AudioContext;
  sound.addEventListener(
    'click',
    () => {
      if (!audio) audio = new AudioContext();
      enabled = !enabled;
      if (enabled) audio.resume();
      else audio.suspend();
      audioStatus();
    },
    opt,
  );
  audioStatus();

  function say(message, ms) {
    hideAt = now() + ms;
    label.textContent = message;
  }

  function play(lane) {
    const t = now();
    const i = Math.round((t - intro) / interval);
    if (i < 0 || i >= 16 || i <= last) return;
    const offset = t - at(i);
    if (Math.abs(offset) > tolerance) {
      say(offset < 0 ? 'Erken' : 'Geç', 240);
      return;
    }
    if (!send({ step, index: i, lane, at: t })) return;
    const hit = grade(track[i], lane, offset);
    combo = !hit ? 0 : i === last + 1 ? combo + 1 : 1;
    last = i;
    const feedback = !hit
      ? 'Ters plak'
      : track[i] === 2
        ? 'Gönderildi!'
        : hit === 8
          ? 'Tam!'
          : offset < 0
            ? 'Erken'
            : 'Geç';
    say(feedback + (combo >= 4 ? ' ×' + combo : ''), Math.min(380, interval - 10));
    if (hit && enabled) synth(audio.currentTime, lane === 0 ? 329.63 : 493.88, 0.16, 0.12, 'sine');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      deck[lane].animate(
        [
          { transform: 'scale(.89)', filter: hit ? 'brightness(1.75)' : 'grayscale(1)' },
          { transform: 'none', filter: 'none' },
        ],
        { duration: 210 },
      );
    }
  }
  deck.forEach((control, i) => {
    control.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button === 0) play(i);
      },
      opt,
    );
    control.addEventListener(
      'click',
      (event) => {
        if (!event.detail) play(i);
      },
      opt,
    );
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector('dialog[open]')
      )
        return;
      if (event.code === 'KeyF' || event.code === 'KeyJ') play(event.code === 'KeyF' ? 0 : 1);
    },
    opt,
  );

  function tick() {
    if (!desk.isConnected) return;
    const t = now();
    while (music < 16 && t >= at(music) - 75) {
      const wait = at(music) - t;
      if (enabled && wait > -50) {
        const time = audio.currentTime + Math.max(0, wait) / 1000;
        synth(time, 93, 0.17, 0.24, 'sine');
        if (music >= 0) {
          const pitch = [146.83, 196, 164.81, 110][Math.floor(music / 4)];
          synth(time, pitch * (music % 2 === 0 ? 1 : 2), 0.22, 0.11, 'triangle');
        }
      }
      music++;
    }
    // The line is at 88% of each lane. Moving notes and the synth share the same monotonic clock.
    const travel = 3 * interval;
    for (let i = 0; i < 16; i++) {
      const dt = t - at(i);
      const visible = i > last && dt >= -travel && dt <= tolerance;
      dots[i].hidden = !visible;
      if (visible) dots[i].style.top = 88 + (dt * 88) / travel + '%';
    }
    if (t >= hideAt) label.textContent = '';
    if (t > at(last + 1) + tolerance && last < 15) {
      last = Math.min(15, Math.ceil((t - intro - tolerance) / interval) - 1);
      combo = 0;
      say('Kaçtı', 250);
    }
    frame = requestAnimationFrame(tick);
  }
  if (now() < 900) say(step === 0 ? 'Çizgide plağa dokun' : step === 1 ? 'Tempo artıyor' : 'Son solo!', 1850);
  tick();
  return () => {
    abort.abort();
    running.delete(root);
    cancelAnimationFrame(frame);
  };
}
