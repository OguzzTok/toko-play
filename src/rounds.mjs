import { DILEMMAS, DRAW_PROMPTS, ESTIMATES, ORDERS, WHO, WORDS } from './catalog.mjs?v=5';
import { BLUFF_DECK, TABOO_DECK, makeMaze, validMazePath } from './extra-games.mjs';

export const ANSWER_TIME = { quiz: 18, closest: 22, word: 30, memory: 14, reaction: 5, majority: 16,
  who: 18, impostor: 20, draw: 50, sort: 24, run: 16, sum: 22, rps: 12, vault: 16, odd: 9, timer: 20, taboo: 45, bluff: 16, maze: 30 };

export const DECKS = { closest: ESTIMATES, word: WORDS, majority: DILEMMAS, who: WHO, sort: ORDERS, draw: DRAW_PROMPTS, taboo: TABOO_DECK, bluff: BLUFF_DECK };
export const CHAT_LIMIT = 36;

export function timedPoints(game, ms) {
  const minimum = game === 'quiz' ? 60 : 30;
  const fraction = Math.max(0, Math.min(1, 1 - ms / (ANSWER_TIME[game] * 1000)));
  return Math.round(minimum + (100 - minimum) * fraction);
}

export function matchesDrawing(text, words) {
  const fold = value => normalize(value).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const phrase = ` ${fold(text)} `;
  return words.some(word => phrase.includes(` ${fold(word)} `));
}

export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalize(value) {
  return value.trim().normalize('NFC').toLocaleLowerCase('tr-TR');
}

const indices = size => Array.from({ length: size }, (_, index) => index);

export function roundFrom(game, entry, index, eligible) {
  switch (game) {
    case 'quiz': {
      const [prompt, correct, ...others] = entry;
      const options = shuffle([correct, ...others]);
      return { prompt, options, correct: options.indexOf(correct) };
    }
    case 'closest': {
      const [prompt, correct, unit] = entry;
      return { prompt, correct, unit };
    }
    case 'word':
      return { prompt: 'Bu harflerden bir kelime çıkar', letters: shuffle([...entry.base]), words: entry.words };
    case 'memory':
      return { prompt: 'Diziyi aklında tut', pattern: Array.from({ length: Math.min(7, 3 + index) }, () => Math.floor(Math.random() * 4)) };
    case 'reaction':
      return { prompt: 'Yeşil işareti bekle' };
    case 'majority':
      return { prompt: entry[0], options: entry.slice(1) };
    case 'who':
      return { prompt: entry, options: eligible.map(player => player.name) };
    case 'impostor':
      return { prompt: 'İki doğru cümle ve bir yalan', options: [], lead: eligible[index % eligible.length].id };
    case 'draw':
      return { prompt: 'Çizimde ne var?', secret: entry, lead: eligible[index % eligible.length].id, ink: [], chat: [] };
    case 'taboo':
      return { prompt: 'Anlatıcıyı dinle', secret: [entry[0]], blocked: entry[1], lead: eligible[index % eligible.length].id, chat: [], card: 0 };
    case 'bluff':
      return { prompt: entry[0], secret: entry.slice(1), bluffs: new Map() };
    case 'maze':
      return { prompt: 'Çıkışı bul', grid: makeMaze(shuffle) };
    case 'sort': {
      const [prompt, ...ordered] = entry;
      const options = shuffle(ordered);
      return { prompt, options, correct: ordered.map(item => options.indexOf(item)) };
    }
    case 'run':
      return { prompt: '1’den 9’a sırayla dokun', grid: shuffle(indices(9).map(index => index + 1)) };
    case 'sum': {
      const grid = shuffle(indices(20).map(index => index + 2)).slice(0, 8);
      const target = grid[0] + grid[1] + grid[2];
      return { prompt: `Üç sayıyla ${target} yap`, grid: shuffle(grid), target };
    }
    case 'rps':
      return { prompt: 'Hamleni seç', options: ['Taş', 'Kâğıt', 'Makas'] };
    case 'vault':
      return { prompt: 'Kasadan kaç pay istersin?', options: ['1 pay', '2 pay', '3 pay'], target: eligible.length * 2 };
    case 'odd': {
      const shape = Math.floor(Math.random() * 4);
      const correct = Math.floor(Math.random() * 16);
      const different = (shape + 1 + Math.floor(Math.random() * 3)) % 4;
      return { prompt: 'Farklı simgeye dokun', grid: indices(16).map(index => index === correct ? different : shape), correct };
    }
    case 'timer': {
      const target = 4 + Math.floor(Math.random() * 5);
      return { prompt: `${target} saniyeyi içinden say`, target };
    }
  }
}

function accepted(value) { return { ok: true, value }; }
function rejected(error = 'Geçerli bir cevap seç.') { return { ok: false, error }; }
function indexIn(index, length) { return Number.isInteger(index) && index >= 0 && index < length; }
function elapsed(value, age) { return Number.isInteger(value) && value >= 0 && value <= age + 300; }
function distinct(values, length, range) {
  return Array.isArray(values) && values.length === length && new Set(values).size === length &&
    values.every(index => indexIn(index, range));
}

