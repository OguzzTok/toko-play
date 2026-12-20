export const crews = ['Nar', 'Gece'];

export function counts(players) {
  return crews.map((_, team) => players.filter((p) => p.team === team).length);
}
export function smallerTeam(players) {
  const [a, b] = counts(players);
  return a > b ? 1 : 0;
}
export function balanced(players) {
  const [a, b] = counts(players);
  return Math.abs(a - b) <= 1;
}

// A team round may start after a disconnection. Keep as many chosen seats as possible.
export function rebalance(players) {
  const sides = crews.map((_, i) => players.filter((p) => p.team === i));
  const larger = sides[0].length > sides[1].length ? 0 : 1;
  const moves = Math.floor(Math.abs(sides[0].length - sides[1].length) / 2);
  for (let i = 0; i < moves; i++) sides[larger].pop().team = 1 - larger;
}
