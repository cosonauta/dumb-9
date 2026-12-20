import { drawing, text } from './values.mjs';
import { checkVersion } from './formats.mjs';

export function sourceURL(input) {
  let url;
  try { url = new URL(input.trim()); }
  catch { throw Error('Enter a public GitHub repository or HTTPS manifest URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
    throw Error('Use a public HTTPS URL without credentials, query or fragment.');
  if (url.hostname === 'github.com') {
    const repo = url.pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/?$/);
    if (!repo) throw Error('Use a GitHub repository URL or a raw link to index.json.');
    return `https://raw.githubusercontent.com/${repo[1]}/${repo[2].replace(/\.git$/, '')}/HEAD/index.json`;
  }
  if (url.pathname.endsWith('/')) url.pathname += 'index.json';
  return url.href;
}

async function json(url, get, limit) {
  let response;
  try {
    response = await get(url, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw Error(`Cannot reach ${url}. Check the URL, connection and CORS settings.`);
  }
  if (!response.ok) throw Error(`Cannot download ${url} (HTTP ${response.status}).`);
  const reader = response.body?.getReader();
  if (!reader) throw Error(`Empty response from ${url}.`);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw Error(`${url} exceeds ${limit / 1024} KiB.`);
    }
    body += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(body + decoder.decode()); }
  catch { throw Error(`Expected JSON at ${url}. Use a raw file URL, not a web page.`); }
}

const object = value => value && typeof value === 'object' && !Array.isArray(value);

function descriptor(slug, data) {
  checkVersion('metadata', data);
  if (!object(data?.languages) || !Object.keys(data.languages).length)
    throw Error(`${slug}: supply a languages map with names and counts.`);
  const languages = {};
  for (const [tag, info] of Object.entries(data.languages)) {
    if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(tag) || Intl.getCanonicalLocales(tag)[0] !== tag ||
        !text(info?.name, 60) || !Number.isSafeInteger(info.count) || info.count < 1 || info.count > 5000)
      throw Error(`${slug}: invalid language, name or count for ${tag}.`);
    languages[tag] = { name: info.name, count: info.count };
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
  const data = await json(url, get, 1024 * 1024);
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
      const info = typeof item === 'string'
        ? await json(new URL(`${slug}/metadata.json`, url).href, get, 16384) : item;
      return descriptor(slug, info);
    })));
  }
  return { url, name: data.name, catalogs, enabled: true };
}

export function fetchEdition(url, slug, tag, get) {
  return json(new URL(`${slug}/${tag}.json`, url).href, get, 5 * 1024 * 1024);
}
