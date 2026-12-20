import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Library, pack, validate } from '../docs/catalog.mjs';
import { discover } from '../docs/sources.mjs';
import manifest from '../docs/catalogs/index.json' with { type: 'json' };
import metadata from '../docs/catalogs/generic/metadata.json' with { type: 'json' };
import edition from '../docs/catalogs/generic/en.json' with { type: 'json' };

const url = 'https://example.org/index.json';
const compact = { schemaVersion: 1, name: 'Example', catalogs: ['generic'] };
const details = { ...metadata, languages: manifest.catalogs.find(c => c.slug === 'generic').languages };
const repository = (index, info = details) => discover(url, async path => Response.json(path === url ? index : info));

test('repository and metadata versions are checked independently, including compact manifests', async () => {
  assert.equal((await repository(compact)).catalogs.length, 1);
  await assert.rejects(repository({ ...compact, schemaVersion: 2 }), /Unsupported repository schemaVersion 2/);
  await assert.rejects(repository(compact, { ...details, schemaVersion: 2 }), /Unsupported metadata schemaVersion 2/);
  await assert.rejects(repository({ ...compact, catalogs: [{ ...details, slug: 'generic', schemaVersion: '1' }] }),
    /Unsupported metadata schemaVersion/);
  const { schemaVersion, ...oldManifest } = compact;
  const { schemaVersion: oldVersion, ...oldDetails } = details;
  assert.equal((await repository(oldManifest, oldDetails)).catalogs.length, 1);
});

test('v1 exports round-trip and upgrade unversioned editions without changing cards', () => {
  const { schemaVersion, ...legacy } = edition;
  const cards = validate(legacy);
  const exported = pack(legacy.metadata.name, cards);
  assert.equal(exported.schemaVersion, 1);
  assert.deepEqual(validate(exported), cards);
});

test('unsupported catalog versions are rejected by imports and the authoring CLI', async () => {
  const db = new Library();
  for (const schemaVersion of [null, 0, '1', 1.5, 2]) {
    await assert.rejects(db.preview('generic', { ...edition, schemaVersion }, true), /Unsupported catalog schemaVersion/);
  }
  const result = spawnSync(process.execPath, ['scripts/validate-catalogs.mjs', '-'], {
    cwd: new URL('../', import.meta.url), input: JSON.stringify({ ...edition, schemaVersion: 2 }), encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unsupported catalog schemaVersion 2/);
});
