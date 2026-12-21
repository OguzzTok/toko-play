import { esc, icon } from '../../ui.mjs';

const tones = ['#ca3f26', '#26705e', '#644c93', '#225f97'];
const name = (s, id) => esc(s.players.find((p) => p.id === id)?.name || 'Toko');
const path = (line) => `M${line.join(' ')}`;
function sketch(lines = [], { fake = -1, label = false } = {}) {
  return `<svg class="ink-sheet" viewBox="0 0 100 80" aria-label="Eskiz">
    <g data-ink-lines>${lines.map((line, i) => `<path d="${path(line)}" stroke="${label ? tones[i] : i === fake ? '#d7331e' : '#173247'}" />`).join('')}</g>
  </svg>`;
}
function gallery(s, short = false) {
  const entries = s.round.ink.gallery;
  const drawings = s.self
    ? entries.filter((d) => d.solver === s.self.id || (!short && [d.artist, d.forger].includes(s.self.id)))
    : entries;
  return `<div class="ink-gallery">${drawings
    .map(
      (d) => `<figure>
    <div>${sketch(d.lines, { fake: d.fake })}<strong>${esc(d.word)}</strong></div>
    <figcaption>${name(s, d.artist)} <b>+ ${name(s, d.forger)}</b></figcaption>
    <small>${name(s, d.solver)} · ${esc(d.answer?.guess || '—')} ${d.answer?.guess === d.word ? '✓' : '×'} · ${icon('pencil', 13)} ${d.answer?.line === d.fake ? '✓' : '×'}</small>
  </figure>`,
    )
    .join('')}</div>`;
}
const counter = (i) => `<span class="ink-count"><b data-ink-count>${i.count}</b> / ${i.total}</span>`;
const sheetCover = () => '<div class="ink-pen"><span>✎</span></div>';
export function hostView(s) {
  const i = s.round.ink;
  if (i.gallery) return gallery(s);
  return `<div class="ink-easel">${sheetCover()}${counter(i)}
    <div class="ink-stubs">${Array.from({ length: i.total }, (_, j) => `<i class="${j < i.count ? 'sent' : ''}">✓</i>`).join('')}</div></div>`;
}
export function phoneView(s) {
  const i = s.round.ink;
  const heading = (title) => `<h1 id="player-heading" tabindex="-1">${title}</h1>`;
  if (i.gallery) return `<div class="ink-desk">${heading('Kırmızı çizgi kaçaktı')}${gallery(s)}</div>`;
  if (i.ready)
    return `<div class="ink-desk ink-easel">${sheetCover()}${heading('Teslim edildi')}${counter(i)}</div>`;
  if (i.phase === 'solve')
    return `<div class="ink-desk ink-solve">
    ${heading('Ne çizdi?')}${sketch(i.lines, { label: true })}
    <div class="ink-options">${i.options.map((w) => `<button data-ink-guess="${esc(w)}" aria-pressed="false">${esc(w)}</button>`).join('')}</div>
    <h2>Kaçak çizgi hangisi?</h2>
    <div class="ink-options">${i.lines.map((line, n) => `<button data-ink-line="${n}" aria-pressed="false" aria-label="${n + 1}. çizgi" style="--tone:${tones[n]}">${sketch([line], { fake: -1 })}</button>`).join('')}</div>
    <button class="ink-submit" disabled data-ink-send>Seçimi gönder</button>
  </div>`;
  const limit = i.phase === 'draw' ? 3 : 1;
  return `<div class="ink-desk">
    <strong>${limit === 3 ? 'Üç çizgiyle anlat' : 'Resmi boz, çaktırma'}</strong>
    ${heading(esc(i.word || 'Tek çizgi ekle'))}
    <div class="ink-canvas" data-ink-phase="${i.phase}">${sketch(i.lines)}</div>
    <div class="ink-tools"><button data-ink-undo aria-label="Son çizgiyi sil">${icon('undo', 25)}</button>
    <div data-ink-quota>${Array.from({ length: limit }, () => icon('pencil', 22)).join('')}</div>
    <button class="ink-submit" disabled data-ink-send>Gönder</button></div>
  </div>`;
}
export function resultView(s) {
  return s.self
    ? gallery(s, true)
    : `<div class="ink-summary">${s.round.ink.gallery.filter((d) => d.answer?.line === d.fake).length} kaçak çizgi bulundu</div>`;
}
export function sync(root, s) {
  const { count } = s.round.ink;
  const meter = root.querySelector('[data-ink-count]');
  if (meter) meter.textContent = count;
  root.querySelectorAll('.ink-stubs i').forEach((el, i) => el.classList.toggle('sent', i < count));
}

function detective(root, send) {
  const submit = root.querySelector('[data-ink-send]');
  const answer = { phase: 'solve' };
  function choose(key, selector, read) {
    const buttons = root.querySelectorAll(selector);
    buttons.forEach(
      (button) =>
        (button.onclick = () => {
          for (const peer of buttons) peer.setAttribute('aria-pressed', String(peer === button));
          answer[key] = read(button);
          submit.disabled = !(answer.guess && answer.line != null);
        }),
    );
  }
  choose('guess', '[data-ink-guess]', (b) => b.dataset.inkGuess);
  choose('line', '[data-ink-line]', (b) => Number(b.dataset.inkLine));
  submit.onclick = () => send({ ...answer });
}

export function mount(root, s, send) {
  const submit = root.querySelector('[data-ink-send]');
  if (!submit) return;
  const { phase } = s.round.ink;
  if (phase === 'solve') return detective(root, send);
  const canvas = root.querySelector('.ink-canvas svg');
  const group = canvas.querySelector('g');
  const undo = root.querySelector('[data-ink-undo]');
  const limit = phase === 'draw' ? 3 : 1;
  const lines = [];
  let active;
  function update() {
    submit.disabled = !!active || !lines.length;
    undo.disabled = !!active || !lines.length;
    root
      .querySelectorAll('[data-ink-quota] svg')
      .forEach((node, i) => node.classList.toggle('spent', i < lines.length));
    canvas.classList.toggle('full', lines.length >= limit && !active);
  }
  function trace(e) {
    if (!active || active.pointer !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    const project = (d, len, max) => Math.max(0, Math.min(max, Math.round((d / len) * max)));
    const x = project(e.clientX - rect.left, rect.width, 100);
    const y = project(e.clientY - rect.top, rect.height, 80);
    const points = active.line;
    if (points.length >= 4096) return;
    if (x === points.at(-2) && y === points.at(-1)) return;
    points.push(x, y);
    active.el.setAttribute('d', path(points));
  }
  canvas.onpointerdown = (e) => {
    if (active || lines.length >= limit || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const el = document.createElementNS(canvas.namespaceURI, 'path');
    group.append(el);
    active = { el, line: [], pointer: e.pointerId };
    update();
    trace(e);
  };
  canvas.onpointermove = trace;
  canvas.onlostpointercapture = (e) => {
    if (active?.pointer !== e.pointerId) return;
    const { line, el } = active;
    active = null;
    const n = line.length / 2;
    const sample =
      n <= 60
        ? line
        : Array.from({ length: 60 }, (_, j) => Math.round((j * (n - 1)) / 59) * 2).flatMap((i) => [
            line[i],
            line[i + 1],
          ]);
    if (sample.some((v, i) => Math.abs(v - sample[i % 2]) >= 2)) {
      el.setAttribute('d', path(sample));
      lines.push(sample);
    } else el.remove();
    update();
  };
  undo.onclick = () => {
    if (lines.pop()) group.lastElementChild.remove();
    update();
  };
  submit.onclick = () => send({ phase, lines });
  update();
}
