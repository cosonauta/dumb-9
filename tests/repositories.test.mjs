import test from 'node:test';
import assert from 'node:assert/strict';
import { Library, cardKey, pack } from '../docs/catalog.mjs';
import { discover, sourceURL } from '../docs/sources.mjs';
import manifest from '../docs/catalogs/index.json' with { type: 'json' };
import edition from '../docs/catalogs/generic/en.json' with { type: 'json' };

const url = 'https://example.org/trivia/index.json';
const json = data => async () => Response.json(data);

function storage() {
  const repos = new Map(), cache = new Map();
  return {
    read: async () => [],
    sources: async () => [...repos.values()],
    edition: async key => cache.get(key),
    cache: async (key, data) => cache.set(key, data),
    async updateSource(url, repo, invalidate) {
      if (repo) repos.set(url, repo);
      else repos.delete(url);
      if (invalidate) for (const key of cache.keys()) if (key.startsWith(`${url}#`)) cache.delete(key);
    },
  };
}

test('repository URLs support public GitHub and HTTPS folders, without credentials', () => {
  assert.equal(sourceURL('https://github.com/john/trivia.git/'),
    'https://raw.githubusercontent.com/john/trivia/HEAD/index.json');
  assert.equal(sourceURL('https://example.org/trivia/'), url);
  assert.equal(sourceURL(url), url);
  for (const input of ['http://example.org/', 'https://user:pass@example.org/', url + '?token=123', 'file:///index.json'])
    assert.throws(() => sourceURL(input));
});

test('compact repositories discover multiple catalogs without fetching questions', async () => {
  const requests = [];
  const repo = await discover(url, async (path, options) => {
    requests.push(path);
    assert.equal(options.credentials, 'omit');
    return Response.json(path === url ? { name: 'Family', catalogs: ['music', 'travel'] }
      : { languages: { es: { name: 'Ejemplo', count: 10 } }, tags: { es: ['Viajes'] } });
  });
  assert.deepEqual(requests, [url, 'https://example.org/trivia/music/metadata.json',
    'https://example.org/trivia/travel/metadata.json']);
  assert.deepEqual(repo.catalogs.map(c => c.slug), ['music', 'travel']);
});

test('separate repositories can share IDs, cache editions and preserve playable exports', async () => {
  const store = storage(), db = new Library();
  await db.open(store);
  const other = 'https://other.example.org/index.json';
  const a = `${url}#generic`, b = `${other}#generic`;
  await db.addSource(url, json(manifest));
  await db.addSource(other, json({ ...manifest, name: 'Other' }));
  await assert.rejects(db.addSource(url), /already registered/);
  assert.equal(db.records.size, 0);
  assert.equal(db.name(b, 'es'), 'General · Other');
  await db.load(a, 'en', async path => {
    assert.equal(path, 'https://example.org/trivia/generic/en.json');
    return Response.json(edition);
  });
  await db.load(b, 'en', json(edition));
  await db.load('generic', 'en', json(edition));
  assert.equal(new Set(db.cards(a, b, 'generic').map(cardKey)).size, 3 * edition.questions.length);
  const key = cardKey(db.cards(a)[0]);
  assert.match(key, /^[0-9A-HJKMNP-TV-Z]{12}\/en\/[0-9A-HJKMNP-TV-Z]{26}$/);
  await assert.rejects(db.preview(a, edition, true), /read-only/);
  const exported = pack('Generic', db.cards(a));
  assert.equal(exported.questions[0].id, edition.questions[0].id);
  assert.ok(!JSON.stringify(exported).includes(url));

  await db.replaceSource(url, { ...db.sources.get(url), enabled: false }, false);
  const reopened = new Library();
  await reopened.open(store);
  assert.equal(reopened.sources.size, 2);
  assert.ok(!reopened.catalogs.has(a));
  const offline = () => assert.fail('Unexpected download');
  await reopened.load(b, 'en', offline);
  await reopened.replaceSource(url, { ...reopened.sources.get(url), enabled: true }, false);
  await reopened.load(a, 'en', offline);
  assert.equal(cardKey(reopened.cards(a)[0]), key);
  await reopened.replaceSource(url, null);
  assert.equal(reopened.cards(a).length, 0);
  assert.equal(reopened.cards(b).length, edition.questions.length);
  assert.equal(await store.edition(`${a}/en`), undefined);
});

test('catalog prefixes survive refresh and migrate both URL-based and re-added game saves', async () => {
  const db = new Library();
  await db.open(storage());
  const entry = manifest.catalogs.find(c => c.slug === 'generic');
  const get = json({ name: 'Friends', catalogs: [entry, { ...entry, slug: 'extra' }] });
  const catalogs = [`${url}#generic`, `${url}#extra`];
  await db.addSource(url, get);
  const prefixes = db.prefixes(catalogs);
  assert.equal(new Set(Object.values(prefixes)).size, 2);
  await db.refreshSource(url, get);
  assert.deepEqual(db.prefixes(catalogs), prefixes);
  const id = edition.questions[0].id;
  const snapshot = keys => ({
    catalogs, card: { remoteKey: `${keys[0]}/en/${id}` }, remaining: [id, `${keys[1]}/en/${id}`],
  });
  const legacy = snapshot(catalogs);
  const current = snapshot(Object.values(prefixes));
  assert.deepEqual(db.restoreKeys(legacy), current);
  await db.replaceSource(url, null);
  await db.addSource(url, get);
  const restored = db.restoreKeys({ ...current, prefixes });
  const expected = snapshot(Object.values(db.prefixes(catalogs)));
  assert.deepEqual(restored.card, expected.card);
  assert.deepEqual(restored.remaining, expected.remaining);
});

test('invalid manifests and editions never replace working data or poison the cache', async () => {
  const store = storage(), db = new Library();
  await db.open(store);
  const id = `${url}#generic`;
  await db.addSource(url, json(manifest));
  await assert.rejects(db.load(id, 'en', json({ ...edition, questions: [] })), /does not match/);
  const bad = structuredClone(edition);
  bad.questions[0].items.pop();
  await assert.rejects(db.load(id, 'en', json(bad)), /ten|10/);
  assert.equal(await store.edition(`${id}/en`), undefined);
  await db.load(id, 'en', json(edition));
  for (const catalogs of [['../outside'], ['a', 'a'], [{ slug: 'x', languages: {} }],
    [{ ...manifest.catalogs[0], icon: { alt: 'Bad', svg: '<script/>' } }]]) {
    await assert.rejects(db.refreshSource(url, json({ name: 'Bad', catalogs })));
    assert.equal(db.cards(id).length, edition.questions.length);
  }
  await db.refreshSource(url, json(manifest));
  assert.ok(db.needsLoad(id, 'en'));
  assert.equal(await store.edition(`${id}/en`), undefined);
});
