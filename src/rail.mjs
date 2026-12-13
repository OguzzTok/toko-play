export const RAIL_RUN_TIME = 4000;

export function createRailRound(players, shuffle, random = Math.random) {
  const seats = shuffle(players).map((player, index) => ({ station: index + 1, player: player.id }));
  let switchCount = 0;
  function branch(stations) {
    if (stations.length === 1) return stations[0];
    const id = ++switchCount;
    const split = Math.ceil(stations.length / 2);
    return { id, setting: random() < .5 ? 0 : 1, tracks: [branch(stations.slice(0, split)), branch(stations.slice(split))] };
  }
  const yard = branch(seats);
  return { prompt: 'Makasını seç', yard, switchCount };
}

export function traceRail(yard, choose = node => node.setting) {
  const route = [];
  let node = yard;
  while (node.tracks) {
    const track = choose(node);
    route.push({ id: node.id, track });
    node = node.tracks[track];
  }
  return { route, destination: node.station, player: node.player };
}

export function railStationPath(yard, player) {
  if (!yard.tracks) return yard.player === player ? { station: yard.station, route: [] } : null;
  for (const [track, branch] of yard.tracks.entries()) {
    const path = railStationPath(branch, player);
    if (path) return { station: path.station, route: [{ id: yard.id, track, setting: yard.setting }, ...path.route] };
  }
  return null;
}

export function runRail(round, answers) {
  const counts = Array(round.switchCount + 1).fill(0);
  for (const { value } of answers.values()) counts[value]++;
  const trip = traceRail(round.yard, node => counts[node.id] % 2 ? 1 - node.setting : node.setting);
  return { ...trip, counts };
}

export function scoreRail(round, answers) {
  const trip = round.railTrip;
  return {
    result: {},
    points(id) {
      if (!answers.has(id)) return 0;
      if (trip.player === id) return 100;
      const station = railStationPath(round.yard, id);
      return station.route[0].track === trip.route[0].track ? 30 : 0;
    },
  };
}
