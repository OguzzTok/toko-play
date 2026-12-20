import { esc } from '../../ui.mjs';
import { jumpCooldown, pass, speed } from './engine.mjs';
import { barrier, runner, skyline } from './art.mjs';

function obstacle(gate, i) {
  return `<div class="es-wave" data-es-wave="${i}" hidden>${[0, 1, 2]
    .map((lane) => {
      const block = gate.barriers.includes(lane);
      return `<div>${block ? barrier : ''}${lane === gate.gold ? `<b class="${block ? 'es-rare' : ''}">★</b>` : ''}</div>`;
    })
    .join('')}</div>`;
}

export function phoneView(s) {
  const { gates, own } = s.round.escape;
  return `<section class="es-night">
    <h1 id="player-heading" class="sr-only" tabindex="-1">Gece Kaçışı</h1>
    <div class="es-info"><b data-es-gate>1/24</b><span data-es-combo></span><b data-es-score>★ ${own.score}</b></div>
    <div class="es-world">
      ${skyline()}
      <div class="es-road">
        <svg class="es-stripes" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M106 0H194L331 300H-31Z" fill="#34334b" stroke="#ffbf6f" stroke-width="4"/>
          <path d="M135 0 90 300M165 0 210 300" stroke="#f2d99d" stroke-width="3" stroke-dasharray="12 9"/>
        </svg>
        ${gates.map(obstacle).join('')}
        <div class="es-car">${runner}</div>
        <div class="es-sign" aria-live="polite"></div>
      </div>
      <div class="es-lanes">${['Sol', 'Orta', 'Sağ'].map((label, i) => `<button type="button" aria-label="${label}" data-es-lane="${i}">${['↙', '↑', '↘'][i]}</button>`).join('')}</div>
    </div>
    <button type="button" data-es-jump>Zıpla ↑</button>
  </section>`;
}

export function hostView(s) {
  return `<div class="es-track">${skyline()}
    <div class="es-grid">${s.round.escape.racers
      .map(
        ({ id }) => `<div class="es-racer">
      <strong>${esc(s.players.find((p) => p.id === id)?.name)}</strong>
      <span>${runner}</span><b></b>
    </div>`,
      )
      .join('')}</div>
  </div>`;
}

export function resultView(s) {
  const { own, racers } = s.round.escape;
  const gold = own ? own.coins : Math.max(...racers.map((p) => p.coins));
  return `<p class="result-callout">${own ? '' : 'En çok altın · '}★ ${gold} / 24</p>`;
}

export function sync(root, s) {
  const { own, racers } = s.round.escape;
  if (own) {
    root.querySelector('[data-es-score]').textContent = '★ ' + own.score;
    root.querySelector('[data-es-combo]').textContent = own.combo > 1 ? 'Seri ×' + own.combo : '';
    return;
  }
  root.querySelectorAll('.es-racer').forEach((row, i) => {
    row.querySelector('span').style.setProperty('--race', racers[i].score + '%');
    row.querySelector('b').textContent = racers[i].score;
  });
}

export function mount(root, s, send) {
  sync(root, s);
  const { own, gates } = s.round.escape;
  if (!own) return;
  const get = (selector) => root.querySelector(selector);
  const sign = get('.es-sign'),
    car = get('.es-car'),
    jump = get('[data-es-jump]');
  const lanes = [...root.querySelectorAll('[data-es-lane]')];
  const waves = [...root.querySelectorAll('[data-es-wave]')];
  const gateText = get('[data-es-gate]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now() - (s.duration - s.remaining);
  const now = () => performance.now() - start;
  let next = own.last + 1,
    lane = own.lane,
    combo = own.combo,
    jumpAt = own.jumpAt;
  let jumped = -1,
    lastInput = -10,
    expiry = 0,
    frame;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  function say(message, duration) {
    sign.textContent = message;
    expiry = now() + duration;
  }
  function steer(index) {
    lane = index;
    car.style.left = ((lane + 0.5) * 100) / 3 + '%';
    lanes.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
  }
  function act(i) {
    lastInput = next;
    steer(i);
  }
  function leap() {
    if (next < jumpAt || next >= gates.length) return;
    const delay = gates[next].at - now();
    if (delay < 0 || delay > 510) {
      say(delay < 0 ? 'Geç!' : 'Erken!', 240);
      return;
    }
    jumped = next;
    jumpAt = next + jumpCooldown;
    lastInput = next;
    if (!reduced) {
      car
        .querySelector('svg')
        .animate(
          [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-78%) scale(1.15)', offset: Math.max(0.1, delay / (delay + 250)) },
            { transform: 'translateY(0)' },
          ],
          { duration: delay + 250 },
        );
    }
  }
  steer(lane);
  lanes.forEach((btn, i) => btn.addEventListener('pointerdown', () => act(i), options));
  lanes.forEach((btn, i) =>
    btn.addEventListener(
      'click',
      (e) => {
        if (!e.detail) act(i);
      },
      options,
    ),
  );
  jump.addEventListener('pointerdown', leap, options);
  jump.addEventListener(
    'click',
    (e) => {
      if (!e.detail) leap();
    },
    options,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || document.querySelector('dialog[open]')) return;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) return;
      e.preventDefault();
      if (e.code === 'ArrowLeft') act(Math.max(0, lane - 1));
      else if (e.code === 'ArrowRight') act(Math.min(2, lane + 1));
      else leap();
    },
    options,
  );
  function resolve(gate, index) {
    const airborne = jumped === index;
    if (index - lastInput > 2) {
      combo = 0;
      say('Şeride dokun!', 425);
      return;
    }
    if (!send({ index, lane, jump: airborne })) return;
    const outcome = pass(gate, lane, airborne, combo);
    combo = outcome.streak;
    say(outcome.gain ? (outcome.coin ? '★ ' : '') + '+' + outcome.gain : 'Çarptın!', 330);
    if (!reduced && !outcome.gain)
      car.animate(
        [{ marginLeft: '-8px', filter: 'brightness(2)' }, { marginLeft: '9px' }, { marginLeft: '0' }],
        { duration: 240 },
      );
  }
  function render() {
    const t = now();
    while (next < gates.length && t >= gates[next].at) {
      if (t - gates[next].at < 300) resolve(gates[next], next);
      next++;
    }
    if (t > expiry && sign.textContent) sign.textContent = '';
    jump.disabled = next < jumpAt || next >= gates.length;
    const jumpLabel = next < jumpAt ? '↑ ' + (jumpAt - next) : 'Zıpla ↑';
    if (jump.textContent !== jumpLabel) jump.textContent = jumpLabel;
    const gateLabel = Math.min(24, next + 1) + '/24';
    if (gateText.textContent !== gateLabel) gateText.textContent = gateLabel;
    for (let i = 0; i < gates.length; i++) {
      const travel = 1.75 * speed(i);
      const delta = gates[i].at - t;
      const active = delta > 0 && delta <= travel;
      const wave = waves[i];
      if (wave.hidden === active) wave.hidden = !active;
      if (!active) continue;
      const progress = 1 - delta / travel;
      const scale = 0.32 + 0.68 * progress ** 1.5;
      wave.style.transform = `translate(-50%,-100%) scale(${scale})`;
      wave.style.top = 8 + 80 * progress ** 1.5 + '%';
    }
    frame = requestAnimationFrame(render);
  }
  if (now() < 700) say('Şeride dokun · ★ topla', 2050);
  render();
  return () => {
    abort.abort();
    cancelAnimationFrame(frame);
  };
}
