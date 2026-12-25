# Dumb-9 catalog reference

A catalog contains one or more language editions. To import questions into
one browser, start with the [complete edition example](#complete-example)
and follow the [import instructions](https://dumb9.xabi.dev/docs.md#load-and-import-catalogs).
To share catalogs, publish a manifest and editions or a [JSONL bundle](#single-file-jsonl-repositories).
For help writing questions, see [Create questions](https://dumb9.xabi.dev/create-questions.md).

Use the [versioned JSON Schemas](#versions-and-json-schemas) for required fields,
allowed values, patterns and length limits. This guide covers how files fit
together and the additional rules Dumb-9 checks during import and play.

## Catalog repositories

### Publish a catalog repository

No application code or build step is required. For a working example, copy
the [manifest](https://dumb9.xabi.dev/catalogs/index.json) and the [English](https://dumb9.xabi.dev/catalogs/generic/en.json)
and [Spanish](https://dumb9.xabi.dev/catalogs/generic/es.json) editions, keeping this layout:

```text
index.json
generic/
  en.json
  es.json
```

Give the repository a distinct name. A minimal `index.json` for those files is:

```json
{
  "schemaVersion": 1,
  "name": "Family trivia",
  "catalogs": [
    {
      "slug": "generic",
      "languages": {
        "en": { "name": "Generic", "count": 16 },
        "es": { "name": "General", "count": 16 }
      },
      "tags": { "en": ["Science"], "es": ["Ciencia"] }
    }
  ]
}
```

Use the [repository schema](https://dumb9.xabi.dev/schemas/repository.v1.schema.json)
for the manifest. Each catalog's `slug` names its default folder. Each language
key must match the default filename's language tag and `metadata.language`.
The localized name and count must match the edition's `metadata.name` and
number of questions.

Question IDs are scoped to the repository,
catalog and language during play. The browser assigns each external catalog
a unique 12-character prefix, retained across refreshes and used only locally.
Different publishers can reuse the same IDs without overwriting each other's
questions. Exports retain the original question IDs.

Alternatively, list folder names, e.g.
`{"schemaVersion":1,"name":"Family trivia","catalogs":["generic","music"]}`. Each folder then
needs a [metadata.json](#shared-catalog-details-optional) with a `languages`
map. This requires an extra metadata request per catalog.
The bundled project's generator derives `languages` from edition files and
embeds the descriptors directly in `index.json`.

File limits: 1 MiB for the manifest, 16 KiB per
separate descriptor and 5 MiB per edition. All files must
be UTF-8 JSON readable without signing in. Only register repositories you
trust; each host sees requests for files it serves.

### Share a collection with one unlisted link

Host a manifest like this at an unpredictable HTTPS address and share just
that address. Each edition can point to an existing question file on any
HTTPS host that allows cross-origin requests (CORS).

```json
{
  "schemaVersion": 1,
  "name": "Birthday party",
  "catalogs": [
    {
      "slug": "friends",
      "languages": {
        "en": { "name": "Friends", "count": 12, "url": "./party-en.json" },
        "es": { "name": "Amigos", "count": 10, "url": "https://cdn.example.org/events/amigos.json" }
      }
    }
  ]
}
```

Relative paths start beside the file declaring `url` (the manifest or a
separate `metadata.json`). Omit `url` to use `<slug>/<language>.json` beside
the manifest. Links cannot contain credentials, query strings or fragments.
Keep the manifest address and slug stable when moving files; players can
then select **Refresh** to pick up the new links.

Unlisted links are shareable, not access controls. Use unpredictable paths
for the question files too. Anyone with a link can copy the content, and
removing a hosted file does not erase downloaded copies.

### Single-file JSONL repositories

To share the manifest and questions together, publish a UTF-8 file with a URL
ending in `.jsonl`, such as `https://example.org/unlisted/party.jsonl`.
Paste that URL into **Catalogs → Catalog repositories**. The app downloads
the whole bundle on add or refresh. The same unlisted-link caveats apply.

1. **First line:** write a regular repository manifest. For each edition
   included in the file, set `"url": "self"` directly in its language entry.
2. **Following lines:** write one complete edition per line, in any order.
   Add a top-level `slug` matching its catalog. Keep the edition's usual
   `metadata` and `questions`. Each `self` needs exactly one matching
   `slug` and `metadata.language`; the name and question count must agree.
3. Use `"schemaVersion": 1` on every line. Each line must be a complete
   JSON object, without blank lines. A final newline is fine.

For example, run this from the project root with `jq` to create a playable
three-line bundle from the tutorial manifest and its two language files:

```sh
{
  jq -c '(.catalogs[].languages[].url) = "self"' docs/catalogs/index.json
  jq -c '. + {slug: "generic"}' docs/catalogs/generic/en.json docs/catalogs/generic/es.json
} > party.jsonl
```

You can mix embedded editions with links or default paths in the same
manifest. Only include lines for `self` editions. Use `./self` to link to a
file literally named `self`. Regular JSON manifests and separate
`metadata.json` files cannot declare embedded editions.

Limits: 20 MiB per bundle, 1 MiB for the first line and 5 MiB per edition.
The app validates all embedded questions before replacing a saved bundle.
If validation fails, the previous version remains available.

### Hosting options

- **GitHub:** put `index.json` at the root of the default branch and paste
  the repository URL. For a subdirectory or specific branch, use the raw
  manifest URL, e.g. `https://raw.githubusercontent.com/owner/repo/main/trivia/index.json`.
- **GitHub Pages or another static host:** use the HTTPS manifest URL or a
  folder URL ending in `/`. Cross-origin downloads require CORS for every file.
- **S3:** allow public reads of just the published files and use the HTTPS
  object URL, e.g. `https://example-bucket.s3.us-east-1.amazonaws.com/trivia/index.json`.
  A bucket CORS rule for public trivia files can look like this:

```json
[
  { "AllowedOrigins": ["*"], "AllowedMethods": ["GET"] }
]
```

CORS does not grant object access. Private repositories, credentials and
signed query strings are not supported. If adding a repository fails, check
that the URL returns raw JSON rather than an HTML page, and that both the
manifest and edition URLs permit cross-origin GET requests.

## Standalone editions

### Complete example

Save this catalog as `animals.json`. It uses the English mammals card ID from Generic,
so choose **Import as copies** to add it to another catalog. For multiple cards,
add more objects inside `questions`, separated by commas.

```json
{
  "schemaVersion": 1,
  "metadata": {
    "name": "Animals",
    "language": "en",
    "type": "truth",
    "origin": "Dumb-9 Tutorial"
  },
  "questions": [
    {
      "id": "01MA7HRHDQM0XY2ZHBMT9XCAE5",
      "question": "Which of these animals are mammals?",
      "items": [
        {"option": "Dolphin", "answer": true},
        {"option": "Shark", "answer": false},
        {"option": "Bat", "answer": true},
        {"option": "Penguin", "answer": false},
        {"option": "Turtle", "answer": false},
        {"option": "Otter", "answer": true},
        {"option": "Whale", "answer": true},
        {"option": "Frog", "answer": false},
        {"option": "Ostrich", "answer": false},
        {"option": "Tiger", "answer": true}
      ]
    }
  ]
}
```

## JSON format

### Versions and JSON Schemas

Put `"schemaVersion": 1` at the root of each new document, outside `metadata`.
It identifies the format, not a content revision. Editing questions, counts
or tags does not change it. Each format has its own integer version; only a
breaking change to that format needs a new version.

| Document | JSON Schema (Draft 2020-12) |
|---|---|
| Repository `index.json` | [repository.v1.schema.json](https://dumb9.xabi.dev/schemas/repository.v1.schema.json) |
| Shared `metadata.json` | [metadata.v1.schema.json](https://dumb9.xabi.dev/schemas/metadata.v1.schema.json) |
| Question edition such as `en.json` | [catalog.v1.schema.json](https://dumb9.xabi.dev/schemas/catalog.v1.schema.json) |

For editor validation, add an optional
`"$schema": "https://dumb9.xabi.dev/schemas/catalog.v1.schema.json"` beside
`schemaVersion` in an edition. Use the corresponding URL above for a manifest
or metadata file. Dumb-9 reads `schemaVersion` and does not fetch editor URLs.

Each schema's `$id` is its public HTTPS URL. The repository schema resolves
`metadata.v1.schema.json` relative to that ID. For offline validation, download
all three schemas and register them by `$id` before compiling the repository
schema.

Older unversioned documents remain readable. Unsupported explicit versions
are rejected. Exports of single-language editions use v1. Older data that
requires the legacy format is backed up without a version rather than truncated.

If a checkout limits questions, options and answers to 100, 55 and 32 characters,
respectively, it predates the current format. Use a version with raster support
for photos.

To check the schemas with the Dumb-9 developer tools, run `npm ci --ignore-scripts`
once, then `npm run check:schemas`. To check your own files, for example:

```sh
npm run check:schemas -- path/to/index.json path/to/astronomy/en.json
```

The checker uses filenames to distinguish manifests and shared metadata from
editions. It also checks edition exports. Schema checks cover structure;
the game validator checks rules such as unique IDs, inherited types, SVG
safety, exact choice answers and ranks.

### Shared catalog details (optional)

Use the [metadata schema](https://dumb9.xabi.dev/schemas/metadata.v1.schema.json)
for the catalog icon, search tags and language map. Put `metadata.json` beside
the editions. Use a self-contained SVG and localize tags only for languages
the catalog offers.

The [bundled example](https://dumb9.xabi.dev/catalogs/generic/metadata.json)
omits `languages` because the index generator derives it from the editions.
Only the tutorial catalog should set `"tutorial": true`. Regenerate the bundled
index after editing this file.
Imports and exports use the individual language files, not `metadata.json`.

### Catalog metadata

Use the [edition schema](https://dumb9.xabi.dev/schemas/catalog.v1.schema.json)
for each language file. Localize `metadata.name` and set `metadata.language`
once for the whole edition (for example, `pt-BR`). Importing into an existing
catalog keeps the destination name.

Set shared defaults in `metadata` and override them on individual questions.
For example, set `metadata.type` to `open` and give just the yes/no cards
`type: "truth"`. Options and answers default to `text`, except that `truth`
answers default to `boolean` and `number` answers to `number`. Players see
`origin` after the round; use it for a source, author or URL.

Older multilingual files, arrays and files using `prompt` and `clue` still import. Exports keep the
old format for cards that exceed the new limits. When mixing catalogs, differing values
stay with their questions. Updates replace whole questions, so include
any source information you want to keep.

### Questions

Give every new card and translation a fresh [ULID](https://github.com/ulid/spec).
Keep it when editing. **Import as copies** checks that IDs are valid and
distinct before replacing them with fresh ones.

Players see one question in the center and ten options around it. Each option
must be distinct even if its answer differs. Keep text short: the wheel fits
up to five lines per option and four per answer. Tap a reveal to enlarge it.

From the repository root, run `node scripts/validate-catalogs.mjs animals.json`
to check a draft. Omit the path to check all bundled files together. This
checks format, sizes, IDs and scoring constraints. Preview the wheel to check
readability and review the facts separately.

### Option and answer formats

| Value type | JSON value | Rendering |
|---|---|---|
| `text` (alias `string`) | `"Lisbon"` | Wraps to fit the wheel. |
| `number` | `42` | A finite JSON number, including zero. |
| `boolean` | `false` | Answers on `truth` cards only. Shown as ✓ or ✕. |
| `svg-image` | Object with `svg` and `alt` | A self-contained image with an accessible description. |
| `image` | Object with `mime`, `data` and `alt` | An embedded WebP, PNG or JPEG. |

For example, one item with `optionType: "text"` and `answerType: "svg-image"`:

```json
{
  "option": "Ruby",
  "answer": {
    "alt": "Red",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"50\" fill=\"#d62539\"/></svg>"
  }
}
```

Provide a `viewBox`, SVG namespace and descriptive `alt`. Use simple
shapes (`rect`, `circle`, `ellipse`, `line`, `polygon`, `polyline`, `path`, `g`),
with presentation attributes like `fill`. No scripts, event handlers, styles,
links, entities or external files. For image
clues, describe what is visible without giving away the answer. See
[Generic](https://dumb9.xabi.dev/catalogs/generic/en.json) for examples in both directions. Use **First
card** to try a specific card rather than shuffling.

### Embedded photos and raster illustrations

Set `optionType` or `answerType` to `image` for all ten values on that side
of a card. For example, one item in an open question asking players to name
each color (`optionType: "image"`, `answerType: "text"`):

```json
{
  "option": {
    "mime": "image/webp",
    "data": "UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoIAAgAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=",
    "alt": "Solid color swatch"
  },
  "answer": "Red"
}
```

Prefer WebP. Encode the
file as standard padded Base64 with no whitespace, URL or `data:` prefix.
Describe the image in `alt` without giving away the answer.
Changing only the description does not make two options distinct.
For circular crops, use transparent WebP or PNG. Each file must be at most
128 KiB before encoding and no more than
1024 pixels on either side. Use still images. The browser checks that the
files decode when you import them or add a new edition.

All images travel with the JSON, including exports and JSONL editions.
Base64 adds about a third to the file size. The combined encoded image data
for one card (both sides) may use up to 1 MiB, within the 5 MiB edition limit.

#### Preparing compact image cards

The app downloads a whole language edition when players open it. **Budget
for the deck, not just one picture.** Aim for **5–8 KiB per photo before
Base64** (about 67–107 KiB for ten embedded photos). These are targets,
not validation limits. For a large deck, subtract the text and JSON size
from 5 MiB, leave room for edits, then multiply the remainder by ¾ and
divide by the number of images, counting options and answers. For example,
40 ten-photo cards sharing 4 MiB of Base64 have about 7.7 KiB per photo.

1. **Choose a clear subject.** Use `svg-image` for simple flags, icons and
   diagrams. For photos, prefer one recognizable subject, a quiet background
   and good contrast. Avoid captions or watermarks that give away the answer.
   Check reuse terms on the source page and record credits and edits, as in
   the [tutorial](https://dumb9.xabi.dev/docs.md#animal-photo-credits).
2. **Crop before resizing.** Keep originals or lossless masters outside the
   published edition. For printed cards, take one straight-on close-up per
   card, correct perspective and remove surrounding text. Number crops
   `01`–`10` clockwise from the top, independent of answers or ranks.
   Preserve transparent edges. Lift shadows only where needed to see the clue.
3. **Encode a playable copy.** Start at **192 px on the long side** without
   upscaling. Use lossy WebP with lossless alpha, stripping metadata. Try
   quality **75–80** for photos or **87** for small, detailed printed crops.
   Regenerate from the master each time. If over budget, try a tighter crop,
   a simpler source or 160 px. Increase quality or resolution selectively
   when important detail is lost. For example, with ImageMagick:

   ```sh
   magick master.png -auto-orient -resize '192x192>' -strip \
     -define webp:alpha-quality=100 -quality 75 playable.webp
   ```

4. **Inspect and measure.** Compare all ten thumbnails with their answers,
   then check the wheel, mobile list and enlarged view. Embed only playable
   copies. Measure the final UTF-8 JSON, including Base64 and formatting
   (`wc -c en.json es.json`), and run the catalog validator. Each language
   and each repeated image costs bytes again. If a deck still exceeds the
   budget, split it into smaller catalogs rather than making clues unreadable.

For comparison, the tutorial's ten animal photos went from 315 KiB of
Base64 at 320 px and quality 84 to 93 KiB at 192 px and quality 75.
In a separate set of 70 printed crops, quality 87 WebP used about 355 KB
before Base64 versus 1.80 MB for lossless masters. Content and encoders
affect the result; compare actual sizes and visible details.

### Question categories

`type` describes the game mechanic, independent of how values are
displayed. Use `boolean` answers only for `truth` cards. For example, a `color`
card can reveal a written name (`text`) or a swatch (`svg-image`).

| Type | Answer example | How to play |
|---|---|---|
| `truth` | `true` or `false` | Say yes or no. Either can score if it matches the answer. |
| `choice` | `"Reptile"` | Say one of the options shown above the board. |
| `number` | `1969` | Say the exact number or date. |
| `order` | `3` | Guess one rank. Use 1 through 10 once each. |
| `period` | `"1980s"` | Name the decade or century. |
| `color` | `"Red and white"` | Say the color or combination. |
| `open` | `"Lisbon"` | Give a word, name or phrase. |

For numeric `order` answers, set `answerType` to `number`. Put units in the
question for `number` cards and use consistent labels for `period` cards.
For color swatches, use an outline and put the exact color name in the
answer's `alt` text.

### Choice cards

Set `type` to `"choice"` and use the default `text` answer format.
Put `choices` next to `question`, outside `metadata`. For example:

```json
"choices": ["Mammal", "Reptile", "Neither"]
```

Choices that differ only in capitalization or surrounding spaces count as
duplicates. Each answer must match a choice exactly, including capitalization.
Several clues can share a choice: both Dolphin and Bat have the answer `"Mammal"`.

The choices stay with the question in wheel and list views. Use spoken or
on-screen answers as selected in **Gameplay preferences**. Select **Generic** or **General**
and pick a **Choice** question under **Preview cards**. See the animal, breed and continent cards in
[English](https://dumb9.xabi.dev/catalogs/generic/en.json) or [Spanish](https://dumb9.xabi.dev/catalogs/generic/es.json).
