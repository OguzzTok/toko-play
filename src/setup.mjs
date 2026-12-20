import { GAMES } from './catalog.mjs';
import { ROOM_FEE, creditBounds, gamePool, minPlayers } from './settings.mjs';
import { esc, gameCover, icon } from './ui.mjs';

import { balanced } from './teams/roster.mjs';
import { teamPicker } from './teams/ui.mjs';

export const formatNumber = (value) => new Intl.NumberFormat('tr-TR').format(value);
export const roundLabel = (state) => `Tur ${state.number}${state.total === null ? '' : ' / ' + state.total}`;
export const selectionProblem = (settings) =>
  !settings.games.length
    ? 'En az bir oyun seç.'
    : !gamePool(settings).length
      ? 'Seçili oyunlar için kişi sınırını artır.'
      : '';

function counter(id, title, value, max, min = 1) {
  const button = (step, sign, verb) =>
    `<button type="button" data-action="step" data-value="room-${id}" data-step="${step}" aria-label="${title} ${verb}">${sign}</button>`;
  return `<div class="dial-count" id="room-${id}-field">
    <label for="room-${id}">${title}</label>
    <div>${button(-1, '−', 'azalt')}<input type="number" required min="${min}" max="${max}" value="${value}" inputmode="numeric" id="room-${id}">${button(1, '+', 'artır')}</div>
  </div>`;
}

const pageSize = () => (typeof matchMedia !== 'undefined' && matchMedia('(max-width:760px)').matches ? 4 : 8);
export function pageForGame(id) {
  const index = GAMES.findIndex((g) => g.id === id);
  return index < 0 ? 0 : Math.floor(index / pageSize());
}
export function setupPage(settings, page = 0) {
  const bounds = creditBounds(settings.rounds, settings.unlimited);
  return `<div class="site-shell house">
    <form id="setup-form">
      <div class="boxoffice">
        <div class="box-title"><span>✦</span><h1>Bu gece ne oynuyoruz?</h1><span>✦</span></div>

        <div class="box-foot"><span><b id="selected-count">${settings.games.length}</b> oyun seçili</span>
          <div><button type="button" class="offstage" data-action="select-team">Takım oyunları</button>
          <button type="button" class="offstage" data-action="select-all">Hepsini seç</button></div></div>
        <div id="setup-selections">${setupSelections(settings, page)}</div>
      </div>
      <div class="ticket-band">
        <div class="stubs">
          ${counter('capacity', 'Kişi sınırı', settings.capacity, 12, 2)}
          ${counter('rounds', 'Tur sayısı', settings.rounds, 30)}
          <div class="ticket-flags">
            <label><input type="checkbox" id="room-unlimited"> Sonsuz tur</label>
            <label><input type="checkbox" id="room-credits"> Krediyle oyna</label>
          </div>
        </div>
        <div class="tear">
          <button id="create-room" class="showtime" type="submit">Odayı aç <span>➜</span></button>
          <p class="form-status" id="setup-error" role="status"></p>
        </div>
        <section id="stake-fields" hidden>
          <label for="room-stake">Giriş · <output id="stake-value"></output></label>
          <input id="room-stake" type="range" min="${bounds.min}" max="${bounds.max}" step="5" value="${settings.stake}">
          <div class="stake-limits"><span data-stake-min></span><span data-stake-max></span></div>
          <p class="form-hint" id="stake-hint"></p>
        </section>
      </div>
    </form>
    <a class="back-link" href="./" data-action="home">${icon('undo', 16)} Geri</a>
  </div>`;
}
export function setupSelections(settings, page = 0) {
  const size = pageSize();
  const pages = Math.ceil(GAMES.length / size);
  const current = Math.min(page, pages - 1);
  const list = GAMES.slice(current * size, (current + 1) * size);
  return `<div role="group" aria-label="Masadaki oyunlar" class="handbill">${list
    .map(
      (g) => `
    <button type="button" data-action="pick-game" data-game="${g.id}" aria-pressed="${settings.games.includes(g.id)}">
      <div class="bill-pic">${gameCover(g)}</div>
      <strong>${g.name}</strong><small>${g.team ? 'Takım · 4+' : g.min > 2 ? g.min + '+ kişi' : g.group} · ${g.span}</small>
      <span class="seal">${settings.games.includes(g.id) ? icon('check', 22) : icon('plus', 22)}</span>
    </button>`,
    )
    .join('')}</div>
    <div class="page-turn">
      <button type="button" data-action="flip" data-value="${current - 1}" aria-label="Önceki oyunlar" ${current === 0 ? 'disabled' : ''}>←</button>
      <span>${current + 1} / ${pages}</span>
      <button type="button" data-action="flip" data-value="${current + 1}" aria-label="Diğer oyunlar" ${current === pages - 1 ? 'disabled' : ''}>→</button>
    </div>`;
}
export function stakeHint(settings) {
  return 'Sanal kredi · %80 kazanana, %20 kasaya. Herkes 1.000 krediyle başlar.';
}

