import { tables } from './games/engines.mjs';
export const GAMES = Object.values(tables).map((t) => t.game);
