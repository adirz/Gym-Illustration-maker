import { INK, decal, loft, shade, type Patch, type Ring, type Solid } from './solids.js';
import { RAD, across, add, cross, dist, dot, flip, lerp, rotate, scale, sub, unit, type V3 } from './space.js';

/**
 * The lifter. A pose only says where the hips, hands and feet are and which way elbows and
 * knees point. The joints follow from fixed limb lengths, so the body keeps human
 * proportions and hands and feet land exactly on the equipment.
 */
export const BONES = { torso: 18.6, upperArm: 12.4, forearm: 12.2, thigh: 17.6, shin: 17.4, neck: 9.6 };
export const SHOULDER = 7.8;
export const HIP = 3.8;
/** Height of the ankle above the sole. */
export const ANKLE = 3;

export interface Arm {
  hand: V3;
  /** Direction the elbow points. Defaults to down, back and slightly out. */
  elbow?: V3;
}
export interface Leg {
  /** Ankle. */
  foot: V3;
  /** Direction the knee points. Defaults to forwards. */
  knee?: V3;
  /** Direction of the toes in degrees: 0 forwards, 90 down. */
  toe?: number;
  /** Toes turned out, in degrees. */
  out?: number;
}
export interface Pose {
  hip: V3;
  /** Torso angle in degrees: 0 upright, 90 face down, -90 lying on the back. */
  lean: number;
  /** Extra head tilt in degrees, forwards. */
  nod?: number;
  /** How far the spine rounds backwards. */
  round?: number;
  /** Shoulders turned against the hips in degrees, right shoulder backwards. */
  twist?: number;
  /** Whole body rolled around its front-to-back line through the hips, in degrees. */
  roll?: number;
  /** Right side. The left side mirrors it unless given. */
  arm: Arm;
  armL?: Arm;
  leg: Leg;
  legL?: Leg;
}

export interface ArmJoints { shoulder: V3; elbow: V3; hand: V3; /** Out of the back of the elbow. */ point: V3 }
export interface LegJoints { hip: V3; knee: V3; ankle: V3; point: V3; toes: V3; sole: V3 }
export interface Joints {
  hip: V3;
  /** Middle of the shoulder line. */
  chest: V3;
  head: V3;
  up: V3;
  fwd: V3;
  right: V3;
  /** The same three directions at the shoulders, after any twist. */
  shoulderRight: V3;
  chestFwd: V3;
  arm: ArmJoints;
  armL: ArmJoints;
  leg: LegJoints;
  legL: LegJoints;
}

/** Middle joint of a two-bone limb from a to b that bends towards `pole`. */
export function bend(a: V3, b: V3, l1: number, l2: number, pole: V3): { mid: V3; point: V3 } {
  const u = unit(sub(b, a));
  const d = Math.min(dist(a, b), l1 + l2 - 0.02);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const point = across(pole, u);
  return { mid: add(add(a, u, along), point, Math.sqrt(Math.max(0, l1 * l1 - along * along))), point };
}

/** Directions of the torso for a lean: along the spine, out of the chest. */
export const torso = (lean: number): { up: V3; fwd: V3 } => ({
  up: [Math.sin(lean * RAD), -Math.cos(lean * RAD), 0],
  fwd: [Math.cos(lean * RAD), Math.sin(lean * RAD), 0],
});

/** Hips, spine and shoulders of a pose, without its limbs. */
export type Trunk = Omit<Joints, 'arm' | 'armL' | 'leg' | 'legL'>;
export function solveTrunk(p: Omit<Pose, 'arm' | 'leg' | 'armL' | 'legL'>): Trunk {
  const base = torso(p.lean);
  const roll = (v: V3): V3 => (p.roll ? rotate(v, base.fwd, p.roll) : v);
  const [up, fwd, right] = [roll(base.up), base.fwd, roll([0, 0, 1])];
  const turn = (v: V3): V3 => (p.twist ? rotate(v, up, p.twist) : v);
  const chest = add(p.hip, up, BONES.torso);
  const [shoulderRight, chestFwd] = [turn(right), turn(fwd)];
  const headUp = rotate(up, right, p.nod ?? 0);
  return { hip: p.hip, chest, up, fwd, right, shoulderRight, chestFwd, head: add(chest, headUp, BONES.neck) };
}

