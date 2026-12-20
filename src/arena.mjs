import { esc, gameById, gameCover, icon } from './ui.mjs';

export function roundClock(state) {
  if (state.remaining === null) return '';
  return `<span class="arena-clock"><span class="timer">${icon('clock', 17)} <span data-timer>${Math.ceil(state.remaining / 1000)} sn</span></span>
    <span class="clock-track" aria-hidden="true"><span data-clock-fill></span></span></span>`;
}

export function ballotMarkup(state, canVote = false) {
  const ballot = state.ballot;
  if (!ballot?.choices.length) return '';
  const single = ballot.choices.length === 1;
  const shared = state.self === null && state.stage === 'game-vote';
  return `<div class="arena-ballot ${single ? 'single-ballot' : ''} ${shared ? 'shared-ballot' : ''}" role="group" aria-label="Oyun adayları">
    ${ballot.choices
      .map((choice) => {
        const game = gameById(choice);
        const name = game.name;
        const logo = game ? `<span class="ballot-cover">${gameCover(game)}</span>` : '';
        const choiceCount = single
          ? ''
          : `<small data-vote-count="${choice}">${ballot.counts[choice]} oy</small>`;
        const body = `${logo}<span><strong>${esc(name)}</strong>${choiceCount}</span>`;
        return canVote && !single
          ? `<button type="button" class="arena-option" data-action="cast-vote" data-value="${choice}" aria-pressed="${ballot.ownVote === choice}" ${ballot.ownReady ? 'disabled' : ''}>${body}<span class="vote-check">${icon('check', 16)}</span></button>`
          : `<div class="arena-option">${body}${shared ? `<span class="vote-track" aria-hidden="true"><span style="width:${(100 * ballot.counts[choice]) / Math.max(1, ballot.target)}%"></span></span>` : ''}</div>`;
      })
      .join('')}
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

export function personalScore(state, row) {
  if (!row) return '';
  const own = state.players.find((player) => player.id === row.id);
  const matchScores = state.players.filter((player) => player.inMatch).map((player) => player.gameScore);
  const best = Math.max(0, ...matchScores);
  const gap = best - own.gameScore;
  const lead =
    matchScores.filter((score) => score === best).length > 1 ? 'Liderliği paylaşıyorsun' : 'Liderlik sende';
  const title = gap ? `Lidere ${gap} puan` : own.gameScore ? lead : 'Puan yok';
  const details = [
    row.bonus ? `+${row.bonus} seri` : '',
    row.finalBonus ? `+${row.finalBonus} final` : '',
  ].filter(Boolean);
  return `<div class="score-ticket ${row.points ? 'score-hit' : ''}">
    <div><b>+${row.points}</b><small>puan</small></div>
    <div><strong>${title}</strong>
      <span>${row.rank}. sıra · ${own.gameScore} toplam</span>
      ${details.length ? `<small>${row.base} taban · ${details.join(' · ')}</small>` : ''}
    </div>
  </div>`;
}
