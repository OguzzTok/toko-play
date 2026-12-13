// Original marks for the game catalog. The silhouettes hold up on the shared screen and on phones.
const MARKS = {
  taboo: `<path class="logo-paper" d="M11 13h42a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H28L16 54v-9h-5a6 6 0 0 1-6-6V19a6 6 0 0 1 6-6Z"/><path d="M14 25h24m-24 9h33M8 55 56 9"/>`,
  bluff: `<path class="logo-accent" d="m8 14 33-6 7 38-33 6Z"/><path class="logo-paper" d="m24 18 31 4-4 36-32-4Z"/><path d="M24 39q13-15 26 0-13 13-26 0Z"/><circle class="logo-ink" cx="37" cy="39" r="3"/>`,
  maze: `<path class="logo-paper" d="M8 8h48v48H8Z"/><path d="M17 17h30v30H17V25h22v13H26m13-13v-8m8 21h9"/><path class="logo-ink" d="m23 28 8 10-8 5Z"/>`,
  quiz: `<path class="logo-paper" d="M13 17h27a7 7 0 0 1 7 7v10a7 7 0 0 1-7 7H27L17 48v-7h-4a7 7 0 0 1-7-7V24a7 7 0 0 1 7-7Z"/>
    <path d="M21 25a5.5 5.5 0 1 1 8.2 4.8c-1.7 1-2.7 1.8-2.7 3.2"/><circle class="logo-ink" cx="26.5" cy="37" r="1.5"/>
    <path class="logo-accent" d="m48 7 3 7 7 2-7 3-3 7-3-7-7-3 7-2Z"/>`,
  impostor: `<path class="logo-accent" d="m39 14 16 13-4 20a9 9 0 0 1-14 4L26 42l3-20Z"/>
    <path class="logo-paper" d="M9 15q15-8 30 0v14c0 10-7 19-15 22-8-3-15-12-15-22Z"/>
    <path d="M15 25q3-2 6 0m6 0q3-2 6 0m-16 8q7 8 14 0m7 8q5-4 9 0"/>`,
  closest: `<circle class="logo-paper" cx="28" cy="35" r="21"/><circle cx="28" cy="35" r="13"/><circle class="logo-accent" cx="28" cy="35" r="5"/>
    <path d="m28 35 26-26m-14 3 12-1 1 12"/><path class="logo-ink" d="m54 8-10 4 8 1 1 8 4-10Z"/>`,
  word: `<rect class="logo-paper" x="7" y="13" width="32" height="35" rx="6" transform="rotate(-12 23 30)"/>
    <rect class="logo-accent" x="30" y="25" width="25" height="28" rx="5" transform="rotate(11 42 38)"/>
    <path d="m13 36 7-16 7 16m-11-5h8m14 5q4-5 8 0l-8 9h9"/>`,
  memory: `<rect class="logo-paper" x="9" y="9" width="46" height="46" rx="9"/>
    <circle class="logo-accent" cx="23" cy="23" r="6"/><path d="m41 17 6 6-6 6-6-6Zm-18 17 6 12H17Z"/><rect class="logo-ink" x="36" y="36" width="10" height="10" rx="2"/>`,
  reaction: `<path class="logo-paper" d="M9 42h46v6a8 8 0 0 1-8 8H17a8 8 0 0 1-8-8Z"/>
    <path class="logo-accent" d="M16 42v-5c0-6 5-9 10-9h12c5 0 10 3 10 9v5Z"/>
    <path class="logo-ink" d="m34 6-9 12h7l-2 8 10-12h-7Z"/><path d="M12 21 8 17m44 4 4-4"/>`,
  majority: `<path class="logo-paper" d="M12 12h20a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6H21l-7 6v-6h-2a6 6 0 0 1-6-6v-9a6 6 0 0 1 6-6Z"/>
    <path class="logo-accent" d="M36 28h17a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-2v6l-8-6h-7a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5Z"/>
    <path d="m13 22 4 4 8-8m15 20h9"/>`,
  who: `<circle class="logo-paper" cx="32" cy="21" r="8"/><path class="logo-accent" d="M17 49v-2a15 15 0 1 1 30 0v2Z"/>
    <path d="M14 21a6 6 0 1 0 0 12c-5 1-8 5-8 10m44-22a6 6 0 1 1 0 12c5 1 8 5 8 10"/><path class="logo-ink" d="m32 35 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z"/>`,
  draw: `<path class="logo-paper" d="M12 12h29v37H12a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5Z"/>
    <path d="M14 39c8-21 18 3 24-9m-23-8h8"/>
    <path class="logo-accent" d="m25 49 6-12L49 16a5 5 0 0 1 7 6L38 43Z"/><path d="m31 37 7 6m7-23 7 6"/>`,
  sort: `<path class="logo-paper" d="M28 12h24v10H28Zm-5 15h29v10H23Zm-5 15h34v10H18Z"/>
    <path d="M12 36V13m-5 6 5-6 5 6"/><path class="logo-accent" d="M38 12h14v10H38Zm-5 15h19v10H33Zm-5 15h24v10H28Z"/>`,
  run: `<rect class="logo-paper" x="17" y="9" width="37" height="37" rx="8" transform="rotate(8 35 27)"/>
    <path class="logo-accent" d="M36 28h15v15H36Z" transform="rotate(8 43 35)"/>
    <path d="m34 10-5 35M17 26l36 5m-31-9 4-5-1 8m15 17 6-7m-35 2H6m12 8H8m15 8H12"/>`,
  sum: `<rect class="logo-paper" x="10" y="12" width="44" height="40" rx="8"/>
    <path d="M18 25h12m-6-6v12m13-3h9"/><path class="logo-accent" d="M17 36h30v9H17Z"/><path d="M26 39h12m-12 3h12"/>`,
  rps: `<path class="logo-paper" d="M8 33 14 24l8 3 5 8-4 7H12Z"/><path class="logo-accent" d="m22 10 16 1 2 20-16-1Z"/>
    <path d="m28 17 6 1m-6 5 6 1m9 17 12-19m-12 19 12 4"/><circle class="logo-paper" cx="39" cy="46" r="5"/><circle class="logo-paper" cx="48" cy="51" r="5"/>`,
  vault: `<path class="logo-paper" d="M11 13h42a4 4 0 0 1 4 4v31a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V17a4 4 0 0 1 4-4Z"/>
    <circle class="logo-accent" cx="32" cy="32.5" r="11"/><circle cx="32" cy="32.5" r="3"/><path d="M32 22v7m-9 9 6-4m12 4-6-4M13 23h3m-3 18h3m32-18h3m-3 18h3"/>`,
  odd: `<path class="logo-paper" d="M12 11h40a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4Z"/>
    <circle cx="21" cy="23" r="4"/><circle cx="42" cy="23" r="4"/><circle cx="21" cy="41" r="4"/>
    <path class="logo-accent" d="m42 34 7 7-7 7-7-7Z"/>`,
  timer: `<circle class="logo-paper" cx="32" cy="34" r="19"/><path class="logo-accent" d="M32 17v17h17a17 17 0 0 0-17-17Z"/>
    <path d="M27 9h10m-5 0v6m13 3 4-4M32 34l-7 6m-6-6h2m11 11v2"/><circle class="logo-ink" cx="32" cy="34" r="2"/>`,
};

export function gameMark(id) {
  return `<svg class="game-mark" aria-hidden="true" focusable="false" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${MARKS[id]}</svg>`;
}
