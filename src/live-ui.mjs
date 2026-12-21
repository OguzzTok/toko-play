import { esc, leaderboard } from './ui.mjs';

export function finishSummary(state) {
  const players = state.players.filter((player) => player.inMatch);
  const levels = [...new Set(players.map((p) => p.gameScore))].sort((a, b) => b - a);
  let displayed = 0;
  const podium = levels
    .map((score) => {
      if (displayed >= 3 || !levels[0]) return '';
      const rank = displayed + 1;
      const names = players.filter((p) => p.gameScore === score).map((p) => esc(p.name));
      displayed += names.length;
      return `<div class="place place-${rank}"><span>${rank}.</span><b>${names.join(' · ')}</b><small>${score} puan</small></div>`;
    })
    .join('');
  const rest = displayed < players.length ? leaderboard(players, true, displayed) : '';
  return `${state.note ? `<p class="form-hint">${esc(state.note)}</p>` : ''}
    ${podium ? `<div class="podium" aria-label="İlk üç">${podium}</div>` : ''}${rest}`;
}
