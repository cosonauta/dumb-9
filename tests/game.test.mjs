import test from 'node:test';
import assert from 'node:assert/strict';
import { start, play, pass, skipCard, nextRound } from '../docs/game.mjs';

test('skipping restarts the same round, preserving only earlier scores', () => {
  const end = pass(pass(play(start(['A', 'B']), 0, true)));
  assert.throws(() => skipCard(end));
  const second = nextRound(end);
  const partial = pass(play(play(second, 0, true), 1, true));
  assert.deepEqual(skipCard(partial), second);
  assert.equal(skipCard(partial).players[0].score, 1);
});

test('one pick per turn; passing protects points and missing loses the whole card', () => {
  let state = start(['A', 'B', 'C']);
  assert.equal(state.target, 30);
  for (let i = 0; i < 4; i++) state = play(state, i, true);
  assert.deepEqual(state.picks.map(p => p.player), [0, 1, 2, 0]);
  state = pass(state); // B keeps one.
  assert.equal(state.turn, 2);
  state = play(state, 4, true);
  state = play(state, 5, false); // A forfeits two.
  assert.equal(state.turn, 2);
  assert.deepEqual(state.players.map(p => p.status), ['out', 'passed', 'active']);
  assert.deepEqual(state.players.map(p => p.held), [0, 1, 2]);
  state = play(state, 6, true);
  assert.equal(state.turn, 2);
  const end = pass(state);
  assert.equal(end.phase, 'summary');
  assert.equal(end.picks.length, 7);
  assert.deepEqual(end.players.map(p => p.score), [0, 1, 3]);
  const next = nextRound(end);
  assert.equal(next.turn, 1);
  assert.ok(next.players.every(p => p.status === 'active' && p.held === 0));
  assert.equal(play(next, 0, false).players[1].score, 1);
});

test('everyone can pass immediately; no more answers until next card', () => {
  const end = pass(pass(start(['A', 'B'])));
  assert.equal(end.phase, 'summary');
  assert.equal(end.picks.length, 0);
  assert.throws(() => pass(end));
  assert.throws(() => play(end, 0, true));
  assert.equal(nextRound(end).turn, 1);
});

for (const target of [15, 30]) {
  test(`scores all ten answers and both players before deciding a tie at ${target}`, () => {
    let state = start(['A', 'B'], target);
    for (let round = 1; round <= target / 5; round++) {
      if (round > 1) state = nextRound(state);
      for (let i = 0; i < 10; i++) {
        assert.equal(state.phase, 'playing');
        state = play(state, i, true);
      }
    }
    assert.equal(state.phase, 'finished');
    assert.deepEqual(state.players.map(player => player.score), [target, target]);
    assert.throws(() => nextRound(state));
  });
}

test('reaching the target in held points does not end play before scoring', () => {
  let state = pass(start(['A', 'B'], 15));
  for (let i = 0; i < 10; i++) state = play(state, i, true);
  state = nextRound(state);
  state = pass(play(state, 0, true));
  for (let i = 1; i < 6; i++) state = play(state, i, true);
  assert.equal(state.phase, 'playing');
  assert.equal(state.players[1].score, 10);
  const end = pass(state);
  assert.equal(end.phase, 'finished');
  assert.equal(end.players[1].score, 16);
});

test('rejects invalid setup, reused picks and premature round changes', () => {
  for (const names of [['A'], ['A', 'B', 'C', 'D', 'E']]) assert.throws(() => start(names));
  for (const target of ['15', 0, 15.5]) assert.throws(() => start(['A', 'B'], target));
  const state = play(start(['A', 'B']), 3, true);
  for (const index of [-1, 10, 0.5, 3]) assert.throws(() => play(state, index, true));
  assert.throws(() => play(state, 0, 'false'));
  assert.throws(() => nextRound(state));
});
