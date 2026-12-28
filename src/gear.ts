import type { Arm, Joints, Trunk } from './body.js';
import {
  barbell, cable, cableColumn, crossBench, dumbbell, ezBar, flatBench, grip, inclineBench, backrest, pair, plates, post, pulley, rack, roller, rope, seat, smith, stack,
} from './parts.js';
import { CM, X0, onTorso, type Rig } from './rig.js';
import { INK, ball, beam, box, disc, loft, pad, pipe, tube, type Solid } from './solids.js';
import type { Gear, GearOf, GearType, Point } from './spec.js';
import { FLOOR, add, across, cross, dist, flip, heading, len, lerp, mix, scale, sub, swing, unit, type V3 } from './space.js';

/**
 * Draws every kind of equipment around a body that is already in its place. `plan` runs first and
 * tells the body about grips, rails and foot plates; `draw` then fits the machine to the joints.
 */

export interface Scene {
  rig: Rig;
  at: (t: number) => Joints;
  start: Joints;
  end: Joints;
}
interface Drawn { fixed?: Solid[]; load?: (t: number) => Solid[] }
interface Kind<T extends GearType> {
  plan?: (g: GearOf<T>, rig: Rig) => void;
  draw: (g: GearOf<T>, s: Scene) => Drawn;
}

type K = 1 | -1;
const lower = (y: number) => FLOOR - y * CM;
const hold = (hand: V3, elbow: V3): Arm => ({ hand, elbow });
const middle = (a: V3, b: V3): V3 => lerp(a, b, 0.5);
const hands = (j: Joints): V3 => middle(j.arm.hand, j.armL.hand);
/** Piece of a thin rope, without an outline so that many pieces look like one. */
const thread = (a: V3, b: V3): Solid => {
  const u = across([0.3, 0.9, 0.2], unit(sub(b, a)));
  const v = cross(unit(sub(b, a)), u);
  const ring = (at: V3) => ({ at, u: scale(u, 0.5), v: scale(v, 0.5), ball: true });
  return loft([ring(a), ring(b)], INK.load, { plain: true });
};
/** Middle between the ankles. */
const feet = (j: Joints): V3 => middle(j.leg.ankle, j.legL.ankle);
const flat = (p: V3): V3 => [p[0], p[1], 0];
const at = (p: V3, z: number): V3 => [p[0], p[1], z];
const base = (from: number, to: number, w = 2.8): Solid => beam([from, FLOOR - 1, 0], [to, FLOOR - 1, 0], w);
const foot = (x: number, half: number): Solid => beam([x, FLOOR - 1, -half], [x, FLOOR - 1, half], 2.4);
/** Plates loaded on both sides of a machine part. */
const sidePlates = (p: V3, z: number, r = 8): Solid[] =>
  pair((k) => [tube(at(p, k * (z - 4)), at(p, k * (z + 4)), 0.9, INK.load), ...plates(at(p, k * z), k, r)]);

const onBack = (j: Trunk): V3 => flat(onTorso(j, 1.6, -5));
const onFront = (j: Trunk): V3 => flat(onTorso(j, -0.6, 6.4));
const onElbows = (j: Trunk): V3 => flat(onTorso(j, -9.6, 7.4));
const onHips = (j: Trunk): V3 => flat(add(add(j.hip, j.up, 1.4), j.fwd, 6.6));
const holdBack = (j: Trunk, k: K): Arm => hold(add(onBack(j), [0.6, 0, k * 14]), [-0.7, 1, 0.1 * k]);
/** Handles in front of the shoulders of a squat machine. */
const holdPads = (j: Trunk, k: K): Arm => hold(onTorso(j, 4.4, 9, k * 9), [0.4, 1, 0.8 * k]);

/** A bar for both hands: the hands share one height and one width. */
function oneBar(rig: Rig, width?: number): void {
  const hand = rig.joints(0).arm.hand;
  rig.grip = width ?? Math.max(2.6, Math.abs(hand[2]));
  rig.forget();
}

const alongOf = (gripKind: string | undefined, j: Joints, k: K): V3 => {
  const arm = k === 1 ? j.arm : j.armL;
  if (gripKind === 'along') return [1, 0, 0];
  if (gripKind !== 'square') return [0, 0, 1];
  // Palms face each other: the handle stays square to the forearm
  const fore = unit(sub(arm.hand, arm.elbow));
  return across(Math.abs(fore[0]) > 0.98 ? [0, -1, 0] : [1, 0, 0], fore);
};

/** Bell with a handle, hanging from the hand along `down`. */
const kettle = (hand: V3, down: V3 = [0, 1, 0]): Solid[] => {
  const p = (far: number, z: number): V3 => add(add(hand, down, far), [0, 0, z]);
  return [ball(p(6.6, 0), 3.9, INK.load), ...pipe([p(4.4, -2.6), p(0.4, -2.2), p(0.4, 2.2), p(4.4, 2.6)], 0.75, INK.load)];
};

const holdsFrame = (rig: Rig): boolean => { const { arm } = rig.frames[0]; return 'hand' in arm && arm.hand === 'on_frame'; };
/** Two hands at one tower in front share a bar unless something else is named. */
const handleOf = (g: GearOf<'cable'>, rig: Rig) => g.handle ?? (g.from === 'front' && !rig.spec.start.leftArm ? 'bar' : 'handle');
/** Where a cable or band comes from. */
function origin(g: { from: string; height?: number; distance?: number }, s: Scene): { wheel: V3; back: V3 } {
  const x = s.start.hip[0];
  const z = Math.max(s.start.arm.hand[2], 8);
  const y = lower(g.height ?? 115);
  const d = (g.distance ?? { front: 92, behind: 92, both_sides: 100, right: 75, left: 75, above: 0 }[g.from]!) * CM;
  switch (g.from) {
    case 'behind': return { wheel: [x - d, y, 0], back: [-1, 0, 0] };
    case 'right': return { wheel: [x + 4, y, d], back: [0, 0, 1] };
    case 'left': return { wheel: [x + 4, y, -d], back: [0, 0, -1] };
    case 'both_sides': return { wheel: [x - 2, y, d], back: [0, 0, 1] };
    case 'above': return { wheel: [hands(s.start)[0], Math.min(y, hands(s.start)[1] - 26), 0], back: [1, 0, 0] };
    default: return { wheel: [holdsFrame(s.rig) ? s.start.arm.hand[0] + 0.6 : Math.max(x + d, s.start.arm.hand[0] + 12), y, z * 0], back: [1, 0, 0] };
  }
}

/** What the hands hold at the end of a cable. Returns the point where the cable starts. */
function handle(kind: string, j: Joints, towards: V3): { solids: Solid[]; clip: V3 } {
  const mid = hands(j);
  const pull = unit(sub(towards, mid));
  const bar = (half: number, r = 0.8): Solid => tube(add(mid, [0, 0, -half]), add(mid, [0, 0, half]), r, INK.load);
  switch (kind) {
    case 'rope': {
      const clip = add(mid, pull, 10.5);
      return { solids: rope(j.arm.hand, j.armL.hand, clip), clip };
    }
    case 'v_handle': {
      const clip = add(mid, pull, 6);
      const along = across([1, 0, 0], pull);
      return {
        solids: [j.arm.hand, j.armL.hand].flatMap((h) => [tube(add(h, along, -3), add(h, along, 3), 0.8, INK.load), tube(add(h, along, 3), clip, 0.5, INK.load), tube(add(h, along, -3), clip, 0.5, INK.load)]),
        clip,
      };
    }
    case 'wide_bar': {
      const { arm: { hand: { 2: z } } } = j;
      const [x, y] = mid;
      return { solids: [...pipe([[x, y + 3, -z - 7.5], [x, y, -z - 0.5], [x, y - 1, -z + 3.5], [x, y - 1, z - 3.5], [x, y, z + 0.5], [x, y + 3, z + 7.5]], 0.75, INK.load), tube([x, y - 1, 0], add(mid, pull, 5), 0.7, INK.load)], clip: add(mid, pull, 5) };
    }
    default: return { solids: [bar(Math.max(14, j.arm.hand[2] + 3))], clip: mid };
  }
}

const strap = (hand: V3, from: V3): Solid[] => {
  const u = unit(sub(from, hand));
  const side = across(Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u);
  const tip = add(hand, u, 5);
  return [tube(add(hand, side, 2.7), add(hand, side, -2.7), 0.8, INK.load), tube(add(hand, side, 2.7), tip, 0.35, INK.load), tube(add(hand, side, -2.7), tip, 0.35, INK.load)];
};

// ---------------------------------------------------------------- machines with a turning arm

/** Pivot of an arm that carries a point from a to b on a circle. */
export function pivotFor(a: V3, b: V3, side: string, length: number): V3 {
  const chord = sub(flat(b), flat(a));
  const half = len(chord) / 2;
  const r = Math.max(length, half * 1.05);
  const towards: V3 = side === 'above' ? [0, -1, 0] : side === 'below' ? [0, 1, 0] : side === 'front' ? [1, 0, 0] : [-1, 0, 0];
  let n = across(towards, unit(chord));
  if (len(n) < 0.5) n = towards;
  return add(flat(middle(a, b)), n, Math.sqrt(r * r - half * half));
}
const angleTo = (from: V3, p: V3): number => (Math.atan2(from[1] - p[1], p[0] - from[0]) * 180) / Math.PI;
/** Angle b, written so that it is less than half a turn from a. */
const near = (a: number, b: number): number => a + ((((b - a + 180) % 360) + 360) % 360) - 180;

type Lever = GearOf<'lever'>;
const leverSide = (g: Lever) => g.pivot ?? 'behind';
const leverLength = (g: Lever) => (g.length ?? 85) * CM;
/** Path of the hands on a machine arm, worked out once from where the hands start and end. */
const paths = new WeakMap<Rig, { pivot: V3; r: number; from: number; to: number; z: [number, number] }>();

function handPath(g: Lever, rig: Rig) {
  const [a, b] = [rig.joints(0), rig.joints(1)];
  const pivot = pivotFor(a.arm.hand, b.arm.hand, leverSide(g), leverLength(g));
  const from = angleTo(pivot, a.arm.hand);
  return { pivot, r: dist(pivot, flat(a.arm.hand)), from, to: near(from, angleTo(pivot, b.arm.hand)), z: [a.arm.hand[2], b.arm.hand[2]] as [number, number] };
}

