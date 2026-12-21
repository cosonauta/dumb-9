import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { builtins, defaultCatalog, Library, pack, types, validate } from '../docs/catalog.mjs';
import manifest from '../docs/catalogs/index.json' with { type: 'json' };
const index = manifest.catalogs;
import owners from '../docs/catalogs/owners.mjs';
import { fixture } from './fixtures/catalogs.mjs';
import { catalogInfo, isMetadata } from '../scripts/catalog-files.mjs';

function file(slug = 'generic', tag = 'en') {
  return JSON.parse(readFileSync(new URL(`../docs/catalogs/${slug}/${tag}.json`, import.meta.url)));
}

function read(slug) {
  return ['en', 'es'].flatMap(tag => validate(file(slug, tag)));
}

test('wheel limits apply to new files while legacy imports remain exportable', () => {
  const input = file();
  const q = input.questions[0];
  q.question = 'q'.repeat(120);
  q.items[0].option = 'a'.repeat(80);
  const choice = input.questions.find(card => card.type === 'choice');
  const original = choice.choices[0];
  const longAnswer = 'c'.repeat(40);
  choice.choices[0] = longAnswer;
  for (const item of choice.items) {
    if (item.answer === original) item.answer = longAnswer;
  }
  const deck = validate(input);
  const exported = pack('Backup', deck);
  assert.equal(exported.schemaVersion, 1);
  assert.deepEqual(validate(exported), deck);
  choice.choices[0] += 'c';
  assert.throws(() => validate(input), /choices of 1–40/);
  choice.choices[0] = longAnswer;
  q.items[0].option += 'a';
  assert.throws(() => validate(input), /Question 1: item 1: option/);
  q.items[0].option = 'Dolphin';
  q.question += 'q';
  assert.throws(() => validate(input), /1–120/);
  const old = { ...q, prompt: q.question, items: q.items.map(({ option, answer }) => ({ clue: option, answer })) };
  delete old.question;
  const cards = validate({ metadata: input.metadata, questions: [old] });
  assert.deepEqual(validate(pack('Backup', cards)), cards);
});

