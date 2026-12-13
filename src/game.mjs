import { QUIZ_TOPICS } from './quiz.mjs';
import { ANSWER_TIME, CHAT_LIMIT, DECKS, matchesDrawing, normalize, roundFrom, roundScoring, shuffle, timedPoints, validateAnswer } from './rounds.mjs?v=7';
import { ROOM_FEE, STARTING_CREDITS, gamePool, minPlayers, roomSettings } from './settings.mjs?v=7';
import { isGuessGame } from './extra-games.mjs';
import { SIGNAL_PLAN_TIME, SIGNAL_REPORT_TIME, isRelay, prepareSignals, privateSignal } from './signal.mjs';
import { RAIL_RUN_TIME, runRail } from './rail.mjs';

export const PICK_TIME = 6000;
const QUIZ_CHOICES = ['random', ...QUIZ_TOPICS.map(topic => topic.id)];

function placements(players) {
  return new Map(players.map(player => [player.id, 1 + players.filter(other => other.gameScore > player.gameScore).length]));
}

export class PartyGame {
  constructor(code, settings) {
    this.code = code;
    this.settings = roomSettings(settings);
    this.players = new Map();
    this.stage = 'lobby';
    this.roundId = 0;
    this.game = null;
    this.roomBank = 0;
  }

  addPlayer(id, name) {
    const existing = this.players.get(id);
    if (existing) {
      existing.online = true;
      return;
    }
    this.players.set(id, { id, name, online: true, score: 0, gameScore: 0, streak: 0, balance: STARTING_CREDITS, ready: false });
  }

  canJoin(id) {
    const seated = new Set(this.onlinePlayers().map(player => player.id));
    if (this.settings.credits && this.stage !== 'lobby' && this.stage !== 'finished') {
      for (const entrant of this.entrants) seated.add(entrant);
    }
    return seated.has(id) || seated.size < this.settings.capacity;
  }

  setOffline(id, left = false) {
    const player = this.players.get(id);
    if (!player) return;
    player.online = false;
    if (left && this.stage === 'lobby') player.ready = false;
  }

  changeName(id, name) {
    const player = this.players.get(id);
    if (this.stage !== 'lobby' || !player?.online) return false;
    player.name = name;
    return true;
  }

  onlinePlayers() {
    return [...this.players.values()].filter(player => player.online);
  }

  setReady(id, ready) {
    const player = this.players.get(id);
    if (!this.settings.credits || this.stage !== 'lobby' || !player?.online || typeof ready !== 'boolean') return false;
    if (ready && player.balance < this.settings.stake) return false;
    player.ready = ready;
    return true;
  }

  start(now = Date.now()) {
    const online = this.onlinePlayers();
    if (this.stage !== 'lobby' || online.length < minPlayers(this.settings) || !gamePool(this.settings, online.length).length) return false;
    const { credits, stake } = this.settings;
    if (credits && !online.every(player => player.ready && player.balance >= stake)) return false;

    this.index = 0;
    this.played = new Set();
    this.decks = new Map();
    this.quizTopics = [];
    this.lastQuizTopic = null;
    this.gameCounts = new Map();
    this.entrants = new Set(online.map(player => player.id));
    this.matchPlayers = new Set(this.entrants);
    this.completedRounds = 0;
    this.settlement = null;
    this.pot = credits ? online.length * stake : 0;
    for (const player of this.players.values()) {
      player.gameScore = 0;
      player.streak = 0;
    }
    if (credits) for (const player of online) player.balance -= stake;
    this.gameChoices = this.candidates(online.length);
    if (this.gameChoices.length === 1) this.startRound(this.gameChoices[0], now);
    else {
      this.roundId++;
      this.eligible = new Set(this.entrants);
      this.votes = new Map();
      this.readyToAdvance = new Set();
      this.setWindow('game-vote', now, PICK_TIME);
    }
    return true;
  }

  candidates(count) {
    const pool = gamePool(this.settings, count);
    let candidates = pool.filter(game => !this.played.has(game.id));
    if (!candidates.length) {
      this.played.clear();
      candidates = pool.length > 1 ? pool.filter(game => game.id !== this.game?.id) : pool;
    }
    return shuffle(candidates).slice(0, 3).map(game => game.id);
  }

  participating() {
    return this.onlinePlayers().filter(player => !this.settings.credits || this.entrants.has(player.id));
  }

  voters() {
    return [...this.eligible].filter(id => this.players.get(id)?.online);
  }

