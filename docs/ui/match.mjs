import { cardKey } from '../catalog.mjs';
import { start, play, pass, nextRound, skipCard } from '../game.mjs';
import { renderBoard, describe } from '../wheel.mjs';
import { catalogTitle, imageURL } from './catalogs.mjs';

const scoreSymbols = {
  active: 'M12 3 2 21h20L12 3Zm0 7v4m0 3v.2',
  passed: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  out: 'M6 6l12 12M6 18 18 6',
  scored: 'M4 12l5 5L20 6',
};

const cards = (db, ids, language) => db.cards(...ids).filter(q => q.metadata.language === language);

export async function restore(db, snapshot, t) {
  const saved = db.restoreKeys(snapshot);
  const { catalogs, language } = saved;
  if (catalogs.some(id => !db.catalogs.has(id))) throw Error(t('missingCatalog'));
  await Promise.all(catalogs.map(id => db.load(id, language)));
  const byId = new Map(cards(db, catalogs, language).map(q => [cardKey(q), q]));
  if (!byId.has(cardKey(saved.card))) throw Error(t('missingCard'));
  return { ...saved, deck: saved.remaining.map(id => byId.get(id)).filter(Boolean) };
}

export function match(db, t, session) {
  const { catalogs, language } = session;
  let deck = session.deck ?? [];
  const describeValue = value => describe(value, language);
  return {
    game: session.game, card: session.card, index: session.index ?? null,
    lastAction: session.lastAction ?? session.last ?? '',
    describeValue, imageURL, scoreSymbols,
    answerMode: session.answerMode, truthRule: session.truthRule,
    focused: false,
    init() {
      this.$watch('preferences.revealRemaining', () => {
        if (!this.playing && this.item) this.select(this.index);
      });
      if (this.card) this.select(this.index);
      else this.draw();
    },
    draw() {
      if (!deck.length) {
        deck = cards(db, catalogs, language);
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        // Avoid a repeat across shuffles without always putting that card last.
        const top = deck.length - 1;
        if (top > 0 && this.card && cardKey(deck[top]) === cardKey(this.card)) {
          const i = Math.floor(Math.random() * top);
          [deck[top], deck[i]] = [deck[i], deck[top]];
        }
      }
      this.card = deck.pop();
      // Keep scoring consistent for the entire card, including a resumed turn.
      this.answerMode = this.preferences.answerMode;
      this.truthRule = this.preferences.truthRule;
      this.$root.querySelector('.tiles')?.scrollTo(0, 0);
      this.lastAction = '';
      this.select(null);
      window.scrollTo(0, 0);
    },
    get source() { return db.records.get(cardKey(this.card)).catalog; },
    get caption() {
      return t('roundInfo', { name: catalogTitle(db, this.source, language), round: this.game.round, n: this.game.target });
    },
    get left() { return this.playing ? t('left', { n: 10 - this.game.picks.length }) : ''; },
    get playing() { return this.game.phase === 'playing'; },
    get current() { return this.game.players[this.game.turn]; },
    get last() {
      // Older saves only have the already formatted message.
      if (typeof this.lastAction === 'string') return this.lastAction;
      const { name, n, index, correct } = this.lastAction;
      if (index === undefined) return t('passResult', { name, n });
      const item = this.card.items[index];
      const outcome = correct ? '+1' : t('lost', { n });
      return `${name} · ${item.label ?? describeValue(item.clue)}: ${describeValue(item.answer)} · ${outcome}`;
    },
    get item() { return this.card.items[this.index]; },
    get pending() { return this.playing && !!this.item && !this.game.picks.some(p => p.index === this.index); },
    get type() { return this.card.metadata.type; },
    get mode() {
      if (this.type === 'truth' && this.truthRule === 'true') return 'true';
      return ['truth', 'choice'].includes(this.type) ? this.answerMode : 'spoken';
    },
    get guessing() { return this.pending && this.mode === 'screen'; },
    get choices() { return this.type === 'truth' ? [true, false] : this.card.choices; },
    get hint() {
      if (!this.playing) return t(this.preferences.revealRemaining || this.game.picks.length ? 'review' : 'final');
      if (this.card.metadata.questionType === 'image') return t('photoHint');
      if (this.mode === 'true') return t('hintTrue');
      if (this.mode === 'screen') return t('hintScreen');
      if (this.type === 'choice') return t('hintChoice');
      return t(this.type === 'truth' ? 'hintTruth' : 'hintSpoken');
    },
    get heading() {
      if (this.playing) return t('turn', { name: this.current.name });
      if (!this.finished) return t('roundComplete');
      const high = Math.max(...this.game.players.map(p => p.score));
      const leaders = this.game.players.filter(p => p.score === high);
      return t(leaders.length === 1 ? 'wins' : 'tie', { name: leaders.map(p => p.name).join(' & ') });
    },
    status(p) {
      if (!this.playing) return t('scored', { n: p.held });
      return t(p.status, { n: p.held });
    },
    board(node) {
      renderBoard(node, this.card, {
        layout: this.preferences.layout, game: this.game, pending: this.pending ? this.index : null, mode: this.mode,
        revealRemaining: this.preferences.revealRemaining, caption: this.caption, left: this.left, t,
        choose: (i, immediate) => immediate ? this.score(i, this.card.items[i].answer) : this.select(i),
      });
    },
    select(index) {
      if (!this.playing && !this.preferences.revealRemaining && !this.game.picks.some(p => p.index === index)) index = null;
      const { questionType, answerType } = this.card.metadata;
      this.focused = index !== null && (matchMedia('(max-width: 800px)').matches ||
        questionType === 'image' || answerType === 'image');
      this.index = index;
      this.finished = this.game.phase === 'finished';
      this.save();
      if (this.item) this.$nextTick(() => this.showAnswer());
    },
    showAnswer() {
      const dialog = this.$root.querySelector('dialog');
      if (!dialog) return;
      if (this.focused) dialog.showModal();
      else {
        dialog.show();
        if (this.pending) {
          dialog.querySelector('button')?.focus({ preventScroll: true });
          dialog.querySelector('.guess')?.scrollIntoView({ block: 'nearest' });
        }
      }
    },
    save() {
      this.store(this.finished ? null : {
        game: this.game, card: this.card, index: this.index, last: this.last, lastAction: this.lastAction,
        language, answerMode: this.answerMode, truthRule: this.truthRule,
        catalogs, prefixes: db.prefixes(catalogs), remaining: deck.map(cardKey),
      });
    },
    score(i, correct) {
      this.lastAction = { name: this.current.name, n: this.current.held, index: i, correct };
      this.game = play(this.game, i, correct);
      this.select(null);
    },
    get canSkip() {
      return this.playing && !this.pending && (deck.length > 0 || cards(db, catalogs, language).length > 1);
    },
    skipCard() {
      if ((this.game.picks.length || this.game.players.some(p => p.status !== 'active')) &&
          !confirm(t('skipConfirm'))) return;
      this.game = skipCard(this.game);
      this.draw();
    },
    passTurn() {
      this.lastAction = { name: this.current.name, n: this.current.held };
      this.game = pass(this.game);
      this.select(null);
    },
    advance() {
      this.game = nextRound(this.game);
      this.draw();
    },
    playAgain() {
      if (!this.finished) return;
      this.game = start(this.game.players.map(p => p.name), this.game.target);
      deck = [];
      this.draw();
    },
  };
}
