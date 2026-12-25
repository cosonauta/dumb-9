import { start } from '../game.mjs';
import { catalogPicker, catalogTitle } from './catalogs.mjs';

const rosterKey = 'dumb-9.roster.v1';

function lastRoster() {
  try {
    const names = JSON.parse(localStorage.getItem(rosterKey));
    if (Array.isArray(names) && names.length >= 2 && names.length <= 4 &&
        names.every(name => typeof name === 'string' && name.length <= 28)) return names;
  } catch { /* Storage is optional. */ }
  return null;
}

export function wizard(db, t) {
  return {
    ...catalogPicker(db, true),
    steps: ['language', 'catalogs', 'gameSetup'],
    step: 0, mix: [], names: ['', ''], target: 30,
    previousNames: lastRoster(), randomStarter: false,
    init() {
      if (this.initialCatalog) {
        this.mix.push(this.initialCatalog);
        this.step = 2;
      }
      this.indexCatalogs();
    },
    setup(step) {
      this.step = step;
      this.query = '';
      window.scrollTo(0, 0);
    },
    chooseLanguage(tag) {
      if (this.questionLanguage === tag) return;
      this.questionLanguage = tag;
      this.mix = this.mix.filter(id => this.counts.get(id)?.[tag]);
      this.indexCatalogs();
    },
    toggle(id) {
      if (this.mix.includes(id)) this.mix.splice(this.mix.indexOf(id), 1);
      else this.mix.push(id);
    },
    get selectionTitle() { return this.mix.map(id => catalogTitle(db, id, this.questionLanguage)).join(', '); },
    get total() { return this.mix.reduce((sum, id) => sum + this.counts.get(id)[this.questionLanguage], 0); },
    playerAction(action, i) {
      const name = this.names[i].trim();
      return t(action, { n: i + 1 }) + (name ? `: ${name}` : '');
    },
    focusPlayer(i, selector = 'input') {
      this.$nextTick(() => this.$root.querySelectorAll('.player')[i]?.querySelector(selector)?.focus());
    },
    addPlayer() {
      if (this.names.length >= 4) return;
      this.names.push('');
      this.focusPlayer(this.names.length - 1);
    },
    removePlayer(i) {
      if (this.names.length <= 2) return;
      this.names.splice(i, 1);
      this.focusPlayer(Math.min(i, this.names.length - 1));
    },
    movePlayer(i, delta) {
      const to = i + delta;
      if (to < 0 || to >= this.names.length) return;
      [this.names[i], this.names[to]] = [this.names[to], this.names[i]];
      if (to === 0 || to === this.names.length - 1) this.focusPlayer(to);
      else this.focusPlayer(to, delta < 0 ? '.move-up' : '.move-down');
    },
    reusePlayers() {
      this.names = [...this.previousNames];
      this.focusPlayer(0);
    },
    async begin() {
      if (this.savedRound && !confirm(t('replace'))) return;
      this.busy = true;
      this.notice = t('loadingQuestions');
      try {
        const catalogs = [...this.mix], language = this.questionLanguage;
        await Promise.all(catalogs.map(id => db.load(id, language)));
        if (!db.cards(...catalogs).some(q => q.metadata.language === language)) throw Error(t('noQuestions'));
        // Keep the entered seating order and localize blank names afresh on reuse.
        const names = this.names.map(name => name.trim());
        const players = names.map((name, i) => name || t('player', { n: i + 1 }));
        const first = this.randomStarter ? Math.floor(Math.random() * players.length) : 0;
        const game = start([...players.slice(first), ...players.slice(0, first)], this.target);
        this.startMatch({ game, catalogs, language });
        try { localStorage.setItem(rosterKey, JSON.stringify(names)); } catch { /* Storage is optional. */ }
      } catch (error) {
        this.notice = t('beginFailed', { error: error.message });
      } finally { this.busy = false; }
    },
  };
}
