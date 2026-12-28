import { ANKLE, BONES, HIP, SHOULDER, bend, solvePose, solveTrunk, type Arm, type Joints, type Leg, type Pose, type Trunk } from './body.js';
import { direction, type Aim, type ArmSpec, type Body, type HandPlace, type Illustration, type LegSpec, type Point, type PoseSpec } from './spec.js';
import { FLOOR, RAD, add, dist, dot, len, mix, scale, sub, unit, type V3 } from './space.js';

/**
 * Turns the positions of a description into a pose at every moment. Limbs are given as angles or
 * as points measured from the shoulder or hip, so they keep their length. Then the body is put
 * where its feet, hips or hands belong, and the equipment may correct the hands and feet.
 */

type Side = 1 | -1;
export const CM = 1 / 2.5;
/** Where the lifter's feet, hips or hands stand. */
export const X0 = 44;
/** Height of the hips above the floor in cm, for bodies whose hips stay put. */
const HIP_HEIGHT: Partial<Record<Body, number>> = { seated: 55, lying: 56, face_down: 71, floor: 13.5, carried: 95 };
/** What keeps its place: the first is what the body is built on, the feet are then held as well. */
const HOLD: Record<Body, { root: 'feet' | 'hips' | 'hands' | 'knees' | 'chest' | 'elbow'; feet: boolean }> = {
  standing: { root: 'feet', feet: true }, seated: { root: 'hips', feet: true }, lying: { root: 'hips', feet: true }, face_down: { root: 'hips', feet: false },
  floor: { root: 'hips', feet: true }, kneeling: { root: 'knees', feet: false }, hanging: { root: 'hands', feet: false }, plank: { root: 'elbow', feet: true },
  hands_and_feet: { root: 'hands', feet: true }, on_shoulders: { root: 'chest', feet: true }, side_lying: { root: 'elbow', feet: true }, carried: { root: 'hips', feet: false }, under_bar: { root: 'hands', feet: true },
};
const ANGLED = (thigh: number, out: number, shin: number): LegSpec => ({ thigh: [thigh, out], shin: [shin, 0] });
const LEGS: Record<Body, LegSpec> = {
  standing: { bend: 4 }, seated: { foot: [46, -47, 11], knee: [1, 1, 0.2] }, lying: { foot: [36, -49, 18], knee: [0, 1, 0.35] }, face_down: ANGLED(90, 180, 90),
  floor: { foot: [42, -5, 7], knee: 'up' }, kneeling: { thigh: [0, 180], shin: [90, 180] }, hanging: { thigh: [2, 180], shin: [14, 180] }, plank: { foot: [-86, -14, 1], knee: 'down', toes: 78 },
  hands_and_feet: { foot: [-81, -34, 1], knee: 'down', toes: 72 }, on_shoulders: { foot: [42, -49, 8], knee: 'up' }, side_lying: { foot: [0, -26, 80] }, under_bar: { foot: [86, -14, 6], knee: 'up', toes: -50 }, carried: { thigh: [0, 0], shin: [0, 0] },
};
const ARMS: Record<Body, ArmSpec> = {
  standing: { upper: [4, 20], fore: [10, 0] }, seated: { hand: 'seat_handles' }, lying: { upper: [90, 80], fore: [180, 0] }, face_down: { upper: [20, 0], fore: [30, 0] },
  floor: { upper: [20, 60], fore: [40, 0] }, kneeling: { upper: [4, 20], fore: [10, 0] }, hanging: { upper: [180, 0], fore: [180, 0] }, plank: { upper: [0, 0], fore: [90, 0] },
  hands_and_feet: { upper: [0, 0], fore: [0, 0] }, on_shoulders: { upper: [60, 60], fore: [60, 0] }, side_lying: { upper: [0, 0], fore: [90, 0] }, carried: { upper: [4, 20], fore: [10, 0] }, under_bar: { hand: [0, 60, 21], elbow: 'down out' },
};

