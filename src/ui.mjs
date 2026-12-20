import { filters } from './playbill.mjs';
import { GAMES } from './catalog.mjs';

const ICONS = {
  search: '<circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.6 15.6 4.5 4.5"/>',
  chevron: '<path d="m6 15 6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M11 18h2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 21h8m-4-5v5"/>',
  people:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m2 2a4 4 0 0 1 3 4v3"/>',
  clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7.5V12l3 2"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0c-.7.6-1 1.4-1 3H9c0-1.6-.3-2.4-1-3Z"/>',
  masks:
    '<path d="M3.5 5 13 2.8l1.2 5.3c.7 3.2-1 6.1-3.5 6.7-2.6.6-5.3-1.3-6-4.5L3.5 5Zm12 4L21 11l-1.9 5.1c-1.2 3-4 4.4-6.3 3.6a4.6 4.6 0 0 1-2.6-2.6M7 8.5l.1.1m3.4-1 .1.1m-2 3.6c.8.2 1.6 0 2.2-.5m3.3 5.9c.8-.3 1.7 0 2.3.6"/>',
  target:
    '<circle cx="11.5" cy="12.5" r="8.5"/><circle cx="11.5" cy="12.5" r="4.5"/><path d="m11.5 12.5 8-8M17 4.5h2.5V7"/>',
  letters: '<path d="m3 17 4.5-11L12 17m-7.4-3.5h5.8M14 11h6l-6 6h6"/>',
  tiles:
    '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><rect x="14" y="14" width="6.5" height="6.5" rx="1"/>',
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
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12v4m0-8h.01"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5a3 3 0 1 0 0 5"/>',
};

export function icon(name, size = 24) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

export function esc(value = '') {
  return String(value).replace(
    /[&<>"']/g,
    (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter],
  );
}

export function gameById(id) {
  return GAMES.find((game) => game.id === id);
}

export function brand() {
  return `<a class="brand" href="./" data-action="home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>TOKO <span class="brand-play">PLAY</span></span></a>`;
}

export function gameCover(game) {
  return `<span aria-hidden="true" class="cover-image poster-${game.id}"></span>`;
}

export function gameCards() {
  const games = GAMES;
  return games
    .map(
      (game) => `
    <button type="button" class="game-card" data-action="detail" data-game="${game.id}" aria-haspopup="dialog">
      <span class="card-picture">${gameCover(game)}</span>
      <span class="poster-copy"><strong>${game.name}</strong>
        <span class="poster-meta">${game.team ? 'Takım' : icon('people', 16)} ${game.min}+</span>
        <span class="sr-only">Nasıl oynanır?</span></span>
    </button>`,
    )
    .join('');
}

export function home() {
  return `<div class="site-shell home">
    <section class="hero poster-hero" aria-labelledby="hero-title">
      <img class="hero-illustration" src="./assets/covers/toko.webp" alt="" width="1536" height="1024" fetchpriority="high">
      <div class="hero-copy">
        <div class="bill">2–12 OYUNCU <i>✦</i> ${GAMES.length} OYUN</div>
        <h1 id="hero-title">Bu gece<br><span>masa bizim.</span></h1>
        <p>Tek ekran, herkesin elinde bir telefon.</p>
        <div class="hero-actions">
          <button class="button primary" data-action="open-room">${icon('plus', 19)} Oda kur</button>
          <button class="button secondary" data-action="join-page">${icon('phone', 18)} Odaya katıl</button>
        </div>
      </div>
    </section>
    <section class="catalog" id="oyunlar" aria-labelledby="catalog-title">
      <div class="catalog-head">
        <h2 id="catalog-title">Oyunlar</h2>${filters()}
      </div>
      <div class="game-grid" id="game-grid">${gameCards()}</div>
    </section>
    <section class="how" id="nasil" aria-labelledby="how-title">
      <h2 id="how-title">Nasıl oynanır?</h2>
      <ol>
        <li>${icon('monitor')}<div><strong>Odayı aç</strong><p>Bilgisayar veya tablet ortak ekran olsun.</p></div></li>
        <li>${icon('qr')}<div><strong>Arkadaşların katılsın</strong><p>Telefon kamerasıyla QR kodu okut ya da oda kodunu gir.</p></div></li>
        <li>${icon('tiles')}<div><strong>Oyunu birlikte seçin</strong><p>Telefonlardan oy verin. Herkes hazır olduğunda veya süre dolunca yeni tur başlar.</p></div></li>
      </ol>
    </section>
    <footer class="site-footer"><span>TOKO PLAY</span><a href="#main">Yukarı dön</a></footer>
  </div>`;
}

export function leaderboard(players, match = false, skip = 0) {
  const key = match ? 'gameScore' : 'score';
  const showRank = match || players.some((player) => player.score > 0);
  let priorScore;
  let rank = 0;
  return `<ol class="leaderboard">${[...players]
    .sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name, 'tr-TR'))
    .map((player, index) => {
      if (priorScore !== player[key]) rank = index + 1;
      priorScore = player[key];
      if (index < skip) return '';
      return `<li>${showRank ? `<span class="rank" aria-label="${rank}. sıra">${rank}</span>` : ''}<span class="person-name">${esc(player.name)}${player.online ? '' : ' <small>· Çevrimdışı</small>'}</span><strong>${player[key]} <small>puan</small></strong></li>`;
    })
    .join('')}</ol>`;
}

export function resultRows({ result }) {
  return `<ol class="result-rows">${result.rows
    .map(
      (row) => `<li><span class="person-name">${esc(row.name)}
    ${row.rankChange > 0 ? `<small>↑ ${row.rankChange}</small>` : ''}</span>
    <span class="row-gain"><strong>+${row.points}</strong></span></li>`,
    )
    .join('')}</ol>`;
}