export function solvePose(p: Pose): Joints {
  const trunk = solveTrunk(p);
  const { chest, right, shoulderRight } = trunk;

  const arm = (a: Arm, k: 1 | -1): ArmJoints => {
    const shoulder = add(chest, shoulderRight, k * SHOULDER);
    const { mid, point } = bend(shoulder, a.hand, BONES.upperArm, BONES.forearm, a.elbow ?? [-0.5, 1, 0.35 * k]);
    return { shoulder, elbow: mid, hand: a.hand, point };
  };
  const leg = (l: Leg, k: 1 | -1): LegJoints => {
    const hip = add(p.hip, right, k * HIP);
    const { mid, point } = bend(hip, l.foot, BONES.thigh, BONES.shin, l.knee ?? [1, -0.15, 0.12 * k]);
    const [toe, out] = [(l.toe ?? 0) * RAD, (l.out ?? 8) * RAD * k];
    const toes: V3 = [Math.cos(toe) * Math.cos(out), Math.sin(toe), Math.cos(toe) * Math.sin(out)];
    return { hip, knee: mid, ankle: l.foot, point, toes, sole: across([-Math.sin(toe), Math.cos(toe), 0], toes) };
  };
  const mirrorArm: Arm = { hand: flip(p.arm.hand), elbow: p.arm.elbow && flip(p.arm.elbow) };
  const mirrorLeg: Leg = { ...p.leg, foot: flip(p.leg.foot), knee: p.leg.knee && flip(p.leg.knee) };
  return {
    ...trunk,
    arm: arm(p.arm, 1),
    armL: arm(p.armL ?? mirrorArm, -1),
    leg: leg(p.leg, 1),
    legL: leg(p.legL ?? mirrorLeg, -1),
  };
}

// ---------------------------------------------------------------- muscles

export const MUSCLES = [
  'upper_chest', 'mid_chest', 'lower_chest', 'front_delts', 'side_delts', 'rear_delts', 'lats', 'upper_back', 'lower_back',
  'biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'obliques', 'cardio_system',
] as const;
export type MuscleGroup = (typeof MUSCLES)[number];
/** Which muscles an exercise trains. Primary ones are drawn green, secondary ones blue. */
export interface Muscles {
  primary: readonly MuscleGroup[];
  secondary?: readonly MuscleGroup[];
}
export type Heat = Partial<Record<MuscleGroup, string>>;

export function muscleHeat({ primary, secondary = [] }: Muscles): Heat {
  const paint = (names: readonly MuscleGroup[], color: string) => names.map((name) => [name, color]);
  return Object.fromEntries([...paint(secondary, INK.secondary), ...paint(primary, INK.primary)]);
}

type MuscleArea = Omit<Patch, 'color'> & { mirror?: boolean };
/** Ring numbers of the torso: 0 crotch, 1 hips, 2 waist, 3 ribs, 4 chest, 5 shoulders, 6 neck. */
const TORSO_MUSCLES: Partial<Record<MuscleGroup, MuscleArea>> = {
  glutes: { from: -0.05, to: 1.55, angle: 146, half: 40, mirror: true },
  lower_back: { from: 1.15, to: 2.75, angle: 180, half: 34 },
  lats: { from: 1.75, to: 4.3, angle: 128, half: 37, mirror: true },
  upper_back: { from: 2.9, to: 5.7, angle: 180, half: 50 },
  obliques: { from: 1, to: 3, angle: 64, half: 25, mirror: true },
  abs: { from: 0.7, to: 3.1, angle: 0, half: 31 },
  lower_chest: { from: 2.85, to: 4.2, angle: 34, half: 34, mirror: true },
  mid_chest: { from: 3.05, to: 4.85, angle: 35, half: 38, mirror: true },
  upper_chest: { from: 3.85, to: 5.2, angle: 34, half: 38, mirror: true },
};
/** Helpers first, so that primary muscles end up on top. */
const byRole = (a: { color: string }, b: { color: string }) => Number(a.color === INK.primary) - Number(b.color === INK.primary);

// ---------------------------------------------------------------- shape of the body

const ring = (at: V3, u: V3, v: V3, a: number, b = a, ball = true): Ring => ({ at, u: scale(u, a), v: scale(v, b), ball });

