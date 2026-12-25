import test from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../docs/game.mjs';

// The board module subscribes to layout changes on import.
globalThis.matchMedia = () => ({ matches: false });
globalThis.ResizeObserver = class {};
globalThis.window = { addEventListener() {}, scrollTo() {} };
globalThis.confirm = () => true;
const { match } = await import('../docs/ui/match.mjs');

const card = {
  metadata: { id: 'one', type: 'truth', language: 'en' },
  items: Array.from({ length: 10 }, (_, i) => ({ clue: String(i), answer: true })),
};
function table(session = { game: start(['A', 'B']), card, language: 'en', catalogs: [] }) {
  const db = { prefixes: () => ({}), cards: () => [card, { ...card, metadata: { ...card.metadata, id: 'two' } }] };
  const view = match(db, key => key, session);
  view.preferences = { answerMode: 'screen', truthRule: 'both' };
  view.$root = { querySelector: () => null };
  view.$nextTick = fn => setTimeout(fn, 0);
  view.store = snapshot => { view.saved = JSON.parse(JSON.stringify(snapshot)); };
  return view;
}

test('an image reveal opens the mounted answer before the browser can paint the board', async () => {
  const view = table();
  view.card = { ...card, metadata: { ...card.metadata, questionType: 'image' } };
  let dialog, opened = false;
  view.$root.querySelector = () => dialog;
  // Simulate Alpine mounting the answer during its reactive DOM flush.
  queueMicrotask(() => { dialog = { showModal() { opened = true; } }; });
  view.select(0);
  await Promise.resolve();
  assert.equal(opened, true);
});

test('undo restores lost held points and prior result once, without replaying the answer dialog', () => {
  const view = table();
  view.score(0, true);
  view.passTurn();
  const before = view.saved;
  view.select(1);
  assert.equal(view.canUndo, false);
  view.undoTurn();
  assert.equal(view.pending, true);
  view.score(1, false);
  assert.equal(view.game.phase, 'summary');
  assert.equal(view.current.held, 0);
  const resumed = table(view.saved);
  resumed.undoTurn();
  assert.deepEqual(resumed.game, before.game);
  assert.deepEqual(resumed.lastAction, before.lastAction);
  assert.equal(resumed.saved.index, null);
  assert.equal(table(resumed.saved).canUndo, false);
  resumed.score(1, true);
  assert.equal(resumed.current.held, 2);
});

test('undo rolls back all summary payouts for the last pass or tenth answer', () => {
  const view = table();
  for (let i = 0; i < 9; i++) view.score(i, true);
  const nine = view.saved.game;
  view.score(9, true);
  assert.deepEqual(view.game.players.map(p => p.score), [5, 5]);
  view.undoTurn();
  assert.deepEqual(view.game, nine);
  view.passTurn();
  const oneLeft = view.saved.game;
  view.passTurn();
  assert.deepEqual(view.game.players.map(p => p.score), [5, 4]);
  view.undoTurn();
  assert.deepEqual(view.game, oneLeft);
  view.passTurn();
  view.advance();
  assert.equal(view.canUndo, false);
  view.passTurn();
  view.skipCard();
  assert.equal(view.canUndo, false);
  assert.deepEqual(view.game.players.map(p => p.score), [5, 4]);
});

test('finished games clear the save and checkpoint', () => {
  const view = table();
  view.game.players[0].score = 29;
  view.score(0, true);
  view.passTurn();
  view.passTurn();
  assert.equal(view.game.phase, 'finished');
  assert.equal(view.canUndo, false);
  assert.equal(view.saved, null);
});

test('resume ignores missing or inconsistent checkpoints and keeps the card rule until draw', () => {
  const view = table();
  view.truthRule = 'true';
  view.answerMode = 'screen';
  view.score(1, true);
  const resumed = table(view.saved);
  assert.equal(resumed.activeRule, 'activeTrue');
  resumed.undoTurn();
  assert.equal(resumed.mode, 'true');
  resumed.skipCard();
  assert.equal(resumed.activeRule, 'screen');
  resumed.card = { metadata: { type: 'open' } };
  assert.equal(resumed.activeRule, '');
  view.saved.checkpoint.game.round++;
  assert.equal(table(view.saved).canUndo, false);
  delete view.saved.checkpoint;
  assert.equal(table(view.saved).canUndo, false);
});
