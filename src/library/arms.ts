import type { Illustration } from '../spec.js';

/** Curls and triceps. */
export const ARMS: Record<string, Illustration> = {
  bb_curl: {
    view: [44, 14], body: 'standing', gear: [{ type: 'barbell', plates: 'small' }],
    start: { arm: { upper: [2, 0], fore: [10, 0] } },
    end: { arm: { upper: [12, 0], fore: [150, 0] } },
  },
  ez_bar_curl: {
    view: [44, 14], body: 'standing', gear: [{ type: 'ez_bar' }],
    start: { arm: { upper: [2, 0], fore: [10, 0] } },
    end: { arm: { upper: [12, 0], fore: [150, 0] } },
  },
  hammer_curl: {
    view: [38, 14], body: 'standing', gear: [{ type: 'dumbbells', grip: 'square' }],
    start: { arm: { upper: [2, 0], fore: [10, 0] } },
    end: { arm: { upper: [12, 0], fore: [150, 0] } },
  },
  db_incline_curl: {
    view: [38, 14], body: 'lying', hipHeight: 55, gear: [{ type: 'bench' }, { type: 'dumbbells' }],
    start: { lean: -42, arm: { upper: [-2, 0], fore: [4, 0] }, leg: { foot: [45, -48, 11], knee: 'forward up' } },
    end: { arm: { upper: [8, 0], fore: [146, 0] } },
  },
  cable_curl: {
    view: [40, 14], body: 'standing', gear: [{ type: 'cable', from: 'front', height: 18, handle: 'bar' }],
    start: { arm: { upper: [2, 0], fore: [10, 0] } },
    end: { arm: { upper: [12, 0], fore: [150, 0] } },
  },
  preacher_curl_mach: {
    view: [38, 16], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'preacher_pad' }, { type: 'lever', moves: 'forearms' }],
    start: { lean: 14, arm: { upper: [46, 0], fore: [54, 0] }, leg: { foot: [35, -48, 21], knee: 'forward up out' } },
    end: { arm: { upper: [46, 0], fore: [176, 0] } },
  },
  preacher_curl_bb: {
    view: [38, 16], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'preacher_pad' }, { type: 'barbell', plates: 'small' }],
    start: { lean: 14, arm: { upper: [46, 0], fore: [54, 0] }, leg: { foot: [35, -48, 21], knee: 'forward up out' } },
    end: { arm: { upper: [46, 0], fore: [176, 0] } },
  },
  cable_pushdown: {
    view: [36, 14], body: 'standing', gear: [{ type: 'cable', from: 'front', height: 200, handle: 'rope' }],
    start: { lean: 12, arm: { upper: [4, 0], fore: [122, -16] }, leg: { bend: 10 } },
    end: { arm: { upper: [2, 0], fore: [10, 10] } },
  },
  cable_pushdown_single: {
    view: [36, 14], body: 'standing', gear: [{ type: 'cable', from: 'front', height: 200 }],
    start: { lean: 12, arm: { upper: [4, 0], fore: [122, 0] }, leftArm: { hand: 'on_hips' }, leg: { foot: [-7, -84, 3] }, leftLeg: { foot: [18, -84, 3] } },
    end: { arm: { upper: [2, 0], fore: [10, 0] } },
  },
  cable_overhead_ext: {
    view: [36, 14], body: 'standing', gear: [{ type: 'cable', from: 'behind', height: 125, handle: 'rope' }],
    start: { lean: 20, head: 6, arm: { upper: [130, 4], fore: [260, 0] }, leg: { foot: [28, -78, 3] }, leftLeg: { foot: [-35, -75, 3], toes: 24 } },
    end: { arm: { upper: [128, 4], fore: [134, -4] } },
  },
  ez_skullcrusher: {
    view: [36, 20], body: 'lying', gear: [{ type: 'bench' }, { type: 'ez_bar' }],
    start: { arm: { upper: [192, 0], fore: [308, 0] } },
    end: { arm: { upper: [190, 0], fore: [194, 0] } },
  },
  mach_tricep_dip: {
    view: [38, 16], body: 'seated', gear: [{ type: 'seat' }, { type: 'lever', moves: 'hands', pivot: 'behind', length: 80, grip: 'along' }],
    start: { lean: -2, arm: { hand: [14, -28, 12], elbow: 'back' } },
    end: { arm: { hand: [16, -57, 12], elbow: 'back out' } },
  },
  tricep_dip: {
    view: [36, 14], body: 'hanging', arrow: 'hips', gear: [{ type: 'dip_bars' }],
    start: { lean: 10, arm: { hand: [-2, -17, 11], elbow: 'back' }, leg: { foot: [-30, -60, 1], toes: 60 } },
    end: { lean: 2, arm: { hand: [3, -58, 11], elbow: 'back' }, leg: { foot: [-22, -73, 1], toes: 60 } },
  },
  db_kickback: {
    view: [30, 16], body: 'standing', gear: [{ type: 'dumbbells', grip: 'square' }],
    start: { lean: 58, head: -18, arm: { upper: [62, 180], fore: [12, 0] }, leg: { bend: 34, stance: 14 } },
    end: { arm: { upper: [66, 180], fore: [82, 180] } },
  },
  bench_dip: {
    view: [36, 16], body: 'hanging', arrow: 'hips', gear: [{ type: 'bench_across', under: 'hands' }],
    start: { arm: { hand: [-20, -30, 4], elbow: 'back' }, leg: { foot: [68, -22, 6], knee: 'up', toes: -30 } },
    end: { arm: { hand: [-14, -58, 4], elbow: 'back' }, leg: { foot: [68, -50, 6], knee: 'up', toes: -30 } },
  },
  db_overhead_ext: {
    view: [30, 14], body: 'seated', gear: [{ type: 'seat' }, { type: 'dumbbell', hold: 'both_hands', upright: true }],
    start: { lean: -4, arm: { upper: [172, 0], fore: [310, -16] } },
    end: { arm: { upper: [172, 0], fore: [184, 30] } },
  },
};
