import { answerReceipt, ballotLine, ballotMarkup, nextButtonLabel, personalScore, resultControls, roundChip, roundClock } from './arena.mjs?v=7';
import { bindDrawing, drawingCanvas, paintInk } from './drawing.mjs';
import { MAZE_EXIT, MAZE_START, MAZE_WIDTH, isGuessGame, mazeStep } from './extra-games.mjs';
import { bluffForm, mazeBoard, mazeControls, tabooCard } from './extra-ui.mjs?v=7';
import { guideContent } from './guide.mjs';
import { chatLine, chatLog, finishSummary, quizOptions } from './live-ui.mjs?v=7';
import { GuestRoom, HostRoom, cleanCode, randomId } from './network.mjs?v=7';
import { railHost, railOutcome, railPhone, updateRailPreview } from './rail-ui.mjs';
import { CHAT_LIMIT } from './rounds.mjs?v=7';
import { ROOM_FEE, creditBounds, gamePool, minPlayers, roomSettings } from './settings.mjs?v=7';
import { creditResult, describePool, formatNumber, roundLabel, selectionProblem, setupPage, setupSelections, setupSummary, stakeHint } from './setup.mjs?v=7';
import { signalHost, signalOutcome, signalPhone, signalReports } from './signal-ui.mjs';
import { setTheme, themeMenu } from './theme.mjs?v=7';
import { brand, esc, gameById, gameCards, gameIcon, home, icon, leaderboard, letters, outcome, pattern, resultRows, symbolButtons } from './ui.mjs?v=7';

const main = document.querySelector('#main');
const header = document.querySelector('#header');
const toast = document.querySelector('#toast');
const rootUrl = new URL(location.href);
rootUrl.search = '';
rootUrl.hash = '';

let page = '';
let group = 'Tümü';
let catalogQuery = '';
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
let memoryInput = [];
let mazePath = [MAZE_START];
let challengeInput = [];
let nextNumber = 1;
let roundAt = 0;
let countAt = null;
let clearDrawing;
let sentGuess;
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
    settings = roomSettings(detail ? { mode: 'manual', games: [detail.id] } : undefined);
    show('setup');
  } else if (!detail && params.get('davet') === '1' && joinCode.length === 6) {
    connectToRoom(joinCode, joinName, true);
  } else show(detail ? 'detail' : params.has('katil') || params.has('oda') ? 'join' : 'home');
}

