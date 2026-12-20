import { icon } from './ui.mjs';

const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const choices = [
  ['system', 'Sistem', 'monitor'],
  ['light', 'Açık', 'sun'],
  ['dark', 'Koyu', 'moon'],
];
let preference = 'light';
try {
  const saved = localStorage.getItem('oyunluk:theme');
  if (choices.some(([id]) => id === saved)) preference = saved;
} catch {
  /* Keep the default theme when storage is unavailable. */
}

function applyTheme() {
  const dark = preference === 'dark' || (preference === 'system' && systemTheme.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#102330' : '#f6efde';
  window.dispatchEvent(new Event('oyunluk:theme'));
}

systemTheme.addEventListener('change', applyTheme);

export function setTheme(next) {
  if (!choices.some(([id]) => id === next)) return;
  preference = next;
  try {
    localStorage.setItem('oyunluk:theme', next);
  } catch {
    /* The setting still applies to this page. */
  }
  applyTheme();
}

export function themeMenu(open = false) {
  const current = choices.find(([id]) => id === preference);
  return `<details class="theme-menu" ${open ? 'open' : ''}>
    <summary aria-label="Görünüm ayarı" title="Görünüm ayarı">${icon(current[2], 18)}</summary>
    <div class="theme-options" aria-label="Görünüm">${choices.map(([id, label, picture]) => `<button type="button" data-action="theme" data-value="${id}" aria-pressed="${id === preference}">${icon(picture, 17)} ${label}</button>`).join('')}</div>
  </details>`;
}
