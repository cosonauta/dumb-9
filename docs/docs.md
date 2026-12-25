# Dumb-9: rules and question catalogs

- [Play a game](#quick-start) or [import questions](#load-and-import-catalogs).
- [Create questions](https://dumb9.xabi.dev/create-questions.md) with an AI agent or by hand.
- [Catalog reference](https://dumb9.xabi.dev/catalogs.md): JSON, JSONL, schemas and publishing.

## Quick start

Play on one shared screen with 2–4 people or teams. Choose **New game**, confirm your question language, then choose **Catalogs → Generic → Game setup → Start**.
The first card is random. For example, on the mammals card, say whether
an animal is a mammal, then tap its cap. “Yes” for Dolphin and
“No” for Penguin both earn a point. Choose **Correct** if your guess matched
the answer, or **Incorrect** if it didn't. Hand the screen to the next active
player after each pick. Tap a used clue to check it again.

## How to play

Each round has ten answers. Keep playing to earn more points, or pass to bank them.

Choose a language and tap one or more catalogs to shuffle them together.
Tap a catalog again to deselect it. Enter players or teams in clockwise order,
starting with whoever should go first. You can reuse the previous group,
reorder players, or choose a random starter without changing the clockwise
order. Check the question language and catalog selection, choose 15 or 30
points, then press **Start**.
Every question in the mix has the same chance of coming up first.
Each round shows the source catalog. Switching languages keeps compatible decks in your mix and drops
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

Use **Undo** to take back the last scored answer or pass, including the action
that ended a round. This restores the previous turn and scores. You can't
undo after skipping the card, starting the next round, or finishing the game.

**Skip card** replaces the card and restarts the same round with the same
starting player. Everyone rejoins. Scores from earlier rounds are safe, but
all points from the skipped card are discarded, including points kept by passing.

### Gameplay preferences

Open **Gameplay preferences** from the home screen or **Pause**. This browser
remembers them across games. Changes to answer rules apply from the next card,
even if you exit and resume. Layout and reveal changes apply immediately.

- **Out loud** (default): give your answer before tapping and mark it manually.
- **On screen**: on choice and true/false cards, tap an option, then
  pick an answer to reveal and score it automatically. **Cancel** returns to
  the board without using a turn. Other cards still use spoken answers.
- **Yes or no** (default): either answer can be correct on true/false cards.
  **True only** overrides the answering method for these cards. Every tap
  means yes and scores immediately. Pass if you think only false options remain.
- **Reveal remaining answers** (off by default): show all ten answers when
  the round ends. Otherwise, only answers played during the round can be reviewed.

In **Auto** (the default), the board uses a two-column grid and switches
to a scrolling list on screens up to 800 pixels wide if a clue needs more
than three lines. Choose **Grid**, **List**, or **Wheel** above the board
to save that layout for this and future games. The other controls pause the game or
enter **Full screen**. On phones, scores and turn actions sit below the
clues; on wider screens they sit alongside them.

### When does the game end?

Play to **30 points** by default or **15 points** for a short game. The game
ends when anyone reaches the target after a round is scored. The app reshuffles
only after every card in the mix has been drawn, including skipped cards.

Highest total wins. Tied leaders share the win. Finishing clears the saved game.
Choose **Play again** to keep the players, turn order, question language,
catalogs and target, with a freshly shuffled deck and all scores at zero.
Choose **New game** to change the setup.

### Saving and resetting a game

One unfinished game is saved automatically in this browser at this site address.
After a reload or **Pause → Exit to home**, choose **Resume game** to return
to the same turn, including any answer awaiting a decision. Starting a new
setup keeps the save until you confirm **Start**. **Pause → Reset game**
clears the game and scores after confirmation, without deleting catalogs.

## Generic / General

The built-in tutorial has 16 cards each in [English](https://dumb9.xabi.dev/catalogs/generic/en.json)
and [Spanish](https://dumb9.xabi.dev/catalogs/generic/es.json). It covers all seven categories, with
short and long text, numbers, colored swatches, SVG illustrations and symbols,
[animal photos](#animal-photo-credits) in WebP format and choices with two, three or five answers. Use **Catalogs → Generic → Preview cards**
to inspect examples without changing the order of play. For the longest text on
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

### Generate a catalog with an AI agent

Give an agent that can read URLs the [authoring guide](https://dumb9.xabi.dev/create-questions.md) and a short brief.
One card means **one shared question with ten options**, not ten cards.
For example:

```text
Follow https://dumb9.xabi.dev/create-questions.md to create a Dumb-9 repository called
“Quiz night”. Write 12 original astronomy cards for casual players in
English and Spanish. Return the playable files and a summary of your checks.
```

## Load and import catalogs

Search by catalog name or topic in **Catalogs** or the game wizard.
Search tolerates typos and ignores case and accents: `geografia` matches
`Geografía`. Each word must match somewhere in the name or tags. Changing
the search keeps your selections. The wizard downloads the selected question
files at **Start**. In the library, opening a catalog loads its edition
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
   array. See the [English](https://dumb9.xabi.dev/catalogs/generic/en.json) or [Spanish](https://dumb9.xabi.dev/catalogs/generic/es.json) examples.
3. Choose the file under **Import questions**. Check the counts and select
   **Confirm import**. Select **Import as copies** before confirming to assign
   fresh IDs to every card, e.g. when copying the tutorial into another catalog.
4. Choose the catalog language and **Play**. To correct a card later,
   **Export JSON**, edit the card, and import back into the same catalog
   with its ID unchanged and copies unchecked. Omitted questions stay in place.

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

## Catalog reference links

These sections now live in the [catalog reference](https://dumb9.xabi.dev/catalogs.md).

### [Publish a catalog repository](https://dumb9.xabi.dev/catalogs.md#publish-a-catalog-repository)

### [Share a collection with one unlisted link](https://dumb9.xabi.dev/catalogs.md#share-a-collection-with-one-unlisted-link)

### [Single-file JSONL repositories](https://dumb9.xabi.dev/catalogs.md#single-file-jsonl-repositories)

### [Hosting options](https://dumb9.xabi.dev/catalogs.md#hosting-options)

### [Complete example](https://dumb9.xabi.dev/catalogs.md#complete-example)

## [JSON format](https://dumb9.xabi.dev/catalogs.md#json-format)

### [Versions and JSON Schemas](https://dumb9.xabi.dev/catalogs.md#versions-and-json-schemas)

### [Shared catalog details (optional)](https://dumb9.xabi.dev/catalogs.md#shared-catalog-details-optional)

### [Catalog metadata](https://dumb9.xabi.dev/catalogs.md#catalog-metadata)

### [Questions](https://dumb9.xabi.dev/catalogs.md#questions)

### [Option and answer formats](https://dumb9.xabi.dev/catalogs.md#option-and-answer-formats)

### [Embedded photos and raster illustrations](https://dumb9.xabi.dev/catalogs.md#embedded-photos-and-raster-illustrations)

#### [Preparing compact image cards](https://dumb9.xabi.dev/catalogs.md#preparing-compact-image-cards)

### [Question categories](https://dumb9.xabi.dev/catalogs.md#question-categories)

### [Choice cards](https://dumb9.xabi.dev/catalogs.md#choice-cards)
