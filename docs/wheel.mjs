import { rasterURL } from './raster.mjs';

const mobile = matchMedia('(max-width: 800px)');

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
const eyebrow = label => el('div', 'caption', label);
const row = (...children) => el('div', 'row', ...children);
export function describe(value, language) {
  if (typeof value === 'boolean') return value ? (language.split('-')[0] === 'es' ? 'Sí' : 'Yes') : 'No';
  return String(value.alt ?? value);
}

function face(value, language) {
  if (typeof value !== 'object') return describe(value, language);
  const image = el('img', 'illustration');
  image.alt = value.alt;
  if (value.svg) image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value.svg)}`;
  else {
    image.classList.add('raster');
    image.src = rasterURL(value);
  }
  return image;
}

function optionFace(item, language) {
  return typeof item.clue === 'boolean' ? `${item.label}: ${describe(item.clue, language)}` : face(item.clue, language);
}

function marker(item, index, revealed, type, language) {
  if (!revealed) return el('span', 'cap', String(index + 1).padStart(2, '0'));
  const { answer } = item;
  const value = describe(answer, language);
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
  if (tiles && tiles.dataset.layout === 'auto') {
    const scroll = tiles.scrollTop;
    fitTiles(tiles);
    tiles.scrollTop = scroll;
  }
});

export function renderBoard(wrap, q, { layout, game, pending = null, mode, choose, revealRemaining, caption, left, t }) {
  const preview = !game;
  const language = q.metadata.language;
  const previous = wrap.querySelector('.tiles');
  const scroll = previous?.scrollTop ?? 0;
  const atBottom = scroll > 0 && scroll + previous.clientHeight >= previous.scrollHeight - 1;
  const listMode = layout !== 'wheel';
  wheelSize.disconnect();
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
      (pending === index && mode === 'spoken'));
    const option = optionFace(item, language);
    const clue = el('span', 'clue', typeof option === 'string' ? el('span', 'fit', option) : option);
    const photo = q.metadata.questionType === 'image';
    const slot = el(preview && !photo ? 'div' : 'button', `slot ${pick ? (pick.correct ? 'hit' : 'miss') : ''}`,
      marker(item, index, revealed && !listMode, q.metadata.type, language), clue);
    if (listMode && revealed) {
      slot.append(marker(item, index, true, q.metadata.type, language));
    } else if (!listMode) {
      const angle = index * Math.PI / 5;
      slot.style.setProperty('--x', Math.sin(angle));
      slot.style.setProperty('--y', -Math.cos(angle));
    }
    if (preview && photo) slot.onclick = () => inspect(q, index, t);
    if (!preview) {
      slot.setAttribute('aria-label', `${index + 1}. ${typeof option === 'string' ? option : describe(item.clue, language)}${revealed ? `: ${describe(item.answer, language)}` : ''}`);
      if (pending === index) slot.classList.add('pending');
      const commit = () => choose(index, !revealed && mode === 'true');
      if (game.phase !== 'playing' && !revealed) slot.disabled = true;
      else slot.onclick = photo && !revealed ? () => inspect(q, index, t, mode, commit) : commit;
    }
    surface.append(slot);
  });
  wrap.inert = pending !== null;
  wrap.replaceChildren(surface);
  if (!listMode) wheelSize.observe(surface);
  if (preview || !listMode) return;
  const meta = eyebrow(caption);
  if (left) meta.append(el('span', '', left));
  content.lang = language;
  center.dataset.type = q.metadata.type;
  center.prepend(meta);
  wrap.prepend(center);
  surface.dataset.layout = layout;
  if (layout === 'rows') surface.classList.add('rows');
  if (layout === 'auto') fitTiles(surface);
  surface.scrollTop = atBottom ? surface.scrollHeight : scroll;
}

// Inspection is transient: only an explicit commitment enters the saved turn.
function inspect(q, index, t, mode, choose) {
  const prompt = el('h2', '', q.prompt);
  prompt.id = 'inspect-question';
  const question = el('div', 'active-question', prompt, optionFace(q.items[index], q.metadata.language));
  question.lang = q.metadata.language;
  if (q.choices) question.append(el('div', 'choices', q.choices.join(' · ')));
  const actions = row(button(t('back'), () => dialog.close(), 'secondary'));
  const dialog = el('dialog', 'question-screen inspect', eyebrow(`${index + 1} / 10`),
    el('div', 'answer', question, actions));
  dialog.setAttribute('aria-labelledby', prompt.id);
  if (choose) {
    const label = mode === 'true' ? 'answerYes' : mode === 'screen' ? 'chooseAnswer' : 'reveal';
    actions.append(button(t(label), () => {
      dialog.close();
      choose();
    }, 'primary'));
  }
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
