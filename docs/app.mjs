import { cardKey, Library, pack, types, validate } from './catalog.mjs';
import { openStorage } from './storage.mjs';
import { rasterURL } from './raster.mjs';
import { start, play, pass, skipCard, nextRound } from './game.mjs';

const $ = selector => document.querySelector(selector);
const main = $('main');
const landing = $('#landing');
const db = new Library();
const languageNames = new Intl.DisplayNames('en', { type: 'language' });
let catalog = null, language = 'en', target = 30;
let browsing;
let answerMode, truthRule, revealRemaining;
const mix = new Set();
let firstCard = '';
let names, game, card, deck = [], last = '';
const mobile = window.matchMedia('(max-width: 800px)');
let layout = 'auto';
let previewList = mobile.matches;
const saveKey = 'dumb-9.game.v1';
let savedGame, saveFailed = false;

function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}
function button(label, action, cls = '') {
  const node = el('button', cls, label);
  node.type = 'button';
  node.onclick = action;
  return node;
}
function select(options, current, action) {
  const field = el('select', '');
  for (const [value, label] of options) field.add(new Option(label, value));
  field.value = current;
  field.onchange = () => action(field.value);
  return field;
}
const field = (label, node) => el('label', 'field', el('span', 'caption', label), node);
const eyebrow = label => el('div', 'caption', label);
const panel = (...children) => el('section', 'panel', ...children);
const row = (...children) => el('div', 'row', ...children);
const cards = () => db.cards(...mix).filter(q => q.metadata.language === language);
const source = q => db.records.get(cardKey(q)).catalog;
function scoring(type) {
  if (type === 'truth' && truthRule === 'true') return 'true';
  return type === 'truth' || type === 'choice' ? answerMode : 'spoken';
}
function hint(type) {
  if (scoring(type) === 'true') return 'Tap only true options. Each tap counts as yes. Pass if none remain.';
  if (scoring(type) === 'screen') return 'Tap an option, then choose your answer on screen.';
  if (type === 'choice') return 'Say one of the listed choices, then tap a cap.';
  if (type !== 'truth') return 'Say your answer, then tap a cap.';
  return 'Say yes or no, then tap a cap.';
}
function describe(value) {
  if (typeof value === 'boolean') return value ? (language.split('-')[0] === 'es' ? 'Sí' : 'Yes') : 'No';
  return String(value.alt ?? value);
}