  choices() {
    return this.stage === 'quiz-topic' ? QUIZ_CHOICES : this.gameChoices;
  }

  countedVotes(choices, voters) {
    const counts = Object.fromEntries(choices.map(choice => [choice, 0]));
    for (const id of voters) {
      const choice = this.votes.get(id);
      if (Object.hasOwn(counts, choice)) counts[choice]++;
    }
    return counts;
  }

  pickWinner(choices) {
    const counts = this.countedVotes(choices, this.voters());
    const most = Math.max(...Object.values(counts));
    return shuffle(choices.filter(choice => counts[choice] === most))[0];
  }

  vote(id, roundId, choice, now = Date.now()) {
    if (!['game-vote', 'quiz-topic', 'result'].includes(this.stage) || roundId !== this.roundId ||
        now >= this.deadline || !this.eligible.has(id) || !this.players.get(id)?.online ||
        this.readyToAdvance.has(id) || !this.choices().includes(choice)) return false;
    this.votes.set(id, choice);
    if (this.stage !== 'result' && this.voters().every(voter => this.votes.has(voter))) this.resolveVote(now);
    return true;
  }

  markNext(id, roundId, now = Date.now()) {
    if (this.stage !== 'result' || roundId !== this.roundId || !this.eligible.has(id) ||
        !this.players.get(id)?.online || this.readyToAdvance.has(id) || now >= this.deadline) return false;
    this.readyToAdvance.add(id);
    if (this.voters().every(voter => this.readyToAdvance.has(voter))) this.next(now);
    return true;
  }

  resolveVote(now) {
    if (this.stage === 'quiz-topic') {
      if (this.participating().length < this.game.min) return this.finish('Devam etmek için yeterli oyuncu kalmadı.');
      return this.startQuiz(this.pickWinner(QUIZ_CHOICES), now);
    }
    return this.launchChoice(now);
  }

  launchChoice(now) {
    const count = this.participating().length;
    const available = gamePool(this.settings, count).map(game => game.id);
    const choices = this.gameChoices.filter(choice => available.includes(choice));
    const winner = this.pickWinner(choices.length ? choices : this.candidates(count));
    if (winner === undefined) return this.finish('Devam etmek için yeterli oyuncu kalmadı.');
    this.startRound(winner, now);
    return true;
  }

  setWindow(stage, now, duration) {
    this.stage = stage;
    this.duration = duration;
    this.deadline = now + duration;
  }

  drawEntry(id, entries = DECKS[id]) {
    if (!entries) return undefined;
    let deck = this.decks.get(id);
    if (!deck?.length) {
      deck = shuffle(entries);
      this.decks.set(id, deck);
    }
    return deck.pop();
  }

  startRound(gameId, now) {
    const eligible = this.participating();
    const game = gamePool(this.settings, eligible.length).find(candidate => candidate.id === gameId);
    this.game = game;
    this.played.add(game.id);
    this.roundId++;
    this.eligible = new Set(eligible.map(player => player.id));
    for (const id of this.eligible) this.matchPlayers.add(id);
    const gameIndex = this.gameCounts.get(game.id) || 0;
    this.gameCounts.set(game.id, gameIndex + 1);
    this.round = game.id === 'quiz' ? { prompt: 'Sorunun konusunu seç' } : roundFrom(game.id, this.drawEntry(game.id), gameIndex, eligible);
    this.answers = new Map();
    this.votes = new Map();
    this.readyToAdvance = new Set();
    this.result = null;
    this.note = '';
    this.inkAt = -Infinity;
    this.guessAt = new Map();
    if (game.id === 'quiz') {
      this.setWindow('quiz-topic', now, PICK_TIME);
    } else if (game.id === 'impostor') {
      this.setWindow('compose', now, 60000);
    } else if (game.id === 'bluff') {
      this.setWindow('compose', now, 26000);
    } else if (game.id === 'memory') {
      this.setWindow('cue', now, 4500);
    } else if (game.id === 'signal') {
      this.setWindow('signal-plan', now, SIGNAL_PLAN_TIME);
    } else {
      this.openAnswers(now);
    }
  }

  startQuiz(choice, now = Date.now()) {
    if (this.stage !== 'quiz-topic') return false;
    let topic = QUIZ_TOPICS.find(item => item.id === choice);
    if (choice === 'random') {
      if (!this.quizTopics.length) {
        this.quizTopics = shuffle(QUIZ_TOPICS);
        if (this.quizTopics.at(-1).id === this.lastQuizTopic) this.quizTopics.unshift(this.quizTopics.pop());
      }
      topic = this.quizTopics.pop();
    }
    if (!topic) return false;
    this.lastQuizTopic = topic.id;
    this.round = { ...roundFrom('quiz', this.drawEntry(`quiz:${topic.id}`, topic.questions)), topic: topic.name };
    this.openAnswers(now);
    return true;
  }

