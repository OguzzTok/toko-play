import { GAMES, GROUPS } from './catalog.mjs';
import { MAX_PLAYERS, MAX_ROUNDS, ROOM_FEE, STARTING_CREDITS, creditBounds, gamePool, minPlayers } from './settings.mjs';
import { esc, gameIcon, icon } from './ui.mjs';

export const MODES = { manual: 'Elle seç', category: 'Kategori seç', random: 'Rastgele' };
export const formatNumber = value => new Intl.NumberFormat('tr-TR').format(value);

export function roundLabel(state) {
  return `Tur ${state.number}${state.total === null ? '' : ` / ${state.total}`}`;
}

export function selectionProblem(settings) {
  if (!gamePool(settings).length) return settings.mode === 'manual' ? 'En az bir oyun seç.' : 'En az bir kategori seç.';
  if (!settings.unlimited && settings.mode === 'manual' && settings.games.length > settings.rounds) {
    return `Seçtiğin oyunlar için tur sayısını en az ${settings.games.length} yap.`;
  }
  return '';
}

export function describePool(settings, pool) {
  if (settings.mode === 'manual') return `${pool.length} oyun · Seçim sırasıyla`;
  if (settings.mode === 'category') return settings.groups.join(', ') || 'Kategori seçilecek';
  return `${pool.length} oyun arasından rastgele`;
}

export function setupPage(settings, busy) {
  const bounds = creditBounds(settings.rounds, settings.unlimited);
  return `<div class="site-shell setup-page">
    <a class="back-link" href="./" data-action="home">${icon('undo', 18)} Ana sayfaya dön</a>
    <h1>Oda kur</h1><p class="intro">Masayı oluştur, sonra QR kodu arkadaşlarınla paylaş.</p>
    <div class="setup-layout">
      <form id="setup-form" class="setup-form">
        <section class="setup-panel" aria-labelledby="table-settings">
          <h2 id="table-settings">Masa düzeni</h2>
          <div class="setup-fields">
            <label>Maksimum oyuncu<select id="room-capacity">${Array.from({ length: MAX_PLAYERS - 1 }, (_, index) => index + 2).map(capacity => `<option value="${capacity}" ${capacity === settings.capacity ? 'selected' : ''}>${capacity} oyuncu</option>`).join('')}</select></label>
            <label id="room-round-field" ${settings.unlimited ? 'hidden' : ''}>Tur sayısı<input id="room-rounds" type="number" min="1" max="${MAX_ROUNDS}" step="1" value="${settings.rounds}" inputmode="numeric" required ${settings.unlimited ? 'disabled' : ''}></label>
          </div>
          <label class="switch-row"><span><strong>Sınırsız mod</strong><small>Moderatör istediği zaman partiyi bitirir.</small></span><input type="checkbox" role="switch" id="room-unlimited" ${settings.unlimited ? 'checked' : ''}></label>
        </section>
        <section class="setup-panel" aria-labelledby="credit-settings">
          <h2 id="credit-settings">Kredi ayarları</h2>
          <label class="switch-row"><span><strong>Kredili oda</strong><small>Herkes aynı miktarda sanal kredi yatırır.</small></span><input type="checkbox" role="switch" id="room-credits" ${settings.credits ? 'checked' : ''}></label>
          <div id="stake-fields" class="stake-fields" ${settings.credits ? '' : 'hidden'}>
            <div class="stake-label"><label for="room-stake">Kişi başı giriş kredisi</label><output for="room-stake" id="stake-value">${formatNumber(settings.stake)} kredi</output></div>
            <input id="room-stake" type="range" min="${bounds.min}" max="${bounds.max}" step="5" value="${settings.stake}" aria-valuetext="${settings.stake} kredi">
            <div class="stake-limits"><span data-stake-min>${bounds.min}</span><span data-stake-max>${bounds.max}</span></div>
            <p class="form-hint" id="stake-hint">${stakeHint(settings)}</p>
          </div>
        </section>
        <section class="setup-panel" aria-labelledby="room-games">
          <h2 id="room-games">Oyun seçimi</h2>
          <fieldset class="selection-method"><legend class="sr-only">Oyun seçim yöntemi</legend>${Object.entries(MODES).map(([mode, title]) => `<label><input type="radio" name="room-mode" value="${mode}" ${settings.mode === mode ? 'checked' : ''}><span>${title}</span></label>`).join('')}</fieldset>
          <div id="setup-selections">${setupSelections(settings)}</div>
        </section>
      </form>
      <aside class="setup-summary" aria-labelledby="summary-title"><h2 id="summary-title">Oda özeti</h2>
        <div id="setup-summary-details">${setupSummary(settings)}</div>
        <button type="submit" class="button primary" form="setup-form" id="create-room" ${busy || selectionProblem(settings) ? 'disabled' : ''}>${busy ? 'Oda açılıyor…' : `${icon('plus', 19)} Odayı oluştur`}</button>
        <p class="form-status" id="setup-error" role="status">${esc(selectionProblem(settings))}</p>
      </aside>
    </div></div>`;
}

