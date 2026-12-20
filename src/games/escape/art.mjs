export function skyline() {
  const row = (n, y, fill) =>
    Array.from({ length: n }, (_, i) => {
      const x = i * (330 / n) - 6,
        width = 330 / n + 3,
        height = 18 + ((i * 73 + n) % 34);
      const lamps = [0, 1, 2]
        .map(
          (k) =>
            `<path d="M${x + 4 + k * 6} ${y - height + 6}v5m0 5v4" stroke="#ffbb56" stroke-width="2" opacity="${(k + i) % 2 ? 0.75 : 0.25}"/>`,
        )
        .join('');
      return `<path fill="${fill}" d="M${x} ${y}v-${height}l${width / 2}-10 ${width / 2} 10v${height}Z"/>${lamps}`;
    }).join('');
  return `<svg viewBox="0 0 330 130" preserveAspectRatio="none" class="es-sky" aria-hidden="true">
    <circle cx="238" cy="42" r="34" fill="#ffda83"/>
    <path d="M10 20h70m102 7h60m-38 12h49m8 17h56M11 50h32m-22 8h73" fill="none" stroke="#a64b42" stroke-width="3"/>
    <g fill="#ffd686">${[13, 116, 169, 295].map((x, i) => `<path d="M${x} ${11 + i * 7}l2 6 4 1-4 2-2 6-2-6-5-2 5-1Z"/>`).join('')}</g>
    ${row(12, 101, '#6b3442')}${row(15, 126, '#291e39')}
    <g fill="#121d2c"><path d="M0 108H330V130H0z"/><path d="M45 110V51h24v59M41 52 57 18 73 52Z"/><circle cx="57" cy="61" r="8" fill="#f8d07a"/><path d="M57 55v6l4 3" fill="none" stroke="#953821" stroke-width="2"/></g>
  </svg>`;
}

export const runner = `<svg viewBox="0 0 80 92" class="es-cat" aria-hidden="true">
  <path d="M37 57Q56 57 63 44Q72 26 78 43Q76 48 72 44Q71 73 39 76Z" fill="#0d141e" stroke="#edb560" stroke-width="2"/>
  <path d="M30 38C-3 30 16 53 1 61Q18 68 32 40Z" fill="#ee4d29" stroke="#ff9758"/>
  <ellipse cx="40" cy="77" rx="12" ry="14" fill="#11121c" stroke="#deb161" stroke-width="3"/>
  <path d="M24 77V60Q24 39 40 37Q56 39 56 60V77Z" fill="#b53326" stroke="#ffb84f" stroke-width="3"/>
  <path d="M31 45H49L56 60H24Z" fill="#1b1727"/>
  <rect x="31" y="66" width="18" height="8" rx="3" fill="#fff1a3"/>
  <path d="M20 38Q13 26 17 4L31 15Q42 11 49 15L64 4Q70 31 58 39Q41 49 20 38Z" fill="#161723" stroke="#f6bb6e" stroke-width="2"/>
  <path d="m19 21 17 4-4 8-9-3Zm42 0-17 4 5 8 8-3Z" fill="#ffc45f"/>
  <path d="M21 39Q39 47 59 39L57 48Q41 54 20 46Z" fill="#e54129"/>
</svg>`;
export const barrier = `<svg viewBox="0 0 88 56" aria-hidden="true">
  <path d="M13 56V7m62 49V7" stroke="#f4ca79" stroke-width="7"/>
  <rect x="2" y="6" width="84" height="30" rx="3" fill="#a52a20" stroke="#30182b" stroke-width="2"/>
  <path d="M4 32 19 8h13L16 34H4Zm23 2L43 8h13L40 34Zm24 0L67 8h13L64 34Zm24 0 9-15v15Z" fill="#ffe4ae"/>
  <path d="M8 53h10m52 0h10" stroke="#f8b662" stroke-width="5"/>
</svg>`;
