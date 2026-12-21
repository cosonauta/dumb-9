import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';
import { pack, validate } from '../docs/catalog.mjs';
import { raster } from '../docs/raster.mjs';
import edition from '../docs/catalogs/generic/en.json' with { type: 'json' };

// Generate distinct grayscale swatches without keeping binary fixtures.
function png(shade, extra = 0) {
  function chunk(name, data) {
    const bytes = Buffer.alloc(12 + data.length);
    bytes.writeUInt32BE(data.length);
    bytes.write(name, 4);
    data.copy(bytes, 8);
    bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
    return bytes;
  }
  const bytes = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.from('00000001000000010800000000', 'hex')),
    chunk('tEXt', Buffer.from(`Note\0${'x'.repeat(extra)}`)),
    chunk('IDAT', deflateSync(Buffer.from([0, shade]))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return { mime: 'image/png', data: bytes.toString('base64'), alt: `Swatch ${shade}` };
}

function swatches(extra = 0) {
  const items = Array.from({ length: 10 }, (_, i) => ({ option: png(i * 20, extra), answer: i + 1 }));
  return { schemaVersion: 1, metadata: { name: 'Shades', language: 'en' },
    questions: [{ id: edition.questions[0].id, question: 'Rank darkest to lightest.',
      type: 'order', optionType: 'image', answerType: 'number', items }] };
}

test('embedded options and answers survive an export, including defaults', () => {
  const input = swatches(3000);
  const q = input.questions[0];
  input.questions.push({ ...q, id: edition.questions[1].id, type: 'open',
    question: 'Draw the swatch at this rank.', optionType: 'number', answerType: 'image',
    items: q.items.map(({ option, answer }) => ({ option: answer, answer: option })) });
  const cards = validate(input);
  assert.deepEqual(validate(pack('Shades', cards)), cards);
  q.items[1].option.data = q.items[0].option.data;
  assert.throws(() => validate(input), /duplicate option/);
});

test('raster validation checks file type, encoding, description, dimensions and budgets', () => {
  const image = png(30);
  const wide = Buffer.from(image.data, 'base64');
  wide.writeUInt32BE(1025, 16);
  for (const change of [{ mime: 'image/jpeg' }, { alt: ' ' }, { alt: 'a'.repeat(101) },
    { data: image.data + '\n' }, { data: image.data.slice(0, -4) }, { data: wide.toString('base64') },
    { data: 'https://example.org/a.png' }, { data: btoa('<svg xmlns="http://www.w3.org/2000/svg"/>') }])
    assert.equal(raster({ ...image, ...change }), false);
  assert.equal(raster(png(0, 131072)), false);
  assert.throws(() => validate(swatches(80000)), /1 MiB/);
});

test('JPEG and both WebP encodings require matching MIME types', () => {
  const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABwn/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdAAYqm//Z';
  const webp = 'UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoIAAgAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=';
  const lossless = 'UklGRhwAAABXRUJQVlA4TA8AAAAvB8ABAAcQ/Y/+ByKi/wEA';
  for (const [mime, data] of [['image/jpeg', jpeg], ['image/webp', webp], ['image/webp', lossless]]) {
    assert.equal(raster({ mime, data, alt: 'Red' }), true);
    assert.equal(raster({ mime: 'image/png', data, alt: 'Red' }), false);
  }
});