/** Frame that carries a pivot, and the weight stack beside it. */
function frameFor(g: Lever, s: Scene, pivot: V3, half: number): { fixed: Solid[]; stackAt: number | null } {
  const { hip } = s.start;
  const low = pivot[1] > FLOOR - 14;
  const ahead = pivot[0] > hip[0] + 13 && leverSide(g) !== 'above' && !low;
  if (g.weight === 'plates') {
    const sole = pivot[0] + (ahead ? 8 : -9);
    const reach = ahead ? hip[0] + 3 : Math.max(hip[0] + 8, pivot[0] + 10);
    return {
      stackAt: null,
      fixed: [
        ...pair((k) => [
          beam([sole, FLOOR - 1, k * (half - 1)], [pivot[0] - (ahead ? 0 : 0.6), pivot[1], k * (half - 5)], 2.8), beam([sole + (ahead ? 3 : -2), FLOOR - 1, k * (half - 1)], [reach, FLOOR - 1, k * (half - 1)], 2.6),
        ]),
        beam(at(pivot, -half - 2), at(pivot, half + 2), 3), beam([sole, FLOOR - 1, 1 - half], [sole, FLOOR - 1, half - 1], 2.6),
        ...(ahead ? [] : [beam(lerp([sole, FLOOR - 1, 0], pivot, 0.45), [hip[0] - 13, lerp([sole, FLOOR - 1, 0], pivot, 0.45)[1], 0], 2.4), beam(add(lerp([sole, FLOOR - 1, 0], pivot, 0.45), [0, 0, 3 - half]), add(lerp([sole, FLOOR - 1, 0], pivot, 0.45), [0, 0, half - 3]), 2.4)]),
      ],
    };
  }
  const front = g.stack ? g.stack === 'front' : ahead;
  const stackAt = front ? Math.max(pivot[0] + 14, hip[0] + 38) : Math.min(hip[0] - 27, pivot[0] - (leverSide(g) === 'behind' ? 6 : 12));
  const top = Math.max(8, Math.min(34, pivot[1]));
  const mast = low || front ? pivot[0] : Math.min(pivot[0], hip[0] - 13);
  return {
    stackAt,
    fixed: [
      ...stack(stackAt, 0, 0, { top }).fixed, base(Math.min(stackAt, hip[0]), Math.max(stackAt, hip[0] + 5)), beam(at(pivot, -half - 2), at(pivot, half + 2), 2.8),
      ...(low ? [] : [
        beam([mast, FLOOR - 1, 0], [mast, pivot[1], 0], 2.8), ...(Math.abs(mast - pivot[0]) > 2 ? [beam([mast, pivot[1], 0], pivot, 2.8)] : []),
        ...(Math.abs(stackAt - mast) > 8 ? [beam([stackAt, Math.max(top, pivot[1]), 0], [mast, Math.max(top, pivot[1]), 0], 2.4)] : []),
      ]),
    ],
  };
}
const lifted = (x: number | null, amount: number, pivotY: number): Solid[] => (x === null ? [] : stack(x, 0, 12 * amount, { top: Math.max(8, Math.min(34, pivotY)) }).load);

/** Machine arm at the shin: roller, side disc at the knee and the bar between them. */
function shinLever(s: Scene, behind: boolean): Drawn {
  const { hip, chest } = s.start;
  const front = s.rig.body === 'lying' || s.rig.body === 'face_down';
  const x = front ? chest[0] + 32 : hip[0] - 27;
  const turn = (t: number): Solid[] => {
    const leg = s.at(t).leg;
    const knee = flat(leg.knee);
    const shin = unit(sub(flat(leg.ankle), knee));
    const ahead: V3 = [shin[1], -shin[0], 0];
    const pad = add(add(knee, shin, 14), ahead, behind ? -4.8 : 4.8);
    return [roller(pad, 9, 2.8), disc(at(knee, -12.6), at(knee, -10.6), 3.4, INK.load, { hub: 0.3 }), beam(at(knee, -11), at(pad, -11), 2.2, 2.2, INK.load)];
  };
  return {
    fixed: [...stack(x, 0, 0, { top: 36 }).fixed, base(Math.min(x, hip[0]), Math.max(x, hip[0] + 10)), ...(front ? [] : [beam([hip[0] - 13, 46, 0], [hip[0] - 13, FLOOR - 1, 0], 2.6)])],
    load: (t) => [...stack(x, 0, 12 * t, { top: 36 }).load, ...turn(t)],
  };
}

