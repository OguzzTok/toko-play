import { esc, icon } from '../../ui.mjs';

const name = (s, id) => esc(s.players.find((p) => p.id === id)?.name);
const colors = [
  '#d44829',
  '#17887a',
  '#bc432b',
  '#2e82a4',
  '#884689',
  '#e39439',
  '#2d7e96',
  '#8d4c8e',
  '#13856c',
  '#c94025',
  '#e09124',
  '#31877d',
];

// Half masks, mirrored down the central enamel ridge.
const shapes = [
  'M60 29Q51 18 37 21L10 5L16 33Q9 60 36 63Q51 62 60 74',
  'M60 30C47 10 23 15 8 8Q9 22 23 30L6 26Q9 41 23 44L12 48Q18 62 38 60Q52 58 60 73',
  'M60 24Q43 31 20 9L21 27C-1 51 34 77 54 56L60 76',
  'M60 30L50 15L39 23L5 10Q13 27 8 41Q21 38 24 56Q47 54 60 72',
  'M60 18Q49 4 38 28C29 8 9 18 16 32C-4 41 23 57 30 58Q51 57 60 71',
  'M60 32Q58 17 40 23C8 -25 12 18 24 33C10 64 52 58 60 72',
];

function face(index) {
  const shape = shapes[index % shapes.length];
  const gold = '#f3b753';
  const half = `<path d="${shape}" fill="currentColor" stroke="#ffe7a7" stroke-width="1.6"/>
    <path d="M60 36Q42 19 21 30Q39 25 55 41L60 60" fill="${gold}"/>
    <path d="M23 33Q44 30 53 47Q33 59 23 33Z" fill="#111d28"/>
    <path d="M27 36Q41 35 49 46Q36 52 27 36Z" fill="#fff2cd"/>
    <path d="M40 37Q35 41 39 48Q44 44 40 37" fill="#131422"/>
    <path d="M30 52Q47 60 54 48Q41 55 30 52M58 46L45 16L59 28" fill="${gold}"/>
    <path d="M36 26L26 21L29 26Z" fill="#ffedc7"/>
    <circle cx="27" cy="49" r="1.5" fill="#ffedc7"/>`;
  return `<svg class="mk-face" viewBox="0 0 120 80" aria-hidden="true" style="color:${colors[index]}">
    <path d="M10 42Q26 41 29 50L45 49L60 61L75 49L90 50Q95 40 110 42L96 54L105 71L80 62L60 76L40 62L15 71L24 54Z" fill="#101e2b"/>
    ${half}<g transform="translate(120 0) scale(-1 1)">${half}</g>
    <path fill="${gold}" stroke="#ffe7a7" stroke-width="1.6" d="M60 9L69 26L60 47L51 26Z"/>
    <path fill="#142336" d="M60 18L64 27L60 35L56 27Z"/>
    <path fill="#33233a" d="M54 57L66 57L60 64Z"/>
    ${index > 5 ? '<path d="M38 17L31 3L51 14L60 1L69 14L89 3L82 17L72 13L60 18L48 13Z" fill="#ffd38b"/>' : ''}
  </svg>`;
}

function counter(m) {
  return `<span class="mk-counter"><b data-mask-count>${m.count}</b> / ${m.seats.length} ${m.phase === 'clue' ? 'ipucu' : 'oy'}</span>`;
}
function writing(s) {
  const m = s.round.mask;
  const index = m.seats.findIndex((p) => p.id === s.self.id);
  return `<div class="mk-private">
    <div class="mk-emblem">${face(index)}</div>
    ${
      m.submitted
        ? `<h1 id="player-heading" tabindex="-1">Mühürlendi!</h1>
      <div class="mk-note">${esc(m.mine)}</div>`
        : `<h1 id="player-heading" tabindex="-1" class="sr-only">Gizli kelimen</h1>
       <button type="button" data-mask-word aria-label="Kelimeyi gizle"><span>${esc(m.word)}</span>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="mk-slash" d="M2 2L22 22"/></svg>
       </button>
       <form class="mk-slip">
         <label for="mk-clue">Tek kelimeyle anlat</label>
         <input id="mk-clue" data-mask-clue name="clue" required maxlength="18" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="İpucun" enterkeyhint="send">
         <button class="mk-seal" data-mask-send type="submit">Mühürle ${icon('pencil', 18)}</button>
       </form>`
    }
    ${counter(m)}
  </div>`;
}

