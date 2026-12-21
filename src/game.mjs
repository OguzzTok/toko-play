import { cleanName, nameProblem } from './names.mjs';
import { tables } from './games/engines.mjs';
import { ROOM_FEE, STARTING_CREDITS, gamePool, minPlayers, roomSettings } from './settings.mjs';
import { smallerTeam, balanced, rebalance } from './teams/roster.mjs';

export const PICK_TIME = 9000;
export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function placements(players) {
  return new Map(
    players.map((player) => [
      player.id,
      1 + players.filter((other) => other.gameScore > player.gameScore).length,
    ]),
  );
}

export class PartyGame {
  constructor(code, settings) {
    this.code = code;
    this.settings = roomSettings(settings);
    this.players = new Map();
    this.hasTeams = gamePool(this.settings).some((game) => game.team);
    this.teamScores = null;
    this.stage = 'lobby';
    this.roundId = 0;
    this.windowId = 0;
    this.game = null;
    this.roomBank = 0;
  }

  addPlayer(id, name) {
    if (!this.canJoin(id)) return false;
    const existing = this.players.get(id);
    if (existing) {
      existing.online = true;
      return true;
    }
    if (nameProblem(this.players, name)) return false;
    this.players.set(id, {
      id,
      team: smallerTeam(this.onlinePlayers()),
      name: cleanName(name),
      online: true,
      score: 0,
      gameScore: 0,
      streak: 0,
      balance: STARTING_CREDITS,
      ready: false,
    });
    return true;
  }

  removePlayer(id) {
    return this.stage === 'lobby' && this.players.delete(id);
  }

