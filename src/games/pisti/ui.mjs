import { face } from './court.mjs';
import { rank } from './engine.mjs';
import { esc } from '../../ui.mjs';

const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const suits = ['Sinek', 'Karo', 'Kupa', 'Maça'];
const colors = ['#913624', '#203c5d', '#873657', '#7d4916', '#4e467b', '#11636c'];
const stack = `<svg class="pi-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="4" width="12" height="17" rx="1.6" transform="rotate(8 15 12)"/><path d="m6 3-3 1 1 16 2-.1"/><path fill="currentColor" stroke="none" d="m15 8 3 4-3 4-3-4Z"/></svg>`;
const crown = `<svg class="pi-crown" viewBox="0 0 66 40" aria-hidden="true"><path fill="#ffc465" stroke="#fff3b5" stroke-width="2" d="m5 9 16 10L33 3l12 16L61 9l-6 22H11Z"/><path fill="#ffc465" d="M11 34h44v4H11z"/><path fill="#be3c22" d="m33 15 5 7-5 6-5-6Z"/></svg>`;
const name = (s, id) => esc(s.players.find((p) => p.id === id)?.name);
const caption = (c) =>
  c == null ? 'Kapalı kart' : suits[c % 4] + ' ' + (ranks[rank(c)] === 'J' ? 'vale' : ranks[rank(c)]);
const card = (c, cls = '', style = '') =>
  `<span class="pi-card ${cls}" aria-label="${caption(c)}" role="img" style="${style}">${face(c)}</span>`;
const stats = (points, count) =>
  `<span class="pi-score" aria-label="${count} kart, ${points} puan">${stack}${count}<b>★ ${points}</b></span>`;
const soundIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="pi-sound-on" d="M16 9q2 3 0 6m3-9q5 6 0 12"/><path class="pi-sound-off" d="m16 9 6 6m0-6-6 6"/></svg>`;
function place(s, p) {
  const t = s.round.pisti;
  const n = t.seats.indexOf(p);
  const self = s.self?.id === p.id;
  const label = self ? 'Sen' : name(s, p.id);
  const collecting = t.last?.id === p.id && t.last.taken > 0;
  const won = t.winners.includes(p.id);
  return `<div class="pi-seat ${self ? 'pi-self' : ''} ${t.turn === p.id ? 'pi-active' : ''} ${collecting ? 'pi-owner' : ''} ${won ? 'pi-win' : ''}" data-pi-seat="${n}" style="--seat:${colors[n % colors.length]}">
    <span class="pi-disc">${won ? crown : ''}${esc([...(self ? 'S' : s.players.find((a) => a.id === p.id)?.name || '?')][0].toLocaleUpperCase('tr-TR'))}</span>
    <span class="pi-nick">${label}</span>${stats(p.tally, p.collected)}
    ${collecting && !won && t.phase === 'turn' ? `<small class="pi-previous">${t.last.bonus ? '✦' : ''}${stack}+${t.last.taken}</small>` : ''}
  </div>`;
}
function seats(s, list) {
  return list.length
    ? `<div class="pi-row" style="--size:${Math.min(list.length, list.length > 6 ? 4 : 3)}">${list.map((p) => place(s, p)).join('')}</div>`
    : '';
}
function hand(s) {
  const t = s.round.pisti;
  const active = t.turn === s.self.id;
  return `<div class="pi-hand" data-pi-hand aria-label="Elindeki kartlar">
    ${t.hand
      .map((c, i) => {
        const angle = (i - (t.hand.length - 1) / 2) * 5;
        const match = t.top != null && rank(t.top) === rank(c);
        const win = match && t.pileSize === 1;
        const takes = t.top != null && (match || rank(c) === 10);
        const label = win ? 'Pişti' : takes ? 'Topla' : '';
        return `<button type="button" class="pi-pick ${active && takes ? 'pi-match' : ''} ${active && win ? 'pi-chance' : ''}"
        data-action="table-move" data-value="${t.seq}:${c}" data-pi-card="${c}" style="--bend:${angle}deg;--lift:${Math.abs(angle) * 1.05}px"
        aria-label="${caption(c)}${active && label ? ', ' + label : ''}" ${active ? '' : 'disabled'}>
        ${active && takes ? `<span class="pi-tip">${win ? '✦ PİŞTİ' : stack + ' Al'}</span>` : ''}${card(c)}
      </button>`;
      })
      .join('')}
  </div>`;
}
function shower() {
  return `<div class="pi-stars" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i style="--a:${i * 18}deg;--i:${i % 4}">✦</i>`).join('')}</div>`;
}
function pile(t) {
  const { last, phase } = t;
  const moving = phase !== 'turn';
  const size = moving ? last.prevCount : t.pileSize;
  const top = moving ? last.prevTop : t.top;
  const incoming = moving && last.card != null;
  const turns = Array.from({ length: Math.min(3, Math.max(0, size - 1)) }, (_, i) =>
    card(null, 'pi-under', `--tilt:${[-9, 8, -3][i]}deg`),
  ).join('');
  return `<div class="pi-pool ${incoming && last.taken ? 'pi-pair' : ''}">
    ${turns}${top != null ? card(top, 'pi-top') : ''}${incoming ? card(last.card, 'pi-coming') : ''}
    ${top == null && !incoming ? '<i class="pi-empty">♠</i>' : ''}
  </div>`;
}
function prize(s) {
  const t = s.round.pisti;
  const { id, taken, gain, bonus } = t.last;
  const label = bonus === 20 ? 'ÇİFT PİŞTİ!' : bonus ? 'PİŞTİ!' : t.phase === 'sweep' ? 'Son kartlar' : '';
  return `${bonus ? shower() : ''}<div class="pi-reward" role="status" data-pi-recipient="${esc(id)}">
      ${label ? `<div class="pi-banner" data-pi-bonus="${bonus}">${label}${bonus ? ` <b>+${bonus}</b>` : ''}</div>` : ''}
      <div class="pi-award"><strong>${s.self?.id === id ? 'Sen' : name(s, id)}</strong><span>${stack} +${taken}</span>
      ${gain ? `<b>★ +${gain}</b>` : ''}</div>
    </div>`;
}
function winner(s) {
  const t = s.round.pisti;
  const players = t.seats.filter((p) => t.winners.includes(p.id));
  const amount = players[0]?.tally;
  return `<div class="pi-victory" data-pi-winner role="status">
    ${amount ? crown : ''}
    <strong>${players.map((p) => name(s, p.id)).join(' · ') || 'Puan yok'}</strong>
    ${amount ? `<b>★ ${amount}</b>` : ''}
    ${t.majority ? `<small>${stack} ${t.seats.find((p) => p.id === t.majority).collected} · ${name(s, t.majority)} <b>+3</b></small>` : ''}
  </div>`;
}
function table(s, isPlayer) {
  const t = s.round.pisti;
  const taking = ['take', 'sweep'].includes(t.phase);
  const myTurn = isPlayer && t.turn === s.self.id;
  const other = t.seats.filter((p) => p.id !== s.self?.id);
  const split = isPlayer ? other.length : Math.ceil(other.length / 2);
  const bottom = isPlayer ? t.seats.filter((p) => p.id === s.self.id) : other.slice(split);
  const count = t.phase === 'turn' ? t.pileSize : t.last?.taken || t.pileSize;
  const turn = t.turn && (myTurn ? 'Senin sıran' : name(s, t.turn));
  const header = isPlayer ? '<h1 id="player-heading" tabindex="-1" class="sr-only">Pişti masası</h1>' : '';
  return (
    header +
    `<section class="pi-table ${isPlayer ? 'pi-mobile' : 'pi-wide'} ${t.seats.length >= 6 ? 'pi-crowd' : ''} ${taking ? 'pi-taking' : ''} ${taking && t.last.bonus ? 'pi-special' : ''}" data-pi-phase="${t.phase}">
    <div class="pi-felt">
      <button class="pi-mute" type="button" aria-label="Kart sesleri" aria-pressed="${audible}" data-pi-sound>${soundIcon}</button>
      ${seats(s, other.slice(0, split))}
      <div class="pi-center">
        <div class="pi-etch"></div>
        ${
          t.phase === 'finish'
            ? winner(s)
            : `
          <div class="pi-deck" aria-label="Destede ${t.stock} kart">${t.stock ? card(null) : ''}<b>${t.stock}</b></div>
          ${pile(t)}
          <div class="pi-middle" aria-label="Ortada ${count} kart">${stack}<b>${count}</b></div>
          ${taking ? prize(s) : ''}
          ${turn ? `<div class="pi-turn ${myTurn ? 'pi-mine' : ''}" role="status"><i>✦</i> ${turn} <i>✦</i></div>` : ''}
        `
        }
      </div>
      ${seats(s, bottom)}
    </div>
    ${isPlayer && t.phase !== 'finish' ? hand(s) : ''}
  </section>`
  );
}
export const hostView = (s) => table(s, false);
export const phoneView = (s) => table(s, true);
export const resultView = (s) => winner(s);

export function liveScore(s) {
  const t = s.round.pisti;
  const awarding = t.phase === 'take' || t.phase === 'sweep';
  return `<h2>El puanı</h2><ol class="pi-race">${[...t.seats]
    .sort((a, b) => b.tally - a.tally || b.collected - a.collected)
    .map((p) => {
      const collecting = awarding && t.last.id === p.id;
      return `<li class="${collecting || t.winners.includes(p.id) ? 'pi-leading' : ''}">
      <span>${t.turn === p.id ? '➜ ' : ''}${name(s, p.id)}</span>${stats(p.tally, p.collected)}
    </li>`;
    })
    .join('')}</ol>`;
}

