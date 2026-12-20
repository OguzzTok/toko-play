import { GAMES } from './catalog.mjs';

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
  const rounds = integer(input.rounds ?? 4, 1, MAX_ROUNDS, 4);
  const unlimited = input.unlimited === true;
  const credits = input.credits === true;
  const games =
    input.mode === 'manual'
      ? [...new Set(input.games || [])].filter((id) => GAMES.some((g) => g.id === id))
      : GAMES.map((g) => g.id);
  const bounds = creditBounds(rounds, unlimited);
  const step = integer((input.stake ?? 60) / 5, bounds.min / 5, bounds.max / 5, bounds.min / 5);
  return { capacity, rounds, unlimited, credits, stake: step * 5, mode: 'manual', games };
}

export function gamePool(settings, players = settings.capacity) {
  return GAMES.filter((g) => settings.games.includes(g.id) && g.min <= Math.min(players, settings.capacity));
}

export function minPlayers(settings) {
  const pool = gamePool(settings);
  const requirements = pool.map((game) => game.min);
  return Math.min(Infinity, ...requirements);
}