const world = (p: Point, k: Side): V3 => [p[0] * CM, -p[1] * CM, k * p[2] * CM];
export const aim = ([raise, toward]: Aim, k: Side): V3 => {
  const [r, t] = [raise * RAD, toward * RAD];
  return [Math.sin(r) * Math.cos(t), Math.cos(r), k * Math.sin(r) * Math.sin(t)];
};
/** Where a straight limb would start to bend: elbows trail the movement, knees lead it. */
const crease = ([raise, toward]: Aim, k: Side, sign: 1 | -1): V3 => {
  const [r, t] = [raise * RAD, toward * RAD];
  return unit([sign * Math.cos(r) * Math.cos(t), -sign * Math.sin(r), sign * k * Math.cos(r) * Math.sin(t) + 0.15 * k]);
};
/** Part of a point that sticks out from the line between two others. */
const offLine = (p: V3, end: V3): V3 => {
  const u = unit(end);
  return add(p, u, -dot(p, u));
};
const flatten = (rows: readonly number[][], t: number, closed: boolean): number[] => {
  const n = rows.length;
  if (n === 1) return [...rows[0]];
  const x = closed ? (((t % 1) + 1) % 1) * n : Math.min(1, Math.max(0, t)) * (n - 1);
  const i = closed ? Math.floor(x) % n : Math.min(n - 2, Math.floor(x));
  const f = x - Math.floor(closed ? x : i);
  const row = (k: number) => rows[closed ? (k + n) % n : Math.min(n - 1, Math.max(0, k))];
  const [a, b, c, d] = [row(i - 1), row(i), row(i + 1), row(i + 2)];
  if (n === 2 && !closed) return b.map((v, k) => mix(v, c[k], f));
  // A smooth curve that never swings past the positions it connects
  const slope = (before: number, at: number, after: number) => {
    const [x, y] = [at - before, after - at];
    return x * y <= 0 ? 0 : Math.sign(x) * Math.min(Math.abs(x + y) / 2, 3 * Math.abs(x), 3 * Math.abs(y));
  };
  return b.map((v, k) => {
    const [from, to] = [slope(a[k], v, c[k]), slope(v, c[k], d[k])];
    return v + f * (from + f * (3 * (c[k] - v) - 2 * from - to + f * (2 * (v - c[k]) + from + to)));
  });
};

interface Limb { to: V3; pole: V3 }
export interface Rule { (t: number, hand: V3, shoulder: V3, k: Side): V3 }
/** Extra weight on the lifter, which moves the point of balance. */
interface Burden { weight: number; at: (trunk: Trunk, hand: V3) => V3 }

export class Rig {
  readonly body: Body;
  readonly frames: (PoseSpec & Required<Pick<PoseSpec, 'lean' | 'round' | 'twist' | 'roll' | 'shift' | 'arm' | 'leg'>>)[];
  readonly closed: boolean;
  readonly alternate: boolean;
  /** Floor under the feet. */
  ground = FLOOR;
  /** Only the balls of the feet are supported, so the heels can sink below them. */
  onBalls = false;
  /** Slope of whatever the feet stand on. */
  footTilt: number | null = null;
  hipY: number;
  barHeight: number | null = null;
  /** Height of whatever is under the hands or the feet when both stay put. */
  handsUp = 0;
  feetUp = 0;
  /** Top of a box under the right foot. */
  boxTop: number | null = null;
  /** Holds the feet of a body that hangs by its hands, as in a bench dip. */
  feetStay = false;
  /** Both hands on one bar: distance from the middle. */
  grip: number | null = null;
  burden: Burden | null = null;
  /** The point that a machine leads, relative to the hips, and how far it is from its track. */
  track: { point: (trunk: Trunk) => V3; off: (at: V3) => number } | null = null;
  handRule: Rule | null = null;
  /** Replaces hands or feet, for machines that move the body. */
  driver: ((t: number, pose: Pose) => Pose) | null = null;
  /** Hands that rest on the machine or the weight itself. */
  holdOn: ((j: Trunk, k: Side) => Arm) | null = null;
  /** The description itself moves the feet: a leg press, or a round movement. */
  private readonly feetMove: boolean;
  /** Hands and feet stay put and the body between them is straight. */
  private readonly straight: boolean;
  /** The foot that moves while the lifter stands on the other one. */
  private stepping: { side: Side; lift: number[]; fixes: number[] } | null | undefined;
  private readonly planted = new Map<Side, V3>();
  private last: { t: number; pose: Pose; joints: Joints } | null = null;

