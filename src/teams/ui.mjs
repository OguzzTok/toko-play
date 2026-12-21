import { crews, counts, balanced } from './roster.mjs';
import { esc } from '../ui.mjs';

export function crest(team) {
  return `<span class="crew-flag flag-${team}">${team === 0 ? '✦' : '☾'} ${crews[team]}</span>`;
}
export function teamPicker(state) {
  const active = state.players.filter((p) => p.online);
  const size = counts(active);
  const captain = !state.self;
  if (!state.hasTeams || (captain && !active.length)) return '';
  const sides = crews
    .map((name, team) => {
      if (captain) {
        return `<div class="crew-side">${crest(team)}<b>${size[team]}</b>
        <div>${active
          .filter((p) => p.team === team)
          .map(
            (p) =>
              `<button data-action="switch-side" data-value="${esc(p.id)}" title="Takım değiştir" aria-label="${esc(p.name)} · ${crews[1 - team]} takımına geçir">${esc(p.name)} ⇄</button>`,
          )
          .join('')}</div>
      </div>`;
      }
      const own = state.self.team === team;
      const names = active
        .filter((p) => p.team === team)
        .map((p) => `<span>${esc(p.name)}</span>`)
        .join('');
      return `<div class="crew-column"><button class="crew-option" data-action="choose-side" data-value="${team}" aria-pressed="${own}">
      ${crest(team)} <b>${size[team]} ${own ? '✓' : ''}</b>
    </button><div class="crew-names">${names}</div></div>`;
    })
    .join('');
  return `<section class="crew-pick"><div class="crew-bar"><strong>${captain ? 'Takımlar' : 'Takımını seç'}</strong>
    ${captain ? `<button data-action="mix-sides">${balanced(active) ? 'Karıştır' : 'Dengele'}</button>` : ''}</div>
    <div class="crew-sides">${sides}</div></section>`;
}

export function teamStanding(scores) {
  if (!scores) return '';
  return `<div class="crew-result" aria-label="Takım skoru">${scores
    .map(
      (points, i) =>
        `<span class="${points > scores[1 - i] ? 'crew-ahead' : ''}">${crest(i)} <b>${points}</b></span>`,
    )
    .join('')}</div>`;
}

// During play the two boards already show the active scores. The sidebar identifies roles.
export function lineup(state, teams, role) {
  return teams
    .map(
      ({ crew }, i) => `
    <div class="crew-cast">${crest(i)}
      ${crew
        .map((id, index) => {
          const person = state.players.find((p) => p.id === id);
          return `<div><strong>${esc(person?.name)}</strong><span>${person?.online ? role(teams[i], id, index) : 'Çevrimdışı'}</span></div>`;
        })
        .join('')}
    </div>`,
    )
    .join('');
}