const lever: Kind<'lever'> = {
  plan(g, rig) {
    if (g.moves === 'hands') {
      if (rig.body !== 'hanging') {
        const path = handPath(g, rig);
        paths.set(rig, path);
        rig.handRule = (t, _, __, k) => {
          const u = rig.closed ? (1 - Math.cos(2 * Math.PI * t)) / 2 : t;
          return at(swing(path.pivot, path.r, mix(path.from, path.to, u)), k * Math.abs(mix(path.z[0], path.z[1], u)));
        };
      }
    } else if (g.moves === 'shoulders') rig.holdOn = (j, k) => hold(onTorso(j, 0.5, 12, k * 10), [0, 1, 0.6 * k]);
    else if (g.moves === 'back') {
      // Body, back pad and plates turn together around a high pivot behind the lifter
      const { hip } = rig.joints(1);
      const pivot = add(hip, [-leverLength(g) * 0.98, -leverLength(g) * 0.14, 0]);
      const r = dist(pivot, hip);
      rig.track = { point: (j) => j.hip, off: (p) => dist(p, pivot) - r };
      rig.holdOn = holdPads;
    } else if (g.moves === 'chest') rig.holdOn = (j, k) => hold(onTorso(j, 1.4, 8.6, k * 9.4), [-0.2, 1, 0.8 * k]);
    else if (g.moves === 'hips') rig.holdOn = (j, k) => hold(add(onHips(j), [0, 0.4, k * 12]), [-0.5, 0.8, 0.8 * k]);
    else if (g.moves === 'knees') rig.holdOn = (j, k) => hold(add(j.hip, [18, -7, k * 5.4]), [-0.6, 1, 0.6 * k]);
    rig.forget();
  },
  draw(g, s) {
    const { start, end } = s;
    const gripsAlong = (hand: V3, k: K, arm: V3): Solid =>
      g.grip === 'upright' ? tube(add(hand, arm, -5), add(hand, arm, 5), 0.9, INK.load) : grip(hand, g.grip === 'along' ? [1, 0, 0] : [0, 0, k], 4);
    switch (g.moves) {
      case 'hands': {
        const p = paths.get(s.rig) ?? handPath(g, s.rig);
        const half = Math.max(p.z[0], p.z[1], 11) + 1;
        const frame = frameFor(g, s, p.pivot, half);
        // Plates sit on the arm when it rises, and behind the pivot when the handle comes down
        const down = end.arm.hand[1] > start.arm.hand[1] + 3;
        return {
          fixed: frame.fixed,
          load: (t) => [
            ...lifted(frame.stackAt, t, p.pivot[1]),
            ...pair((k) => {
              const { hand } = k === 1 ? s.at(t).arm : s.at(t).armL;
              const root = at(p.pivot, k * half);
              const u = unit(sub(at(hand, 0), p.pivot));
              const horn = add(root, u, down ? -13 : p.r * 0.42);
              const tip = add(at(hand, hand[2]), u, 3);
              return [
                ...(g.grip === 'upright' ? [beam(root, add(hand, u, -5), 2.2, 2.2, INK.load)] : [beam(g.weight === 'plates' && down ? horn : root, tip, 2.2, 2.2, INK.load)]), gripsAlong(hand, k, u),
                ...(g.weight === 'plates' ? [tube(horn, add(horn, [0, 0, k * 8]), 0.9, INK.load), ...plates(add(horn, [0, 0, k * 5]), k, 8)] : []),
              ];
            }),
          ],
        };
      }
      case 'shoulders': {
        const ahead = leverSide(g) === 'front';
        const top = (j: Joints, fwd: number, z: number): V3 => onTorso(j, 4.8, fwd, z);
        if (ahead) {
          const x = start.hip[0] + 34;
          return {
            fixed: [...stack(x, 0, 0, { top: 14 }).fixed, base(start.hip[0], x), beam([x - 10, FLOOR - 1, 0], [x - 10, 14, 0], 3), foot(start.hip[0], 12)],
            load: (t) => {
              const j = s.at(t);
              return [...stack(x, 0, 6 * t, { top: 14 }).load, ...pair((k) => [
                pad(top(j, -4.6, k * 7.6), top(j, 4.4, k * 7.6), 5.4, 3, INK.load), beam(top(j, 4, k * 8), top(j, 14, k * 8), 2, 2, INK.load),
                beam(top(j, 14, k * 8), [x - 11, top(j, 14, 0)[1] + 4, k * 3], 2.2, 2.2, INK.load), tube(top(j, 12, k * 9), onTorso(j, 0.5, 12, k * 10), 0.9, INK.load),
              ])];
            },
          };
        }
        const pivot: V3 = [feet(start)[0] - leverLength(g) * 1.2, 38, 0];
        return {
          fixed: [
            ...pair((k) => [
              beam(add(pivot, [-4, FLOOR - 1 - pivot[1], k * 14]), at(pivot, k * 14), 2.8), beam([pivot[0] - 6, FLOOR - 1, k * 14], [feet(start)[0] + 22, FLOOR - 1, k * 14], 2.6), beam([pivot[0] + 16, FLOOR - 1, k * 14], at(pivot, k * 14), 2.4),
            ]),
            beam(at(pivot, -16), at(pivot, 16), 3), foot(pivot[0] - 6, 14), foot(feet(start)[0] + 22, 14),
          ],
          load: (t) => {
            const j = s.at(t);
            return pair((k) => [
              beam(at(pivot, k * 11.5), top(j, -6, k * 11.5), 2.4, 2.4, INK.load), beam(top(j, -6, k * 11.5), top(j, 9, k * 11.5), 2, 2, INK.load),
              pad(top(j, -5, k * 7.4), top(j, 4.4, k * 7.4), 5.4, 3, INK.load), tube(top(j, 9, k * 11.5), onTorso(j, 0, 12.5, k * 10.6), 0.9, INK.load),
            ]).concat(sidePlates(lerp(pivot, top(j, -6, 0), 0.42), 18, 8));
          },
        };
      }
      case 'back': {
        const pivot = add(end.hip, [-leverLength(g) * 0.98, -leverLength(g) * 0.14, 0]);
        return {
          fixed: [
            ...pair((k) => [beam([pivot[0] - 4, FLOOR - 1, k * 13], at(pivot, k * 13), 2.8), beam([pivot[0] - 6, FLOOR - 1, k * 13], [feet(start)[0] + 14, FLOOR - 1, k * 13], 2.6), beam([pivot[0] + 14, FLOOR - 1, k * 13], at(pivot, k * 13), 2.4)]),
            beam(at(pivot, -15), at(pivot, 15), 3), foot(pivot[0] - 6, 13),
          ],
          load: (t) => {
            const j = s.at(t);
            return [
              ...backCarriage(j), ...pair((k) => [beam(at(pivot, k * 11), onTorso(j, -4, -9, k * 8), 2.4, 2.4, INK.load)]),
              ...sidePlates(add(pivot, unit(add(sub(j.hip, pivot), [0, -8, 0])), 15), 18, 8),
            ];
          },
        };
      }
      case 'shins_front': return shinLever(s, false);
      case 'shins_back': return shinLever(s, true);
      case 'thighs_out':
      case 'thighs_in': {
        const x = start.hip[0] - 28;
        const outer = g.moves === 'thighs_out' ? 1 : -1;
        return {
          fixed: [...stack(x, 0, 0, { top: 34 }).fixed, base(x, start.hip[0] + 10), beam([start.hip[0] - 12, 46, 0], [start.hip[0] - 12, FLOOR - 1, 0], 2.6)],
          load: (t) => [...stack(x, 0, 12 * t, { top: 34 }).load, ...pair((k) => {
            // Pads beside the knees on arms that open like a pair of scissors
            const leg = k === 1 ? s.at(t).leg : s.at(t).legL;
            const u = unit(sub([leg.knee[0], 0, leg.knee[2]], [leg.hip[0], 0, leg.hip[2]]));
            const side: V3 = [-k * outer * u[2], 0, k * outer * u[0]];
            const pad = add(leg.knee, side, 4.8);
            const root: V3 = [start.hip[0] + 2, FLOOR - 11, k * 3];
            return [box(pad, scale(u, 4), [0, 4, 0], scale(side, 1.2), INK.load, { round: 0.5 }), beam(add(pad, [0, 4, 0]), [pad[0], FLOOR - 11, pad[2]], 2, 2, INK.load), beam([pad[0], FLOOR - 11, pad[2]], root, 2.2, 2.2, INK.load)];
          })],
        };
      }
      case 'elbows': {
        const [x, m] = [start.hip[0] - 26, start.hip[0] - 12];
        const y = start.chest[1] - 3.4;
        return {
          fixed: [...stack(x, 0, 0, { top: 26 }).fixed, beam([m, FLOOR - 1, 0], [m, y - 2, 0], 3), base(x, start.hip[0] + 4), beam([m, y, -12], [m, y, 12], 3), beam([x, y, 0], [m, y, 0], 2.4)],
          load: (t) => [...stack(x, 0, 12 * t, { top: 26 }).load, ...pair((k) => {
            // The arm of the machine turns around the shoulder and pushes a pad on the elbow
            const arm = k === 1 ? s.at(t).arm : s.at(t).armL;
            const upper = unit(sub(arm.elbow, arm.shoulder));
            const elbow = add(arm.elbow, scale(cross([1, 0, 0], upper), -k), 4.6);
            const back: V3 = [m, elbow[1], elbow[2]];
            return [beam([m, y + 1, k * 9], back, 2, 2, INK.load), beam(back, add(elbow, [-4, 0, 0]), 2, 2, INK.load), tube(add(elbow, [-3, 0, 0]), add(elbow, [7, 0, 0]), 2.1, INK.load)];
          })],
        };
      }
      case 'arms_together': {
        // Two arms hang from a beam overhead and swing around the shoulders
        const y = start.chest[1] - 30;
        const reverse = start.arm.hand[2] < end.arm.hand[2];
        const { hip } = start;
        const [x, m] = reverse ? [hip[0] + 28, hip[0] + 16] : [hip[0] - 28, hip[0] - 12];
        return {
          fixed: [
            ...stack(x, 0, 0, { top: 28 }).fixed, beam([m, y, 0], [m, FLOOR - 1, 0], 3), base(Math.min(x, hip[0]), Math.max(x, hip[0] + 4)), beam([x, 28, 0], [m, y, 0], 2.4), beam([m, y, 0], [hip[0], y, 0], 3), beam([hip[0], y, -10], [hip[0], y, 10], 3),
          ],
          load: (t) => [...stack(x, 0, 12 * t, { top: 28 }).load, ...pair((k) => {
            const { hand } = k === 1 ? s.at(t).arm : s.at(t).armL;
            const over: V3 = [hand[0], y + 2, hand[2]];
            return [beam([hip[0], y + 2, k * 8], over, 2.2, 2.2, INK.load), beam(over, add(hand, [0, 5, 0]), 2, 2, INK.load)];
          })],
        };
      }
      case 'chest': {
        const [x, m] = [start.hip[0] - 26, start.hip[0] - 12];
        const y = start.hip[1] - 12;
        const bar = (j: Joints): V3 => flat(onTorso(j, 1.4, 8.6));
        return {
          fixed: [...stack(x, 0, 0, { top: 34 }).fixed, base(x, start.hip[0] + 24), beam([m, y - 4, 0], [m, FLOOR - 1, 0], 2.6), beam([m, y, -14], [m, y, 14], 2.4), beam([start.hip[0] + 22, FLOOR - 1, 0], [start.hip[0] + 22, 78, 0], 2.4), tube([start.hip[0] + 22, 78, -9], [start.hip[0] + 22, 78, 9], 1.6, INK.pad)],
          load: (t) => {
            const b = bar(s.at(t));
            return [...stack(x, 0, 12 * t, { top: 34 }).load, disc(at(b, -7), at(b, 7), 2.6, INK.load, { hub: 0.3 }), tube(at(b, -14), at(b, 14), 0.9, INK.load), ...pair((k) => [beam([m, y, k * 14], at(b, k * 14), 2.2, 2.2, INK.load)])];
          },
        };
      }
      case 'forearms': {
        const x = start.hip[0] + 48;
        return {
          fixed: [...stack(x, 0, 0, { top: 34 }).fixed, base(start.hip[0] + 16, x)],
          load: (t) => {
            const { arm } = s.at(t);
            return [
              ...stack(x, 0, 12 * t, { top: 34 }).load,
              ...pair((k) => [disc(at(arm.elbow, k * 13.4), at(arm.elbow, k * 15.6), 3, INK.load, { hub: 0.3 }), beam(at(arm.elbow, k * 14.6), at(arm.hand, k * 14.6), 2, 2, INK.load)]),
              tube(at(arm.hand, -14.6), at(arm.hand, 14.6), 0.85, INK.load),
            ];
          },
        };
      }
      case 'hips': {
        // Pad across the hips on two arms that turn near the floor behind the head
        const pivot: V3 = [start.chest[0] - 12, FLOOR - 16, 0];
        return {
          fixed: [...pair((k) => [beam([pivot[0], FLOOR - 1, k * 15], at(pivot, k * 15), 2.8), beam([pivot[0], FLOOR - 1, k * 15], [start.leg.ankle[0] + 8, FLOOR - 1, k * 15], 2.6)]), foot(pivot[0], 15), foot(start.leg.ankle[0] + 8, 15)],
          load: (t) => {
            const p = add(onHips(s.at(t)), [0, 0.4, 0]);
            return [roller(p, 10, 2.8), ...pair((k) => [beam(at(pivot, k * 15), at(p, k * 13), 2.2, 2.2, INK.load)]), tube(at(p, -14), at(p, 14), 0.9, INK.load), ...pair((k) => plates(at(lerp(pivot, p, 0.82), k * 18.4), k, 8)), ...pair((k) => [tube(at(lerp(pivot, p, 0.82), k * 14), at(lerp(pivot, p, 0.82), k * 21), 0.9, INK.load)])];
          },
        };
      }
      case 'foot': {
        // Plate behind the sole on an arm that hangs from beside the hips
        const pivot = add(start.hip, [3, -2, 12.6]);
        const x = start.hip[0] + 34;
        return {
          fixed: [...stack(x, 0, 0, { top: 20 }).fixed, base(start.legL.ankle[0] - 6, x), beam([x - 9, FLOOR - 1, 0], [x - 9, start.chest[1] + 4, 0], 3), beam([x - 9, pivot[1], 0], [x - 9, pivot[1], 12.6], 2.4), beam([x - 9, pivot[1], 12.6], pivot, 2.4)],
          load: (t) => {
            const { ankle, toes, sole: under } = s.at(t).leg;
            const p = add(add(ankle, unit(under), 3.8), unit(toes), 2);
            return [...stack(x, 0, 12 * t, { top: 20 }).load, box(p, scale(unit(toes), 6), scale(unit(under), 0.9), [0, 0, 4], INK.load), disc(at(pivot, 11.4), at(pivot, 13.8), 3, INK.load, { hub: 0.3 }), beam(pivot, at(p, 12.6), 2.2, 2.2, INK.load), beam(at(p, 12.6), p, 2, 2, INK.load)];
          },
        };
      }
      case 'knees': {
        const x = start.hip[0] + 48;
        const [y, half] = [62, 8];
        return {
          fixed: [base(start.hip[0], x + 4), ...pair((k) => [post(x, k * 6, y)]), beam([x, y, -half], [x, y, half], 2.8), foot(x + 4, 10)],
          load: (t) => {
            const { leg, arm } = s.at(t);
            const p: V3 = add(flat(lerp(leg.hip, leg.knee, 0.86)), [0, -5.2, 0]);
            const bar = flat(arm.hand);
            return [
              pad(add(p, [-4, 0, 0]), add(p, [4, 0, 0]), 15, 3.2, INK.load), beam(add(p, [1, -1.8, 0]), [x, y, 0], 2.4, 2.4, INK.load), tube(at(bar, -7), at(bar, 7), 0.85, INK.load), tube(bar, add(p, [2, 0, 0]), 0.8, INK.load),
              ...sidePlates(lerp([x, y, 0], add(p, [1, -1.8, 0]), 0.6), 7, 8),
            ];
          },
        };
      }
    }
  },
};

/** Back pad with shoulder pads and handles, as on hack and pendulum squats. */
const backCarriage = (j: Joints): Solid[] => [
  backrest(j.hip, leanOf(j), { to: 26, width: 13 }).solid,
  ...pair((k) => [
    pad(onTorso(j, 4.6, -4, k * 8), onTorso(j, 4.6, 5, k * 8), 5, 2.8, INK.load), grip(onTorso(j, 4.4, 9, k * 9), [0, 0, 1], 2.6), beam(onTorso(j, -17, -9, k * 8), onTorso(j, 6, -9, k * 8), 2, 2, INK.load),
  ]),
];
const leanOf = (j: Joints): number => (Math.atan2(j.up[0], -j.up[1]) * 180) / Math.PI;
/** Sole of the foot, halfway along it. */
const sole = (l: Joints['leg'], along = 0): V3 => add(add(l.ankle, unit(l.sole), 3), unit(l.toes), along);