  constructor(readonly spec: Illustration) {
    this.body = spec.body;
    this.closed = !!spec.loop;
    this.alternate = !!spec.loop?.alternate && ![spec.start, ...(spec.via ?? []), spec.end].some((f) => f?.leftLeg);
    const lean = this.body === 'lying' ? -90 : this.body === 'face_down' ? 90 : this.body === 'floor' ? -90 : this.body === 'plank' ? 81 : this.body === 'hands_and_feet' ? 68 : this.body === 'seated' ? -6 : 0;
    const all = [spec.start, ...(spec.via ?? []), spec.end];
    // One leg works: the other one stands where it was, instead of doing the same
    const cuffed = spec.gear?.some((g) => g.type === 'cable' && g.handle === 'ankle_cuff');
    const stands = this.body === 'standing' && !spec.loop && (spec.stays === 'left' || cuffed) && !all.some((f) => f?.leftLeg);
    const first = { lean, round: 0, twist: 0, roll: 0, shift: [0, 0] as const, arm: ARMS[this.body], leg: LEGS[this.body], ...(stands ? { leftLeg: spec.start.leg ?? LEGS[this.body] } : {}), ...spec.start };
    // Every position starts from the one before the changes: what it leaves out stays as at the start
    this.frames = [first, ...(spec.via ?? []), ...(spec.end ? [spec.end] : [])].map((f) => ({ ...first, ...f }));
    this.straight = (this.body === 'hands_and_feet' || this.body === 'under_bar') && !spec.loop && ![spec.start, ...(spec.via ?? []), spec.end].some((f) => (f?.leg && f.lean !== undefined) || f?.leftLeg);
    const later = [...(spec.via ?? []), ...(spec.end ? [spec.end] : [])];
    this.feetMove = this.closed || (HOLD[this.body].root === 'hips' && later.some((f) => f.leg || f.leftLeg));
    this.hipY = FLOOR - (spec.hipHeight ?? HIP_HEIGHT[this.body] ?? 55) * CM;
  }

  /** Runs after the equipment has had its say. */
  forget(): void {
    this.planted.clear();
    this.stepping = undefined;
    this.last = null;
  }

  private number(key: 'lean' | 'round' | 'twist' | 'roll', t: number): number {
    return flatten(this.frames.map((f) => [f[key]]), t, this.closed)[0];
  }

  trunk(t: number): Trunk & { lean: number; nod: number; round: number; twist: number; roll: number } {
    const [lean, round, twist, roll] = (['lean', 'round', 'twist', 'roll'] as const).map((k) => this.number(k, t));
    // Bent over, the lifter still looks a little ahead
    const nod = flatten(this.frames.map((f) => [f.head ?? (f.lean > 20 ? -0.3 * f.lean : f.lean < -30 && this.body === 'floor' ? 10 : 0)]), t, this.closed)[0];
    return { ...solveTrunk({ hip: [0, 0, 0], lean, nod, round, twist, roll }), lean, nod, round, twist, roll };
  }

  // ---------------------------------------------------------------- limbs

  private moment(t: number, k: Side): number {
    return this.alternate && k === -1 ? t + 0.5 : t;
  }

  private armSpec(f: (typeof this.frames)[number], k: Side): ArmSpec {
    return (k === -1 ? f.leftArm : undefined) ?? f.arm;
  }
  private legSpec(f: (typeof this.frames)[number], k: Side): LegSpec {
    return (k === -1 ? f.leftLeg : undefined) ?? f.leg;
  }

  private arm(t: number, k: Side, trunk: Trunk): Limb {
    const specs = this.frames.map((f) => this.armSpec(f, k));
    const at = this.moment(t, k);
    const { upperArm, forearm } = BONES;
    const fromAngles = (upper: Aim, fore: Aim): Limb => {
      const elbow = scale(aim(upper, k), upperArm);
      const to = add(elbow, aim(fore, k), forearm);
      const out = offLine(elbow, to);
      return { to, pole: add(out, crease(upper, k, -1), Math.max(0, 0.8 - len(out))) };
    };
    if (specs.every((s): s is { upper: Aim; fore: Aim } => 'upper' in s)) {
      const [a, b, c, d] = flatten(specs.map((s) => [...s.upper, ...s.fore]), at, this.closed);
      return fromAngles([a, b], [c, d]);
    }
    const shoulder = add(trunk.chest, trunk.shoulderRight, k * SHOULDER);
    const limbs = specs.map((s): Limb => {
      if ('upper' in s) return fromAngles(s.upper, s.fore);
      if (typeof s.hand === 'string') return this.place(s.hand, k, trunk, shoulder);
      return { to: world(s.hand, k), pole: unit(world(direction(s.elbow ?? [-0.5, -1, 0.6]) ?? [0, -1, 0], k)) };
    });
    const v = flatten(limbs.map((l) => [...l.to, ...l.pole]), at, this.closed);
    return { to: [v[0], v[1], v[2]], pole: [v[3], v[4], v[5]] };
  }

