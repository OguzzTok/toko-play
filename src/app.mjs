import { filterGames } from './playbill.mjs';
import { memberDialog, roster } from './members.mjs';
import { cleanName, NAME_ERROR } from './names.mjs';
import {
  ballotLine,
  ballotMarkup,
  nextButtonLabel,
  personalScore,
  resultControls,
  roundClock,
} from './arena.mjs';
import { guideContent } from './guide.mjs';
import { finishSummary } from './live-ui.mjs';
import { GuestRoom, HostRoom, cleanCode, randomId } from './network.mjs';
import { ROOM_FEE, creditBounds, roomSettings } from './settings.mjs';
import {
  creditResult,
  formatNumber,
  roundLabel,
  selectionProblem,
  pageForGame,
  setupPage,
  setupSelections,
  stakeHint,
  lobby,
} from './setup.mjs';
import { setTheme, themeMenu } from './theme.mjs';
import { brand, esc, gameById, gameCover, home, icon, leaderboard, resultRows } from './ui.mjs';
import { teamPicker, crest, teamStanding } from './teams/ui.mjs';
import { celebrate } from './stage.mjs';
import { practiceRoom } from './practice.mjs';
import { tableViews } from './games/views.mjs';

for (const id of Object.keys(tableViews)) {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL(`./games/${id}/style.css`, import.meta.url);
  document.head.append(style);
}

let cleanup;
let practice = false;
function unmount() {
  cleanup?.();
  cleanup = undefined;
}
function mount() {
  if (!reconnecting && state.stage === 'table' && (page === 'host' || state.self?.eligible)) {
    cleanup = tableViews[state.game].mount?.(main, state, submitAnswer);
  }
}
const main = document.querySelector('#main');
const header = document.querySelector('#header');
const toast = document.querySelector('#toast');
const rootUrl = new URL(location.href);
rootUrl.search = '';
rootUrl.hash = '';

let page = '';
let gamePage = 0;
let detail = null;
let host = null;
let guest = null;
let state = null;
let hostSignal = true;
let settings = roomSettings();
let openingRoom = false;
let joinCode = '';
let joinName = '';
let joinError = '';
let joining = false;
let autoJoining = false;
let nicknameDraft = null;
let reconnecting = false;
let previousView = '';
let receivedAt = 0;
let pending = false;
let pendingTimer;
let toastTimer;

function inviteUrl(code, direct = false) {
  const url = new URL(rootUrl);
  url.searchParams.set('oda', code);
  if (direct) url.searchParams.set('davet', '1');
  return url.href;
}

function route(url, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({}, '', url);
  readRoute();
}

function readRoute() {
  const params = new URL(location.href).searchParams;
  detail = gameById(params.get('oyun'));
  joinCode = cleanCode(params.get('oda') || '');
  joinName = readStorage(`name:${joinCode}`) || '';
  joinError = '';
  if (params.has('kur')) {
    gamePage = pageForGame(detail?.id);
    settings = roomSettings(detail ? { mode: 'manual', games: [detail.id], rounds: 1 } : undefined);
    show('setup');
  } else if (!detail && params.get('davet') === '1' && joinCode.length === 6) {
    connectToRoom(joinCode, joinName, true);
  } else show(detail ? 'detail' : params.has('katil') || params.has('oda') ? 'join' : 'home');
}

