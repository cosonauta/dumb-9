import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { catalogFiles, catalogInfo, dir, edition, isMetadata } from './catalog-files.mjs';
import { validate } from '../docs/catalog.mjs';
import { checkVersion } from '../docs/formats.mjs';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node scripts/validate-catalogs.mjs [file.json ...]\nDefaults to all docs/catalogs/*/*.json. Use - for stdin. Exits nonzero on errors.');
  process.exit(0);
}
const files = args.length ? args : catalogFiles();
const ids = new Map();
let tutorial, total = 0, errors = 0;
function error(message) {
  console.error(message);
  errors++;
}

for (const path of files) {
  const file = args.length ? path : relative(dir, path);
  try {
    const bytes = readFileSync(path === '-' ? 0 : path);
    if (bytes.length > 5 * 1024 * 1024) throw Error('File exceeds 5 MiB.');
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (isMetadata(path)) {
      const slug = catalogInfo(path, data);
      if (data.tutorial) {
        if (tutorial && tutorial !== slug) error(`${file}: tutorial already defined by ${tutorial}.`);
        tutorial = slug;
      }
      continue;
    }
    checkVersion('catalog', data);
    const { metadata, questions } = data;
    if (!metadata?.language || Intl.getCanonicalLocales(metadata.language)[0] !== metadata.language)
      throw Error('Expected a canonical metadata.language tag.');
    const slug = path !== '-' && !relative(dir, path).startsWith('..') ? edition(path, metadata).slug : file;
    if (!Array.isArray(questions) || !questions.length) throw Error('Expected a nonempty questions array.');
    if (metadata?.tutorial !== undefined && typeof metadata.tutorial !== 'boolean') throw Error('metadata.tutorial must be boolean.');
    if (metadata?.tutorial) {
      if (tutorial && tutorial !== slug) error(`${file}: tutorial already defined by ${tutorial}.`);
      tutorial = slug;
    }
    // Validate separately to report every failing question in one run.
    for (const [i, question] of questions.entries()) {
      const location = `${file}: question ${i + 1}`;
      try {
        if (question?.question === undefined) throw Error('Missing question; use question and items[].option for new catalogs.');
        if (question.language !== undefined) throw Error('Set language only in metadata; use a separate file per language.');
        validate({ metadata, questions: [question] });
        if (ids.has(question.id)) throw Error(`Duplicate ID ${question.id}, first seen in ${ids.get(question.id)}.`);
        ids.set(question.id, location);
      } catch (e) {
        error(`${location}: ${e.message.replace(/^Question 1: /, '')}`);
      }
    }
    total += questions.length;
  } catch (e) {
    error(`${file}: ${e.message}`);
  }
}
if (!files.length) error('No catalogs found.');
console.log(`Checked ${files.length} file(s), ${total} question(s): ${errors} error(s).`);
if (errors) process.exitCode = 1;