function trunk(j: Joints, p: Pose, heat: Heat, skin: string): Solid[] {
  const middle = add(lerp(j.hip, j.chest, 0.55), j.fwd, -(p.round ?? 0) * 2);
  // Along the spine, half-width and half-depth
  const shape: [number, number, number][] = [
    [-0.09, 4.6, 3.6], [0.1, 6.8, 4.6], [0.38, 6, 3.8], [0.62, 7.4, 4.6], [0.84, 8.5, 4.8], [1.03, 7.4, 3.8], [1.17, 3.2, 2.7],
  ];
  const rings = shape.map(([t, wide, deep]) => {
    const at = lerp(lerp(j.hip, middle, t), lerp(middle, j.chest, t), t);
    const up = unit(sub(lerp(middle, j.chest, t), lerp(j.hip, middle, t)));
    const turned = Math.min(1, Math.max(0, t));
    const right = across(lerp(j.right, j.shoulderRight, turned), up);
    const front = unit(cross(up, right));
    const fwd = dot(front, j.fwd) < 0 ? scale(front, -1) : front;
    return ring(at, fwd, right, deep, wide, false);
  });
  const patches: Patch[] = (Object.entries(TORSO_MUSCLES) as [MuscleGroup, MuscleArea][]).flatMap(([muscle, area]) => {
    const color = heat[muscle];
    if (!color) return [];
    const { mirror, ...patch } = area;
    return mirror ? [{ ...patch, color }, { ...patch, color, angle: -patch.angle! }] : [{ ...patch, color }];
  });
  const neck = unit(sub(j.head, j.chest));
  const side = across(j.right, neck);
  const face = unit(cross(neck, side));
  const front = dot(face, j.fwd) < 0 ? scale(face, -1) : face;
  // Along the neck line from the middle of the head, half-width, half-depth, shift towards the face
  const skull: [number, number, number, number][] = [
    [-5.6, 1.5, 1.4, 2.2], [-4.4, 2.7, 2.9, 1.2], [-2, 3.6, 4.2, 0.4], [0.8, 4, 4.8, 0], [3.4, 3.6, 4.3, -0.2], [5, 2.2, 2.6, -0.3], [5.7, 0.05, 0.05, -0.3],
  ];
  return [
    loft(rings, skin, {
      id: 'trunk',
      cap: INK.shorts,
      patches: [{ color: INK.shorts, from: 0, to: 1.75, band: true }, ...patches.sort(byRole)],
    }),
    loft([ring(add(j.chest, j.up, 1), front, side, 3), ring(add(j.head, neck, -4), front, side, 2.7)], skin, { id: 'neck', joins: { start: 'trunk', end: 'head' } }),
    loft(skull.map(([t, wide, deep, shift]) => ring(add(add(j.head, neck, t), front, shift), front, side, deep, wide, false)), skin, {
      id: 'head',
      joins: { start: 'neck' },
      patches: [
        { color: INK.hair, from: 1.7, to: 4, angle: 180, half: 98, band: true },
        { color: INK.hair, from: 3.75, to: 6, band: true },
        ...[25, -25].map((angle) => ({ color: INK.hair, from: 2.75, to: 3.3, angle, half: 7 })),
        ...[84, -84].map((angle) => ({ color: shade(skin, 0.8), from: 1.9, to: 3.15, angle: angle + Math.sign(angle) * 14, half: 12 })),
      ],
    }),
    loft([ring(add(add(j.head, front, 4.5), neck, 0.2), front, side, 0.4), ring(add(add(j.head, front, 4.8), neck, -1.3), front, side, 0.7)], skin, { plain: true }),
  ];
}

function armSolids(a: ArmJoints, j: Joints, k: 1 | -1, heat: Heat, skin: string): Solid[] {
  const name = k === 1 ? 'R' : 'L';
  const upper = unit(sub(a.elbow, a.shoulder));
  const lower = unit(sub(a.hand, a.elbow));
  const front = across(scale(a.point, -1), upper);
  const outer = unit(cross(upper, front));
  // The shoulder muscle keeps its front, side and back while the arm swings away from hanging down.
  const down = scale(j.up, -1);
  const axis = cross(down, upper);
  const swingBy = Math.atan2(Math.hypot(...axis), dot(down, upper)) / RAD;
  const carry = (v: V3): V3 => (swingBy < 0.5 || swingBy > 179.5 ? v : rotate(v, unit(axis), swingBy));
  const angleOf = (v: V3) => Math.atan2(dot(v, outer), dot(v, front)) / RAD;
  const delts = ([['front_delts', carry(j.chestFwd)], ['side_delts', carry(scale(j.shoulderRight, k))], ['rear_delts', carry(scale(j.chestFwd, -1))]] as const)
    .flatMap(([muscle, v]) => (heat[muscle] ? [{ color: heat[muscle]!, from: -0.35, to: 1.75, angle: angleOf(v), half: 50 }] : []));
  const at = (t: number) => lerp(a.shoulder, a.elbow, t);
  const fore = (t: number) => lerp(a.elbow, a.hand, t);
  const [f2, o2] = [across(front, lower), across(outer, lower)];
  return [
    loft(
      [ring(at(0), front, outer, 3.3), ring(at(0.22), front, outer, 3.3), ring(at(0.6), front, outer, 2.75), ring(at(1), front, outer, 2.15)],
      skin,
      {
        id: `arm${name}`,
        joins: { start: 'trunk', end: `fore${name}` },
        patches: [
          ...(heat.biceps ? [{ color: heat.biceps, from: 0.9, to: 3, angle: 0, half: 52 }] : []),
          ...(heat.triceps ? [{ color: heat.triceps, from: 0.7, to: 3, angle: 180, half: 58 }] : []),
          ...delts,
        ].sort(byRole),
      },
    ),
    loft(
      [ring(a.elbow, f2, o2, 2.15), ring(fore(0.25), f2, o2, 2.4), ring(fore(0.78), f2, o2, 1.5), ring(fore(0.93), f2, o2, 1.9), ring(a.hand, f2, o2, 2.1)],
      skin,
      {
        id: `fore${name}`,
        joins: { start: `arm${name}` },
        patches: heat.forearms ? [{ color: heat.forearms, from: 0.05, to: 2, angle: 60, half: 80 }, { color: heat.forearms, from: 0.05, to: 2, angle: 240, half: 80 }] : [],
      },
    ),
  ];
}

