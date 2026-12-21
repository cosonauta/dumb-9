# Dumb-9: rules and question catalogs

## Quick start

Play on one shared screen with 2–4 people or teams. Choose **New game**, confirm your question language, then choose **Catalogs → Generic → Players → Options → Summary → Start game**.
For a guided first round, open **Catalogs** from Home, select the mammals
question under **First card**, then choose **Play** and finish setup.
Say whether an animal is a mammal, then tap its cap. “Yes” for Dolphin and
“No” for Penguin both earn a point. Choose **Correct** if your guess matched
the answer, or **Incorrect** if it didn't. Hand the screen to the next active
player after each pick. Tap a used clue to check it again.

## How to play

Each round has ten answers. Keep playing to earn more points, or pass to bank them.

Choose a language and tap one or more catalogs to shuffle them together.
Remove any selection with **×**. Enter players or teams in clockwise order,
youngest first, then choose your game options. Review the summary and use
**Edit** to make changes before pressing **Start game**. New games start with fresh settings.
For a specific opener, use **Catalogs → First card → Play** instead.
Each round shows the source
catalog. Switching languages keeps compatible decks in your mix and drops
the others. Mixing does not merge saved files.

1. Read the center question. All ten options are visible at once.
2. For a photo, tap the image or cap to enlarge it. **Back** or Escape returns
   to the board without using a turn. Say your guess and choose **Reveal**,
   or use **Choose answer** or **Answer yes** according to your game options.
   For other options, say your guess aloud, then tap the numbered cap
   or the option to reveal the answer. ✓ means yes and ✕ means no. The outline
   shows whether the player's guess was correct.
3. **Correct** earns one point at risk. **Incorrect** loses all your points
   for this card and puts you out until the next card. Previous rounds are safe.
   Either way, the next active player clockwise takes the next turn.
4. Instead of answering, **Pass** to protect your points. You cannot answer
   again on this card. The last active player may keep answering or pass.
5. After ten reveals or when everyone has passed or missed, each player adds
   their remaining points to their total. Choose **Next round**. Everyone
   rejoins and the starting seat rotates one place clockwise.

**Skip card** replaces the card and restarts the same round with the same
starting player. Everyone rejoins. Scores from earlier rounds are safe, but
all points from the skipped card are discarded, including points kept by passing.

### Game options

- **Say it aloud** (default): give your answer before tapping and mark it manually.
- **Choose on screen**: on choice and true/false cards, tap an option, then
  pick an answer to reveal and score it automatically. **Cancel** returns to
  the board without using a turn. Other cards still use spoken answers.
- **Yes or no** (default): either answer can be correct on true/false cards.
  **True only** overrides the answering method for these cards. Every tap
  means yes and scores immediately. Pass if you think only false options remain.
- **Reveal remaining answers** (off by default): show all ten answers when
  the round ends. Otherwise, only answers played during the round can be reviewed.

New games start in **Auto**. The board uses a two-column grid and switches
to a scrolling list on screens up to 800 pixels wide if a clue needs more
than three lines. Choose **Grid**, **List**, or **Wheel** above the board
to keep that layout across rounds. The other controls pause the game or
enter **Full screen**. On phones, scores and turn actions sit below the
clues; on wider screens they sit alongside them.

### When does the game end?

Play to **30 points** by default or **15 points** for a short game. The game
ends when anyone reaches the target after a round is scored. The app reshuffles
when the catalog runs out.

Highest total wins. Tied leaders share the win. Finishing clears the saved game.

### Saving and resetting a game

One unfinished game is saved automatically in this browser at this site address.
After a reload or **Pause → Exit to home**, choose **Resume game** to return
to the same turn, including any answer awaiting a decision. Starting a new
setup keeps the save until you confirm **Start game**. **Pause → Reset game**
clears the game and scores after confirmation, without deleting catalogs.

## Generic / General

