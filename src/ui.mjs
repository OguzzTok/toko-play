import { GAMES, GROUPS, SYMBOLS } from './catalog.mjs?v=5';
import { gameMark } from './logos.mjs?v=5';

const ICONS = {
  search: '<circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.6 15.6 4.5 4.5"/>',
  chevron: '<path d="m6 15 6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M11 18h2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 21h8m-4-5v5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 2a4 4 0 0 1 3 4v3"/>',
  clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7.5V12l3 2"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0c-.7.6-1 1.4-1 3H9c0-1.6-.3-2.4-1-3Z"/>',
  masks: '<path d="M3.5 5 13 2.8l1.2 5.3c.7 3.2-1 6.1-3.5 6.7-2.6.6-5.3-1.3-6-4.5L3.5 5Zm12 4L21 11l-1.9 5.1c-1.2 3-4 4.4-6.3 3.6a4.6 4.6 0 0 1-2.6-2.6M7 8.5l.1.1m3.4-1 .1.1m-2 3.6c.8.2 1.6 0 2.2-.5m3.3 5.9c.8-.3 1.7 0 2.3.6"/>',
  target: '<circle cx="11.5" cy="12.5" r="8.5"/><circle cx="11.5" cy="12.5" r="4.5"/><path d="m11.5 12.5 8-8M17 4.5h2.5V7"/>',
  letters: '<path d="m3 17 4.5-11L12 17m-7.4-3.5h5.8M14 11h6l-6 6h6"/>',
  tiles: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><rect x="14" y="14" width="6.5" height="6.5" rx="1"/>',
  bolt: '<path d="m13 2-8.5 12h6L10 22l9.5-12H13l.5-8Z"/>',
  split: '<path d="M12 20v-7m0 0-6-6m6 6 6-6M5 10V6h4m6 0h4v4"/>',
  link: '<path d="m10 13 4-4m-6 7-1.2 1.2a3.5 3.5 0 0 1-5-5L6 8a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5L15.8 8.2" transform="translate(1.1 0) scale(.9 1)"/>',
  qr: '<path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h3v3h3v3m-6 0v-3m6-6v2m-9 0v-2h3"/>',
  award: '<circle cx="12" cy="8.5" r="5.5"/><path d="m8.5 13-2 8 5.5-2.5 5.5 2.5-2-8"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  undo: '<path d="m8 7-4 4 4 4m-4-4h10a5 5 0 0 1 0 10"/>',
  door: '<path d="M10 4H5v16h5m4-13 5 5-5 5m-5-5h10"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  circle: '<circle cx="12" cy="12" r="6.5"/>',
  diamond: '<path d="m12 4 8 8-8 8-8-8Z"/>',
  triangle: '<path d="m12 4 8 15H4Z"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6 5 19"/>',
  moon: '<path d="M20.5 15.2A8.9 8.9 0 0 1 8.8 3.5 8.9 8.9 0 1 0 20.5 15.2Z"/>',
  pencil: '<path d="M4 20l4-.8L20 7l-3-3L5 16l-1 4ZM14.5 6.5l3 3M5 16l3 3"/>',
  order: '<path d="M8 6h11M8 12h11M8 18h11M4 5v2m-1 5h2m-2 6h2"/>',
  hash: '<path d="m10 3-3 18M17 3l-3 18M4 9h16M3 15h16"/>',
  sum: '<path d="M19 5H6l7 7-7 7h13m-1-14 1 3m-1 11 1-3"/>',
  hand: '<path d="M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.5L4 14a1.5 1.5 0 0 1 2-2l2 2"/>',
  vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v2m3.5 4-1.7-1M8.5 14l1.7-1m-5 7v1m13-1v1"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5a3 3 0 1 0 0 5"/>',
};

const SYMBOL_NAMES = ['Daire', 'Baklava', 'Üçgen', 'Kare'];

export function icon(name, size = 24) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

