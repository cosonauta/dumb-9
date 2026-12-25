import test from 'node:test';
import assert from 'node:assert/strict';
import { wizard } from '../docs/ui/wizard.mjs';

function setup() {
  const db = { counts: () => new Map(), cards: () => [{ metadata: { language: 'en' } }] };
  const form = wizard(db, (key, params) => key === 'player' ? `Player ${params.n}` : key);
  form.questionLanguage = 'en';
  form.startMatch = ({ game }) => { form.game = game; };
  form.$nextTick = () => {};
  return form;
}

test('a random start rotates clockwise and reuse restores only the original seating', async t => {
  let stored;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => stored, setItem: (_, value) => { stored = value; } },
  });
  t.after(() => { delete globalThis.localStorage; });
  t.mock.method(Math, 'random', () => 0.5);
  const form = setup();
  form.names = ['A', ' B ', 'C', ''];
  form.movePlayer(1, -1);
  form.randomStarter = true;
  await form.begin();
  assert.deepEqual(form.game.players.map(p => p.name), ['C', 'Player 4', 'B', 'A']);
  assert.deepEqual(JSON.parse(stored), ['B', 'A', 'C', '']);

  const next = setup();
  assert.deepEqual(next.names, ['', '']);
  next.reusePlayers();
  next.removePlayer(0);
  next.reusePlayers();
  assert.deepEqual(next.names, ['B', 'A', 'C', '']);
  next.names[0] = 'Draft';
  next.startMatch = () => { throw Error('failed'); };
  await next.begin();
  assert.equal(next.notice, 'beginFailed');
  assert.deepEqual(setup().previousNames, ['B', 'A', 'C', '']);
});