  private place(name: HandPlace, k: Side, j: Trunk, shoulder: V3): Limb {
    const on = (from: V3, up: number, fwd: number, out: number) => sub(add(add(add(from, j.up, up), j.chestFwd, fwd), j.shoulderRight, k * out), shoulder);
    switch (name) {
      case 'beside_head': {
        const neck = unit(sub(j.head, j.chest));
        const face = unit(sub(j.chestFwd, scale(neck, dot(neck, j.chestFwd))));
        return { to: sub(add(add(add(j.head, neck, -0.6), face, -0.8), j.shoulderRight, k * 6.2), shoulder), pole: scale(j.shoulderRight, k) };
      }
      case 'on_hips': return { to: on(j.hip, 3.6, 1, 6.8), pole: add(scale(j.shoulderRight, k), j.chestFwd, -0.6) };
      case 'on_chest': return { to: on(j.chest, -4.4, 9.6, 2.6), pole: add(scale(j.up, -1), j.shoulderRight, k * 0.4) };
      case 'crossed_on_chest': return { to: on(j.chest, -2.4, 6.4, -5), pole: add(scale(j.up, -1), j.shoulderRight, k * 0.7) };
      case 'on_thighs': return { to: on(j.hip, 4.4, 9, 4.6), pole: add(scale(j.up, -0.6), j.shoulderRight, k) };
      case 'at_sides': return { to: on(j.chest, -23.2, 1.2, 9.6), pole: scale(j.chestFwd, -1) };
      case 'with_right_hand':
      case 'on_frame': return { to: [21, 4, k * 3], pole: [-0.3, 1, 0.5 * k] };
      case 'seat_handles': return { to: sub(add(j.hip, [3, -0.4, k * 9]), shoulder), pole: [-0.9, 0.5, 0.5 * k] };
    }
  }

  private leg(t: number, k: Side, trunk: Trunk): Limb & { toes?: number; out?: number } {
    const specs = this.frames.map((f) => this.legSpec(f, k));
    const at = this.moment(t, k);
    const { thigh: long, shin: low } = BONES;
    const detail = (name: 'toes' | 'out') => {
      if (specs.every((s) => s[name] === undefined)) return undefined;
      return flatten(specs.map((s) => [s[name] ?? 0]), at, this.closed)[0];
    };
    const more = { toes: detail('toes'), out: detail('out') };
    if (specs.every((s): s is Extract<LegSpec, { bend: number }> => 'bend' in s)) {
      const [bend, stance, knees] = flatten(specs.map((s) => [s.bend, s.stance ?? 14, s.knees ?? 6]), at, this.closed);
      const reach = Math.sqrt(long ** 2 + low ** 2 + 2 * long * low * Math.cos(bend * RAD));
      const side = stance * CM - HIP;
      const flat = Math.sqrt(reach ** 2 - side ** 2);
      const pole: V3 = [1, -0.1, k * Math.tan(knees * RAD)];
      const tilts = specs.map((s) => s.tilt);
      const leg = (tilt: number): V3 => [-Math.sin(tilt * RAD) * flat, Math.cos(tilt * RAD) * flat, k * side];
      const tilt = !this.track && tilts.every((v) => v !== undefined) ? flatten(tilts.map((v) => [v!]), at, this.closed)[0] : this.lean(leg, t, trunk, pole);
      return { to: leg(tilt), pole, ...more };
    }
    const fromAngles = (thigh: Aim, shin: Aim): Limb => {
      const knee = scale(aim(thigh, k), long);
      const to = add(knee, aim(shin, k), low);
      const out = offLine(knee, to);
      return { to, pole: add(out, crease(thigh, k, 1), Math.max(0, 0.8 - len(out))) };
    };
    if (specs.every((s): s is Extract<LegSpec, { thigh: Aim }> => 'thigh' in s)) {
      const [a, b, c, d] = flatten(specs.map((s) => [...s.thigh, ...s.shin]), at, this.closed);
      return { ...fromAngles([a, b], [c, d]), ...more };
    }
    const limbs = specs.map((s): Limb => {
      if ('thigh' in s) return fromAngles(s.thigh, s.shin);
      if ('foot' in s) return { to: world(s.foot, k), pole: unit(world(direction(s.knee ?? [1, 0.15, 0.12]) ?? [1, 0, 0], k)) };
      const reach = Math.sqrt(long ** 2 + low ** 2 + 2 * long * low * Math.cos(s.bend * RAD));
      return { to: [-Math.sin((s.tilt ?? 0) * RAD) * reach, Math.cos((s.tilt ?? 0) * RAD) * reach, k * ((s.stance ?? 14) * CM - HIP)], pole: [1, 0, k * Math.tan((s.knees ?? 6) * RAD)] };
    });
    const v = flatten(limbs.map((l) => [...l.to, ...l.pole]), at, this.closed);
    return { to: [v[0], v[1], v[2]], pole: [v[3], v[4], v[5]], ...more };
  }

