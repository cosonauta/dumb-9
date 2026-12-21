import { text } from './values.mjs';

// Check dimensions before handing untrusted bytes to the browser decoder.
function fits(width, height) {
  return width > 0 && height > 0 && width <= 1024 && height <= 1024;
}

function png(raw, bytes) {
  if (!raw.startsWith('\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR') || !raw.endsWith('IEND\xaeB`\x82') ||
      !fits(bytes.getUint32(16), bytes.getUint32(20))) return false;
  // An animated PNG must declare acTL before the first image data chunk.
  for (let i = 33; i + 12 <= raw.length;) {
    const tag = raw.slice(i + 4, i + 8);
    i += bytes.getUint32(i) + 12;
    if (tag === 'acTL') return false;
    if (tag === 'IDAT') return i <= raw.length - 12;
  }
  return false;
}

function jpeg(bytes) {
  if (bytes.getUint16(0) !== 0xffd8 || bytes.getUint16(bytes.byteLength - 2) !== 0xffd9) return false;
  for (let i = 2; i + 9 < bytes.byteLength;) {
    if (bytes.getUint8(i++) !== 0xff) return false;
    const marker = bytes.getUint8(i++);
    const size = bytes.getUint16(i);
    if (size < 2 || i + size > bytes.byteLength) return false;
    if (marker >= 0xc0 && marker <= 0xc2)
      return size >= 8 && fits(bytes.getUint16(i + 5), bytes.getUint16(i + 3));
    if (marker === 0xda) return false;
    i += size;
  }
  return false;
}

function webp(raw, bytes) {
  if (!raw.startsWith('RIFF') || raw.slice(8, 12) !== 'WEBP' || bytes.getUint32(4, true) !== raw.length - 8) return false;
  for (let i = 12; i + 8 <= raw.length;) {
    const tag = raw.slice(i, i + 4);
    const size = bytes.getUint32(i + 4, true);
    i += 8;
    if (i + size > raw.length) return false;
    if (tag === 'VP8X') {
      if (size !== 10 || (bytes.getUint8(i) & 2) ||
          !fits(1 + (bytes.getUint32(i + 4, true) & 0xffffff), 1 + (bytes.getUint32(i + 6, true) >>> 8))) return false;
    } else if (tag === 'VP8L') {
      if (size < 5 || bytes.getUint8(i) !== 0x2f) return false;
      const bits = bytes.getUint32(i + 1, true);
      return fits(1 + (bits & 16383), 1 + ((bits >>> 14) & 16383));
    } else if (tag === 'VP8 ') {
      return size >= 10 && raw.slice(i + 3, i + 6) === '\x9d\x01\x2a' &&
        fits(bytes.getUint16(i + 6, true) & 16383, bytes.getUint16(i + 8, true) & 16383);
    }
    i += size + (size % 2);
  }
  return false;
}

export function raster(value) {
  if (!text(value?.alt, 100) || Object.keys(value).length !== 3) return false;
  const { data, mime } = value;
  if (typeof data !== 'string' || data.length > 174764 || data.length % 4) return false;
  let raw;
  try { raw = atob(data); } catch { return false; }
  if (raw.length < 24 || raw.length > 128 * 1024 || btoa(raw) !== data) return false;
  const buffer = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) buffer[i] = raw.charCodeAt(i);
  const bytes = new DataView(buffer.buffer);
  switch (mime) {
    case 'image/png': return png(raw, bytes);
    case 'image/jpeg': return jpeg(bytes);
    case 'image/webp': return webp(raw, bytes);
    default: return false;
  }
}

export const rasterURL = value => `data:${value.mime};base64,${value.data}`;

// Header checks also run in the CLI. In browsers verify the pixel data before
// caching or importing, decoding one card at a time to bound memory use.
export async function decodeImages(cards) {
  if (typeof Image === 'undefined') return;
  for (const [i, card] of cards.entries()) {
    for (const [key, type] of [['clue', card.metadata.questionType], ['answer', card.metadata.answerType]]) {
      if (type !== 'image') continue;
      await Promise.all(card.items.map(async (item, j) => {
        const image = new Image();
        image.src = rasterURL(item[key]);
        try { await image.decode(); }
        catch { throw Error(`Question ${i + 1}: item ${j + 1}: cannot decode image.`); }
      }));
    }
  }
}
