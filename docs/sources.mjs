import { drawing, text } from './values.mjs';
import { checkVersion } from './formats.mjs';

function httpsURL(input, base) {
  let url;
  try {
    if (typeof input === 'string' && input.trim()) url = new URL(input.trim(), base);
  } catch { /* Report invalid links without disclosing their contents. */ }
  if (url?.protocol !== 'https:' || url.username || url.password || /[?#]/.test(url.href))
    throw Error('Use a public HTTPS URL without credentials, query or fragment.');
  return url;
}

export function sourceURL(input) {
  const url = httpsURL(input);
  if (url.hostname === 'github.com') {
    const repo = url.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/?$/);
    if (!repo) throw Error('Use a GitHub repository URL or a raw JSON or JSONL manifest link.');
    return `https://raw.githubusercontent.com/${repo[1]}/${repo[2].replace(/\.git$/, '')}/HEAD/index.json`;
  }
  if (url.pathname.endsWith('/')) url.pathname += 'index.json';
  return url.href;
}

const manifestLimit = 1024 * 1024, editionLimit = 5 * manifestLimit;

async function download(url, get, limit) {
  const origin = new URL(url).origin;
  let response;
  try {
    response = await get(url, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw Error(`Cannot reach ${origin}. Check the URL, connection and CORS settings.`);
  }
  if (!response.ok) throw Error(`Cannot download from ${origin} (HTTP ${response.status}).`);
  const reader = response.body?.getReader();
  if (!reader) throw Error(`Empty response from ${origin}.`);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw Error(`File from ${origin} exceeds ${limit / 1024} KiB.`);
    }
    body += decoder.decode(value, { stream: true });
  }
  return body + decoder.decode();
}

async function json(url, get, limit) {
  const body = await download(url, get, limit);
  try { return JSON.parse(body); }
  catch { throw Error(`Expected JSON from ${new URL(url).origin}. Use a raw file URL, not a web page.`); }
}

function* bundleLines(body) {
  const encoder = new TextEncoder();
  let start = 0, line = 1;
  while (start < body.length) {
    const end = body.indexOf('\n', start);
    const raw = body.slice(start, end === -1 ? body.length : end).replace(/\r$/, '');
    if (encoder.encode(raw).length > (line === 1 ? manifestLimit : editionLimit))
      throw Error(`JSONL line ${line} exceeds the size limit.`);
    let data;
    try { data = JSON.parse(raw); }
    catch { throw Error(`Invalid JSON on line ${line}. Use one JSON object per line.`); }
    if (data?.schemaVersion === undefined) throw Error(`Missing schemaVersion on JSONL line ${line}.`);
    yield data;
    if (end === -1) break;
    start = end + 1;
    line++;
  }
}

const object = value => value && typeof value === 'object' && !Array.isArray(value);

function descriptor(slug, data, base, embedded) {
  checkVersion('metadata', data);
  if (!object(data?.languages) || !Object.keys(data.languages).length)
    throw Error(`${slug}: supply a languages map with names and counts.`);
  const languages = {};
  for (const [tag, info] of Object.entries(data.languages)) {
    if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(tag) || Intl.getCanonicalLocales(tag)[0] !== tag ||
        !text(info?.name, 60) || !Number.isSafeInteger(info.count) || info.count < 1 || info.count > 5000)
      throw Error(`${slug}: invalid language, name or count for ${tag}.`);
    languages[tag] = { name: info.name, count: info.count };
    if (info.url === 'self') {
      if (!embedded) throw Error('Use "self" only in a JSONL manifest. For a relative file use "./self".');
      languages[tag].url = 'self';
      embedded.set(`${slug}/${tag}`, null);
    } else if (info.url !== undefined) languages[tag].url = httpsURL(info.url, base).href;
  }
  const { tags = {}, icon } = data;
  if (!object(tags)) throw Error(`${slug}: expected tags grouped by language.`);
  for (const [tag, list] of Object.entries(tags)) {
    if (!Object.hasOwn(languages, tag) || !Array.isArray(list) || list.length > 12 ||
        !list.every(t => text(t, 32) && t.trim() === t) || new Set(list.map(t => t.toLowerCase())).size !== list.length)
      throw Error(`${slug}: invalid tags for ${tag}.`);
  }
  if (icon !== undefined && (!drawing(icon) || icon.svg.length > 2048))
    throw Error(`${slug}: invalid SVG icon.`);
  return { slug, languages, tags, ...(icon && { icon: { svg: icon.svg, alt: icon.alt } }) };
}

export async function discover(url, get = fetch) {
  const lines = /\.jsonl$/i.test(url) ? bundleLines(await download(url, get, 20 * manifestLimit)) : null;
  const embedded = lines ? new Map() : null;
  const data = lines ? lines.next().value : await json(url, get, manifestLimit);
  checkVersion('repository', data);
  if (!text(data?.name, 60) || !Array.isArray(data.catalogs) || !data.catalogs.length || data.catalogs.length > 500)
    throw Error('Expected a repository name and 1–500 catalogs.');
  const seen = new Set();
  const entries = data.catalogs.map(item => {
    const slug = typeof item === 'string' ? item : item?.slug;
    if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug) || seen.has(slug))
      throw Error('Expected distinct lowercase catalog slugs.');
    seen.add(slug);
    return { slug, item };
  });
  const catalogs = [];
  // Compact manifests may list slugs instead of embedding the descriptors.
  for (let i = 0; i < entries.length; i += 6) {
    catalogs.push(...await Promise.all(entries.slice(i, i + 6).map(async ({ slug, item }) => {
      if (typeof item !== 'string') return descriptor(slug, item, url, embedded);
      const metadata = new URL(`${slug}/metadata.json`, url).href;
      return descriptor(slug, await json(metadata, get, 16384), metadata);
    })));
  }
  if (lines) {
    let line = 1;
    for (const edition of lines) {
      line++;
      const { slug, metadata } = edition;
      if (typeof slug !== 'string' || typeof metadata?.language !== 'string')
        throw Error(`Expected slug and metadata.language on JSONL line ${line}.`);
      const key = `${slug}/${metadata.language}`;
      if (!embedded.has(key)) throw Error(`Undeclared embedded edition on JSONL line ${line}.`);
      if (embedded.get(key)) throw Error(`Duplicate embedded edition: ${key}.`);
      embedded.set(key, edition);
    }
    for (const [key, edition] of embedded) {
      if (!edition) throw Error(`Missing embedded edition: ${key}.`);
    }
  }
  return { url, name: data.name, catalogs, enabled: true, ...(embedded && { embedded }) };
}

export function fetchEdition(entry, tag, get) {
  const url = entry.languages[tag].url ?? new URL(`${entry.slug}/${tag}.json`, entry.source.url).href;
  if (url === 'self') throw Error('Embedded edition unavailable. Refresh the repository.');
  return json(url, get, editionLimit);
}
