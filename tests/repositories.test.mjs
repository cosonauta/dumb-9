import test from 'node:test';
import assert from 'node:assert/strict';
import { Library, cardKey, pack } from '../docs/catalog.mjs';
import { discover, sourceURL } from '../docs/sources.mjs';
import manifest from '../docs/catalogs/index.json' with { type: 'json' };
import edition from '../docs/catalogs/generic/en.json' with { type: 'json' };
import spanish from '../docs/catalogs/generic/es.json' with { type: 'json' };

const url = 'https://example.org/trivia/index.json';
const json = data => async () => Response.json(data);

function storage() {
  const repos = new Map(), cache = new Map();
  return {
    read: async () => [],
    sources: async () => [...repos.values()],
    edition: async key => cache.get(key),
    cache: async (key, data) => cache.set(key, data),
    async updateSource(url, repo, invalidate, embedded = []) {
      if (repo) repos.set(url, repo);
      else repos.delete(url);
      if (invalidate) for (const key of cache.keys()) if (key.startsWith(`${url}#`)) cache.delete(key);
      for (const [key, data] of embedded) cache.set(`${url}#${key}`, data);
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

function linked(path) {
  const en = { name: edition.metadata.name, count: edition.questions.length, url: path };
  return { schemaVersion: 1, name: 'Friends', catalogs: [{ slug: 'party', languages: { en } }] };
}

const bundleURL = 'https://example.org/trivia/party.jsonl';
const bundled = { ...edition, slug: 'party' };
const jsonl = (...lines) => async () => new Response(lines.map(line => JSON.stringify(line)).join('\r\n') + '\r\n');

test('shared repositories skip registered and repeated URLs and persist successes across failures', async () => {
  const store = storage(), db = new Library();
  await db.open(store);
  await db.addSource(url, json(linked('en.json')));
  await db.replaceSource(url, { ...db.sources.get(url), enabled: false }, false);
  const github = 'https://github.com/owner/quiz';
  const broken = 'https://example.org/broken.json';
  const requests = [];
  const result = await db.addSharedSources([
    'https://example.org/trivia/', github, github + '.git', broken, 'invalid', bundleURL,
  ], async path => {
    requests.push(path);
    if (path === broken) return new Response(null, { status: 404 });
    if (path === bundleURL) return jsonl(linked('self'), bundled)();
    return Response.json(linked('en.json'));
  });
  assert.deepEqual(requests, [sourceURL(github), broken, bundleURL]);
  assert.equal(result.added, 2);
  assert.equal(result.skipped, 2);
  assert.equal(result.errors.length, 2);
  const reopened = new Library();
  await reopened.open(store);
  assert.equal(reopened.sources.get(url).enabled, false);
  assert.deepEqual([...reopened.sources.keys()], [url, sourceURL(github), bundleURL]);
});

test('one JSONL download caches editions by slug and language, leaving linked files lazy', async () => {
  const store = storage(), db = new Library();
  await db.open(store);
  const manifest = linked('self');
  const { languages } = manifest.catalogs[0];
  languages.es = { name: spanish.metadata.name, count: spanish.questions.length, url: 'self' };
  manifest.catalogs.push({ slug: 'extra', languages: { en: languages.en } },
    { ...linked('./self').catalogs[0], slug: 'linked' });
  const get = jsonl(manifest, { ...spanish, slug: 'party' }, { ...bundled, slug: 'extra' }, bundled);
  const requests = [];
  await db.addSource(bundleURL, path => {
    requests.push(path);
    return get();
  });
  assert.deepEqual(requests, [bundleURL]);
  assert.equal((await store.sources())[0].embedded, undefined);
  const reopened = new Library();
  await reopened.open(store);
  const party = `${bundleURL}#party`;
  const offline = () => assert.fail('Unexpected download');
  await reopened.load(party, 'es', offline);
  await reopened.load(party, 'en', offline);
  await reopened.load(`${bundleURL}#extra`, 'en', offline);
  assert.equal(reopened.cards(party).length, edition.questions.length + spanish.questions.length);
  await reopened.load(`${bundleURL}#linked`, 'en', async path => {
    assert.equal(path, 'https://example.org/trivia/self');
    return Response.json(edition);
  });
  await reopened.refreshSource(bundleURL, jsonl(linked('self'), bundled));
  assert.equal(await store.edition(`${party}/es`), undefined);
  await reopened.load(party, 'en', offline);
  await reopened.replaceSource(bundleURL, null);
  assert.equal(await store.edition(`${party}/en`), undefined);
});

test('bad JSONL refreshes leave the previous cached bundle playable', async () => {
  const store = storage(), db = new Library();
  await db.open(store);
  const manifest = linked('self');
  await db.addSource(bundleURL, jsonl(manifest, bundled));
  const bad = structuredClone(bundled);
  bad.questions[0].items.pop();
  for (const [get, error] of [
    [jsonl(manifest), /Missing embedded/],
    [jsonl(manifest, bundled, bundled), /Duplicate embedded/],
    [jsonl(manifest, { ...bundled, slug: 'other' }), /Undeclared/],
    [jsonl(linked('remote.json'), bundled), /Undeclared/],
    [jsonl(manifest, edition), /slug/],
    [jsonl(manifest, { ...bundled, schemaVersion: 2 }), /Unsupported catalog/],
    [jsonl(manifest, { ...bundled, questions: [] }), /does not match/],
    [jsonl(manifest, bad), /10 items/],
    [async () => new Response(`${JSON.stringify(manifest)}\n{`), /line 2/],
    [async () => new Response(`${JSON.stringify(manifest)}\n${'x'.repeat(5 * 1024 * 1024 + 1)}`), /size limit/],
  ]) await assert.rejects(db.refreshSource(bundleURL, get), error);
  const reopened = new Library();
  await reopened.open(store);
  await reopened.load(`${bundleURL}#party`, 'en', () => assert.fail('Unexpected download'));
  assert.equal(reopened.cards(`${bundleURL}#party`).length, edition.questions.length);
});

test('self is reserved for JSONL manifest declarations', async () => {
  await assert.rejects(discover(url, json(linked('self'))), /only in a JSONL/);
  await assert.rejects(discover(bundleURL, async path => path === bundleURL
    ? Response.json({ schemaVersion: 1, name: 'Friends', catalogs: ['party'] })
    : Response.json(linked('self').catalogs[0])), /only in a JSONL/);
});

test('linked editions load lazily, cache across reloads and follow refreshed links', async () => {
  const store = storage(), db = new Library();
  await db.open(store);
  const id = `${url}#party`, remote = 'https://cdn.example.org/unlisted/cards.json';
  const requests = [];
  const get = async (path, options) => {
    requests.push(path);
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    return Response.json(path === url ? linked(remote) : edition);
  };
  await db.addSource(url, get);
  assert.deepEqual(requests, [url]);
  await db.load(id, 'en', get);
  const reopened = new Library();
  await reopened.open(store);
  await reopened.load(id, 'en', get);
  assert.deepEqual(requests, [url, remote]);
  const key = cardKey(reopened.cards(id)[0]);
  await reopened.refreshSource(url, json(linked('./moved.json')));
  await reopened.load(id, 'en', get);
  assert.deepEqual(requests, [url, remote, 'https://example.org/trivia/moved.json']);
  assert.equal(cardKey(reopened.cards(id)[0]), key);
});

test('relative edition links resolve beside separate metadata and can mix with defaults', async () => {
  const db = new Library();
  await db.open(storage());
  const en = { name: edition.metadata.name, count: edition.questions.length };
  await db.addSource(url, async path => Response.json(path === url
    ? { schemaVersion: 1, name: 'Party', catalogs: ['friends', 'other'] }
    : { schemaVersion: 1, languages: { en: path.includes('/friends/') ? { ...en, url: 'cards.json' } : en } }));
  const requests = [];
  for (const slug of ['friends', 'other']) {
    await db.load(`${url}#${slug}`, 'en', async path => {
      requests.push(path);
      return Response.json(edition);
    });
  }
  assert.deepEqual(requests, ['https://example.org/trivia/friends/cards.json',
    'https://example.org/trivia/other/en.json']);
});

test('reject invalid links during discovery and keep unlisted paths out of errors', async () => {
  for (const path of [null, 42, '', '  ', 'http://example.org/private', 'file:///private',
    'https://user:pass@example.org/private', 'private?token=123', 'private#section']) {
    await assert.rejects(discover(url, json(linked(path))), /HTTPS URL/);
  }
  const db = new Library();
  await db.open(storage());
  await db.addSource(url, json(linked('https://cdn.example.org/private/cards.json')));
  await assert.rejects(db.load(`${url}#party`, 'en', async () => new Response(null, { status: 404 })),
    error => error.message.includes('404') && !error.message.includes('private'));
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
