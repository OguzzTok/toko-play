import { RELAYS } from './signal.mjs';
import { esc, icon } from './ui.mjs?v=6';

const ROLE_NAMES = { jammer: 'Parazit', watcher: 'Nöbetçi', operator: 'Operatör' };

const phaseFor = stage => stage === 'signal-plan' ? 'Gece hamlesi' : stage === 'signal-report' ? 'Rapor zamanı' : 'Son oylama';

function playerName(state, id) {
  return state.players.find(player => player.id === id)?.name || '';
}

export function signalReports(state) {
  const reports = state.round.signal.reports;
  if (!reports.length) return '<p class="signal-empty">Masada henüz rapor yok.</p>';
  return `<ul class="signal-reports">${reports.map(report => `<li><span>${esc(playerName(state, report.author))}</span><strong class="${report.bad ? 'bad' : 'safe'}">${RELAYS[report.relay]} ${report.bad ? 'şüpheli' : 'temiz'}</strong></li>`).join('')}</ul>`;
}

function evidencePanel(state) {
  return `<section class="signal-evidence" aria-labelledby="signal-evidence-title"><h2 id="signal-evidence-title">Masadaki raporlar</h2>
    <div data-signal-reports="${state.round.signal.reports.length}" aria-live="polite">${signalReports(state)}</div></section>`;
}

export function signalHost(state) {
  if (state.stage === 'signal-plan') return `<div class="signal-terminal" aria-hidden="true">${RELAYS.map((label, index) => `<span><i class="relay-dot relay-${index}"></i>${label}</span>`).join('')}</div>
    <p class="intro">Gizli hamleler telefonlarda.</p>`;
  return `${state.stage === 'answer' ? '<p class="intro">Raporları tartışın, sonra kapatılacak röleyi ve şüpheliyi telefonunuzdan seçin.</p>' : ''}${evidencePanel(state)}`;
}

function roleBrief(signal) {
  if (signal.role === 'jammer') return 'Rölelerden birini boz. Masayı yanlış röleye yönlendirebilir veya şüpheyi üzerinden atabilirsin.';
  if (signal.role === 'watcher') return 'Bir röleyi tara. Ne gördüğünü masaya söylemek sana kalmış.';
  return 'Sana gelen ipucunu masadaki raporlarla karşılaştır. Bozuk röleyi ve Parazit’i bul.';
}

function relayChoices(name, legend) {
  return `<fieldset class="signal-options"><legend>${legend}</legend>${RELAYS.map((relay, index) => `<label><input type="radio" name="${name}" value="${index}" required><span><i class="relay-dot relay-${index}"></i>${relay}</span></label>`).join('')}</fieldset>`;
}

export function signalPhone(state) {
  const { stage, self: { id, signal, answered, answer } } = state;
  let action;
  if (stage === 'signal-plan') {
    if (signal.role === 'operator') action = '<p class="signal-feedback">Gizli hamleler tamamlanınca ipucun burada açılacak.</p>';
    else if (signal.plan !== undefined) action = `<p class="signal-feedback" role="status">${icon('check', 18)} ${RELAYS[signal.plan]} seçimin kilitlendi.</p>`;
    else action = `<form id="signal-plan-form" class="stack-form">${relayChoices('relay', signal.role === 'jammer' ? 'Bozacağın röle' : 'Tarayacağın röle')}
      <button class="button primary" type="submit">${signal.role === 'jammer' ? 'Röleyi boz' : 'Röleyi tara'}</button></form>`;
  } else if (stage === 'signal-report') {
    action = signal.report ? '<p class="signal-feedback" role="status">Raporun masaya iletildi.</p>' :
      `<form id="signal-report-form" class="stack-form">${relayChoices('relay','Raporlayacağın röle')}
        <label for="signal-claim">Masaya söyleyeceğin</label><select id="signal-claim" name="claim" required><option value="">Seç</option><option value="safe">Temiz</option><option value="bad">Şüpheli</option></select>
        <button class="button primary" type="submit">Raporu yayınla</button></form>`;
  } else if (answered) {
    action = `<p class="signal-feedback" role="status">${icon('check', 18)} Oylama seçimin kaydedildi. ${RELAYS[answer.relay]} kapatılsın, şüphelin ${esc(playerName(state, answer.suspect))}.</p>`;
  } else {
    action = `<form id="signal-vote-form" class="stack-form">${relayChoices('relay','Kapatılacak röle')}
      <label for="signal-suspect">Parazit olduğunu düşündüğün oyuncu</label><select id="signal-suspect" name="suspect" required><option value="">Şüpheli seç</option>
      ${state.round.signal.participants.filter(candidate => candidate !== id).map(candidate => `<option value="${esc(candidate)}">${esc(playerName(state, candidate))}</option>`).join('')}</select>
      <button class="button primary" type="submit">Oyu kilitle</button></form>`;
  }
  const clue = signal.clue;
  return `<h1 id="player-heading" tabindex="-1">${phaseFor(stage)}</h1>
    <div class="role-card role-${signal.role}"><p>Gizli rolün</p><strong data-signal-role="${signal.role}">${ROLE_NAMES[signal.role]}</strong><small>${roleBrief(signal)}</small></div>
    ${clue ? `<p class="signal-feedback signal-clue">${signal.role === 'jammer' ? 'Bozduğun röle' : 'Özel ipucun'} · <strong>${RELAYS[clue.relay]}${signal.role === 'jammer' ? '' : clue.bad ? ' şüpheli' : ' temiz'}</strong></p>` : ''}
    ${stage !== 'signal-plan' ? evidencePanel(state) : ''}${action}`;
}

export function signalOutcome(state) {
  const { isolated, suspected, broken, saboteur, watcher } = state.result.signal;
  const relayFound = isolated === broken;
  const jammerFound = suspected === saboteur;
  return `<div class="result-callout signal-outcome"><p><strong>${relayFound ? 'Arıza durduruldu.' : 'Bozuk röle açık kaldı.'} ${jammerFound ? 'Parazit yakalandı.' : 'Parazit kaçtı.'}</strong></p>
    <p>Bozuk röle <strong>${RELAYS[broken]}</strong> · Parazit <strong>${esc(playerName(state, saboteur))}</strong></p>
    <p>${isolated === null ? 'Masa bir rölede anlaşamadı.' : `Masa ${RELAYS[isolated]} rölesini kapattı.`} ${suspected === null ? 'Tek bir şüpheli belirlenmedi.' : `En çok oy alan şüpheli ${esc(playerName(state, suspected))}.`}</p>
    <p>Nöbetçi <strong>${esc(playerName(state, watcher))}</strong></p></div>`;
}