The built-in tutorial has 16 cards each in [English](catalogs/generic/en.json)
and [Spanish](catalogs/generic/es.json). It covers all seven categories, with
short and long text, numbers, colored swatches, SVG illustrations and symbols,
[animal photos](#animal-photo-credits) in WebP format and choices with two, three or five answers. Use **Catalogs → First card**
to preview a particular example and start with it. For the longest text on
small screens, use **List view**.

The question border indicates its category: brown for true/false, yellow for
numbers, green for order, dark blue for periods, pink for colors, light blue
for open answers and purple for choice.

## Catalog repositories

A **catalog repository** is a collection of one or more question
catalogs. A **catalog** is a set of questions with one or more language editions.

1. Open **Catalogs → Catalog repositories**. Paste a public GitHub repository
   URL such as `https://github.com/owner/repository`, or an HTTPS URL pointing
   to a JSON manifest or a [JSONL bundle](#single-file-jsonl-repositories). Select **Add repository**.
   Repeat for other repositories.
2. Go back to **Catalogs** to preview a catalog, or start a **New game**.
   Choose a language and mix any compatible catalogs. External catalogs show
   the repository name after the catalog name. Search includes both names and
   the localized tags.
3. Use **Disable** to hide an entire repository and **Enable** to bring it back.
   **Refresh** fetches the latest manifest and clears the old question cache
   after a successful update. **Remove** forgets the URL and cached editions
   in this browser. It does not modify the published files.

Repository URLs, metadata, enabled state and downloaded editions are stored
in IndexedDB for this browser and site address. A new game or game reset keeps
these settings. Embedded questions download with the bundle. Separate files
download when opened or played. Both are reused across reloads until
refresh or removal. If a saved game uses a missing
repository, enable it or add the same URL again before resuming. Refreshing
after a publisher deletes the current question may prevent resuming.

Remote catalogs are read-only. To adapt one, export its edition, edit the
JSON and publish it in your own repository.

### Share a link to Dumb-9 with repositories

Add a `catalog` parameter for each URL you would paste into **Add repository**:

```text
https://dumb9.xabi.dev/?catalog=https://github.com/owner/repository&catalog=https://example.org/quiz.jsonl
```

URL-encode each value if it contains special characters such as `&` or `+`.
Opening the link automatically adds the repositories in this browser. Existing
repositories are skipped, even if disabled. If one fails, the others are still
processed. Dumb-9 clears the `catalog` parameters from the address bar so a
reload won't repeat the request. Share the original link.

### Publish a catalog repository

No application code or build step is required. For a working example, copy
the [manifest](catalogs/index.json) and the [English](catalogs/generic/en.json)
and [Spanish](catalogs/generic/es.json) editions, keeping this layout:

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

Add a descriptor per catalog. The slug is the default folder name (1–80 lowercase
letters, digits or hyphens, starting with a letter or digit). Each language
key is the canonical tag used in the default filename and `metadata.language`.
The localized name and count must match the edition's `metadata.name` and
number of questions. Use the [JSON format](#json-format) below, with `question`
and `items[].option`. Do not repeat the language on individual questions.
`tags` and `icon` are optional. Question IDs are scoped to the repository,
catalog and language during play. The browser assigns each external catalog
a unique 12-character prefix, retained across refreshes and used only locally.
Different publishers can reuse the same IDs without overwriting each other's
questions. Exports retain the original question IDs.

Alternatively, list folder names, e.g.
`{"schemaVersion":1,"name":"Family trivia","catalogs":["generic","music"]}`. Each folder then
needs a `metadata.json` containing `"schemaVersion": 1`, its **languages** map and optional `tags`
and `icon` as above. This requires an extra metadata request per catalog.
The bundled project's generator derives `languages` from edition files and
embeds the descriptors directly in `index.json`.

Limits: 1–500 catalogs per repository, 1 MiB for the manifest, 16 KiB per
separate descriptor and 5 MiB / 5,000 questions per edition. All files must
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

### Generate a catalog with an AI agent

Give the agent this guide and the topic, languages and number of questions
you want. For example:

```text
Prepare a Dumb-9 catalog repository called "Quiz night" with a catalog
about astronomy. Follow the repository and JSON formats in the supplied
guide. Produce index.json, astronomy/en.json and astronomy/es.json.
Use the v1 repository and catalog JSON Schemas. Set schemaVersion to the
integer 1 at the top level of every file.

Write 12 original cards in each language. Use localized names and search
tags in the manifest, and match the edition names and question counts
exactly. Each edition needs metadata.name and metadata.language.

Give each card a type, a fresh ULID generated in code, one shared question
and ten distinct options with answers. Keep questions, options and answers
within 120, 80 and 40 characters respectively. Use no secondary clues.
Check the facts and flag anything uncertain for review. Validate the JSON,
IDs, counts and lengths before returning the files. If using images, follow
"Preparing compact image cards" and report the final bytes per edition.
```

Review the answers and upload the files to your public repository with
`index.json` at its root. Add the URL under **Catalogs → Catalog repositories**.
Use **First card** to preview the questions in both views. For later edits,
keep existing IDs, update the manifest counts and select **Refresh**.

## Load and import catalogs

Search by catalog name or topic in **Catalogs** or the game wizard.
Search tolerates typos and ignores case and accents: `geografia` matches
`Geografía`. Each word must match somewhere in the name or tags. Changing
the search keeps your selections. The wizard downloads the selected question
files at **Start game**. In the library, opening a catalog loads its edition
for preview and management.

Counts are shown per language. **EN 16 · ES 16** means 16 playable questions
in English and 16 in Spanish.

The app starts with a supported browser language when available. It downloads
only the selected editions. Bundled files are reused until reload; external
editions stay cached until their repository is refreshed or removed. Each catalog can
have its own set of languages and different questions or counts in each.
In **Catalogs**, choose **Catalog language** before exporting. Each export
contains only that language; export each edition separately for a full backup.

Custom catalogs and edits are stored in this browser's IndexedDB for this
site. Importing a file does not send its contents to a server. To play on
another device or browser, **Export JSON** and import the file there.

To add a separate catalog, use [Catalog repositories](#catalog-repositories).
To merge questions into a bundled or previously saved local catalog:

1. Open **Catalogs**, select the destination and expand **Import questions into this catalog**.
2. Prepare a UTF-8 JSON file with one `metadata` object and a nonempty `questions`
   array. See the [English](catalogs/generic/en.json) or [Spanish](catalogs/generic/es.json) examples.
3. Choose the file under **Import questions**. Check the counts and select
   **Confirm import**. Select **Import as copies** before confirming to assign
   fresh IDs to every card, e.g. when copying the tutorial into another catalog.
4. Choose the catalog language and **Play**. To correct a card later,
   **Export JSON**, edit the card, and import back into the same catalog
   with its ID unchanged and copies unchecked. Omitted questions stay in place.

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
| Repository `index.json` | [repository.v1.schema.json](schemas/repository.v1.schema.json) |
| Shared `metadata.json` | [metadata.v1.schema.json](schemas/metadata.v1.schema.json) |
| Question edition such as `en.json` | [catalog.v1.schema.json](schemas/catalog.v1.schema.json) |

For editor validation, download the schemas into the same directory. The
repository schema references the metadata schema by relative path. You can
add an optional `"$schema": "../schemas/catalog.v1.schema.json"` beside
`schemaVersion` in an edition, adjusting the path to your directory layout.
Dumb-9 reads `schemaVersion` and does not fetch editor schema URLs.

Inline catalog descriptions inside `index.json` follow the repository schema.
Separate metadata files need their own version. A `languages` map is required
for remote folder discovery, but optional when generating the bundled index.

Older unversioned documents remain readable. Unsupported explicit versions
are rejected. Exports of single-language editions use v1. Older data that
requires the legacy format is backed up without a version rather than truncated.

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

Put [metadata.json](catalogs/generic/metadata.json) beside `en.json`, `es.json`
and any other editions. It describes the whole bundled catalog. The index
generator includes these details so browsing needs no per-catalog requests.

```json
{
  "schemaVersion": 1,
  "icon": {
    "alt": "Trivia",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"14\" fill=\"#ff782f\"/></svg>"
  },
  "tags": {
    "en": ["Science", "Geography"],
    "es": ["Ciencia", "Geografía"]
  }
}
```

For bundled catalogs, fields other than `schemaVersion` are optional.
Use a self-contained SVG (at most 2,048 characters)
and alt text. Each tag list belongs to an existing edition and may contain
up to 12 distinct tags of 1–32 characters. Only the tutorial catalog should
set `"tutorial": true`. Regenerate the index after editing this file.
Imports and exports use the individual language files, not `metadata.json`.

### Catalog metadata

`metadata.name` is the catalog name (1–60 characters). Importing merges
questions into the selected catalog and keeps its name. Set shared fields
once in `metadata`. A field on a question overrides the catalog value for
that question only, except for the language, which applies to the whole file.

- `language`: one canonical language tag such as `en`, `es` or `pt-BR`.
  For bundled decks use `catalogs/<slug>/<language>.json`. Use the same
  folder for all editions, with a localized name in each file.
- `type`: the question category below. Each question needs a language and
  category, either inherited or specified directly.
- `optionType` and `answerType`: default to `text`, except that `truth`
  answers default to `boolean` and `number` answers to `number`.
- `origin` (optional): a source, author or URL (1–500 characters), shown after
  the round. Write it in the edition's language.
  A question can override this with its own source text.

Older multilingual files, arrays and files using `prompt` and `clue` still import. Exports keep the
old format for cards that exceed the new limits. When mixing catalogs, differing values
stay with their questions. Updates replace whole questions, so include
any source information you want to keep.

### Questions

- `id`: unique uppercase [ULID](https://github.com/ulid/spec) of 26
  characters. Give every translation a different ID. **Import as copies** also requires valid,
  distinct IDs in the file, then replaces them with fresh ones.
- `question`: one shared question of 1–120 characters in the center.
- `items`: exactly ten pairs. Each `option` must be distinct and make sense
  with the question alone. No second clue or short label is needed.
- `optionType` describes the ten visible options. `answerType` describes the
  values under the caps. Keep text short: the wheel fits up to five lines per
  option and four per answer. Tap a revealed answer to enlarge it.

From the repository root, run `node scripts/validate-catalogs.mjs animals.json`
to check a draft. Omit the path to check all bundled files together. This
checks format, sizes, IDs and scoring constraints. Preview the wheel to check
readability and review the facts separately.

### Option and answer formats

| Value type | JSON value | Rendering |
|---|---|---|
| `text` (alias `string`) | `"Lisbon"` | 1–80 characters for options, 1–40 for answers. |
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

Provide a `viewBox`, SVG namespace and `alt` (1–100 characters). Use simple
shapes (`rect`, `circle`, `ellipse`, `line`, `polygon`, `polyline`, `path`, `g`),
with presentation attributes like `fill`. No scripts, event handlers, styles,
links, entities or external files. Maximum 12,000 characters per SVG. For image
clues, describe what is visible without giving away the answer. See
[Generic](catalogs/generic/en.json) for examples in both directions. Use **First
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

Use `image/webp` (recommended), `image/png` or `image/jpeg`. Encode the
file as standard padded Base64 with no whitespace, URL or `data:` prefix.
Use a descriptive `alt` of 1–100 characters without giving away the answer.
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
   the [tutorial](#animal-photo-credits).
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

### Choice cards

Set `type` to `"choice"` and use the default `text` answer format.
Put `choices` next to `question`, outside `metadata`. For example:

```json
"choices": ["Mammal", "Reptile", "Neither"]
```

Provide 2–5 distinct choices of 1–40 characters each. Choices that
differ only in capitalization or surrounding spaces count as duplicates.
Each of the ten answers must match an option exactly, including capitalization.
Options can repeat across clues: both Dolphin and Bat have the answer `"Mammal"`.

The choices stay with the question in wheel and list views. Use spoken or
on-screen answers as selected in **Game options**. Select **Generic** or **General**
and pick **Choice** under **First card**. See the animal, breed and continent cards in
[English](catalogs/generic/en.json) or [Spanish](catalogs/generic/es.json).

## Import limits and troubleshooting

- **File rejected:** use valid UTF-8 JSON with no comments or trailing commas.
  The maximum is 5 MiB per file and 24,000 bytes per compact card excluding
  [embedded raster data](#embedded-photos-and-raster-illustrations). Validation
  checks every card before writing. Question and item numbers start at 1.
- **ID conflict:** duplicate IDs in a file are rejected. If an ID belongs to
  another catalog, import as copies or use the original catalog for an update.
- **Unexpected update count:** cancel before confirming. An update replaces a
  whole card in this browser only. The original hosted file stays intact.
- **Import failed:** the browser stores each import as one transaction. If a
  different tab edited the same card, reload and check it before retrying.
- **Missing cards:** check the selected language, browser profile and site
  address (including port). Clearing site data removes local catalogs. If
  browser storage is unavailable, export before reloading the page.

## Animal photo credits

The tutorial uses these Wikimedia Commons photos in clockwise order. Each
was cropped, resized and converted to WebP. The source pages list them as
public domain or [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

1. [Red panda](<https://commons.wikimedia.org/wiki/File:Red_Panda_(24986761703).jpg>) — Mathias Appel (CC0).
1. [Dolphin](<https://commons.wikimedia.org/wiki/File:Tursiops_truncatus_01.jpg>) — NASA (Public domain).
1. [Deer](<https://commons.wikimedia.org/wiki/File:Jasper.Wapiti-Hirsch.P1033401.jpg>) — Membeth (CC0).
1. [Goose](<https://commons.wikimedia.org/wiki/File:Canada_goose_on_Seedskadee_NWR_(27826185489).jpg>) — USFWS Mountain-Prairie (Public domain).
1. [Bear](<https://commons.wikimedia.org/wiki/File:GrizzlyBearJeanBeaufort.jpg>) — Jean Beaufort (CC0).
1. [Orca](<https://commons.wikimedia.org/wiki/File:Killerwhales_jumping.jpg>) — Robert Pittman (Public domain).
1. [Arctic fox](<https://commons.wikimedia.org/wiki/File:Vulpes_lagopus_in_Iceland_(cropped_3).jpg>) — Jonatan Pie (unsplash.com/@r3dmax) (CC0).
1. [Bison](<https://commons.wikimedia.org/wiki/File:American_bison_k5680-1.jpg>) — Jack Dykinga (Public domain).
1. [Otter](<https://commons.wikimedia.org/wiki/File:Northern_River_Otter_on_Seedskadee_NWR_(22802102984).jpg>) — USFWS Mountain-Prairie (Public domain).
1. [Puma](<https://commons.wikimedia.org/wiki/File:Mountain_Lion_in_Glacier_National_Park.jpg>) — National Park Service (Public domain).
