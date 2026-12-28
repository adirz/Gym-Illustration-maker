import { INK, type Paint } from './solids.js';
import type { P2 } from './space.js';
import { positionAt, repLength, type Sketcher } from './sketcher.js';

const n = (v: number) => String(Math.round(v * 100) / 100);
const point = (p: P2) => `${n(p[0])} ${n(p[1])}`;
const trace = (line: P2[], close: boolean) => `M${line.map(point).join('L')}${close ? 'Z' : ''}`;
/** Closed curve that rounds off the corners. */
const traceSoft = (line: P2[]) => {
  const half = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return `M${point(half(line[line.length - 1], line[0]))}${line.map((p, i) => `Q${point(p)} ${point(half(p, line[(i + 1) % line.length]))}`).join('')}Z`;
};
const draw = ({ lines, open, soft, blunt, fill, stroke, w, opacity }: Paint) =>
  `<path d="${lines.map((l) => (soft ? traceSoft(l) : trace(l, !open))).join('')}" fill="${fill ?? 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${n(w ?? 1)}"` : ''}${blunt ? ' stroke-linecap="butt"' : ''}${opacity === undefined ? '' : ` opacity="${n(opacity)}"`}/>`;

const page = (sketch: Sketcher, size: number, body: string) => {
  const [x, y, s] = sketch.box;
  const box = `${n(x)} ${n(y)} ${n(s)} ${n(s)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${size}" height="${size}" stroke-linejoin="round" stroke-linecap="round"><rect x="${n(x)}" y="${n(y)}" width="${n(s)}" height="${n(s)}" fill="${INK.bg}"/>${body}</svg>`;
};

/** One picture: a moment of the rep, or the summary with the arrow when no moment is given. */
export const toSvg = (sketch: Sketcher, t?: number, size = 400): string =>
  page(sketch, size, (t === undefined ? sketch.still() : sketch.frame(t)).map(draw).join(''));

/** The whole rep as one file that plays by itself in any browser. */
export function toAnimatedSvg(sketch: Sketcher, { size = 400, fps = 12 } = {}): string {
  const total = repLength(sketch.move);
  const count = Math.max(8, Math.round((total / 1000) * fps));
  const frames = Array.from({ length: count }, (_, i) => {
    const visible = Array.from({ length: count }, (_, k) => (k === i ? 'inline' : 'none')).join(';');
    return `<g display="none"><animate attributeName="display" values="${visible}" dur="${total}ms" calcMode="discrete" repeatCount="indefinite"/>${sketch.frame(positionAt(sketch.move, (i / count) * total)).map(draw).join('')}</g>`;
  });
  return page(sketch, size, frames.join(''));
}
