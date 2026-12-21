const PICK_COUNT = 10;

export function start(names, target = 30) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 4) {
    throw new RangeError('Expected 2–4 players');
  }
  if (![15, 30].includes(target)) throw new RangeError('Expected a target of 15 or 30');
  const players = names.map(name => ({ name, score: 0, held: 0, status: 'active' }));
  return { players, target, turn: 0, round: 1, phase: 'playing', picks: [] };
}

function advance(state, change, picks = state.picks) {
  if (state.phase !== 'playing') throw new Error('Round is over');
  const players = state.players.map((p, i) => i === state.turn ? { ...p, ...change } : p);
  if (picks.length < PICK_COUNT) {
    // A full lap lets the last active player answer again.
    for (let step = 1; step <= players.length; step++) {
      const turn = (state.turn + step) % players.length;
      if (players[turn].status === 'active') return { ...state, players, picks, turn };
    }
  }
  const scored = players.map(p => ({ ...p, score: p.score + p.held }));
  const finished = scored.some(p => p.score >= state.target);
  return { ...state, players: scored, picks, phase: finished ? 'finished' : 'summary' };
}

export function pass(state) {
  return advance(state, { status: 'passed' });
}

export function play(state, index, correct) {
  if (!Number.isInteger(index) || index < 0 || index >= PICK_COUNT) throw new RangeError('Invalid pick');
  if (state.picks.some(pick => pick.index === index)) throw new Error('Already picked');
  if (typeof correct !== 'boolean') throw new TypeError('Expected a boolean result');
  const change = correct ? { held: state.players[state.turn].held + 1 } : { held: 0, status: 'out' };
  const picks = [...state.picks, { index, correct, player: state.turn }];
  return advance(state, change, picks);
}

function freshCard(state, round) {
  const players = state.players.map(p => ({ ...p, held: 0, status: 'active' }));
  return { ...state, players, turn: (round - 1) % players.length, round, phase: 'playing', picks: [] };
}

export function skipCard(state) {
  if (state.phase !== 'playing') throw new Error('Round is over');
  return freshCard(state, state.round);
}

export function nextRound(state) {
  if (state.phase !== 'summary') throw new Error('Cannot start another round');
  return freshCard(state, state.round + 1);
}
