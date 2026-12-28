import { deflateSync } from 'node:zlib';
import { INK, type Paint } from './solids.js';
import type { Sketcher } from './sketcher.js';
import type { P2 } from './space.js';

/** Draws sketches as PNG files without a browser, so that an AI on the command line can look at them. Node only. */

const FINE = 3;
type Rgb = readonly [number, number, number];
const rgb = (color: string): Rgb => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as unknown as Rgb;

class Sheet {
  readonly pixels: Float32Array;
  private readonly mask: Uint8Array;

  constructor(readonly width: number, readonly height: number) {
    this.pixels = new Float32Array(width * height * 3);
    this.mask = new Uint8Array(width * height);
    this.fill([[[0, 0], [width, 0], [width, height], [0, height]]], rgb(INK.bg), 1);
  }

  /** Fills everything inside the loops, like a canvas does. */
  fill(loops: P2[][], color: Rgb, opacity: number, apart = false): void {
    let [top, bottom] = [Infinity, -Infinity];
    const groups = apart ? loops.map((l) => [l]) : [loops];
    this.mask.fill(0);
    for (const group of groups) {
      const edges = group.flatMap((loop) => loop.map((p, i) => [p, loop[(i + 1) % loop.length]] as const)).filter(([a, b]) => a[1] !== b[1]);
      const ys = edges.flatMap(([a, b]) => [a[1], b[1]]);
      const [from, to] = [Math.max(0, Math.floor(Math.min(...ys))), Math.min(this.height - 1, Math.ceil(Math.max(...ys)))];
      [top, bottom] = [Math.min(top, from), Math.max(bottom, to)];
      for (let y = from; y <= to; y++) {
        const cuts = edges
          .filter(([a, b]) => Math.min(a[1], b[1]) <= y + 0.5 && Math.max(a[1], b[1]) > y + 0.5)
          .map(([a, b]) => ({ x: a[0] + ((y + 0.5 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), turn: a[1] < b[1] ? 1 : -1 }))
          .sort((p, q) => p.x - q.x);
        let turns = 0;
        cuts.forEach((cut, i) => {
          turns += cut.turn;
          if (!turns || i === cuts.length - 1) return;
          const [x0, x1] = [Math.max(0, Math.round(cut.x)), Math.min(this.width, Math.round(cuts[i + 1].x))];
          if (x1 > x0) this.mask.fill(1, y * this.width + x0, y * this.width + x1);
        });
      }
    }
    for (let i = Math.max(0, top) * this.width; i < (bottom + 1) * this.width; i++) {
      if (!this.mask[i]) continue;
      for (let c = 0; c < 3; c++) this.pixels[i * 3 + c] += (color[c] - this.pixels[i * 3 + c]) * opacity;
    }
  }

  stroke(lines: P2[][], closed: boolean, blunt: boolean, width: number, color: Rgb, opacity: number): void {
    const r = width / 2;
    const parts: P2[][] = [];
    for (const line of lines) {
      const last = closed ? line.length : line.length - 1;
      for (let i = 0; i < last; i++) {
        const [a, b] = [line[i], line[(i + 1) % line.length]];
        const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [x, y] = [(-(b[1] - a[1]) / far) * r, ((b[0] - a[0]) / far) * r];
        parts.push([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]);
      }
      line.forEach(([x, y], i) => {
        if (blunt && !closed && (i === 0 || i === line.length - 1)) return;
        parts.push(Array.from({ length: 12 }, (_, k): P2 => [x + r * Math.cos((k * Math.PI) / 6), y + r * Math.sin((k * Math.PI) / 6)]));
      });
    }
    this.fill(parts, color, opacity, true);
  }
}

/** Closed curve through the middles of the sides, as short lines. */
const soften = (line: P2[]): P2[] =>
  line.flatMap((p, i) => {
    const [before, after] = [line[(i + line.length - 1) % line.length], line[(i + 1) % line.length]];
    const [a, b] = [[(before[0] + p[0]) / 2, (before[1] + p[1]) / 2], [(p[0] + after[0]) / 2, (p[1] + after[1]) / 2]];
    return [0, 0.25, 0.5, 0.75].map((t): P2 => [0, 1].map((c) => (1 - t) ** 2 * a[c] + 2 * t * (1 - t) * p[c] + t * t * b[c]) as unknown as P2);
  });

function draw(sheet: Sheet, paints: Paint[], [left, top, size]: readonly [number, number, number], x: number, y: number, px: number): void {
  const k = px / size;
  for (const { lines, open, soft, blunt, fill, stroke, w = 1, opacity = 1 } of paints) {
    const placed = lines.filter((l) => l.length > 1).map((l) => (soft ? soften(l) : l).map((p): P2 => [
      Math.max(x - 9, Math.min(x + px + 9, x + (p[0] - left) * k)), Math.max(y - 9, Math.min(y + px + 9, y + (p[1] - top) * k)),
    ]));
    if (!placed.length) continue;
    if (fill) sheet.fill(placed, rgb(fill), opacity);
    if (stroke) sheet.stroke(placed, !open, !!blunt, w * k, rgb(stroke), opacity);
  }
}

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function chunk(name: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), data]);
  let crc = 0xffffffff;
  for (const byte of body) crc = TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/** Moments of the rep side by side. `'still'` is the small picture with the arrow. */
export function toPng(sketch: Sketcher, moments: readonly (number | 'still')[] = ['still'], size = 400): Buffer {
  const [width, height] = [size * moments.length, size];
  const sheet = new Sheet(width * FINE, height * FINE);
  // Later pictures cover what earlier ones drew over their edge
  moments.forEach((t, i) => {
    const x = i * size * FINE;
    if (i) sheet.fill([[[x, 0], [x + size * FINE, 0], [x + size * FINE, size * FINE], [x, size * FINE]]], rgb(INK.bg), 1);
    draw(sheet, t === 'still' ? sketch.still() : sketch.frame(t), sketch.box, x, 0, size * FINE);
  });
  const raw = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) sum += sheet.pixels[((y * FINE + v) * width * FINE + x * FINE + u) * 3 + c];
        raw[y * (width * 3 + 1) + 1 + x * 3 + c] = Math.round(sum / FINE ** 2);
      }
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}