test('catalog command fails with actionable diagnostics for multiple bad questions', () => {
  const data = file('generic');
  data.questions[0].items[2].label = 'Old label';
  data.questions[1].type = 'open';
  delete data.questions[1].answerType;
  for (const item of data.questions[1].items) item.answer = String(item.answer);
  data.questions[1].items[4].answer = 'a'.repeat(41);
  const result = spawnSync(process.execPath, ['scripts/validate-catalogs.mjs', '-'], {
    cwd: new URL('../', import.meta.url), input: JSON.stringify(data), encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /question 1: item 3: .*label/);
  assert.match(result.stderr, /question 2: item 5: answer .*40/);
});

test('catalog defaults and question overrides survive merging and export', async () => {
  const input = file();
  delete input.schemaVersion; // Legacy bilingual import.
  input.metadata.language = 'en';
  input.metadata.origin = { en: 'English source', es: 'Spanish source' };
  input.questions = [input.questions[0], { ...file('generic', 'es').questions[0], language: 'es', origin: 'Local edition' }];
  const db = new Library();
  db.storage = { async write() {} };
  await db.save(await db.preview('generic', input, true));
  const cards = db.cards('generic');
  assert.deepEqual(cards.map(q => q.metadata.origin), ['English source', 'Local edition']);
  const exported = pack('Generic', cards);
  assert.equal(exported.metadata.name, 'Generic');
  assert.equal(exported.metadata.type, 'truth');
  assert.ok(exported.questions.every(q => !q.metadata && !q.type && !q.answerType));
  assert.deepEqual(validate(exported), cards);
  assert.throws(() => validate({ ...input, questions: [] }), /non-empty/);
  assert.throws(() => validate({ ...input, metadata: { name: '' } }), /catalog name/);
});

test('generated index covers every catalog and its question IDs', () => {
  const files = readdirSync(new URL('../docs/catalogs/', import.meta.url), { recursive: true })
    .filter(f => f.endsWith('.json') && f !== 'index.json' && !isMetadata(f));
  const paths = index.flatMap(({ slug, languages }) => Object.keys(languages).map(tag => `${slug}/${tag}.json`));
  assert.deepEqual(paths.sort(), files.sort(), 'Run node scripts/catalog-index.mjs');
  assert.ok(builtins.has(defaultCatalog));
  const cards = index.flatMap(({ slug, languages, tutorial }) => Object.entries(languages).flatMap(([tag, info]) => {
    const data = file(slug, tag);
    assert.equal(data.metadata.language, tag);
    assert.equal(data.metadata.name, info.name);
    if (data.metadata.tutorial) assert.ok(tutorial);
    const deck = validate(data);
    assert.deepEqual(validate(pack(data.metadata.name, deck)), deck);
    assert.equal(deck.length, info.count);
    for (const { metadata } of deck) {
      assert.equal(metadata.language, tag);
      assert.equal(owners[metadata.id], `${slug}/${tag}`, 'Run node scripts/catalog-index.mjs');
    }
    return deck;
  }));
  assert.ok(cards.every(q => q.metadata.questionType && q.metadata.answerType));
  assert.equal(Object.keys(owners).length, cards.length);
  validate(cards);
  assert.deepEqual(new Set(cards.map(q => q.metadata.answerType)), new Set(['boolean', 'text', 'number', 'svg-image']));
  assert.deepEqual(new Set(cards.map(q => q.metadata.type)), new Set(types.keys()));
});

test('shared icon and localized search tags are available before downloading questions', () => {
  const db = new Library();
  const info = file('generic', 'metadata');
  assert.deepEqual(db.details('generic', 'es'), { icon: info.icon, tags: info.tags.es });
  assert.deepEqual(db.details('generic', 'en').tags, info.tags.en);
  assert.deepEqual(db.details('local', 'en').tags, []);
  assert.equal(db.records.size, 0);
  const path = 'docs/catalogs/generic/metadata.json';
  assert.throws(() => catalogInfo(path, { tags: { en: ['History', 'history'] } }), /distinct/);
  assert.throws(() => catalogInfo(path, { tags: { fr: ['Test'] } }), /Missing edition/);
  assert.throws(() => catalogInfo(path, { icon: { ...info.icon, svg: info.icon.svg.replace('<svg ', '<svg onload="bad()" ') } }), /SVG icon/);
});

for (const tag of ['en', 'es']) test(`Generic ${tag} covers all mechanics, visual formats and long text`, () => {
  const data = file('generic', tag);
  assert.equal(defaultCatalog, 'generic');
  assert.equal(index.find(entry => entry.slug === 'generic').tutorial, true);
  const deck = validate(data);
  const items = data.questions.flatMap(q => q.items);
  const longest = values => Math.max(...values.filter(v => typeof v === 'string').map(v => v.length));
  assert.ok(longest(data.questions.map(q => q.question)) >= 100);
  assert.ok(longest(items.map(i => i.option)) >= 55);
  assert.ok(longest(items.map(i => i.answer)) >= 32);
  assert.deepEqual(new Set(deck.map(q => q.metadata.type)), new Set(types.keys()));
  assert.deepEqual(new Set(deck.map(q => q.metadata.questionType)), new Set(['text', 'number', 'svg-image', 'image']));
  assert.deepEqual(new Set(deck.map(q => q.metadata.answerType)), new Set(['text', 'number', 'boolean', 'svg-image']));
  assert.ok(deck.some(q => q.metadata.origin));
  assert.ok(deck.some(q => q.metadata.type === 'color' && q.metadata.answerType === 'svg-image'));
  assert.ok(deck.some(q => q.metadata.type === 'open' && q.metadata.answerType === 'svg-image'));
  for (const n of [2, 3, 5]) assert.ok(deck.some(q => q.choices?.length === n));
});

test('choice cards require distinct options and exact text answers', () => {
  const card = read('generic').find(q => q.metadata.type === 'choice');
  for (const choices of [undefined, 'A', ['A'], ['A', ' '], ['A', ' a '], ['A', 1]]) {
    assert.throws(() => validate([{ ...card, choices }]), /distinct text choices/);
  }
  card.items[0].answer = card.choices[0].toLowerCase();
  assert.throws(() => validate([card]), /item 1: answer must match/);
  card.metadata.answerType = 'number';
  assert.throws(() => validate([card]), /require text answers/);
});

test('optional origin survives copying and export, and rejects invalid values before import', async () => {
  const db = new Library();
  db.storage = { async write() {} };
  const [q, other] = read();
  delete other.metadata.origin;
  const origin = 'Quiz de Málaga · edición 3, p. 12';
  q.metadata.origin = origin;
  await db.save(await db.preview('generic', [q, other], true));
  const exported = JSON.parse(JSON.stringify(db.cards('generic')));
  assert.equal(exported[0].metadata.origin, origin);
  assert.equal(Object.hasOwn(exported[1].metadata, 'origin'), false);
  for (const invalid of [false, {}, null, '  ', 'a'.repeat(501)]) {
    q.metadata.origin = invalid;
    await assert.rejects(db.preview('generic', [q], true), /origin/);
  }
});

test('typed values survive export; legacy string ranks remain playable', () => {
  const rank = read('generic').find(q => q.metadata.type === 'order');
  validate([rank]);
  assert.equal(typeof rank.items[0].answer, 'number');
  rank.items[0].answer = String(rank.items[0].answer);
  assert.throws(() => validate([rank]), /invalid number answer/);
  delete rank.metadata.questionType;
  delete rank.metadata.answerType;
  for (const item of rank.items) item.answer = String(item.answer);
  validate([rank]);
  assert.equal(rank.metadata.answerType, 'text');
  rank.items[1].answer = rank.items[0].answer;
  assert.throws(() => validate([rank]), /each rank/);
});

test('image clues and answers require self-contained drawings with alternative text', () => {
  for (const field of ['answer', 'clue']) {
    const card = read('generic').find(q => q.metadata[field === 'answer' ? 'answerType' : 'questionType'] === 'svg-image');
    const image = card.items[0][field];
    const original = image.svg;
    for (const content of ['<script/>', '<image href="https://example.com"/>', '<rect onclick="x"/>', '<path fill="url(#x)"/>']) {
      image.svg = original.replace('</svg>', `${content}</svg>`);
      assert.throws(() => validate([card]), /invalid svg-image/);
    }
    image.svg = original;
    image.alt = '';
    assert.throws(() => validate([card]), /invalid svg-image/);
  }
});

test('boolean clues require distinguishing labels, and numeric clues accept zero', () => {
  const [q] = read();
  Object.assign(q.metadata, { type: 'open', questionType: 'boolean', answerType: 'string' });
  q.items = q.items.map(({ clue, answer }) => ({ label: clue, clue: answer, answer: clue }));
  validate([q]);
  delete q.items[0].label;
  assert.throws(() => validate([q]), /distinct labels/);
  q.metadata.questionType = 'number';
  q.items.forEach((item, i) => { item.clue = i; });
  validate([q]);
  q.items[0].clue = '0';
  assert.throws(() => validate([q]), /invalid number option/);
});

test('bad files fail before a plan can be imported', async () => {
  const library = new Library();
  for (const change of [
    q => q.items.pop(),
    q => q.items[0].answer = 'false',
    q => q.metadata.id = '80000000000000000000000000',
    q => q.metadata.language = 'not a tag',
    q => q.items[0].clue = q.items[1].clue,
    q => { q.metadata.type = 'order'; q.items.forEach(item => item.answer = '1'); },
  ]) {
    const cards = read().filter(q => q.metadata.type === 'truth');
    change(cards[1]);
    await assert.rejects(library.preview('generic', cards), /Question 2/);
  }
  const [q] = read();
  assert.throws(() => validate([q, q]), /duplicate ID/);
});

test('only the selected deck is downloaded, once, and failed downloads are retryable', async () => {
  const db = new Library();
  const requests = [];
  const get = async url => {
    requests.push(url.pathname.split('/').slice(-2).join('/'));
    return Response.json(file('generic', url.pathname.endsWith('/es.json') ? 'es' : 'en'));
  };
  await assert.rejects(db.load('generic', 'en', async () => new Response(null, {status: 404})), /404/);
  await db.load('generic', 'en', get);
  await db.load('generic', 'en', get);
  await db.load('generic', 'fr', get);
  assert.deepEqual(requests, ['generic/en.json']);
  assert.equal(db.cards('generic').length, file().questions.length);
  await assert.rejects(db.preview('local', file('generic', 'es')), /belongs to Generic/);
  await db.load('generic', 'es', get);
  assert.deepEqual(requests, ['generic/en.json', 'generic/es.json']);
  assert.equal(db.name('generic', 'es'), 'General');
});

test('mixing pools cards without duplicating them or changing individual decks', async () => {
  const db = new Library();
  const id = 'legacy-deck';
  await db.open({ read: async () => [{ id, name: 'Large local deck' }], async write() {} });
  await db.save(await db.preview(id, fixture(file().questions[0], 500)));
  await db.load('generic', 'en', async () => Response.json(file()));
  assert.equal(db.cards('generic', id, id).length, 500 + file().questions.length);
  assert.equal(db.cards(id).length, 500);
  assert.deepEqual(db.counts().get(id), { en: 500 });
  assert.ok(!db.available('es').some(([slug]) => slug === id));
});

test('saved edits from the former tutorial and archived catalogs remain playable', async () => {
  const db = new Library();
  const [old] = validate(fixture(file().questions[0], 1));
  const [edited] = read();
  edited.prompt = 'Edited locally';
  await db.open({ read: async () => [
    { catalog: 'tutorial', id: edited.metadata.id, card: edited },
    { catalog: 'history', id: old.metadata.id, card: old, originalLanguage: 'en' },
  ] });
  await db.load('generic', 'en', async () => Response.json(file()));
  assert.equal(db.cards('generic')[0].prompt, 'Edited locally');
  assert.equal(db.cards('generic').length, file().questions.length);
  assert.deepEqual(db.counts().get('history'), { en: 1 });
  assert.deepEqual(db.cards('history'), [old]);
});

test('local edits survive reload and override downloaded cards without mutating other languages', async () => {
  const db = new Library();
  const id = 'legacy-deck';
  const saved = new Map([[id, { id, name: 'My cards', revision: 1 }]]);
  const storage = {
    async read() { return [...saved.values()]; },
    async write(records) { for (const record of records) saved.set(record.id, structuredClone(record)); },
  };
  await db.open(storage);
  await db.load('generic', 'en', async () => Response.json(file()));
  const [q] = read();
  q.prompt = 'Revised';
  await db.save(await db.preview('generic', [q]));
  await db.save(await db.preview(id, [q], true));
  const reloaded = new Library();
  await reloaded.open(storage);
  assert.ok(reloaded.available('en').some(([slug]) => slug === id));
  assert.ok(!reloaded.available('es').some(([slug]) => slug === id));
  for (const tag of ['en', 'es']) await reloaded.load('generic', tag, async () => Response.json(file('generic', tag)));
  assert.deepEqual(reloaded.cards('generic').map(x => x.prompt), ['Revised', ...read().slice(1).map(x => x.prompt)]);
  assert.deepEqual(reloaded.counts().get('generic'), { en: 16, es: 16 });
  assert.equal(reloaded.catalogs.get(id), 'My cards');
  assert.notEqual(reloaded.cards(id)[0].metadata.id, q.metadata.id);
});

test('a failed local transaction leaves no partial import', async () => {
  const db = new Library();
  db.storage = { async write() { throw Error('quota exceeded'); } };
  await assert.rejects(db.save(await db.preview('generic', read(), true)), /quota exceeded/);
  assert.equal(db.cards('generic').length, 0);
  assert.deepEqual(db.counts().get('generic'), { en: 16, es: 16 });
});
