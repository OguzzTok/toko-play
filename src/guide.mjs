import { gameCover, icon } from './ui.mjs';

import { tables } from './games/engines.mjs';

export function guideContent(game, inRoom = false) {
  const [steps, scoring] = tables[game.id].guide;
  return `<div class="detail-picture">${gameCover(game)}</div><h1 id="game-guide-title">${game.name}</h1>

    <div class="detail-meta"><span>${icon('people', 18)} ${game.min}–12 oyuncu</span><span>${icon('clock', 18)} ${game.span}</span><span>${game.group}</span></div>
    ${inRoom ? '' : `<div class="guide-actions"><button class="button primary" data-action="open-room" data-game="${game.id}">${icon('plus', 19)} Oda kur</button><button class="practice" data-action="practice" data-game="${game.id}">Tek başına dene ↗</button></div>`}
    <h2>Nasıl oynanır?</h2><ol class="guide-steps">${steps.map((step) => `<li>${step}</li>`).join('')}</ol>
    <details class="points-help"><summary>Puanlama</summary><p>${scoring}</p></details>
    ${inRoom ? '<button class="button primary" data-action="close-guide">Oyuna dön</button>' : ''}`;
}
