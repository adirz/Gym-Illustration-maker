import { BONES, type Joints } from './body.js';
import { build, pointOf } from './build.js';
import { shapeProblems, type Illustration } from './spec.js';
import { FLOOR, add, dist, dot, len, sub, unit, type V3 } from './space.js';

/**
 * Looks for mistakes that a drawing would show: limbs that would have to stretch, feet in the
 * floor, a hand inside the head, a bar through the legs, joints that jump. Every problem is a
 * sentence that says where, when and by how much, so that whoever wrote the description, person
 * or AI, can correct it.
 */

const STEPS = 24;
const cm = (units: number) => Math.round(units * 2.5);
const when = (t: number, loop: boolean) => (loop ? `at ${Math.round(t * 100)}% of the round` : t === 0 ? 'at the start' : t === 1 ? 'at the end' : `at ${Math.round(t * 100)}% of the way`);
/** Distance of a point from a line between two others. */
const fromLine = (p: V3, a: V3, b: V3): number => {
  const u = unit(sub(b, a));
  const along = Math.max(0, Math.min(dist(a, b), dot(sub(p, a), u)));
  return dist(p, add(a, u, along));
};
const side = (p: V3): V3 => [p[0], p[1], 0];

interface Found { text: (at: string) => string; bad: number; t: number }

