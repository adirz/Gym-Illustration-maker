import type { Joints } from './body.js';
import { build } from './build.js';
import type { Illustration } from './spec.js';
import { FLOOR, RAD, dot, len, sub, unit, type V3 } from './space.js';

/** Says in words and numbers what a drawing shows, so that a mistake can be found without guessing. */

const cm = (units: number) => Math.round(units * 2.5);
const angle = (a: V3, mid: V3, b: V3) => Math.round(Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(a, mid)), unit(sub(b, mid)))))) / RAD);
const LEVELS: readonly (readonly [number, string])[] = [[-42, 'at the feet'], [-26, 'at the shins'], [-12, 'at the knees'], [-3, 'at the thighs'], [4, 'at the hips'], [10, 'at the belly'], [16, 'at the chest'], [22, 'at the shoulders'], [33, 'at the head']];

function side(name: 'right' | 'left', j: Joints): string {
  const [arm, leg, k] = name === 'right' ? [j.arm, j.leg, 1] : [j.armL, j.legL, -1];
  const along = dot(sub(arm.hand, j.hip), j.up);
  const ahead = cm(dot(sub(arm.hand, j.chest), j.fwd));
  const out = cm(k * arm.hand[2]);
  const lift = cm(FLOOR - 3 - leg.ankle[1]);
  return `${name} hand ${LEVELS.find(([top]) => along < top)?.[1] ?? 'above the head'}, ${Math.abs(ahead)} cm ${ahead < 0 ? 'behind' : 'in front of'} the chest, ${Math.abs(out)} cm ${out < 0 ? 'across' : 'out from'} the middle, ${cm(FLOOR - arm.hand[1])} cm above the floor, elbow ${angle(arm.shoulder, arm.elbow, arm.hand)}°; `
    + `${name} knee ${angle(leg.hip, leg.knee, leg.ankle)}°, foot ${lift > 5 ? `${lift} cm above the floor` : 'on the floor'}, ${Math.abs(cm(leg.ankle[0] - j.hip[0]))} cm ${leg.ankle[0] < j.hip[0] ? 'behind' : 'in front of'} the hips`;
}

function posture(j: Joints): string {
  const lean = Math.round(Math.atan2(j.up[0], -j.up[1]) / RAD);
  const torso = Math.abs(lean) < 6 ? 'upright' : lean > 0 ? (lean > 84 ? 'face down' : `leaning ${lean}° forwards`) : lean < -84 ? 'on the back' : `leaning ${-lean}° back`;
  const same = Math.max(...([[j.arm.hand, j.armL.hand], [j.leg.ankle, j.legL.ankle], [j.leg.knee, j.legL.knee]] as const).map(([a, b]) => len(sub(a, [b[0], b[1], -b[2]])))) < 2;
  return `torso ${torso}, hips ${cm(FLOOR - j.hip[1])} cm above the floor; ${side('right', j)}${same ? '; the left side mirrors it' : `; ${side('left', j)}`}.`;
}

/** What the start, any position in between and the end look like. Joint angles: 180° is straight. */
export function measure(spec: Illustration): string[] {
  const { rig } = build(spec);
  const moments: [string, number][] = spec.loop ? [['At 0% of the round', 0], ['At 25%', 0.25], ['At 50%', 0.5], ['At 75%', 0.75]] : [['Start', 0], ...(spec.via?.length ? [['Halfway', 0.5] as [string, number]] : []), ['End', 1]];
  return moments.map(([name, t]) => `${name}: ${posture(rig.joints(t))}`);
}
