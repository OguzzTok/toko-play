import * as T from '../../../assets/vendor/three.module.js';
import { simulate, values, ball, peg } from './engine.mjs';
import { esc } from '../../ui.mjs';

const colors = [
  '#ee4526',
  '#4187ed',
  '#fee05f',
  '#e565b7',
  '#61ddaf',
  '#ad77df',
  '#ff9133',
  '#cddf64',
  '#4dcfef',
  '#af3846',
  '#f6ece0',
  '#202535',
];
const name = (s, id) => esc(s.players.find((p) => p.id === id)?.name);
const numeral = (i) => `<i class="mb-no" style="--ball:${colors[i]}">${i + 1}</i>`;
function arena(state, player) {
  const { seats, phase, replay, own } = state.round.marble;
  const index = player ? seats.findIndex((s) => s.id === state.self.id) : -1;
  const ready = seats.filter((s) => s.ready).length;
  const controls = player && !replay && !own;
  return `<div class="mb-wrap">
    <div class="mb-heading">
      <b>${player ? numeral(index) + ' Sen' : 'Atış ' + (phase + 1) + '/3'}</b>
      <span>${player ? `${phase + 1}/3 · ` : ''}${values[phase]} puan</span>
      <span data-mb-status>${replay ? '' : ready + '/' + seats.length + ' hazır'}</span>
    </div>
    <div class="mb-table" ${controls ? 'tabindex="0" role="application" aria-label="Tahtaya dokun veya oklarla nişan al"' : ''}>
      <canvas class="mb-art"></canvas>
    </div>
    ${
      controls
        ? `<div class="mb-controls">
      <button data-mb-iron aria-pressed="false" ${seats[index].spent ? 'disabled' : ''}><i></i>Demir <small>${seats[index].spent ? '0' : '1'} hak</small></button>
      <button data-mb-fire disabled>Vur!</button>
      <button data-mb-speed aria-pressed="false"><b>»</b>Sert</button>
      </div>`
        : player
          ? `<strong class="mb-rest" aria-live="polite">${replay ? '' : 'Atışın hazır'}</strong>`
          : ''
    }
    ${player ? '' : `<ul class="mb-chips">${seats.map((p, i) => `<li>${numeral(i)}${name(state, p.id)} <b data-mb-seat="${i}">${p.score}</b></li>`).join('')}</ul>`}
  </div>`;
}
export const hostView = (s) => arena(s, false);
export const phoneView = (s) =>
  `<h1 id="player-heading" tabindex="-1" class="mb-hint">${s.round.marble.replay ? 'Çarpışma!' : s.round.marble.own ? 'Rakiplerini izle' : 'Masaya dokun, nişan al'}</h1>${arena(s, true)}`;
export const resultView = (s) => {
  const shots = s.result.shots;
  return `<div class="mb-stats">${shots
    .map((line, i) => {
      const j = s.self ? s.round.marble.seats.findIndex((p) => p.id === s.self.id) : -1;
      const win = line.indexOf(Math.max(...line));
      return `<span>${i + 1}. atış<b>${j >= 0 ? '+' + line[j] : line[win] ? name(s, s.round.marble.seats[win].id) : '—'}</b></span>`;
    })
    .join('')}</div>`;
};
export function sync(root, state) {
  const m = state.round.marble;
  if (!m.replay)
    root.querySelector('[data-mb-status]').textContent =
      m.seats.filter((s) => s.ready).length + '/' + m.seats.length + ' hazır';
}

// Coordinates are shared with the physics engine. The cushions and the bumpers
// are real meshes. An orthographic camera keeps aim consistent across displays.
const W = 11.4,
  H = 10.8,
  tilt = 0.9,
  lift = Math.sqrt(1 - tilt * tilt);