  /** How far the hips lean over the ankles: on the track of the machine, or in balance over the feet. */
  private lean(leg: (tilt: number) => V3, t: number, trunk: Trunk, pole: V3): number {
    const { up } = trunk;
    // Balance point of everything above the legs, from the hips
    let [upper, mass] = [0.44 * up[0] * BONES.torso * 0.56 + 0.08 * trunk.head[0] + 0.1 * trunk.chest[0], 1];
    if (this.burden && !this.track) {
      const hand = add(add(trunk.chest, trunk.shoulderRight, SHOULDER), this.arm(t, 1, trunk).to);
      upper += this.burden.weight * this.burden.at(trunk, hand)[0];
      mass += this.burden.weight;
    }
    const off = (tilt: number): number => {
      const ankle = leg(tilt);
      if (this.track) {
        const hip: V3 = [this.footX() - ankle[0], this.ankleY(0) - ankle[1], 0];
        return this.track.off(add(this.track.point(trunk), hip));
      }
      const knee = bend([0, 0, 0], ankle, BONES.thigh, BONES.shin, pole).mid;
      const sum = upper + 0.2 * knee[0] * 0.45 + 0.12 * mix(knee[0], ankle[0], 0.5) + 0.06 * ankle[0];
      return -(sum / mass - (ankle[0] + 3));
    };
    let [low, high] = [-75, 70];
    const rising = off(high) > off(low);
    for (let i = 0; i < 26; i++) {
      const mid = (low + high) / 2;
      if (off(mid) > 0 === rising) high = mid;
      else low = mid;
    }
    return (low + high) / 2;
  }

  // ---------------------------------------------------------------- putting the body in its place

  private footX = () => X0;
  /** Height of the ankle when the ball of the foot is on the ground and the toes point down by this much. */
  ankleY(toes: number): number {
    return this.ball(toes, this.ground)[1];
  }
  private ball(toes: number, ground: number): V3 {
    const a = toes * RAD;
    if (toes < 0 && !this.onBalls && this.footTilt === null) return [X0, ground - ANKLE * Math.cos(a), 0];
    return [X0 + 5 - 5 * Math.cos(a) + ANKLE * Math.sin(a), ground - 5 * Math.sin(a) - ANKLE * Math.cos(a), 0];
  }

