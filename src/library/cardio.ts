import type { Illustration, PoseSpec } from '../spec.js';

/** Walking, running and the machines that go round. */

/** One stride: every row is a moment of the right leg, the left one follows half a round later. */
const stride = (feet: readonly (readonly [number, number, number])[], arms: { rest: number; reach: number; bend: number }, bob: number, lean: number, late = 0): PoseSpec[] =>
  feet.map(([x, y, toes], i) => {
    const turn = (2 * Math.PI * i) / feet.length;
    const upper = arms.rest - arms.reach * Math.cos(turn);
    return { lean, shift: [0, bob * Math.cos(2 * turn + late)], leg: { foot: [x, y, 0], toes, out: 4 }, arm: { upper: [upper, 0], fore: [upper + arms.bend, -12] } } as const;
  });
const WALK = stride([[30, -71, -14], [15, -77.5, 0], [-2.5, -80, 0], [-20, -79.5, 6], [-31, -71.5, 28], [-24, -68, 34], [0, -68.5, 12], [22.5, -67.5, -10]], { rest: 0, reach: 22, bend: 66 }, 1.7, 8);
const RUN = stride([[27.5, -65, -4], [7.5, -68.5, 0], [-17.5, -67.5, 10], [-42.5, -55.5, 44], [-57.5, -36.5, 84], [-35, -30, 66], [5, -38.5, 24], [30, -54, 6]], { rest: -6, reach: 42, bend: 92 }, 3.7, 13, 1.9);
const round = ([start, ...via]: PoseSpec[]) => ({ start, via: via.slice(0, -1), end: via[via.length - 1] });

export const CARDIO: Record<string, Illustration> = {
  treadmill_incline: { view: [32, 16], body: 'carried', picture: 0.04, loop: { ms: 1250, alternate: true }, gear: [{ type: 'treadmill', incline: 12 }], ...round(WALK) },
  treadmill_intervals: { view: [32, 14], body: 'carried', picture: 0.95, loop: { ms: 760, alternate: true }, gear: [{ type: 'treadmill' }], ...round(RUN) },
  stationary_bike: { view: [34, 14], body: 'carried', hipHeight: 107, picture: 0.2, loop: { ms: 1000 }, gear: [{ type: 'bike' }], start: { lean: 38, head: -20 } },
  assault_bike_hiit: { view: [32, 14], body: 'carried', hipHeight: 101, picture: 0.2, loop: { ms: 850 }, gear: [{ type: 'air_bike' }], start: { lean: 12, head: -6 } },
  elliptical: { view: [32, 14], body: 'carried', hipHeight: 110, picture: 0.04, loop: { ms: 1500 }, gear: [{ type: 'elliptical' }], start: { lean: 6, head: -4 } },
  stairmaster: { view: [30, 14], body: 'carried', hipHeight: 130, picture: 0.1, loop: { ms: 1700 }, gear: [{ type: 'stair_climber' }], start: { lean: 10, head: -6 } },
  rowing_erg: {
    view: [32, 18], body: 'carried', hipHeight: 39, gear: [{ type: 'rower' }],
    // Legs first, then the back, then the arms
    start: { lean: 26, head: -10, arm: { hand: [58, -12, -2], elbow: 'back down out' }, leg: { foot: [37, -2, 6], knee: 'up', toes: -52, out: 2 } },
    via: [{ lean: 20, head: -8, shift: [-30, 0], arm: { hand: [58, -13, -2], elbow: 'back down out' }, leg: { foot: [67, -2, 6], knee: 'up', toes: -52, out: 2 } }],
    end: { lean: -20, head: 8, shift: [-43, 0], arm: { hand: [27, -18, -2], elbow: 'back down out' }, leg: { foot: [80, -2, 6], knee: 'up', toes: -52, out: 2 } },
  },
  generic_carry: {
    view: [36, 14], body: 'carried', hipHeight: 93, picture: 0.04, loop: { ms: 1200, alternate: true }, gear: [{ type: 'dumbbells', grip: 'along', size: 1.3 }],
    ...round(WALK.map((p) => ({ ...p, lean: 2, arm: { upper: [2, 60], fore: [6, 0] } }))),
  },
  jump_rope: {
    view: [48, 14], body: 'carried', hipHeight: 95, picture: 0, loop: { ms: 560 }, gear: [{ type: 'jump_rope' }],
    start: { shift: [0, 6], arm: { hand: [14, -44, 18], elbow: 'back' }, leg: { foot: [2, -84, 2], toes: 34 } },
    end: { shift: [0, 0], leg: { foot: [2, -83, 2], toes: 22 } },
  },
  sled_push: {
    view: [28, 14], body: 'carried', hipHeight: 86, picture: 0.04, loop: { ms: 1100, alternate: true }, gear: [{ type: 'push_sled' }],
    start: { lean: 52, head: -26, arm: { hand: [48, -18, 0], elbow: 'down out' }, leg: { foot: [14, -72, 0], toes: 6 } },
    via: [{ leg: { foot: [-22, -72, 0], toes: 16 } }, { leg: { foot: [-58, -55, 0], toes: 52 } }],
    end: { leg: { foot: [-14, -52, 0], toes: 44 } },
  },
};
