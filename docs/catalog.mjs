import manifest from './catalogs/index.json' with { type: 'json' };
import { drawing, text } from './values.mjs';
import { raster, decodeImages } from './raster.mjs';
import { discover, fetchEdition, sourceURL } from './sources.mjs';
import { checkVersion, versions } from './formats.mjs';

checkVersion('repository', manifest);
for (const entry of manifest.catalogs) checkVersion('metadata', entry);
const index = manifest.catalogs;
export const cardKey = card => card.remoteKey ?? card.metadata.id;
export const builtins = new Map(index.map(({ slug, languages }) =>
  [slug, (languages.en ?? Object.values(languages)[0]).name]));
export const tutorial = index.find(entry => entry.tutorial)?.slug;
export const defaultCatalog = tutorial ?? index[0]?.slug;
export const types = new Map([
  ['truth', 'True or false'], ['number', 'Number'], ['period', 'Century / decade'],
  ['order', 'Rank'], ['color', 'Color'], ['open', 'Open answer'], ['choice', 'Choice'],
]);

export function ulid() {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  let time = Date.now(), id = '';
  for (let i = 0; i < 10; i++) {
    id = alphabet[time % 32] + id;
    time = Math.floor(time / 32);
  }
  for (const byte of crypto.getRandomValues(new Uint8Array(16))) id += alphabet[byte & 31];
  return id;
}