export function setupSelections(settings) {
  if (settings.mode === 'random') return `<p class="selection-hint">Her tur için uygun oyunlardan biri seçilir. Havuz tamamlanana kadar aynı oyun yeniden gelmez.</p>`;
  if (settings.mode === 'category') return `<p class="selection-hint">Bir veya daha fazla kategori seç. Oyunlar bu kategorilerden karıştırılır.</p>
    <div class="category-choices" role="group" aria-label="Kategoriler">${GROUPS.slice(1).map(group => `<button type="button" data-action="pick-group" data-value="${esc(group)}" aria-pressed="${settings.groups.includes(group)}">${group}</button>`).join('')}</div>`;
  return `<p class="selection-hint">Oyunlara oynamak istediğin sırayla dokun. Tur sayısı daha fazlaysa liste başa döner.</p>
    <div class="lobby-games setup-games" role="group" aria-label="Oyunlar">${GAMES.map(game => {
      const order = settings.games.indexOf(game.id) + 1;
      return `<button type="button" class="lobby-game" data-action="pick-game" data-game="${game.id}" aria-pressed="${Boolean(order)}" ${game.min > settings.capacity ? 'disabled' : ''}>${gameIcon(game)}
        <span><strong>${game.name}</strong><small>En az ${game.min} kişi</small></span>${order ? `<span class="selection-order" aria-label="${order}. oyun">${order}</span>` : ''}</button>`;
    }).join('')}</div>`;
}

export function stakeHint(settings) {
  return settings.unlimited ? 'Sınırsız modda aralık 25–250 kredi.' : 'Giriş tutarı, belirlediğin tur sayısının 5–25 katı.';
}

export function setupSummary(settings) {
  const pool = gamePool(settings);
  const minimum = pool.length ? minPlayers(settings) : 2;
  const maximumPot = settings.capacity * settings.stake;
  return `<dl class="summary-list">
    <div><dt>Oyuncu</dt><dd>${minimum === settings.capacity ? `${minimum} kişi` : `${minimum}–${settings.capacity} kişi`}</dd></div>
    <div><dt>Parti</dt><dd>${settings.unlimited ? 'Sınırsız tur' : `${settings.rounds} tur`}</dd></div>
    <div><dt>Oyunlar</dt><dd>${esc(describePool(settings, pool))}</dd></div>
    <div><dt>Kişi başı</dt><dd>${settings.credits ? `${formatNumber(settings.stake)} kredi` : 'Ücretsiz'}</dd></div>
  </dl>${settings.credits ? `<p class="credit-summary">Oda doluysa havuz <strong>${formatNumber(maximumPot)} kredi</strong>. Kazanana <strong>${formatNumber(maximumPot * (100 - ROOM_FEE) / 100)} kredi</strong>, odaya %${ROOM_FEE} pay gider.</p>
  <p class="form-hint">Herkes bu odada ${formatNumber(STARTING_CREDITS)} sanal krediyle başlar. Eşitlikte ödül paylaşılır.</p>` : ''}`;
}

export function creditResult(settlement) {
  if (!settlement) return '';
  return `<section class="credit-result"><h2>${settlement.refunded ? 'Giriş kredileri iade edildi' : 'Kredi dağılımı'}</h2>
    <dl class="summary-list"><div><dt>Havuz</dt><dd>${formatNumber(settlement.pot)} kredi</dd></div>
    ${settlement.refunded ? '' : `<div><dt>Oda payı (%${ROOM_FEE})</dt><dd>${formatNumber(settlement.fee)} kredi</dd></div>`}
    ${settlement.transfers.map(transfer => `<div><dt>${esc(transfer.name)}</dt><dd>+${formatNumber(transfer.amount)} kredi</dd></div>`).join('')}</dl></section>`;
}