  /** The pose before the equipment corrects hands and feet. */
  private raw(t: number): { pose: Pose; trunk: ReturnType<Rig['trunk']>; toes: [number | undefined, number | undefined] } {
    if (this.straight) return this.stretched(t);
    const trunk = this.trunk(t);
    const shoulders = ([1, -1] as const).map((k) => add(trunk.chest, trunk.shoulderRight, k * SHOULDER));
    const hips = ([1, -1] as const).map((k) => add(trunk.hip, trunk.right, k * HIP));
    const arms = ([1, -1] as const).map((k) => this.arm(t, k, trunk));
    const legs = ([1, -1] as const).map((k) => this.leg(t, k, trunk));
    const [forward, up] = flatten(this.frames.map((f) => [...f.shift]), t, this.closed);
    const { root } = HOLD[this.body];
    const hand = add(shoulders[0], arms[0].to);
    const stand = this.standing();
    const foot = add(hips[stand], legs[stand].to);
    let at: V3;
    if (root === 'feet') {
      const toes = legs[stand].toes ?? this.footTilt ?? 0;
      at = sub(this.ball(toes, this.level(stand)), foot);
    } else if (root === 'hands') {
      const y = this.body === 'hands_and_feet' ? FLOOR - 2 - this.handsUp : FLOOR - (this.barHeight ?? 225) * CM;
      at = sub([X0, y, 0], hand);
    } else if (root === 'knees') {
      const { thigh, shin } = { thigh: BONES.thigh, shin: BONES.shin };
      const d = Math.min(len(legs[0].to), thigh + shin - 0.02);
      const along = (thigh ** 2 - shin ** 2 + d * d) / (2 * d);
      const u = unit(legs[0].to);
      const knee = add(add(hips[0], u, along), unit(offLine(legs[0].pole, legs[0].to)), Math.sqrt(Math.max(0, thigh ** 2 - along ** 2)));
      at = sub([X0, FLOOR - 3.6, 0], knee);
    } else if (root === 'chest') at = sub([X0, FLOOR - 55 * CM, 0], trunk.chest);
    else if (root === 'elbow') {
      const k = this.body === 'side_lying' ? 1 : 0;
      const spec = this.armSpec(this.frames[0], k ? -1 : 1);
      const rows = this.frames.map((f) => { const s = this.armSpec(f, k ? -1 : 1); return 'upper' in s ? [...s.upper] : [0, 0]; });
      const upper = 'upper' in spec ? flatten(rows, t, this.closed) : [0, 0];
      at = sub([X0, FLOOR - 3, 0], add(shoulders[k], aim([upper[0], upper[1]], k ? -1 : 1), BONES.upperArm));
    } else at = [X0, this.hipY, 0];
    if (this.body === 'standing' && this.closed) {
      // Walking on the spot: whichever foot is lower stands on the floor
      const under = ([0, 1] as const).map((i) => hips[i][1] + legs[i].to[1] - this.ankleY(legs[i].toes ?? 0));
      at = [X0, -Math.max(...under), 0];
    }
    const hip: V3 = [at[0] + forward * CM, at[1] - up * CM, this.body === 'side_lying' ? at[2] : 0];
    const pose: Pose = {
      hip, lean: trunk.lean, nod: trunk.nod, round: trunk.round, twist: trunk.twist, roll: trunk.roll,
      arm: { hand: add(add(hip, shoulders[0]), arms[0].to), elbow: arms[0].pole }, armL: { hand: add(add(hip, shoulders[1]), arms[1].to), elbow: arms[1].pole },
      leg: this.foot(add(add(hip, hips[0]), legs[0].to), legs[0]), legL: this.foot(add(add(hip, hips[1]), legs[1].to), legs[1]),
    };
    return { pose, trunk, toes: [legs[0].toes, legs[1].toes] };
  }

  /** Straight from the shoulders to the feet, which both stay where the hands and the floor put them. */
  private stretched(t: number): { pose: Pose; trunk: ReturnType<Rig['trunk']>; toes: [number, number] } {
    const under = this.body === 'under_bar';
    const toes = under ? -50 : 72;
    const hand: V3 = [X0, under ? FLOOR - (this.barHeight ?? 95) * CM : FLOOR - 2 - this.handsUp, 0];
    const flat = (v: V3): V3 => [v[0], v[1], 0];
    const reach = BONES.torso + BONES.thigh + BONES.shin - 0.1;
    const shoulders = (at: number) => sub(hand, flat(this.arm(at, 1, this.trunk(at)).to));
    const first = shoulders(0);
    const y = (under ? FLOOR - ANKLE : this.ankleY(toes)) - this.feetUp;
    const ankle: V3 = [first[0] + (under ? 1 : -1) * Math.sqrt(Math.max(4, reach ** 2 - (y - first[1]) ** 2)), y, 0];
    const up = unit(sub(shoulders(t), ankle));
    const lean = Math.atan2(up[0], -up[1]) / RAD;
    const { nod, round, twist, roll } = this.trunk(t);
    const chest = add(ankle, up, reach);
    const hip = add(chest, up, -BONES.torso);
    const head = this.frames.some((f) => f.head !== undefined) ? nod : under ? 6 : -14;
    const trunk = { ...solveTrunk({ hip: [0, 0, 0], lean, nod: head, round, twist, roll }), lean, nod: head, round, twist, roll };
    const arm = (k: Side): Arm => {
      const { to, pole } = this.arm(t, k, trunk);
      return { hand: [hand[0], hand[1], k * SHOULDER + to[2]], elbow: pole };
    };
    const leg = (k: Side): Leg => ({ foot: add(ankle, [0, 0, k * (HIP + 0.6)]), knee: under ? [0, -1, 0] : [0, 1, 0], toe: toes, out: 4 });
    return { trunk, toes: [toes, toes], pose: { hip, lean, nod: head, round, twist, roll, arm: arm(1), armL: arm(-1), leg: leg(1), legL: leg(-1) } };
  }

