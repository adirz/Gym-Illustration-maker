import { INK, beam, box, disc, pad, pipe, tube, type Solid } from './solids.js';
import { FLOOR, add, lerp, scale, sub, unit, type V3 } from './space.js';

/** Gym equipment at its real size (1 unit is about 2.5 cm). Amber always marks the load you move. */

// ---------------------------------------------------------------- free weights

/** Plates on a horizontal axle, outer side towards `side`. */
export const plates = (at: V3, side: 1 | -1, r = 9, thick = 2.2): Solid[] => [
  disc(add(at, [0, 0, -side * thick / 2]), add(at, [0, 0, side * thick / 2]), r, INK.load, { rim: 0.72, hub: 0.16 }),
];

/** Plates and the sleeves that stick out past them, on both ends of a bar. */
const ends = (at: V3, inner: number, half: number, r: number): Solid[] =>
  ([1, -1] as const).flatMap((s) => [
    ...plates(add(at, [0, 0, s * inner]), s, r),
    tube(add(at, [0, 0, s * (inner + 1.1)]), add(at, [0, 0, s * half]), 0.95, INK.load),
  ]);

/** Straight barbell across the lifter. */
export function barbell(at: V3, opts: { r?: number; half?: number; plate?: boolean } = {}): Solid[] {
  const { r = 9, half = 32 } = opts;
  const inner = half - 7;
  return [tube(add(at, [0, 0, -inner]), add(at, [0, 0, inner]), 0.65, INK.load), ...ends(at, inner, half, r)];
}

/** Cambered curl bar. */
export function ezBar(at: V3, r = 6.4, half = 23): Solid[] {
  const p = (z: number, dy: number): V3 => add(at, [0, dy, z]);
  return [
    ...pipe([p(5 - half, 0), p(-11, 0), p(-7.4, -1.6), p(-3.4, 1), p(0, -0.6), p(3.4, 1), p(7.4, -1.6), p(11, 0), p(half - 5, 0)], 0.65, INK.load),
    ...ends(at, half - 5, half, r),
  ];
}

/** Dumbbell held in the middle of its handle. */
export function dumbbell(at: V3, along: V3 = [0, 0, 1], size = 1): Solid[] {
  const u = unit(along);
  const end = (k: number) => add(at, u, k * size);
  return [
    tube(end(-3), end(3), 0.7 * size, INK.load),
    disc(end(-6.4), end(-2.9), 3.1 * size, INK.load, { rim: 0.6 }),
    disc(end(2.9), end(6.4), 3.1 * size, INK.load, { rim: 0.6 }),
  ];
}

// ---------------------------------------------------------------- benches and seats

export const BENCH = 70;
const foot = (x: number, half = 7): Solid => beam([x, FLOOR - 1, -half], [x, FLOOR - 1, half], 2);

/** Flat bench. y is the top of the cushion. */
export const flatBench = (from: number, to: number, y = BENCH): Solid[] => [
  pad([from, y + 1.5, 0], [to, y + 1.5, 0], 11.5, 3),
  beam([from + 4, y + 4, 0], [to - 4, y + 4, 0], 2.4),
  ...[from + 6, to - 6].flatMap((x) => [beam([x, y + 4, 0], [x, FLOOR - 1, 0], 2.4), foot(x)]),
];

/** Cushion behind a leaning torso: `hip` and `lean` of the pose it supports. */
export function backrest(hip: V3, lean: number, opts: { from?: number; to?: number; width?: number } = {}): { solid: Solid; low: V3; high: V3 } {
  const a = (lean * Math.PI) / 180;
  const [up, fwd]: V3[] = [[Math.sin(a), -Math.cos(a), 0], [Math.cos(a), Math.sin(a), 0]];
  const base = add([hip[0], hip[1], 0], fwd, -6.2);
  const [low, high] = [add(base, up, opts.from ?? -1), add(base, up, opts.to ?? 25)];
  return { solid: pad(low, high, opts.width ?? 11.5, 3), low, high };
}

