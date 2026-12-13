export const RELAYS = ['Bakır', 'Safir', 'Kül'];
export const SIGNAL_PLAN_TIME = 10000;
export const SIGNAL_REPORT_TIME = 18000;

export function createSignalRound(players, shuffle) {
  const [saboteur, watcher] = shuffle(players).map(player => player.id);
  return {
    prompt: 'Son Sinyal', saboteur, watcher, players: players.map(player => player.id),
    plans: new Map(), clues: new Map(), reports: new Map(),
  };
}

export function isRelay(index) {
  return Number.isInteger(index) && index >= 0 && index < RELAYS.length;
}

export function prepareSignals(round, shuffle) {
  const order = shuffle(RELAYS.map((_, index) => index));
  round.broken = round.plans.get(round.saboteur) ?? order[0];
  const inspected = round.plans.get(round.watcher) ?? order[1];
  const safe = order.filter(relay => relay !== round.broken);
  round.clues.set(round.watcher, { relay: inspected, bad: inspected === round.broken });
  round.players.filter(id => id !== round.saboteur && id !== round.watcher).forEach((id, index) => {
    round.clues.set(id, { relay: safe[index % safe.length], bad: false });
  });
}

export function privateSignal(round, id, stage) {
  if (!round.players.includes(id)) return null;
  const role = id === round.saboteur ? 'jammer' : id === round.watcher ? 'watcher' : 'operator';
  return {
    role, plan: round.plans.get(id), report: round.reports.get(id),
    clue: stage === 'signal-plan' ? undefined : role === 'jammer' ? { relay: round.broken, bad: true } : round.clues.get(id),
  };
}

function uniqueLeader(votes) {
  const totals = new Map();
  for (const vote of votes) totals.set(vote, (totals.get(vote) || 0) + 1);
  const best = Math.max(0, ...totals.values());
  const winners = [...totals.keys()].filter(id => totals.get(id) === best);
  return winners.length === 1 ? winners[0] : null;
}

export function scoreSignal(round, answers) {
  const votes = [...answers.values()].map(answer => answer.value);
  const isolated = uniqueLeader(votes.map(vote => vote.relay));
  const suspected = uniqueLeader(votes.map(vote => vote.suspect));
  const result = { signal: { isolated, suspected, broken: round.broken, saboteur: round.saboteur, watcher: round.watcher } };
  return {
    result,
    points(id) {
      if (id === round.saboteur) {
        if (!round.plans.has(id) && !round.reports.has(id) && !answers.has(id)) return 0;
        return (isolated !== round.broken ? 60 : 0) + (suspected !== id ? 40 : 0);
      }
      const vote = answers.get(id)?.value;
      return vote ? (vote.relay === round.broken ? 60 : 0) + (vote.suspect === round.saboteur ? 40 : 0) : 0;
    },
  };
}