function show(nextPage, focus = true) {
  document.querySelector('dialog.game-guide')?.close();
  unmount();
  page = nextPage;
  previousView = '';
  renderHeader();
  if (page === 'home') main.innerHTML = home();
  if (page === 'detail') renderDetail();
  if (page === 'setup') {
    main.innerHTML = setupPage(settings, gamePage);
    updateSetup({});
  }
  if (page === 'join') renderJoin();
  if (page === 'host' && state) renderHost();
  if (page === 'player' && state) renderPlayer();
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

function renderHeader() {
  const inRoom = page === 'host' || page === 'player';
  header.innerHTML = `<div class="site-shell header-inner">${brand()}<div class="header-tools">${
    inRoom
      ? `
    <div class="room-header"><span class="header-code">Oda <strong>${esc(state?.code)}</strong></span>
    <button class="header-link" data-action="leave">${icon('door', 17)} <span>${page === 'host' ? 'Odayı kapat' : 'Ayrıl'}</span></button></div>`
      : `
    <nav aria-label="Ana menü"><a href="./#oyunlar" data-action="section" data-section="oyunlar">Oyunlar</a><a href="./#nasil" data-action="section" data-section="nasil">Nasıl oynanır?</a></nav>`
  }${themeMenu()}</div></div>`;
}

function renderDetail() {
  main.innerHTML = `<div class="site-shell narrow-page">
    <a class="back-link" href="./#oyunlar" data-action="section" data-section="oyunlar">${icon('undo', 18)} Oyun kutusuna dön</a>
    <section class="entry-card detail-card">${guideContent(detail)}</section>
  </div>`;
}

function showGameGuide(id) {
  const game = gameById(id);
  if (!game) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'game-guide';
  dialog.setAttribute('aria-labelledby', 'game-guide-title');
  dialog.innerHTML = `<div class="guide-toolbar"><button class="guide-close" type="button" data-action="close-guide" aria-label="Oyun rehberini kapat" autofocus>${icon('x', 19)}</button></div>
    <section class="detail-card">${guideContent(game, Boolean(host || guest))}</section>`;
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

function renderJoin() {
  if (!joinName && joinCode) joinName = cleanName(new URLSearchParams(location.hash.slice(1)).get('ad'));
  if (joining && autoJoining) {
    main.innerHTML = `<div class="site-shell narrow-page"><section class="entry-card">
      <span class="game-icon tone-mint">${icon('phone')}</span><h1>Odaya bağlanılıyor</h1>
      <p class="intro" role="status">${esc(joinCode)} kodlu oda açılıyor…</p>
      <a class="button secondary join-cancel" href="./" data-action="home">Vazgeç</a>
    </section></div>`;
    return;
  }
  main.innerHTML = `<div class="site-shell narrow-page">
    <a class="back-link" href="./" data-action="home">${icon('undo', 18)} Ana sayfaya dön</a>
    <section class="entry-card door-pass">
      <div class="door-picture">${gameCover(gameById('post'))}</div><h1>Odaya katıl</h1>
      <form id="join-form" class="stack-form">
        <label for="join-code">Oda kodu</label>
        <input id="join-code" class="code-input" name="code" required minlength="6" maxlength="6" value="${esc(joinCode)}" placeholder="6 karakter" autocapitalize="characters" autocomplete="off" spellcheck="false" ${joining ? 'readonly' : ''}>
        <label for="join-name">Takma ad</label>
        <input id="join-name" name="name" required maxlength="22" value="${esc(joinName)}" placeholder="İsmin" autocomplete="nickname" ${joining ? 'readonly' : ''}>
        <button class="button primary" type="submit" ${joining ? 'disabled' : ''}>${joining ? 'Bağlanıyor…' : 'Odaya katıl'}</button>
        <p class="form-status" role="status">${esc(joinError)}</p>
      </form>
    </section>
  </div>`;
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 4200);
}

function readStorage(key) {
  try {
    return sessionStorage.getItem(`oyunluk:${key}`);
  } catch {
    return null;
  }
}

function storeStorage(key, value) {
  try {
    sessionStorage.setItem(`oyunluk:${key}`, value);
  } catch {
    /* The current tab keeps its connection in memory. */
  }
}

function openSetup(gameId) {
  const url = new URL(rootUrl);
  url.searchParams.set('kur', '1');
  if (gameId) url.searchParams.set('oyun', gameId);
  route(url);
}

function updateSetup(patch, redraw = false) {
  const active = document.activeElement;
  settings = roomSettings({ ...settings, ...patch });
  if (redraw) {
    const choices = document.querySelector('#setup-selections');
    const restore = choices.contains(active) ? active.dataset : null;
    choices.innerHTML = setupSelections(settings, gamePage);
    if (restore)
      [...choices.querySelectorAll('[data-action]')]
        .find(
          (button) =>
            button.dataset.game === restore.game &&
            button.dataset.value === restore.value &&
            button.dataset.action === restore.action,
        )
        ?.focus({ preventScroll: true });
  }
  document.querySelector('#room-rounds-field').hidden = settings.unlimited;
  document.querySelector('#room-rounds').disabled = settings.unlimited;
  document.querySelector('#stake-fields').hidden = !settings.credits;
  const bounds = creditBounds(settings.rounds, settings.unlimited);
  const range = document.querySelector('#room-stake');
  range.min = bounds.min;
  range.max = bounds.max;
  range.value = settings.stake;
  range.setAttribute('aria-valuetext', `${settings.stake} kredi`);
  document.querySelector('#stake-value').value = `${formatNumber(settings.stake)} kredi`;
  document.querySelector('[data-stake-min]').textContent = bounds.min;
  document.querySelector('[data-stake-max]').textContent = bounds.max;
  document.querySelector('#stake-hint').textContent = stakeHint(settings);
  const problem = selectionProblem(settings);
  document.querySelector('#selected-count').textContent = settings.games.length;
  const all = main.querySelector('[data-action="select-all"]');
  all.textContent =
    settings.games.length === Object.keys(tableViews).length ? 'Seçimi kaldır' : 'Hepsini seç';
  document.querySelector('#room-rounds').value = settings.rounds;
  document.querySelector('#room-capacity').value = settings.capacity;
  for (const button of formSteppers()) {
    const input = document.getElementById(button.dataset.value);
    button.disabled =
      input.disabled ||
      (button.dataset.step === '1' ? +input.value >= +input.max : +input.value <= +input.min);
  }
  document.querySelector('#setup-error').textContent = problem;
  document.querySelector('#create-room').disabled = openingRoom || Boolean(problem);
}

function formSteppers() {
  return main.querySelectorAll('[data-action="step"]');
}

function openRoom(form) {
  if (openingRoom || host || guest) return;
  if (selectionProblem(settings) || !form.reportValidity()) return;
  openingRoom = true;
  const button = document.querySelector('#create-room');
  form.inert = true;
  button.disabled = true;
  const original = button.innerHTML;
  button.textContent = 'Oda açılıyor…';
  hostSignal = true;

  const room = new HostRoom(settings, {
    onReady: () => {
      openingRoom = false;
      history.replaceState({}, '', rootUrl);
      page = 'host';
      window.scrollTo(0, 0);
    },
    onError: (error) => {
      openingRoom = false;
      room.close();
      if (host === room) host = null;
      form.inert = false;
      button.disabled = false;
      button.innerHTML = original;
      notify(error);
    },
    onState: (snapshot) => {
      if (host !== room) return;
      const changed = state?.stage !== snapshot.stage || state?.roundId !== snapshot.roundId;
      setState(snapshot);
      if (changed || page !== 'host') renderHeader();
      renderHost();
      if (changed) {
        window.scrollTo(0, 0);
        document.querySelector('#room-heading')?.focus({ preventScroll: true });
      }
    },
    onSignal: (online) => {
      if (host !== room || !state || hostSignal === online) return;
      hostSignal = online;
      renderHost();
    },
  });
  host = room;
  room.open();
}

function joinRoom(form) {
  const fields = new FormData(form);
  const code = cleanCode(String(fields.get('code')));
  const name = cleanName(fields.get('name'));
  if (code.length !== 6 || !name) {
    joinCode = code;
    joinName = name;
    joinError = !name ? NAME_ERROR : 'Oda kodunu kontrol et.';
    renderJoin();
    return;
  }
  connectToRoom(code, name);
}

function connectToRoom(code, name, direct = false) {
  if (joining || host || guest) return;
  joinCode = code;
  const token = readStorage(`token:${joinCode}`) || randomId();
  joinName = name;
  storeStorage(`token:${joinCode}`, token);
  storeStorage(`name:${joinCode}`, joinName);
  history.replaceState({}, '', inviteUrl(joinCode, direct));
  joining = true;
  autoJoining = direct;
  joinError = '';
  nicknameDraft = null;
  show('join');
  const room = new GuestRoom(joinCode, joinName, token, {
    onState: (snapshot) => {
      if (guest !== room) return;
      joining = false;
      autoJoining = false;
      reconnecting = false;
      if (snapshot.self.name !== joinName) {
        joinName = snapshot.self.name;
        room.name = joinName;
        storeStorage(`name:${joinCode}`, joinName);
        nicknameDraft = null;
      }
      setState(snapshot);
      if (page !== 'player') show('player');
      else renderPlayer();
    },
    onReconnect: () => {
      if (guest !== room) return;
      pending = false;
      reconnecting = true;
      renderPlayer();
    },
    onAck: (message) => {
      if (guest !== room || state?.roundId !== message.roundId) return;
      clearTimeout(pendingTimer);
      pending = false;
      main.querySelector('.answer-pending')?.classList.remove('answer-pending');
      answerStatus(message.ok ? '' : message.error);
    },
    onNicknameError: notify,
    onError: (error) => {
      if (guest !== room) return;
      room.close();
      guest = null;
      state = null;
      joining = false;
      autoJoining = false;
      reconnecting = false;
      joinError = error;
      history.replaceState({}, '', inviteUrl(joinCode));
      show('join');
    },
  });
  guest = room;
  room.open();
}

function setState(snapshot) {
  if (
    snapshot.roundId !== state?.roundId ||
    snapshot.stage !== state?.stage ||
    snapshot.round?.card !== state?.round?.card
  ) {
    pending = false;
    clearTimeout(pendingTimer);
  }
  const transition = snapshot.stage !== state?.stage || snapshot.roundId !== state?.roundId;
  if (snapshot.round?.card !== state?.round?.card || snapshot.round?.seq !== state?.round?.seq)
    document.querySelector('dialog.game-guide')?.close();
  if (transition) {
    document.querySelector('dialog.game-guide')?.close();
    if (snapshot.stage === 'finished' && snapshot.players.some((p) => p.inMatch && p.gameScore)) celebrate();
  }
  state = snapshot;
  receivedAt = performance.now();
}

function renderHost() {
  const key = [
    state.roundId,
    state.round?.card,
    hostSignal,
    state.players.map((p) => p.id + p.online).join(),
  ].join(':');
  if (state.stage === 'table' && tableViews[state.game].sync && previousView === key) {
    tableViews[state.game].sync(main, state);
    updateTimer();
    return;
  }
  previousView = state.stage === 'table' ? key : '';
  unmount();
  const inLobby = state.stage === 'lobby';
  const focused = document.activeElement;
  const restoreAction = main.contains(focused) ? focused.closest('[data-action]') : null;
  main.innerHTML = `<div class="site-shell room-page">
    ${hostSignal ? '' : '<div class="connection-banner" role="status">Oda servisine yeniden bağlanılıyor. Mevcut oyuncular oyuna devam edebilir.</div>'}
    ${inLobby ? lobby(state, roster(host.game), inviteUrl(state.code, true)) : hostGame()}
  </div>`;
  if (inLobby) drawQr();
  mount();
  if (restoreAction) {
    const replacement = [...main.querySelectorAll('[data-action]')].find(
      (element) =>
        element.dataset.action === restoreAction.dataset.action &&
        element.dataset.game === restoreAction.dataset.game &&
        element.dataset.value === restoreAction.dataset.value,
    );
    replacement?.focus({ preventScroll: true });
  }
  updateTimer();
}

function drawQr() {
  const target = document.querySelector('#invite-qr');
  try {
    const qr = globalThis.qrcode(0, 'M');
    qr.addData(inviteUrl(state.code, true));
    qr.make();
    const size = qr.getModuleCount();
    const cell = 7;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = (size + 8) * cell;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Odaya katılım için QR kod');
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#141a16';
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        if (qr.isDark(row, column)) context.fillRect((column + 4) * cell, (row + 4) * cell, cell, cell);
      }
    }
    target.append(canvas);
  } catch {
    target.textContent = 'QR kod kullanılamıyor. Oda kodunu veya bağlantıyı paylaş.';
  }
}