export function lobby(state, roster, link) {
  const players = state.players.filter((p) => p.online);
  const { credits, stake } = state.settings;
  const ready = players.filter((p) => p.ready).length;
  const need = Math.max(0, minPlayers(state.settings) - players.length);
  const wait = credits && ready !== players.length;
  const pool = gamePool(state.settings);
  const uneven = state.hasTeams && players.length >= 4 && !balanced(players);
  const available = gamePool(state.settings, players.length);
  return `<div class="foyer">
    <div class="gate">
      <div class="tent"></div>
      <h1 id="room-heading" class="sr-only" tabindex="-1">Oyun odası</h1>
      <div class="qr-frame"><div id="invite-qr" class="invite-qr"></div></div>
      <span class="ticket-caption">ODA KODU</span>
      <strong class="invite-code">${esc(state.code)}</strong>
      <button class="share-ink" data-action="copy-link">${icon('link', 17)} Davet linkini kopyala</button>
      <input id="invite-link" class="share-link" aria-label="Davet bağlantısı" readonly hidden value="${esc(link)}">
      <div class="gate-stub">${pool.map((g) => `<button data-action="detail" data-game="${g.id}" title="${g.name}" aria-label="${g.name} nasıl oynanır?">${gameCover(g)}</button>`).join('')}</div>
    </div>
    <div class="company">
      <span class="show-date">${state.total === null ? 'Sonsuz' : state.total} tur · ${pool.length === 1 ? pool[0].name : pool.length + ' oyun'}${credits ? ' · ' + stake + ' kredi' : ''}</span>
      ${roster}
      ${teamPicker(state)}
      ${need === 0 && available.length < pool.length ? `<p class="party-minimum">${players.length} kişiyle ${available.length} oyun açık${state.hasTeams ? ' · Takımlar için 4 kişi gerek' : ''}</p>` : ''}
      <div class="curtain-call"><button class="showtime" data-action="start" ${need || wait || uneven ? 'disabled' : ''}>Başlat <span>▶</span></button>
      <p aria-live="polite">${need ? need + ' kişi daha bekleniyor' : uneven ? 'Takımları dengele' : wait ? ready + '/' + players.length + ' hazır' : 'Masa hazır'}</p></div>
    </div>
  </div>`;
}
export function creditResult(settlement) {
  if (!settlement) return '';
  return `<section class="credit-result"><h2>${settlement.refunded ? 'Giriş kredileri iade edildi' : 'Kredi dağılımı'}</h2>
    <dl class="summary-list"><div><dt>Havuz</dt><dd>${formatNumber(settlement.pot)} kredi</dd></div>
    ${settlement.refunded ? '' : `<div><dt>Oda payı (%${ROOM_FEE})</dt><dd>${formatNumber(settlement.fee)} kredi</dd></div>`}
    ${settlement.transfers.map((transfer) => `<div><dt>${esc(transfer.name)}</dt><dd>+${formatNumber(transfer.amount)} kredi</dd></div>`).join('')}</dl></section>`;
}
