import { lifter, type Heat, type Pose } from './body.js';
import { INK, backToFront, place, type Paint, type Placed, type Solid } from './solids.js';
import { FLOOR, camera, mix, type Camera, type P2, type V3 } from './space.js';

/** One exercise: where the viewer stands, the equipment, and the lifter at every moment of a rep. */
export interface Move {
  /** Viewer: degrees around the lifter (0 right side, 90 face, -90 back) and degrees from above. */
  view: readonly [yaw: number, pitch: number];
  /** Equipment that stays put. */
  fixed?: Solid[];
  /**
   * The rep: 0 is the start with the muscle stretched, 1 the end of the effort. For movements
   * with `loop`, the position within one round.
   */
  at: (t: number) => Frame;
  /** Position that best identifies the exercise, used for the small picture. */
  still?: number;
  /** Milliseconds per round for movements that go round, such as walking. */
  loop?: number;
  /** The point whose path the arrow shows. The sketch finds a place beside the lifter for it. */
  arrow?: (t: number) => V3;
}
export interface Frame {
  pose: Pose;
  /** Everything that moves with the lifter. */
  load?: Solid[];
}

const REST = 0.5;
const SHORTEST = 13;
const samples = (move: Move) => (move.loop ? [0, 0.25, 0.5, 0.75] : [0, 0.33, 0.67, 1]);

/** Draws one exercise for one set of muscles. Work that does not change between frames is kept. */
export class Sketcher {
  private readonly cam: Camera;
  private readonly fixed: Placed[];
  private readonly memo = new Map<Placed, Map<Placed, number>>();
  private readonly path: P2[];
  /** Visible square: left, top, size. */
  readonly box: readonly [number, number, number];

  constructor(readonly move: Move, private readonly heat: Heat) {
    this.cam = camera(...move.view);
    this.fixed = (move.fixed ?? []).filter((s) => !s.bleed).map((s) => place(s, this.cam, true));
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    const moving = samples(move).flatMap((t) => this.moving(t));
    for (const { bounds } of [...this.fixed, ...moving]) {
      x0 = Math.min(x0, bounds[0]); y0 = Math.min(y0, bounds[1]); x1 = Math.max(x1, bounds[2]); y1 = Math.max(y1, bounds[3]);
    }
    this.path = this.arrowPath([x0, y0, x1, y1]);
    for (const [x, y] of this.path) {
      x0 = Math.min(x0, x - 3); y0 = Math.min(y0, y - 3); x1 = Math.max(x1, x + 3); y1 = Math.max(y1, y + 3);
    }
    const size = Math.max(x1 - x0, y1 - y0) + 5;
    this.box = [(x0 + x1 - size) / 2, (y0 + y1 - size) / 2, size];
  }

  private moving(t: number): Placed[] {
    const { pose, load = [] } = this.move.at(t);
    return [...lifter(pose, this.heat), ...load].map((s) => place(s, this.cam));
  }

  private floor(): Paint {
    const { pose } = this.move.at(REST);
    const points = Array.from({ length: 40 }, (_, i): P2 => {
      const a = (i / 40) * 2 * Math.PI;
      const p = this.cam([pose.hip[0] + 6 + 46 * Math.cos(a), FLOOR, 46 * Math.sin(a)]);
      return [p[0], p[1]];
    });
    return { lines: [points], soft: true, fill: '#101a2d' };
  }

  private solids(items: Placed[]): Paint[] {
    const drawn = new Set<string>();
    return backToFront(items, this.memo).flatMap(({ id, shape }) => {
      const paints = shape.paint(drawn);
      if (id) drawn.add(id);
      return paints;
    });
  }

  /** Path of the arrow, moved to the nearest free place beside the lifter. */
  private arrowPath(bounds: readonly [number, number, number, number]): P2[] {
    const { arrow, still = 1 } = this.move;
    if (!arrow) return [];
    const raw = Array.from({ length: 9 }, (_, i): P2 => {
      const p = this.cam(arrow(i / 8));
      return [p[0], p[1]];
    });
    // Short movements, such as calf raises, still get an arrow that can be seen
    const [a, m, b] = [raw[0], raw[4], raw[8]];
    const grow = Math.min(4, Math.max(1, SHORTEST / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)));
    const points = raw.map((p): P2 => [m[0] + (p[0] - m[0]) * grow, m[1] + (p[1] - m[1]) * grow]);