function show(nextPage, focus = true) {
  page = nextPage;
  previousView = '';
  renderHeader();
  if (page === 'home') main.innerHTML = home(group, catalogQuery);
  if (page === 'detail') renderDetail();
  if (page === 'setup') main.innerHTML = setupPage(settings, openingRoom);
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
  header.innerHTML = `<div class="site-shell header-inner">${brand()}<div class="header-tools">${inRoom ? `
    <div class="room-header"><span class="header-code">Oda <strong>${esc(state?.code)}</strong></span>
    <button class="header-link" data-action="leave">${icon('door', 17)} <span>${page === 'host' ? 'Odayı kapat' : 'Ayrıl'}</span></button></div>` : `
    <nav aria-label="Ana menü"><a href="./#oyunlar" data-action="section" data-section="oyunlar">Oyunlar</a><a href="./#nasil" data-action="section" data-section="nasil">Nasıl oynanır?</a></nav>`}${themeMenu()}</div></div>`;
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
    <section class="detail-card">${guideContent(game)}</section>`;
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  main.append(dialog);
  dialog.showModal();
}

function renderJoin() {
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
    <section class="entry-card">
      <span class="game-icon tone-mint">${icon('phone')}</span>
      <h1>Odaya katıl</h1><p class="intro">Takma adını yaz ve masadaki yerini al.</p>
      <form id="join-form" class="stack-form">
        <label for="join-code">Oda kodu</label>
        <input id="join-code" class="code-input" name="code" required minlength="6" maxlength="6" value="${esc(joinCode)}" placeholder="6 karakter" autocapitalize="characters" autocomplete="off" spellcheck="false" ${joining ? 'readonly' : ''}>
        <label for="join-name">Takma ad</label>
        <input id="join-name" name="name" required maxlength="22" value="${esc(joinName)}" placeholder="Masada nasıl görünmek istersin?" autocomplete="nickname" ${joining ? 'readonly' : ''}>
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
  try { return sessionStorage.getItem(`oyunluk:${key}`); } catch { return null; }
}

function storeStorage(key, value) {
  try { sessionStorage.setItem(`oyunluk:${key}`, value); } catch { /* The current tab keeps its connection in memory. */ }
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
    choices.innerHTML = setupSelections(settings);
    if (restore) [...choices.querySelectorAll('[data-action]')].find(button => button.dataset.game === restore.game &&
      button.dataset.value === restore.value && button.dataset.action === restore.action)?.focus({ preventScroll: true });
  }
  document.querySelector('#room-round-field').hidden = settings.unlimited;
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
  document.querySelector('#setup-summary-details').innerHTML = setupSummary(settings);
  document.querySelector('#setup-error').textContent = problem;
  document.querySelector('#create-room').disabled = openingRoom || Boolean(problem);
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
    onError: error => {
      openingRoom = false;
      room.close();
      if (host === room) host = null;
      form.inert = false;
      button.disabled = false;
      button.innerHTML = original;
      notify(error);
    },
    onState: snapshot => {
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
    onSignal: online => {
      if (host !== room || !state || hostSignal === online) return;
      hostSignal = online;
      renderHost();
    },
    onInk: receiveInk,
    onChat: receiveChat,
  });
  host = room;
  room.open();
}

function joinRoom(form) {
  const fields = new FormData(form);
  const code = cleanCode(String(fields.get('code')));
  const name = String(fields.get('name')).trim();
  if (code.length !== 6 || !name) {
    joinCode = code;
    joinName = name;
    joinError = 'Oda kodunu ve takma adını kontrol et.';
    renderJoin();
    return;
  }
  connectToRoom(code, name);
}

function connectToRoom(code, name, direct = false) {
  if (joining || host || guest) return;
  joinCode = code;
  const token = readStorage(`token:${joinCode}`) || randomId();
  joinName = name || `Misafir ${token.slice(0, 4).toUpperCase()}`;
  storeStorage(`token:${joinCode}`, token);
  storeStorage(`name:${joinCode}`, joinName);
  history.replaceState({}, '', inviteUrl(joinCode, direct));
  joining = true;
  autoJoining = direct;
  joinError = '';
  nicknameDraft = null;
  show('join');
  const room = new GuestRoom(joinCode, joinName, token, {
    onState: snapshot => {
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
    onAck: message => {
      if (guest !== room || state?.roundId !== message.roundId) return;
      clearTimeout(pendingTimer);
      pending = false;
      main.querySelector('.answer-pending')?.classList.remove('answer-pending');
      if (isGuessGame(state.game)) {
        const field = document.querySelector('#drawing-guess');
        if (message.ok && field && field.value === sentGuess) field.value = '';
        sentGuess = undefined;
        answerStatus(message.ok ? '' : message.error);
      } else answerStatus(message.ok ? (state.game === 'word' ? 'Kelimen kaydedildi.' : 'Gönderildi.') : message.error);
    },
    onInk: receiveInk,
    onChat: receiveChat,
    onNicknameError: notify,
    onError: error => {
      if (guest !== room) return;
      room.close();
      guest = null;
      state = null;
      joining = false;
      autoJoining = false;
      reconnecting = false;
      joinError = error;
      show('join');
    },
  });
  guest = room;
  room.open();
}

function setState(snapshot) {
  if (snapshot.roundId !== state?.roundId || snapshot.stage !== state?.stage || snapshot.round?.card !== state?.round?.card) {
    pending = false;
    sentGuess = undefined;
    clearTimeout(pendingTimer);
    memoryInput = [];
    mazePath = [MAZE_START];
    challengeInput = [];
    nextNumber = 1;
    countAt = null;
    if (snapshot.stage === 'answer') roundAt = performance.now();
  }
  state = snapshot;
  receivedAt = performance.now();
}

function lobby() {
  const players = state.players.filter(player => player.online);
  const { capacity, credits, mode, stake, unlimited } = state.settings;
  const pool = gamePool(state.settings);
  const minimum = minPlayers(state.settings);
  const ready = players.filter(player => player.ready);
  const enough = players.length >= minimum;
  return `<div class="lobby-layout">
    <section class="lobby-main">
      <h1 id="room-heading" tabindex="-1">Oyun odası</h1>
      <p class="intro">Herkes masaya oturduğunda partiyi başlat.</p>
      <div class="room-plan"><h2>Parti planı</h2>
        <dl class="summary-list"><div><dt>Tur sayısı</dt><dd>${unlimited ? 'Sınırsız' : state.total}</dd></div>
          <div><dt>Oyunlar</dt><dd>${esc(describePool(state.settings, pool))}</dd></div>
          <div><dt>Giriş</dt><dd>${credits ? `${formatNumber(stake)} kredi` : 'Ücretsiz'}</dd></div></dl>
        ${mode === 'manual' ? `<ul class="queue-list">${pool.map(game => `<li>${gameIcon(game)} <strong>${game.name}</strong></li>`).join('')}</ul>` : ''}
        <p class="form-hint">Oyunları masa oylar. Peş peşe puan alanlar seri bonusu kazanır.${unlimited ? '' : ' Finalde taban puan %50 artar.'}</p>
        ${credits ? `<p class="credit-summary">${ready.length}/${players.length} oyuncu hazır. Hazır olanların toplamı <strong>${formatNumber(ready.length * stake)} kredi</strong>. Oda kasası <strong>${formatNumber(state.roomBank)} kredi</strong>.</p>` : ''}
        <button class="button primary" data-action="start" ${!enough || credits && ready.length !== players.length ? 'disabled' : ''}>Partiyi başlat</button>
        <p class="form-hint" aria-live="polite">${!enough ? `Parti için en az ${minimum} oyuncu gerekir.` : credits && ready.length !== players.length ? 'Bütün oyuncular giriş tutarını telefonundan onaylamalı.' : 'Masa hazır.'}</p>
      </div>
    </section>
    <aside class="lobby-side">
      <section class="invite-card" aria-labelledby="invite-title">
        <h2 id="invite-title">Arkadaşlarını çağır</h2><p>Telefon kamerasıyla kodu okut.</p>
        <div id="invite-qr" class="invite-qr"></div>
        <span class="invite-code-label">Oda kodu</span><strong class="invite-code">${esc(state.code)}</strong>
        <button class="button secondary" data-action="copy-link">${icon('link', 19)} Davet bağlantısını kopyala</button>
        <input id="invite-link" class="share-link" aria-label="Davet bağlantısı" readonly hidden value="${esc(inviteUrl(state.code, true))}">
      </section>
      <section class="roster-card" aria-labelledby="roster-title">
        <h2 id="roster-title">Oyuncular <span>${players.length}/${capacity}</span></h2>
        ${state.players.length ? leaderboard(state.players, false, credits) : '<p>Henüz kimse katılmadı.</p>'}
      </section>
    </aside>
  </div>`;
}

function renderHost() {
  const inLobby = state.stage === 'lobby';
  const focused = document.activeElement;
  const restoreAction = main.contains(focused) ? focused.closest('[data-action]') : null;
  main.innerHTML = `<div class="site-shell room-page">
    ${hostSignal ? '' : '<div class="connection-banner" role="status">Oda servisine yeniden bağlanılıyor. Mevcut oyuncular oyuna devam edebilir.</div>'}
    ${inLobby ? lobby() : hostGame()}
  </div>`;
  if (inLobby) drawQr();
  installDrawing();
  scrollChat();
  if (restoreAction) {
    const replacement = [...main.querySelectorAll('[data-action]')].find(element => element.dataset.action === restoreAction.dataset.action && element.dataset.game === restoreAction.dataset.game);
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

function roundPrompt() {
  if (state.game === 'rail' && state.stage === 'rail-run') return 'Tren yola çıktı';
  if (state.game === 'signal') {
    if (state.stage === 'signal-plan') return 'Röleler sessiz';
    return state.stage === 'signal-report' ? 'Rapor zamanı' : 'Son oylama';
  }
  return state.game === 'impostor' && state.stage === 'compose' ? 'Anlatıcı cümlelerini yazıyor' : state.round.prompt;
}

function roundOutcome() {
  if (state.game === 'rail') return railOutcome(state);
  return state.game === 'signal' ? signalOutcome(state) : outcome(state);
}

function roundIdentity(game) {
  const badge = game ? gameIcon(game) : `<span class="game-icon tone-mint">${icon('tiles')}</span>`;
  return `<span class="round-game">${badge}<span>${game?.name || 'Oyun oylaması'}<small>${roundLabel(state)}${state.round?.topic ? ` · ${esc(state.round.topic)}` : ''}</small></span></span>`;
}

function hostGame() {
  const game = gameById(state.game);
  if (state.stage === 'finished') return `<div class="finished-page entry-card">
    <span class="game-icon tone-mint">${icon('award')}</span><h1 id="room-heading" tabindex="-1">Parti sıralaması</h1>
    ${finishSummary(state)}
    ${leaderboard(state.players.filter(player => player.inMatch), true)}
    ${creditResult(state.settlement)}
    <button class="button primary" data-action="lobby">Oyun odasına dön</button>
  </div>`;
  const lead = state.players.find(player => player.id === state.round?.lead);
  const voting = state.stage === 'game-vote' || state.stage === 'quiz-topic';
  return `<div class="host-game-layout">
    <section class="host-board arena-board" data-stage="${state.stage}">
      <div class="round-top">${roundIdentity(game)}${roundClock(state)}</div>
      ${roundChip(state)}
      <h1 id="room-heading" tabindex="-1">${state.stage === 'result' ? 'Tur sonucu' : state.stage === 'game-vote' ? 'İlk oyunu masa seçiyor' : voting ? 'Masa konuyu seçiyor' : esc(roundPrompt())}</h1>
      ${voting ? `${ballotMarkup(state)}<p class="ballot-status" data-ballot-line>${ballotLine(state)}</p>` : state.stage === 'result' ? `${state.game === 'quiz' ? quizOptions(state.round.options, false, state.result.correct) : roundOutcome()}
        ${resultControls(state)}${resultRows(state)}${state.game === 'draw' ? drawingCanvas() : ''}` : `
        ${state.game === 'quiz' ? quizOptions(state.round.options) : state.round.options?.length ? `<div class="host-options">${state.round.options.map(option => `<span>${esc(option)}</span>`).join('')}</div>` : ''}
        ${state.round.letters ? letters(state.round.letters) : ''}
        ${state.round.pattern ? pattern(state.round.pattern) : ''}
        ${state.game === 'draw' ? drawingCanvas() : ''}
        ${state.game === 'maze' ? mazeBoard(state.round.grid) : ''}
        ${state.game === 'taboo' ? '<p class="intro">Anlatıcıyı dinle, tahminini telefonundan gönder.</p>' : ''}
        ${state.game === 'bluff' && state.stage === 'compose' ? `<p class="intro">${state.round.bluffCount} oyuncu blöfünü yazdı.</p>` : ''}
        ${state.game === 'signal' ? signalHost(state) : ''}
        ${state.game === 'rail' ? railHost(state) : ''}
        ${lead ? `<p class="storyteller">${state.game === 'draw' ? 'Çizer' : 'Anlatıcı'} <strong>${esc(lead.name)}</strong></p>` : ''}
        ${state.stage === 'answer' ? '<p class="progress-text" data-progress></p>' : ''}`}
    </section>
    <aside class="game-sidebar roster-card arena-race">${isGuessGame(state.game) ? chatLog(state.round.chat) : ''}<h2>${state.stage === 'result' && state.finalRound ? 'Parti sıralaması' : 'Parti puanı'}</h2>${leaderboard(state.players.filter(player => player.inMatch), true)}
      ${state.settings.credits ? `<p class="credit-summary">Havuz <strong>${formatNumber(state.pot)} kredi</strong></p>` : ''}
      <button class="button subtle" data-action="stop-game">Partiyi bitir</button>
    </aside>
  </div>`;
}

function renderPlayer() {
  const key = `${state.stage}:${state.roundId}:${state.self?.answered}:${state.self?.word}:${state.self?.bluff}:${state.self?.signal?.plan}:${Boolean(state.self?.signal?.report)}:${state.round?.card}:${reconnecting}`;
  if (previousView === key && !['lobby', 'finished'].includes(state.stage)) {
    syncBallot();
    const reports = main.querySelector('[data-signal-reports]');
    if (reports && Number(reports.dataset.signalReports) !== state.round.signal.reports.length) {
      reports.dataset.signalReports = state.round.signal.reports.length;
      reports.innerHTML = signalReports(state);
    }
    updateTimer();
    return;
  }
  const oldKey = previousView;
  const wordFocused = document.activeElement?.id === 'word-answer' && state.game === 'word' && state.stage === 'answer';
  const nicknameFocused = document.activeElement?.id === 'player-nickname' && nicknameDraft !== null && state.stage === 'lobby';
  const readyFocused = document.activeElement?.dataset.action === 'credit-ready' && state.stage === 'lobby';
  previousView = key;
  const content = reconnecting ? `<h1 id="player-heading" tabindex="-1">Yeniden bağlanılıyor</h1><p class="intro">Bağlantı kurulunca masaya döneceksin.</p>` : playerContent();
  main.innerHTML = `<div class="site-shell controller"><section class="controller-panel arena-board" data-stage="${state.stage}">${content}</section></div>`;
  installDrawing();
  scrollChat();
  if (wordFocused && !reconnecting) document.querySelector('#word-answer')?.focus({ preventScroll: true });
  else if (nicknameFocused && !reconnecting) document.querySelector('#player-nickname')?.focus({ preventScroll: true });
  else if (readyFocused && !reconnecting) document.querySelector('[data-action="credit-ready"]')?.focus({ preventScroll: true });
  else if (oldKey && oldKey.split(':').slice(0, 2).join(':') !== key.split(':').slice(0, 2).join(':')) {
    window.scrollTo(0, 0);
    document.querySelector('#player-heading')?.focus({ preventScroll: true });
  }
  else if (oldKey && state.stage === 'answer' && state.self.answered && state.game !== 'draw') document.querySelector('#player-heading')?.focus({ preventScroll: true });
  updateTimer();
}

function playerContent() {
  if (state.stage === 'lobby') return `<span class="game-icon tone-mint">${icon('people')}</span>
    <h1 id="player-heading" tabindex="-1">Masadasın, ${esc(state.self.name)}.</h1>
    <p class="intro">Moderatör partiyi başlattığında bu ekran değişecek.</p>
    ${nicknameDraft === null ? '<button class="nickname-link" data-action="nickname-edit">Takma adını değiştir</button>' :
      `<form id="nickname-form" class="guess-form"><label class="sr-only" for="player-nickname">Takma ad</label>
      <input id="player-nickname" name="name" required maxlength="22" autocomplete="nickname" value="${esc(nicknameDraft)}"><button type="submit" class="button primary">Kaydet</button></form>`}
    ${state.settings.credits ? `<section class="credit-ready" aria-labelledby="credit-ready-title"><h2 id="credit-ready-title">Kredili oda</h2>
      <p>Bakiyen <strong>${formatNumber(state.self.balance)} kredi</strong>. Parti başlayınca giriş için ${formatNumber(state.settings.stake)} kredi yatırılır. Oda payı %${ROOM_FEE}.</p>
      <button class="button ${state.self.ready ? 'secondary' : 'primary'}" data-action="credit-ready" ${state.self.balance < state.settings.stake ? 'disabled' : ''}>${state.self.ready ? 'Hazırım · Geri al' : `${formatNumber(state.settings.stake)} krediyle hazırım`}</button>
      ${state.self.balance < state.settings.stake ? '<p class="form-hint">Bu giriş için bakiyen yetersiz.</p>' : ''}</section>` : ''}
    <div class="player-roster"><h2>Odadakiler</h2>${leaderboard(state.players, false, state.settings.credits)}</div>`;
  const game = gameById(state.game);
  if (state.stage === 'finished') return `<span class="game-icon tone-mint">${icon('award')}</span><h1 id="player-heading" tabindex="-1">Parti sıralaması</h1>
    ${finishSummary(state)}${leaderboard(state.players.filter(player => player.inMatch), true)}${creditResult(state.settlement)}
    ${state.settings.credits ? `<p class="form-hint">Bakiyen <strong>${formatNumber(state.self.balance)} kredi</strong></p>` : ''}<p class="form-hint">Moderatörün oyun odasına dönmesi bekleniyor.</p>`;
  const roundTop = `<div class="round-top">${roundIdentity(game)}${roundClock(state)}</div>${roundChip(state)}`;
  return `${roundTop}${playerRound()}<p class="form-status" id="answer-status" role="status"></p>`;
}

function playerRound() {
  const { self, round, stage, game, result } = state;
  if (stage === 'result') {
    const own = result.rows.find(row => row.id === self.id);
    return `<h1 id="player-heading" tabindex="-1">Tur sonucu</h1>${personalScore(state, own)}
      ${resultControls(state, true)}${roundOutcome()}`;
  }
  if (stage === 'game-vote' || stage === 'quiz-topic') return `<h1 id="player-heading" tabindex="-1">${stage === 'game-vote' ? 'Hangi oyunla açıyoruz?' : 'Sorunun konusunu seç'}</h1>
    ${ballotMarkup(state, self.eligible)}<p class="ballot-status" data-ballot-line>${ballotLine(state)}</p>`;
  if (!self.eligible) {
    const next = state.settings.credits && !state.players.find(player => player.id === self.id)?.inMatch ? 'partide' : 'turda';
    return `<h1 id="player-heading" tabindex="-1">Sonraki ${next} oynayabilirsin</h1><p class="intro">Bu tur için ortak ekranı takip edebilirsin.</p>`;
  }
  if (game === 'signal') return signalPhone(state);
  if (game === 'rail') return railPhone(state);
  if (stage === 'compose' && game === 'bluff') return bluffForm(state);
  if (stage === 'compose') return round.lead === self.id ? composeForm() : `<h1 id="player-heading" tabindex="-1">Anlatıcı cümlelerini yazıyor</h1>
    <p class="intro">${esc(state.players.find(player => player.id === round.lead)?.name)} birazdan üç cümle paylaşacak.</p>`;
  if (isGuessGame(game)) return guessingRound();
  if (self.answered && game !== 'word') return answerReceipt(state);
  if (round.lead === self.id) return '<h1 id="player-heading" tabindex="-1">Masa tahmin yapıyor</h1><p class="intro">Oyuncular yalanını bulmaya çalışıyor.</p>';

  const heading = `<h1 id="player-heading" tabindex="-1">${esc(round.prompt)}</h1>`;
  if (game === 'maze') return `${heading}<p class="intro">Bitişik kareye dokun veya yönleri kullan.</p>${mazeBoard(round.grid, mazePath)}${mazeControls()}`;
  if (game === 'bluff') return `${heading}<p class="intro">Hangisi gerçek cevap?</p><div class="player-options">${round.options.map((option, index) => {
    const mine = self.ownBait.includes(index);
    return `<button class="answer-choice" data-action="answer" data-value="${index}" ${mine ? 'disabled' : ''}>${esc(option)}${mine ? '<small>Kendi blöfün</small>' : ''}</button>`;
  }).join('')}</div>`;
  if (game === 'quiz') return `${heading}${quizOptions(round.options, true)}`;
  if (game === 'memory') return `${heading}${stage === 'cue' ? pattern(round.pattern) : `<div id="memory-slots" aria-label="Seçtiğin dizi"></div>
    ${symbolButtons()}<div class="memory-actions"><button class="button secondary" data-action="memory-undo">Sonuncuyu sil</button>
    <button class="button primary" data-action="memory-send" disabled>Gönder</button></div>`}`;
  if (game === 'closest') return `${heading}<form id="estimate-form" class="stack-form"><label for="estimate-answer">Tahminin (${esc(round.unit)})</label>
    <input id="estimate-answer" name="answer" type="text" inputmode="decimal" autocomplete="off" maxlength="18" required placeholder="Örn. 1250">
    <button class="button primary" type="submit">Tahmini gönder</button></form>`;
  if (game === 'word') return `${heading}${letters(round.letters)}<form id="word-form" class="stack-form"><label for="word-answer">Kelimen</label>
    <input id="word-answer" name="answer" maxlength="15" required placeholder="Harflerle bir kelime yaz" autocomplete="off" autocapitalize="none" spellcheck="false">
    <button class="button primary" type="submit">Kelimeyi gönder</button></form>
    ${self.word ? `<p class="form-hint">Kayıtlı kelimen <strong>${esc(self.word)}</strong>. Daha uzun bir kelime gönderebilirsin.</p>` : ''}`;
  if (['sort', 'sum', 'run', 'timer'].includes(game)) return `${heading}${challengeRound()}`;
  return `${heading}
    <div class="player-options">${round.options.map((option, index) => `<button class="answer-choice" data-action="answer" data-value="${index}">${esc(option)}</button>`).join('')}</div>`;
}

function challengeRound() {
  const { game, round } = state;
  if (game === 'timer') return `<p class="intro">Düğmeye dokunduğunda saymaya başla. Hazır olduğunda tekrar dokun.</p>
    <button class="reaction-pad" data-action="timer">Saymaya başla</button>`;
  if (game === 'run') return `<p class="intro" id="run-progress">Sıradaki sayı <strong>1</strong></p><div class="challenge-grid" aria-label="Sayı tahtası" role="group">${round.grid.map(value => `<button class="challenge-tile" data-action="run" data-value="${value}">${value}</button>`).join('')}</div>`;
  const sort = game === 'sort';
  const items = sort ? round.options : round.grid;
  return `<p class="form-hint" id="challenge-progress">${sort ? 'Öğelere hedef sırayla dokun.' : 'Tahtadan üç ayrı sayı seç.'}</p>
    <div class="${sort ? 'player-options sorted-options' : 'challenge-grid four'}" role="group" aria-label="Seçenekler">${items.map((value, index) =>
      `<button type="button" class="${sort ? 'answer-choice' : 'challenge-tile'}" data-action="challenge-pick" data-value="${index}" aria-pressed="false"><span>${esc(value)}</span>${sort ? '<span data-order aria-hidden="true"></span>' : ''}</button>`).join('')}
    </div><div class="memory-actions"><button class="button secondary" data-action="challenge-undo" disabled>Son seçimi geri al</button><button class="button primary" data-action="challenge-send" disabled>Gönder</button></div>`;
}

function guessingRound() {
  const { game, round, self } = state;
  const leading = round.lead === self.id;
  const drawing = game === 'draw';
  const activity = drawing ? `${leading ? `<p class="intro">Çizeceğin kelime <strong class="drawing-secret">${esc(self.secret)}</strong></p>` : ''}
    ${drawingCanvas(leading)}${leading ? '<button class="button secondary draw-clear" data-action="clear-ink">Çizimi temizle</button>' : ''}` :
    leading ? tabooCard(self.secret, self.blocked, round.card) : `<p class="intro">${esc(state.players.find(player => player.id === round.lead)?.name)} kelimeyi sesli anlatıyor.</p>`;
  return `<h1 id="player-heading" tabindex="-1">${leading ? drawing ? 'Çizme sırası sende' : 'Anlatma sırası sende' : drawing ? 'Çizimde ne var?' : 'Kelimeyi bul'}</h1>
    ${activity}
    ${chatLog(round.chat)}
    ${leading ? '' : self.answered ? `<p class="draw-success">Doğru bildin. <strong>+${self.drawPoints} puan</strong></p>` :
      `<form class="guess-form" id="drawing-form"><label class="sr-only" for="drawing-guess">Tahminin</label><input id="drawing-guess" name="answer" maxlength="64" autocomplete="off" enterkeyhint="send" placeholder="Tahminini yaz" required>
      <button class="button primary" type="submit">Gönder</button></form>`}`;
}

function scrollChat() {
  const log = main.querySelector('.chat-log');
  if (log) log.scrollTop = log.scrollHeight;
}

function receiveChat({ roundId, entry }) {
  if (!isGuessGame(state?.game) || state.stage !== 'answer' || state.roundId !== roundId) return;
  state.round.chat.push(entry);
  if (state.round.chat.length > CHAT_LIMIT) state.round.chat.shift();
  const log = main.querySelector('.chat-log');
  if (!log) return;
  const latest = log.scrollHeight - log.scrollTop - log.clientHeight < 36;
  main.querySelector('.chat-empty')?.remove();
  log.insertAdjacentHTML('beforeend', chatLine(entry));
  if (log.children.length > CHAT_LIMIT) log.firstElementChild.remove();
  if (latest) scrollChat();
}

function moveMaze(next) {
  const current = mazePath.at(-1);
  if (state?.game !== 'maze' || state.stage !== 'answer' || state.self.answered || current === MAZE_EXIT) return;
  if (!mazeStep(state.round.grid, current, next)) {
    answerStatus('Bu yönde duvar var.');
    return;
  }
  answerStatus('');
  const prior = mazePath.lastIndexOf(next);
  if (prior >= 0) mazePath.splice(prior + 1);
  else mazePath.push(next);
  for (const button of main.querySelectorAll('[data-action="maze-cell"]')) {
    const index = Number(button.dataset.value);
    button.classList.toggle('runner', index === next);
    button.classList.toggle('trail', mazePath.includes(index));
    button.disabled = next === MAZE_EXIT || !mazeStep(state.round.grid, next, index);
  }
  if (next === MAZE_EXIT) {
    main.querySelector('[data-action="maze-finish"]').hidden = false;
    submitAnswer(mazePath);
  }
}

function installDrawing() {
  const canvas = main.querySelector('[data-drawing]');
  clearDrawing = undefined;
  if (!canvas) return;
  paintInk(canvas, state.round.ink);
  const roundId = state.roundId;
  clearDrawing = bindDrawing(canvas, ink => {
    if (!guest?.transmit('draw', { roundId, ink })) answerStatus('Bağlantı yok. Yeniden bağlanınca tekrar dene.');
  });
}

function receiveInk({ roundId, ink }) {
  if (state?.game !== 'draw' || state.stage !== 'answer' || state.roundId !== roundId) return;
  if (ink === null) state.round.ink = [];
  else state.round.ink.push(...ink);
  paintInk(main.querySelector('[data-drawing]'), ink);
}

window.addEventListener('oyunluk:theme', () => {
  const canvas = main.querySelector('[data-drawing]');
  if (!canvas) return;
  paintInk(canvas, null);
  paintInk(canvas, state.round.ink);
});

function updateChallenge() {
  const size = state.game === 'sum' ? 3 : state.round.options.length;
  const full = challengeInput.length === size;
  for (const button of main.querySelectorAll('[data-action="challenge-pick"]')) {
    const selection = challengeInput.indexOf(Number(button.dataset.value));
    button.setAttribute('aria-pressed', String(selection >= 0));
    const label = button.querySelector('[data-order]');
    if (label) label.textContent = selection < 0 ? '' : String(selection + 1);
  }
  main.querySelector('#challenge-progress').textContent = `${challengeInput.length} / ${size} seçim`;
  main.querySelector('[data-action="challenge-undo"]').disabled = challengeInput.length === 0;
  main.querySelector('[data-action="challenge-send"]').disabled = !full;
}

function composeForm() {
  return `<h1 id="player-heading" tabindex="-1">Sıra sende</h1><p class="intro">Kendin hakkında üç cümle yaz ve yalan olanı işaretle.</p>
    <form id="compose-form" class="stack-form"><fieldset><legend>Yalan olan cümleyi seç</legend>
      ${[0, 1, 2].map(index => `<div class="statement"><label class="lie-option" title="Bu cümle yalan"><input type="radio" name="lie" value="${index}" required aria-label="${index + 1}. cümle yalan"></label>
        <input name="line" aria-label="${index + 1}. cümle" required maxlength="100" placeholder="${index + 1}. cümle"></div>`).join('')}
    </fieldset><button class="button primary" type="submit">Cümleleri paylaş</button></form>`;
}

function updateTimer() {
  const timer = main.querySelector('[data-timer]');
  if (timer && state?.remaining !== null) {
    const remaining = Math.max(0, state.remaining - (performance.now() - receivedAt));
    const label = `${Math.ceil(remaining / 1000)} sn`;
    if (timer.textContent !== label) timer.textContent = label;
    main.querySelector('[data-clock-fill]')?.style.setProperty('--time-left', remaining / state.duration);
  }
  const progress = main.querySelector('[data-progress]');
  if (progress && state?.round) progress.textContent = `${state.round.answerCount}/${state.round.answerTarget} ${state.game === 'draw' ? 'oyuncu bildi' : 'cevap alındı'}`;
  const slots = main.querySelector('#memory-slots');
  if (slots && !slots.hasChildNodes()) updateMemory();
}

function syncBallot() {
  const ballot = state.ballot;
  if (!ballot) return;
  const status = main.querySelector('[data-ballot-line]');
  if (status) status.textContent = ballotLine(state);
  for (const counter of main.querySelectorAll('[data-vote-count]')) counter.textContent = `${ballot.counts[counter.dataset.voteCount]} oy`;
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

function updateMemory() {
  const slots = main.querySelector('#memory-slots');
  if (!slots) return;
  const left = state.round.patternLength - memoryInput.length;
  slots.innerHTML = `<div class="memory-count">${memoryInput.length} / ${state.round.patternLength} simge</div>${pattern(memoryInput)}`;
  main.querySelector('[data-action="memory-send"]').disabled = left !== 0;
  main.querySelector('[data-action="memory-undo"]').disabled = memoryInput.length === 0;
  for (const button of main.querySelectorAll('[data-action="symbol"]')) button.disabled = left === 0;
}

function answerStatus(message) {
  const area = main.querySelector('#answer-status');
  if (area) area.textContent = message;
}

function submitAnswer(answer, type = 'answer') {
  if (!guest || !state || pending) return false;
  if (!guest.transmit(type, { roundId: state.roundId, value: answer, card: type === 'guess' ? state.round.card : undefined })) {
    answerStatus('Bağlantı yok. Yeniden bağlanınca tekrar dene.');
    return false;
  }
  answerStatus('Gönderiliyor…');
  if (type === 'guess') sentGuess = answer;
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
  host?.close();
  guest?.close();
  host = guest = state = null;
  openingRoom = joining = autoJoining = reconnecting = pending = false;
  nicknameDraft = null;
  clearTimeout(pendingTimer);
}

function leaveRoom() {
  const message = page === 'host' ? 'Odayı kapatırsan tüm oyuncuların bağlantısı kesilecek. Odayı kapatmak istiyor musun?' : 'Bu odadan ayrılmak istiyor musun?';
  if (!window.confirm(message)) return;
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

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { action, game, value, section } = target.dataset;
  if (target instanceof HTMLAnchorElement && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  switch (action) {
    case 'home': goHome(); break;
    case 'section': scrollToSection(section); break;
    case 'open-room': target.closest('dialog')?.close(); openSetup(game); break;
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
    case 'filter':
      group = target.dataset.group;
      document.querySelector('#game-grid').innerHTML = gameCards(group, catalogQuery);
      for (const item of main.querySelectorAll('[data-action="filter"]')) item.setAttribute('aria-pressed', String(item === target));
      break;
    case 'detail': showGameGuide(game); break;
    case 'close-guide': target.closest('dialog')?.close(); break;
    case 'pick-game':
      updateSetup({ games: settings.games.includes(game) ? settings.games.filter(id => id !== game) : [...settings.games, game] }, true);
      break;
    case 'pick-group':
      updateSetup({ groups: settings.groups.includes(value) ? settings.groups.filter(type => type !== value) : [...settings.groups, value] }, true);
      break;
    case 'start':
      if (host.game.start()) host.publish();
      break;
    case 'cast-vote':
      if (!guest.transmit('vote', { roundId: state.roundId, choice: value })) notify('Oy gönderilemedi. Bağlantını kontrol et.');
      else for (const item of main.querySelectorAll('[data-action="cast-vote"]')) item.setAttribute('aria-pressed', String(item === target));
      break;
    case 'credit-ready':
      if (!guest.transmit('ready', { ready: !state.self.ready })) notify('Bağlantı yok. Yeniden bağlanınca tekrar dene.');
      break;
    case 'nickname-edit':
      nicknameDraft = state.self.name;
      renderPlayer();
      document.querySelector('#player-nickname')?.focus();
      document.querySelector('#player-nickname')?.select();
      break;
    case 'next-ready':
      if (!guest.transmit('next-ready', { roundId: state.roundId })) notify('Hazır durumu gönderilemedi. Bağlantını kontrol et.');
      else { target.disabled = true; target.textContent = 'Onaylanıyor…'; }
      break;
    case 'stop-game':
      if (window.confirm('Partiyi bitirip tamamlanan turların sıralamasını görmek istiyor musun?')) {
        host.game.finish('Moderatör partiyi bitirdi.');
        host.publish();
      }
      break;
    case 'lobby': host.game.lobby(); host.publish(); break;
    case 'copy-link': void copyLink(); break;
    case 'leave': leaveRoom(); break;
    case 'answer':
      if (submitAnswer(Number(value))) target.classList.add('answer-pending');
      break;
    case 'clear-ink': clearDrawing?.(); break;
    case 'taboo-pass':
      if (!guest.transmit('taboo-pass', { roundId: state.roundId, card: state.round.card })) answerStatus('Kart değişmedi. Bağlantını kontrol et.');
      break;
    case 'maze-cell': moveMaze(Number(value)); break;
    case 'maze-dir': moveMaze(mazePath.at(-1) + Number(value)); break;
    case 'maze-finish': submitAnswer(mazePath); break;
    case 'run':
      if (Number(value) !== nextNumber) answerStatus(`Sıradaki sayı ${nextNumber}.`);
      else {
        target.disabled = true;
        nextNumber++;
        if (nextNumber > 9) submitAnswer(Math.round(performance.now() - roundAt));
        else {
          answerStatus('');
          document.querySelector('#run-progress strong').textContent = nextNumber;
        }
      }
      break;
    case 'timer':
      if (pending) break;
      if (countAt === null) {
        countAt = performance.now();
        target.textContent = 'Durdur';
        target.classList.add('go');
      } else submitAnswer(Math.round(performance.now() - countAt));
      break;
    case 'challenge-pick': {
      const option = Number(value);
      const selected = challengeInput.indexOf(option);
      const limit = state.game === 'sum' ? 3 : state.round.options.length;
      if (selected >= 0) challengeInput.splice(selected, 1);
      else if (challengeInput.length < limit) challengeInput.push(option);
      updateChallenge();
      break;
    }
    case 'challenge-undo': challengeInput.pop(); updateChallenge(); break;
    case 'challenge-send': submitAnswer([...challengeInput]); break;
    case 'symbol':
      if (memoryInput.length < state.round.patternLength) memoryInput.push(Number(value));
      updateMemory();
      break;
    case 'memory-undo': memoryInput.pop(); updateMemory(); break;
    case 'memory-send': submitAnswer(memoryInput); break;
  }
});

document.addEventListener('submit', event => {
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
    const name = String(data.get('name')).trim();
    if (!name) notify('Takma adını yaz.');
    else if (name === state.self.name) { nicknameDraft = null; renderPlayer(); }
    else if (!guest.transmit('nickname', { name })) notify('Bağlantı yok. Yeniden bağlanınca tekrar dene.');
    return;
  }
  if (form.id === 'word-form') submitAnswer(String(data.get('answer')));
  if (form.id === 'bluff-form') submitAnswer(String(data.get('answer')));
  if (form.id === 'rail-form') submitAnswer(Number(data.get('switch')));
  if (form.id === 'signal-plan-form') submitAnswer({ phase: 'plan', relay: Number(data.get('relay')) });
  if (form.id === 'signal-report-form') submitAnswer({ phase: 'report', relay: Number(data.get('relay')), bad: data.get('claim') === 'bad' });
  if (form.id === 'signal-vote-form') submitAnswer({ phase: 'vote', relay: Number(data.get('relay')), suspect: String(data.get('suspect')) });
  if (form.id === 'drawing-form') submitAnswer(String(data.get('answer')), 'guess');
  if (form.id === 'estimate-form') {
    const raw = String(data.get('answer')).trim().replace(',', '.');
    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) answerStatus('Sayıyı binlik ayırıcı olmadan yaz. Örneğin 1250.');
    else submitAnswer(Number(raw));
  }
  if (form.id === 'compose-form') submitAnswer({ lines: data.getAll('line'), lie: Number(data.get('lie')) });
});

document.addEventListener('input', event => {
  if (event.target.id === 'catalog-query') {
    catalogQuery = event.target.value;
    document.querySelector('#game-grid').innerHTML = gameCards(group, catalogQuery);
  }
  if (event.target.id === 'join-code') event.target.value = cleanCode(event.target.value);
  if (event.target.id === 'player-nickname') nicknameDraft = event.target.value;
  if (page !== 'setup' || openingRoom) return;
  if (event.target.id === 'room-stake') updateSetup({ stake: Number(event.target.value) });
  if (event.target.id === 'room-rounds' && event.target.validity.valid) updateSetup({ rounds: event.target.valueAsNumber });
});

document.addEventListener('change', event => {
  const railForm = event.target.closest('#rail-form');
  if (railForm) updateRailPreview(state, railForm);
  if (page !== 'setup' || openingRoom) return;
  const field = event.target;
  if (field.id === 'room-capacity') updateSetup({ capacity: Number(field.value) }, true);
  if (field.id === 'room-unlimited') updateSetup({ unlimited: field.checked });
  if (field.id === 'room-credits') updateSetup({ credits: field.checked });
  if (field.name === 'room-mode') updateSetup({ mode: field.value }, true);
});

document.addEventListener('keydown', event => {
  if (page === 'player' && state?.game === 'maze' && state.stage === 'answer' && !event.target.matches('input, textarea, select')) {
    const direction = { ArrowUp: -MAZE_WIDTH, ArrowDown: MAZE_WIDTH, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (direction) { event.preventDefault(); moveMaze(mazePath.at(-1) + direction); }
  }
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

setInterval(updateTimer, 175);
readRoute();
if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
