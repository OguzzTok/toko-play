import { QUIZ_TOPICS } from './quiz.mjs';
import { ANSWER_TIME, CHAT_LIMIT, DECKS, matchesDrawing, normalize, roundFrom, roundScoring, shuffle, timedPoints, validateAnswer } from './rounds.mjs';
import { ROOM_FEE, STARTING_CREDITS, gamePool, minPlayers, roomSettings } from './settings.mjs';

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
    this.players.set(id, { id, name, online: true, score: 0, gameScore: 0, balance: STARTING_CREDITS, ready: false });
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
    this.queue = [];
    this.decks = new Map();
    this.quizTopics = [];
    this.lastQuizTopic = null;
    this.gameCounts = new Map();
    this.matchPlayers = new Set();
    this.entrants = new Set(online.map(player => player.id));
    this.completedRounds = 0;
    this.settlement = null;
    this.pot = credits ? online.length * stake : 0;
    for (const player of this.players.values()) player.gameScore = 0;
    if (credits) for (const player of online) player.balance -= stake;
    this.startRound(now);
    return true;
  }

  takeGame(count) {
    const available = gamePool(this.settings);
    if (!available.some(game => game.min <= count)) return null;
    let index = this.queue.findIndex(game => game.min <= count);
    if (index < 0) {
      this.queue = this.settings.mode === 'manual' ? available : shuffle(available);
      index = this.queue.findIndex(game => game.min <= count);
      if (this.settings.mode !== 'manual' && this.queue[index].id === this.game?.id) {
        const alternate = this.queue.findIndex((game, position) => position !== index && game.min <= count);
        if (alternate >= 0) index = alternate;
      }
    }
    return this.queue.splice(index, 1)[0];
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

  startRound(now) {
    const eligible = this.onlinePlayers().filter(player => !this.settings.credits || this.entrants.has(player.id));
    const game = this.takeGame(eligible.length);
    if (!game) {
      this.finish('Devam etmek için yeterli oyuncu kalmadı.');
      return;
    }
    this.game = game;
    this.roundId++;
    this.eligible = new Set(eligible.map(player => player.id));
    for (const id of this.eligible) this.matchPlayers.add(id);
    const gameIndex = this.gameCounts.get(game.id) || 0;
    this.gameCounts.set(game.id, gameIndex + 1);
    this.round = game.id === 'quiz' ? { prompt: 'Sorunun konusunu seç' } : roundFrom(game.id, this.drawEntry(game.id), gameIndex, eligible);
    this.answers = new Map();
    this.result = null;
    this.note = '';
    this.inkAt = -Infinity;
    this.guessAt = new Map();
    if (game.id === 'quiz') {
      this.stage = 'quiz-topic';
      this.deadline = null;
    } else if (game.id === 'impostor') {
      this.stage = 'compose';
      this.deadline = now + 60000;
    } else if (game.id === 'memory' || game.id === 'reaction') {
      this.stage = 'cue';
      this.deadline = now + (game.id === 'memory' ? 4500 : 2300 + Math.floor(Math.random() * 3900));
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
    this.stage = 'answer';
    this.answerStart = now;
    this.deadline = now + ANSWER_TIME[this.game.id] * 1000;
    if (this.game.id === 'memory') this.round.prompt = 'Diziyi aynı sırayla gir';
    if (this.game.id === 'reaction') this.round.prompt = 'Şimdi dokun!';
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

  submit(id, roundId, value, now = Date.now()) {
    if (roundId !== this.roundId || !this.eligible?.has(id) || !this.players.get(id)?.online) {
      return { ok: false, error: 'Bu tur için cevap alınmıyor.' };
    }
    if (!this.deadline || now >= this.deadline) return { ok: false, error: 'Bu turun süresi doldu.' };
    const game = this.game.id;
    if (this.stage === 'compose' && id === this.round.lead) return this.compose(value, now);
    if ((this.stage === 'cue' || this.stage === 'answer') && game === 'reaction' && value === 'early') {
      if (this.answers.has(id)) return { ok: false, error: 'Bu turdaki hamlen alındı.' };
      this.answers.set(id, { early: true });
      if (this.stage === 'answer' && this.answeredCount() === this.answererIds().length) this.reveal();
      return { ok: true };
    }
    if (this.stage !== 'answer' || this.round.lead === id || game === 'draw') return { ok: false, error: 'Bu tur için cevap alınmıyor.' };
    if (this.answers.has(id) && game !== 'word') return { ok: false, error: 'Cevabın zaten alındı.' };

    const checked = validateAnswer(game, this.round, value, now - this.answerStart);
    if (!checked.ok) return checked;
    if (game === 'word' && (this.answers.get(id)?.value.length || 0) > checked.value.length) {
      return { ok: false, error: 'Daha uzun bir kelimen kayıtlı.' };
    }
    this.answers.set(id, { value: checked.value, ms: now - this.answerStart });
    if (game !== 'word' && this.answeredCount() === this.answererIds().length) this.reveal();
    return { ok: true };
  }

  guess(id, roundId, value, now = Date.now()) {
    const player = this.players.get(id);
    if (this.stage !== 'answer' || this.game.id !== 'draw' || roundId !== this.roundId ||
        !this.eligible.has(id) || !player?.online || this.round.lead === id || this.answers.has(id) || now >= this.deadline) {
      return { ok: false, error: 'Bu tur için tahmin alınmıyor.' };
    }
    const text = typeof value === 'string' && value.length <= 64 ? value.replace(/[\x00-\x1f\x7f]/g, ' ').trim() : '';
    if (!text) return { ok: false, error: 'Tahminini yaz.' };
    if (now - (this.guessAt.get(id) ?? -Infinity) < 550) return { ok: false, error: 'Bir sonraki tahmin için kısa bir an bekle.' };
    this.guessAt.set(id, now);
    const solved = matchesDrawing(text, this.round.secret);
    const ms = now - this.answerStart;
    const points = solved ? timedPoints('draw', ms) : 0;
    const entry = solved ? { name: player.name, points, ms } : { name: player.name, text };
    this.round.chat.push(entry);
    if (this.round.chat.length > CHAT_LIMIT) this.round.chat.shift();
    if (solved) {
      this.answers.set(id, { value: this.round.secret[0], award: points, ms });
      if (this.answeredCount() === this.answererIds().length) this.reveal();
    }
    return { ok: true, entry, solved, points };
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
    if (!this.deadline || now < this.deadline) return false;
    if (this.stage === 'cue') this.openAnswers(now);
    else if (this.stage === 'compose') this.reveal('Anlatıcı süre içinde cümlelerini gönderemedi.');
    else if (this.stage === 'answer') this.reveal();
    else return false;
    return true;
  }

  reveal(note = '') {
    const { points, result } = roundScoring(this.game.id, this.round, this.answers, this.answererIds().length);
    const rows = [...this.eligible].map(id => {
      const player = this.players.get(id);
      const answer = this.answers.get(id);
      const earned = note ? 0 : Math.max(0, Math.min(100, points(id)));
      player.score += earned;
      player.gameScore += earned;
      return { id, name: player.name, value: answer?.value, ms: answer?.ms, early: Boolean(answer?.early), points: earned };
    }).sort((a, b) => b.points - a.points);
    this.result = { ...result, rows, note };
    if (!note) this.completedRounds++;
    this.stage = 'result';
    this.deadline = null;
  }

  next(now = Date.now()) {
    if (this.stage !== 'result') return false;
    if (!this.settings.unlimited && this.index + 1 >= this.settings.rounds) this.finish();
    else {
      this.index++;
      this.startRound(now);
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
    if (this.stage === 'finished' || !this.game) return false;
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
    const active = ['quiz-topic', 'compose', 'cue', 'answer', 'result'].includes(this.stage);
    const player = this.players.get(id);
    const ownAnswer = active ? this.answers.get(id) : null;
    const game = this.game?.id;
    const round = active ? {
      prompt: this.round.prompt, options: this.round.options, topic: this.round.topic, letters: this.round.letters, unit: this.round.unit,
      lead: this.round.lead, grid: this.round.grid, target: this.round.target, ink: this.round.ink?.slice(),
      chat: this.round.chat?.slice(),
      pattern: this.stage === 'cue' && game === 'memory' ? this.round.pattern : undefined,
      patternLength: this.round.pattern?.length, answerCount: this.answeredCount(), answerTarget: this.answererIds().length,
    } : null;
    const hideTimer = this.stage === 'cue' && game === 'reaction' || this.stage === 'answer' && game === 'timer' && id !== null;
    const showPlayer = current => current.online || current.score > 0 || current.balance !== STARTING_CREDITS || this.matchPlayers?.has(current.id);
    return {
      stage: this.stage, code: this.code, game, number: this.game ? (this.stage === 'finished' ? this.completedRounds : this.index + 1) : 0,
      total: this.settings.unlimited ? null : this.settings.rounds, settings: this.settings,
      pot: this.pot || 0, roomBank: this.roomBank, settlement: this.settlement, roundId: this.roundId, round, note: this.note,
      remaining: this.deadline && !hideTimer ? Math.max(0, this.deadline - now) : null,
      players: [...this.players.values()].filter(showPlayer).map(({ id, name, online, score, gameScore, balance, ready }) => ({
        id, name, online, score, gameScore, balance: this.settings.credits ? balance : undefined,
        ready: this.settings.credits && ready, inMatch: Boolean(game && this.matchPlayers.has(id)),
      })),
      self: player ? { id, name: player.name, eligible: this.eligible?.has(id), ready: player.ready, balance: player.balance,
        answered: Boolean(ownAnswer), early: Boolean(ownAnswer?.early), word: game === 'word' ? ownAnswer?.value : undefined,
        drawPoints: game === 'draw' ? ownAnswer?.award : undefined,
        secret: this.stage === 'answer' && game === 'draw' && this.round.lead === id ? this.round.secret[0] : undefined } : null,
      result: this.stage === 'result' ? this.result : null,
    };
  }
}