const sled: Kind<'sled'> = {
  plan(g, rig) {
    if (g.moves !== 'back') return;
    const { hip } = rig.joints(1);
    const slope = heading(180 - (g.angle ?? 60));
    // Distance of the hips from the line of the rails
    rig.track = { point: (j) => j.hip, off: (p) => (p[0] - hip[0]) * slope[1] - (p[1] - hip[1]) * slope[0] };
    rig.holdOn = holdPads;
    rig.forget();
  },
  draw(g, s) {
    const { start, end } = s;
    if (g.moves === 'back') {
      const slope = heading(180 - (g.angle ?? 60));
      const line = (y: number): V3 => { const p = onTorso(end, -11, -11.6); return add(p, slope, (y - p[1]) / slope[1]); };
      const [top, low] = [flat(line(Math.min(end.chest[1] - 4, 24))), flat(line(FLOOR - 3))];
      return {
        fixed: [
          ...pair((k) => [beam(at(top, k * 11), at(low, k * 11), 2.2), beam([top[0], FLOOR, k * 11], at(top, k * 11), 2.6), beam([top[0], FLOOR - 1, k * 11], [feet(start)[0] + 16, FLOOR - 1, k * 11], 2.6)]),
          beam(at(top, -11), at(top, 11), 2.4), beam([top[0], FLOOR - 1, -11], [top[0], FLOOR - 1, 11], 2.4),
        ],
        load: (t) => [...backCarriage(s.at(t)), ...sidePlates(onTorso(s.at(t), -10, -9.6), 16.5, 8)],
      };
    }
    // The plate moves the way the feet push
    const push = sub(end.leg.ankle, start.leg.ankle);
    const slope = len(push) > 3 ? (Math.atan2(-push[1], push[0]) * 180) / Math.PI : (g.angle ?? 45);
    const [up, side] = [heading(slope), heading(slope - 90)];
    const tips = Math.abs((s.rig.pose(1).leg.toe ?? 0) - (s.rig.pose(0).leg.toe ?? 0)) > 15;
    const plate = (j: Joints): V3 => {
      const on = flat(sole(j.leg, tips ? 5 : 0));
      return add(tips ? add(on, side, -7) : on, up, 1);
    };
    if (Math.abs(slope) < 15) {
      const x = end.leg.ankle[0] + 26;
      return {
        fixed: [base(start.hip[0] - 14, x, 3), foot(start.hip[0] - 10, 10), ...stack(x, 0, 0, { top: 30 }).fixed],
        load: (t) => {
          const p = plate(s.at(t));
          return [...stack(x, 0, 12 * t, { top: 30 }).load, box(add(p, [0, -2, 0]), [0.9, 0, 0], [0, 9, 0], [0, 0, 11], INK.load), beam([p[0] + 1, p[1] + 6, 0], [p[0] + 5, 83, 0], 2.4, 2.4, INK.load), box([p[0] + 5, 83.6, 0], [4.5, 0, 0], [0, 1.6, 0], [0, 0, 3], INK.load)];
        },
      };
    }
    // Rails run below the plate, along the same slope
    const from = add(plate(start), side, 13.5);
    const floorAt = (FLOOR - 6 - from[1]) / up[1];
    const [low, high] = [add(from, up, Math.max(floorAt, -26)), add(from, up, dist(plate(start), plate(end)) + 30)];
    return {
      fixed: [
        ...pair((k) => [beam(at(low, k * 12.5), at(high, k * 12.5), 2.4), beam([high[0] - 5, FLOOR, k * 12.5], [high[0] - 5, high[1] + 6, k * 12.5], 2.6), beam([start.hip[0] - 8, FLOOR - 1, k * 12.5], [high[0], FLOOR - 1, k * 12.5], 2.6)]),
        foot(start.hip[0] - 8, 13), foot(high[0], 13), beam(at(high, -12.5), at(high, 12.5), 2.4), beam([start.hip[0] - 15, start.hip[1] - 6, 0], [start.hip[0] - 8, FLOOR - 1, 0], 2.8),
      ],
      load: (t) => {
        const p = plate(s.at(t));
        const axle = add(p, up, 14);
        const runner = (k: number, z: number): V3 => add(add(add(p, side, 11), up, k), [0, 0, z]);
        return [
          box(p, scale(side, 9), scale(up, 0.9), [0, 0, 11], INK.load),
          ...pair((k) => [beam(at(p, k * 8), at(axle, k * 8), 2, 2, INK.load), beam(runner(1, k * 12.5), runner(18, k * 12.5), 2, 2, INK.load), beam(runner(14, k * 12.5), at(axle, k * 12.5), 2, 2, INK.load)]),
          beam(at(axle, -13), at(axle, 13), 2.4, 2.4, INK.load), ...sidePlates(axle, 18, 8.4),
        ];
      },
    };
  },
};

// ---------------------------------------------------------------- everything else

const TURN = 2 * Math.PI;
const wrap = (p: number) => ((p % 1) + 1) % 1;
/** Feet on a crank, half a turn apart. */
const pedal = (crank: V3, r: number, p: number, k: K) => {
  const a = (k === 1 ? p : p + 0.5) * TURN;
  const on: V3 = [crank[0] + r * Math.cos(a), crank[1] + r * Math.sin(a), k * 5];
  return { on, leg: { foot: add(on, [-3, -3.8, 0]) as V3, toe: 8 - 6 * Math.cos(a), out: 2, knee: [1, -0.6, 0] as V3 } };
};
const crankArms = (crank: V3, p: number, r: number): Solid[] =>
  pair((k) => { const { on } = pedal(crank, r, p, k); return [tube(at(crank, k * 2.4), at(on, k * 2.4), 0.9, INK.cable), box(on, [2.6, 0, 0], [0, 0.7, 0], [0, 0, 1.8], INK.load)]; });