export function check(spec: Illustration): string[] {
  const shape = shapeProblems(spec);
  if (shape.length) return shape;

  const { rig } = build(spec);
  const loop = !!spec.loop;
  const worst = new Map<string, Found>();
  /** Keeps the worst moment of every kind of problem. */
  const note = (key: string, bad: number, t: number, text: (at: string) => string) => {
    if (bad > 0 && bad > (worst.get(key)?.bad ?? 0)) worst.set(key, { text, bad, t });
  };
  const limbs = (j: Joints) => [
    { name: 'right arm', from: j.arm.shoulder, mid: j.arm.elbow, to: j.arm.hand, reach: BONES.upperArm + BONES.forearm, root: 'shoulder', tip: 'hand', bend: 'elbow' },
    { name: 'left arm', from: j.armL.shoulder, mid: j.armL.elbow, to: j.armL.hand, reach: BONES.upperArm + BONES.forearm, root: 'shoulder', tip: 'hand', bend: 'elbow' },
    { name: 'right leg', from: j.leg.hip, mid: j.leg.knee, to: j.leg.ankle, reach: BONES.thigh + BONES.shin, root: 'hip', tip: 'foot', bend: 'knee' },
    { name: 'left leg', from: j.legL.hip, mid: j.legL.knee, to: j.legL.ankle, reach: BONES.thigh + BONES.shin, root: 'hip', tip: 'foot', bend: 'knee' },
  ];
  const onHands = spec.gear?.some((g) => (g.type === 'barbell' && (g.on ?? 'hands') === 'hands') || g.type === 'ez_bar' || (g.type === 'smith' && g.on !== 'back')) ?? false;

  let before: Joints | null = null;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const j = rig.joints(t);
    for (const limb of limbs(j)) {
      const over = dist(limb.from, limb.to) - limb.reach;
      note(`reach ${limb.name}`, over - 0.5, t, (at) => `The ${limb.name} is too short ${at}: the ${limb.tip} is ${cm(dist(limb.from, limb.to))} cm from the ${limb.root}, but the limb is ${cm(limb.reach)} cm long. Move the ${limb.tip} ${cm(over) || 1} cm closer.`);
      for (const [name, p, room] of [[limb.bend, limb.mid, 1.6], [limb.tip, limb.to, limb.tip === 'foot' ? 1.4 : 0.6]] as const) {
        const under = p[1] + room - FLOOR;
        note(`floor ${name} ${limb.name}`, under - 0.4, t, (at) => `The ${name} of the ${limb.name} goes ${cm(under) || 1} cm into the floor ${at}.`);
      }
    }
    for (const [name, leg] of [['right', j.leg], ['left', j.legL]] as const) {
      const under = add(leg.ankle, leg.toes, 5)[1] + 0.7 - FLOOR;
      note(`toes ${name}`, under - 1.2, t, (at) => `The toes of the ${name} foot go ${cm(under)} cm into the floor ${at}. Change "toes" or lift the foot.`);
    }
    const low = j.hip[1] + 3.4 - FLOOR;
    note('hips floor', low - 0.6, t, (at) => `The hips go ${cm(low)} cm into the floor ${at}.`);
    const head = j.head[1] + 3.6 - FLOOR;
    note('head floor', head - 0.6, t, (at) => `The head goes ${cm(head)} cm into the floor ${at}.`);

    for (const [name, arm] of [['right', j.arm], ['left', j.armL]] as const) {
      const inHead = 4.7 - dist(arm.hand, j.head);
      note(`head ${name}`, inHead, t, (at) => `The ${name} hand is inside the head ${at}. Keep hands 12 cm or more from the middle of the head.`);
      const spine = add(j.hip, j.up, 3);
      const inBody = 4 - fromLine(arm.hand, spine, add(j.chest, j.up, -3));
      note(`body ${name}`, inBody, t, (at) => `The ${name} hand is inside the torso ${at}. Move it forwards or out.`);
      // Elbows and knees that turn over in between look broken
      const [was, knee, knew] = before ? [name === 'right' ? before.arm : before.armL, name === 'right' ? j.leg : j.legL, name === 'right' ? before.leg : before.legL] : [];
      if (was && knee && knew) {
        const jump = dist(sub(arm.elbow, j.chest), sub(was.elbow, before!.chest)) - 1.6 * dist(sub(arm.hand, j.chest), sub(was.hand, before!.chest)) - 2.4;
        note(`elbow ${name}`, jump, t, (at) => `The ${name} elbow jumps to another side ${at}. Give "elbow" a direction that fits both the start and the end, or use angles.`);
        const kick = dist(sub(knee.knee, j.hip), sub(knew.knee, before!.hip)) - 1.6 * dist(sub(knee.ankle, j.hip), sub(knew.ankle, before!.hip)) - 2.6;
        note(`knee ${name}`, kick, t, (at) => `The ${name} knee jumps to another side ${at}. Give "knee" a direction that fits both the start and the end, or use angles.`);
      }
    }
    if (onHands) {
      const bar = side(add(j.arm.hand, sub(j.armL.hand, j.arm.hand), 0.5));
      const below = bar[1] - j.chest[1] - 1;
      if (spec.body === 'lying') note('bar bench', below, t, (at) => `The bar is ${cm(below)} cm below the chest ${at}, inside the bench. On the back the hands stay above the shoulders: "up" must be positive.`);
      for (const [name, a, b, room] of [
        ['thighs', j.leg.hip, j.leg.knee, 2.2], ['shins', j.leg.knee, j.leg.ankle, 1.4], ['body', add(j.hip, j.up, 4), add(j.chest, j.up, -2), 3], ['head', j.head, j.head, 3.6],
      ] as const) {
        const inside = room - fromLine(bar, side(a), side(b));
        note(`bar ${name}`, inside, t, (at) => `The bar goes through the ${name} ${at}. Move the hands about ${cm(inside + 1.5)} cm away.`);
      }
    }
    before = j;
  }

  const travel = Math.max(...(['hands', 'feet', 'knees', 'hips', 'head'] as const).map((name) => Math.max(...[0.25, 0.5, 1].map((t) => dist(pointOf(rig.joints(0), name), pointOf(rig.joints(t), name))))));
  const left = Math.max(len(sub(rig.joints(0).armL.hand, rig.joints(1).armL.hand)), len(sub(rig.joints(0).legL.ankle, rig.joints(1).legL.ankle)));
  const out = [...worst.values()].map(({ text, t }) => text(when(t, loop)));
  if (Math.max(travel, left) < 1.5) out.push('Nothing moves: start and end look the same. Show the stretched position in "start" and the finished effort in "end".');
  return out;
}