  openAnswers(now) {
    this.answerStart = now;
    this.setWindow('answer', now, ANSWER_TIME[this.game.id] * 1000);
    if (this.game.id === 'memory') this.round.prompt = 'Diziyi aynı sırayla gir';
  }

  completeAnswers(now) {
    if (this.game.id === 'rail') {
      this.round.railTrip = runRail(this.round, this.answers);
      this.setWindow('rail-run', now, RAIL_RUN_TIME);
    } else this.reveal('', now);
  }

  openSignalReports(now) {
    prepareSignals(this.round, shuffle);
    this.setWindow('signal-report', now, SIGNAL_REPORT_TIME);
  }

  signalMove(id, value, now) {
    const round = this.round;
    const error = (message = 'Bu aşamada geçerli bir seçim yap.') => ({ ok: false, error: message });
    if (!isRelay(value?.relay)) return error('Bir röle seç.');

    if (this.stage === 'signal-plan') {
      if (value.phase !== 'plan' || (id !== round.saboteur && id !== round.watcher)) return error();
      if (round.plans.has(id)) return error('Seçimin kilitlendi.');
      round.plans.set(id, value.relay);
      if (round.plans.size === 2) this.openSignalReports(now);
    } else if (this.stage === 'signal-report') {
      if (value.phase !== 'report' || typeof value.bad !== 'boolean') return error();
      if (round.reports.has(id)) return error('Raporunu zaten yayınladın.');
      round.reports.set(id, { relay: value.relay, bad: value.bad });
      if (this.voters().every(player => round.reports.has(player))) this.openAnswers(now);
    } else if (this.stage === 'answer') {
      if (value.phase !== 'vote' || id === value.suspect || !round.players.includes(value.suspect)) return error('Bir röle ve bir şüpheli seç.');
      if (this.answers.has(id)) return error('Bu tur zaten oy verdin.');
      this.answers.set(id, { value: { relay: value.relay, suspect: value.suspect }, ms: now - this.answerStart });
      if (this.voters().every(player => this.answers.has(player))) this.reveal('', now);
    } else return error();
    return { ok: true };
  }

  compose(value, now) {
    if (!Array.isArray(value?.lines) || value.lines.length !== 3 || !value.lines.every(line => typeof line === 'string')) {
      return { ok: false, error: 'Üç cümleni de yaz.' };
    }
    const lines = value.lines.map(line => line.trim());
    if (lines.some(line => !line || line.length > 100) || new Set(lines.map(normalize)).size !== 3 ||
        !Number.isInteger(value.lie) || value.lie < 0 || value.lie > 2) {
      return { ok: false, error: 'Üç farklı cümle yaz ve yalan olanı işaretle.' };
    }
    const order = shuffle([0, 1, 2]);
    this.round.options = order.map(index => lines[index]);
    this.round.correct = order.indexOf(value.lie);
    this.round.prompt = 'Bu cümlelerden hangisi yalan?';
    this.openAnswers(now);
    return { ok: true };
  }

  writeBluff(id, value, now) {
    const text = typeof value === 'string' && value.length <= 56 ? value.replace(/[\x00-\x1f\x7f]/g, ' ').trim() : '';
    if (!text) return { ok: false, error: 'Kısa bir sahte cevap yaz.' };
    if (this.round.bluffs.has(id)) return { ok: false, error: 'Blöfün zaten kaydedildi.' };
    this.round.bluffs.set(id, text);
    if (this.voters().every(player => this.round.bluffs.has(player))) this.openBluffs(now);
    return { ok: true };
  }

  openBluffs(now) {
    const [correct, ...reserve] = this.round.secret;
    const options = new Map([[normalize(correct), { text: correct, owners: [] }]]);
    for (const [id, text] of this.round.bluffs) {
      const key = normalize(text);
      if (key === normalize(correct)) continue;
      if (options.has(key)) options.get(key).owners.push(id);
      else options.set(key, { text, owners: [id] });
    }
    for (const text of reserve) if (options.size < 3 && !options.has(normalize(text))) options.set(normalize(text), { text, owners: [] });
    const ballot = shuffle([...options.values()]);
    this.round.options = ballot.map(option => option.text);
    this.round.baitOwners = ballot.map(option => option.owners);
    this.round.correct = this.round.options.indexOf(correct);
    this.openAnswers(now);
  }