/** Seat cushion under the hips on a post. */
export const seat = (hip: V3, opts: { front?: number; back?: number; post?: boolean; width?: number } = {}): Solid[] => {
  const y = hip[1] + 6;
  const x = hip[0] + 2;
  return [
    pad([hip[0] - (opts.back ?? 4), y, 0], [hip[0] + (opts.front ?? 11), y, 0], opts.width ?? 12, 3),
    ...(opts.post === false ? [] : [beam([x, y + 1.5, 0], [x, FLOOR - 1, 0], 2.8), foot(x)]),
  ];
};

/** Adjustable bench set to an incline. */
export function inclineBench(hip: V3, lean: number): Solid[] {
  const rest = backrest(hip, lean, { to: 29 });
  const hinge: V3 = [hip[0] - 3, hip[1] + 9, 0];
  const strut = lerp(rest.low, rest.high, 0.6);
  return [
    rest.solid,
    ...seat(hip, { post: false }),
    beam([hip[0] - 22, FLOOR - 1, 0], [hip[0] + 11, FLOOR - 1, 0], 2.6),
    beam(hinge, [hip[0] + 6, FLOOR - 1, 0], 2.4),
    beam(strut, [hip[0] - 14, FLOOR - 1, 0], 2.2),
    foot(hip[0] - 22), foot(hip[0] + 11),
  ];
}

// ---------------------------------------------------------------- frames

/** Upright on the floor. */
export const post = (x: number, z: number, top: number, w = 2.6): Solid => beam([x, FLOOR, z], [x, top, z], w);

/** Two uprights with hooks that hold a bar. */
export const rack = (x: number, top: number, hook: number, z = 20): Solid[] =>
  [1, -1].flatMap((s) => [
    post(x, s * z, top),
    beam([x - 8, FLOOR - 1, s * z], [x + 8, FLOOR - 1, s * z], 2.4),
    beam([x + 1, hook, s * z], [x + 4.4, hook, s * z], 1.6),
    beam([x + 4.4, hook + 0.6, s * z], [x + 4.4, hook - 2.6, s * z], 1.4),
  ]);

/** Weight stack in its frame. `lift` is how far the chosen plates are raised. */
export function stack(x: number, z: number, lift = 0, opts: { top?: number; along?: 'x' | 'z' } = {}): { fixed: Solid[]; load: Solid[] } {
  const top = opts.top ?? 34;
  const across: V3 = opts.along === 'x' ? [1, 0, 0] : [0, 0, 1];
  const deep: V3 = opts.along === 'x' ? [0, 0, 1] : [1, 0, 0];
  const [low, mid, high] = [FLOOR - 2, FLOOR - 14, FLOOR - 26];
  const at = (y: number, k = 0): V3 => add([x, y, z], across, k);
  const slab = (y0: number, y1: number, color: string, stripes: number) =>
    box(at((y0 + y1) / 2), scale(across, 5), [0, (y0 - y1) / 2, 0], scale(deep, 2.6), color, { stripes });
  return {
    fixed: [
      beam(at(FLOOR, 7.6), at(top, 7.6), 2.2),
      beam(at(FLOOR, -7.6), at(top, -7.6), 2.2),
      beam(at(top, -8.7), at(top, 8.7), 2.4),
      beam(at(FLOOR - 1, -8.7), at(FLOOR - 1, 8.7), 2.4),
      slab(low, mid, INK.rubber, 5),
      ...[3, -3].map((k) => tube(at(mid, k), at(top, k), 0.4, INK.cable)),
    ],
    load: [slab(mid - lift, high - lift, INK.load, 5)],
  };
}

export const pulley = (at: V3, axis: V3 = [0, 0, 1], r = 2.6): Solid =>
  disc(add(at, axis, -0.7), add(at, axis, 0.7), r, INK.cable, { rim: 0.62, hub: 0.2 });
export const cable = (...points: V3[]): Solid[] => pipe(points, 0.32, INK.cable);

/**
 * Cable column with an arm that carries the pulley at `wheel`. The column stands behind the
 * wheel, away from the lifter, in the direction of `back`.
 */
