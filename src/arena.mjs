import { QUIZ_TOPICS } from './quiz.mjs';
import { esc, gameById, gameIcon, icon } from './ui.mjs?v=5';

const TOPIC_NAMES = { random: 'Rastgele', ...Object.fromEntries(QUIZ_TOPICS.map(topic => [topic.id, topic.name])) };

export function roundClock(state) {
  if (state.remaining === null) return '';
  return `<span class="arena-clock"><span class="timer">${icon('clock', 17)} <span data-timer>${Math.ceil(state.remaining / 1000)} sn</span></span>
    <span class="clock-track" aria-hidden="true"><span data-clock-fill></span></span></span>`;
}

export function roundChip(state) {
  return state.finalRound ? '<span class="round-chip">Final · Taban puan ×1,5</span>' : '';
}

export function ballotMarkup(state, canVote = false) {
  const ballot = state.ballot;
  if (!ballot?.choices.length) return '';
  const topics = state.stage === 'quiz-topic';
  const single = !topics && ballot.choices.length === 1;
  const shared = state.self === null && state.stage === 'game-vote';
  return `<div class="arena-ballot ${topics ? 'topics-ballot' : ''} ${single ? 'single-ballot' : ''} ${shared ? 'shared-ballot' : ''}" role="group" aria-label="${topics ? 'Bilgi yarışı konuları' : 'Oyun adayları'}">
    ${ballot.choices.map(choice => {
      const game = topics ? null : gameById(choice);
      const name = game ? game.name : TOPIC_NAMES[choice];
      const logo = game ? gameIcon(game) : '';
      const choiceCount = single ? '' : `<small data-vote-count="${choice}">${ballot.counts[choice]} oy</small>`;
      const body = `${logo}<span><strong>${esc(name)}</strong>${shared ? `<small>${esc(game.description)}</small>` : ''}${choiceCount}</span>`;
      return canVote && !single ? `<button type="button" class="arena-option" data-action="cast-vote" data-value="${choice}" aria-pressed="${ballot.ownVote === choice}" ${ballot.ownReady ? 'disabled' : ''}>${body}<span class="vote-check">${icon('check', 16)}</span></button>` :
        `<div class="arena-option">${body}${shared ? `<span class="vote-track" aria-hidden="true"><span style="width:${100 * ballot.counts[choice] / Math.max(1, ballot.target)}%"></span></span>` : ''}</div>`;
    }).join('')}
  </div>`;
}

export function ballotLine(state) {
  const { ballot } = state;
  if (!ballot) return '';
  if (state.stage === 'result') return `${ballot.ready} / ${ballot.target} oyuncu hazır`;
  return `${ballot.cast} / ${ballot.target} oyuncu oy verdi`;
}

export function resultControls(state, canVote = false) {
  const { ballot } = state;
  const canPick = canVote && state.self?.eligible;
  const hasCandidates = !state.finalRound && ballot?.choices.length;
  return `<section class="arena-next" aria-label="Tur geçişi">
    ${hasCandidates ? `<h2>${ballot.choices.length === 1 ? 'Sıradaki oyun' : 'Sıradaki oyunu seç'}</h2>${ballotMarkup(state, canPick)}` : ''}
    <div class="next-actions"><span class="ballot-status" data-ballot-line>${ballotLine(state)}</span>
    ${canPick ? `<button type="button" class="button primary" data-action="next-ready" ${ballot.ownReady ? 'disabled' : ''}>${nextButtonLabel(state)}</button>` : ''}</div>
  </section>`;
}

export function nextButtonLabel(state) {
  if (state.ballot?.ownReady) return 'Hazırsın';
  return state.finalRound ? 'Sıralamaya geç' : 'Sonraki tur';
}

function submittedValue(state) {
  const { game, self, round } = state;
  if (Number.isInteger(self.answer) && round.options?.[self.answer]) return round.options[self.answer];
  if (game === 'closest') return `${new Intl.NumberFormat('tr-TR').format(self.answer)} ${round.unit}`;
  if (['reaction', 'run', 'timer', 'maze'].includes(game)) return `${self.answer} ms`;
  if (game === 'sort') return self.answer.map(index => round.options[index]).join(' → ');
  if (game === 'sum') return self.answer.map(index => round.grid[index]).join(' + ');
  return '';
}

export function answerReceipt(state) {
  const title = state.self.early ? 'Biraz erken!' : 'Cevabın alındı';
  const submitted = state.self.early ? '' : submittedValue(state);
  return `<h1 id="player-heading" tabindex="-1">${title}</h1><div class="answer-receipt ${state.self.early ? 'is-early' : ''}" role="status">
    <span class="receipt-mark">${icon(state.self.early ? 'clock' : 'check', 23)}</span><div><strong>${submitted ? esc(submitted) : state.self.early ? 'Yeşil işaretten önce dokundun' : 'Hamlen kaydedildi'}</strong>
    <small>${state.self.early ? 'Tur sonucu birazdan açılacak.' : 'Seçimin kilitlendi. Sonuç tur bitince açılacak.'}</small></div></div>`;
}

export function personalScore(state, row) {
  if (!row) return '';
  const own = state.players.find(player => player.id === row.id);
  const matchScores = state.players.filter(player => player.inMatch).map(player => player.gameScore);
  const best = Math.max(0, ...matchScores);
  const gap = best - own.gameScore;
  const lead = matchScores.filter(score => score === best).length > 1 ? 'Liderliği paylaşıyorsun' : 'Liderlik sende';
  const move = row.rankChange > 0 ? `${row.rankChange} sıra yükseldin` : row.rankChange < 0 ? `${-row.rankChange} sıra geriledin` : `${row.rank}. sıra`;
  const title = row.early ? 'Erken dokundun' : row.points ? (['quiz', 'draw', 'taboo', 'memory', 'impostor'].includes(state.game) && row.value !== undefined ? 'Doğru bildin' : 'Puan kazandın') : 'Bu tur puan yok';
  return `<div class="score-receipt ${row.points ? 'score-hit' : ''}">
    <div class="score-main"><strong class="score-gain">+${row.points}</strong><span><b>${title}</b><small>${row.base} taban${row.bonus ? ` · +${row.bonus} seri` : ''}${row.finalBonus ? ` · +${row.finalBonus} final` : ''}</small></span></div>
    <div class="score-context"><span>${move}</span><span>${own.gameScore} toplam</span>${gap ? `<span>Lidere ${gap} puan</span>` : own.gameScore ? `<span>${lead}</span>` : ''}</div>
  </div>`;
}
