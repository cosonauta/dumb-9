# Create questions for Dumb-9

Use this guide to write original, playable trivia cards by hand or with an AI
agent. One card has a shared question and ten visible options. Players choose
an option, say the answer and reveal it. A wrong guess can cost them their
round points, so they can pass to bank them instead. See the
[game rules](https://dumb9.xabi.dev/docs.md#how-to-play).

## Example request

```text
Follow https://dumb9.xabi.dev/create-questions.md to create a Dumb-9 repository called
“Quiz night”. Write 12 original astronomy cards for casual players in
English and Spanish. Return the playable files and a summary of your checks.
```

Read the [catalog reference](https://dumb9.xabi.dev/catalogs.md) for the file
layout, JSON examples and validation rules. Use the versioned schemas for
[editions](https://dumb9.xabi.dev/schemas/catalog.v1.schema.json),
[manifests](https://dumb9.xabi.dev/schemas/repository.v1.schema.json) and
[shared metadata](https://dumb9.xabi.dev/schemas/metadata.v1.schema.json).

## Set the brief and destination

Design, expand or review original cards. If asked only for a plan or review, stop there.
Use the patterns below to invent new material. Don't copy reference decks or present
original work as a published edition.

Read the destination's instructions, manifest and a current edition before extending a
catalog. Preserve its layout, existing IDs and edition boundaries. Give a new catalog a
fresh slug. Only publish or update a hosted collection when asked.

Infer the topic, audience, locale, number of cards per edition, exclusions and output
format. Pin down the region, date, rules or fictional version when they change the
answer. Ask only about blocking ambiguities. Otherwise state material assumptions and
proceed. Default to 12 cards for players of mixed familiarity in the user's language.

## Plan the entire deck before writing

Use the [writing handbook](#writing-handbook) below. Make one planning row per card in
working notes:

`number | subtopic | fact/relationship | what varies | player task | type | entry point | stretch pick | source/scope | review status`

Decide what the player must **do** before choosing JSON. Assign themes across the full
size first. Use the following *starting examples* per 12, scaled to the requested count;
adapt after finding strong material. Skip a mechanic if the subject doesn't support it.

| Brief | open | truth | order | choice | number | period | color |
|---|---:|---:|---:|---:|---:|---:|---:|
| General knowledge | 5 | 3 | 2 | 1 | 1 | 0 | 0 |
| Broad theme | 6 | 3 | 1 | 1 | 0 | 1 | 0 |
| Single world or work | 5 | 4 | 1 | 1 | 0 | 0 | 1 |

Swap some slots for periods, colors or counts where natural. Visual clues can pair with
several types. For a small deck favor a few strong contrasts. For a large one vary the
mix between batches and compare cumulative totals. Check for overused people, eras,
franchises, regions, repeated relations, weak filler and missing perspectives. A
shuffled game needs independently playable cards.

For the astronomy brief above, the broad-theme mix gives six `open`, three `truth`, one
`order`, one `choice` and one `period` card. Try rotating through observation,
spacecraft, people, planets and terminology.

## Draft, verify and edit

1. Work in batches of roughly 8–12. For each concept collect more candidates than
   needed, then select ten distinct clues. If the pool is thin, change the relationship
   or scope. Never invent facts to reach the quota.
2. Keep the common rule in the center. Read it with each clue **in isolation**. Then
   read all ten together to catch answer leakage, conspicuous outliers and spelling
   shortcuts. Shuffle intact pairs after verification; do not make positions encode
   difficulty, truth or rank.
3. Give the intended players several credible first picks, a reason to debate another
   turn and some rewards for deeper knowledge. Identify actual examples in the notes.
   Use the handbook's distractor and difficulty checks. For an expert request, judge
   familiarity within that audience.
4. Verify each pair, including negatives and alternate acceptable answers. Keep a
   working ledger keyed by card and sector with source URL/title and locator,
   scope/date, accepted variants and reasoning. One table may support several pairs;
   record which rows. Use authoritative references or an independently checked
   derivation for formal problems. Never invent citations. Replace unresolved cases, or
   mark them pending **outside** playable JSON and report any shortfall.
5. Make a second pass with the key hidden: answer from the center and each clue, compare
   with the key, resolve mismatches and recheck facts after edits. Check localization
   (names, articles, units, idioms, regional titles and dub). Re-author puns and
   locale-specific prompts. Maintain one language per file and new IDs for translations.
6. Between batches update the plan, tally delivered versus requested, and check new
   facts against earlier ones, including inverses. Keep scratch notes outside playable
   files. Deliver concise sources/review notes alongside the catalog where useful.

## Build and verify

Follow [Deliver a playable catalog](#deliver-a-playable-catalog) below. Write v1 JSON,
check the answer keys and IDs, then run Dumb-9's official catalog and schema checks.
Verify facts and gameplay separately.

Report file paths, actual playable counts by edition and type, image edition sizes,
checks run, unresolved facts or missing checks, and any material deviations. Never claim
a preview, playtest, fact check or successful validation that did not happen.

## Writing handbook

The counts below describe six Spanish editions (800 cards, 8,000 clue–answer pairs). Use
them as examples, not quotas. Difficulty estimates are editorial judgments until tested
with players.

### Plan for the decision to keep playing

Everyone sees all ten clues. A player can pick any unused one, gain a point, or lose
their unbanked points for this card on a miss. Passing protects points. **Easy first,
hard last is not a layout rule.** Instead, imagine four different people picking their
safest clue. What remains after those picks? If everyone needs the same clue, add
independent ways in. If the remainder is pure guessing, replace some obscurities with
clues players can reason through. If every answer is automatic, introduce a plausible
near neighbor.

For each candidate ask: familiar to whom? recognition or unaided recall? how many
plausible alternatives? what can be deduced? what precision is fair? Could another
reveal make it trivial? Rate the card as entry-level, mixed or specialist. Treat a murky
definition as a writing error. For playtests record picks, skips, misses and contested
reveals; success among attempts alone misses the clues nobody risks.

### Generate a theme from several angles

Start with nouns (people, places, tools, events, works, terms), then verbs (made,
precedes, contains, changed, measures, sounds like). Cross them with the evidence a
player sees (name, fragment, description, pair, diagram). Keep a concept only if it
yields ten defensible sectors.

- **General:** rotate geography, history/society, science, arts, screen culture, nature,
  language, sport, food and everyday life. Don't ask for a country ten different ways.
- **Broad theme:** alternate the object itself, how it works, its history, its creators,
  local experiences and surprising intersections. For an ocean deck: tides, navigation,
  coastal vocabulary, marine life, exploration, materials, food.
- **Narrow universe:** zoom in to one place or episode; zoom out to dates, reception or
  production. Separate internal chronology from release order, book from film, original
  from remake, and regional editions. A character can recur if the new question tests
  something else.
- **Technical:** offer diagrams, effects, symptoms, units and calculations as
  alternatives to jargon. Specify assumptions, rounding and units. For a changing sport,
  freeze the season, governing body and rule version.
- **Everyday:** mine hidden mechanisms, symbol meanings, materials, missing parts,
  surprising uses and commonly confused names. Check regional variation.

#### A menu of player tasks

| Task | Generation move | Trap to avoid |
|---|---|---|
| Association | Entity → one attribute, or reverse if unique | Assuming a many-to-one relation reverses cleanly |
| Description | Distinguishing details → one term | Multiple equally good answers |
| Subject spotlight | One heading, ten different mini-questions | Requiring the preceding answer |
| Completion | Omit a word, partner, title element or reply | Several familiar variants |
| Decode | Symbol, abbreviation or notation ↔ meaning | Unspecified convention |
| Quotation | Recognizable short wording → source or recipient | Misattribution or regional translation |
| Visual recognition | Shape, pattern or detail → identity | Answer in alt text, filename or caption |
| Predicate | Does each candidate meet a single test? | A pile of unrelated impostors |
| Claim check | Ten independent statements about a subject | Compound claims or double negatives |
| Classify | Name two to five alternatives, including both/neither if needed | Overlap, unused labels, inconsistent spelling |
| Magnitude | Compare a measured property on one scale | Ties, incomparable populations or mixed years |
| Timeline | Rank by one defined date | Announcement vs release, local vs worldwide |
| Sequence | Rank stages, locations or story events | Branches or an unstated starting point |
| Quantity | Ask for a count, age or exact year | Missing units, scope or tolerance |
| Calculate | Apply a compact rule to ten inputs | Tedious arithmetic, uncertain precedence |
| Period | Ask for an era, century or decade | Boundary years or different calendar systems |
| Color | Identify a fixed shade or combination | Variable lighting, editions or multiple designs |

Named binary alternatives are `choice` even when inflection makes the answer strings
look different. Use `truth` when the answer is yes/no. A small observed answer set alone
doesn't warrant showing a menu.

For example, “Which moon orbits this planet?” is ambiguous for Jupiter.
“Which planet does this moon orbit?” works with **Io → Jupiter** and
**Titan → Saturn**. If the audience needs more help, offer named planets
as `choices`. Don't include the inverse card if one reveal spoils the other.

For other astronomy tasks, try completing mission names, expanding abbreviations,
identifying instruments from silhouettes, or calculating light travel times with
explicit units and rounding. Contrast membership (“Is this one of the 88 IAU
constellations?”) with classification (“Is this feature on the Moon, Mars or both?”).
Familiar star patterns make plausible nonmembers. Check overlapping feature names before
choosing labels.

#### Make it interesting without making it vague

Try several transformations before settling on a concept:

- **Change which end is hidden.** Instead of asking for a tool's purpose, describe the
  result and ask which tool produced it.
- **Cross two worlds.** Choose names that could refer to foods or places; research
  overlaps. Let the surprise come from the answer, not a trick in the prompt.
- **Use a distinctive trace.** A design detail, ritual, opening move, error or sound can
  identify its source better than another date.
- **Constrain language.** Give a definition plus a suffix, missing word or partner.
  Recheck that the constraint leaves just one natural answer.
- **Change the scale.** Ten people and their inventions becomes one invention and ten
  questions about its materials, use and history. Don't simply reverse a ranking.

#### Worked transformation: clocks

“What do you know about time?” has no common scoring rule. Instead ask: “At these exact
times, what is the smaller angle between the hands of a 12-hour analog clock, in
degrees?” Give times, not diagrams that expose the angle.

At 3:00 the answer is 90°. At 3:30 the minute hand points to 180° and the hour hand has
moved to 105°, so the answer is 75°. Check each time with `d = abs(30 × (hour mod 12) −
5.5 × minutes)` and take `min(d, 360 − d)`.

Mix obvious anchors with times that reward reasoning. Avoid ten nearly identical mental
calculations. For younger players, classify the angles instead and explicitly handle
zero and 180° or exclude those cases. See the [playable clock
example](#playable-clock-example).

### Ten-sector editing

- **Truth:** 188 of 222 truth cards had 5–7 positives. Include both values. Vary the split; inspect “True
  only” play where players can only choose positives. Mix real neighbors, members of the
  wrong version, values either side of a threshold and well-known misconceptions. Check
  every negative against a closed list or positive contrary evidence. Absence from a
  search is not proof. Match specificity, grammar and length across both sides.
- **Choice:** 24 of 39 choice cards used three alternatives. Use every label where
  practical. Include both/neither only when justified. If guessing one label nearly
  always wins, change the pool. Don't force identical label frequencies across the deck.
- **Rank:** all 80 ranking cards specified first place. Keep a side table of raw values,
  calculate ranks, confirm no ties, then shuffle. State what rank 1 means. Players guess
  individual ranks, so include recognizable anchors.
- **Open:** 292 of 379 open cards had ten different answer strings; repetition can be
  valid. Ask for the shortest sufficient identification. Note acceptable aliases,
  surnames, spellings and units for spoken scoring. Keep long explanations outside the
  reveal.
- **Wording:** median prompt 43 characters, text clue 12, open reveal 9. Use these as
  readability cues. A short heading can support longer clues: subject spotlights have
  median 22/29 center/clue versus 43/11 for associations. A recurring phrase belongs in
  the center. In Spanish check inverted punctuation and agreement across every
  stem/fragment pair.
- **Repetition:** compare prompt, underlying fact, clue pool and answer pool separately.
  A repeated stem with fresh facts may be fine. A differently worded inverse may spoil
  another card. Check the whole board for partial word leakage too: “glassblowing pipe”
  gives away the craft even though it doesn't exactly equal “glassblowing.”

## Deliver a playable catalog

- For the astronomy request, follow the [repository layout](https://dumb9.xabi.dev/catalogs.md#publish-a-catalog-repository)
  and return `index.json`, `astronomy/en.json` and `astronomy/es.json`. For a
  [standalone import](https://dumb9.xabi.dev/docs.md#load-and-import-catalogs), return just the edition.
- Check [edition metadata](https://dumb9.xabi.dev/catalogs.md#catalog-metadata), localized names,
  search tags, actual playable counts and credit lines against the brief.
- Match each player task to a [question category](https://dumb9.xabi.dev/catalogs.md#question-categories).
  Keep each clue self-contained and leave working notes out of the game files.
- Use original or licensed artwork and record credits. Follow
  [Preparing compact image cards](https://dumb9.xabi.dev/catalogs.md#preparing-compact-image-cards),
  check encoded sizes and replace broken placeholders.

### Playable clock example

Here is the clock exercise as a one-card repository. Save this manifest as `index.json`:

```json
{
  "schemaVersion": 1,
  "name": "Quiz night",
  "catalogs": [{
    "slug": "time",
    "languages": {"en": {"name": "Timekeepers", "count": 1}},
    "tags": {"en": ["Clocks", "Time"]}
  }]
}
```

Save the edition as `time/en.json`. Generate new IDs for your own cards.

```json
{
  "schemaVersion": 1,
  "metadata": {"name": "Timekeepers", "language": "en"},
  "questions": [{
    "id": "01MADX361KAZVY5C6BWHNQ6K2Q",
    "type": "number",
    "origin": "Original · Timekeepers · 1",
    "question": "At these exact times, what is the smaller angle between the hands of a 12-hour analog clock, in degrees?",
    "items": [
      {"option":"3:00","answer":90},
      {"option":"6:20","answer":70},
      {"option":"1:00","answer":30},
      {"option":"9:40","answer":50},
      {"option":"3:30","answer":75},
      {"option":"4:00","answer":120},
      {"option":"8:20","answer":130},
      {"option":"12:00","answer":0},
      {"option":"5:00","answer":150},
      {"option":"2:10","answer":5}
    ]
  }]
}
```

### Prepare and inspect

1. Use a ULID generator to assign a fresh 26-character uppercase `id` to each new
   question, including translations. Preserve existing IDs on corrections. Check
   uniqueness across editions.
2. Compare the finished deck with the plan. Review cards sharing five or more clues
   after normalizing case and whitespace. Check for repeated facts, answers exposed by
   other clues, predictable answer patterns and ranks presented in order.
3. Run the [catalog validator](https://dumb9.xabi.dev/catalogs.md#questions) on all
   delivered editions together, then check the editions and manifest against the current
   schemas. For a standalone import, check only the edition.
4. If a [JSONL
   bundle](https://dumb9.xabi.dev/catalogs.md#single-file-jsonl-repositories) is
   required, follow the destination's build instructions using its own manifest. Verify
   the bundled edition names and counts.

In a disposable Dumb-9 library, import the edition if needed and open **Preview cards**. Check long
content and visual clues with answers hidden and revealed in wheel and mobile list.
Confirm paired sectors, readability, accepted labels and that no image or alt text gives
away its reveal. If dependencies or preview are unavailable, report the exact missing
check.

When asked to share, [publish the
repository](https://dumb9.xabi.dev/catalogs.md#publish-a-catalog-repository)
and add its URL under **Catalogs → Catalog repositories**. After later edits,
update the manifest counts and select **Refresh**.
