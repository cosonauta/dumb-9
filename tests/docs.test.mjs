import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { versions } from '../docs/formats.mjs';

const site = 'https://dumb9.xabi.dev/';
const read = file => readFileSync(new URL(`../docs/${file}`, import.meta.url), 'utf8');

test('public guide links resolve in the static site', () => {
  for (const file of ['llms.txt', 'docs.md', 'catalogs.md', 'create-questions.md']) {
    const text = read(file);
    for (const [, href] of text.matchAll(/\]\(([^)<\s]+)\)/g)) {
      const url = new URL(href, site + file);
      if (url.origin !== new URL(site).origin) continue;
      const target = read(url.pathname.slice(1));
      if (!url.hash) continue;
      // GitHub-style fragments for plain and linked headings in these guides.
      const headings = [...target.matchAll(/^#+ (.+)$/gm)].map(([, title]) =>
        title.replace(/\[(.*?)\]\(.*?\)/g, '$1').toLowerCase()
          .replace(/[^\w -]/g, '').replaceAll(' ', '-'));
      assert.ok(headings.includes(url.hash.slice(1)), `${file}: broken link ${href}`);
    }
  }
});

test('agents can discover every current schema directly', () => {
  for (const [kind, version] of Object.entries(versions)) {
    const { $id } = JSON.parse(read(`schemas/${kind}.v${version}.schema.json`));
    for (const file of ['llms.txt', 'catalogs.md', 'create-questions.md'])
      assert.ok(read(file).includes(`](${$id})`), `${file}: missing ${$id}`);
  }
});