function validValue(value, kind, max) {
  switch (kind) {
    case 'text': return text(value, max);
    case 'boolean': return typeof value === 'boolean';
    case 'number': return Number.isFinite(value);
    case 'svg-image': return drawing(value);
    case 'image': return raster(value);
    default: return false;
  }
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const wheelLimits = { question: 120, option: 80, answer: 40 };

// The public format contains exactly what is visible on the board. Normalize
// it to the same records used by pre-existing IndexedDB saves.
function wheelQuestion(question, meta, fail) {
  const { question: prompt, items, choices } = question;
  if ('prompt' in question || 'questionType' in meta) fail('use question and optionType, not prompt or questionType.');
  if (!text(prompt, wheelLimits.question)) fail(`question must contain 1–${wheelLimits.question} characters.`);
  if (!Array.isArray(items) || items.length !== 10) fail('expected exactly 10 items.');
  if (meta.type === 'choice') {
    if (!Array.isArray(choices) || choices.length < 2 || choices.length > 5 ||
        !choices.every(value => text(value, wheelLimits.answer))) fail(`expected 2–5 choices of 1–${wheelLimits.answer} characters.`);
  } else if (choices !== undefined) fail('choices belong on choice questions only.');
  if (meta.type === 'number') {
    if (meta.answerType === undefined) meta.answerType = 'number';
    if (meta.answerType !== 'number') fail('number questions require answerType "number".');
  }
  meta.questionType = meta.optionType === undefined ? 'text' : meta.optionType;
  if (!['text', 'string', 'number', 'svg-image', 'image'].includes(meta.questionType)) fail('expected a text, number, svg-image or image optionType.');
  delete meta.optionType;
  const normalized = items.map((item, j) => {
    if (!isObject(item) || !('option' in item) || 'clue' in item || 'label' in item)
      fail(`item ${j + 1}: use one self-contained option, without clue or label.`);
    const { option, answer } = item;
    if (typeof option === 'string' && !text(option, wheelLimits.option)) fail(`item ${j + 1}: option must contain 1–${wheelLimits.option} characters.`);
    if (typeof answer === 'string' && !text(answer, wheelLimits.answer)) fail(`item ${j + 1}: answer must contain 1–${wheelLimits.answer} characters.`);
    return { clue: option, answer };
  });
  return { prompt, items: normalized };
}

// Resolve file-level defaults before merging cards from different catalogs.
// The game and IndexedDB keep self-contained cards, including older imports.
function unpack({ metadata, questions }) {
  if (!isObject(metadata) || !Array.isArray(questions)) throw Error('Expected catalog metadata and a questions array.');
  const { name, origin, tutorial, ...defaults } = metadata;
  if (!text(name, 60)) throw Error('Expected a catalog name of 1–60 characters.');
  for (const key of ['id', 'prompt', 'question', 'items', 'choices', 'metadata']) {
    if (Object.hasOwn(defaults, key)) throw Error(`${key} belongs on each question.`);
  }
  if (origin !== undefined && !text(origin, 500) &&
      !(isObject(origin) && Object.values(origin).every(value => text(value, 500)))) {
    throw Error('Expected origin text or a map of languages to origin text.');
  }
  return questions.map((question, i) => {
    if (!isObject(question) || Object.hasOwn(question, 'metadata')) throw Error(`Question ${i + 1}: expected flat question fields.`);
    const { question: title, prompt, items, choices, ...fields } = question;
    const meta = { ...defaults, ...fields };
    const data = title === undefined ? { prompt, items }
      : wheelQuestion(question, meta, message => { throw Error(`Question ${i + 1}: ${message}`); });
    if (meta.questionType === undefined) meta.questionType = 'text';
    if (meta.answerType === undefined) meta.answerType = meta.type === 'truth' ? 'boolean' : 'text';
    const source = isObject(origin) ? origin[meta.language] : origin;
    if (meta.origin === undefined && source !== undefined) meta.origin = source;
    return { metadata: meta, ...data, ...(choices !== undefined && { choices }) };
  });
}

export function pack(name, cards) {
  const metadata = { name };
  const questions = cards.map(({ metadata: meta, ...data }) => {
    const fields = { ...meta };
    const { prompt, items, choices } = data;
    // Keep an older card exportable if it cannot be losslessly represented.
    const legacy = prompt.length > wheelLimits.question || fields.questionType === 'boolean' ||
      (fields.type === 'number' && fields.answerType !== 'number') ||
      (choices !== undefined && (fields.type !== 'choice' || choices.length > 5 || choices.some(c => c.length > wheelLimits.answer))) ||
      items.some(({ clue, answer }) => clue.length > wheelLimits.option || answer.length > wheelLimits.answer);
    if (fields.questionType === 'text') delete fields.questionType;
    if (fields.answerType === (fields.type === 'truth' ? 'boolean' : 'text')) delete fields.answerType;
    if (legacy) return { ...fields, ...data };
    if (fields.questionType) fields.optionType = fields.questionType;
    delete fields.questionType;
    return { ...fields, question: prompt, ...(choices && { choices }),
      items: items.map(({ clue, answer }) => ({ option: clue, answer })) };
  });
  for (const key of ['language', 'type', 'optionType', 'answerType', 'author', 'source', 'origin']) {
    const value = questions[0]?.[key];
    if (value !== undefined && questions.every(q => JSON.stringify(q[key]) === JSON.stringify(value))) {
      metadata[key] = value;
      for (const q of questions) delete q[key];
    }
  }
  if (!metadata.language && questions.length && questions.every(q => q.origin)) {
    const origins = Object.fromEntries(questions.map(q => [q.language, q.origin]));
    if (questions.every(q => q.origin === origins[q.language])) {
      metadata.origin = origins;
      for (const q of questions) delete q.origin;
    }
  }
  // Don't mislabel an older multi-language or prompt/clue backup as a v1 edition.
  if (!metadata.language || questions.some(q => q.prompt !== undefined)) return { metadata, questions };
  return { schemaVersion: versions.catalog, metadata, questions };
}

export function validate(input) {
  checkVersion('catalog', input);
  if (input?.schemaVersion !== undefined) {
    if (!input.metadata?.language || Array.isArray(input.questions) &&
        input.questions.some(q => q?.language !== undefined || q?.question === undefined))
      throw Error('A v1 catalog requires metadata.language and question fields without language overrides.');
  }
  const cards = isObject(input) ? unpack(input) : input;
  if (!Array.isArray(cards) || !cards.length) throw Error('Expected a non-empty JSON array.');
  const ids = new Set();
  cards.forEach((card, i) => {
    const fail = message => { throw Error(`Question ${i + 1}: ${message}`); };
    const { id, language, type } = card?.metadata ?? {};
    if (typeof id !== 'string' || !/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(id)) fail('invalid ULID.');
    if (ids.has(id)) fail(`duplicate ID ${id}.`);
    ids.add(id);
    if (!text(language, 64) || !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(language)) fail('invalid language tag.');
    try { card.metadata.language = Intl.getCanonicalLocales(language)[0]; }
    catch { fail('invalid language tag.'); }
    if (!types.has(type)) fail('unknown question type.');
    const meta = card.metadata;
    if (meta.origin !== undefined && !text(meta.origin, 500)) fail('origin must be 1–500 characters of text.');
    // Older exports stored every non-boolean answer as a string.
    if (meta.questionType === undefined && meta.answerType === undefined) {
      meta.questionType = 'text';
      meta.answerType = type === 'truth' ? 'boolean' : 'text';
    }
    if (meta.questionType === 'string') meta.questionType = 'text';
    if (meta.answerType === 'string') meta.answerType = 'text';
    if ((type === 'truth') !== (meta.answerType === 'boolean')) fail('use boolean answers with truth cards only.');
    if (type === 'order' && !['text', 'number'].includes(meta.answerType)) fail('expected numeric ranks.');
    if (type === 'choice') {
      if (meta.answerType !== 'text') fail('choice cards require text answers.');
      const { choices } = card;
      if (!Array.isArray(choices) || choices.length < 2 ||
          !choices.every(value => text(value, 200)) ||
          new Set(choices.map(value => value.trim().toLowerCase())).size !== choices.length) {
        fail('expected at least two distinct text choices of 1–200 characters each.');
      }
    }
    if (!text(card.prompt, 300)) fail('expected a prompt of 1–300 characters.');
    if (!Array.isArray(card.items) || card.items.length !== 10) fail('expected exactly 10 items.');
    const clues = new Set();
    let mediaBytes = 0;
    for (const [j, item] of card.items.entries()) {
      if (!validValue(item?.clue, meta.questionType, 100)) fail(`item ${j + 1}: invalid ${meta.questionType} option.`);
      if (item.label !== undefined && !text(item.label, 11)) fail(`item ${j + 1} needs a label of 1–11 characters.`);
      const key = meta.questionType === 'svg-image' ? item.clue.svg.trim()
        : meta.questionType === 'image' ? item.clue.data
        : meta.questionType === 'boolean' ? item.label?.trim().toLowerCase()
        : String(item.clue).trim().toLowerCase();
      if (!key) fail('boolean clues require distinct labels.');
      if (clues.has(key)) fail(`duplicate option at item ${j + 1}.`);
      clues.add(key);
      if (!validValue(item.answer, meta.answerType, 200)) fail(`item ${j + 1}: invalid ${meta.answerType} answer.`);
      if (meta.questionType === 'image') mediaBytes += item.clue.data.length;
      if (meta.answerType === 'image') mediaBytes += item.answer.data.length;
      if (mediaBytes > 1024 * 1024) fail('embedded images exceed 1 MiB per card.');
      if (type === 'choice' && !card.choices.includes(item.answer)) fail(`item ${j + 1}: answer must match one of the choices exactly.`);
    }
    if (type === 'order') {
      const ranks = new Set(card.items.map(item => String(item.answer)));
      for (let rank = 1; rank <= 10; rank++) {
        if (!ranks.has(String(rank))) fail('use each rank from 1 to 10 once.');
      }
    }
    if (new TextEncoder().encode(JSON.stringify(card)).length - mediaBytes > 24000) fail('card exceeds 24,000 bytes excluding raster data.');
  });
  return cards;
}

function validateEdition(entry, language, data) {
  checkVersion('catalog', data);
  const info = entry.languages[language];
  if (data?.metadata?.language !== language || data.metadata.name !== info.name ||
      !Array.isArray(data.questions) || data.questions.length !== info.count ||
      data.questions.some(q => !q?.question || q.language !== undefined))
    throw Error(`Edition does not match ${entry.slug} (${language}). Try refreshing the repository.`);
  return validate(data);
}

export class Library {
  catalogs = new Map(builtins);
  entries = new Map(index.map(entry => [entry.slug, entry]));
  sources = new Map();
  records = new Map();
  loaded = new Set();

  async open(storage) {
    const saved = await storage.read();
    for (const { id, name } of saved) {
      if (name) this.catalogs.set(id, name);
    }
    for (const record of saved) {
      if (record.name) continue;
      const { id, card } = record;
      if (id !== card?.metadata?.id) throw Error('Invalid stored question.');
      validate([card]);
      // The former one-card tutorial is now part of Generic. Keep saved
      // additions and overrides from retired decks available for export.
      if (record.catalog === 'tutorial' && !builtins.has('tutorial')) record.catalog = 'generic';
      const { catalog } = record;
      if (!builtins.has(catalog) && !this.catalogs.has(catalog))
        this.catalogs.set(catalog, `${catalog} (local)`);
      if (!builtins.has(catalog)) record.originalLanguage = null;
      if (builtins.has(catalog) && record.originalLanguage === undefined) {
        const owners = (await import('./catalogs/owners.mjs')).default;
        record.originalLanguage = owners[id]?.split('/')[1] ?? null;
      }
      this.records.set(id, record);
    }
    this.storage = storage;
    for (const source of await storage.sources?.() ?? []) {
      if (this.assignPrefixes(source)) await storage.updateSource(source.url, source, false);
      this.register(source);
    }
  }

  assignPrefixes(source) {
    // Reserve disabled catalogs too. The timestamp portion of a ULID isn't random.
    const used = new Set();
    const previous = new Map();
    for (const repo of this.sources.values()) {
      for (const entry of repo.catalogs) {
        used.add(entry.prefix);
        if (repo.url === source.url) previous.set(entry.slug, entry.prefix);
      }
    }
    let changed = false;
    for (const entry of source.catalogs) {
      let prefix = previous.get(entry.slug) ?? entry.prefix;
      if (!previous.has(entry.slug)) {
        while (!prefix || used.has(prefix)) prefix = ulid().slice(-12);
      }
      used.add(prefix);
      if (prefix !== entry.prefix) {
        entry.prefix = prefix;
        changed = true;
      }
    }
    return changed;
  }

  // Store the URL-to-prefix association once per game. Older saves used
  // the full catalog URL as the prefix; a re-added repository gets new IDs.
  prefixes(ids) {
    const pairs = [];
    for (const id of ids) {
      const prefix = this.entries.get(id)?.prefix;
      if (prefix) pairs.push([id, prefix]);
    }
    return Object.fromEntries(pairs);
  }

  restoreKeys(saved) {
    const replacements = new Map();
    for (const [id, prefix] of Object.entries(this.prefixes(saved.catalogs))) {
      const old = saved.prefixes?.[id] ?? id;
      if (old !== prefix) replacements.set(old, prefix);
    }
    if (!replacements.size) return saved;
    const remap = key => {
      const suffix = key.lastIndexOf('/', key.lastIndexOf('/') - 1);
      const prefix = replacements.get(key.slice(0, suffix));
      return prefix ? prefix + key.slice(suffix) : key;
    };
    const card = { ...saved.card };
    if (card.remoteKey) card.remoteKey = remap(card.remoteKey);
    return { ...saved, card, remaining: saved.remaining.map(remap) };
  }

  register(source) {
    this.sources.set(source.url, source);
    if (!source.enabled) return;
    for (const entry of source.catalogs) {
      const id = `${source.url}#${entry.slug}`;
      this.entries.set(id, { ...entry, source });
      this.catalogs.set(id, (entry.languages.en ?? Object.values(entry.languages)[0]).name);
    }
  }

  async addSource(input, get = fetch) {
    const url = sourceURL(input);
    if (this.sources.has(url)) throw Error('This repository is already registered.');
    await this.replaceSource(url, await discover(url, get));
  }

  async addSharedSources(inputs, get = fetch) {
    const seen = new Set(this.sources.keys());
    let added = 0, skipped = 0;
    const errors = [];
    for (const input of inputs) {
      try {
        const url = sourceURL(input);
        if (seen.has(url)) {
          skipped++;
          continue;
        }
        seen.add(url);
        await this.addSource(input, get);
        added++;
      } catch (error) {
        errors.push(error.message);
      }
    }
    return { added, skipped, errors };
  }

  async refreshSource(url, get = fetch) {
    const source = await discover(url, get);
    source.enabled = this.sources.get(url).enabled;
    await this.replaceSource(url, source);
  }

  async replaceSource(url, source, invalidate = true) {
    if (!this.storage?.updateSource) throw Error('Enable browser storage to manage catalog repositories.');
    // Validate the entire bundle before replacing the previous repository and cache.
    const embedded = source?.embedded;
    if (embedded) {
      for (const entry of source.catalogs) {
        for (const [tag, info] of Object.entries(entry.languages)) {
          if (info.url === 'self') await decodeImages(validateEdition(entry, tag, embedded.get(`${entry.slug}/${tag}`)));
        }
      }
      delete source.embedded;
    }
    if (source) this.assignPrefixes(source);
    await this.storage.updateSource(url, source, invalidate, embedded);
    this.sources.delete(url);
    for (const [id, entry] of this.entries) {
      if (entry.source?.url !== url) continue;
      this.entries.delete(id);
      this.catalogs.delete(id);
      for (const tag of Object.keys(entry.languages)) this.loaded.delete(`${id}/${tag}`);
    }
    for (const [key, record] of this.records) {
      if (record.catalog.startsWith(`${url}#`)) this.records.delete(key);
    }
    if (source) this.register(source);
  }

  name(catalog, language) {
    const entry = this.entries.get(catalog);
    const name = entry?.languages[language]?.name ?? this.catalogs.get(catalog);
    return entry?.source ? `${name} · ${entry.source.name}` : name;
  }

  details(catalog, language) {
    const entry = this.entries.get(catalog);
    return { icon: entry?.icon, tags: entry?.tags?.[language] ?? [] };
  }

  counts() {
    const counts = new Map([...this.entries].map(([id, { languages }]) =>
      [id, Object.fromEntries(Object.entries(languages).map(([tag, info]) => [tag, info.count]))]));
    for (const { catalog, card, originalLanguage } of this.records.values()) {
      const { language } = card.metadata;
      if (originalLanguage === language) continue;
      if (!counts.has(catalog)) counts.set(catalog, {});
      const byLanguage = counts.get(catalog);
      if (originalLanguage && byLanguage[originalLanguage]) byLanguage[originalLanguage]--;
      byLanguage[language] = (byLanguage[language] ?? 0) + 1;
    }
    return counts;
  }

  available(language, counts = this.counts()) {
    return [...this.catalogs.keys()].filter(id => counts.get(id)?.[language] > 0)
      .map(id => [id, this.name(id, language)]);
  }

  cards(...catalogs) {
    const selected = new Set(catalogs);
    return [...this.records.values()].filter(r => selected.has(r.catalog)).map(r => r.card);
  }

  needsLoad(catalog, language) {
    return !!this.entries.get(catalog)?.languages[language] && !this.loaded.has(`${catalog}/${language}`);
  }

  async load(catalog, language, get = fetch) {
    if (!this.needsLoad(catalog, language)) return;
    const key = `${catalog}/${language}`;
    const entry = this.entries.get(catalog);
    if (entry.source) {
      const cached = await this.storage.edition(key);
      const data = cached ?? await fetchEdition(entry, language, get);
      const cards = validateEdition(entry, language, data);
      if (!cached) {
        await decodeImages(cards);
        await this.storage.cache(key, data);
      }
      for (const card of cards) {
        card.remoteKey = `${entry.prefix}/${language}/${card.metadata.id}`;
        this.records.set(card.remoteKey, { catalog, card, originalLanguage: language });
      }
      this.loaded.add(key);
      return;
    }
    const res = await get(new URL(`./catalogs/${key}.json`, import.meta.url));
    if (!res.ok) throw Error(`Cannot download ${this.name(catalog, language)} (${res.status}).`);
    const cards = validate(await res.json());
    await decodeImages(cards);
    if (cards.some(card => card.metadata.language !== language)) throw Error(`Unexpected language in ${key}.json.`);
    for (const card of cards) {
      const id = card.metadata.id;
      if (!this.records.has(id)) this.records.set(id, { catalog, card, originalLanguage: card.metadata.language });
      else this.records.get(id).originalLanguage = card.metadata.language;
    }
    this.loaded.add(key);
  }

  async preview(catalog, input, copies) {
    if (this.entries.get(catalog)?.source) throw Error('External catalogs are read-only.');
    const cards = validate(input);
    await decodeImages(cards);
    // Only imports retaining their IDs can conflict with an unopened deck.
    const owners = copies ? null : (await import('./catalogs/owners.mjs')).default;
    return cards.map(original => {
      const card = copies ? { ...original, metadata: { ...original.metadata, id: ulid() } } : original;
      const id = card.metadata.id;
      const record = this.records.get(id);
      const [slug, tag] = owners?.[id]?.split('/') ?? [];
      const owner = record?.catalog ?? slug;
      if (owner && owner !== catalog)
        throw Error(`ID ${id} belongs to ${this.catalogs.get(owner)}. Import as copies instead.`);
      const revision = (record?.revision ?? 0) + 1;
      return { id, catalog, card, revision, originalLanguage: tag ?? null, previous: Boolean(owner) };
    });
  }

  async save(plan) {
    const records = plan.map(({ previous, ...record }) => record);
    await this.storage.write(records);
    for (const record of records) {
      this.records.set(record.id, record);
    }
  }
}
