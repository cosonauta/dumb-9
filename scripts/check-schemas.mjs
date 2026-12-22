import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import { pack, validate } from '../docs/catalog.mjs';
import { versions } from '../docs/formats.mjs';
import { catalogFiles, dir, isMetadata } from './catalog-files.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const ajv = new Ajv({ strict: true, strictRequired: false, allErrors: true });
const schemas = {};
for (const [kind, version] of Object.entries(versions)) {
  const file = `${kind}.v${version}.schema.json`;
  const schema = read(new URL(`../docs/schemas/${file}`, import.meta.url));
  if (schema.$id !== `https://dumb9.xabi.dev/schemas/${file}`)
    throw Error(`${file}: expected its public URL as $id`);
  ajv.addSchema(schema);
  schemas[kind] = schema.$id;
}

function check(kind, data, path) {
  if (!ajv.validate(schemas[kind], data))
    throw Error(`${path}: ${ajv.errorsText(ajv.errors, { separator: '\n' })}`);
}

const args = process.argv.slice(2);
const paths = args.length ? args : [join(dir, 'index.json'), ...catalogFiles()];
for (const path of paths) {
  const data = read(path);
  const kind = basename(path) === 'index.json' ? 'repository' : isMetadata(path) ? 'metadata' : 'catalog';
  check(kind, data, path);
  if (kind === 'catalog') {
    const cards = validate(data);
    check(kind, pack(data.metadata.name, cards), `${path} (export)`);
  }
}
console.log(`Schema checks passed for ${paths.length} files and their catalog exports.`);