  submit(id, roundId, value, now = Date.now()) {
    if (roundId !== this.roundId || !this.eligible?.has(id) || !this.players.get(id)?.online) {
      return { ok: false, error: 'Bu tur için cevap alınmıyor.' };
    }
    if (!this.deadline || now >= this.deadline) return { ok: false, error: 'Bu turun süresi doldu.' };
    if (this.game?.id === 'signal') return this.signalMove(id, value, now);
    if (!['answer', 'compose', 'cue'].includes(this.stage)) return { ok: false, error: 'Bu tur için cevap alınmıyor.' };
    const game = this.game.id;
    if (this.stage === 'compose' && game === 'bluff') return this.writeBluff(id, value, now);
    if (this.stage === 'compose' && id === this.round.lead) return this.compose(value, now);
    if (this.stage !== 'answer' || this.round.lead === id || isGuessGame(game)) return { ok: false, error: 'Bu tur için cevap alınmıyor.' };
    if (this.answers.has(id) && game !== 'word') return { ok: false, error: 'Cevabın zaten alındı.' };

    const checked = validateAnswer(game, this.round, value, now - this.answerStart);
    if (!checked.ok) return checked;
    if (game === 'bluff' && this.round.baitOwners[checked.value].includes(id)) return { ok: false, error: 'Kendi yazdığın cevaba oy veremezsin.' };
    if (game === 'word' && (this.answers.get(id)?.value.length || 0) > checked.value.length) {
      return { ok: false, error: 'Daha uzun bir kelimen kayıtlı.' };
    }
    this.answers.set(id, { value: checked.value, ms: now - this.answerStart });
    if (game !== 'word' && this.answeredCount() === this.answererIds().length) this.completeAnswers(now);
    return { ok: true };
  }

  guess(id, roundId, value, now = Date.now(), card) {
    const player = this.players.get(id);
    const game = this.game?.id;
    if (this.stage !== 'answer' || !isGuessGame(game) || roundId !== this.roundId || (game === 'taboo' && card !== this.round.card) ||
        !this.eligible.has(id) || !player?.online || this.round.lead === id || this.answers.has(id) || now >= this.deadline) {
      return { ok: false, error: 'Bu tur için tahmin alınmıyor.' };
    }
    const text = typeof value === 'string' && value.length <= 64 ? value.replace(/[\x00-\x1f\x7f]/g, ' ').trim() : '';
    if (!text) return { ok: false, error: 'Tahminini yaz.' };
    if (now - (this.guessAt.get(id) ?? -Infinity) < 550) return { ok: false, error: 'Bir sonraki tahmin için kısa bir an bekle.' };
    this.guessAt.set(id, now);
    const solved = matchesDrawing(text, this.round.secret);
    const ms = now - this.answerStart;
    const points = solved ? game === 'taboo' ? 100 : timedPoints('draw', ms) : 0;
    const entry = solved ? { name: player.name, points, ms } : { name: player.name, text };
    this.round.chat.push(entry);
    if (this.round.chat.length > CHAT_LIMIT) this.round.chat.shift();
    if (solved) {
      this.answers.set(id, { value: this.round.secret[0], award: points, ms });
      if (game === 'taboo' || this.answeredCount() === this.answererIds().length) this.reveal('', now);
    }
    return { ok: true, entry, solved, points };
  }

  passTaboo(id, roundId, card, now = Date.now()) {
    if (this.stage !== 'answer' || this.game.id !== 'taboo' || this.round.lead !== id || !this.players.get(id)?.online ||
        roundId !== this.roundId || card !== this.round.card || card >= 2 || now >= this.deadline) return false;
    const [word, blocked] = this.drawEntry('taboo');
    Object.assign(this.round, { secret: [word], blocked, card: card + 1, chat: [] });
    this.guessAt.clear();
    return true;
  }

  draw(id, roundId, ink, now = Date.now()) {
    if (this.stage !== 'answer' || this.game.id !== 'draw' || this.round.lead !== id || roundId !== this.roundId ||
        !this.players.get(id)?.online || now >= this.deadline || (ink !== null && now - this.inkAt < 12)) return undefined;
    if (ink === null) {
      this.round.ink = [];
    } else {
      if (!Array.isArray(ink) || !ink.length || ink.length > 40 || !ink.every(point => Array.isArray(point) &&
          point.length === 3 && point.every(Number.isInteger) && point[0] >= 0 && point[0] <= 1000 &&
          point[1] >= 0 && point[1] <= 1000 && (point[2] === 0 || point[2] === 1))) return undefined;
      ink = ink.slice(0, 1800 - this.round.ink.length);
      if (!ink.length) return undefined;
      this.round.ink.push(...ink);
    }
    this.inkAt = now;
    return ink;
  }