export function cableColumn(wheel: V3, back: V3 = [1, 0, 0], opts: { top?: number; lift?: number } = {}): { fixed: Solid[]; load: Solid[] } {
  const top = opts.top ?? 6;
  const alongX = Math.abs(back[0]) > 0.5;
  const base = add([wheel[0], 0, wheel[2]], back, 10);
  const tower = stack(base[0], base[2], opts.lift, { top, along: alongX ? 'z' as const : 'x' });
  const mast = add(base, back, -3.4);
  return {
    fixed: [
      ...tower.fixed,
      beam([mast[0], FLOOR, mast[2]], [mast[0], top, mast[2]], 1.8),
      box([mast[0], wheel[1], mast[2]], [1.8, 0, 0], [0, 3, 0], [0, 0, 1.8], INK.pad),
      beam([mast[0], wheel[1], mast[2]], add(wheel, back, 0.5), 1.8, 1.8),
      pulley(wheel, alongX ? [0, 0, 1] : [1, 0, 0]),
    ],
    load: tower.load,
  };
}

/** Smith machine: a bar fixed to two upright rails. */
export function smith(x: number, y: number, opts: { r?: number; top?: number } = {}): { fixed: Solid[]; load: Solid[] } {
  const { r = 7.5, top = 4 } = opts;
  const z = 21;
  return {
    fixed: [1, -1].flatMap((s) => [
      tube([x, FLOOR - 1, s * z], [x, top, s * z], 0.7, INK.cable),
      beam([x - 5, FLOOR, s * z], [x - 5, top, s * z], 2.8),
      beam([x - 12, FLOOR - 1, s * z], [x + 8, FLOOR - 1, s * z], 2.4),
      beam([x - 6, top, s * z], [x + 1, top, s * z], 2.4),
    ]).concat(beam([x - 5, top, -z], [x - 5, top, z], 2.4)),
    load: [
      tube([x, y, -26], [x, y, 26], 0.65, INK.load),
      ...ends([x, y, 0], 26, 31, r),
      ...[1, -1].map((s) => box([x, y, s * z], [1.7, 0, 0], [0, 2.6, 0], [0, 0, 1.3], INK.load)),
    ],
  };
}

/** Handle that a single hand holds, with its strap to a cable coming from `from`. */
export function stirrup(hand: V3, from: V3, across: V3 = [0, 0, 1]): Solid[] {
  const u = unit(sub(from, hand));
  const tip = add(hand, u, 5);
  const [a, b] = [add(hand, across, 2.7), add(hand, across, -2.7)];
  return [tube(a, b, 0.8, INK.load), tube(a, tip, 0.35, INK.load), tube(b, tip, 0.35, INK.load), ...cable(tip, from)];
}

/** Round pad that turns on a lever, across the lifter. */
export const roller = (at: V3, half = 8, r = 2.6, color: string = INK.load): Solid =>
  disc(add(at, [0, 0, -half]), add(at, [0, 0, half]), r, color, { hub: 0.25 });

/** The same equipment on the lifter's right (k = 1) and left (k = -1). */
export const pair = (draw: (k: 1 | -1) => Solid[]): Solid[] => [...draw(1), ...draw(-1)];

/** Straight grip held in one hand. */
export const grip = (hand: V3, along: V3 = [0, 0, 1], half = 3.4): Solid => tube(add(hand, along, -half), add(hand, along, half), 0.85, INK.load);

/** Rope with two ends, clipped to a cable. */
export const rope = (right: V3, left: V3, clip: V3): Solid[] =>
  [right, left].flatMap((hand) => {
    const u = unit(sub(hand, clip));
    return [tube(clip, add(hand, u, 1.5), 0.6, INK.load), tube(add(hand, u, 1.5), add(hand, u, 3.4), 1.2, INK.load)];
  });

/** Bench that stands across the lifter, for a back or a foot. */
export const crossBench = (x: number, y = BENCH): Solid[] => [
  box([x, y + 1.5, 0], [5, 0, 0], [0, 0.8, 0], [0, 0, 17], INK.pad, { round: 0.7 }),
  ...pair((k) => [beam([x, y + 3, k * 11], [x, FLOOR - 1, k * 11], 2.4), beam([x - 6, FLOOR - 1, k * 11], [x + 6, FLOOR - 1, k * 11], 2)]),
];

/** Exercise mat under someone lying or kneeling. */
export const mat = (from: number, to: number, half = 12): Solid =>
  box([(from + to) / 2, FLOOR - 0.3, 0], [(to - from) / 2, 0, 0], [0, 0.4, 0], [0, 0, half], INK.pad);