function roundOutcome() {
  return teamStanding(state.result.sides) + tableViews[state.game].resultView(state);
}
function roundIdentity(game) {
  return `<span class="round-game">${game ? `<span class="ballot-cover">${gameCover(game)}</span>` : ''}<span>${game?.name || 'Oyun oylaması'}<small>${roundLabel(state)}${state.finalRound && state.total > 1 ? ' · Final ×1,5' : ''}</small></span>${game ? `<button class="rules" data-action="detail" data-game="${game.id}" aria-label="Nasıl oynanır?">${icon('info', 20)}</button>` : ''}</span>`;
}

function hostGame() {
  const game = gameById(state.game);
  if (state.stage === 'finished')
    return `<div class="finished-page entry-card">
    <h1 id="room-heading" tabindex="-1">Parti sıralaması</h1>
    ${teamStanding(state.teamScores)}${finishSummary(state)}
    ${creditResult(state.settlement)}
    <button class="showtime" data-action="lobby">Odaya dön <span>↶</span></button>
  </div>`;
  const voting = state.stage === 'game-vote';
  const liveScore = state.stage === 'table' && tableViews[state.game].liveScore;
  const sidebar = liveScore
    ? liveScore(state)
    : `<h2>Parti puanı</h2>${leaderboard(
        state.players.filter((p) => p.inMatch),
        true,
      )}`;
  return `<div class="host-game-layout">
    <section class="host-board arena-board" data-stage="${state.stage}" data-game="${state.game}">
      <div class="round-top">${roundIdentity(game)}${roundClock(state)}</div>
      <h1 id="room-heading" ${state.game === 'pisti' && state.stage === 'table' ? 'class="sr-only"' : ''} tabindex="-1">${state.stage === 'result' ? 'Tur sonucu' : voting ? 'Masa seçiyor' : esc(state.round.prompt)}</h1>
      ${
        voting
          ? `${ballotMarkup(state)}<p class="ballot-status" data-ballot-line>${ballotLine(state)}</p>`
          : state.stage === 'result'
            ? `${roundOutcome()}${resultControls(state)}${resultRows(state)}`
            : tableViews[state.game].hostView(state)
      }
    </section>
    <aside class="game-sidebar roster-card arena-race">${sidebar}
      ${state.settings.credits ? `<p class="credit-summary">Havuz <strong>${formatNumber(state.pot)} kredi</strong></p>` : ''}
      <button class="button subtle" data-action="stop-game">Partiyi bitir</button>
    </aside>
  </div>`;
}

