import { add, across, cross, dot, len, lerp, mix, scale, sub, unit, type Camera, type P2, type V3 } from './space.js';

/** Solid shapes, and how each one turns into flat vector shapes for a camera. */

export const INK = {
  bg: '#090d16',
  skin: '#d5dce7',
  shorts: '#4a5d7e',
  hair: '#46536b',
  shoe: '#8b9bb4',
  frame: '#73839c',
  pad: '#3f4f6e',
  rubber: '#334058',
  cable: '#a9b6c8',
  load: '#f59e0b',
  primary: '#10b981',
  secondary: '#7cc0f2',
};

/** One flat colour or line of a sketch. */
export interface Paint {
  lines: P2[][];
  /** Lines that do not return to their start. */
  open?: boolean;
  /** Round off the corners. */
  soft?: boolean;
  /** Stop a line exactly at its ends instead of rounding them off past the end. */
  blunt?: boolean;
  fill?: string;
  stroke?: string;
  w?: number;
  opacity?: number;
}

/** A solid as seen by one camera. */
export interface Shape {
  /** Convex outlines that together cover the solid. */
  pieces: P2[][];
  /** Nearness of the visible surface at a point of the sketch. */
  depth: (p: P2) => number;
  mid: number;
  /** `drawn` tells which solids are already painted, so that joined limbs show no seam. */
  paint: (drawn: Set<string>) => Paint[];
}

export interface Solid {
  id?: string;
  /** Left out when the sketch is fitted to its frame. */
  bleed?: boolean;
  project: (cam: Camera) => Shape;
}

const LIGHT = unit([-0.45, -0.8, 0.55]);
const OUTLINE = 1;

// ---------------------------------------------------------------- flat geometry

type Tagged = readonly [x: number, y: number, tag: number];

