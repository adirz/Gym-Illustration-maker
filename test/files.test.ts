import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { LIBRARY, sketch, toAnimatedSvg } from '../src/index.js';
import { toPng } from '../src/png.js';

it('writes a png with the right size and more than one colour', () => {
  const png = toPng(sketch(LIBRARY.bb_curl), [0, 1], 64);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  expect(height).toBe(64);
  expect(width).toBeGreaterThanOrEqual(128);
  const at = png.indexOf('IDAT');
  const pixels = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
  expect(new Set(pixels).size).toBeGreaterThan(20);
});

it('writes a moving svg', () => {
  const svg = toAnimatedSvg(sketch(LIBRARY.bb_curl), { size: 200 });
  expect(svg).toMatch(/^<svg[^]*(<animate|@keyframes)[^]*<\/svg>\s*$/);
  expect(svg).not.toMatch(/NaN|undefined/);
});
