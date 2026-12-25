import { start } from '../game.mjs';
import { catalogPicker, catalogTitle } from './catalogs.mjs';

export function wizard(db, t) {
  return {
    ...catalogPicker(db, true),
    steps: ['language', 'catalogs', 'gameSetup'],
    step: 0, mix: [], names: ['', ''], target: 30,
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
    get players() { return this.names.map((name, i) => name.trim() || t('player', { n: i + 1 })); },
    addPlayer() {
      this.names.push('');
      this.$nextTick(() => this.$root.querySelector('.player:last-of-type input')?.focus());
    },
    async begin() {
      if (this.savedRound && !confirm(t('replace'))) return;
      this.busy = true;
      this.notice = t('loadingQuestions');
      try {
        const catalogs = [...this.mix], language = this.questionLanguage;
        await Promise.all(catalogs.map(id => db.load(id, language)));
        if (!db.cards(...catalogs).some(q => q.metadata.language === language)) throw Error(t('noQuestions'));
        this.startMatch({
          game: start(this.players, this.target), catalogs, language,
        });
      } catch (error) {
        this.notice = t('beginFailed', { error: error.message });
      } finally { this.busy = false; }
    },
  };
}
