import { esc, icon } from './ui.mjs?v=4';

export function quizOptions(options, playable = false, correct = null) {
  return `<div class="quiz-options">${options.map((option, index) => {
    const choice = `<span class="quiz-letter quiz-letter-${index}" aria-hidden="true">${'ABCD'[index]}</span><span>${esc(option)}</span>`;
    if (playable) return `<button class="quiz-choice" data-action="answer" data-value="${index}">${choice}</button>`;
    return `<div class="quiz-choice${correct === index ? ' is-correct' : ''}">${choice}${correct === index ? `<span class="correct-mark" title="Doğru cevap">${icon('check', 19)}<span class="sr-only">Doğru cevap</span></span>` : ''}</div>`;
  }).join('')}</div>`;
}

export function seconds(ms) {
  return `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(ms / 1000)} sn`;
}

export function chatLine(entry) {
  return entry.points === undefined ? `<li><strong>${esc(entry.name)}</strong> <span>${esc(entry.text)}</span></li>` :
    `<li class="chat-solved"><strong>${esc(entry.name)}</strong> ${seconds(entry.ms)} içinde bildi. <b>+${entry.points} puan</b></li>`;
}

export function chatLog(entries) {
  return `<section class="guess-chat" aria-labelledby="chat-heading"><h2 id="chat-heading">Tahmin sohbeti</h2>
    ${entries.length ? '' : '<p class="chat-empty">İlk tahmin bekleniyor.</p>'}
    <ul class="chat-log" role="log" aria-label="Canlı tahminler" aria-relevant="additions" tabindex="0">${entries.map(chatLine).join('')}</ul></section>`;
}

export function finishSummary(state) {
  const players = state.players.filter(player => player.inMatch);
  const best = Math.max(0, ...players.map(player => player.gameScore));
  const names = players.filter(player => player.gameScore === best).map(player => player.name);
  const leaders = new Intl.ListFormat('tr-TR').format(names);
  return `<p class="intro">${state.number} tamamlanan tur</p>${state.note ? `<p class="form-hint">${esc(state.note)}</p>` : ''}
    ${best ? `<div class="final-lead"><span>${names.length > 1 ? 'Birinciliği paylaştılar' : 'Parti birincisi'}</span><strong>${esc(leaders)}</strong><span>${best} puan</span></div>` : ''}`;
}