  answererIds() {
    return [...this.eligible].filter(id => id !== this.round.lead);
  }

  answeredCount() {
    return this.answererIds().filter(id => this.answers.has(id)).length;
  }

  tick(now = Date.now()) {
    if (['result', 'game-vote', 'quiz-topic'].includes(this.stage)) {
      const voters = this.voters();
      const flags = this.stage === 'result' ? this.readyToAdvance : this.votes;
      if (now < this.deadline && (!voters.length || !voters.every(id => flags.has(id)))) return false;
      return this.stage === 'result' ? this.next(now) : this.resolveVote(now);
    }
    if (!this.deadline || now < this.deadline) return false;
    if (this.stage === 'cue') this.openAnswers(now);
    else if (this.stage === 'signal-plan') this.openSignalReports(now);
    else if (this.stage === 'signal-report') this.openAnswers(now);
    else if (this.stage === 'compose' && this.game.id === 'bluff') this.openBluffs(now);
    else if (this.stage === 'compose') this.reveal('Anlatıcı süre içinde cümlelerini gönderemedi.', now);
    else if (this.stage === 'answer') this.completeAnswers(now);
    else if (this.stage === 'rail-run') this.reveal('', now);
    else return false;
    return true;
  }

  finalRound() {
    return !this.settings.unlimited && this.index + 1 === this.settings.rounds;
  }

  reveal(note = '', now = Date.now()) {
    const { points, result } = roundScoring(this.game.id, this.round, this.answers, this.answererIds().length);
    const participants = [...this.matchPlayers].map(id => this.players.get(id));
    const before = placements(participants);
    if (!note) for (const player of participants) {
      if (!this.eligible.has(player.id)) player.streak = 0;
    }
    const rows = [...this.eligible].map(id => {
      const player = this.players.get(id);
      const answer = this.answers.get(id);
      const base = note ? 0 : Math.max(0, Math.min(100, points(id)));
      if (!note) player.streak = base ? player.streak + 1 : 0;
      const bonus = base ? Math.min(30, Math.max(0, player.streak - 1) * 10) : 0;
      const finalBonus = this.finalRound() ? Math.round(base / 2) : 0;
      const earned = base + bonus + finalBonus;
      player.score += earned;
      player.gameScore += earned;
      return { id, name: player.name, value: answer?.value, ms: answer?.ms, points: earned,
        base, bonus, finalBonus, streak: player.streak };
    }).sort((a, b) => b.points - a.points);
    const after = placements(participants);
    for (const row of rows) {
      row.rank = after.get(row.id);
      row.rankChange = before.get(row.id) - row.rank;
    }
    this.result = { ...result, rows, note };
    if (!note) this.completedRounds++;
    this.gameChoices = this.finalRound() ? [] : this.candidates(this.participating().length);
    this.votes = new Map();
    this.readyToAdvance = new Set();
    this.setWindow('result', now, PICK_TIME);
  }

  next(now = Date.now()) {
    if (this.stage !== 'result') return false;
    if (this.finalRound()) this.finish();
    else {
      this.index++;
      this.launchChoice(now);
    }
    return true;
  }

  settle() {
    if (!this.settings.credits) return null;
    const entrants = [...this.entrants].map(id => this.players.get(id));
    const refunded = this.completedRounds === 0;
    const fee = refunded ? 0 : this.pot * ROOM_FEE / 100;
    const prize = this.pot - fee;
    const bestScore = Math.max(...entrants.map(player => player.gameScore));
    const winners = refunded ? entrants : shuffle(entrants.filter(player => player.gameScore === bestScore));
    const share = Math.floor(prize / winners.length);
    const remainder = prize % winners.length;
    const transfers = winners.map((player, index) => {
      const amount = share + Number(index < remainder);
      player.balance += amount;
      return { id: player.id, name: player.name, amount };
    });
    this.roomBank += fee;
    return { pot: this.pot, fee, prize, refunded, transfers };
  }