/** Convex outline of a cloud of points. Each corner keeps the tag of the point it came from. */
function hull(points: Tagged[]): Tagged[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Tagged[]) => {
    const out: Tagged[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
const flat = (points: V3[]): P2[] => hull(points.map((p) => [p[0], p[1], 0])).map((p) => [p[0], p[1]]);

export function shade(color: string, k: number): string {
  const value = parseInt(color.slice(1), 16);
  const part = (shift: number) => {
    const c = (value >> shift) & 255;
    return Math.round(k <= 1 ? c * k : c + (255 - c) * (k - 1));
  };
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, '0')}`;
}
/** Brightness of a flat face from the way it points. */
const lit = (normal: V3) => 0.72 + 0.4 * Math.max(0, dot(normal, LIGHT));

// ---------------------------------------------------------------- rounded shapes

/** Cross-section of a rounded shape: an ellipse, or a ball when `ball` is set. */
export interface Ring {
  at: V3;
  /** Half-axes. For limbs u points to the front of the limb and v away from the body. */
  u: V3;
  v: V3;
  ball?: boolean;
}

/** Coloured area on the surface. Angles in degrees: 0 along u, 90 along v. */
export interface Patch {
  color: string;
  /** Start and end along the shape, in rings: 1.5 is halfway between the second and third. */
  from: number;
  to: number;
  angle?: number;
  half?: number;
  /** A band keeps its full width to the ends, like the hem of the shorts. Others are muscle shaped. */
  band?: boolean;
}

/** Adds sections between the given ones, on a curve, so that limbs get a natural contour. */
const FINE = 2;
function refine(rings: Ring[]): Ring[] {
  if (rings.length < 3) return rings;
  const curve = (key: 'at' | 'u' | 'v', i: number, f: number): V3 => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => rings[Math.min(rings.length - 1, Math.max(0, i + k))][key]);
    const part = (n: 0 | 1 | 2) =>
      0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3);
    return [part(0), part(1), part(2)];
  };
  return rings.flatMap((r, i) =>
    i === rings.length - 1
      ? [r]
      : Array.from({ length: FINE }, (_, k) => (k ? { ball: r.ball, at: curve('at', i, k / FINE), u: curve('u', i, k / FINE), v: curve('v', i, k / FINE) } : r)),
  );
}

const STEPS = 14;
const CIRCLE = Array.from({ length: STEPS }, (_, i) => [Math.cos((i / STEPS) * 2 * Math.PI), Math.sin((i / STEPS) * 2 * Math.PI)] as const);

export function loft(
  rings: Ring[],
  color: string,
  opts: {
    id?: string;
    /** Solids this one grows out of. No outline is drawn where they meet. */
    joins?: { start?: string; end?: string };
    patches?: Patch[];
    /** Colour of the rounded start, when it differs. */
    cap?: string;
    /** Draw it without an outline. */
    plain?: boolean;
    bleed?: boolean;
  } = {},
): Solid {
  return {
    id: opts.id,
    bleed: opts.bleed,
    project(cam) {
      const fine = refine(rings);
      const per = (fine.length - 1) / (rings.length - 1);
      const seen = fine.map((r) => ({ at: cam(r.at), u: cam(r.u), v: cam(r.v), wide: len(r.u), ball: r.ball }));
      const edge = seen.map(({ at, u, v, wide: r, ball }): P2[] => {
        return CIRCLE.map(([c, s]) => {
          return ball ? [at[0] + r * c, at[1] + r * s] : [at[0] + u[0] * c + v[0] * s, at[1] + u[1] * c + v[1] * s];
        });
      });
      const tagged: Tagged[][] = [];
      for (let i = 0; i + 1 < edge.length; i++) {
        tagged.push(hull([...edge[i].map((p) => [...p, i] as Tagged), ...edge[i + 1].map((p) => [...p, i + 1] as Tagged)]));
      }
      const pieces = tagged.map((piece) => piece.map((p): P2 => [p[0], p[1]]));
      // Rougher outline that is enough to find out what hides what
      const rough = per === 1 ? pieces : rings.slice(1).map((_, i) => flat([...edge[i * per], ...edge[(i + 1) * per]].map((p) => [p[0], p[1], 0])));

      const section = (ringNumber: number) => {
        const s = ringNumber * per;
        const i = Math.min(seen.length - 2, Math.max(0, Math.floor(s)));
        const [a, b, t] = [seen[i], seen[i + 1], s - i];
        const run = sub(b.at, a.at);
        // How fast the shape narrows here, which decides how far around it the viewer can see
        const flare = ((len(b.u) + len(b.v)) / (len(a.u) + len(a.v) || 1) - 1) / (len(run) || 1);
        return { at: lerp(a.at, b.at, t), u: lerp(a.u, b.u, t), v: lerp(a.v, b.v, t), tilt: (flare * run[2]) / (len(run) || 1) };
      };
      /** Visible part of a coloured area. It wraps around the shape and stops at its outline. */
      const wrap = (from: number, to: number, centre: (u: V3, v: V3) => number, half: number, band: boolean): P2[] | null => {
        const left: P2[] = [];
        const right: P2[] = [];
        let arcs: P2[][] = [];
        const count = band ? Math.max(2, Math.ceil((to - from) * 4)) : 10;
        for (let i = 0; i <= count; i++) {
          const { at, u, v, tilt } = section(from + ((to - from) * i) / count);
          const [lu, lv] = [len(u) || 1, len(v) || 1];
          const facing = Math.atan2(v[2] / lv / lv, u[2] / lu / lu);
          const width = band ? half : half * Math.sin((Math.PI * i) / count) ** 0.6;
          let mid = centre(u, v) - facing;
          mid = Math.atan2(Math.sin(mid), Math.cos(mid));
          const sight = Math.acos(Math.min(1, Math.max(-1, tilt / (Math.hypot(u[2] / lu / lu, v[2] / lv / lv) || 1e-6))));
          const whole = half >= Math.PI;
          const lo = whole ? -sight : Math.max(-sight, mid - width);
          const hi = whole ? sight : Math.min(sight, mid + width);
          const point = (a: number): P2 => {
            const [c, s] = [Math.cos(a + facing), Math.sin(a + facing)];
            return [at[0] + u[0] * c + v[0] * s, at[1] + u[1] * c + v[1] * s];
          };
          if (hi - lo < 0.02) {
            if (left.length > 1) break;
            left.length = right.length = 0;
            arcs = [];
            continue;
          }
          left.push(point(lo));
          right.push(point(hi));
          if (band) arcs.push(Array.from({ length: 11 }, (_, k) => point(lo + ((hi - lo) * (k + 1)) / 12)));
        }
        if (left.length < 2) return null;
        const [first, last] = [arcs[0] ?? [], arcs[arcs.length - 1] ?? []];
        return [...left, ...last, ...right.reverse(), ...[...first].reverse()];
      };

      // Nearness of the surface: the shape is treated as a row of balls or squashed balls
      const seats = seen.filter((_, i) => i % per === 0);
      const depth = ([x, y]: P2) => {
        let best = -Infinity;
        let [gap, fallback] = [Infinity, 0];
        for (let i = 0; i + 1 < seats.length; i++) {
          const [a, b] = [seats[i], seats[i + 1]];
          const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
          const along = Math.min(1, Math.max(0, ((x - a.at[0]) * dx + (y - a.at[1]) * dy) / (dx * dx + dy * dy || 1)));
          for (let n = 0; n < 4; n++) {
            const t = n === 0 ? along : (n - 1) / 2;
            const [px, py] = [x - a.at[0] - dx * t, y - a.at[1] - dy * t];
            const z = a.at[2] + (b.at[2] - a.at[2]) * t;
            let [A, B, C] = [0, 0, -1];
            if (a.ball) {
              const r = mix(a.wide, b.wide, t);
              A = 1 / (r * r);
              C = (px * px + py * py) * A - 1;
            } else {
              const axis = unit(sub(b.at, a.at));
              const [u, v] = [lerp(a.u, b.u, t), lerp(a.v, b.v, t)];
              const [uu, vv] = [dot(u, u), dot(v, v)];
              for (const [e, l] of [[u, uu * uu], [v, vv * vv], [axis, Math.min(uu, vv)]] as const) {
                const p = px * e[0] + py * e[1];
                A += (e[2] * e[2]) / l;
                B += (p * e[2]) / l;
                C += (p * p) / l;
              }
            }
            const root = B * B - A * C;
            if (root >= 0) best = Math.max(best, z + (Math.sqrt(root) - B) / A);
            else if (C < gap) [gap, fallback] = [C, z];
          }
        }
        return best === -Infinity ? fallback : best;
      };

      return {
        pieces: rough,
        depth,
        mid: seen.reduce((sum, r) => sum + r.at[2], 0) / seen.length,
        paint(drawn) {
          const open = new Set<number>();
          if (opts.joins?.start && drawn.has(opts.joins.start)) open.add(0);
          if (opts.joins?.end && drawn.has(opts.joins.end)) open.add(fine.length - 1);
          const outline: P2[][] = [];
          for (const piece of tagged) {
            piece.forEach((p, i) => {
              const q = piece[(i + 1) % piece.length];
              if (p[2] === q[2] && open.has(p[2])) return;
              const line = outline[outline.length - 1];
              const end = line?.[line.length - 1];
              if (end && end[0] === p[0] && end[1] === p[1]) line.push([q[0], q[1]]);
              else outline.push([[p[0], p[1]], [q[0], q[1]]]);
            });
          }
          const out: Paint[] = [
            ...(opts.plain ? [] : [{ lines: outline, open: true, blunt: open.size > 0, stroke: INK.bg, w: OUTLINE }]),
            { lines: pieces, fill: color },
          ];
          if (opts.cap) out.push({ lines: [edge[0]], fill: opts.cap });
          for (const p of opts.patches ?? []) {
            const area = wrap(p.from, p.to, () => ((p.angle ?? 0) * Math.PI) / 180, ((p.half ?? 180) * Math.PI) / 180, p.band ?? false);
            if (area) out.push({ lines: [area], soft: !p.band, fill: p.color });
          }
          const away = (u: V3, v: V3) => Math.atan2(dot(v, LIGHT) / dot(v, v), dot(u, LIGHT) / dot(u, u)) + Math.PI;
          const dark = wrap(0, rings.length - 1, away, 1.2, true);
          if (dark) out.push({ lines: [dark], fill: '#0b1428', opacity: 0.26 });
          return out;
        },
      };
    },
  };
}

/** Round bar, handle or cable. */
export function tube(a: V3, b: V3, r: number, color: string = INK.frame, opts: { id?: string; bleed?: boolean } = {}): Solid {
  const axis = unit(sub(b, a));
  const u = across(Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, -1, 0], axis);
  const v = cross(axis, u);
  const ring = (at: V3): Ring => ({ at, u: scale(u, r), v: scale(v, r), ball: true });
  return loft([ring(a), ring(b)], color, opts);
}
/** Bent tube through several points. */
export const pipe = (points: V3[], r: number, color?: string): Solid[] =>
  points.slice(1).map((p, i) => tube(points[i], p, r, color));

export function ball(at: V3, r: number, color: string): Solid {
  return loft([0, 0.01].map((d) => ({ at: add(at, [0, d, 0]), u: [r, 0, 0], v: [0, 0, r], ball: true })), color);
}

// ---------------------------------------------------------------- flat-sided shapes

/** Box from its centre and three half-edges. `stripes` draws the gaps of a weight stack. */
export function box(at: V3, x: V3, y: V3, z: V3, color: string, opts: { round?: number; stripes?: number; bleed?: boolean } = {}): Solid {
  return {
    bleed: opts.bleed,
    project(cam) {
      const c = cam(at);
      const axes = [x, y, z].map((e) => cam(e));
      const corners: V3[] = [];
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) corners.push(add(add(add(c, axes[0], i), axes[1], j), axes[2], k));
      const outline = flat(corners);
      const faces = axes
        .flatMap((axis, i) => [1, -1].map((s) => ({ normal: scale(unit(axis), s), mid: add(c, axis, s), a: axes[(i + 1) % 3], b: axes[(i + 2) % 3], i })))
        .filter((f) => f.normal[2] > 0.001);
      return {
        pieces: [outline],
        depth: ([px, py]) =>
          Math.min(...faces.map(({ normal: n, mid }) => mid[2] - (n[0] * (px - mid[0]) + n[1] * (py - mid[1])) / n[2])),
        mid: c[2],
        paint() {
          const round = opts.round ?? 0;
          const out: Paint[] = [{ lines: [outline], stroke: INK.bg, w: OUTLINE + round * 2 }];
          for (const { normal, mid, a, b, i } of faces) {
            const fill = shade(color, lit(normal));
            const quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => add(add(mid, a, s), b, t));
            out.push({ lines: [quad.map((p): P2 => [p[0], p[1]])], fill, stroke: fill, w: Math.max(0.15, round * 2) });
            // Stripes run across the y axis, on every face that shows it
            if (opts.stripes && i !== 1) {
              const [up, over] = i === 0 ? [a, b] : [b, a];
              const lines: P2[][] = [];
              for (let n = 1; n < opts.stripes; n++) {
                const m = add(mid, up, (2 * n) / opts.stripes - 1);
                const [p, q] = [add(m, over, -1), add(m, over, 1)];
                lines.push([[p[0], p[1]], [q[0], q[1]]]);
              }
              out.push({ lines, open: true, stroke: INK.bg, w: 0.55, opacity: 0.75 });
            }
          }
          return out;
        },
      };
    },
  };
}

/** Square steel tube, w wide along `flatTo` and h the other way. */
export function beam(a: V3, b: V3, w = 2.2, h = w, color: string = INK.frame, opts: { bleed?: boolean } = {}): Solid {
  const axis = unit(sub(b, a));
  const u = Math.abs(axis[2]) > 0.9 ? across([1, 0, 0], axis) : across([0, 0, 1], axis);
  const v = cross(axis, u);
  return box(lerp(a, b, 0.5), scale(sub(b, a), 0.5), scale(u, w / 2), scale(v, h / 2), color, opts);
}

/** Cushion from a to b, `width` wide across the lifter. */
export function pad(a: V3, b: V3, width: number, thick = 2.6, color: string = INK.pad): Solid {
  const axis = unit(sub(b, a));
  const u = across([0, 0, 1], axis);
  const v = cross(axis, u);
  const round = Math.min(0.9, thick * 0.35);
  return box(
    lerp(a, b, 0.5), scale(axis, len(sub(b, a)) / 2 - round), scale(v, thick / 2 - round), scale(u, width / 2 - round), color, { round },
  );
}

/** Disc between two points on its axle: plates, wheels and dumbbell heads. */
export function disc(a: V3, b: V3, r: number, color: string, opts: { rim?: number; hub?: number; spokes?: number; spin?: number } = {}): Solid {
  return {
    project(cam) {
      const axis = unit(sub(b, a));
      const u = across(Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, -1, 0], axis);
      const v = cross(axis, u);
      const count = r > 5 ? 28 : 16;
      const [ca, cb, cu, cv, cw] = [cam(a), cam(b), cam(u), cam(v), cam(axis)];
      const circle = (at: V3, radius: number): V3[] =>
        Array.from({ length: count }, (_, i) => {
          const t = (i / count) * 2 * Math.PI;
          return add(add(at, cu, radius * Math.cos(t)), cv, radius * Math.sin(t));
        });
      const front = cw[2] >= 0 ? cb : ca;
      const normal = cw[2] >= 0 ? cw : scale(cw, -1);
      const outline = flat([...circle(ca, r), ...circle(cb, r)]);
      const ring = (k: number): P2[][] => [circle(front, r * k).map((p): P2 => [p[0], p[1]])];
      return {
        pieces: [outline],
        depth([x, y]) {
          const cap = normal[2] > 0.02 ? front[2] - (normal[0] * (x - front[0]) + normal[1] * (y - front[1])) / normal[2] : Infinity;
          const [px, py] = [x - ca[0], y - ca[1]];
          const [au, av] = [px * cu[0] + py * cu[1], px * cv[0] + py * cv[1]];
          const A = cu[2] ** 2 + cv[2] ** 2;
          const B = au * cu[2] + av * cv[2];
          const root = B * B - A * (au * au + av * av - r * r);
          const wall = A > 1e-4 ? ca[2] + (Math.sqrt(Math.max(0, root)) - B) / A : Infinity;
          const d = Math.min(cap, wall);
          return Number.isFinite(d) ? d : front[2];
        },
        mid: (ca[2] + cb[2]) / 2,
        paint() {
          const out: Paint[] = [
            { lines: [outline], soft: true, stroke: INK.bg, w: OUTLINE },
            { lines: [outline], soft: true, fill: shade(color, 0.6) },
            { lines: ring(1), soft: true, fill: shade(color, Math.max(0.92, lit(normal))) },
          ];
          if (normal[2] > 0.12) {
            if (opts.rim) out.push({ lines: ring(opts.rim), soft: true, stroke: INK.bg, w: 0.7, opacity: 0.5 });
            for (let i = 0; i < (opts.spokes ?? 0); i++) {
              const t = ((i / opts.spokes! + (opts.spin ?? 0)) * 2 * Math.PI);
              const at = (k: number): P2 => {
                const p = add(add(front, cu, r * k * Math.cos(t)), cv, r * k * Math.sin(t));
                return [p[0], p[1]];
              };
              out.push({ lines: [[at(0.22), at((opts.rim ?? 0.8) - 0.06)]], open: true, stroke: INK.bg, w: 0.9, opacity: 0.55 });
            }
            if (opts.hub) out.push({ lines: ring(opts.hub), soft: true, fill: INK.bg, opacity: 0.8 });
          }
          return out;
        },
      };
    },
  };
}

/** Flat sign on a surface, visible only from its front. */
export function decal(points: V3[], normal: V3, color: string): Solid {
  return {
    project(cam) {
      const seen = points.map(cam);
      const n = cam(normal);
      const visible = n[2] > 0.1;
      const at = seen[0];
      return {
        pieces: visible ? [flat(seen)] : [],
        depth: ([x, y]) => at[2] - (n[0] * (x - at[0]) + n[1] * (y - at[1])) / n[2],
        mid: at[2],
        paint: () => (visible ? [{ lines: [seen.map((p): P2 => [p[0], p[1]])], soft: true, fill: color }] : []),
      };
    },
  };
}

// ---------------------------------------------------------------- what hides what

type Bounds = readonly [number, number, number, number];
const boundsOf = (points: P2[]): Bounds => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
};
const apart = (a: Bounds, b: Bounds) => a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3];

/** Common part of two convex outlines that turn the same way. */
function overlap(a: P2[], b: P2[]): P2[] {
  let out = a;
  for (let i = 0; i < b.length && out.length; i++) {
    const [p, q] = [b[i], b[(i + 1) % b.length]];
    const inside = (c: P2) => (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]);
    const next: P2[] = [];
    out.forEach((c, k) => {
      const d = out[(k + 1) % out.length];
      const [sc, sd] = [inside(c), inside(d)];
      if (sc >= 0) next.push(c);
      if (sc * sd < 0) next.push([c[0] + ((d[0] - c[0]) * sc) / (sc - sd), c[1] + ((d[1] - c[1]) * sc) / (sc - sd)]);
    });
    out = next;
  }
  return out;
}
const areaOf = (p: P2[]) => Math.abs(p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0)) / 2;

export interface Placed {
  id?: string;
  shape: Shape;
  bounds: Bounds;
  pieceBounds: Bounds[];
  fixed: boolean;
}
export function place(solid: Solid, cam: Camera, fixed = false): Placed {
  const shape = solid.project(cam);
  return { id: solid.id, shape, bounds: boundsOf(shape.pieces.flat()), pieceBounds: shape.pieces.map(boundsOf), fixed };
}

/** How much nearer a is than b where they overlap, or 0 when they do not. */
function nearer(a: Placed, b: Placed): number {
  if (apart(a.bounds, b.bounds)) return 0;
  let best: P2[] = [];
  let size = 0.12;
  a.shape.pieces.forEach((p, i) => {
    if (apart(a.pieceBounds[i], b.bounds)) return;
    b.shape.pieces.forEach((q, k) => {
      if (apart(a.pieceBounds[i], b.pieceBounds[k])) return;
      const common = overlap(p, q);
      const area = common.length > 2 ? areaOf(common) : 0;
      if (area > size) [best, size] = [common, area];
    });
  });
  if (!best.length) return 0;
  const c = best.reduce<P2>((s, p) => [s[0] + p[0] / best.length, s[1] + p[1] / best.length], [0, 0]);
  const step = Math.max(1, Math.floor(best.length / 5));
  let most = 0;
  for (const p of [c, ...best.filter((_, i) => i % step === 0).map((q): P2 => [(q[0] + c[0]) / 2, (q[1] + c[1]) / 2])]) {
    const gap = a.shape.depth(p) - b.shape.depth(p);
    if (Math.abs(gap) > Math.abs(most)) most = gap;
  }
  return most;
}

/** Sorts solids from back to front. Results between two fixed solids are kept in `memo`. */
export function backToFront(items: Placed[], memo: Map<Placed, Map<Placed, number>> = new Map()): Placed[] {
  const count = items.length;
  const waits = new Array<number>(count).fill(0);
  const covers: number[][] = items.map(() => []);
  for (let i = 0; i < count; i++) {
    for (let k = i + 1; k < count; k++) {
      const [a, b] = [items[i], items[k]];
      let gap: number | undefined;
      if (a.fixed && b.fixed) {
        const row = memo.get(a) ?? new Map<Placed, number>();
        memo.set(a, row);
        gap = row.get(b) ?? nearer(a, b);
        row.set(b, gap);
      } else gap = nearer(a, b);
      if (!gap) continue;
      const [back, front] = gap > 0 ? [k, i] : [i, k];
      covers[back].push(front);
      waits[front]++;
    }
  }
  // Nothing behind it is still waiting. If solids overlap in a circle, the farthest one goes first.
  const before = (i: number, k: number) =>
    (waits[i] > 0) === (waits[k] > 0) ? items[i].shape.mid < items[k].shape.mid : waits[i] === 0;
  const left = new Set(items.map((_, i) => i));
  const out: Placed[] = [];
  while (left.size) {
    let pick = -1;
    for (const i of left) if (pick < 0 || before(i, pick)) pick = i;
    left.delete(pick);
    out.push(items[pick]);
    for (const i of covers[pick]) waits[i]--;
  }
  return out;
}
