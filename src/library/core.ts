import type { Illustration } from '../spec.js';

/** Abs, obliques and holds. */
export const CORE: Record<string, Illustration> = {
  cable_crunch: {
    view: [34, 14], body: 'kneeling', arrow: 'head', gear: [{ type: 'mat' }, { type: 'cable', from: 'front', height: 200, handle: 'rope' }],
    start: { lean: 6, head: 8, round: 0.4, arm: { hand: [17, 18, -4], elbow: 'forward down out' }, leg: { thigh: [2, 0], shin: [90, 180], toes: 172, out: 2 } },
    end: { lean: 72, head: 32, round: 3.4, arm: { hand: [22, -12, -4], elbow: 'forward down out' }, leg: { thigh: [4, 0], shin: [90, 180], toes: 172, out: 2 } },
  },
  hanging_leg_raise: {
    view: [36, 12], body: 'hanging', arrow: 'feet', gear: [{ type: 'pullup_bar' }],
    start: { arm: { upper: [178, 60], fore: [180, 0] }, leg: { thigh: [0, 0], shin: [-4, 0], out: 3 } },
    end: { lean: -14, round: 1.6, arm: { upper: [174, 20], fore: [174, 0] }, leg: { thigh: [106, 2], shin: [102, 0], toes: -50, out: 3 } },
  },
  hanging_twist_raise: {
    view: [66, 12], body: 'hanging', arrow: 'feet', gear: [{ type: 'pullup_bar' }],
    start: { arm: { upper: [178, 60], fore: [180, 0] }, leg: { thigh: [0, 0], shin: [-4, 0] }, leftLeg: { thigh: [0, 0], shin: [-4, 0] } },
    end: {
      lean: -14, round: 1.4, arm: { upper: [174, 20], fore: [174, 0] },
      leg: { thigh: [112, 40], shin: [38, 78], toes: 25, out: 25 }, leftLeg: { thigh: [112, -48], shin: [38, -78], toes: 25 },
    },
  },
  captains_chair_raise: {
    view: [36, 14], body: 'carried', hipHeight: 113, arrow: 'feet', gear: [{ type: 'captains_chair' }],
    start: { leg: { thigh: [0, 0], shin: [-4, 0], out: 3 } },
    end: { lean: -4, round: 1, leg: { thigh: [104, 2], shin: [100, 0], toes: -50, out: 3 } },
  },
  ab_crunch_mach: {
    view: [36, 14], body: 'seated', arrow: 'head', gear: [{ type: 'seat' }, { type: 'lever', moves: 'chest' }],
    start: { lean: -4, round: 0.2 },
    end: { lean: 44, head: 16, round: 2.8 },
  },
  pallof_press: {
    view: [56, 16], body: 'standing', gear: [{ type: 'cable', from: 'right', height: 118 }],
    start: { lean: 2, arm: { hand: [15, -19, -15], elbow: 'back down out' }, leg: { bend: 20, stance: 22, out: 12 } },
    end: { arm: { hand: [55, -19, -15], elbow: 'back down out' } },
  },
  ab_wheel: {
    view: [34, 16], body: 'kneeling', picture: 0, gear: [{ type: 'mat' }, { type: 'ab_wheel' }],
    start: { lean: 79, head: -4, round: 0.3, arm: { upper: [140, 0], fore: [132, 0] }, leg: { thigh: [46, 180], shin: [92, 180], toes: 172 } },
    end: { lean: 62, head: 14, round: 2, arm: { upper: [10, 0], fore: [8, 0] }, leg: { thigh: [2, 180], shin: [92, 180], toes: 172 } },
  },
  crunch: {
    view: [30, 20], body: 'floor', arrow: 'head', gear: [{ type: 'mat' }],
    start: { lean: -90, head: 6, arm: { hand: 'beside_head' }, leg: { foot: [38, -6, 8], knee: 'up' } },
    end: { lean: -62, head: 26, round: 2.6 },
  },
  decline_reverse_crunch: {
    view: [30, 18], body: 'carried', hipHeight: 55, arrow: 'feet', gear: [
      { type: 'part', shape: 'pad', from: [-70, 78, 0], to: [14, 42, 0], wide: 28, thick: 7 }, { type: 'part', shape: 'beam', from: [-60, 72, 0], to: [-66, 0, 0], thick: 6 },
      { type: 'part', shape: 'beam', from: [6, 42, 0], to: [10, 0, 0], thick: 6 }, { type: 'part', shape: 'beam', from: [-66, 2, 0], to: [16, 2, 0], thick: 6 }, { type: 'part', shape: 'beam', from: [-66, 2, 0], to: [-66, 2, 24], thick: 6, both: true }, { type: 'part', shape: 'beam', from: [16, 2, 0], to: [16, 2, 24], thick: 6, both: true },
      { type: 'part', shape: 'tube', from: [-81, 100, 0], to: [-81, 100, 12], thick: 5, both: true, color: 'pad' }, { type: 'part', shape: 'beam', from: [-68, 78, 0], to: [-81, 100, 0], thick: 5 },
    ],
    start: { lean: -66, head: 8, arm: { hand: [-38, 27, -2], elbow: 'up out' }, leg: { thigh: [70, 0], shin: [38, 0], toes: 20, out: 2 } },
    end: { lean: -78, round: 1.8, shift: [1, 9], leg: { thigh: [218, 0], shin: [128, 0], toes: -20, out: 2 } },
  },
  russian_twist: {
    view: [58, 20], body: 'floor', picture: 0, gear: [{ type: 'mat' }, { type: 'plate' }],
    start: { lean: -36, head: 10, twist: 38, arm: { hand: [44, -21, 20], elbow: 'down out' }, leftArm: { hand: [25, -35, -42], elbow: 'down out' }, leg: { foot: [60, -5, 4], knee: 'up' } },
    // Over the lap, not through it
    via: [{ twist: 0, arm: { hand: [44, -2, -9], elbow: 'down out' }, leftArm: { hand: [44, -2, -9], elbow: 'down out' } }],
    end: { twist: -38, arm: { hand: [25, -35, -42], elbow: 'down out' }, leftArm: { hand: [44, -21, 20], elbow: 'down out' } },
  },
  plank: {
    view: [30, 16], body: 'plank', arrow: 'hips', gear: [{ type: 'mat' }],
    start: { lean: 66, head: -12, leg: { foot: [-86, -6, 1], knee: 'down', toes: 78, out: 0 } },
    end: { lean: 82, leg: { foot: [-83, -18, 1], knee: 'down', toes: 78, out: 0 } },
  },
  side_plank: {
    view: [72, 16], body: 'side_lying', arrow: 'hips', gear: [{ type: 'mat' }],
    start: { roll: 56, arm: { hand: 'on_hips' }, leftArm: { upper: [0, 0], fore: [88, 0] }, leg: { foot: [0, -13, 70] }, leftLeg: { foot: [0, -11, -78] } },
    end: { roll: 72, leg: { foot: [0, -29, 79] }, leftLeg: { foot: [0, -25, -83] } },
  },
  cross_mountain_climber: {
    view: [32, 16], body: 'hands_and_feet', picture: 0.25, loop: { ms: 1500 }, gear: [{ type: 'mat' }],
    start: { lean: 70, head: -20 },
    via: [
      { twist: -6, leg: { foot: [10, -36, -14], knee: 'forward down', toes: 60 }, leftLeg: { foot: [-81, -33, 1], knee: 'down', toes: 72 } },
      {},
    ],
    end: { twist: 6, leg: { foot: [-81, -33, 1], knee: 'down', toes: 72 }, leftLeg: { foot: [10, -36, -14], knee: 'forward down', toes: 60 } },
  },
  sit_up: {
    view: [30, 18], body: 'floor', arrow: 'head', gear: [{ type: 'mat' }],
    start: { lean: -90, head: 6, arm: { hand: 'crossed_on_chest' }, leg: { foot: [42, -6, 8], knee: 'up' } },
    end: { lean: 8, head: 10, round: 1.4 },
  },
  bird_dog: {
    view: [28, 16], body: 'carried', hipHeight: 52, arrow: 'feet', gear: [{ type: 'mat' }],
    // The left arm and the right leg stretch away, the other two carry the body
    start: { lean: 84, head: -10, arm: { hand: [2, -53, 0] }, leftArm: { hand: [2, -53, 0] }, leg: { thigh: [0, 180], shin: [90, 180] }, leftLeg: { thigh: [0, 180], shin: [90, 180] } },
    end: { leftArm: { hand: [59, 4, 0] }, leg: { thigh: [92, 180], shin: [92, 180] } },
  },
  dead_bug: {
    view: [30, 20], body: 'floor', arrow: 'feet', gear: [{ type: 'mat' }],
    start: { lean: -90, head: 4, arm: { upper: [180, 0], fore: [180, 0] }, leg: { thigh: [176, 0], shin: [92, 0] }, leftArm: { upper: [180, 0], fore: [180, 0] }, leftLeg: { thigh: [176, 0], shin: [92, 0] } },
    end: { leftArm: { upper: [266, 0], fore: [266, 0] }, leg: { thigh: [98, 0], shin: [92, 0] } },
  },
  cable_woodchop: {
    view: [52, 16], body: 'standing', gear: [{ type: 'cable', from: 'right', height: 195 }],
    start: { lean: 4, twist: 38, arm: { hand: [34, 34, 2], elbow: 'down out' }, leftArm: { hand: 'with_right_hand' }, leg: { bend: 14, stance: 28, out: 14 } },
    end: { lean: 18, twist: -34, arm: { hand: [20, -38, -14], elbow: 'down out' }, leg: { bend: 34, stance: 28, out: 14 } },
    via: [{ lean: 10, twist: 0, arm: { hand: [52, -8, -17], elbow: 'down out' }, leg: { bend: 22, stance: 28, out: 14 } }],
  },
};