export function validateAnswer(kind, round, value, age) {
  switch (kind) {
    case 'closest':
      return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e12 ? accepted(value) : rejected('Geçerli bir sayı gir.');
    case 'word': {
      const word = typeof value === 'string' && value.length < 30 ? normalize(value) : '';
      const letters = [...round.letters];
      for (const letter of word) {
        const position = letters.indexOf(letter);
        if (position < 0) return rejected('Yalnızca ekrandaki harfleri kullan.');
        letters.splice(position, 1);
      }
      return round.words.includes(word) ? accepted(word) : rejected('Bu kelime oyun listesinde yok. Başka bir kelime dene.');
    }
    case 'memory':
      return Array.isArray(value) && value.length === round.pattern.length && value.every(item => indexIn(item, 4)) ? accepted(value) : rejected();
    case 'reaction': case 'run': case 'timer':
      return elapsed(value, age) ? accepted(value) : rejected('Süre doğrulanamadı.');
    case 'sort':
      return distinct(value, round.options.length, round.options.length) ? accepted(value) : rejected('Tüm seçenekleri sıraya diz.');
    case 'sum':
      return distinct(value, 3, round.grid.length) ? accepted(value) : rejected('Tahtadan üç farklı sayı seç.');
    case 'odd':
      return indexIn(value?.index, round.grid.length) && elapsed(value.time, age) ? accepted({ index: value.index, time: value.time }) : rejected();
    case 'maze':
      return validMazePath(round.grid, value) ? accepted(Math.max(1, age)) : rejected('Çıkışa giden yolu tamamla.');
    default:
      return indexIn(value, round.options?.length) ? accepted(value) : rejected();
  }
}

export function roundScoring(kind, round, answers, guesserCount) {
  const values = [...answers.values()].filter(answer => !answer.early).map(answer => answer.value);
  const { correct, options, target } = round;
  const counts = options?.map((_, index) => values.filter(value => value === index).length);
  const distance = kind === 'timer' ? value => Math.abs(value - target * 1000) : value => Math.abs(value - correct);
  const nearest = kind === 'timer' || kind === 'closest' ? Math.min(Infinity, ...values.map(distance)) : Infinity;
  const fastest = kind === 'odd' ? Math.min(Infinity, ...values.filter(value => value.index === correct).map(value => value.time)) :
    ['reaction', 'run', 'maze'].includes(kind) ? Math.min(Infinity, ...values) : Infinity;
  const popular = Math.max(0, ...(counts || []));
  const requested = kind === 'vault' ? values.reduce((sum, value) => sum + value + 1, 0) : 0;
  const drawingTotal = kind === 'draw' ? [...answers.values()].reduce((sum, answer) => sum + answer.award, 0) : 0;

  function points(id) {
    const answer = answers.get(id);
    const value = answer?.value;
    if (id === round.lead && kind === 'impostor') return Math.min(100, values.filter(item => item !== correct).length * 50);
    if (id === round.lead && kind === 'draw') return Math.round(drawingTotal / guesserCount);
    if (id === round.lead && kind === 'taboo') return values.length ? 70 : 0;
    if (kind === 'bluff') {
      const fooled = round.baitOwners.reduce((total, owners, index) => total + (owners.includes(id) ? counts[index] : 0), 0);
      return Math.min(100, (value === correct ? 60 : 0) + 20 * fooled);
    }
    if (!answer || answer.early) return 0;
    switch (kind) {
      case 'quiz': return value === correct ? timedPoints('quiz', answer.ms) : 0;
      case 'impostor': return value === correct ? 100 : 0;
      case 'closest': case 'timer': return distance(value) === nearest ? 100 : 0;
      case 'word': return Math.min(100, Math.round(value.length * 100 / round.words[0].length));
      case 'memory': return value.every((item, index) => item === round.pattern[index]) ? 100 : 0;
      case 'reaction': case 'run': return value === fastest ? 100 : 0;
      case 'maze': return Math.max(35, Math.round(100 * fastest / value));
      case 'majority': case 'who': return counts[value] === popular ? 100 : 0;
      case 'sort': return 25 * value.filter((item, index) => item === correct[index]).length;
      case 'sum': return value.reduce((sum, index) => sum + round.grid[index], 0) === target ? 100 : 0;
      case 'rps': {
        const opponents = values.length - 1;
        if (opponents <= 0) return 0;
        const wins = counts[(value + 2) % 3];
        const draws = counts[value] - 1;
        return Math.round(100 * (wins + draws / 2) / opponents);
      }
      case 'vault': return requested <= target ? (value + 1) * 25 : 0;
      case 'odd': return value.index === correct && value.time === fastest ? 100 : 0;
      case 'draw': case 'taboo': return answer.award;
    }
  }

  return { points, result: { correct, counts, requested, pattern: round.pattern, example: round.words?.[0] || round.secret?.[0] } };
}