function renderPlayer() {
  const key = `${state.stage}:${state.roundId}:${state.round?.card}:${reconnecting}`;
  if (previousView === key && !['lobby', 'finished'].includes(state.stage)) {
    syncBallot();
    if (!reconnecting && state.stage === 'table' && state.self?.eligible)
      tableViews[state.game].sync?.(main, state);
    updateTimer();
    return;
  }
  unmount();
  const oldKey = previousView;
  const nicknameFocused =
    document.activeElement?.id === 'player-nickname' && nicknameDraft !== null && state.stage === 'lobby';
  const readyFocused = document.activeElement?.dataset.action === 'credit-ready' && state.stage === 'lobby';
  previousView = key;
  const content = reconnecting
    ? `<h1 id="player-heading" tabindex="-1">Yeniden bağlanılıyor</h1><p class="intro">Bağlantı kurulunca masaya döneceksin.</p>`
    : playerContent();
  main.innerHTML = `<div class="site-shell controller"><section class="controller-panel arena-board" data-game="${state.game}" data-stage="${state.stage}">${content}</section></div>`;
  mount();
  if (nicknameFocused && !reconnecting)
    document.querySelector('#player-nickname')?.focus({ preventScroll: true });
  else if (readyFocused && !reconnecting)
    document.querySelector('[data-action="credit-ready"]')?.focus({ preventScroll: true });
  else if (oldKey && oldKey.split(':').slice(0, 2).join(':') !== key.split(':').slice(0, 2).join(':')) {
    window.scrollTo(0, 0);
    document.querySelector('#player-heading')?.focus({ preventScroll: true });
  }
  updateTimer();
}

