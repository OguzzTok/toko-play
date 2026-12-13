import { RAIL_RUN_TIME, railStationPath, traceRail } from './rail.mjs';
import { esc, icon } from './ui.mjs?v=7';

const STATION_X = 282;
const SWITCH_X = 58;
const RIDE_MS = RAIL_RUN_TIME - 560;

function stationLabel(number) { return `İstasyon ${number}`; }
function branchLabel(track) { return track === 0 ? 'üst' : 'alt'; }
function playerName(state, id) { return esc(state.players.find(player => player.id === id)?.name || 'Oyuncu'); }

function layoutYard(yard, gap, depth = 0) {
  if (!yard.tracks) return { ...yard, x: STATION_X, y: 32 + (yard.station - 1) * gap };
  const tracks = yard.tracks.map(track => layoutYard(track, gap, depth + 1));
  return { ...yard, tracks, x: SWITCH_X + depth * 48, y: (tracks[0].y + tracks[1].y) / 2 };
}

function trackSegment(from, to) {
  const middle = (from.x + to.x) / 2;
  return `C ${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
}

function engine() {
  return '<rect x="-12" y="-6" width="24" height="12" rx="3"/><path d="M1-3h6v6H1m-7-3h2"/>';
}

function railMap(state, choice = 0) {
  const { yard, switchCount, railTrip } = state.round;
  const gap = switchCount <= 5 ? 37 : 27;
  const height = 64 + switchCount * gap;
  const tree = layoutYard(yard, gap);
  const trip = railTrip || traceRail(yard, node => choice === node.id ? 1 - node.setting : node.setting);
  const own = state.self?.id;
  const finished = state.stage === 'result';
  const running = state.stage === 'rail-run';
  const elapsed = Math.max(0, Math.min(RIDE_MS, RAIL_RUN_TIME - state.remaining));
  const start = `M 18 ${tree.y}`;
  const tracks = [`<path class="rail-track rail-open" d="${start} H ${tree.x}"/>`];
  const arrows = [];
  const labels = [];
  function draw(node) {
    if (node.tracks) {
      labels.push(`<g class="rail-switch${choice === node.id ? ' rail-preview-switch' : ''}" transform="translate(${node.x} ${node.y})">
        <circle r="12"/><text dominant-baseline="central" text-anchor="middle">M${node.id}</text></g>`);
      node.tracks.forEach((branch, track) => {
        const open = !running && !finished && track === (choice === node.id ? 1 - node.setting : node.setting);
        tracks.push(`<path class="rail-track${open ? ' rail-open' : ''}" d="M ${node.x} ${node.y} ${trackSegment(node, branch)}"/>`);
        if (open) {
          const x = (node.x + branch.x) / 2;
          const y = (node.y + branch.y) / 2;
          const angle = Math.atan2(2 * (branch.y - node.y), branch.x - node.x) * 180 / Math.PI;
          arrows.push(`<path class="rail-arrow" transform="translate(${x} ${y}) rotate(${angle})" d="M -3 -3 L 1 0 -3 3"/>`);
        }
        draw(branch);
      });
      return;
    }
    labels.push(`<g class="rail-stop${own === node.player ? ' rail-your-stop' : ''}${finished && trip.destination === node.station ? ' rail-arrived' : ''}" transform="translate(${node.x} ${node.y})">
      <circle r="5"/><text x="11" dominant-baseline="central">İst. ${node.station}</text></g>`);
  }
  draw(tree);

  let node = tree;
  let route = `${start} H ${tree.x}`;
  for (const { track } of trip.route) {
    const branch = node.tracks[track];
    route += ` ${trackSegment(node, branch)}`;
    node = branch;
  }
  const description = finished ? `Tren ${trip.destination} numaralı istasyona ulaştı.` :
    running ? 'Tren raylarda ilerliyor.' : `${choice ? 'Bu hamle tek başına yapılırsa' : 'Makaslar yerinde kalırsa'} tren ${trip.destination} numaralı istasyona gider.`;
  const train = running ? `<g class="rail-train rail-moving">${engine()}<animateMotion path="${route}" dur="${RIDE_MS}ms" begin="-${elapsed}ms" fill="freeze"/></g>` : '';
  const stillX = finished ? node.x - 10 : 18;
  const stillY = finished ? node.y : tree.y;
  return `<svg class="rail-map${running ? ' rail-running' : ''}" viewBox="0 0 344 ${height}" role="img" aria-label="${description}">
    ${tracks.join('')}<path class="rail-route" pathLength="1" d="${route}"${running ? ` style="--rail-ride:${RIDE_MS}ms;--rail-elapsed:-${elapsed}ms"` : ''}/>
    ${arrows.join('')}${labels.join('')}
    <g class="rail-train rail-still" transform="translate(${stillX} ${stillY})">${engine()}</g>${train}
  </svg>`;
}

function stationList(state) {
  const stations = state.players.flatMap(player => {
    const path = railStationPath(state.round.yard, player.id);
    return path ? [{ number: path.station, name: player.name, side: path.route[0].track }] : [];
  }).sort((a, b) => a.number - b.number);
  return `<ul class="rail-stations" aria-label="İstasyon sahipleri">${stations.map(station => `<li>
    <strong>${stationLabel(station.number)}</strong><span>${esc(station.name)} · ${station.side === 0 ? 'Üst hat' : 'Alt hat'}</span></li>`).join('')}</ul>`;
}

function previewText(state, choice) {
  const trip = traceRail(state.round.yard, node => choice === node.id ? 1 - node.setting : node.setting);
  const condition = choice ? `Yalnızca M${choice} çevrilirse` : 'Makaslar yerinde kalırsa';
  return `${condition} tren ${trip.destination} numaralı istasyona gider.`;
}

export function updateRailPreview(state, form) {
  const choice = Number(new FormData(form).get('switch'));
  document.querySelector('[data-rail-map]').innerHTML = railMap(state, choice);
  document.querySelector('[data-rail-preview]').textContent = previewText(state, choice);
  form.querySelector('button').disabled = false;
}

export function railHost(state) {
  const message = state.stage === 'rail-run' ? 'Makaslar kilitlendi. Trenin gittiği hattı takip edin.' :
    'Oyuncular telefonlarından bir makas seçiyor. Aynı makasa gelen her iki hamle birbirini götürür.';
  return `<p class="intro">${message}</p>${railMap(state)}${stationList(state)}`;
}

export function railPhone(state) {
  if (state.stage === 'rail-run') return `<h1 id="player-heading" tabindex="-1">Tren yola çıktı</h1>${railMap(state)}`;
  const { self, round } = state;
  const target = railStationPath(round.yard, self.id);
  const instructions = target.route.map(step => `M${step.id} ${branchLabel(step.track)}`).join(' · ');
  const choice = self.answer ?? 0;
  const feedback = self.answered ? `<p class="signal-feedback" role="status">${icon('check', 18)} ${choice ? `M${choice} hamlen kilitlendi.` : 'Pas seçimin kilitlendi.'} Diğer hamleler açılınca tren yola çıkacak.</p>` : '';
  const controls = self.answered ? '' : `<form id="rail-form" class="rail-form">
    <fieldset class="rail-controls"><legend>Gizli hamlen</legend>
      ${Array.from({ length: round.switchCount }, (_, index) => index + 1).map(id =>
        `<label><input type="radio" name="switch" value="${id}" aria-label="Makas ${id}" required><span>M${id}</span></label>`).join('')}
      <label><input type="radio" name="switch" value="0" required><span>Pas geç</span></label>
    </fieldset>
    <p class="rail-preview" data-rail-preview aria-live="polite">${previewText(state, 0)}</p>
    <button type="submit" class="button primary" disabled>Hamleyi kilitle</button>
  </form>`;
  return `<h1 id="player-heading" tabindex="-1">Makasını seç</h1>
    <p class="rail-target"><strong>Senin istasyonun ${target.station}</strong><span>İstasyonuna giden yol · ${instructions}</span></p>
    <div data-rail-map>${railMap(state, choice)}</div>${feedback}${controls}`;
}

export function railOutcome(state) {
  const { railTrip: trip } = state.round;
  const events = trip.counts.slice(1).flatMap((count, index) => count ? [`<li><strong>M${index + 1}</strong> · ${count} hamle · ${count % 2 ? 'Yön değişti' : 'Hamleler birbirini götürdü'}</li>`] : []);
  return `<div class="result-callout rail-outcome"><p>Tren <strong>${trip.destination} numaralı istasyona</strong> ulaştı.</p>
    <p>İstasyon sahibi <strong>${playerName(state, trip.player)}</strong></p>
    ${events.length ? `<ul>${events.join('')}</ul>` : '<p>Makaslar yerinde kaldı.</p>'}</div>
    ${state.self ? '' : railMap(state)}`;
}
