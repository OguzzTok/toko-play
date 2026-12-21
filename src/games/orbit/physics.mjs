// Fixed steps keep the preview, referee and replay independent of display refresh rate.
export const origin = { x: 180, y: 322 };
export const steps = 180;
export const maps = [
  [
    [96, 192, 31],
    [248, 128, 35],
  ],
  [
    [103, 118, 41],
    [226, 240, 23],
    [294, 79, 16],
  ],
  [
    [82, 232, 21],
    [184, 158, 42],
    [292, 216, 23],
  ],
];

export function fly({ planets, stars }, { angle, power }) {
  const rad = (angle * Math.PI) / 180;
  const speed = 1.08 + power * 0.019;
  let vx = Math.sin(rad) * speed;
  let vy = -Math.cos(rad) * speed;
  let { x, y } = origin;
  const path = [origin],
    hits = [];
  let crash = false;
  for (let i = 1; i <= steps; i++) {
    for (const [px, py, r] of planets) {
      const dx = px - x,
        dy = py - y;
      const pull = (6.6 * r) / Math.pow(dx * dx + dy * dy, 1.5);
      vx += dx * pull;
      vy += dy * pull;
    }
    x += vx;
    y += vy;
    if (x < 0 || y < 0 || x > 360 || y > 360) break;
    path.push({ x, y });
    if (planets.some(([px, py, r]) => Math.hypot(px - x, py - y) <= r + 3)) {
      crash = true;
      break;
    }
    stars.forEach((star, index) => {
      if (hits[index] === undefined && Math.hypot(star.x - x, star.y - y) <= 14) hits[index] = i;
    });
  }
  return { path, hits, crash };
}

function clear(field, { x, y }) {
  return (
    Math.min(x, 360 - x, y, 360 - y) > 19 &&
    y < 268 &&
    field.planets.every(([px, py, r]) => Math.hypot(px - x, py - y) > r + 21) &&
    field.stars.every((star) => Math.hypot(x - star.x, y - star.y) > 48)
  );
}

// Place targets on feasible arcs. Choose widely separated locations for alternate routes.
export function sky(index, flip, shuffle) {
  const planets = maps[index].map(([x, y, r]) => [flip ? 360 - x : x, y, r]);
  const field = { planets, stars: [] };
  const routes = [];
  for (let angle = -54; angle <= 54; angle += 3) {
    for (const power of [35, 60, 83, 100]) {
      const route = fly(field, { angle, power });
      if (route.path.length >= 88) routes.push(route.path.filter((p) => clear(field, p)));
    }
  }
  for (const path of shuffle(routes)) {
    const options = path.filter((p) => clear(field, p));
    if (options.length < 8) continue;
    for (const point of [options.at(-1), options[0]]) {
      if (!clear(field, point)) continue;
      const { x, y } = point;
      field.stars.push({ x: Math.round(x), y: Math.round(y), value: y < 108 ? 6 : y < 190 ? 4 : 2 });
      if (field.stars.length === 7) return field;
    }
  }
  return field;
}
