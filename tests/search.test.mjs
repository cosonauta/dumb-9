import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogSearchIndex } from '../docs/search.mjs';

const decks = [
  { name: 'General', tags: ['Geografía', 'Ciencia'] },
  { name: 'Geografía', tags: ['Mapas'] },
  { name: 'Historia', tags: [] },
];
const find = catalogSearchIndex(decks);

test('catalog names outrank matching tags, and clearing restores original order', () => {
  assert.deepEqual(find('GEOGRAFIA'), [decks[1], decks[0]]);
  assert.deepEqual(find('  '), decks);
});

test('every word must match, even across fields and with typos', () => {
  assert.deepEqual(find('cienca genral'), [decks[0]]);
  assert.deepEqual(find('ciencia mapas'), []);
  assert.deepEqual(find('histria'), [decks[2]]);
});
