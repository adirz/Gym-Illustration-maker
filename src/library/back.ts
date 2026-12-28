import type { Illustration } from '../spec.js';

/** Pull-ups, pulldowns and rows. */
export const BACK: Record<string, Illustration> = {
  pullup: {
    view: [-42, 10], body: 'hanging', gear: [{ type: 'pullup_bar' }], arrow: 'hips',
    start: { arm: { hand: [3, 57, 21], elbow: 'down out' }, leg: { foot: [-17, -80, 1], toes: 55 } },
    end: { lean: -12, head: 4, arm: { hand: [11, 13, 21], elbow: 'down out' } },
  },
  assisted_pullup: {
    view: [-38, 12], body: 'hanging', gear: [{ type: 'assist' }], arrow: 'hips',
    start: { arm: { hand: [8, 55, 26], elbow: 'down out' }, leg: { thigh: [4, 0], shin: [86, 180], toes: 170 } },
    end: { lean: -6, arm: { hand: [10, 14, 26], elbow: 'down out' } },
  },
  lat_pulldown: {
    view: [-40, 14], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'thigh_pad' }, { type: 'cable', from: 'above', handle: 'wide_bar' }],
    start: { lean: 2, head: -4, arm: { hand: [13, 51, 27], elbow: 'down out' } },
    end: { lean: -16, arm: { hand: [24, 1, 27], elbow: 'down out' } },
  },
  neutral_pulldown: {
    view: [-32, 14], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'thigh_pad' }, { type: 'cable', from: 'above', handle: 'v_handle' }],
    start: { lean: 2, head: -4, arm: { hand: [13, 56, -12], elbow: 'down out' } },
    end: { lean: -16, arm: { hand: [25, 2, -12], elbow: 'back down down out' } },
  },
  mach_pulldown: {
    view: [-40, 14], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'thigh_pad' }, { type: 'lever', moves: 'hands', pivot: 'front', length: 85, weight: 'plates' }],
    start: { lean: 4, head: -4, arm: { hand: [12, 54, 13], elbow: 'down out' } },
    end: { lean: -10, arm: { hand: [30, 6, 18], elbow: 'back down down out' } },
  },
  straight_arm_pulldown: {
    view: [-34, 14], body: 'standing', gear: [{ type: 'cable', from: 'front', height: 200, handle: 'bar' }],
    start: { lean: 24, head: -12, arm: { upper: [104, 8], fore: [108, 0] }, leg: { bend: 14, stance: 16 } },
    end: { arm: { upper: [2, 8], fore: [12, 0] } },
  },
  bb_row: {
    view: [-36, 24], body: 'standing', gear: [{ type: 'barbell' }],
    start: { lean: 58, head: -20, arm: { hand: [3, -58, 13], elbow: 'back up out' }, leg: { bend: 38, stance: 16 } },
    end: { arm: { hand: [-11, -29, 13], elbow: 'back up out' } },
  },
  seated_cable_row: {
    view: [-34, 18], body: 'floor', hipHeight: 46, gear: [{ type: 'long_seat' }, { type: 'cable', from: 'front', height: 62, handle: 'v_handle', distance: 118 }],
    start: { lean: 16, arm: { hand: [55, -16, -11], elbow: 'back down' }, leg: { foot: [77, -3, 8], knee: 'up', toes: -68 } },
    end: { lean: -4, arm: { hand: [23, -25, -11], elbow: 'back down' } },
  },
  chest_supported_row: {
    view: [-38, 22], body: 'face_down', hipHeight: 82, gear: [{ type: 'chest_pad' }, { type: 'landmine', pivot: 'behind' }, { type: 'platform', height: 12, tilt: 10 }],
    start: { lean: 48, head: -18, arm: { hand: [14, -57, 11], elbow: 'back out' }, leg: { foot: [-33, -62, 11], knee: 'forward' } },
    end: { arm: { hand: [-1, -30, 11], elbow: 'back out' } },
  },
  pin_seated_row: {
    view: [-36, 16], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'chest_pad' }, { type: 'lever', moves: 'hands', pivot: 'below', length: 90, stack: 'front', grip: 'upright' }],
    start: { lean: 2, arm: { hand: [57, -9, 3], elbow: 'back down out' }, leg: { foot: [38, -48, 26], knee: 'forward up out' } },
    end: { arm: { hand: [18, -11, 13], elbow: 'back down out' } },
  },
  db_one_arm_row: {
    view: [32, 20], body: 'standing', gear: [{ type: 'flat_bench' }, { type: 'dumbbell', hold: 'right_hand', grip: 'along' }],
    start: {
      lean: 73, head: -14, twist: -5, arm: { hand: [2, -56, 6], elbow: 'back up' }, leftArm: { hand: [8, -54, -2], elbow: 'back out' },
      leg: { foot: [-12, -84, 18] }, leftLeg: { foot: [-22, -36, 2], knee: 'forward down', toes: 176 },
    },
    end: { twist: 9, arm: { hand: [-29, -26, 8], elbow: 'back up' }, leftArm: { hand: [6, -50, -2], elbow: 'back out' } },
  },
  inverted_row: {
    view: [24, 14], body: 'under_bar', arrow: 'chest', gear: [{ type: 'pullup_bar', height: 95 }],
    start: { arm: { hand: [0, 60, 6], elbow: 'down out' } },
    end: { arm: { hand: [6, 19, 8], elbow: 'down out' } },
  },
  db_pullover: {
    view: [36, 18], body: 'lying', gear: [{ type: 'bench' }, { type: 'dumbbell', hold: 'both_hands', upright: true }],
    start: { arm: { hand: [-54, 12, -15], elbow: 'up out' } },
    end: { arm: { hand: [2, 57, -15], elbow: 'forward out' } },
    via: [{ arm: { hand: [-38, 42, -15], elbow: 'up forward out' } }],
  },
  tbar_row: {
    view: [-40, 22], body: 'standing', gear: [{ type: 'landmine', pivot: 'behind' }],
    start: { lean: 54, head: -18, arm: { hand: [6, -58, -10], elbow: 'back out' }, leg: { bend: 42, stance: 26, out: 12 } },
    end: { arm: { hand: [-4, -28, -10], elbow: 'back out' } },
  },
};
