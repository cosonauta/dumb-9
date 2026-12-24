import { cardKey, pack } from '../catalog.mjs';
import { renderBoard } from '../wheel.mjs';
import { catalogPicker, tags } from './catalogs.mjs';

export function library(db, t) {
  // Keep the import plan unproxied: IndexedDB uses structured cloning.
  let plan, revision = 0;
  let previousQuery = '';
  return {
    ...catalogPicker(db, false),
    catalog: null, pool: [], previewKey: '', status: '', preview: '', ready: false, copies: false,
    browsingLanguage: '', offset: 0, pageSize: 12,
    init() {
      this.browsingLanguage = this.questionLanguage;
      this.indexCatalogs();
    },
    filter(tag) {
      this.browsingLanguage = tag;
      this.offset = 0;
      this.update(null, tag);
    },
    filterMatches() {
      // Update the slice and its offset in the same reactive pass.
      if (previousQuery !== this.query) this.offset = 0;
      previousQuery = this.query;
      this.matches = this.search(this.query);
    },
    get results() { return this.matches.slice(this.offset, this.offset + this.pageSize); },
    get range() {
      return t('range', { start: this.offset + 1, end: this.offset + this.results.length, n: this.matches.length });
    },
    move(delta) {
      this.offset += delta * this.pageSize;
      this.$nextTick(() => {
        this.$refs.grid.querySelector('button')?.focus();
        this.$refs.grid.scrollIntoView({ block: 'start' });
      });
    },
    backToCatalogs() {
      this.update(null, this.browsingLanguage);
      window.scrollTo(0, 0);
    },
    get title() { return db.name(this.catalog, this.questionLanguage); },
    get external() { return !!db.entries.get(this.catalog)?.source; },
    get editions() { return tags(this.counts.get(this.catalog)); },
    get needsLoad() { return db.needsLoad(this.catalog, this.questionLanguage); },
    cardKey,
    cardLabel(q) { return `${t(q.metadata.type)} · ${q.prompt}`; },
    board(node) {
      if (this.previewKey) renderBoard(node, db.records.get(this.previewKey).card, { layout: this.listMode ? 'grid' : 'wheel', t });
    },
    update(id, tag) {
      revision++;
      this.catalog = id;
      this.questionLanguage = tag;
      this.previewKey = this.status = this.preview = '';
      this.copies = this.ready = false;
      if (this.$refs.file) this.$refs.file.value = '';
      this.counts = db.counts();
      this.pool = id ? db.cards(id).filter(q => q.metadata.language === tag) : [];
      this.indexCatalogs();
    },
    async selectCatalog(id, tag) {
      this.busy = true;
      this.notice = t('loading', { name: db.name(id, tag) });
      try {
        await db.load(id, tag);
        this.update(id, tag);
        this.notice = '';
        window.scrollTo(0, 0);
      } catch (error) {
        this.notice = t('loadFailed', { error: error.message });
      } finally { this.busy = false; }
    },
    download() {
      const entry = db.entries.get(this.catalog);
      const data = pack(entry?.languages[this.questionLanguage]?.name ?? this.title, this.pool);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      link.download = `${entry?.slug ?? this.catalog}.${this.questionLanguage}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    },
    async check() {
      const rev = ++revision;
      this.preview = '';
      this.ready = false;
      const upload = this.$refs.file.files[0];
      if (!upload) return;
      try {
        if (upload.size > 5 * 1024 * 1024) throw Error(t('maxFile'));
        const data = await upload.text();
        if (rev !== revision) return;
        const result = await db.preview(this.catalog, JSON.parse(data), this.copies);
        if (rev !== revision) return;
        plan = result;
        const updates = plan.filter(p => p.previous).length;
        this.preview = t('changes', { n: plan.length - updates, updates });
        this.ready = true;
      } catch (error) {
        if (rev === revision) this.preview = t('importFailed', { error: error.message });
      }
    },
    async saveImport() {
      this.busy = true;
      this.status = t('saving');
      try {
        await db.save(plan);
        const tag = db.counts().get(this.catalog)?.[this.questionLanguage] ? this.questionLanguage : plan[0].card.metadata.language;
        this.update(this.catalog, tag);
        this.status = t('imported', { n: plan.length, updates: plan.filter(p => p.previous).length });
      } catch (error) {
        this.status = t('importFailed', { error: error.message });
      } finally { this.busy = false; }
    },
  };
}

export function repositories(db, t) {
  return {
    url: '', status: '', repos: [...db.sources.values()],
    origin(url) { return new URL(url).origin; },
    async change(action, url) {
      const repo = db.sources.get(url);
      if (action === 'remove' && !confirm(t('removeConfirm', { name: repo.name }))) return;
      this.busy = true;
      this.status = t('updating');
      try {
        if (action === 'add') await db.addSource(this.url);
        else if (action === 'refresh') await db.refreshSource(url);
        else if (action === 'remove') await db.replaceSource(url, null);
        else await db.replaceSource(url, { ...repo, enabled: !repo.enabled }, false);
        this.repos = [...db.sources.values()];
        this.url = '';
        this.status = t(`repo_${action}`);
      } catch (error) {
        this.status = t('repoFailed', { error: error.message });
      } finally {
        this.busy = false;
        this.$nextTick(() => this.$refs.status?.scrollIntoView({ block: 'nearest' }));
      }
    },
  };
}