let renderer;
function field(target) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.translate(512, 512);
  g.scale(102.4, 102.4);
  const felt = g.createRadialGradient(-1, -2, 0.1, 0, 0, 6);
  felt.addColorStop(0, '#248b79');
  felt.addColorStop(1, '#0a423e');
  g.fillStyle = felt;
  g.fillRect(-5, -5, 10, 10);
  g.strokeStyle = '#eacc8788';
  g.lineWidth = 0.018;
  const circle = (x, y, r, fill) => {
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    g.stroke();
  };
  for (let i = 0; i < 72; i++) {
    g.rotate(Math.PI / 36);
    g.fillStyle = '#fbdca5';
    g.fillRect(-0.012, 4.71, 0.024, i % 3 ? 0.08 : 0.19);
  }
  circle(0, 0, 4.6);
  circle(0, 0, 4.54);
  g.setLineDash([0.09, 0.13]);
  circle(0, 0, 3.55);
  g.setLineDash([]);
  g.translate(target.x, target.z);
  g.strokeStyle = '#ffdc95';
  g.lineWidth = 0.034;
  circle(0, 0, 1.62, '#075b50');
  circle(0, 0, 1.18, '#b64029');
  circle(0, 0, 0.79, '#fad48d');
  circle(0, 0, 0.47, '#c73f25');
  g.fillStyle = '#fff2ca';
  g.font = '.6px Georgia';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('✦', 0, 0.035);
  return c;
}
function graphics(el, m, art) {
  if (renderer === undefined) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    renderer = context ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true }) : null;
  }
  if (!renderer) return null;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 60);
  cam.position.set(0, tilt * 20, lift * 20);
  cam.lookAt(0, 0, 0);
  const key = new T.DirectionalLight('#fff7d6', 2.3);
  key.position.set(-4, 9, -5);
  const rim = new T.DirectionalLight('#daeeff', 1.35);
  rim.position.set(4, 4, 4);
  scene.add(key, rim, new T.HemisphereLight(0xfffbee, 0x74614f, 1.45));
  const tex = new T.CanvasTexture(art);
  tex.colorSpace = T.SRGBColorSpace;
  function mesh(geo, mat, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(geo, mat);
    obj.position.set(x, y, z);
    scene.add(obj);
    return obj;
  }
  const gold = new T.MeshPhongMaterial({ color: '#edaa49', specular: 0xffefae, shininess: 35 });
  const red = new T.MeshPhongMaterial({ color: '#902d20', specular: 0xffbd75 });
  const dark = new T.MeshPhongMaterial({ color: '#2b1915' });
  function disk(r, y, h, mat, x, z) {
    return mesh(new T.CylinderGeometry(r, r, h, 80), mat, x, y, z);
  }
  disk(5.43, -0.34, 0.4, dark);
  disk(5.39, -0.13, 0.1, gold);
  disk(5.34, -0.02, 0.16, red);
  disk(5.08, 0.07, 0.04, dark);
  const bed = mesh(new T.CircleGeometry(5, 128), new T.MeshBasicMaterial({ map: tex }), 0, 0.1, 0);
  bed.rotation.x = -Math.PI / 2;
  for (const [r, tube, mat] of [
    [5.06, 0.098, gold],
    [5.22, 0.082, red],
    [5.33, 0.045, gold],
  ]) {
    mesh(new T.TorusGeometry(r, tube, 10, 96), mat, 0, 0.21).rotation.x = Math.PI / 2;
  }
  for (const p of m.pegs) {
    disk(peg, 0.26, 0.3, red, p.x, p.z);
    disk(peg + 0.015, 0.425, 0.06, gold, p.x, p.z);
    disk(0.27, 0.47, 0.05, dark, p.x, p.z);
    disk(0.18, 0.51, 0.04, gold, p.x, p.z);
  }
  const spheres = new T.SphereGeometry(ball, 32, 24);
  const shadowMat = new T.MeshBasicMaterial({ color: 0x071918, transparent: true, opacity: 0.54 });
  const balls = m.seats.map((p, i) => {
    const body = mesh(
      spheres,
      new T.MeshPhongMaterial({ color: colors[i], shininess: 44, specular: 0xffffff }),
    );
    const shadow = mesh(new T.CircleGeometry(ball * 1.15, 32), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    return { body, shadow };
  });
  renderer.setSize(880, Math.round((880 * H) / W), false);
  renderer.domElement.className = 'mb-world';
  el.prepend(renderer.domElement);
  return {
    paint(positions) {
      balls.forEach(({ body, shadow }, i) => {
        const [x, z] = positions[i];
        body.position.set(x, ball + 0.1, z);
        shadow.position.set(x + 0.06, 0.115, z + 0.09);
      });
      renderer.render(scene, cam);
    },
    dispose() {
      renderer.domElement.remove();
      tex.dispose();
      const materials = new Set(),
        geometries = new Set();
      scene.traverse((o) => {
        if (o.isMesh) {
          materials.add(o.material);
          geometries.add(o.geometry);
        }
      });
      for (const item of [...materials, ...geometries]) item.dispose();
      renderer.renderLists.dispose();
    },
  };
}
export function mount(root, state, send) {
  const el = root.querySelector('.mb-table');
  if (!el) return;
  const m = state.round.marble,
    who = m.seats.findIndex((p) => p.id === state.self?.id);
  const c = el.querySelector('canvas'),
    g = c.getContext('2d');
  c.width = 1140;
  c.height = 1080;
  const art = field(m.target);
  const world = graphics(el, m, art);
  const x = (u) => 570 + u * 100,
    y = (v, h = 0.44) => 540 + (v * tilt - h * lift) * 100;
  const start = performance.now() - (state.duration - state.remaining);
  const aim = { ...m.target, power: 1, iron: false, phase: m.phase, ...m.own };
  const seat = m.seats[who];
  let frame,
    settled = false,
    aimed = !!m.own;
  const dot = (a, b, r, fill, stroke) => {
    g.beginPath();
    g.arc(a, b, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 5;
      g.stroke();
    }
  };
  function render() {
    const t = Math.max(0, performance.now() - start);
    const at = Math.min(60, t / 50),
      n = Math.floor(at);
    const positions = m.seats.map((p, i) => {
      if (!m.replay) return [p.x, p.z];
      const from = m.replay.frames[n][i],
        to = m.replay.frames[Math.min(60, n + 1)][i];
      return from.map((v, j) => v + (to[j] - v) * (at - n));
    });
    world?.paint(positions);
    g.clearRect(0, 0, c.width, c.height);
    if (!world) {
      g.save();
      g.translate(570, 536);
      g.scale(1, tilt);
      dot(0, 0, 520, '#92291e', '#ebb85c');
      g.beginPath();
      g.arc(0, 0, 500, 0, Math.PI * 2);
      g.clip();
      g.drawImage(art, -500, -500, 1000, 1000);
      g.restore();
      for (const p of m.pegs) dot(x(p.x), y(p.z), 38, '#a33720', '#edb445');
    }
    if (seat && aimed && !m.replay) {
      const path = simulate([seat], m.pegs, new Map([[seat.id, aim]]));
      let last = path[0][0];
      for (const [p] of path) {
        if (Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.24) continue;
        dot(x(p[0]), y(p[1]), 6, '#fff4c3');
        last = p;
      }
      const [a, b] = path.at(-1)[0];
      dot(x(a), y(b), 22, '#ffffff44', '#fff8d6');
    }
    positions.forEach(([a, b], i) => {
      const xx = x(a),
        yy = y(b);
      if (m.replay)
        for (let j = 1; j < 5 && n >= j; j++) {
          const [u, v] = m.replay.frames[n - j][i];
          dot(x(u), y(v), 10 - j * 2, colors[i] + 'aa');
        }
      if (!world) dot(xx, yy, 34, colors[i], '#fef3c4');
      if (i === who || m.replay?.iron[i])
        dot(xx, yy, 42, 'transparent', m.replay?.iron[i] || (i === who && aim.iron) ? '#ffcf56' : 'white');
      dot(xx, yy, 20, '#fff6db');
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillStyle = '#13293b';
      g.font = 'bold 33px sans-serif';
      g.fillText(i + 1, xx, yy + 1);
    });
    if (m.replay && at < 60) frame = requestAnimationFrame(render);
    else if (m.replay && !settled) {
      settled = true;
      const gains = m.replay.gains;
      const rest = root.querySelector('.mb-rest');
      if (rest) rest.textContent = '+' + gains[who] + ' puan';
      root
        .querySelectorAll('[data-mb-seat]')
        .forEach((b, i) => (b.textContent = m.seats[i].score + ' + ' + gains[i]));
    }
  }
  const fire = root.querySelector('[data-mb-fire]');
  if (fire) {
    const point = (x, z) => {
      aim.x = x;
      aim.z = z;
      if (!aimed) {
        aimed = true;
        fire.disabled = false;
        root.querySelector('.mb-hint').textContent = 'Atışını ayarla ve vur';
      }
      render();
    };
    const move = (e) => {
      const rect = el.getBoundingClientRect();
      const a = ((e.clientX - rect.left) / rect.width - 0.5) * W;
      const b = (((e.clientY - rect.top) / rect.height - 0.5) * H + 0.44 * lift) / tilt;
      const k = Math.min(1, 5 / Math.max(0.001, Math.hypot(a, b)));
      point(a * k, b * k);
    };
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      move(e);
    };
    el.onpointermove = (e) => {
      if (el.hasPointerCapture(e.pointerId)) move(e);
    };
    el.onkeydown = (e) => {
      const delta = { ArrowUp: [0, -0.2], ArrowDown: [0, 0.2], ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0] }[
        e.key
      ];
      if (!delta) return;
      e.preventDefault();
      const a = aim.x + delta[0],
        b = aim.z + delta[1];
      if (Math.hypot(a, b) <= 5) point(a, b);
    };
    fire.onclick = () => send({ ...aim });
    root.querySelector('[data-mb-iron]').onclick = (e) => {
      aim.iron = !aim.iron;
      e.currentTarget.setAttribute('aria-pressed', aim.iron);
      render();
    };
    root.querySelector('[data-mb-speed]').onclick = (e) => {
      aim.power = aim.power === 1 ? 1.65 : 1;
      e.currentTarget.setAttribute('aria-pressed', aim.power > 1);
      render();
    };
  }
  render();
  return () => {
    cancelAnimationFrame(frame);
    world?.dispose();
  };
}
