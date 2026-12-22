## Question catalogs

- New repository manifests, metadata and language editions use top-level `"schemaVersion": 1`. Follow `docs/schemas/*.v1.schema.json`. Verify bundled files and exports with `npm run check:schemas` (install dev dependencies with `npm ci --ignore-scripts`).
- Follow `docs/create-questions.md` and read `docs/catalogs.md` for the JSON format. Author one shared `question` and ten distinct `items` with `option` and `answer`. Do not add a secondary label or clue. Use at most 120, 80 and 40 characters respectively for question, option and answer text.
- For image cards, follow [Preparing compact image cards](docs/catalogs.md#preparing-compact-image-cards). Prefer SVG for simple symbols. For photos start with 192 px lossy WebP, measure the encoded edition size, and check thumbnail and enlarged views before shipping.
- Place each edition in `docs/catalogs/<slug>/<language>.json`. Set localized `metadata.name` and `metadata.language` matching the filename. Do not repeat language on questions. Editions may have independent content and counts.
- Preserve existing question IDs when editing; assign a new ULID to each new question or translation.
- Run `node scripts/validate-catalogs.mjs` before finishing catalog edits. Pass JSON paths to validate individual drafts. Check factual accuracy and wheel readability separately.
- Optional `docs/catalogs/<slug>/metadata.json` holds the shared SVG icon, localized search tags and tutorial flag. Keep localized names and language in edition files.
- If shared metadata, catalog names, filenames, languages or IDs change, regenerate `docs/catalogs/index.json` and `docs/catalogs/owners.mjs` with `node scripts/catalog-index.mjs`. Run `node --test tests/*.test.mjs`.