function playerContent() {
  if (state.stage === 'lobby')
    return `<div class="backstage">
    <div class="pass-art"><img src="./assets/covers/toko.webp" alt=""></div><div class="pass-body">
    <h1 id="player-heading" tabindex="-1">${esc(state.self.name)}</h1>
    <p class="intro">Yerini aldın. Perde birazdan açılıyor.</p>
    ${
      nicknameDraft === null
        ? '<button class="nickname-link" data-action="nickname-edit">İsmi düzenle</button>'
        : `<form id="nickname-form" class="guess-form"><label class="sr-only" for="player-nickname">Takma ad</label>
      <input id="player-nickname" name="name" required maxlength="22" autocomplete="nickname" value="${esc(nicknameDraft)}"><button type="submit" class="button primary">Kaydet</button></form>`
    }
    ${
      state.settings.credits
        ? `<section class="credit-ready" aria-labelledby="credit-ready-title"><h2 id="credit-ready-title">Kredili oda</h2>
      <p>Bakiyen <strong>${formatNumber(state.self.balance)} kredi</strong>. Parti başlayınca giriş için ${formatNumber(state.settings.stake)} kredi yatırılır. Oda payı %${ROOM_FEE}.</p>
      <button class="button ${state.self.ready ? 'secondary' : 'primary'}" data-action="credit-ready" ${state.self.balance < state.settings.stake ? 'disabled' : ''}>${state.self.ready ? 'Hazırım · Geri al' : `${formatNumber(state.settings.stake)} krediyle hazırım`}</button>
      ${state.self.balance < state.settings.stake ? '<p class="form-hint">Bu giriş için bakiyen yetersiz.</p>' : ''}</section>`
        : ''
    }
    </div></div>${
      state.hasTeams
        ? teamPicker(state)
        : `<div class="friends">${state.players
            .filter((p) => p.online)
            .map((p) => `<span>${esc(p.name)}</span>`)
            .join('')}</div>`
    }`;
  const game = gameById(state.game);
  if (state.stage === 'finished')
    return `<h1 id="player-heading" tabindex="-1">${practice ? 'Prova sonucu' : 'Parti sıralaması'}</h1>
    ${teamStanding(state.teamScores)}${finishSummary(state)}${creditResult(state.settlement)}
    ${state.settings.credits ? `<p class="form-hint">Bakiyen <strong>${formatNumber(state.self.balance)} kredi</strong></p>` : ''}${practice ? `<button class="showtime" data-action="practice" data-game="${game.id}">Tekrar dene <span>↶</span></button> <button class="button subtle" data-action="leave">Oyunlar</button>` : '<p class="form-hint">Moderatör bekleniyor.</p>'}`;

  const roundTop = `<div class="play-top">
    <button data-action="leave" aria-label="Ayrıl">${icon('door', 20)}</button>
    <b>${game?.name || 'Toko Play'}</b>
    ${game ? `<button data-action="detail" data-game="${game.id}" aria-label="Nasıl oynanır?">?</button>` : '<span></span>'}
  </div><div class="play-time"><span>${practice ? (state.players.length > 2 ? 'Prova · ' + state.players.length + ' kişi' : 'Prova · Toko’ya karşı') : roundLabel(state)}${state.finalRound && state.total > 1 ? ' · Final ×1,5' : ''}</span>${game?.team && state.self.eligible ? crest(state.self.team) : ''}${roundClock(state)}</div>`;
  return `${roundTop}${playerRound()}<p class="form-status" id="answer-status" role="status"></p>`;
}

