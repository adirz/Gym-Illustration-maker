import type { Joints } from './body.js';
import { drawGear, planGear } from './gear.js';
import { Rig } from './rig.js';
import type { Move } from './sketcher.js';
import { VIEWS, type Illustration, POINTS } from './spec.js';
import { add, dist, type V3 } from './space.js';

type PointName = (typeof POINTS)[number];
export const pointOf = (j: Joints, name: PointName): V3 =>
  ({ hands: j.arm.hand, elbows: j.arm.elbow, feet: add(add(j.leg.ankle, j.leg.sole, 2), j.leg.toes, 5), knees: j.leg.knee, hips: j.hip, chest: j.chest, head: j.head })[name];

/** The part of the body that travels furthest shows the movement best. Hands and feet win when it is close. */
function leading(rig: Rig): PointName | null {
  const steps = [0, 0.25, 0.5, 0.75, 1].map((t) => rig.joints(t));
  const travel = (name: PointName) => steps.slice(1).reduce((sum, j, i) => sum + dist(pointOf(j, name), pointOf(steps[i], name)), 0);
  const ranked = POINTS.filter((name) => name !== 'elbows' && name !== 'chest').map((name) => ({ name, far: travel(name) * (name === 'hands' ? 1.25 : name === 'feet' ? 1 : 0.8) }));
  const best = ranked.reduce((a, b) => (b.far > a.far + 0.5 ? b : a));
  return best.far > 2.5 ? best.name : null;
}

export interface Built { move: Move; rig: Rig }

/** Turns a description into something that can be drawn at every moment of the rep. */
export function build(spec: Illustration): Built {
  const rig = new Rig(spec);
  const gear = spec.gear ?? [];
  planGear(gear, rig);
  const at = (t: number) => rig.joints(t);
  const { fixed, load } = drawGear(gear, { rig, at, start: at(0), end: at(spec.loop ? 0.5 : 1) });
  const arrow = spec.arrow === 'none' || spec.loop ? null : spec.arrow ?? leading(rig);
  return {
    rig,
    move: {
      view: typeof spec.view === 'string' ? VIEWS[spec.view] : spec.view ?? VIEWS['front-right'],
      fixed,
      at: (t) => ({ pose: rig.pose(t), load: load(t) }),
      still: spec.picture ?? (spec.loop ? 0 : 1),
      loop: spec.loop?.ms,
      arrow: arrow ? (t) => pointOf(at(t), arrow) : undefined,
    },
  };
}