    const taken = new Occupied(bounds);
    for (const p of this.moving(1 - still)) taken.add(p, 0.7);
    for (const p of this.fixed) taken.add(p, 1.6);
    for (const p of this.moving(still)) taken.add(p, 4);
    let best = { cost: Infinity, x: 0, y: 0 };
    for (let far = 0; far <= 42; far += 3) {
      for (let i = 0; i < (far ? 16 : 1); i++) {
        const [x, y] = [far * Math.cos((i * Math.PI) / 8), far * Math.sin((i * Math.PI) / 8)];
        const outside = points.reduce((sum, p) => sum + Math.max(0, bounds[0] - p[0] - x, p[0] + x - bounds[2], bounds[1] - p[1] - y, p[1] + y - bounds[3]), 0) / points.length;
        const cost = points.reduce((sum, p) => sum + taken.near(p[0] + x, p[1] + y), 0) + far * 0.22 + outside * 0.5;
        if (cost < best.cost) best = { cost, x, y };
      }
    }
    return points.map((p): P2 => [p[0] + best.x, p[1] + best.y]);
  }

  private arrow(): Paint[] {
    const points = this.path;
    if (!points.length) return [];
    const [end, before] = [points[points.length - 1], points[points.length - 3]];
    const angle = Math.atan2(end[1] - before[1], end[0] - before[0]);
    const size = this.box[2] * 0.06;
    const barb = (turn: number): P2 => [end[0] + size * Math.cos(angle + turn), end[1] + size * Math.sin(angle + turn)];
    const arrow = { lines: [points, [barb(2.5), end, barb(-2.5)]], open: true };
    return [{ ...arrow, stroke: INK.bg, w: size * 0.8 }, { ...arrow, stroke: '#f8fafc', w: size * 0.42 }];
  }

  /** The rep at one moment. */
  frame(t: number): Paint[] {
    return [this.floor(), ...this.solids([...this.fixed, ...this.moving(t)])];
  }

  /** The defining position with the other end of the rep as a shadow behind it, and the direction of the effort. */
  still(): Paint[] {
    const main = this.move.still ?? 1;
    const ghost = this.move.loop
      ? []
      : backToFront(this.moving(mix(1, 0, main))).flatMap(({ shape }) =>
          shape.pieces.map((p) => ({ lines: [p], fill: '#26344d', stroke: '#26344d', w: 0.2 })),
        );
    return [this.floor(), ...ghost, ...this.solids([...this.fixed, ...this.moving(main)]), ...this.arrow()];
  }
}

/** Coarse map of what is drawn where. */
class Occupied {
  private static readonly CELL = 2;
  private static readonly EDGE = 48;
  private readonly columns: number;
  private readonly cells: Float32Array;

  constructor(private readonly bounds: readonly [number, number, number, number]) {
    const { CELL, EDGE } = Occupied;
    this.columns = Math.ceil((bounds[2] - bounds[0] + 2 * EDGE) / CELL);
    this.cells = new Float32Array(this.columns * Math.ceil((bounds[3] - bounds[1] + 2 * EDGE) / CELL));
  }

  add({ shape }: Placed, weight: number): void {
    const { CELL, EDGE } = Occupied;
    const [left, top] = [this.bounds[0] - EDGE, this.bounds[1] - EDGE];
    for (const piece of shape.pieces) {
      const [xs, ys] = [piece.map((p) => p[0]), piece.map((p) => p[1])];
      // Thin pieces still take the cells they pass through
      const column = (x: number) => Math.floor((x - left) / CELL);
      const row = (y: number) => Math.floor((y - top) / CELL);
      for (let r = row(Math.min(...ys)); r <= row(Math.max(...ys)); r++) {
        for (let c = column(Math.min(...xs)); c <= column(Math.max(...xs)); c++) {
          const at = r * this.columns + c;
          if (this.cells[at] < weight && touches(piece, left + (c + 0.5) * CELL, top + (r + 0.5) * CELL, CELL * 0.7)) this.cells[at] = weight;
        }
      }
    }
  }

  /** How much is in the way of an arrow that passes here. */
  near(x: number, y: number): number {
    const { CELL, EDGE } = Occupied;
    const [c, r] = [Math.floor((x - this.bounds[0] + EDGE) / CELL), Math.floor((y - this.bounds[1] + EDGE) / CELL)];
    let sum = 0;
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) sum += this.cells[(r + i) * this.columns + c + k] ?? 0;
    return sum / 9;
  }
}
/** Whether a point lies in a convex outline or within `reach` of it. */
function touches(piece: P2[], x: number, y: number, reach: number): boolean {
  let [left, right] = [true, true];
  piece.forEach((a, i) => {
    const b = piece[(i + 1) % piece.length];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const side = (dx * (y - a[1]) - dy * (x - a[0])) / (Math.hypot(dx, dy) || 1);
    if (side < -reach) left = false;
    if (side > reach) right = false;
  });
  return left || right;
}

const REP = { effort: 1050, top: 400, lower: 1450, rest: 300 };
const ease = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};
/** Milliseconds of one rep or round. */
export const repLength = (move: Pick<Move, 'loop'>): number => move.loop ?? REP.effort + REP.top + REP.lower + REP.rest;
/** Where the movement is after some time: a firm effort, a short hold, a slower way back. */
export function positionAt(move: Pick<Move, 'loop'>, ms: number): number {
  if (move.loop) return (ms % move.loop) / move.loop;
  const { effort, top, lower } = REP;
  const x = ms % repLength(move);
  return ease(x / effort) - ease((x - effort - top) / lower);
}