// Animate in board coordinates so a trick actually arrives at the winner's seat.
let playedFrom;
function motion(table, s) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t = s.round.pisti;
  const last = t.last;
  if (!last || !['play', 'take', 'sweep'].includes(t.phase)) return;
  const cards = [...table.querySelectorAll('.pi-pool .pi-card')];
  const dest = table.querySelector(`[data-pi-seat="${t.seats.findIndex((p) => p.id === last.id)}"]`);
  if (!dest) return;
  const distance = (from, to) => ({
    x: to.left + to.width / 2 - from.left - from.width / 2,
    y: to.top + to.height / 2 - from.top - from.height / 2,
  });
  const seat = dest.getBoundingClientRect();
  const elapsed = s.duration - s.remaining;
  const incoming = table.querySelector('.pi-coming');
  const tweens = [];
  let impact;
  const fly = (node, frames, duration, delay = 0, easing = 'cubic-bezier(.22,.67,.23,1)') => {
    const anim = node.animate(frames, { duration, delay, easing, fill: 'both' });
    anim.currentTime = elapsed;
    tweens.push(anim);
  };
  if (incoming) {
    const origin =
      last.id === s.self?.id && !last.auto && playedFrom?.card === last.card && playedFrom.seq === t.seq - 1
        ? playedFrom.box
        : seat;
    playedFrom = undefined;
    const { x, y } = distance(incoming.getBoundingClientRect(), origin);
    const angle = last.taken ? 9 : 2;
    fly(
      incoming,
      [
        { transform: `translate(${x}px,${y}px) rotate(-25deg) scale(.38)`, opacity: 0.25 },
        { transform: `translate(0,0) rotate(${angle}deg) scale(1.08)`, opacity: 1, offset: 0.76 },
        { transform: `rotate(${angle}deg)`, opacity: 1 },
      ],
      380,
    );
  }
  if (last.taken) {
    const start = s.duration - 1130;
    // The incoming motion and the capture motion use separate elements.
    const pool = table.querySelector('.pi-pool');
    const { x, y } = distance(pool.getBoundingClientRect(), seat);
    fly(
      pool,
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${x * 0.25}px,${y * 0.06}px) rotate(-9deg) scale(.86)`, offset: 0.24 },
        { transform: `translate(${x}px,${y}px) rotate(12deg) scale(.2)`, opacity: 1, offset: 0.91 },
        { transform: `translate(${x}px,${y}px) scale(.08)`, opacity: 0 },
      ],
      780,
      start,
      'cubic-bezier(.42,0,.53,1)',
    );
    fly(pool, [{ zIndex: 2 }, { zIndex: 6 }], 1, start);
    const player = t.seats.find((p) => p.id === last.id);
    const score = dest.querySelector('.pi-score');
    if (elapsed < start + 655) {
      score.outerHTML = stats(player.tally - last.gain, player.collected - last.taken);
      impact = setTimeout(
        () => {
          dest.querySelector('.pi-score').outerHTML = stats(player.tally, player.collected);
        },
        start + 655 - elapsed,
      );
    }
    for (const c of cards) {
      if (c === incoming) continue;
      fly(c, [{ translate: '0 0' }, { translate: last.card != null ? '32% 0' : '0 0' }], 340, start);
    }
    fly(
      dest,
      [{ scale: '1' }, { scale: '1.12', filter: 'brightness(1.5)', offset: 0.42 }, { scale: '1' }],
      470,
      start + 560,
    );
  }
  return () => {
    clearTimeout(impact);
    tweens.forEach((a) => a.cancel());
  };
}

let audio;
let audible = true;
export function unlock() {
  if (!audible || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
  } catch {}
}
function chime(t) {
  if (!audible || audio?.state !== 'running') return;
  const notes =
    t.phase === 'finish'
      ? [392, 523, 659, 784, 1046]
      : t.last?.bonus
        ? [523, 659, 784, 1046]
        : t.phase === 'take' || t.phase === 'sweep'
          ? [440, 660]
          : [160];
  notes.forEach((pitch, i) => {
    const start = audio.currentTime + 0.075 * i + (notes.length > 1 ? 0.24 : 0);
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.type = notes.length > 1 ? 'sine' : 'triangle';
    osc.frequency.value = pitch;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.085, start + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (notes.length > 1 ? 0.42 : 0.08));
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.5);
  });
}

export function mount(root, s) {
  const table = root.querySelector('.pi-table');
  if (!table) return;
  const t = s.round.pisti;
  const mute = table.querySelector('[data-pi-sound]');
  mute.onclick = () => {
    audible = !audible;
    mute.setAttribute('aria-pressed', String(audible));
    if (audible) {
      unlock();
      chime({ phase: 'play' });
    }
  };
  table.addEventListener('pointerdown', unlock, { once: true });
  table.querySelectorAll('[data-pi-card]').forEach((b) =>
    b.addEventListener('click', () => {
      unlock();
      playedFrom = { card: Number(b.dataset.piCard), seq: t.seq, box: b.getBoundingClientRect() };
    }),
  );
  if (t.phase !== 'turn' && s.duration - s.remaining < 480) {
    chime(t);
    if (
      audible &&
      t.phase === 'take' &&
      t.last.bonus &&
      s.self?.id === t.last.id &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      navigator.vibrate?.([35, 55, 65]);
  }
  return motion(table, s);
}
export function sync() {} // Connection updates must not restart an in-progress capture.
