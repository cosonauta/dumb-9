# Dumb-9

**Ten answers. We miscounted.**

[Play Dumb-9](https://dumb9.xabi.dev/)

Dumb-9 is a pass-and-play trivia game for 2–4 players or teams. Pick an
answer and risk your points, or pass and keep them. If you've played Smart10,
you already know how to play Dumb-9.

Serve the `docs/` directory over HTTP or HTTPS,
including `catalogs/`. Any static host with JavaScript MIME support for `.mjs`
works. See the [rules](docs/docs.md), [authoring guide](docs/create-questions.md) and [catalog reference](docs/catalogs.md).

## Installation and offline play

On HTTPS or localhost, choose **Install Dumb-9** on the home screen.
On iPhone or iPad, use Safari → Share → Add to Home Screen. Launch the
installed app online once so it can download all bundled languages and
catalog search. To check offline play, disconnect and reopen the app.

Open each extra repository edition online first to save it in that app's
IndexedDB. Browser storage can be cleared or evicted. Updates download in
the background and take effect after all Dumb-9 tabs and windows close.

## Local development

Run from the repository root. No build or package installation is required.

The UI uses [Alpine.js 3.17.6](https://alpinejs.dev/) (MIT). The vendored
module is `dist/module.esm.min.js` from the `alpinejs` npm package, renamed
to `docs/vendor/alpine-3.17.6.esm.min.mjs`. Keep its upstream license alongside it.
`docs/app.mjs` registers the screen components in `docs/ui/` for the templates
in `docs/index.html`. The wheel renderer in `docs/wheel.mjs` measures the
rendered text and positions the caps. Use `x-text` for catalog and player text.

The **App language** selector on the home screen overrides the browser language
for the interface only. Question language is chosen separately during setup.
To translate the interface, copy `docs/locales/en.mjs` to a new language file
and register it in `docs/i18n.mjs`. Keep named placeholders like `{name}`.
For counts, use the language's `Intl.PluralRules` categories and include `other`.
Run `node --test tests/i18n.test.mjs` to check the keys and placeholders.

Catalog search loads the bundled [Fuse.js 7.5.0](https://www.fusejs.io/)
(Apache-2.0) when a catalog picker opens. Tests use the same copy.
To upgrade, copy `dist/fuse.min.mjs` and `LICENSE` from the npm package
into `docs/vendor/fuse.js/`.

```sh
python3 -m http.server 4192 --bind 127.0.0.1 --directory docs
```

Open <http://127.0.0.1:4192/>. Browser storage is scoped to the origin.
Local imports override matching
ULIDs and survive reloads in IndexedDB. Export them to back up or transfer.

To test offline play locally or publish on another static host, run
`node scripts/offline-assets.mjs` before serving `docs/`. This generates
the ignored `docs/offline-assets.js` file. Regenerate after edits when
testing updates. For live edits, enable **Bypass for network** under
Chrome DevTools → Application → Service Workers.

**Catalogs → Catalog repositories** connects multiple public GitHub, S3 or
other HTTPS collections. See [connecting](docs/docs.md#catalog-repositories) and [publishing repositories](docs/catalogs.md#publish-a-catalog-repository)
for the manifest format, browser caching and CORS. To share everything at
one URL, [bundle editions in JSONL](docs/catalogs.md#single-file-jsonl-repositories). The generated
[`index.json`](docs/catalogs/index.json) and its catalog folders can also be
published as a standalone repository. `owners.mjs` is only used by this app.

## Bundled catalogs

Generic / General is the bundled tutorial and UI reference deck. Test both
views with **Catalogs → Generic → Preview cards**, including the long history and science
cards. Use catalog repositories for additional question sets. Tests
generate additional imports with `tests/fixtures/catalogs.mjs`.

To bundle a catalog, add `docs/catalogs/<slug>/<language>.json`, for example
`docs/catalogs/generic/es.json`. Use a stable lowercase directory slug and a
canonical language tag such as `es` or `pt-BR`. Use top-level `"schemaVersion": 1`
in each document. See [versions and JSON Schemas](docs/catalogs.md#versions-and-json-schemas).
Provide a localized
`metadata.name`, matching `metadata.language`, and nonempty `questions`.
Each edition stands alone: languages need not have the same questions or
counts. Never reuse IDs across files. The generated index lists each edition's
name and count. `owners.mjs` is loaded for imports retaining IDs and migration
of older local overrides.
An optional [`metadata.json`](docs/catalogs.md#shared-catalog-details-optional)
beside the editions provides an SVG icon and localized search tags. One
catalog may set `tutorial` to `true` there for first placement and gameplay tips.
Regenerate and commit
`docs/catalogs/index.json` and `docs/catalogs/owners.mjs` after adding, removing
or renaming catalogs, editing shared metadata, or changing IDs or languages:

```sh
node scripts/validate-catalogs.mjs
node scripts/catalog-index.mjs
node --test tests/*.test.mjs
```

The validator is read-only. With no arguments it checks every bundled JSON
file. To check a draft, pass one or more paths or `-` for standard input:

```sh
node scripts/validate-catalogs.mjs docs/catalogs/generic/es.json
```

It reports errors by file and one-based question/item number, checks ID
uniqueness across the supplied files, and exits nonzero on failure. Run the
full check before publishing. See [authoring limits](docs/catalogs.md#questions).

## Themes

To restyle the game, replace the `theme.css` link in `docs/index.html` with
your stylesheet. The bundled [theme.css](docs/theme.css) pins the original
shades. Without those overrides, [style.css](docs/style.css) derives hover,
selection, borders, secondary buttons and the wheel rim from your palette:

```css
:root {
  --background: #ffda32;
  --surface: #fff9e8;
  --text: #191827;
  --accent: #2447ff;
  --on-accent: white;
  --font: system-ui, sans-serif;
  --radius: 12px;
  --button-depth: 4px;
}
```

For small tweaks to the original, load overrides **after** `theme.css` instead.
Both visual rules and [responsive layout](docs/layout.css) use the `game`
cascade layer, so normal unlayered selectors win without `!important`.
Match the HTML `theme-color` meta tag to the background for browser chrome.

`--font` sets body type, `--font-heading` sets headings, `--font-display`
styles the wordmark and `--font-wheel` fits the tightest labels. Use lengths
for `--radius` and `--button-depth` (including `0px` for flat buttons).
Check long questions on both board layouts after changing fonts. Keep
`--player-1` through `--player-4` distinct and use `--type-*` for question
categories. Color answers come from the catalog, independent of the theme.

Button symbols in `docs/icons.svg` inherit their stroke and fill from CSS.
The home menu uses `--icon-stroke`, `--icon-primary`, `--icon-secondary`,
`--icon-positive` and `--icon-neutral` for its stickers. For monochrome
outlines that follow each button's text color, add this to `theme.css`:

```css
:root {
  --icon-stroke: currentColor;
  --icon-fill: none;
  --icon-tilt: 0deg;
}
```

## Continuous integration

GitHub Actions runs these checks on every push and pull request with Node.js 24:

```sh
node scripts/validate-catalogs.mjs
node scripts/catalog-index.mjs --check
npm ci --ignore-scripts
npm run check:schemas
node --test tests/*.test.mjs
```

`--check` compares both generated files without modifying them.
Ajv is a development dependency only. The schema check validates the manifest,
metadata, language files and exported editions against [the schemas](docs/schemas/).
Running the app, game tests or authoring validator does not require npm install.

## GitHub Pages

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
CI generates the offline asset list and revision on every build. After checks
pass on a push to `main`, it publishes `docs/` to GitHub Pages.

Keep the custom domain `dumb9.xabi.dev` configured in Pages settings (Actions
deployments ignore `docs/CNAME`). Its DNS CNAME points
to `cosonauta.github.io`. Keep asset URLs relative for subpath hosting.
Only put public catalogs in `docs/catalogs/`.