function face(value, expanded = false) {
  if (typeof value !== 'object') return describe(value);
  const image = el('img', 'illustration');
  image.alt = value.alt;
  if (value.svg) image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value.svg)}`;
  else {
    image.classList.add('raster');
    image.src = rasterURL(value);
  }
  return expanded ? el('span', 'illustrated', image, value.alt) : image;
}

function optionFace(item) {
  return typeof item.clue === 'boolean' ? `${item.label}: ${describe(item.clue)}` : face(item.clue);
}

function marker(item, index, revealed, type) {
  if (!revealed) return el('span', 'cap', String(index + 1).padStart(2, '0'));
  const { answer } = item;
  const value = describe(answer);
  const cap = el('span', 'cap exposed');
  if (typeof answer === 'boolean') {
    cap.classList.add(answer ? 'yes' : 'no');
    cap.append(answer ? '✓' : '✕');
  } else if (type === 'color' && typeof answer === 'object') {
    cap.classList.add('word', 'swatch');
    cap.append(face(answer), el('span', 'fit', value));
  } else if (typeof answer === 'object') {
    cap.append(face(answer));
  } else {
    if (value.length > 3) cap.classList.add('word');
    cap.append(el('span', 'fit', value));
  }
  return cap;
}

// Each spot has a fixed safe rectangle inside the ring. Fit the actual font
// and line breaks rather than estimating width from the character count.
function fitWheel(wheel) {
  const texts = [...wheel.querySelectorAll('.fit')];
  for (const text of texts) {
    text.style.fontSize = '';
    text.style.overflowWrap = '';
  }
  const wrapAt = wheel.clientWidth * 0.017;
  const boxes = texts.map(text => {
    const box = text.parentElement;
    const cap = box.classList.contains('cap');
    const lines = box.classList.contains('clue') ? 5 : cap ? 4 : Infinity;
    // Keep the text block inside the round cap, including its corners.
    const height = box.getBoundingClientRect().height * (cap ? .64 : 1)
      - (box.classList.contains('swatch') ? wheel.clientWidth * .03 + 2 : 0);
    return { text, lines, height, size: parseFloat(getComputedStyle(text).fontSize) };
  });
  let pending = boxes;
  while (pending.length) {
    pending = pending.filter(({ text, lines, height, size }) =>
      size > 1 && (text.scrollWidth > text.clientWidth ||
        text.getBoundingClientRect().height > Math.min(height, size * 1.1 * lines) + 0.1));
    for (const b of pending) {
      b.size *= 0.94;
      if (b.size <= wrapAt) b.text.style.overflowWrap = 'anywhere';
      b.text.style.fontSize = `${b.size}px`;
    }
  }
}

const wheelSize = new ResizeObserver(entries => {
  for (const { target } of entries) if (target.isConnected) fitWheel(target);
});

// Measure wrapped text at the grid's actual width, before restoring scroll.
function fitTiles(tiles) {
  tiles.classList.remove('rows');
  if (!mobile.matches) return;
  const line = parseFloat(getComputedStyle(tiles).lineHeight);
  const long = [...tiles.querySelectorAll('.clue .fit')].some(text =>
    text.getBoundingClientRect().height > line * 3);
  tiles.classList.toggle('rows', long);
}
window.addEventListener('resize', () => {
  const tiles = document.querySelector('.playing .tiles');
  if (tiles && layout === 'auto') {
    const scroll = tiles.scrollTop;
    fitTiles(tiles);
    tiles.scrollTop = scroll;
  }
});

function board(q, preview = false, pending = null) {
  wheelSize.disconnect();
  const listMode = preview ? previewList : layout !== 'wheel';
  const surface = el('section', listMode ? 'tiles' : 'wheel');
  surface.dataset.type = q.metadata.type;
  surface.lang = q.metadata.language;
  const content = el('div', 'fit', el('h2', '', q.prompt));
  if (q.metadata.type === 'choice') content.append(el('p', 'choices', q.choices.join(' · ')));
  const center = el('div', 'center', content);
  if (preview || !listMode) surface.append(center);
  q.items.forEach((item, index) => {
    const pick = !preview && game.picks.find(p => p.index === index);
    const revealed = !preview && (Boolean(pick) || (game.phase !== 'playing' && revealRemaining) ||
      (pending === index && scoring(q.metadata.type) === 'spoken'));
    const option = optionFace(item);
    const clue = el('span', 'clue', typeof option === 'string' ? el('span', 'fit', option) : option);
    const photo = q.metadata.questionType === 'image';
    const slot = el(preview && !photo ? 'div' : 'button', `slot ${pick ? (pick.correct ? 'hit' : 'miss') : ''}`,
      marker(item, index, revealed && !listMode, q.metadata.type), clue);
    if (listMode && revealed) {
      slot.append(marker(item, index, true, q.metadata.type));
    } else if (!listMode) {
      const angle = index * Math.PI / 5;
      slot.style.setProperty('--x', Math.sin(angle));
      slot.style.setProperty('--y', -Math.cos(angle));
    }
    if (preview && photo) slot.onclick = () => inspect(q, index);
    if (!preview) {
      slot.setAttribute('aria-label', `${index + 1}. ${typeof option === 'string' ? option : describe(item.clue)}${revealed ? `: ${describe(item.answer)}` : ''}`);
      if (pending === index) slot.classList.add('pending');
      const choose = () => {
        if (!revealed && scoring(q.metadata.type) === 'true') score(index, item.answer);
        else renderGame(index);
      };
      if (game.phase !== 'playing' && !revealed) slot.disabled = true;
      else slot.onclick = photo && !revealed ? () => inspect(q, index, choose) : choose;
    }
    surface.append(slot);
  });
  const wrap = el('div', preview ? 'board preview-board' : 'board', surface);
  if (!listMode) wheelSize.observe(surface);
  wrap.inert = pending !== null;
  if (preview) {
    wrap.append(button(listMode ? 'Wheel view' : 'List view', () => {
      previewList = !previewList;
      wrap.replaceWith(board(q, true));
    }, 'link'));
  } else if (listMode) {
    center.lang = q.metadata.language;
    center.dataset.type = q.metadata.type;
    wrap.prepend(center);
    if (layout === 'rows') surface.classList.add('rows');
  }
  return wrap;
}

const tags = counts => Object.keys(counts ?? {}).filter(tag => counts[tag] > 0);
const languageOptions = langs => langs.map(tag => [tag, languageNames.of(tag)]);

async function selectCatalog(id, tag = language) {
  document.body.inert = true;
  const notice = $('#notice');
  notice.textContent = `Loading ${db.name(id, tag)}…`;
  try {
    await db.load(id, tag);
    catalog = id;
    language = tag;
    notice.textContent = '';
  } catch (error) {
    notice.textContent = `${error.message} Select a catalog to retry.`;
  } finally {
    document.body.inert = false;
  }
  library();
  window.scrollTo(0, 0);
}

function screen(mode) {
  document.body.className = mode;
  syncFullscreen();
  if (mode !== 'playing') {
    game = null;
    $('#paused').close();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  window.scrollTo(0, 0);
}

function home() {
  screen('landing');
  $('#notice').textContent = '';
  updateResume();
  main.replaceChildren(landing);
}

function updateResume() {
  const resume = landing.querySelector('#resume');
  resume.hidden = !savedGame;
  if (savedGame) resume.textContent = `Resume game · Round ${savedGame.game.round} →`;
  landing.querySelector('#new').className = savedGame ? '' : 'primary';
}

function storeProgress(snapshot) {
  savedGame = snapshot;
  try {
    if (snapshot) localStorage.setItem(saveKey, JSON.stringify(snapshot));
    else localStorage.removeItem(saveKey);
    if (saveFailed) $('#notice').textContent = '';
    saveFailed = false;
  } catch {
    saveFailed = true;
    $('#notice').textContent = 'Browser storage unavailable. Progress changes only last in this tab.';
  }
}

function saveProgress(index) {
  if (game.phase === 'finished') return storeProgress(null);
  // Freeze the current question in case a catalog is edited between turns.
  storeProgress({
    game, card, index, last, language, answerMode, truthRule, revealRemaining, layout,
    catalogs: [...mix], prefixes: db.prefixes(mix), remaining: deck.map(cardKey),
  });
}

async function resumeGame() {
  document.body.inert = true;
  $('#notice').textContent = 'Restoring game…';
  try {
    const saved = db.restoreKeys(savedGame);
    if (saved.catalogs.some(id => !db.catalogs.has(id)))
      throw Error('A saved catalog is missing. Enable or re-add its catalog repository first.');
    await Promise.all(saved.catalogs.map(id => db.load(id, saved.language)));
    const available = db.cards(...saved.catalogs).filter(q => q.metadata.language === saved.language);
    const byId = new Map(available.map(q => [cardKey(q), q]));
    if (!byId.has(cardKey(saved.card))) throw Error('The saved question is no longer in its catalog.');
    deck = saved.remaining.map(id => byId.get(id)).filter(Boolean);
    mix.clear();
    for (const id of saved.catalogs) mix.add(id);
    ({ game, card, last, language, answerMode, truthRule, revealRemaining = false } = saved);
    layout = saved.layout ?? (saved.listMode === false ? 'wheel' : 'auto');
    $('#notice').textContent = '';
    screen('playing');
    renderGame(saved.index);
  } catch (error) {
    $('#notice').textContent = `${error.message} Retry Resume game or start a new game.`;
  } finally {
    document.body.inert = false;
  }
}

function newGame(fromLibrary = false, opener = '') {
  screen('wizard');
  $('#notice').textContent = '';
  names = ['', ''];
  target = 30;
  answerMode = 'spoken';
  truthRule = 'both';
  revealRemaining = false;
  firstCard = opener;
  layout = 'auto';
  mix.clear();
  if (fromLibrary) mix.add(catalog);
  else language = preferredLanguage();
  setup(fromLibrary ? 2 : 0);
}

const players = () => names.map((name, i) => name.trim() || `Player ${i + 1}`);
const questions = n => `${n} question${n === 1 ? '' : 's'}`;

function radioGroup(title, name, options, current, onChange) {
  const group = el('fieldset', 'radio-group', el('legend', 'caption', title));
  const choices = row();
  for (const [value, label] of options) {
    const input = el('input', '');
    input.type = 'radio';
    input.name = name;
    input.value = value;
    input.checked = value === current;
    input.onchange = () => onChange(value);
    choices.append(el('label', '', input, label));
  }
  group.append(choices);
  return group;
}

function setup(step) {
  const steps = el('div', 'steps');
  ['Language', 'Catalogs', 'Players', 'Options', 'Summary'].forEach((label, i) => {
    const item = button(i < step ? '✓' : i + 1, () => setup(i));
    item.append(el('span', '', ` ${label}`));
    item.setAttribute('aria-label', `${i + 1}. ${label}`);
    item.disabled = i >= step;
    if (i === step) item.setAttribute('aria-current', 'step');
    steps.append(item);
  });
  const body = panel();
  const next = button(['Catalogs →', 'Players →', 'Options →', 'Summary →', 'Start game →'][step],
    step === 4 ? begin : () => setup(step + 1), 'primary');
  const footer = el('footer', '', button(step ? '← Back' : 'Cancel', step ? () => setup(step - 1) : home, 'secondary'), next);
  if (!step) {
    pickLanguage(body);
  } else if (step === 1) {
    body.classList.add('picker');
    pickCatalogs(body, next, footer);
  } else if (step === 2) {
    editPlayers(body);
  } else if (step === 3) {
    const lengths = row();
    for (const n of [15, 30]) {
      const option = button(`${n} pts`, () => { target = n; setup(step); }, 'deck');
      option.append(el('small', '', n === 15 ? 'Quick game' : 'Standard game'));
      option.setAttribute('aria-pressed', n === target);
      lengths.append(option);
    }
    const reveal = el('input', '');
    reveal.type = 'checkbox';
    reveal.setAttribute('role', 'switch');
    reveal.checked = revealRemaining;
    reveal.onchange = () => { revealRemaining = reveal.checked; };
    body.append(el('h1', '', 'Game options'), eyebrow('Points to win'), lengths,
      radioGroup('Choice and true/false answers', 'answerMode',
        [['spoken', 'Say it aloud'], ['screen', 'Choose on screen']], answerMode, value => { answerMode = value; }),
      el('p', 'option-note', 'Say answers aloud and mark them yourself, or choose on screen for automatic scoring.'),
      radioGroup('True/false rule', 'truthRule',
        [['both', 'Yes or no'], ['true', 'True only']], truthRule, value => { truthRule = value; }),
      el('p', 'option-note', 'True only overrides the answer setting: tapping counts as yes and scores immediately.'),
      el('label', 'reveal-setting', 'Reveal remaining answers at the end of each round', reveal));
  } else {
    const counts = db.counts();
    const total = [...mix].reduce((sum, id) => sum + counts.get(id)[language], 0);
    const summary = (label, value, editStep) => {
      const edit = button('Edit', () => setup(editStep), 'link');
      edit.setAttribute('aria-label', `Edit ${label}`);
      body.append(row(el('div', 'summary-item', eyebrow(label), el('b', '', value)), edit));
    };
    body.append(el('h1', '', 'Game summary'));
    summary('Language', languageNames.of(language), 0);
    summary(`Catalogs · ${questions(total)}`, [...mix].map(id => catalogTitle(id, language)).join(' + '), 1);
    if (firstCard) body.append(el('p', '', `First card: ${db.records.get(firstCard).card.prompt}`));
    summary('Turn order', players().join(' → '), 2);
    summary('Game options', `${target} points · ${answerMode === 'spoken' ? 'Say it aloud' : 'Choose on screen'} · ${truthRule === 'true' ? 'True only' : 'Yes or no'} · ${revealRemaining ? 'Reveal remaining answers' : 'Keep unplayed answers hidden'}`, 3);
  }
  main.replaceChildren(steps, body, footer);
  window.scrollTo(0, 0);
}

function pickLanguage(body) {
  const counts = db.counts();
  const langs = [...new Set([...counts.values()].flatMap(tags))].sort();
  body.append(el('h1', '', 'Choose a question language'));
  for (const tag of langs) {
    const name = new Intl.DisplayNames(tag, { type: 'language' }).of(tag);
    const option = button(name, () => {
      if (language === tag) return;
      language = tag;
      firstCard = '';
      for (const id of mix) if (!counts.get(id)?.[tag]) mix.delete(id);
      body.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', false);
      option.setAttribute('aria-pressed', true);
    }, 'deck language');
    option.lang = tag;
    option.setAttribute('aria-pressed', language === tag);
    body.append(option);
  }
}

function catalogTitle(id, tag) {
  const entry = db.entries.get(id);
  const name = entry?.languages[tag]?.name;
  if (!name || !entry.source) return db.name(id, tag);
  const repo = entry.source.name;
  return name === repo || name.startsWith(`${repo} · `) ? name : `${name} · ${repo}`;
}

function catalogLabel(id, tag) {
  const { icon, tags } = db.details(id, tag);
  const label = el('span', 'catalog-label', catalogTitle(id, tag));
  if (icon) label.prepend(face(icon));
  if (tags.length) label.append(el('small', '', tags.join(' · ')));
  return label;
}

function catalogPage(matches, grid, pagers) {
  const size = 12;
  const pages = Math.ceil(matches.length / size);
  browsing.page = Math.max(0, Math.min(browsing.page, pages - 1));
  const start = browsing.page * size;
  const end = Math.min(start + size, matches.length);
  function move(delta) {
    browsing.page += delta;
    catalogPage(matches, grid, pagers);
    grid.firstElementChild.focus();
    grid.scrollIntoView({ block: 'start' });
  }
  for (const pager of pagers) {
    pager.hidden = pages <= 1;
    if (pager.hidden) continue;
    const previous = button('← Previous', () => move(-1), 'link');
    const next = button('Next →', () => move(1), 'link');
    previous.disabled = !start;
    next.disabled = end === matches.length;
    pager.replaceChildren(previous, el('b', '', `${start + 1}–${end} of ${matches.length}`), next);
  }
  grid.replaceChildren(...matches.slice(start, end).map(entry => entry.option));
}

function catalogSearch(options, grid, pagers) {
  const search = el('input', '');
  if (pagers) search.value = browsing.query;
  search.type = 'search';
  search.placeholder = 'Search by catalog name or tag';
  search.setAttribute('aria-label', search.placeholder);
  const entries = options.map(({ id, tag, option }) => ({
    option, name: db.name(id, tag), tags: db.details(id, tag).tags,
  }));
  const index = import('./search.mjs').then(({ catalogSearchIndex }) => catalogSearchIndex(entries));
  search.oninput = async () => {
    const query = search.value.trim();
    if (pagers && browsing.query !== query) {
      browsing.query = query;
      browsing.page = 0;
    }
    const matches = query ? (await index)(query) : entries;
    if (query !== search.value.trim()) return;
    if (pagers) catalogPage(matches, grid, pagers);
    else grid.replaceChildren(...matches.map(entry => entry.option));
    if (!matches.length) grid.append('No matching catalogs');
  };
  search.oninput();
  return search;
}

function pickCatalogs(body, next, footer) {
  const counts = db.counts();
  const grid = el('div', 'decks');
  const total = el('b', 'total');
  total.setAttribute('role', 'status');
  footer.insertBefore(total, next);
  const clear = button('Clear', () => {
    mix.clear();
    firstCard = '';
    update();
  }, 'link');
  const options = db.available(language, counts).map(([id]) => {
    const { icon } = db.details(id, language);
    const label = el('span', '', catalogTitle(id, language), el('small', '', questions(counts.get(id)[language])));
    const option = button(label, () => toggle(id), 'deck');
    if (icon) option.prepend(face(icon));
    return { id, tag: language, option };
  });
  function toggle(id) {
    if (mix.has(id)) mix.delete(id);
    else mix.add(id);
    firstCard = '';
    update();
  }
  function update() {
    let sum = 0;
    for (const id of mix) sum += counts.get(id)[language];
    for (const { id, option } of options) option.setAttribute('aria-pressed', mix.has(id));
    total.replaceChildren(questions(sum), el('small', '', `${mix.size} catalog${mix.size === 1 ? '' : 's'}`));
    clear.disabled = !sum;
    next.disabled = !sum;
  }
  body.append(row(el('h1', '', 'Pick your mix'), eyebrow(languageNames.of(language)), clear),
    catalogSearch(options, grid), grid);
  update();
}

function editPlayers(body) {
  body.append(el('h1', '', 'Who’s playing?'), el('p', '', 'Add 2–4 players or teams in clockwise order. The first player starts.'));
  names.forEach((name, i) => {
    const input = el('input', '');
    input.placeholder = `Player ${i + 1}`;
    input.setAttribute('aria-label', input.placeholder);
    input.maxLength = 28;
    input.value = name;
    input.oninput = () => { names[i] = input.value; };
    const player = el('div', 'player', el('span', `dot p${i}`), input);
    if (names.length > 2) {
      const remove = button('×', () => { names.splice(i, 1); setup(2); });
      remove.setAttribute('aria-label', `Remove player ${i + 1}`);
      player.append(remove);
    }
    body.append(player);
  });
  if (names.length < 4) body.append(button('+ Add player or team', () => {
    names.push('');
    setup(2);
    $('.wizard .player:last-of-type input').focus();
  }, 'secondary'));
}

function draw() {
  if (!deck.length) {
    deck = cards();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck.length > 1 && card && cardKey(deck.at(-1)) === cardKey(card)) deck.unshift(deck.pop());
    if (!card && firstCard) {
      const index = deck.findIndex(q => cardKey(q) === firstCard);
      if (index >= 0) deck.push(...deck.splice(index, 1));
    }
  }
  card = deck.pop();
  last = '';
  main.querySelector('.tiles')?.scrollTo(0, 0);
  renderGame();
  window.scrollTo(0, 0);
}
async function begin() {
  if (savedGame && !confirm('Replace the saved game and its scores with this new game?')) return;
  const notice = $('#notice');
  notice.textContent = 'Loading questions…';
  document.body.inert = true;
  try {
    await Promise.all([...mix].map(id => db.load(id, language)));
    if (!cards().length) throw Error('No questions available.');
  } catch (error) {
    notice.textContent = `${error.message} Start again to retry.`;
    return;
  } finally {
    document.body.inert = false;
  }
  notice.textContent = '';
  screen('playing');
  game = start(players(), target);
  card = null;
  deck = [];
  draw();
}

function score(index, correct) {
  const item = card.items[index];
  const player = game.players[game.turn];
  last = `${player.name} · ${item.label ?? describe(item.clue)}: ${describe(item.answer)} · ${correct ? '+1' : `Out (lost ${player.held})`}`;
  game = play(game, index, correct);
  renderGame();
}

// Inspection is transient: only an explicit commitment enters the saved turn.
function inspect(q, index, choose) {
  const prompt = el('h2', '', q.prompt);
  prompt.id = 'inspect-question';
  const question = el('div', 'active-question', prompt, optionFace(q.items[index]));
  question.lang = q.metadata.language;
  if (q.choices) question.append(el('div', 'choices', q.choices.join(' · ')));
  const actions = row(button('Back', () => dialog.close(), 'secondary'));
  const dialog = el('dialog', 'question-screen inspect', eyebrow(`${index + 1} / 10`),
    el('div', 'answer', question, actions));
  dialog.setAttribute('aria-labelledby', prompt.id);
  if (choose) {
    const mode = scoring(q.metadata.type);
    const label = mode === 'true' ? 'Answer yes' : mode === 'screen' ? 'Choose answer' : 'Reveal';
    actions.append(button(label, () => {
      dialog.close();
      choose();
    }, 'primary'));
  }
  dialog.onclose = () => dialog.remove();
  main.append(dialog);
  dialog.showModal();
}

function answerPanel(index, pending, focused) {
  const item = card.items[index];
  const answer = el('div', 'answer');
  if (focused) {
    const prompt = el('h2', '', card.prompt);
    prompt.id = 'active-question';
    const question = el('div', 'active-question', prompt, marker(item, index, false, card.metadata.type),
      el('strong', '', optionFace(item)));
    if (card.metadata.type === 'choice' && scoring(card.metadata.type) === 'spoken')
      prompt.after(el('div', 'choices', card.choices.join(' · ')));
    question.lang = card.metadata.language;
    answer.append(question);
  } else {
    answer.append(el('p', '', `${index + 1}. ${item.label ?? describe(item.clue)}`));
  }
  if (pending && scoring(card.metadata.type) === 'screen') {
    answer.classList.add('guess');
    const choices = card.metadata.type === 'truth' ? [true, false] : card.choices;
    for (const choice of choices) {
      answer.append(button(describe(choice), () => score(index, choice === item.answer), 'secondary'));
    }
    answer.append(button('Cancel', () => renderGame(), 'link'));
    return answer;
  }
  answer.append(el('h2', '', face(item.answer, true)));
  if (pending) answer.append(row(button('Incorrect', () => score(index, false), 'secondary'),
    button('Correct', () => score(index, true), 'primary')));
  else if (focused) answer.append(button('Back', () => renderGame(), 'secondary'));
  return answer;
}

const scoreSymbols = {
  active: 'M12 3 2 21h20L12 3Zm0 7v4m0 3v.2',
  passed: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  out: 'M6 6l12 12M6 18 18 6',
  scored: 'M4 12l5 5L20 6',
};
function scoreIcon(status) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', scoreSymbols[status]);
  svg.append(path);
  return svg;
}
function scoreBadge(player, playing) {
  const status = playing ? player.status : 'scored';
  const points = `+${player.held}`;
  const badge = el('span', `status ${status}`, scoreIcon(status), status === 'out' ? 'Out' : points);
  badge.title = { active: `${points} at risk`, passed: `Passed · ${points} kept`,
    out: 'Out this round', scored: `${points} scored` }[status];
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', badge.title);
  return badge;
}
function scoreKey(showLast) {
  const key = el('summary', '',
    el('span', '', scoreIcon('active'), 'At risk'),
    el('span', '', scoreIcon('passed'), 'Kept'),
    el('span', '', scoreIcon('out'), 'Out'));
  const details = el('details', 'score-key', key);
  if (showLast && last) details.append(el('p', 'last', last));
  details.append(el('p', '', 'One pick per turn. A miss loses your points for this card. Pass to keep them and sit out. Kept points count at round end.'));
  return details;
}

function renderGame(index = null) {
  const { phase, players, round, turn } = game;
  const playing = phase === 'playing';
  // Older saves can have an unplayed answer open for review.
  if (!playing && !revealRemaining && !game.picks.some(p => p.index === index)) index = null;
  saveProgress(index);
  const pending = playing && index !== null && !game.picks.some(p => p.index === index);
  const high = Math.max(...players.map(p => p.score));
  const leaders = players.filter(p => p.score === high);
  const result = leaders.length === 1 ? `${leaders[0].name} wins!` : `Tie: ${leaders.map(p => p.name).join(' & ')}`;
  const title = playing ? `${players[turn].name}’s turn` : phase === 'finished' ? result : 'Round complete';
  const meta = eyebrow(`${catalogTitle(source(card), language)} · Round ${round} · ${game.target} pts`);
  if (playing) meta.append(el('span', '', `${10 - game.picks.length} left`));
  const scores = el('div', 'scores');
  const turnInfo = el('div', 'turn', el('h1', '', title));
  const info = panel(scores, turnInfo);
  const photo = card.metadata.questionType === 'image' || card.metadata.answerType === 'image';
  const focused = index !== null && (mobile.matches || photo);
  if (focused) {
    const dialog = el('dialog', 'question-screen', eyebrow(title),
      answerPanel(index, pending, focused));
    dialog.setAttribute('aria-labelledby', 'active-question');
    dialog.oncancel = event => {
      event.preventDefault();
      if (!pending || scoring(card.metadata.type) === 'screen') renderGame();
    };
    info.append(dialog);
  } else if (index !== null) info.append(answerPanel(index, pending, focused));
  else turnInfo.append(el('p', '', !playing ? 'Scores are final for this card.' +
    (revealRemaining || game.picks.length ? ' Tap a revealed answer to review it.' : '')
    : card.metadata.questionType === 'image' ? 'Tap an image to enlarge it. You can go back before answering.'
    : hint(card.metadata.type)));
  info.classList.add('match');
  if (playing) info.prepend(scoreKey(index === null));
  info.setAttribute('aria-live', 'polite');
  players.forEach((p, i) => {
    scores.append(el('div', `player score ${playing && turn === i ? 'current' : ''}`,
      el('span', `dot p${i}`), el('b', '', p.name), el('strong', '', p.score), scoreBadge(p, playing)));
  });
  if (!playing && last && index === null) info.append(el('p', 'last', last));
  if (playing && !pending) info.append(button(players[turn].held ? `Pass & keep ${players[turn].held}` : 'Pass', () => {
    const { name, held } = players[turn];
    last = `${name} passed with ${held}.`;
    game = pass(game);
    renderGame();
  }, 'primary'));
  else if (phase === 'summary') info.append(button('Next round →', () => {
    game = nextRound(game);
    draw();
  }, 'primary'));
  else if (phase === 'finished') info.append(button('New game', () => newGame(), 'primary'), button('Home', home, 'link'));
  if (!playing && card.metadata.origin) info.append(el('small', 'origin', `Origin: ${card.metadata.origin}`));
  const skip = $('#skip');
  skip.hidden = !playing || pending || (!deck.length && cards().length < 2);
  skip.onclick = () => {
    if ((game.picks.length || players.some(p => p.status !== 'active')) &&
        !confirm('Skip this card and restart the round? All players lose their points from this card.')) return;
    game = skipCard(game);
    draw();
  };
  const view = $('#view');
  view.value = layout;
  view.onchange = () => {
    layout = view.value;
    renderGame(index);
  };
  const previous = main.querySelector('.tiles');
  const scroll = previous?.scrollTop ?? 0;
  const atBottom = scroll > 0 && scroll + previous.clientHeight >= previous.scrollHeight - 1;
  const wrap = board(card, false, pending ? index : null);
  if (layout === 'wheel') info.prepend(meta);
  else wrap.querySelector('.center').prepend(meta);
  main.replaceChildren(wrap, info);
  const tiles = wrap.querySelector('.tiles');
  if (layout === 'auto') fitTiles(tiles);
  if (tiles) tiles.scrollTop = atBottom ? tiles.scrollHeight : scroll;
  if (focused) {
    info.querySelector('dialog').showModal();
  } else if (pending) {
    info.querySelector('.answer button').focus({ preventScroll: true });
    info.querySelector('.guess')?.scrollIntoView({ block: 'nearest' });
  }
}

function download(data, filename) {
  const link = el('a', '');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function openLibrary() {
  screen('library');
  language = preferredLanguage();
  browsing = { language, page: 0, query: '' };
  catalog = null;
  $('#notice').textContent = '';
  library();
}

function repositories(message = '') {
  $('#notice').textContent = '';
  const url = el('input', '');
  url.type = 'url';
  url.placeholder = 'https://github.com/owner/repository';
  const status = el('p', 'result', message);
  status.setAttribute('role', 'status');
  const guide = el('a', '', 'How to publish a catalog repository');
  guide.href = './catalogs.md#publish-a-catalog-repository';
  guide.target = '_blank';
  guide.rel = 'noopener';
  const form = el('form', 'panel', field('Public GitHub repository or HTTPS JSON / JSONL URL', url),
    el('button', 'primary', 'Add repository'), status, guide);
  async function change(action, success) {
    document.body.inert = true;
    status.textContent = 'Updating repositories…';
    try {
      await action();
      repositories(success);
    } catch (error) {
      status.textContent = error.message;
      status.scrollIntoView({ block: 'nearest' });
    } finally { document.body.inert = false; }
  }
  form.onsubmit = event => {
    event.preventDefault();
    return change(() => db.addSource(url.value), 'Repository added.');
  };
  const list = panel(eyebrow('Saved in this browser'));
  if (!db.sources.size) list.append(el('p', '', 'No external repositories yet.'));
  for (const repo of db.sources.values()) {
    const toggle = repo.enabled ? 'Disable' : 'Enable';
    const actions = row(
      button('Refresh', () => change(() => db.refreshSource(repo.url), 'Repository refreshed.'), 'secondary'),
      button(toggle, () => change(() => db.replaceSource(repo.url, { ...repo, enabled: !repo.enabled }, false),
        `Repository ${toggle.toLowerCase()}d.`)),
      button('Remove', () => {
        if (confirm(`Remove ${repo.name} and its cached questions from this browser?`))
          return change(() => db.replaceSource(repo.url, null), 'Repository removed.');
      }));
    actions.classList.add('repo-actions');
    const count = repo.catalogs.length;
    list.append(el('section', 'repository', el('h2', '', repo.name),
      eyebrow(`${count} catalog${count === 1 ? '' : 's'} · ${repo.enabled ? 'Enabled' : 'Disabled'}`),
      el('small', '', new URL(repo.url).origin), actions));
  }
  main.replaceChildren(panel(button('← Catalogs', openLibrary, 'link'), el('h1', '', 'Catalog repositories'),
    el('p', '', 'JSONL bundles include questions in the download. Linked questions download when you open or play a catalog.'), form), list);
  window.scrollTo(0, 0);
}

function library(message = '') {
  const list = panel(el('div', 'catalog-heading', el('h1', '', 'Catalogs'),
    button('Catalog repositories', () => repositories(), 'secondary')));
  list.classList.add('catalog-browser');
  const counts = db.counts();
  const options = [];
  for (const id of db.catalogs.keys()) {
    const langs = tags(counts.get(id));
    const tag = langs.includes(browsing.language) ? browsing.language : langs[0] ?? browsing.language;
    const entry = button(catalogLabel(id, tag), () => selectCatalog(id, tag), 'entry');
    if (catalog === id) entry.setAttribute('aria-current', 'true');
    const labels = Object.entries(counts.get(id) ?? {}).filter(([, n]) => n > 0)
      .map(([tag, n]) => `${tag.toUpperCase()} ${n}`);
    entry.append(el('b', '', labels.join(' · ') || 'Empty'));
    options.push({ id, tag, option: entry });
  }
  const entries = panel();
  entries.classList.add('catalog-grid');
  const pager = el('nav', 'catalog-pages');
  pager.setAttribute('aria-label', 'Catalog pages');
  const bottomPager = pager.cloneNode();
  const search = catalogSearch(options, entries, [pager, bottomPager]);
  const filters = el('div', 'catalog-filters', field('Search', search));
  const languages = [...new Set([...counts.values()].flatMap(tags))].sort();
  if (languages.length > 1) filters.append(field('Preferred language', select(languageOptions(languages), browsing.language, tag => {
    browsing.language = tag;
    browsing.page = 0;
    catalog = null;
    library();
  })));
  list.append(filters, pager, entries, bottomPager);
  if (!catalog) {
    main.replaceChildren(list);
    return;
  }
  const result = el('p', 'result', message);
  result.setAttribute('role', 'status');
  async function write(task) {
    document.body.inert = true;
    result.textContent = 'Saving…';
    try { await task(); }
    catch (error) { library(error.message); }
    finally { document.body.inert = false; }
  }
  const langs = tags(counts.get(catalog));
  const pool = db.cards(catalog).filter(q => q.metadata.language === language);
  const title = db.name(catalog, language);
  const entry = db.entries.get(catalog);
  const details = panel(button('← All catalogs', () => {
    catalog = null;
    library();
    window.scrollTo(0, 0);
  }, 'link'), eyebrow(entry?.source ? 'External catalog · Read only' : 'Manage questions'), el('h2', '', title), result);
  details.classList.add('catalog-details');
  if (langs.length) details.append(field('Catalog language', select(languageOptions(langs), language,
    tag => selectCatalog(catalog, tag))));
  if (db.needsLoad(catalog, language)) {
    details.append(button('Retry download', () => selectCatalog(catalog), 'secondary'));
    main.replaceChildren(list, details);
    return;
  }
  if (pool.length) {
    const options = pool.map(q => [cardKey(q), `${types.get(q.metadata.type)} · ${q.prompt}`]);
    const preview = el('div', '');
    const opener = select([['', 'Shuffle'], ...options], '', id => {
      preview.replaceChildren();
      if (id) preview.append(board(db.records.get(id).card, true));
    });
    details.append(el('p', '', `${languageNames.of(language)} · ${pool.length}`),
      field('First card', opener), preview,
      row(button('Play', () => newGame(true, opener.value), 'primary'),
        button('Export JSON', () => download(pack(entry?.languages[language]?.name ?? title, pool),
          `${entry?.slug ?? catalog}.${language}.json`), 'secondary')));
  }
  if (!entry?.source) details.append(el('details', '', el('summary', '', 'Import questions into this catalog'), importControls(write)));
  main.replaceChildren(list, details);
}

function importControls(write) {
    const file = el('input', '');
    file.type = 'file';
    file.accept = '.json,application/json';
    const copies = el('input', '');
    copies.type = 'checkbox';
    const preview = el('div', 'preview');
    let revision = 0;
    async function check() {
      const rev = ++revision;
      preview.replaceChildren();
      const upload = file.files[0];
      if (!upload) return;
      try {
        if (upload.size > 5 * 1024 * 1024) throw Error('Maximum file size: 5 MiB.');
        const data = await upload.text();
        if (rev !== revision) return;
        if (!file.isConnected) return;
        const plan = await db.preview(catalog, JSON.parse(data), copies.checked);
        if (rev !== revision || !file.isConnected) return;
        const updates = plan.filter(p => p.previous).length;
        preview.append(el('p', '', `${plan.length - updates} new · ${updates} updates`),
          button('Confirm import', () => write(async () => {
            await db.save(plan);
            if (!db.counts().get(catalog)?.[language]) language = plan[0].card.metadata.language;
            library(`Imported ${plan.length} · ${updates} updated.`);
          }), 'primary'));
      } catch (error) { if (rev === revision) preview.textContent = error.message; }
    }
    file.onchange = copies.onchange = check;
    preview.setAttribute('role', 'status');
    return panel(field('Import questions', file), el('label', '', copies, ' Import as copies (new IDs)'), preview,
      el('p', '', 'Files stay in this browser. Matching IDs update local cards. Export JSON to share or back up a catalog.'));
}

const showRules = () => $('#rules').showModal();
$('#help').onclick = $('#rules-link').onclick = showRules;
try {
  await db.open(await openStorage());
} catch (error) {
  db.storage = { async write() {} };
  $('header').after(el('p', '', 'Browser storage unavailable. Changes last only until reload. Export JSON to keep them.'));
}
$('#home').onclick = $('#exit').onclick = home;
$('#restart').onclick = () => newGame();
$('#library').onclick = openLibrary;
$('#pause').onclick = () => {
  $('#reset').hidden = game.phase === 'finished';
  $('#paused').showModal();
};
$('#reset').onclick = () => {
  if (!confirm('Clear this game, including all scores, and return home?')) return;
  home();
  storeProgress(null);
  updateResume();
};
const fullscreen = $('#fullscreen');
function syncFullscreen() {
  const active = document.fullscreenElement || document.body.classList.contains('focus');
  fullscreen.title = active ? 'Exit full screen' : 'Full screen';
  fullscreen.setAttribute('aria-label', fullscreen.title);
  fullscreen.textContent = active ? '↙' : '⛶';
}
document.addEventListener('fullscreenchange', syncFullscreen);
fullscreen.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (document.body.classList.contains('focus')) document.body.classList.remove('focus');
  else {
    try { await document.documentElement.requestFullscreen(); }
    catch { document.body.classList.add('focus'); }
  }
  syncFullscreen();
};

function preferredLanguage() {
  const supported = [...new Set([...db.counts().values()].flatMap(tags))];
  const preferred = navigator.languages.flatMap(tag => [tag, tag.split('-')[0]]).find(tag => supported.includes(tag));
  return preferred ?? (supported.includes('en') ? 'en' : supported[0]);
}
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (saved) {
    validate([saved.card]);
    const { game: state, index } = saved;
    if (['playing', 'summary'].includes(state.phase) && state.players[state.turn] &&
        Array.isArray(state.picks) && Array.isArray(saved.catalogs) && Array.isArray(saved.remaining) &&
        (index === null || (Number.isInteger(index) && saved.card.items[index]))) savedGame = saved;
  }
} catch {
  $('#notice').textContent = 'Could not read saved progress.';
}
updateResume();
$('#resume').onclick = resumeGame;
$('#new').onclick = () => newGame();
$('#catalogs').onclick = openLibrary;
$('#landing button:last-child').onclick = showRules;
const page = new URL(location.href);
const shared = page.searchParams.getAll('catalog');
if (shared.length) {
  page.searchParams.delete('catalog');
  history.replaceState(history.state, '', page);
  const notice = $('#notice');
  const previous = notice.textContent;
  notice.append(' Adding shared repositories… ', button('Skip remaining', () => location.reload(), 'secondary'));
  const { added, skipped, errors } = await db.addSharedSources(shared);
  notice.textContent = [
    previous, `Shared repositories: ${added} added.`,
    skipped && `${skipped} skipped (duplicates).`,
    errors.length && `${errors.length} failed. ${errors[0]}`,
  ].filter(Boolean).join(' ');
}
landing.inert = false;