function legSolids(l: LegJoints, k: 1 | -1, heat: Heat, skin: string): Solid[] {
  const name = k === 1 ? 'R' : 'L';
  const thigh = unit(sub(l.knee, l.hip));
  const shin = unit(sub(l.ankle, l.knee));
  const front = across(l.point, thigh);
  const outer = unit(cross(thigh, front));
  const front2 = across(l.point, shin);
  const outer2 = unit(cross(shin, front2));
  const at = (t: number, forward = 0) => add(lerp(l.hip, l.knee, t), front, forward);
  const low = (t: number, back = 0) => add(lerp(l.knee, l.ankle, t), front2, -back);
  const side = unit(cross(l.toes, l.sole));
  const shoe = (along: number, down: number, high: number, wide: number) =>
    ring(add(add(l.ankle, l.toes, along), l.sole, down), l.sole, side, high, wide, false);
  return [
    loft(
      [ring(at(0), front, outer, 4.6), ring(at(0.3, 0.3), front, outer, 4.7), ring(at(0.72, 0.2), front, outer, 3.6), ring(at(1), front, outer, 2.9)],
      skin,
      {
        id: `thigh${name}`,
        cap: INK.shorts,
        joins: { start: 'trunk', end: `shin${name}` },
        patches: [
          { color: INK.shorts, from: 0, to: 1.65, band: true },
          ...(heat.glutes ? [{ color: heat.glutes, from: -0.6, to: 0.9, angle: 180, half: 70 }] : []),
          ...(heat.hamstrings ? [{ color: heat.hamstrings, from: 0.35, to: 2.95, angle: 180, half: 58 }] : []),
          ...(heat.quads ? [{ color: heat.quads, from: 0.3, to: 2.85, angle: 0, half: 72 }] : []),
        ],
      },
    ),
    loft(
      [ring(l.knee, front2, outer2, 2.9), ring(low(0.28, 0.6), front2, outer2, 3.15), ring(low(0.68, 0.2), front2, outer2, 2.1), ring(low(1), front2, outer2, 1.7)],
      skin,
      {
        id: `shin${name}`,
        joins: { start: `thigh${name}`, end: `foot${name}` },
        patches: heat.calves ? [{ color: heat.calves, from: 0.1, to: 2.4, angle: 180, half: 75 }] : [],
      },
    ),
    loft(
      [shoe(-2.6, 1.7, 1.2, 1.2), shoe(-1.4, 0.7, 2.2, 1.9), shoe(1.4, 0.9, 2, 1.9), shoe(4.4, 1.7, 1.3, 2.3), shoe(7, 2, 0.9, 1.6)],
      INK.shoe,
      { id: `foot${name}`, joins: {} },
    ),
  ];
}

/** Heart on the chest, for exercises that train the heart and lungs. */
const HEART: [number, number][] = [[0, 3.2], [-2.3, 1.1], [-3, -0.6], [-2.4, -2], [-1.1, -2.2], [0, -1.1], [1.1, -2.2], [2.4, -2], [3, -0.6], [2.3, 1.1]];

export function lifter(pose: Pose, heat: Heat): Solid[] {
  const j = solvePose(pose);
  const heart = add(add(j.chest, j.up, -4.6), j.chestFwd, 5.2);
  return [
    ...(heat.cardio_system ? [decal(HEART.map(([x, y]) => add(add(heart, j.shoulderRight, x), j.up, -y)), j.chestFwd, INK.primary)] : []),
    ...trunk(j, pose, heat, INK.skin),
    ...armSolids(j.arm, j, 1, heat, INK.skin),
    ...armSolids(j.armL, j, -1, heat, INK.skin),
    ...legSolids(j.leg, 1, heat, INK.skin),
    ...legSolids(j.legL, -1, heat, INK.skin),
  ];
}