export function esc(value = '') {
  return String(value).replace(/[&<>"']/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter]);
}

export function gameById(id) {
  return GAMES.find(game => game.id === id);
}

export function brand() {
  return `<a class="brand" href="./" data-action="home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>TOKO <span class="brand-play">PLAY</span></span></a>`;
}

export function gameIcon(game) {
  return `<span class="game-icon game-logo tone-${game.tone}">${gameMark(game.id)}</span>`;
}

export function gameCover(game, lazy = false) {
  return `<img src="./assets/covers/${game.id}.webp" class="cover-image" alt="" width="640" height="400" decoding="async"${lazy ? ' loading="lazy"' : ''}>`;
}

function searchText(value) {
  return value.trim().toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
}

export function gameCards(group, query = '') {
  const term = searchText(query);
  const games = GAMES.filter(game => (group === 'Tümü' || game.group === group) && searchText(`${game.name} ${game.description}`).includes(term));
  if (!games.length) return '<p class="catalog-empty" role="status">Bu aramaya uygun oyun yok.</p>';
  return games.map((game, index) => `
    <button type="button" class="game-card" data-action="detail" data-game="${game.id}">
      <span class="card-picture">${gameCover(game, index >= 8)}</span>
      <span class="poster-copy"><strong>${game.name}</strong><span class="poster-meta">${icon('people', 15)} ${game.min}–12 oyuncu <span class="poster-category">${game.group}</span></span></span>
    </button>`).join('');
}

export function home(group, query = '') {
  return `<div class="site-shell home">
    <section class="hero poster-hero" aria-labelledby="hero-title">
      <img class="hero-illustration" src="./assets/covers/hero.webp" alt="" width="1200" height="620" fetchpriority="high">
      <div class="hero-copy">
        <h1 id="hero-title">Bu gece<br><span>masa bizim.</span></h1>
        <p>Odayı aç, QR kodu paylaş. Arkadaşlarınla kelime anlat, blöf yap ve puan için yarış.</p>
        <div class="hero-actions">
          <button class="button primary" data-action="open-room">${icon('plus', 19)} Oda kur</button>
          <button class="button secondary" data-action="join-page">${icon('phone', 18)} Odaya katıl</button>
        </div>
      </div>
    </section>
    <section class="catalog" id="oyunlar" aria-labelledby="catalog-title">
      <div class="catalog-head">
        <h2 id="catalog-title">Oyun kutusu</h2>
        <label class="catalog-search">${icon('search', 18)}<span class="sr-only">Oyun ara</span><input id="catalog-query" type="search" value="${esc(query)}" placeholder="Oyun ara"></label>
      </div>
      <div class="filters" aria-label="Oyun türü">${GROUPS.map(item => `<button type="button" data-action="filter" data-group="${item}" aria-pressed="${group === item}">${item}</button>`).join('')}</div>
      <div class="game-grid" id="game-grid">${gameCards(group, query)}</div>
    </section>
    <section class="how" id="nasil" aria-labelledby="how-title">
      <h2 id="how-title">Nasıl oynanır?</h2>
      <ol>
        <li>${icon('monitor')}<div><strong>Odayı aç</strong><p>Bilgisayar veya tablet ortak ekran olsun.</p></div></li>
        <li>${icon('qr')}<div><strong>Arkadaşların katılsın</strong><p>Telefon kamerasıyla QR kodu okut ya da oda kodunu gir.</p></div></li>
        <li>${icon('tiles')}<div><strong>Oyunu birlikte seçin</strong><p>Telefonlardan oy verin. Sonuç ekranında herkes hazır olunca sıradaki tur başlar.</p></div></li>
      </ol>
    </section>
    <footer class="site-footer"><span>TOKO PLAY</span><a href="#main">Yukarı dön</a></footer>
  </div>`;
}

export function pattern(values = []) {
  return `<div class="pattern">${values.map((value, index) => `<span class="symbol symbol-${value}" aria-label="${index + 1}. ${SYMBOL_NAMES[value]}" role="img">${icon(SYMBOLS[value], 29)}</span>`).join('')}</div>`;
}

export function symbolButtons() {
  return `<div class="symbol-buttons">${SYMBOLS.map((symbol, index) => `<button type="button" class="symbol symbol-${index}" data-action="symbol" data-value="${index}" aria-label="${SYMBOL_NAMES[index]}">${icon(symbol, 30)}</button>`).join('')}</div>`;
}

export function letters(values = []) {
  return `<div class="letters" aria-label="Harfler: ${values.join(' ')}">${values.map(value => `<span aria-hidden="true">${value.toLocaleUpperCase('tr-TR')}</span>`).join('')}</div>`;
}

export function leaderboard(players, match = false, showBalances = false) {
  const key = match ? 'gameScore' : 'score';
  const showRank = match || players.some(player => player.score > 0);
  let priorScore;
  let rank = 0;
  return `<ol class="leaderboard">${[...players].sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name, 'tr-TR')).map((player, index) => {
    if (priorScore !== player[key]) rank = index + 1;
    priorScore = player[key];
    const balance = showBalances ? `<small class="balance-line">${player.balance.toLocaleString('tr-TR')} kredi${player.ready ? ' · Hazır' : ''}</small>` : '';
    return `<li>${showRank ? `<span class="rank" aria-label="${rank}. sıra">${rank}</span>` : ''}<span class="person-name">${esc(player.name)}${player.online ? '' : ' <small>· Çevrimdışı</small>'}${balance}</span><strong>${player[key]} <small>puan</small></strong></li>`;
  }).join('')}</ol>`;
}

export function outcome(state) {
  if (state.result.note) return `<p class="result-callout">${esc(state.result.note)}</p>`;
  const { rows, correct, counts, pattern: sequence, example } = state.result;
  if (state.game === 'memory') return `<div class="result-callout"><p>Doğru dizi</p>${pattern(sequence)}</div>`;
  if (state.game === 'word') return `<p class="result-callout">En uzun kelime örneği <strong>${esc(example)}</strong></p>`;
  if (['draw','taboo'].includes(state.game)) return `<p class="result-callout">${state.game === 'draw' ? 'Çizilen' : 'Anlatılan'} kelime <strong>${esc(example)}</strong></p>`;
  if (state.game === 'sort') return `<div class="result-callout"><p>Doğru sıra</p><ol class="correct-order">${correct.map(index => `<li>${esc(state.round.options[index])}</li>`).join('')}</ol></div>`;
  if (state.game === 'sum') return `<p class="result-callout">Hedef toplam <strong>${state.round.target}</strong></p>`;
  if (state.game === 'timer') return `<p class="result-callout">Hedef süre <strong>${state.round.target} saniye</strong></p>`;
  if (state.game === 'vault') return `<p class="result-callout">${state.result.requested} pay istendi. Kasa sınırı <strong>${state.round.target}</strong>. ${state.result.requested > state.round.target ? 'Sınır aşıldı.' : 'Kasa paylaştırıldı.'}</p>`;
  if (state.game === 'odd') return `<p class="result-callout">Farklı simge <strong>${Math.floor(correct / 4) + 1}. sıra, ${correct % 4 + 1}. sütun</strong></p>`;
  if (['reaction', 'run', 'maze'].includes(state.game)) {
    const quickest = rows.filter(row => Number.isFinite(row.value)).sort((left, right) => left.value - right.value)[0];
    return `<p class="result-callout">${quickest ? `En kısa süre <strong>${quickest.value} ms</strong>` : 'Bu turda süre kaydedilmedi.'}</p>`;
  }
  if (state.game === 'closest') return `<p class="result-callout">Doğru cevap <strong>${new Intl.NumberFormat('tr-TR').format(correct)} ${esc(state.round.unit)}</strong></p>`;
  if (state.game === 'bluff') {
    const catches = state.round.baitOwners.flatMap((owners, index) => {
      if (!owners.length || !counts[index]) return [];
      const names = owners.map(id => state.players.find(player => player.id === id)?.name).filter(Boolean);
      return `<li><span>${esc(state.round.options[index])} <small>· ${esc(names.join(', '))}</small></span><strong>${counts[index]} oy</strong></li>`;
    });
    return `<p class="result-callout">Doğru cevap <strong>${esc(state.round.options[correct])}</strong></p>${catches.length ? `<ul class="vote-result" aria-label="İnanılan blöfler">${catches.join('')}</ul>` : ''}`;
  }
  if (['quiz','impostor'].includes(state.game)) {
    return `<p class="result-callout">${state.game === 'impostor' ? 'Yalan olan cümle' : 'Doğru cevap'} <strong>${esc(state.round.options[correct])}</strong></p>`;
  }
  return `<ul class="vote-result">${state.round.options.map((option, index) => `<li><span>${esc(option)}</span><strong>${counts[index]} oy</strong></li>`).join('')}</ul>`;
}

export function resultRows(state) {
  const rows = state.result.rows;
  return `<ul class="result-rows">${rows.map(row => {
    let answer = '';
    if (row.early) answer = 'Erken dokundu';
    else if (row.value === undefined) answer = row.id === state.round.lead ? (state.game === 'draw' ? 'Çizer' : 'Anlatıcı') : state.game === 'bluff' && row.base ? 'Blöfüne inanıldı' : 'Cevap yok';
    else if (state.game === 'memory') answer = row.points ? 'Dizi doğru' : 'Dizi farklı';
    else if (['reaction', 'run', 'timer'].includes(state.game)) answer = `${row.value} ms`;
    else if (state.game === 'maze') answer = `${(row.value / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn içinde çıktı`;
    else if (state.game === 'odd') answer = row.value.index === state.result.correct ? `${row.value.time} ms` : 'Farklı simgeyi bulamadı';
    else if (state.game === 'sum') answer = row.value.map(index => state.round.grid[index]).join(' + ');
    else if (state.game === 'sort') answer = `${row.base / 25} öğe doğru yerde`;
    else if (state.game === 'closest') answer = new Intl.NumberFormat('tr-TR').format(row.value);
    else if (['draw','taboo'].includes(state.game)) answer = `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(row.ms / 1000)} sn içinde bildi`;
    else if (state.game === 'word') answer = row.value;
    else answer = state.round.options[row.value];
    const bonus = [row.bonus ? `+${row.bonus} seri` : '', row.finalBonus ? `+${row.finalBonus} final` : ''].filter(Boolean).join(' · ');
    return `<li><span class="person-name">${esc(row.name)} <small>${esc(answer)}</small></span><span class="row-gain"><strong>+${row.points}</strong>${bonus ? `<small>${bonus}</small>` : ''}</span></li>`;
  }).join('')}</ul>`;
}
