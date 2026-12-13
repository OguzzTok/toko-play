import { MAZE_EXIT, MAZE_WIDTH, mazeStep } from './extra-games.mjs';
import { esc, icon } from './ui.mjs?v=5';

export function bluffForm(state) {
  return `<h1 id="player-heading" tabindex="-1">${esc(state.round.prompt)}</h1>` + (state.self.bluff ?
    `<section class="answer-receipt" role="status"><span class="receipt-mark">${icon('check', 22)}</span><div><strong>${esc(state.self.bluff)}</strong><small>Blöfün kaydedildi. Birazdan cevaplar açılacak.</small></div></section>` :
    `<p class="intro">İnandırıcı bir sahte cevap yaz.</p><form class="stack-form" id="bluff-form"><label for="bluff-answer">Sahte cevabın</label>
    <input id="bluff-answer" name="answer" maxlength="56" autocomplete="off" required><button class="button primary" type="submit">Blöfü gönder</button></form>`);
}

export function tabooCard(word, blocked, card) {
  return `<section class="taboo-sheet" aria-label="Gizli Tabu kartı"><div class="taboo-title"><p>Anlatacağın kelime</p><strong class="taboo-secret">${esc(word)}</strong></div>
    <p class="taboo-label">Söyleme</p><ul class="taboo-words">${blocked.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
    <button class="button secondary" data-action="taboo-pass" ${card >= 2 ? 'disabled' : ''}>${card >= 2 ? 'Pas hakkı bitti' : `Pas · ${2 - card} hak`}</button></section>`;
}

export function mazeBoard(grid, path = null) {
  const playable = path !== null;
  const cell = path?.at(-1);
  return `<div class="maze-board" aria-label="Labirent tahtası" style="--maze-size:${MAZE_WIDTH}">${grid.map((open, index) => {
    const goal = index === MAZE_EXIT;
    const location = `${Math.floor(index / MAZE_WIDTH) + 1}. sıra, ${index % MAZE_WIDTH + 1}. sütun`;
    const classes = `maze-cell ${open ? 'floor' : 'wall'} ${goal ? 'exit' : ''} ${index === cell ? 'runner' : ''} ${path?.includes(index) ? 'trail' : ''}`;
    if (!playable || !open) return `<span class="${classes}" aria-hidden="true">${goal ? icon('door', 15) : ''}</span>`;
    return `<button type="button" class="${classes}" data-action="maze-cell" data-value="${index}" aria-label="${goal ? 'Çıkış' : location}" ${mazeStep(grid, cell, index) ? '' : 'disabled'}>${goal ? icon('door', 15) : ''}</button>`;
  }).join('')}</div>`;
}

export function mazeControls() {
  return `<div class="maze-controls" aria-label="Hareket yönü">${[[-1, 'Sol', 'west'], [-MAZE_WIDTH, 'Yukarı', 'north'], [MAZE_WIDTH, 'Aşağı', 'south'], [1, 'Sağ', 'east']].map(([value, label, direction]) =>
    `<button class="button secondary" type="button" data-action="maze-dir" data-value="${value}" aria-label="${label}"><span class="${direction}">${icon('chevron', 24)}</span></button>`).join('')}</div>
    <button type="button" class="button primary" data-action="maze-finish" hidden>Rotayı gönder</button>`;
}
