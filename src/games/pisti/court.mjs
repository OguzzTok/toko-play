// The indices are outlines so every device shows the same condensed numerals.
const ink = '#132635',
  red = '#bf301e',
  gold = '#f7bc53',
  ivory = '#fff6dd';
const indices = [
  'M0 22v-2h2L8 0h4l6 20h2v2h-9v-2h2l-1-4H6l-1 4h2v2ZM7 13h4L9 5Z',
  'M2 7C2-3 18-2 18 6c0 5-5 7-11 12h8l1-3h2v7H2v-3C8 12 13 10 13 6 13 2 7 1 5 5a2.5 2.5 0 1 1-3 2Z',
  'M2 6C2-2 18-2 18 5c0 3-2 5-5 5.5 8 2 6 12-3 12C0 23 0 14 5 15q3 1 1 4C13 23 17 12 8 12H7V9h1C16 9 14 0 6 4Q8 7 5 8 2 9 2 6Z',
  'M1 14 11 0h5v13h3v3h-3v4h2v2H8v-2h3v-4H1ZM5 13h6V5Z',
  'M3 0h15l-1 4H6l-.4 5C18 3 23 19 13 22 2 25-1 14 5 15q3 1 1 4c10 4 10-15-1-7H2Z',
  'M15 3C10 1 7 5 7 10c5-5 12-1 12 5C19 25 1 26 1 12 1 1 11-3 17 2l-1 3ZM10 10c-5 0-4 10 0 10 5 0 5-10 0-10Z',
  'M2 0h16v3C13 11 12 15 12 22H6C6 15 10 9 15 4H6L4 8H2Z',
  'M6 11C-1 7 2 0 10 0s11 7 4 10c8 5 4 13-4 13S-2 15 6 11ZM11.5 9C20 1 0 0 9 8ZM8 12C-2 22 21 22 11 14Z',
  'M5 19c5 2 8-2 8-7C8 17 1 13 1 7 1-3 19-4 19 10c0 11-10 15-16 10l1-3ZM10 12c5 0 4-10 0-10-5 0-5 10 0 10Z',
  'M0 4 5 0h2v20h2v2H0v-2h2V5L0 6ZM17 0C8 0 8 22 17 22S26 0 17 0ZM17 3C14 3 14 19 17 19S20 3 17 3Z',
  'M7 0h12v2h-3v13c0 10-15 10-15 2a3 3 0 1 1 5 2q5 3 5-5V2H7Z',
  'M10 0C-2 0-2 20 10 20c3 0 7 6 10 1l-1-1q-2 1-5-1C23 14 20 0 10 0ZM10 3c6 0 6 14 0 14S4 3 10 3Z',
  'M0 0h9v2H7v8l7-8h-2V0h8v2h-2l-6 7 7 11h1v2h-9v-2h2l-5-8-1 1v7h2v2H0v-2h2V2H0Z',
];
const suits = [
  'M-2 1C-11 11-15-7-4-4-11-14 11-14 4-4 15-7 11 11 2 1Q2 7 6 10H-6Q-2 7-2 1Z',
  'M0-11 8 0 0 11-8 0Z',
  'M0 10C-2 5-10 2-10-4-10-11-3-11 0-6 3-11 10-11 10-4 10 2 2 5 0 10Z',
  'M0-11C-2-7-10-4-10 1-10 7-4 8-1 4Q-2 8-5 10H5Q2 8 1 4C4 8 10 7 10 1 10-4 2-7 0-11Z',
];
function pip(suit, x, y, scale, flip = false) {
  return `<path transform="translate(${x} ${y}) scale(${flip ? -scale : scale})" d="${suits[suit]}"/>`;
}
function twice(part) {
  return `${part}<g transform="rotate(180 50 71)">${part}</g>`;
}
function pips(n, suit) {
  if (n === 1) {
    if (suit !== 3) return pip(suit, 50, 71, 2.25);
    return `<g transform="translate(50 71)">
      <path d="M0-39Q4-28 21-17L0-29-21-17Q-4-28 0-39M0 35 12 28H-12Z" fill="#bd8837"/>
      ${pip(3, 0, 0, 2.75)}
      <g fill="${gold}">${pip(3, 0, 0, 2.25)}</g>
      ${pip(3, 0, 0, 2)}
      <path d="M0-14Q1-3 10-2 1 0 0 10-1 0-10-2-1-3 0-14" fill="${ivory}"/>
    </g>`;
  }
  const rows = n >= 9 ? [26, 56, 86, 116] : n === 4 || n === 5 ? [28, 114] : [28, 71, 114];
  const points = [];
  for (const y of rows) {
    if (n < 4) {
      if (y !== 71 || n === 3) points.push([50, y]);
    } else points.push([37, y], [63, y]);
  }
  if (n === 5 || n === 9) points.push([50, 71]);
  if (n === 7 || n === 8) points.push([50, 49]);
  if (n === 8) points.push([50, 93]);
  if (n === 10) points.push([50, 41], [50, 101]);
  return points.map(([x, y]) => pip(suit, x, y, n < 4 ? 1.27 : n >= 9 ? 0.81 : 0.94, y > 71)).join('');
}

