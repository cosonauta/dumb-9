import Alpine from './vendor/alpine-3.17.6.esm.min.mjs';
import { Library, validate } from './catalog.mjs';
import { openStorage } from './storage.mjs';
import { createI18n } from './i18n.mjs';
import { install } from './install.mjs';
import { wizard } from './ui/wizard.mjs';
import { library, repositories } from './ui/library.mjs';
import { match, restore } from './ui/match.mjs';
import { languages, preferred } from './ui/catalogs.mjs';

const db = new Library();
const saveKey = 'dumb-9.game.v1';
const preferencesKey = 'dumb-9.preferences.v1';
const locale = Alpine.reactive(createI18n());
const t = (key, params) => locale.t(key, params);
const offline = Alpine.reactive({ status: 'downloading', steps: 'desktopInstall' });
install(offline);
let saved, storageFailed = false, saveFailed = false, notice = '';
try {
  await db.open(await openStorage());
} catch {
  db.storage = { async write() {} };
  storageFailed = true;
}
try {
  const snapshot = JSON.parse(localStorage.getItem(saveKey));
  if (snapshot) {
    validate([snapshot.card]);
    const { game, index } = snapshot;
    if (['playing', 'summary'].includes(game.phase) && game.players[game.turn] &&
        Array.isArray(game.picks) && Array.isArray(snapshot.catalogs) && Array.isArray(snapshot.remaining) &&
        (index === null || (Number.isInteger(index) && snapshot.card.items[index]))) saved = snapshot;
  }
} catch {
  notice = t('readFailed');
}

// Seed device preferences from games saved before preferences were separate.
let previous;
try {
  previous = JSON.parse(localStorage.getItem(preferencesKey));
} catch {
  notice = t('readFailed');
}
const settings = previous ?? saved ?? {};
const preferences = {
  answerMode: settings.answerMode === 'screen' ? 'screen' : 'spoken',
  truthRule: settings.truthRule === 'true' ? 'true' : 'both',
  revealRemaining: settings.revealRemaining === true,
  layout: ['auto', 'grid', 'rows', 'wheel'].includes(settings.layout)
    ? settings.layout : settings.listMode === false ? 'wheel' : 'auto',
};

// Keep the database, deck and saved snapshots outside Alpine's reactive proxies.
let session;
Alpine.store('locale', locale);
Alpine.data('wizard', () => wizard(db, t));
Alpine.data('library', () => library(db, t));
Alpine.data('repositories', () => repositories(db, t));
Alpine.data('match', () => match(db, t, session));
Alpine.data('app', () => ({
  t, preferences, storageFailed, notice, busy: false, page: 'landing', focusMode: false, fullscreen: false,
  savedRound: saved?.game.round, listMode: matchMedia('(max-width: 800px)').matches,
  questionLanguage: '', initialCatalog: '', finished: false, sharing: false, offline,
  async init() {
    const persist = () => {
      try {
        localStorage.setItem(preferencesKey, JSON.stringify(this.preferences));
      } catch {
        this.notice = t('preferencesFailed');
      }
    };
    if (!previous && saved) persist();
    this.$watch('preferences', persist);
    const url = new URL(location.href);
    const shared = url.searchParams.getAll('catalog');
    if (!shared.length) return;
    url.searchParams.delete('catalog');
    history.replaceState(history.state, '', url);
    this.sharing = true;
    try {
      const { added, skipped, errors } = await db.addSharedSources(shared);
      this.notice = [
        this.notice, t('sharedAdded', { n: added }),
        skipped && t('sharedSkipped', { n: skipped }),
        errors.length && t('sharedErrors', { n: errors.length, error: errors[0] }),
      ].filter(Boolean).join(' ');
    } finally { this.sharing = false; }
  },
  get screen() { return this.page === 'repositories' ? 'library' : this.page; },
  get viewLabel() { return t(this.listMode ? 'wheel' : 'list'); },
  get fullLabel() { return t(this.fullscreen || this.focusMode ? 'exitFull' : 'full'); },
  get languageName() { return locale.languageName(this.questionLanguage); },
  go(page) {
    this.notice = '';
    this.page = page;
    this.focusMode = false;
    this.$refs.paused.close();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    window.scrollTo(0, 0);
  },
  openLibrary() {
    this.questionLanguage = preferred(languages(db.counts()));
    this.go('library');
  },
  newGame(id = '') {
    this.initialCatalog = id;
    if (!id) this.questionLanguage = preferred(languages(db.counts()));
    this.go('wizard');
  },
  startMatch(data) {
    session = data;
    this.go('playing');
  },
  store(snapshot) {
    saved = snapshot;
    this.savedRound = saved?.game.round;
    try {
      if (saved) localStorage.setItem(saveKey, JSON.stringify(saved));
      else localStorage.removeItem(saveKey);
      if (saveFailed) this.notice = '';
      saveFailed = false;
    } catch {
      saveFailed = true;
      this.notice = t('saveFailed');
    }
  },
  reset() {
    if (!confirm(t('resetConfirm'))) return;
    this.go('landing');
    this.store(null);
  },
  async resume() {
    this.busy = true;
    this.notice = t('restoring');
    try {
      const data = await restore(db, saved, t);
      this.questionLanguage = data.language;
      this.startMatch(data);
    } catch (error) {
      this.notice = t('resumeFailed', { error: error.message });
    } finally { this.busy = false; }
  },
  async toggleFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (this.focusMode) this.focusMode = false;
    else {
      try { await document.documentElement.requestFullscreen(); }
      catch { this.focusMode = true; }
    }
  },
}));
Alpine.start();