function gallery(s) {
  const m = s.round.mask;
  const writing = m.phase === 'clue';
  const reveal = m.phase === 'reveal';
  const columns = m.seats.length === 3 || m.seats.length === 6 || m.seats.length === 9 ? 3 : 4;
  return `<div class="mk-gallery ${m.seats.length > 6 ? 'mk-crowd' : ''}" style="--mk-columns:${columns}">
    ${m.seats
      .map((p, i) => {
        const me = p.id === s.self?.id;
        const myVote = reveal && s.self?.id !== m.spy && p.voters.includes(s.self?.id);
        const active = !me && s.self && !m.submitted && m.phase === 'vote';
        const tag = active ? 'button' : 'div';
        const attrs = active ? `type="button" data-mask-pick="${esc(p.id)}" aria-pressed="false"` : '';
        return `<${tag} class="mk-guest${me ? ' mk-self' : ''}${m.vote === p.id ? ' mk-picked' : ''}${reveal && m.spy === p.id ? ' mk-found' : ''}" ${attrs} style="--mk-n:${i}">
        <span class="mk-portrait">${face(i)}
          ${writing ? `<i data-mask-check="${i}" ${p.ready ? '' : 'hidden'}>${icon('check', 20)}</i>` : ''}
          ${reveal ? `<i aria-label="${p.voters.length} oy">${p.voters.length}</i>` : ''}
          ${myVote ? `<span class="mk-my-vote ${p.id === m.spy ? 'mk-hit' : ''}" aria-label="${p.id === m.spy ? 'Doğru oy' : 'Yanlış oy'}">${icon(p.id === m.spy ? 'check' : 'x', 18)}</span>` : ''}
          ${!writing && !reveal ? `<i>${icon('check', 18)}</i>` : ''}
        </span>
        <span class="mk-name">${me ? 'Sen' : name(s, p.id)}</span>
        ${writing ? '' : `<strong>${esc(p.clue || '—')}</strong>`}
      </${tag}>`;
      })
      .join('')}
  </div>`;
}

function reveal(s) {
  const m = s.round.mask;
  const spy = m.seats.findIndex((p) => p.id === m.spy);
  const me = m.spy === s.self?.id;
  const escaped = me ? 'Kaçtın!' : 'Kaçtı!';
  const verdict = m.caught
    ? me
      ? 'Yakalandın!'
      : 'Yakalandı!'
    : !m.count
      ? 'Oy çıkmadı'
      : m.suspect === null
        ? 'Eşitlik! ' + escaped
        : escaped;
  return `<div class="mk-stage mk-finale" data-mask-reveal>
    <div class="mk-reveal">
      <div class="mk-emblem">${face(spy)}</div>
      <div class="mk-verdict"><span>${verdict}</span><strong>${name(s, m.spy)}</strong></div>
    </div>
    <div class="mk-truth">
      <div>Maskeli<strong>${esc(m.odd)}</strong></div><span aria-hidden="true">✦</span>
      <div>Masa<strong>${esc(m.common)}</strong></div>
    </div>
    ${gallery(s)}
  </div>`;
}

function board(s) {
  const m = s.round.mask;
  if (m.phase === 'reveal') return reveal(s);
  const voting = m.phase === 'vote';
  return `<div class="mk-stage">
    ${voting ? `<div class="mk-advice">Masada tartışın · Gizli oy verin</div>` : ''}
    ${gallery(s)}
    <div class="mk-actions">${counter(m)}
      ${s.self ? (m.submitted ? `<strong>${icon('check', 20)} Mühürlendi</strong>` : '<button class="mk-seal" type="button" disabled data-mask-vote>Oy ver</button>') : ''}
    </div>
  </div>`;
}
export const hostView = board;
export function phoneView(s) {
  const m = s.round.mask;
  if (m.phase === 'clue') return writing(s);
  return `<h1 id="player-heading" class="mk-prompt${m.phase === 'reveal' ? ' sr-only' : ''}" tabindex="-1">${esc(s.round.prompt)}</h1>${board(s)}`;
}

export function resultView(s) {
  const m = s.round.mask;
  return `<div class="mk-result">${face(m.seats.findIndex((p) => p.id === m.spy))}<strong>${name(s, m.spy)}</strong>
  <span>${m.caught ? 'Yakalandı!' : m.count ? 'Kaçtı!' : 'Oy çıkmadı'}</span></div>`;
}

export function sync(root, s) {
  const m = s.round.mask;
  const count = root.querySelector('[data-mask-count]');
  if (count) count.textContent = m.count;
  root.querySelectorAll('[data-mask-check]').forEach((node, i) => (node.hidden = !m.seats[i].ready));
}

export function mount(root, s, send) {
  const m = s.round.mask;
  if (m.phase === 'reveal') {
    const stage = root.querySelector('[data-mask-reveal]');
    if (stage) stage.style.setProperty('--mk-elapsed', s.duration - s.remaining + 'ms');
    return;
  }
  const form = root.querySelector('.mk-slip');
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      send({ phase: 'clue', clue: form.elements.clue.value });
    };
    const word = root.querySelector('[data-mask-word]');
    word.onclick = () => {
      const hidden = word.classList.toggle('mk-hidden');
      word.setAttribute('aria-label', hidden ? 'Kelimeyi göster' : 'Kelimeyi gizle');
      word.querySelector('span').textContent = hidden ? '•••••' : m.word;
    };
  }
  const vote = root.querySelector('[data-mask-vote]');
  if (vote) {
    const options = root.querySelectorAll('[data-mask-pick]');
    let target;
    for (const btn of options)
      btn.onclick = () => {
        target = btn.dataset.maskPick;
        for (const other of options) other.setAttribute('aria-pressed', String(btn === other));
        vote.disabled = false;
      };
    vote.onclick = () => send({ phase: 'vote', target });
  }
}