  /** The foot the lifter is standing on: 0 right, 1 left. */
  private standing(): 0 | 1 {
    if (this.stepping === undefined) {
      this.stepping = null;
      if (this.body === 'standing' && !this.closed && this.frames.some((f) => f.leftLeg)) {
        const n = this.frames.length;
        const times = this.frames.map((_, i) => (this.closed ? i / n : i / Math.max(1, n - 1)));
        // Position of the right foot seen from the left one
        const apart = times.map((t) => {
          const trunk = this.trunk(t);
          return sub(add(this.leg(t, 1, trunk).to, trunk.right, 2 * HIP), this.leg(t, -1, trunk).to);
        });
        if (apart.some((v) => dist(v, apart[0]) > 8)) {
          const side: Side = this.spec.stays === 'right' ? -1 : 1;
          this.stepping = { side, lift: [], fixes: [] };
          // Where the moving foot is almost on the floor or the box, it stands on it
          const fixes = times.map((t) => {
            const { pose, toes } = this.raw(t);
            const at = (side === 1 ? pose.leg : pose.legL!).foot[1];
            const rests = [this.ground, ...(this.boxTop === null ? [] : [this.boxTop])].map((ground) => this.ball(toes[side === 1 ? 0 : 1] ?? 0, ground)[1] - at);
            return rests.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
          });
          this.stepping = { side, fixes: fixes.map((v) => (Math.abs(v) < 4 ? v : 0)), lift: fixes.map((v) => (Math.abs(v) < 4 ? 1 : 0)) };
        }
      }
    }
    const stays = this.stepping ? -this.stepping.side : this.spec.stays === 'left' ? -1 : 1;
    return stays === 1 ? 0 : 1;
  }
  private level(side: 0 | 1): number {
    return side === 0 && this.boxTop !== null ? this.boxTop : this.ground;
  }
  /** A foot on its way to another place: it leaves the floor in between. */
  private step(leg: Leg, t: number): Leg {
    const { fixes, lift } = this.stepping!;
    const [fix, near] = flatten(fixes.map((v, i) => [v, lift[i]]), t, this.closed);
    const part = this.closed ? t * fixes.length : t * (fixes.length - 1);
    const off = near > 0.98 ? 3.6 * Math.sin(Math.PI * (part - Math.floor(part))) : 0;
    const flat = near > 0.5 ? leg.toe ?? 0 : leg.toe;
    return { ...leg, toe: flat, foot: add(leg.foot, [0, fix - off, 0]) };
  }

  private foot(at: V3, leg: Limb & { toes?: number; out?: number }): Leg {
    return { foot: at, knee: leg.pole, toe: leg.toes, out: leg.out };
  }

  /** Feet that stay put: where they are when that leg is at its longest, resting on the ground. */
  private plant(k: Side): V3 {
    const known = this.planted.get(k);
    if (known) return known;
    const n = this.frames.length;
    let best: { at: V3; reach: number; toes: number } | null = null;
    for (let i = 0; i < n; i++) {
      const { pose, trunk, toes } = this.raw(this.closed ? i / n : i / Math.max(1, n - 1));
      const at = (k === 1 ? pose.leg : pose.legL!).foot;
      const reach = dist(at, add(add(pose.hip, trunk.right, k * HIP), [0, 0, 0]));
      if (!best || reach > best.reach + 0.01) best = { at, reach, toes: toes[k === 1 ? 0 : 1] ?? this.footTilt ?? 0 };
    }
    const rest = this.ankleY(best!.toes);
    const at: V3 = Math.abs(best!.at[1] - rest) < 5 ? [best!.at[0], rest, best!.at[2]] : best!.at;
    this.planted.set(k, at);
    return at;
  }