function playerRound() {
  const { self, round, stage, game, result } = state;
  if (stage === 'result') {
    const own = result.rows.find((row) => row.id === self.id);
    return `<h1 id="player-heading" class="sr-only" tabindex="-1">Tur sonucu</h1>${personalScore(state, own)}
      ${resultControls(state, true)}${roundOutcome()}`;
  }
  if (stage === 'game-vote')
    return `<h1 id="player-heading" tabindex="-1">Oyunu seç</h1>
    ${ballotMarkup(state, self.eligible)}<p class="ballot-status" data-ballot-line>${ballotLine(state)}</p>`;
  if (!self.eligible) {
    const next =
      state.settings.credits && !state.players.find((player) => player.id === self.id)?.inMatch
        ? 'partide'
        : 'turda';
    return `<h1 id="player-heading" tabindex="-1">Sonraki ${next} oynayabilirsin</h1><p class="intro">Bu tur için ortak ekranı takip edebilirsin.</p>`;
  }
  if (stage === 'table') return tableViews[game].phoneView(state);
}

function updateTimer() {
  const timer = main.querySelector('[data-timer]');
  if (timer && state?.remaining !== null) {
    const remaining = Math.max(0, state.remaining - (performance.now() - receivedAt));
    const label = Math.ceil(remaining / 1000) + (timer.hasAttribute('data-short') ? '' : ' sn');
    timer.closest('.arena-clock').classList.toggle('urgent', remaining <= 3500);
    if (timer.textContent !== label) timer.textContent = label;
    main.querySelector('[data-clock-fill]')?.style.setProperty('--time-left', remaining / state.duration);
  }
}

function syncBallot() {
  const ballot = state.ballot;
  if (!ballot) return;
  const status = main.querySelector('[data-ballot-line]');
  if (status) status.textContent = ballotLine(state);
  for (const counter of main.querySelectorAll('[data-vote-count]'))
    counter.textContent = `${ballot.counts[counter.dataset.voteCount]} oy`;
  for (const button of main.querySelectorAll('[data-action="cast-vote"]')) {
    button.setAttribute('aria-pressed', String(ballot.ownVote === button.dataset.value));
    button.disabled = ballot.ownReady;
  }
  const next = main.querySelector('[data-action="next-ready"]');
  if (next) {
    next.textContent = nextButtonLabel(state);
    next.disabled = ballot.ownReady;
  }
}

