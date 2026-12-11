import { GAMES, GROUPS } from './catalog.mjs';

export const MAX_PLAYERS = 12;
export const MAX_ROUNDS = 30;
export const STARTING_CREDITS = 1000;
export const ROOM_FEE = 20;

export function creditBounds(rounds, unlimited) {
  return unlimited ? { min: 25, max: 250 } : { min: rounds * 5, max: rounds * 25 };
}

function integer(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.round(number))) : fallback;
}

export function roomSettings(input = {}) {
  const capacity = integer(input.capacity ?? 12, 2, MAX_PLAYERS, 12);
  const rounds = integer(input.rounds ?? 6, 1, MAX_ROUNDS, 6);
  const unlimited = input.unlimited === true;
  const credits = input.credits === true;
  const mode = ['manual', 'category', 'random'].includes(input.mode) ? input.mode : 'random';
  const games = [...new Set(input.games || [])].filter(id => GAMES.some(game => id === game.id && game.min <= capacity));
  const groups = [...new Set(input.groups || [])].filter(group => GROUPS.includes(group) && group !== 'Tümü');
  const bounds = creditBounds(rounds, unlimited);
  const step = integer((input.stake ?? 60) / 5, bounds.min / 5, bounds.max / 5, bounds.min / 5);
  return { capacity, rounds, unlimited, credits, stake: step * 5, mode, games, groups };
}

export function gamePool(settings, players = settings.capacity) {
  const allowed = GAMES.filter(game => game.min <= Math.min(players, settings.capacity));
  if (settings.mode === 'manual') return settings.games.map(id => allowed.find(game => game.id === id)).filter(Boolean);
  if (settings.mode === 'category') return allowed.filter(game => settings.groups.includes(game.group));
  return allowed;
}

export function minPlayers(settings) {
  const pool = gamePool(settings);
  const requirements = pool.map(game => game.min);
  return settings.mode === 'manual' ? Math.max(2, ...requirements) : Math.min(Infinity, ...requirements);
}