  pose(t: number): Pose {
    if (this.last?.t === t) return this.last.pose;
    const raw = this.raw(t);
    let { pose } = raw;
    const { trunk } = raw;
    const at = <P extends V3>(p: P): V3 => add(pose.hip, p);
    const moved: Trunk = { ...trunk, hip: pose.hip, chest: at(trunk.chest), head: at(trunk.head) };
    const shoulder = (k: Side) => add(moved.chest, moved.shoulderRight, k * SHOULDER);

    const hold = HOLD[this.body];
    const held = (k: Side, leg: Leg): Leg => {
      if (this.straight) return leg;
      if (!(hold.feet || this.feetStay) || this.feetMove) return this.footTilt === null ? leg : { ...leg, toe: leg.toe ?? this.footTilt };
      const tilt = leg.toe ?? this.footTilt ?? 0;
      this.standing();
      if (this.stepping?.side === k) {
        const moving = this.step(leg, t);
        const from = add(moved.hip, moved.right, k * HIP);
        const [far, most] = [dist(from, moving.foot), BONES.thigh + BONES.shin - 0.1];
        return far > most && far < most + 2 ? { ...moving, foot: add(from, unit(sub(moving.foot, from)), most) } : moving;
      }
      const put = this.plant(k);
      const stand = this.standing();
      if (this.stepping) return { ...leg, foot: [...this.ball(tilt, this.level(stand)).slice(0, 2), put[2]] as unknown as V3, toe: tilt };
      if (hold.root === 'feet' && (k === 1 || !this.frames[0].leftLeg)) return { ...leg, foot: [this.ball(tilt, this.ground)[0], this.ball(tilt, this.ground)[1], put[2]], toe: tilt };
      return { ...leg, foot: put, toe: tilt };
    };
    pose = { ...pose, leg: held(1, pose.leg), legL: held(-1, pose.legL!) };

    const hand = (k: Side, arm: Arm): Arm => {
      if (this.holdOn && !(k === -1 ? this.spec.start.leftArm ?? this.spec.start.arm : this.spec.start.arm)) return this.holdOn(moved, k);
      let h = arm.hand;
      if (this.handRule) h = this.handRule(t, h, shoulder(k), k);
      if (this.grip !== null) h = [h[0], h[1], k * this.grip];
      return { ...arm, hand: h };
    };
    pose = { ...pose, arm: hand(1, pose.arm), armL: hand(-1, pose.armL!) };
    const left = this.frames[0].leftArm;
    if (left && 'hand' in left && left.hand === 'with_right_hand') pose = { ...pose, armL: { hand: add(pose.arm.hand, [0, 0, -2.6]), elbow: [0, 1, -0.5] } };
    if (this.driver) pose = this.driver(t, pose);

    const joints = solvePose(pose);
    // Feet in the air follow the shin
    const relaxed = (leg: Leg, j: Joints['leg']): Leg => {
      if (leg.toe !== undefined) return leg;
      const shin = sub(j.ankle, j.knee);
      const toe = (-Math.atan2(shin[0], shin[1]) * 180) / Math.PI + 14;
      // A foot that would poke into the floor lies flat on it
      if (j.ankle[1] + 5 * Math.sin(toe * RAD) > FLOOR - 0.6) return { ...leg, toe: Math.abs(shin[1]) > 0.7 * len(shin) || shin[0] > 0 ? 0 : 174 };
      return { ...leg, toe };
    };
    pose = { ...pose, leg: relaxed(pose.leg, joints.leg), legL: relaxed(pose.legL!, joints.legL) };
    this.last = { t, pose, joints: solvePose(pose) };
    return pose;
  }

  joints(t: number): Joints {
    this.pose(t);
    return this.last!.joints;
  }
}

/** Point measured from the middle of the shoulders: along the spine, out of the chest, to the right. */
export const onTorso = (j: Trunk, up: number, fwd: number, right = 0): V3 => add(add(add(j.chest, j.up, up), j.fwd, fwd), [0, 0, 1], right);