function answerStatus(message) {
  const area = main.querySelector('#answer-status');
  if (area) area.textContent = message;
}

function submitAnswer(answer) {
  if (!guest || state?.stage !== 'table' || pending) return false;
  if (!guest.transmit('answer', { roundId: state.roundId, value: answer })) {
    answerStatus('Bağlantı yok. Tekrar dene.');
    return false;
  }
  // High-frequency controls perform their own ordering and validation in the engine.
  if (gameById(state.game).rapid) return true;
  pending = true;
  pendingTimer = setTimeout(() => {
    pending = false;
    main.querySelector('.answer-pending')?.classList.remove('answer-pending');
    answerStatus('Cevap onayı gelmedi. Tekrar deneyebilirsin.');
  }, 5000);
  return true;
}

async function copyLink() {
  const link = inviteUrl(state.code, true);
  try {
    await navigator.clipboard.writeText(link);
    notify('Davet bağlantısı kopyalandı.');
  } catch {
    const field = document.querySelector('#invite-link');
    if (field) {
      field.hidden = false;
      field.focus();
      field.select();
    }
  }
}

function goHome() {
  if (page === 'host' || page === 'player') {
    leaveRoom();
    return;
  }
  if (openingRoom || joining) closeConnections();
  route(rootUrl);
}

function closeConnections() {
  unmount();
  practice = false;
  host?.close();
  guest?.close();
  host = guest = state = null;
  openingRoom = joining = autoJoining = reconnecting = pending = false;
  nicknameDraft = null;
  clearTimeout(pendingTimer);
}

function leaveRoom() {
  const message =
    page === 'host'
      ? 'Odayı kapatırsan tüm oyuncuların bağlantısı kesilecek. Odayı kapatmak istiyor musun?'
      : 'Bu odadan ayrılmak istiyor musun?';
  if (!practice && !window.confirm(message)) return;
  closeConnections();
  route(rootUrl, true);
}

