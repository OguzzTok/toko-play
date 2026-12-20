const NICKNAMES = [
  'Kızıl Tilki',
  'Uçan Balık',
  'Gece Kuşu',
  'Kaptan Kedi',
  'Koşan Kaplumbağa',
  'Deli Martı',
  'Kibar Korsan',
  'Fırtına',
  'Çakır Göz',
  'Minik Dev',
  'Saklı As',
  'Son Koz',
];

export const NAME_ERROR = 'Takma ad 1–22 karakter olmalı ve harf, rakam veya emoji içermeli.';

export function cleanName(value) {
  if (typeof value !== 'string' || value.length > 100) return '';
  const name = value
    .normalize('NFKC')
    .replace(/\s+/gu, ' ')
    .replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}\u2800]/gu, '')
    .trim()
    .replace(/ +/g, ' ');
  return name.length <= 22 && /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(name) ? name : '';
}

function nameKey(name) {
  return name
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/\p{Default_Ignorable_Code_Point}/gu, '');
}

export function nameProblem(players, name, id) {
  const clean = cleanName(name);
  if (!clean) return NAME_ERROR;
  const key = nameKey(clean);
  for (const player of players.values()) {
    if (player.id !== id && nameKey(player.name) === key) return 'Bu takma ad kullanımda. Başka bir ad seç.';
  }
  return '';
}

export function guestName(players) {
  let i = players.size;
  while (true) {
    const suffix = Math.floor(i / NICKNAMES.length);
    const name = NICKNAMES[i % NICKNAMES.length] + (suffix ? ' ' + (suffix + 1) : '');
    if (!nameProblem(players, name)) return name;
    i++;
  }
}
