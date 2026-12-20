import { ulid } from '../../docs/catalog.mjs';

// Generate large and single-language import fixtures without shipping extra decks.
export function fixture(sample, count, language = 'en') {
  return {
    metadata: { name: 'Test deck', language },
    questions: Array.from({ length: count }, (_, i) => ({
      ...sample, id: ulid(), question: `Sample ${i + 1}`,
    })),
  };
}