function scrollToSection(section) {
  const url = new URL(rootUrl);
  url.hash = section;
  if (page !== 'home') {
    if (openingRoom || joining) closeConnections();
    route(url);
  } else history.replaceState({}, '', url);
  document.getElementById(section)?.scrollIntoView({ block: 'start' });
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, game, value, section } = target.dataset;
  if (
    target instanceof HTMLAnchorElement &&
    (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
  )
    return;
  event.preventDefault();
  switch (action) {
    case 'member-rename':
    case 'member-invite':
    case 'member-remove':
      if (page === 'host') memberDialog(host, action, value, inviteUrl(state.code), notify);
      break;
    case 'home':
      goHome();
      break;
    case 'section':
      scrollToSection(section);
      break;
    case 'open-room':
      target.closest('dialog')?.close();
      openSetup(game);
      break;
    case 'theme': {
      setTheme(value);
      const menu = target.closest('.theme-menu');
      menu.outerHTML = themeMenu();
      header.querySelector('.theme-menu summary')?.focus();
      break;
    }
    case 'join-page': {
      if (openingRoom) closeConnections();
      const url = new URL(rootUrl);
      url.searchParams.set('katil', '1');
      route(url);
      document.querySelector('#join-code')?.focus();
      break;
    }
    case 'practice':
      target.closest('dialog')?.close();
      closeConnections();
      practice = true;
      guest = practiceRoom(game, {
        update(snapshot) {
          setState(snapshot);
          if (page !== 'player') show('player');
          else {
            renderHeader();
            renderPlayer();
          }
        },
        ack(error) {
          pending = false;
          clearTimeout(pendingTimer);
          answerStatus(error || '');
        },
      });
      guest.open();
      break;
    case 'step': {
      const input = document.getElementById(value);
      input.value = +input.value + Number(target.dataset.step);
      updateSetup({ [value === 'room-rounds' ? 'rounds' : 'capacity']: +input.value });
      break;
    }
    case 'detail':
      showGameGuide(game);
      break;
    case 'close-guide':
      target.closest('dialog')?.close();
      break;
    case 'select-all':
      updateSetup(
        { games: settings.games.length === Object.keys(tableViews).length ? [] : Object.keys(tableViews) },
        true,
      );
      break;
    case 'filter':
      filterGames(main, Number(value));
      break;
    case 'flip':
      gamePage = Number(value);
      updateSetup({}, true);
      break;
    case 'select-team':
      gamePage = 0;
      updateSetup({ games: Object.keys(tableViews).filter((id) => gameById(id).team) }, true);
      break;
    case 'pick-game':
      updateSetup(
        {
          games: settings.games.includes(game)
            ? settings.games.filter((id) => id !== game)
            : [...settings.games, game],
        },
        true,
      );
      break;
    case 'choose-side':
      if (!guest.transmit('choose-side', { team: Number(value) })) notify('Bağlantını kontrol et.');
      break;
    case 'mix-sides':
      if (host.game.mixTeams()) host.publish();
      break;
    case 'switch-side': {
      const player = host.game.players.get(value);
      if (player && host.game.setTeam(value, 1 - player.team)) host.publish();
      break;
    }
    case 'start':
      if (host.game.settings.games.includes('pisti')) tableViews.pisti.unlock();
      if (host.game.start()) host.publish();
      break;
    case 'cast-vote':
      if (!guest.transmit('vote', { roundId: state.roundId, choice: value }))
        notify('Oy gönderilemedi. Bağlantını kontrol et.');
      else
        for (const item of main.querySelectorAll('[data-action="cast-vote"]'))
          item.setAttribute('aria-pressed', String(item === target));
      break;
    case 'credit-ready':
      if (!guest.transmit('ready', { ready: !state.self.ready }))
        notify('Bağlantı yok. Yeniden bağlanınca tekrar dene.');
      break;
    case 'nickname-edit':
      nicknameDraft = state.self.name;
      renderPlayer();
      document.querySelector('#player-nickname')?.focus();
      document.querySelector('#player-nickname')?.select();
      break;
    case 'next-ready':
      if (!guest.transmit('next-ready', { roundId: state.roundId }))
        notify('Hazır durumu gönderilemedi. Bağlantını kontrol et.');
      else {
        target.disabled = true;
        target.textContent = 'Onaylanıyor…';
      }
      break;
    case 'stop-game':
      if (window.confirm('Partiyi bitirip tamamlanan turların sıralamasını görmek istiyor musun?')) {
        host.game.finish('Moderatör partiyi bitirdi.');
        host.publish();
      }
      break;
    case 'lobby':
      host.game.lobby();
      host.publish();
      break;
    case 'copy-link':
      void copyLink();
      break;
    case 'leave':
      leaveRoom();
      break;
    case 'table-move':
      submitAnswer(value);
      break;
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.closest('#main')) return;
  event.preventDefault();
  if (form.id === 'setup-form') {
    openRoom(form);
    return;
  }
  if (form.id === 'join-form') {
    joinRoom(form);
    return;
  }
  const data = new FormData(form);
  if (form.id === 'nickname-form') {
    const name = cleanName(data.get('name'));
    if (!name) notify(NAME_ERROR);
    else if (name === state.self.name) {
      nicknameDraft = null;
      renderPlayer();
    } else if (!guest.transmit('nickname', { name })) notify('Bağlantı yok. Yeniden bağlanınca tekrar dene.');
    return;
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'join-code') event.target.value = cleanCode(event.target.value);
  if (event.target.id === 'player-nickname') nicknameDraft = event.target.value;
  if (page !== 'setup' || openingRoom) return;
  if (event.target.id === 'room-stake') updateSetup({ stake: Number(event.target.value) });
  if (event.target.id === 'room-rounds' && event.target.validity.valid)
    updateSetup({ rounds: event.target.valueAsNumber });
});

document.addEventListener('change', (event) => {
  if (page !== 'setup' || openingRoom) return;
  const field = event.target;
  if (field.id === 'room-capacity') updateSetup({ capacity: Number(field.value) }, true);
  if (field.id === 'room-unlimited') updateSetup({ unlimited: field.checked });
  if (field.id === 'room-credits') updateSetup({ credits: field.checked });
});

document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key !== 'Escape') return;
  const menu = header.querySelector('.theme-menu[open]');
  if (menu) {
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }
});

window.addEventListener('popstate', () => {
  if (page === 'host' || page === 'player') {
    history.pushState({}, '', page === 'host' ? rootUrl : inviteUrl(joinCode));
    leaveRoom();
    return;
  }
  if (openingRoom || joining) closeConnections();
  readRoute();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
});

matchMedia('(max-width:760px)').addEventListener('change', () => {
  if (page !== 'setup') return;
  gamePage = pageForGame(settings.games[0]);
  updateSetup({}, true);
});
setInterval(updateTimer, 175);
readRoute();
if (location.hash)
  requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
