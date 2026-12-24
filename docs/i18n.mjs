import en from './locales/en.mjs';
import es from './locales/es.mjs';

const dictionaries = { en, es };
const key = 'dumb-9.uiLanguage';

export function createI18n(preferences = navigator.languages) {
  const supported = Object.keys(dictionaries);
  let saved;
  try { saved = localStorage.getItem(key); } catch { /* Storage is optional. */ }
  const browser = preferences.flatMap(tag => [tag, tag.split('-')[0]]).find(tag => supported.includes(tag));
  return {
    supported,
    language: supported.includes(saved) ? saved : browser ?? 'en',
    choose(tag) {
      if (!supported.includes(tag)) return;
      this.language = tag;
      try { localStorage.setItem(key, tag); } catch { /* Keep the in-memory preference. */ }
    },
    languageName(tag) { return new Intl.DisplayNames(this.language, { type: 'language' }).of(tag); },
    nativeName(tag) { return new Intl.DisplayNames(tag, { type: 'language' }).of(tag); },
    updateDocument() {
      document.documentElement.lang = this.language;
      document.title = `Dumb-9 · ${this.t('tagline')}`;
    },
    t(id, params = {}) {
      let text = dictionaries[this.language][id] ?? en[id] ?? id;
      if (typeof text === 'object') {
        const category = new Intl.PluralRules(this.language).select(params.n);
        text = text[category] ?? text.other;
      }
      return text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '');
    },
  };
}