  canJoin(id) {
    const seated = new Set(this.onlinePlayers().map((player) => player.id));
    if (this.stage !== 'lobby' && this.stage !== 'finished') {
      // Keep a reconnecting player's seat through this round (the whole match with credits).
      for (const entrant of this.settings.credits ? this.entrants : this.eligible) seated.add(entrant);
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
    if (this.stage !== 'lobby' || !player?.online || nameProblem(this.players, name, id)) return false;
    player.name = cleanName(name);
    return true;
  }

  onlinePlayers() {
    return [...this.players.values()].filter((player) => player.online);
  }

  setTeam(id, team) {
    const player = this.players.get(id);
    if (!this.hasTeams || this.stage !== 'lobby' || !player?.online || ![0, 1].includes(team)) return false;
    player.team = team;
    return true;
  }

  mixTeams() {
    if (!this.hasTeams || this.stage !== 'lobby') return false;
    const players = this.onlinePlayers();
    if (!balanced(players)) rebalance(players);
    else
      shuffle(players).forEach((p, i) => {
        p.team = i % 2;
      });
    return true;
  }

  setReady(id, ready) {
    const player = this.players.get(id);
    if (!this.settings.credits || this.stage !== 'lobby' || !player?.online || typeof ready !== 'boolean')
      return false;
    if (ready && player.balance < this.settings.stake) return false;
    player.ready = ready;
    return true;
  }

  start(now = Date.now()) {
    const online = this.onlinePlayers();
    if (
      this.stage !== 'lobby' ||
      online.length < minPlayers(this.settings) ||
      !gamePool(this.settings, online.length).length
    )
      return false;
    if (this.hasTeams && online.length >= 4 && !balanced(online)) return false;
    const { credits, stake } = this.settings;
    if (credits && !online.every((player) => player.ready && player.balance >= stake)) return false;

    this.teamScores = null;
    this.index = 0;
    this.played = new Set();
    this.entrants = new Set(online.map((player) => player.id));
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
    let candidates = pool.filter((game) => !this.played.has(game.id));
    if (!candidates.length) {
      this.played.clear();
      candidates = pool.length > 1 ? pool.filter((game) => game.id !== this.game?.id) : pool;
    }
    return shuffle(candidates)
      .slice(0, 3)
      .map((game) => game.id);
  }

  participating() {
    return this.onlinePlayers().filter((player) => !this.settings.credits || this.entrants.has(player.id));
  }

  voters() {
    return [...this.eligible].filter((id) => this.players.get(id)?.online);
  }

  choices() {
    return this.gameChoices;
  }

  countedVotes(choices, voters) {
    const counts = Object.fromEntries(choices.map((choice) => [choice, 0]));
    for (const id of voters) {
      const choice = this.votes.get(id);
      if (Object.hasOwn(counts, choice)) counts[choice]++;
    }
    return counts;
  }

  pickWinner(choices) {
    const counts = this.countedVotes(choices, this.voters());
    const most = Math.max(...Object.values(counts));
    return shuffle(choices.filter((choice) => counts[choice] === most))[0];
  }

  vote(id, roundId, choice, now = Date.now()) {
    if (
      !['game-vote', 'result'].includes(this.stage) ||
      roundId !== this.roundId ||
      now >= this.deadline ||
      !this.eligible.has(id) ||
      !this.players.get(id)?.online ||
      this.readyToAdvance.has(id) ||
      !this.choices().includes(choice)
    )
      return false;
    this.votes.set(id, choice);
    if (this.stage !== 'result' && this.voters().every((voter) => this.votes.has(voter)))
      this.resolveVote(now);
    return true;
  }

  markNext(id, roundId, now = Date.now()) {
    if (
      this.stage !== 'result' ||
      roundId !== this.roundId ||
      !this.eligible.has(id) ||
      !this.players.get(id)?.online ||
      this.readyToAdvance.has(id) ||
      now >= this.deadline
    )
      return false;
    this.readyToAdvance.add(id);
    if (this.voters().every((voter) => this.readyToAdvance.has(voter))) this.next(now);
    return true;
  }

  resolveVote(now) {
    return this.launchChoice(now);
  }

  launchChoice(now) {
    const count = this.participating().length;
    const available = gamePool(this.settings, count).map((game) => game.id);
    const choices = this.gameChoices.filter((choice) => available.includes(choice));
    const winner = this.pickWinner(choices.length ? choices : this.candidates(count));
    if (winner === undefined) return this.finish('Devam etmek için yeterli oyuncu kalmadı.');
    this.startRound(winner, now);
    return true;
  }

  setWindow(stage, now, duration) {
    this.windowId++;
    this.stage = stage;
    this.duration = duration;
    this.deadline = now + duration;
  }

  startRound(gameId, now) {
    const eligible = this.participating();
    const game = gamePool(this.settings, eligible.length).find((candidate) => candidate.id === gameId);
    this.game = game;
    this.played.add(game.id);
    this.roundId++;
    this.eligible = new Set(eligible.map((player) => player.id));
    for (const id of this.eligible) this.matchPlayers.add(id);
    if (game.team) rebalance(eligible);
    this.round = tables[game.id].createRound(eligible, shuffle);
    this.votes = new Map();
    this.readyToAdvance = new Set();
    this.result = null;
    this.note = '';
    this.setWindow('table', now, this.round.duration);
  }

  advanceTable(now) {
    if (this.round.done) this.reveal('', now);
    else this.setWindow('table', now, this.round.duration);
  }

  submit(id, roundId, value, now = Date.now()) {
    if (roundId !== this.roundId || !this.eligible?.has(id) || !this.players.get(id)?.online) {
      return { ok: false, error: 'Bu tur için cevap alınmıyor.' };
    }
    if (!this.deadline || now >= this.deadline) return { ok: false, error: 'Bu turun süresi doldu.' };
    if (this.stage === 'table') {
      const outcome = tables[this.game.id].move(this.round, id, value, this.duration - (this.deadline - now));
      if (outcome.ok && (outcome.advance || this.round.done)) this.advanceTable(now);
      return outcome;
    }
    return { ok: false, error: 'Bu el sona erdi.' };
  }

  tick(now = Date.now()) {
    if (['result', 'game-vote'].includes(this.stage)) {
      const voters = this.voters();
      const flags = this.stage === 'result' ? this.readyToAdvance : this.votes;
      if (now < this.deadline && (!voters.length || !voters.every((id) => flags.has(id)))) return false;
      return this.stage === 'result' ? this.next(now) : this.resolveVote(now);
    }
    if (!this.deadline || now < this.deadline) return false;
    if (this.stage === 'table') {
      tables[this.game.id].timeout(this.round);
      this.advanceTable(now);
    } else return false;
    return true;
  }

  finalRound() {
    return !this.settings.unlimited && this.index + 1 === this.settings.rounds;
  }

  reveal(note = '', now = Date.now()) {
    const { points, result } = tables[this.game.id].score(this.round);
    const participants = [...this.matchPlayers].map((id) => this.players.get(id));
    const before = placements(participants);
    if (!note)
      for (const player of participants) {
        if (!this.eligible.has(player.id)) player.streak = 0;
      }
    const rows = [...this.eligible]
      .map((id) => {
        const player = this.players.get(id);
        const base = note ? 0 : Math.max(0, Math.min(100, points(id)));
        if (!note) player.streak = base ? player.streak + 1 : 0;
        const bonus = base ? Math.min(30, Math.max(0, player.streak - 1) * 10) : 0;
        const finalBonus = this.settings.rounds > 1 && this.finalRound() ? Math.round(base / 2) : 0;
        const earned = base + bonus + finalBonus;
        player.score += earned;
        player.gameScore += earned;
        return { id, name: player.name, points: earned, base, bonus, finalBonus, streak: player.streak };
      })
      .sort((a, b) => b.points - a.points);
    const after = placements(participants);
    for (const row of rows) {
      row.rank = after.get(row.id);
      row.rankChange = before.get(row.id) - row.rank;
    }
    // Both games award the team's score to each active teammate. Count it once,
    // independent of the number of players and personal streak bonuses.
    let sides;
    if (this.game.team && !note) {
      sides = [0, 1].map((team) =>
        Math.max(0, ...rows.filter((row) => this.players.get(row.id).team === team).map((row) => row.base)),
      );
      this.teamScores = sides.map((score, i) => score + (this.teamScores?.[i] ?? 0));
    }
    this.result = { ...result, rows, note, sides };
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
    const entrants = [...this.entrants].map((id) => this.players.get(id));
    const refunded = this.completedRounds === 0;
    const fee = refunded ? 0 : (this.pot * ROOM_FEE) / 100;
    const prize = this.pot - fee;
    const bestScore = Math.max(...entrants.map((player) => player.gameScore));
    const winners = refunded
      ? entrants
      : shuffle(entrants.filter((player) => player.gameScore === bestScore));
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
    this.teamScores = null;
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
    const active = ['table', 'result'].includes(this.stage);
    const player = this.players.get(id);
    const game = this.game?.id;
    const isVote = ['game-vote', 'result'].includes(this.stage);
    const voters = isVote ? this.voters() : [];
    const ballot = isVote
      ? {
          choices: this.choices(),
          counts: this.countedVotes(this.choices(), voters),
          cast: voters.filter((voter) => this.votes.has(voter)).length,
          target: voters.length,
          ready: voters.filter((voter) => this.readyToAdvance.has(voter)).length,
          ownVote: this.votes.get(id),
          ownReady: this.readyToAdvance.has(id),
        }
      : null;
    const round = active ? { prompt: this.round.prompt, ...tables[game].view(this.round, id) } : null;
    const showPlayer = (current) =>
      current.online ||
      current.score > 0 ||
      current.balance !== STARTING_CREDITS ||
      this.matchPlayers?.has(current.id);
    return {
      hasTeams: this.hasTeams,
      teamScores: this.teamScores,
      stage: this.stage,
      code: this.code,
      game,
      number: this.stage === 'lobby' ? 0 : this.stage === 'finished' ? this.completedRounds : this.index + 1,
      total: this.settings.unlimited ? null : this.settings.rounds,
      settings: this.settings,
      pot: this.pot || 0,
      roomBank: this.roomBank,
      settlement: this.settlement,
      roundId: this.roundId,
      round,
      note: this.note,
      remaining: this.deadline ? Math.max(0, this.deadline - now) : null,
      duration: this.duration,
      ballot,
      finalRound: this.stage !== 'lobby' && this.stage !== 'finished' && this.finalRound(),
      players: [...this.players.values()]
        .filter(showPlayer)
        .map(({ id, name, online, score, gameScore, balance, ready, team }) => ({
          id,
          name,
          online,
          score,
          gameScore,
          team,
          balance: this.settings.credits ? balance : undefined,
          ready: this.settings.credits && ready,
          inMatch: Boolean(this.stage !== 'lobby' && this.matchPlayers?.has(id)),
        })),
      self: player
        ? {
            id,
            team: player.team,
            name: player.name,
            eligible: this.eligible?.has(id),
            ready: player.ready,
            balance: player.balance,
          }
        : null,
      result: this.stage === 'result' ? this.result : null,
    };
  }
}