  finish(note = '') {
    if (this.stage === 'finished' || this.stage === 'lobby') return false;
    this.settlement = this.settle();
    this.pot = 0;
    this.stage = 'finished';
    this.note = note;
    this.deadline = null;
    return true;
  }

  lobby() {
    if (this.stage !== 'finished') return false;
    this.stage = 'lobby';
    this.game = null;
    this.deadline = null;
    this.round = null;
    this.result = null;
    this.settlement = null;
    this.note = '';
    for (const player of this.players.values()) player.ready = false;
    return true;
  }

  snapshot(id = null, now = Date.now()) {
    const active = ['quiz-topic', 'compose', 'signal-plan', 'signal-report', 'cue', 'answer', 'rail-run', 'result'].includes(this.stage);
    const player = this.players.get(id);
    const ownAnswer = active ? this.answers.get(id) : null;
    const game = this.game?.id;
    const isVote = ['game-vote', 'quiz-topic', 'result'].includes(this.stage);
    const voters = isVote ? this.voters() : [];
    const ballot = isVote ? {
      choices: this.choices(), counts: this.countedVotes(this.choices(), voters), cast: voters.filter(voter => this.votes.has(voter)).length,
      target: voters.length, ready: voters.filter(voter => this.readyToAdvance.has(voter)).length,
      ownVote: this.votes.get(id), ownReady: this.readyToAdvance.has(id),
    } : null;
    const round = active ? {
      prompt: this.round.prompt, options: this.round.options, topic: this.round.topic, letters: this.round.letters, unit: this.round.unit,
      lead: this.round.lead, grid: this.round.grid, target: this.round.target, ink: this.round.ink?.slice(),
      chat: this.round.chat?.slice(), card: this.round.card, bluffCount: this.round.bluffs?.size,
      yard: this.round.yard, switchCount: this.round.switchCount, railTrip: this.round.railTrip,
      signal: game === 'signal' ? {
        plans: this.round.plans.size,
        participants: this.round.players,
        reports: [...this.round.reports].map(([author, claim]) => ({ author, ...claim })),
      } : undefined,
      baitOwners: this.stage === 'result' ? this.round.baitOwners : undefined,
      pattern: this.stage === 'cue' && game === 'memory' ? this.round.pattern : undefined,
      patternLength: this.round.pattern?.length, answerCount: this.answeredCount(), answerTarget: this.answererIds().length,
    } : null;
    const hideTimer = this.stage === 'answer' && game === 'timer' && id !== null;
    const showPlayer = current => current.online || current.score > 0 || current.balance !== STARTING_CREDITS || this.matchPlayers?.has(current.id);
    return {
      stage: this.stage, code: this.code, game, number: this.stage === 'lobby' ? 0 : this.stage === 'finished' ? this.completedRounds : this.index + 1,
      total: this.settings.unlimited ? null : this.settings.rounds, settings: this.settings,
      pot: this.pot || 0, roomBank: this.roomBank, settlement: this.settlement, roundId: this.roundId, round, note: this.note,
      remaining: this.deadline && !hideTimer ? Math.max(0, this.deadline - now) : null,
      duration: this.duration, ballot, finalRound: this.stage !== 'lobby' && this.stage !== 'finished' && this.finalRound(),
      players: [...this.players.values()].filter(showPlayer).map(({ id, name, online, score, gameScore, balance, ready }) => ({
        id, name, online, score, gameScore, balance: this.settings.credits ? balance : undefined,
        ready: this.settings.credits && ready, inMatch: Boolean(this.stage !== 'lobby' && this.matchPlayers?.has(id)),
      })),
      self: player ? { id, name: player.name, eligible: this.eligible?.has(id), ready: player.ready, balance: player.balance,
        answered: Boolean(ownAnswer), answer: ownAnswer?.value, word: game === 'word' ? ownAnswer?.value : undefined,
        signal: game === 'signal' && active ? privateSignal(this.round, id, this.stage) : undefined,
        drawPoints: isGuessGame(game) ? ownAnswer?.award : undefined,
        bluff: game === 'bluff' && active ? this.round.bluffs.get(id) : undefined,
        ownBait: game === 'bluff' && active ? this.round.baitOwners?.flatMap((owners, index) => owners.includes(id) ? [index] : []) : undefined,
        blocked: this.stage === 'answer' && game === 'taboo' && this.round.lead === id ? this.round.blocked : undefined,
        secret: this.stage === 'answer' && isGuessGame(game) && this.round.lead === id ? this.round.secret[0] : undefined } : null,
      result: this.stage === 'result' ? this.result : null,
    };
  }
}