const cat = `<path d="M30 22 41 31Q50 28 59 31L70 22 68 39Q70 51 50 58 30 51 32 39Z" fill="${ink}" stroke="${gold}" stroke-width="1"/>
  <path d="M32 26 35 36 39 32M68 26 65 36 61 32" fill="#e85834"/>
  <path d="M35 38Q46 37 48 45 41 45 35 38M65 38Q54 37 52 45 59 45 65 38" fill="${gold}"/>
  <path d="M42 39q-1 3 1 5 1-3-1-5M58 39q1 3-1 5-1-3 1-5" fill="${ink}"/>
  <path d="M47 46h6l-3 3Z" fill="#ffb26b"/>
  <path d="M43 50q4 3 7-1 3 4 7 1M42 46l-14-2m14 4-15 2m31-4 14-2m-14 4 15 2" fill="none" stroke="${ivory}" stroke-width=".85"/>`;

const hats = [
  `<path fill="${gold}" d="M54 27Q53 9 72 11L61 17l6-1Q63 22 54 22L51 30Z"/><path d="M34 30Q23 23 40 19 59 13 62 26Z" fill="${red}" stroke="${ink}"/><path d="m34 29 27-6 1 4-26 6Z" fill="${gold}"/>`,
  `<path fill="${gold}" d="M38 31 36 18 44 25 50 13 56 25 64 18 62 31 50 29Z"/><path fill="${red}" d="m50 19 4 6-4 3-4-3Z"/><circle fill="${ivory}" cx="50" cy="12" r="2"/>`,
  `<path d="M37 31 34 15 42 22 46 13 50 21 55 13 59 22 66 15 63 31Z" fill="${gold}"/><path d="M37 27H63" stroke="${red}" stroke-width="4"/><path d="M50 23 54 27 50 31 46 27Z" fill="${ivory}"/>`,
];
function court(n, suit) {
  const textile = n === 12 ? '#256962' : n === 11 ? '#305679' : red;
  const portrait = `<rect x="25" y="8" width="50" height="63" fill="${textile}"/>
    <path d="M25 71V57l18-8h14l18 8v14Z" fill="${gold}"/>
    <path d="M25 71V60l12-5 13 11 13-11 12 5v11Z" fill="${ink}"/>
    <path d="M30 52Q37 72 50 68 63 72 70 52L50 57Z" fill="${red}" stroke="${gold}"/>
    ${cat}${hats[n - 11]}
    <circle cx="50" cy="63" r="3.5" fill="${gold}"/><circle cx="50" cy="63" r="1.8" fill="${ink}"/>
    <path d="M25 63 34 71H25M75 63 66 71H75" fill="${red}"/>
    ${pip(suit, 13.5, 65, 0.91)}`;
  return `${twice(portrait)}<rect x="25" y="8" width="50" height="126" rx="1" stroke="${ink}" fill="none" stroke-width="1.4"/>`;
}
const reverse = `<rect x="4" y="4" width="92" height="134" rx="6" fill="${ink}"/>
  <rect x="7" y="7" width="86" height="128" rx="4" stroke="${gold}" fill="none"/>
  ${twice(`<path d="M10 46Q26 41 28 12H72Q74 41 90 46M10 83 10 51Q31 43 50 17 69 43 90 51V83" fill="none" stroke="${gold}"/>
    <g fill="${red}">${pip(2, 18, 20, 0.7)}${pip(1, 82, 20, 0.7)}</g>
    <path d="M50 23 53 29 59 30 53 32 50 38 47 32 41 30 47 29Z" fill="${gold}"/>`)}
  <circle cx="50" cy="71" r="33" fill="${red}" stroke="${gold}" stroke-width="2"/>
  <circle cx="50" cy="71" r="29" fill="none" stroke="${gold}" stroke-width="3" stroke-dasharray="1 3"/>
  <g transform="translate(-5 27) scale(1.1)">${cat}</g>`;

// The only variable content is an index into this local 52-card pack.
const pack = new Map();
export function face(card) {
  if (!Number.isInteger(card) || card < 0 || card > 51) card = null;
  if (!pack.has(card)) {
    const suit = card % 4,
      n = Math.floor(card / 4) + 1;
    const index = `<path d="${indices[n - 1]}" fill-rule="evenodd" transform="translate(3 6) scale(${n === 10 ? 0.96 : 1.1} 1.1)"/>${pip(suit, 14, 40, 0.87)}`;
    const art = card === null ? reverse : twice(index) + (n > 10 ? court(n, suit) : pips(n, suit));
    pack.set(
      card,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 142" width="100%" height="100%" aria-hidden="true" fill="${suit === 1 || suit === 2 ? red : ink}">
      <rect x=".7" y=".7" width="98.6" height="140.6" rx="8" fill="${ivory}" stroke="#ccab70" stroke-width="1.4"/>${art}</svg>`,
    );
  }
  return pack.get(card);
}