const KINDS: { [T in GearType]: Kind<T> } = {
  barbell: {
    plan(g, rig) {
      const on = g.on ?? 'hands';
      const spot = { hands: (_: Trunk, hand: V3) => hand, back: onBack, front: onFront, hips: onHips, elbows: onElbows }[on];
      if (rig.body === 'standing') rig.burden = { weight: 0.5, at: spot };
      if (on === 'back') rig.holdOn = holdBack;
      else if (on === 'front') rig.holdOn = (j, k) => hold(add(onFront(j), [0.4, 0.4, k * 9]), [1, 0.35, 0.25 * k]);
      else if (on === 'elbows') rig.holdOn = (j, k) => hold(onTorso(j, -1.6, 13.4, k * 5.4), [0.1, 1, 0.5 * k]);
      else if (on === 'hips') rig.holdOn = (j, k) => hold(add(onHips(j), [0, -0.4, k * 13.4]), [-0.5, 0.8, 0.8 * k]);
      else oneBar(rig);
    },
    draw(g, s) {
      const size = g.plates === 'small' ? { r: 7, half: 28 } : g.on === 'hips' ? { r: 8 } : {};
      const bar = (j: Joints): V3 => flat({ hands, back: onBack, front: onFront, hips: onHips, elbows: (b: Joints) => add(middle(b.arm.elbow, b.armL.elbow), [2.6, -2.6, 0]) }[g.on ?? 'hands'](j));
      const top = bar(s.end);
      return { fixed: g.rack ? rack(top[0] - 13, top[1] - 5, top[1] + 2, Math.max(18, (s.rig.grip ?? 0) + 3.5)) : [], load: (t) => barbell(bar(s.at(t)), size) };
    },
  },
  ez_bar: { plan: (_, rig) => oneBar(rig), draw: (_, s) => ({ load: (t) => ezBar(hands(s.at(t))) }) },
  trap_bar: {
    plan: (_, rig) => { rig.burden = { weight: 0.5, at: (_j, hand) => hand }; oneBar(rig, 12.5); },
    draw: (_, s) => ({
      load: (t) => {
        const hand = hands(s.at(t));
        const p = (dx: number, z: number): V3 => [hand[0] + dx, hand[1] + 1.6, z];
        return [
          ...pair((k) => [
            tube(p(-13, k * 7), p(0, k * 16), 0.8, INK.load), tube(p(0, k * 16), p(13, k * 7), 0.8, INK.load), tube([hand[0] - 5.4, hand[1], k * 12.5], [hand[0] + 5.4, hand[1], k * 12.5], 0.85, INK.load),
            tube(p(0, k * 16), p(0, k * 23), 0.8, INK.load), ...plates(p(0, k * 24), k), tube(p(0, k * 25.2), p(0, k * 31), 0.95, INK.load),
          ]),
          tube(p(-13, -7), p(-13, 7), 0.8, INK.load), tube(p(13, -7), p(13, 7), 0.8, INK.load),
        ];
      },
    }),
  },
  dumbbells: {
    plan: (_, rig) => { if (rig.body === 'standing') rig.burden = { weight: 0.3, at: (_j, hand) => hand }; },
    draw: (g, s) => ({ load: (t) => pair((k) => dumbbell(k === 1 ? s.at(t).arm.hand : s.at(t).armL.hand, alongOf(g.grip, s.at(t), k), g.size)) }),
  },
  dumbbell: {
    plan: (g, rig) => { if (rig.body === 'standing' && g.hold !== 'right_hand') rig.burden = { weight: 0.25, at: (_j, hand) => hand }; },
    draw: (g, s) => ({
      load: (t) => {
        const j = s.at(t);
        if (g.hold === 'right_hand') return dumbbell(j.arm.hand, g.upright ? [0, 1, 0] : alongOf(g.grip, j, 1));
        const mid = hands(j);
        return dumbbell(g.upright ? add(mid, [0, 2.8, 0]) : mid, g.upright ? [0, 1, 0] : alongOf(g.grip, j, 1), 1.15);
      },
    }),
  },
  kettlebells: { draw: (_, s) => ({ load: (t) => [...kettle(s.at(t).arm.hand), ...kettle(s.at(t).armL.hand)] }) },
  kettlebell: { draw: (g, s) => ({ load: (t) => { const j = s.at(t); return g.hold === 'right_hand' ? kettle(j.arm.hand) : kettle(hands(j), unit(flat(sub(hands(j), middle(j.arm.elbow, j.armL.elbow))))); } }) },
  plate: {
    draw: (_, s) => ({ load: (t) => { const j = s.at(t); const mid = hands(j); return [disc(add(mid, j.chestFwd, -1.1), add(mid, j.chestFwd, 1.1), 6.4, INK.load, { rim: 0.72, hub: 0.16 })]; } }),
  },
  ball: {
    draw(g, s) {
      const r = (g.radius ?? (g.under && g.under !== 'hands' ? 32 : 13)) * CM;
      if (!g.under || g.under === 'hands') return { load: (t) => [ball(hands(s.at(t)), r, INK.load)] };
      const p = { hips: add(s.start.hip, [0, 4 + r, 0]), back: add(onTorso(s.start, -8, -4.6), s.start.fwd, -r), feet: add(flat(s.start.leg.ankle), [0, 3 + r, 0]) }[g.under];
      return { fixed: [ball([p[0], Math.min(p[1], FLOOR - r), 0], r, INK.pad)] };
    },
  },
  ab_wheel: {
    plan(_, rig) {
      oneBar(rig, 5);
      // The wheel rolls on the floor: the arms keep their length and swing down to it
      rig.handRule = (_t, hand, shoulder, k) => {
        const [y, z] = [FLOOR - 6, k * 5];
        const reach = dist(hand, shoulder);
        return [shoulder[0] + Math.sqrt(Math.max(1, reach ** 2 - (y - shoulder[1]) ** 2 - (z - shoulder[2]) ** 2)), y, z];
      };
      rig.forget();
    },
    draw: (_, s) => ({ load: (t) => { const p = hands(s.at(t)); return [tube(at(p, -8), at(p, 8), 0.9, INK.load), disc(at(p, -1.4), at(p, 1.4), 6, INK.load, { rim: 0.7, hub: 0.2, spokes: 5, spin: p[0] / 37.7 })]; } }),
  },
  smith: {
    plan(g, rig) {
      if (g.on === 'back') {
        rig.holdOn = holdBack;
        const { 0: x } = onBack(rig.joints(1));
        rig.track = { point: onBack, off: (p) => p[0] - x };
        rig.forget();
      } else {
        oneBar(rig);
        const x = middle(rig.joints(0).arm.hand, rig.joints(1).arm.hand)[0];
        rig.handRule = (_, hand) => [x, hand[1], hand[2]];
        rig.forget();
      }
    },
    draw(g, s) {
      const bar = g.on === 'back' ? onBack : hands;
      const x = bar(s.end)[0];
      return { fixed: smith(x, 0, { top: Math.min(bar(s.end)[1], bar(s.start)[1]) - 16 }).fixed, load: (t) => smith(x, bar(s.at(t))[1]).load };
    },
  },
  landmine: {
    plan(g, rig) {
      oneBar(rig);
      const sign = g.pivot === 'front' ? 1 : -1;
      const hand = rig.joints(0).arm.hand;
      const up = FLOOR - 4 - hand[1];
      // Rows hold the bar just behind the plates, presses at its very end
      const press = rig.frames[0].lean < 35;
      const long = press ? 80 : 58;
      if (g.hold === 'right_hand') rig.grip = null;
      const pivot: V3 = [hand[0] + sign * Math.sqrt(Math.max(100, long ** 2 - up ** 2)), FLOOR - 4, g.hold === 'right_hand' ? hand[2] : 0];
      const one = g.hold === 'right_hand';
      const r = dist(pivot, one ? hand : flat(hand));
      rig.handRule = (_, h, __, k) => (one && k === -1 ? h : add(pivot, unit(sub(one ? h : flat(h), pivot)), r));
      paths.set(rig, { pivot, r, from: 0, to: 0, z: [0, 0] });
      rig.forget();
    },
    draw(g, s) {
      const { pivot, r } = paths.get(s.rig)!;
      const one = g.hold === 'right_hand';
      const press = s.rig.frames[0].lean < 35;
      return {
        fixed: [foot(pivot[0], 7), box(add(pivot, [0, 1, 0]), [2, 0, 0], [0, 2, 0], [0, 0, 2.4], INK.frame)],
        load: (t) => {
          const hand = one ? s.at(t).arm.hand : hands(s.at(t));
          const u = unit(sub(hand, pivot));
          if (press) return [beam(pivot, add(pivot, u, r + 3), 2.2, 2.2, INK.load), ...pair((k) => plates(add(add(pivot, u, r - 11), [0, 0, k * 3]), k, 8))];
          const under = add(hand, across([0, 1, 0], u), 2.4);
          if (one) return [beam(pivot, add(pivot, u, r + 27), 2.2, 2.2, INK.load), ...pair((k) => plates(add(add(pivot, u, r + 14), [0, 0, k * 3]), k, 8))];
          return [beam(pivot, add(pivot, u, r + 27), 2.2, 2.2, INK.load), tube(at(hand, -(s.rig.grip ?? 6) - 3), at(hand, (s.rig.grip ?? 6) + 3), 0.85, INK.load), tube(hand, under, 0.9, INK.load), ...pair((k) => plates(add(add(pivot, u, r + 21), [0, 0, k * 3]), k, 9))];
        },
      };
    },
  },

  belt: {
    plan(g, rig) { if (g.load === 'lever') { rig.holdOn = (_, k) => hold([X0 + 17, 35, k * 9], [-0.4, 1, 0.5 * k]); rig.forget(); } },
    draw(g, s) {
      const low = (j: Joints): V3 => add(add(j.hip, j.up, 2.4), j.fwd, 5);
      const strapAt = (j: Joints): Solid[] => pair((k) => [tube(add(add(j.hip, j.up, 3.2), [0, 0, k * 7]), low(j), 0.7, INK.load), tube(add(add(j.hip, j.up, 3.4), j.fwd, -5), add(add(j.hip, j.up, 3.2), [0, 0, k * 7]), 0.7, INK.load)]);
      const kind = g.load ?? 'plate';
      if (kind !== 'lever') {
        return { load: (t) => { const j = s.at(t); const p = add(low(j), [0, 15, 0]); return [...strapAt(j), tube(low(j), add(p, [0, -5, 0]), 0.45, INK.load), ...(kind === 'plate' ? [disc(add(p, [-1.1, 0, 0]), add(p, [1.1, 0, 0]), 6.4, INK.load, { rim: 0.72, hub: 0.16 })] : kettle(add(p, [0, -5, 0])))]; } };
      }
      // Machine: the belt pulls an arm that turns behind the lifter, loaded with plates
      const feetAt = feet(s.start);
      const pivot: V3 = [feetAt[0] - 34, FLOOR - 10, 0];
      const end = (j: Joints): V3 => { const p = low(j); return [p[0], Math.min(FLOOR - 3, p[1] + 21), 0]; };
      return {
        fixed: [beam([pivot[0], FLOOR - 1, 0], pivot, 3), foot(pivot[0], 14), base(pivot[0], feetAt[0] + 30), foot(feetAt[0] + 30, 14), ...pair((k) => [beam([feetAt[0] + 28, FLOOR, k * 13], [feetAt[0] + 17, 35, k * 13], 2.6)]), tube([feetAt[0] + 17, 35, -13], [feetAt[0] + 17, 35, 13], 1.1, INK.cable)],
        load: (t) => { const j = s.at(t); const e = end(j); const far = add(e, unit(sub(e, pivot)), 6); return [...strapAt(j), tube(low(j), e, 0.45, INK.load), beam(pivot, far, 2.4, 2.4, INK.load), ...sidePlates(lerp(pivot, e, 0.35), 5, 8)]; },
      };
    },
  },
  jump_rope: {
    draw: (_, s) => ({
      load: (t) => {
        // One turn of the rope for every round
        const j = s.at(t);
        const a = t * 2 * Math.PI;
        const mid = hands(j);
        const points = Array.from({ length: 13 }, (_v, i): V3 => {
          const u = i / 12;
          const bow = Math.sin(Math.PI * u) ** 0.6 * 34;
          return [mid[0] - Math.sin(a) * bow, Math.min(FLOOR - 0.4, mid[1] + Math.cos(a) * bow), mix(j.arm.hand[2], j.armL.hand[2], u) * (1 + 0.25 * Math.sin(Math.PI * u))];
        });
        return [...points.slice(1).map((p, i) => thread(points[i], p)), grip(j.arm.hand, [0.4, 0, 0.9], 2.4), grip(j.armL.hand, [0.4, 0, -0.9], 2.4)];
      },
    }),
  },
  push_sled: {
    draw: (_, s) => ({
      load: (t) => {
        const { arm, armL } = s.at(t);
        const x = middle(arm.hand, armL.hand)[0] + 3;
        return [
          ...pair((k) => [beam([x - 6, FLOOR - 1.4, k * 12], [x + 34, FLOOR - 1.4, k * 12], 2.4, 2.4, INK.load), tube([x, FLOOR - 2, k * Math.abs(arm.hand[2])], [x - 3, arm.hand[1] - 7, k * Math.abs(arm.hand[2])], 1.1, INK.load)]),
          beam([x, FLOOR - 3, -13], [x, FLOOR - 3, 13], 2.4, 2.4, INK.load), beam([x + 30, FLOOR - 3, -13], [x + 30, FLOOR - 3, 13], 2.4, 2.4, INK.load), tube([x + 16, FLOOR - 2, 0], [x + 16, FLOOR - 24, 0], 1.1, INK.load),
          ...[0, 1, 2].map((i) => disc([x + 16, FLOOR - 5 - i * 2.6, 0], [x + 16, FLOOR - 7.2 - i * 2.6, 0], 9, INK.load, { rim: 0.72, hub: 0.16 })),
        ];
      },
    }),
  },

  // ---------- to lie, sit, stand or hang on
  bench: {
    draw(_, s) {
      const { hip, leg, chest } = s.start;
      const lean = leanOf(s.start);
      if (lean > 75) return { fixed: flatBench(leg.knee[0] - 3, chest[0] + 7, hip[1] + 6.2) };
      if (lean <= -80 && lean >= -100) return { fixed: flatBench(chest[0] - 14, hip[0] + 10, hip[1] + 4.4) };
      if (lean > -80 && lean < 0) return { fixed: inclineBench(hip, lean) };
      const rest = backrest(hip, lean, { from: 0, to: 28 });
      if (lean > 0) {
        // Leaning with the chest on the pad
        const [low, high] = [onTorso(s.start, -17, 6), onTorso(s.start, 5, 6)];
        return { fixed: [pad(low, high, 10, 3), beam(add(low, [2, 1.6, 0]), [low[0] - 4, FLOOR - 1, 0], 2.4), beam(add(lerp(low, high, 0.7), [0, 1.4, 0]), [high[0] + 4, FLOOR - 1, 0], 2.4), base(low[0] - 4, high[0] + 6, 2.4), foot(low[0] - 4, 4.5), foot(high[0] + 6, 7)] };
      }
      const [ankle, knee] = [flat(leg.ankle), flat(leg.knee)];
      return {
        fixed: [
          rest.solid, beam(add(rest.high, [3, 2, 0]), [rest.high[0] + 3, FLOOR - 1, 0], 2.4), beam(add(rest.low, [-2, 2, 0]), [rest.low[0] + 6, FLOOR - 1, 0], 2.6), base(rest.high[0] + 3, ankle[0] + 4, 2.4), foot(rest.high[0] + 3, 8), foot(ankle[0] + 4, 8),
          beam(add(rest.low, [0, 1, 0]), add(knee, [0, 5, 0]), 2.4), beam(add(knee, [0, 5, 0]), [ankle[0] + 2, FLOOR - 1, 0], 2.4), roller(add(knee, [0, 5, 0]), 9, 2.6, INK.pad), roller(add(ankle, [3, -4.4, 0]), 9, 2.4, INK.pad),
        ],
      };
    },
  },
  bench_across: {
    plan(g, rig) {
      if (g.under === 'hands') rig.handsUp = FLOOR - 70;
      if (g.under === 'hands' && rig.body === 'hanging') { rig.barHeight = 46; rig.feetStay = true; }
      else if (g.under === 'feet') rig.feetUp = FLOOR - 70;
      rig.forget();
    },
    draw(g, s) {
      if (g.under === 'feet') return { fixed: crossBench(s.start.leg.ankle[0] + (s.rig.body === 'under_bar' ? 0 : 3)) };
      const p = g.under === 'shoulders' ? add(onTorso(s.end, -3, -5), [0, 0, 0]) : g.under === 'hands' ? add(hands(s.start), [s.rig.body === 'hanging' ? -4 : -1, 1.6, 0]) : add(s.start.legL.ankle, [-3, 4, 0]);
      return { fixed: crossBench(p[0], p[1]) };
    },
  },
  flat_bench: {
    draw(_, s) {
      const y = Math.min(s.start.armL.hand[1], s.start.legL.knee[1] + 3) + 1.8;
      return { fixed: flatBench(s.start.legL.ankle[0] - 10, s.start.armL.hand[0] + 11, Math.min(y, FLOOR - 12)) };
    },
  },
  seat: {
    draw(g, s) {
      const { hip } = s.start;
      const lean = Math.min(leanOf(s.start), leanOf(s.end), 0);
      const shown = g.back === undefined ? 62 : g.back;
      const handles = (['arm', 'leftArm'] as const).some((k) => { const a = s.rig.frames[0][k]; return !!a && 'hand' in a && a.hand === 'seat_handles'; }) && !s.rig.holdOn && !s.rig.handRule;
      return {
        fixed: [
          ...seat(hip, { front: (g.front ?? 28) * CM, back: shown ? 4 : 6 }), ...(shown ? [backrest(hip, Math.max(lean, -60), { to: shown * CM }).solid] : []),
          ...(shown ? [beam([hip[0] - 12, FLOOR - 1, 0], [hip[0] - 9, hip[1] - 8, 0], 2.6)] : []),
          ...(handles ? pair((k) => [tube([hip[0] + 1, hip[1] - 0.2, k * 9], [hip[0] + 6, hip[1] - 0.2, k * 9], 0.9, INK.cable), tube([hip[0] + 1, hip[1] + 7, k * 9], [hip[0] + 1, hip[1] - 0.2, k * 9], 0.8, INK.cable)]) : []),
        ],
      };
    },
  },
  long_seat: {
    draw(_, s) {
      const { hip, leg } = s.start;
      const y = hip[1] + 5.8;
      const plate = flat(sole(leg, 1));
      return {
        fixed: [
          pad([hip[0] - 12, y, 0], [hip[0] + 17, y, 0], 12, 3), beam([hip[0] - 8, y + 1, 0], [hip[0] - 8, FLOOR - 1, 0], 2.8), foot(hip[0] - 8, 8), beam([hip[0] - 8, FLOOR - 9, 0], [plate[0] + 14, FLOOR - 9, 0], 2.8),
          ...pair((k) => [box(at(plate, k * leg.ankle[2]), scale(unit(leg.sole), 0.9), scale(unit(leg.toes), 6), [0, 0, 4], INK.pad)]), beam(add(plate, [2, 3, -10]), add(plate, [2, 3, 10]), 2.2), beam([plate[0] + 2, plate[1] + 3, 0], [plate[0] + 2, FLOOR - 9, 0], 2.4), beam([plate[0] + 14, FLOOR - 9, 0], [plate[0] + 14, FLOOR, 0], 2.4),
        ],
      };
    },
  },
  chest_pad: {
    draw(_, s) {
      const upright = leanOf(s.start) < 20;
      const [low, high] = [onTorso(s.start, upright ? -15 : -16, 6.4), onTorso(s.start, 2, 6.4)];
      const mid = lerp(low, high, upright ? 0.35 : 0.5);
      return { fixed: [pad(low, high, 9.5, 3), ...(upright ? [beam(add(mid, [1, 0, 0]), [mid[0] + 11, mid[1], 0], 2.6), beam([mid[0] + 11, mid[1] - 16, 0], [mid[0] + 11, FLOOR - 1, 0], 3)] : [beam(add(mid, [0, 1.6, 0]), [mid[0] - 6, FLOOR - 1, 0], 2.8), base(mid[0] - 34, mid[0] + 26, 2.6), foot(mid[0] - 34, 9), foot(mid[0] + 26, 9)])] };
    },
  },
  preacher_pad: {
    draw(_, s) {
      const { arm } = s.start;
      const u = unit(sub(flat(arm.elbow), flat(arm.shoulder)));
      const under: V3 = [-u[1], u[0], 0];
      const p = add(add(flat(arm.elbow), u, -3.4), under, 3.8);
      return { fixed: [box(p, scale(u, 8), scale(under, 1.5), [0, 0, 13], INK.pad, { round: 0.6 }), beam(add(p, under, 1), [p[0] + 3.6, FLOOR - 1, 0], 2.8), base(s.start.hip[0] - 2, p[0] + 12), foot(p[0] + 12, 9)] };
    },
  },
  thigh_pad: {
    draw(_, s) {
      const p = add(flat(lerp(s.start.leg.hip, s.start.leg.knee, 0.86)), [0, -6.2, 0]);
      return { fixed: [roller(p, 11, 2.7, INK.pad), beam(add(p, [0, 1.4, 0]), [s.start.hip[0] + 28, p[1] + 1.4, 0], 2.4)] };
    },
  },
  mat: {
    draw(_, s) {
      const near = [s.start, s.end].flatMap((j) => [j.hip, j.head, j.leg.knee, j.leg.ankle, j.legL.ankle, j.arm.elbow, j.arm.hand, j.armL.elbow, j.armL.hand].filter((p) => p[1] > FLOOR - 24));
      const span = (axis: 0 | 2, edge: number, least: number): [number, number] => {
        const [a, b] = [Math.min(...near.map((p) => p[axis])), Math.max(...near.map((p) => p[axis]))];
        return [(a + b) / 2, Math.max(least, (b - a) / 2 + edge)];
      };
      const [[x, long], [z, wide]] = [span(0, 8, 13), span(2, 5, 13)];
      return { fixed: [box([x, FLOOR - 0.3, z], [long, 0, 0], [0, 0.4, 0], [0, 0, wide], INK.pad)] };
    },
  },
  step: {
    plan: (_, rig) => { rig.onBalls = true; rig.ground = rig.body === 'seated' ? FLOOR - 5 : FLOOR - 6.4; rig.forget(); },
    draw(_, s) {
      const ground = s.rig.ground;
      const toe = add(flat(s.start.leg.ankle), scale(unit(s.start.leg.toes), 5));
      return { fixed: [box([toe[0] + 3.4, (ground + FLOOR) / 2, 0], [5.4, 0, 0], [0, (FLOOR - ground) / 2, 0], [0, 0, 13], INK.pad)] };
    },
  },
  box: {
    plan(g, rig) {
      if (rig.body === 'hands_and_feet' || rig.body === 'under_bar') rig.feetUp = g.height * CM;
      else rig.boxTop = FLOOR - g.height * CM;
      rig.forget();
    },
    draw(g, s) {
      const h = g.height * CM;
      const x = [s.start, s.end].map((j) => j.leg.ankle).sort((a, b) => a[1] - b[1])[0][0];
      return { fixed: [box([x + 4, FLOOR - h / 2, 0], [10, 0, 0], [0, h / 2, 0], [0, 0, 13], INK.pad)] };
    },
  },
  platform: {
    plan(g, rig) { rig.ground = FLOOR - (g.height ?? 12) * CM; rig.footTilt = g.tilt ?? 0; rig.forget(); },
    draw(g, s) {
      const { leg } = s.start;
      const p = add(flat(sole(leg, 3)), unit(leg.sole), 1);
      const plate = box(p, scale(unit([leg.toes[0], leg.toes[1], 0]), 9), scale(unit([leg.sole[0], leg.sole[1], 0]), 1), [0, 0, 14], INK.frame);
      // A high platform stands on legs
      const legs = FLOOR - p[1] < 9 ? [] : pair((k) => [-7, 7].map((dx) => beam([p[0] + dx, FLOOR, k * 12], [p[0] + dx, p[1] + 1 + dx * Math.tan(((g.tilt ?? 0) * Math.PI) / 180), k * 12], 2.4)));
      return { fixed: [plate, ...legs] };
    },
  },
  pullup_bar: {
    plan(g, rig) { rig.barHeight = g.height ?? (rig.body === 'under_bar' ? 95 : 225); rig.forget(); },
    draw(g, s) {
      const h = hands(s.start);
      const z = (g.width ?? 65) * CM;
      return {
        fixed: [
          ...pair((k) => [beam([h[0], FLOOR, k * z], [h[0], h[1] - 2, k * z], 3), beam([h[0] - 10, FLOOR - 1, k * z], [h[0] + 12, FLOOR - 1, k * z], 2.6)]), tube(at(h, -z), at(h, z), 1, INK.cable), foot(h[0] + 11, z),
        ],
      };
    },
  },
  dip_bars: {
    plan: (_, rig) => { rig.barHeight = 112; rig.forget(); },
    draw(_, s) {
      const [x, y, z] = s.start.arm.hand;
      return {
        fixed: pair((k) => [
          tube([x - 18, y + 0.6, k * z], [x + 16, y + 0.6, k * z], 1.2, INK.cable), post(x + 12, k * z, y + 0.6), post(x - 12, k * z, y + 0.6), beam([x - 18, FLOOR - 1, k * z], [x + 20, FLOOR - 1, k * z], 2.4),
        ]).concat(foot(x + 16, z)),
      };
    },
  },
  captains_chair: {
    plan(_, rig) { rig.hipY = Math.min(rig.hipY, FLOOR - 45); rig.holdOn = (j, k) => hold(add(j.chest, [9.4, 10.6, k * 11.4]), [-0.5, 1, 0.3 * k]); rig.forget(); },
    draw(_, s) {
      const { elbow, hand } = s.start.arm;
      const [x, y] = [elbow[0], elbow[1] + 2.6];
      const m = s.start.hip[0] - 13;
      return {
        fixed: [
          ...pair((k) => [
            post(m, k * 13, y - 3, 2.8), beam([m - 8, FLOOR - 1, k * 13], [m + 32, FLOOR - 1, k * 13], 2.6), beam([m, y + 2, k * 13], [hand[0] - 1, y + 2, k * 13], 2.2), pad([x - 5, y, k * 11.4], [hand[0] - 1.6, y, k * 11.4], 5, 2.6), tube([hand[0], y + 1, k * 11.4], [hand[0], hand[1] - 2.6, k * 11.4], 0.9, INK.cable),
          ]),
          beam([m, y - 3, -13], [m, y - 3, 13], 2.6), foot(m - 8, 13), pad(add(s.start.hip, [-6.6, 2, 0]), add(s.start.chest, [-6.6, -2, 0]), 11.5, 3), beam([m, y - 3, 0], [m + 6, y - 3, 0], 2.4),
        ],
      };
    },
  },
  back_extension_bench: {
    draw(_, s) {
      const { hip, leg } = s.start;
      const ankle = flat(leg.ankle);
      const u = unit(sub(flat(leg.knee), ankle));
      const front: V3 = [-u[1], u[0], 0];
      const p = add(add(hip, u, -4), front, 6.4);
      return {
        fixed: [
          pad(add(p, u, -5), add(p, u, 5), 16, 4), beam(p, [p[0] - 12, FLOOR - 1, 0], 2.8), beam(p, [p[0] + 14, FLOOR - 1, 0], 2.6), base(ankle[0] - 10, p[0] + 20), foot(ankle[0] - 10, 10), foot(p[0] + 20, 10),
          box(add(ankle, scale(u, -4)), scale(front, 4.6), scale(u, 0.9), [0, 0, 11], INK.pad), roller(add(add(ankle, front, -4.8), u, 1), 9, 2.4, INK.pad), beam(add(ankle, scale(u, -4)), add(add(ankle, front, -4.8), u, 1), 2), beam(add(ankle, scale(u, -4)), [ankle[0] - 8, FLOOR - 1, 0], 2.4),
        ],
      };
    },
  },
  ankle_lock: {
    draw(_, s) {
      const p = add(flat(s.start.leg.ankle), [2, -5.6, 0]);
      return { fixed: [roller(p, 9, 2.6, INK.pad), tube(at(p, -11), at(p, 11), 0.8, INK.frame), ...pair((k) => [beam([p[0] - 5.6, FLOOR - 1, k * 11], at(p, k * 11), 2.2), beam([p[0] + 5.6, FLOOR - 1, k * 11], at(p, k * 11), 2.2)])] };
    },
  },
  side_rails: {
    plan(_, rig) {
      // Hands stay where they are at the end, the body moves between them
      const { hip } = rig.joints(1);
      rig.holdOn = (_j, k) => hold(add(hip, [5, -4, k * 14.5]), [-1, 0.5, 0.5 * k]);
      rig.forget();
    },
    draw(_, s) {
      const [x, y, z] = s.end.arm.hand;
      return { fixed: [box([x - 2, FLOOR - 0.6, 0], [18, 0, 0], [0, 0.7, 0], [0, 0, 16.5], INK.frame), ...pair((k) => [beam([x + 6, FLOOR, k * z], [x + 6, y + 0.6, k * z], 2.6), tube([x + 7, y + 0.6, k * z], [x - 6, y + 0.6, k * z], 1.1, INK.cable)])] };
    },
  },
  wall: {
    draw(g, s) {
      const all = [s.start, s.end].flatMap((j) => [j.hip, j.chest, j.arm.hand, j.leg.ankle, j.head]).map((p) => p[0]);
      const x = g.side === 'front' ? Math.max(...all) + 7 : Math.min(...all) - 7;
      return { fixed: [box([x, FLOOR - 40, 0], [0.8, 0, 0], [0, 40, 0], [0, 0, 26], INK.rubber)] };
    },
  },

  // ---------- pulling
  cable: {
    plan(g, rig) {
      const kind = handleOf(g, rig);
      if (kind === 'bar' || kind === 'wide_bar') oneBar(rig);
      if (holdsFrame(rig)) {
        // Hands stay on the frame of the machine while the body moves
        const spot = rig.joints(0);
        rig.handRule = (_t, _hand, _shoulder, k) => (k === 1 ? spot.arm.hand : spot.armL.hand);
        rig.forget();
      }
    },
    draw(g, s) {
      const { wheel, back } = origin(g, s);
      const kind = handleOf(g, s.rig);
      const legs = kind === 'ankle_cuff';
      const single = kind === 'handle' || legs;
      const lift = (t: number, k: K = 1): number => {
        const from = (j: Joints) => (legs ? j.leg.ankle : single ? (k === 1 ? j.arm.hand : j.armL.hand) : hands(j));
        const w = at(wheel, k * wheel[2]);
        return Math.max(0, Math.min(14, 0.8 * (dist(from(s.at(t)), w) - Math.min(dist(from(s.start), w), dist(from(s.end), w)))));
      };
      const ends = (t: number): Solid[] => {
        const j = s.at(t);
        if (legs) return [tube(add(j.leg.ankle, [0, -1.6, 0]), add(j.leg.ankle, [0, 1, 0]), 2.2, INK.load), ...cable(j.leg.ankle, wheel)];
        if (!single) {
          const { solids, clip } = handle(kind, j, wheel);
          return [...solids, ...cable(clip, wheel)];
        }
        const one = (hand: V3, w: V3) => [...strap(hand, w), ...cable(add(hand, unit(sub(w, hand)), 5), w)];
        if (g.from === 'both_sides') return pair((k) => one(k === 1 ? j.arm.hand : j.armL.hand, at(wheel, k * wheel[2])));
        // One handle for both hands, or a single working arm
        const apart = dist(j.arm.hand, j.armL.hand);
        if (apart < 7) return [grip(hands(j), [0, 1, 0]), ...cable(add(hands(j), unit(sub(wheel, hands(j))), 3), wheel)];
        if (s.rig.spec.start.leftArm) return one(j.arm.hand, wheel);
        return pair((k) => one(k === 1 ? j.arm.hand : j.armL.hand, at(wheel, k * 20)));
      };
      const twin = g.from === 'both_sides' || (single && !legs && dist(s.start.arm.hand, s.start.armL.hand) >= 7 && !s.rig.spec.start.leftArm && (g.from === 'front' || g.from === 'behind'));
      if (twin) {
        const tower = (k: K, up = 0) => cableColumn(g.from === 'both_sides' ? at(wheel, k * wheel[2]) : at(wheel, k * 20), g.from === 'both_sides' ? [0, 0, k] : back, { lift: up });
        return { fixed: pair((k) => tower(k).fixed), load: (t) => [...pair((k) => tower(k, lift(t, k)).load), ...ends(t)] };
      }
      if (g.from === 'above') {
        const { hip } = s.start;
        const [m, x] = [hip[0] + 28, hip[0] + 36];
        const top = wheel[1] - 4.5;
        return {
          fixed: [
            ...stack(x, 0, 0, { top: Math.max(top + 8, -2) }).fixed, beam([m, FLOOR - 1, 0], [m, top, 0], 3), beam([x, Math.max(top + 8, -2), 0], [m, Math.max(top + 8, -2), 0], 2.4), base(hip[0] + 2, x), beam([m + 1.5, top, 0], [wheel[0] - 2, top, 0], 2.8), pulley(wheel),
          ],
          load: (t) => [...stack(x, 0, lift(t), { top: Math.max(top + 8, -2) }).load, ...ends(t)],
        };
      }
      return { fixed: cableColumn(wheel, back).fixed, load: (t) => [...cableColumn(wheel, back, { lift: lift(t) }).load, ...ends(t)] };
    },
  },
  band: {
    draw(g, s) {
      if (g.from === 'between_hands') return { load: (t) => [tube(s.at(t).arm.hand, s.at(t).armL.hand, 0.6, INK.load)] };
      if (g.from === 'under_feet') return { load: (t) => { const j = s.at(t); return [tube(j.arm.hand, sole(j.leg, 2), 0.55, INK.load), tube(j.armL.hand, sole(j.legL, 2), 0.55, INK.load), tube(sole(j.leg, 2), sole(j.legL, 2), 0.55, INK.load)]; } }; 
      const { wheel } = origin(g, s);
      const both = g.from === 'both_sides';
      return {
        fixed: g.from === 'above' ? [] : pair((k) => (both || k === 1 ? [post(wheel[0], both ? k * wheel[2] : wheel[2], wheel[1] - 5)] : [])),
        load: (t) => { const j = s.at(t); return [tube(j.arm.hand, wheel, 0.55, INK.load), tube(j.armL.hand, both ? flip(wheel) : wheel, 0.55, INK.load)]; },
      };
    },
  },
  straps: {
    draw(_, s) {
      const hand = hands(s.end);
      const top: V3 = [hand[0], Math.min(hand[1] - 34, 2), 0];
      return { fixed: [tube(add(top, [0, 0, -14]), add(top, [0, 0, 14]), 1.2, INK.frame)], load: (t) => pair((k) => { const h = k === 1 ? s.at(t).arm.hand : s.at(t).armL.hand; return [grip(h, [0, 0, 1], 2.8), tube(add(h, [0, -1, 0]), top, 0.45, INK.load)]; }) };
    },
  },

  // ---------- machines
  lever, sled,
  assist: {
    draw(_, s) {
      const x = s.start.hip[0] + 31;
      const bar = s.start.arm.hand;
      const on = (j: Joints): V3 => add(flat(j.leg.knee), [-4, 5, 0]);
      const rise = on(s.start)[1] - on(s.end)[1];
      return {
        fixed: [
          ...stack(x, 0, 0, { top: 10 }).fixed,
          ...pair((k) => [
            post(x - 12, k * 15, bar[1] - 1, 3), beam([x - 44, FLOOR - 1, k * 15], [x, FLOOR - 1, k * 15], 2.6), beam([x - 12, bar[1], k * 15], [bar[0], bar[1], k * 15], 2.4), tube([bar[0], bar[1], k * 15], [bar[0], bar[1], k * 24], 0.95, INK.cable), tube([bar[0], bar[1], k * 15], [bar[0] - 8, bar[1] + 2, k * 15], 0.95, INK.cable),
          ]),
          beam([x - 12, bar[1], -15], [x - 12, bar[1], 15], 2.6), foot(x - 42, 15),
        ],
        load: (t) => { const p = on(s.at(t)); const up = (on(s.start)[1] - p[1]) / (rise || 1); return [...stack(x, 0, 12 * (1 - up), { top: 10 }).load, pad(add(p, [-10, 0, 0]), add(p, [8, 0, 0]), 18, 2.6, INK.load), beam(add(p, [7, 2, 0]), [x - 8, p[1] + 8, 0], 2.4, 2.4, INK.load)]; },
      };
    },
  },

  // ---------- cardio
  treadmill: {
    plan(g, rig) {
      const slope = (g.incline ?? 0) / 100 * 1.5;
      if (slope) rig.driver = (_, pose) => {
        const tip = (leg: typeof pose.leg) => ({ ...leg, foot: add(leg.foot, [0, -(leg.foot[0] - pose.hip[0]) * slope, 0]) as V3, toe: (leg.toe ?? 0) - (Math.atan(slope) * 180) / Math.PI });
        return { ...pose, leg: tip(pose.leg), legL: tip(pose.legL!) };
      };
    },
    draw(g, s) {
      const slope = (g.incline ?? 0) / 100 * 1.5;
      const n = 40;
      // The belt lies under the lowest foot of the stride
      const low = Math.max(...Array.from({ length: n }, (_, i) => { const p = s.at(i / n).leg.ankle; return p[1] + 3 + (p[0] - s.start.hip[0]) * slope; }));
      const x = s.start.hip[0];
      const on = (dx: number): V3 => [x + dx, low + 1.7 - dx * slope, 0];
      const [back, front] = [on(-36), on(34)];
      const [px, top] = [front[0], s.start.chest[1] + 1];
      return {
        fixed: [
          beam(back, front, 24, 3.4, INK.rubber),
          ...pair((k) => [beam(add(back, [0, -0.6, k * 13.4]), add(front, [0, -0.6, k * 13.4]), 3, 4, INK.frame), beam([px - 3, front[1], k * 13.4], [px + 3, top, k * 13.4], 2.6), tube([px + 2, top + 9, k * 13.4], [px - 16, top + 10, k * 13.4], 1.1, INK.cable)]),
          box([px + 1, front[1] + 1, 0], [5, 0, 0], [0, 3.4, 0], [0, 0, 14], INK.pad, { round: 0.6 }), box([px + 2.4, top - 2, 0], [1.2, 0.6, 0], [-2.6, 5, 0], [0, 0, 12], INK.pad, { round: 0.6 }), box([px + 0.9, top - 2.6, 0], [0.4, 0.2, 0], [-1.6, 3, 0], [0, 0, 7], INK.cable),
        ],
        load: (t) => [0, 1, 2, 3].map((i) => { const p = lerp(front, back, (wrap(t * 1.75) + i) / 4); return beam(add(p, [0, -1.9, -10]), add(p, [0, -1.9, 10]), 1.4, 0.3, INK.load); }),
      };
    },
  },
  bike: {
    plan(_, rig) {
      const crank = (hip: V3): V3 => add(hip, [11, 29, 0]);
      rig.driver = (t, pose) => ({ ...pose, leg: pedal(crank(pose.hip), 6.6, t, 1).leg, legL: pedal(crank(pose.hip), 6.6, t, -1).leg, arm: hold(add(pose.hip, [32.6, -7.6, 8.6]), [-0.2, 1, 0.5]), armL: hold(add(pose.hip, [32.6, -7.6, -8.6]), [-0.2, 1, -0.5]) });
    },
    draw(_, s) {
      const { hip } = s.start;
      const p = (x: number, y: number, z = 0): V3 => [hip[0] + x, hip[1] + y, z];
      const floor = (x: number, z = 0): V3 => [hip[0] + x, FLOOR - 1.2, z];
      const crank = p(11, 29);
      return {
        fixed: [
          foot(hip[0] - 17, 10), foot(hip[0] + 47, 10), beam(floor(-17), p(11, 28), 2.8), beam(floor(47), p(35, 26), 2.8), beam(p(11, 28), p(0, 7), 2.6), beam(p(11, 28), p(33, 5), 3), beam(p(33, 5), p(36, 26), 2.6), beam(p(33, 5), p(31, -7), 2.4),
          pad(p(-6, 5.4), p(5, 5.4), 6, 2.4), box(p(31, -11), [1, 0.6, 0], [-1.6, 3, 0], [0, 0, 4], INK.pad), tube(p(31, -6, -9), p(31, -6, 9), 1, INK.cable), ...pair((k) => [tube(p(31, -6, k * 9), p(38, -8, k * 8), 1, INK.cable)]),
        ],
        load: (t) => [disc(p(37, 27.6, -1.8), p(37, 27.6, 1.8), 12.4, INK.load, { rim: 0.8, hub: 0.14, spokes: 5, spin: t * 2 }), ...crankArms(crank, t, 6.6)],
      };
    },
  },
  air_bike: {
    plan(_, rig) {
      const crank = (hip: V3): V3 => add(hip, [11, 29, 0]);
      const wave = (t: number) => 5 * Math.cos((t + 0.1) * TURN);
      rig.driver = (t, pose) => ({
        ...pose, leg: pedal(crank(pose.hip), 6.2, t, 1).leg, legL: pedal(crank(pose.hip), 6.2, t, -1).leg,
        arm: hold(add(pose.hip, [20 + wave(t), -7.4 - wave(t) * 0.12, 9]), [-0.6, 1, 0.5]), armL: hold(add(pose.hip, [20 - wave(t), -7.4 + wave(t) * 0.12, -9]), [-0.6, 1, -0.5]),
      });
    },
    draw(_, s) {
      const { hip } = s.start;
      const p = (x: number, y: number, z = 0): V3 => [hip[0] + x, hip[1] + y, z];
      const crank = p(11, 29);
      return {
        fixed: [
          foot(hip[0] - 17, 11), foot(hip[0] + 57, 11), base(hip[0] - 17, hip[0] + 57), beam([hip[0] + 9, FLOOR - 2, 0], p(0, 7), 2.8), beam(p(9, 27), p(25, 27), 2.8), pad(p(-7, 5.4), p(5, 5.4), 8, 2.6), ...pair((k) => [beam([hip[0] + 51, FLOOR - 1, k * 4], p(41, 16, k * 4), 2.2)]),
          box(p(31, -15), [1, 0.4, 0], [-1, 3, 0], [0, 0, 4], INK.pad), beam(p(31, -12), p(35, 0), 2),
        ],
        load: (t) => [
          disc(p(41, 15, -2.6), p(41, 15, 2.6), 18, INK.load, { rim: 0.88, hub: 0.12, spokes: 10, spin: t * 0.5 }), ...crankArms(crank, t, 6.2),
          ...pair((k) => { const h = k === 1 ? s.at(t).arm.hand : s.at(t).armL.hand; return [tube(p(26, 23, k * 9), add(h, [0.5, 3.6, 0]), 1, INK.load), grip(h, [0, 1, 0], 4)]; }),
        ],
      };
    },
  },
  elliptical: {
    plan(_, rig) {
      const step = (hip: V3, t: number, k: K): V3 => { const a = (k === 1 ? t : t + 0.5) * TURN; return add(hip, [1 + 10.5 * Math.cos(a), 33.4 + 4 * Math.sin(a), k * 6.6]); };
      rig.driver = (t, pose) => ({
        ...pose,
        leg: { foot: add(step(pose.hip, t, 1), [-1.6, -3.8, 0]), toe: 8 - 8 * Math.cos(t * TURN), out: 2 }, legL: { foot: add(step(pose.hip, t, -1), [-1.6, -3.8, 0]), toe: 8 + 8 * Math.cos(t * TURN), out: 2 },
        arm: hold(add(pose.hip, [14.6 - 5.4 * Math.cos(t * TURN), -12, 10]), [-0.5, 1, 0.4]), armL: hold(add(pose.hip, [14.6 + 5.4 * Math.cos(t * TURN), -12, -10]), [-0.5, 1, -0.4]),
      });
    },
    draw(_, s) {
      const { hip } = s.start;
      const p = (x: number, y: number, z = 0): V3 => [hip[0] + x, hip[1] + y, z];
      return {
        fixed: [foot(hip[0] - 29, 12), foot(hip[0] + 47, 12), base(hip[0] - 29, hip[0] + 47), beam([hip[0] + 29, FLOOR - 1.4, 0], p(25, -17), 3), box(p(23.6, -21), [1.2, 0.6, 0], [-2, 4.4, 0], [0, 0, 7], INK.pad, { round: 0.6 }), ...pair((k) => [tube(p(24.6, -7), p(19, -7, k * 5), 1, INK.cable)])],
        load: (t) => [disc(p(42, 28, -2), p(42, 28, 2), 11.5, INK.load, { rim: 0.8, hub: 0.14, spokes: 5, spin: t }), ...pair((k) => {
          const j = s.at(t);
          const [step, top] = [add((k === 1 ? j.leg : j.legL).ankle, [1.6, 3.8, 0]), (k === 1 ? j.arm : j.armL).hand];
          const joint = p(25 + (step[0] - hip[0]) * 0.42, 29, k * 10);
          return [
            pad([step[0] - 6.4, step[1] + 0.6, k * 6.6], [step[0] + 6.4, step[1] + 0.6, k * 6.6], 5.4, 2, INK.load), beam([step[0] + 6, step[1] + 1, k * 6.6], at(joint, k * 7.4), 2, 2, INK.load), beam(joint, p(26, 5, k * 10), 2, 2, INK.load),
            tube(p(26, 5, k * 10), add(top, [1.5, 6, 0]), 1, INK.load), tube(add(top, [1.5, 6, 0]), add(top, [0, -4, 0]), 1, INK.load),
          ];
        })],
      };
    },
  },
  rower: {
    draw(_, s) {
      const foot0 = flat(s.start.leg.ankle);
      const y = s.start.hip[1] + 7.8;
      const x = foot0[0];
      const back = s.end.hip[0] - 28;
      return {
        fixed: [
          beam([back, y, 0], [x + 14, y, 0], 3.2, 2.6), foot(back + 2, 8), beam([back + 2, FLOOR - 1, 0], [back + 2, y, 0], 2.4), foot(x + 14, 10), beam([x + 14, FLOOR - 1, 0], [x + 14, y, 0], 2.4),
          ...pair((k) => [box(at(sole(s.start.leg, 2), k * 6), scale(unit(s.start.leg.sole), 0.9), scale(unit(s.start.leg.toes), 6), [0, 0, 3], INK.pad)]), disc([x + 24, y - 12.4, -3.4], [x + 24, y - 12.4, 3.4], 13, INK.pad, { rim: 0.86, hub: 0.2, spokes: 8 }),
          beam([x + 14, y, 0], [x + 24, y - 12.4, 0], 2.4), beam([x + 16, y - 22, 0], [x + 12, y - 44, 0], 2), box([x + 10.4, y - 46, 0], [1, 0.2, 0], [-0.8, 3.6, 0], [0, 0, 4.6], INK.pad), pulley([x + 14, y - 22.4, 0]),
        ],
        load: (t) => { const j = s.at(t); const h = hands(j); return [pad([j.hip[0] - 5.6, y - 2.4, 0], [j.hip[0] + 5, y - 2.4, 0], 9, 2.2, INK.load), tube(at(h, -13), at(h, 13), 0.95, INK.load), tube(h, [x + 14, y - 24.4, 0], 0.4, INK.cable)]; },
      };
    },
  },
  stair_climber: {
    plan(_, rig) {
      // Every step slides back and down while the feet take turns climbing
      const climb = (hip: V3, q: number, k: K) => {
        const x = wrap(q);
        if (x < 0.6) return { foot: add(hip, [14 - 26 * x, 21 + 18 * x, k * 4.6]) as V3, toe: 3 * x, out: 3 };
        const f = (x - 0.6) / 0.4;
        const e = f * f * (3 - 2 * f);
        return { foot: add(hip, [-1.6 + 15.6 * e, 31.8 - 10.8 * e - 5 * Math.sin(Math.PI * f), k * 4.6]) as V3, toe: 1.8 + 16 * Math.sin(Math.PI * f), out: 3 };
      };
      rig.driver = (t, pose) => ({ ...pose, leg: climb(pose.hip, t, 1), legL: climb(pose.hip, t + 0.5, -1), arm: hold(add(pose.hip, [14, 0, 12.8]), [-0.8, 0.8, 0.5]), armL: hold(add(pose.hip, [14, 0, -12.8]), [-0.8, 0.8, -0.5]) });
    },
    draw(_, s) {
      const { hip } = s.start;
      const [x, y] = [hip[0], hip[1]];
      return {
        fixed: [
          ...pair((k) => [
            beam([x - 26, FLOOR - 1, k * 13], [x + 40, FLOOR - 1, k * 13], 2.6), beam([x + 38, FLOOR, k * 13], [x + 34, y - 7, k * 13], 2.6), tube([x + 34, y - 5, k * 13], [x + 8, y + 2.2, k * 13], 1.1, INK.cable), beam([x - 8, FLOOR - 1, k * 13], [x + 36, y + 27, k * 13], 2.6),
          ]),
          box([x + 35, y - 11, 0], [1.2, 0.8, 0], [-2.4, 5, 0], [0, 0, 11], INK.pad, { round: 0.6 }), beam([x + 34, y - 4, -13], [x + 34, y - 4, 13], 2.2),
        ],
        load: (t) => {
          const slide = wrap(t * 2 + 0.7);
          return [-1, 0, 1, 2, 3].flatMap((i) => {
            const [dx, dy] = [20 - 13 * (i + slide), 22 + 9 * (i + slide)];
            return dx < -16 || y + dy > FLOOR - 4 ? [] : [box([x + dx + 5, y + dy + 3.4, 0], [6.4, 0, 0], [0, 3.4, 0], [0, 0, 11.4], INK.load)];
          });
        },
      };
    },
  },

  // ---------- anything else
  part: {
    draw(g, s) {
      const color = INK[g.color ?? (g.follows ? 'load' : 'frame')];
      const wide = (g.wide ?? g.thick ?? 6) * CM;
      const thick = (g.thick ?? 6) * CM;
      const shape = (t: number): Solid[] => {
        const j = s.at(t);
        const o: V3 = !g.follows ? [s.start.hip[0], FLOOR, 0] : flat({ hands: hands(j), feet: middle(j.leg.ankle, j.legL.ankle), hips: j.hip, chest: j.chest }[g.follows]);
        const p = (q: Point, k: K): V3 => add(o, [q[0] * CM, -q[1] * CM, k * q[2] * CM]);
        const one = (k: K): Solid[] => {
          const [a, b] = [p(g.from, k), p(g.to, k)];
          if (g.shape === 'tube') return [tube(a, b, thick / 2, color)];
          if (g.shape === 'pad') return [pad(a, b, wide, thick, color)];
          if (g.shape === 'disc') return [disc(a, b, wide / 2, color, { rim: 0.72, hub: 0.16 })];
          return [beam(a, b, wide, thick, color)];
        };
        return g.both ? [...one(1), ...one(-1)] : one(1);
      };
      return g.follows ? { load: shape } : { fixed: shape(0) };
    },
  },
};

export function planGear(gear: readonly Gear[], rig: Rig): void {
  for (const g of gear) (KINDS[g.type] as Kind<GearType>).plan?.(g as never, rig);
  rig.forget();
}
export function drawGear(gear: readonly Gear[], scene: Scene): { fixed: Solid[]; load: (t: number) => Solid[] } {
  const drawn = gear.map((g) => (KINDS[g.type] as Kind<GearType>).draw(g as never, scene));
  return { fixed: drawn.flatMap((d) => d.fixed ?? []), load: (t) => drawn.flatMap((d) => d.load?.(t) ?? []) };
}
