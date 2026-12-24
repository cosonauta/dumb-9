import test from 'node:test';
import assert from 'node:assert/strict';
import { createI18n } from '../docs/i18n.mjs';
import en from '../docs/locales/en.mjs';
import { types } from '../docs/catalog.mjs';

const placeholders = text => [...new Set(text.match(/\{\w+\}/g))].sort();

test('all UI dictionaries cover English keys, question types and placeholders', async () => {
  for (const type of types.keys()) assert.ok(en[type], type);
  for (const tag of createI18n([]).supported) {
    const { default: messages } = await import(`../docs/locales/${tag}.mjs`);
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(en).sort(), tag);
    for (const [id, source] of Object.entries(en)) {
      const value = messages[id];
      const key = `${tag}.${id}`;
      assert.equal(typeof value, typeof source, key);
      if (typeof source === 'object') assert.ok(value.other, key);
      for (const text of typeof value === 'string' ? [value] : Object.values(value)) {
        assert.ok(text.trim(), key);
        assert.deepEqual(placeholders(text), placeholders(source.other ?? source), key);
      }
    }
  }
});

test('UI locale follows browser preference order, with English fallback and literal substitution', () => {
  const ui = createI18n(['zz', 'es-MX', 'en']);
  assert.equal(ui.language, 'es');
  assert.equal(ui.t('questions', { n: 1 }), '1 pregunta');
  assert.equal(ui.t('questions', { n: 2 }), '2 preguntas');
  assert.equal(ui.t('turn', { name: '$& {name}' }), 'Turno de $& {name}');
  assert.equal(createI18n(['zz']).language, 'en');
});
