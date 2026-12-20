import { GAMES } from './catalog.mjs';

export const collections = [
  ['Tümü', GAMES.map((g) => g.id)],
  ['Takım', GAMES.filter((g) => g.team).map((g) => g.id)],
  ['Etkileşim', ['ink', 'pact', 'mask', 'scene', 'auction']],
  ['Beceri', ['escape', 'beat', 'marble', 'echo', 'orbit']],
  ['Strateji', ['pisti', 'garden', 'mirror', 'post']],
];

export function filters() {
  return `<div class="bill-tabs" role="group" aria-label="Oyun türü">${collections
    .map(
      ([name], i) =>
        `<button data-action="filter" data-value="${i}" aria-pressed="${i === 0}">${name}</button>`,
    )
    .join('')}</div>`;
}

export function filterGames(root, selected) {
  for (const b of root.querySelectorAll('.bill-tabs button'))
    b.setAttribute('aria-pressed', String(Number(b.dataset.value) === selected));
  for (const card of root.querySelectorAll('.game-card'))
    card.hidden = !collections[selected][1].includes(card.dataset.game);
}
