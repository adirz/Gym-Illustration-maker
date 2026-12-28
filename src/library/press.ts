import type { Illustration } from '../spec.js';

/** Chest and shoulder presses, flies and dips. */
export const PRESS: Record<string, Illustration> = {
  bb_bench: {
    view: [-38, 22], body: 'lying', gear: [{ type: 'bench' }, { type: 'barbell', rack: true }],
    start: { arm: { hand: [13, 20, 17], elbow: 'down out' } },
    end: { arm: { hand: [2, 59, 17], elbow: 'down out' } },
  },
  db_bench: {
    view: [-38, 22], body: 'lying', gear: [{ type: 'bench' }, { type: 'dumbbells' }],
    start: { arm: { hand: [13, 21, 31], elbow: 'down out' } },
    end: { arm: { hand: [2, 60, 3], elbow: 'down out' } },
  },
  smith_bench: {
    view: [-38, 22], body: 'lying', gear: [{ type: 'bench' }, { type: 'smith' }],
    start: { arm: { hand: [8, 20, 17], elbow: 'down out' } },
    end: { arm: { hand: [8, 59, 17], elbow: 'down out' } },
  },
  mach_chest_press_pin: {
    view: 'front-right', body: 'seated', gear: [{ type: 'seat' }, { type: 'lever', moves: 'hands', pivot: 'above', length: 95 }],
    start: { lean: -8, arm: { hand: [15, -7, 13], elbow: 'back down out' } },
    end: { arm: { hand: [55, 2, 11], elbow: 'back down out' } },
  },
  mach_chest_press_plate: {
    view: 'front-right', body: 'seated', gear: [{ type: 'seat' }, { type: 'lever', moves: 'hands', pivot: 'above', length: 95, weight: 'plates' }],
    start: { lean: -8, arm: { hand: [17, -12, 18], elbow: 'back down out' } },
    end: { arm: { hand: [51, 9, 8], elbow: 'back down out' } },
  },
  cable_chest_press: {
    view: [42, 14], body: 'standing', gear: [{ type: 'cable', from: 'behind', height: 125 }],
    start: { lean: 12, arm: { hand: [-3, -17, 23], elbow: 'back out' }, leg: { foot: [28, -78, 3] }, leftLeg: { foot: [-35, -75, 3], toes: 24 } },
    end: { arm: { hand: [56, -9, -7], elbow: 'back out' } },
  },
  pec_deck: {
    view: [58, 16], body: 'seated', gear: [{ type: 'seat' }, { type: 'lever', moves: 'arms_together' }],
    start: { lean: -4, arm: { upper: [88, 98], fore: [90, 88] } },
    end: { arm: { upper: [88, 8], fore: [90, -30] } },
  },
  cable_fly: {
    view: [62, 14], body: 'standing', gear: [{ type: 'cable', from: 'both_sides', height: 135 }],
    start: { lean: 10, arm: { upper: [66, 104], fore: [76, 88] }, leg: { foot: [28, -78, 3] }, leftLeg: { foot: [-35, -75, 3], toes: 24 } },
    end: { arm: { upper: [58, 22], fore: [80, -32] } },
  },
  high_to_low_fly: {
    view: [62, 14], body: 'standing', gear: [{ type: 'cable', from: 'both_sides', height: 205 }],
    start: { lean: 14, arm: { upper: [100, 104], fore: [130, 86] }, leg: { foot: [28, -78, 3] }, leftLeg: { foot: [-35, -75, 3], toes: 24 } },
    end: { arm: { upper: [24, 30], fore: [42, -34] } },
  },
  low_to_high_fly: {
    view: [62, 14], body: 'standing', gear: [{ type: 'cable', from: 'both_sides', height: 18 }],
    start: { lean: 6, arm: { upper: [32, 104], fore: [48, 80] }, leg: { foot: [28, -78, 3] }, leftLeg: { foot: [-35, -75, 3], toes: 24 } },
    end: { arm: { upper: [80, 16], fore: [108, -32] } },
  },
  db_decline_fly: {
    view: [-40, 24], body: 'lying', hipHeight: 80, gear: [{ type: 'bench' }, { type: 'dumbbells', grip: 'along' }],
    start: { lean: -105, arm: { upper: [80, 94], fore: [110, 84] }, leg: { foot: [50, -15, 3], knee: 'up', toes: 20 } },
    end: { arm: { upper: [152, 130], fore: [172, -120] } },
  },
  weighted_dip: {
    view: [36, 14], body: 'hanging', gear: [{ type: 'dip_bars' }], picture: 1, arrow: 'hips',
    start: { lean: 38, head: -10, arm: { hand: [-5, -11, 13], elbow: 'back out' }, leg: { foot: [-37, -58, 2], toes: 70 } },
    end: { lean: 20, arm: { hand: [5, -58, 13], elbow: 'back out' } },
  },
  bb_incline_bench: {
    view: [-40, 20], body: 'lying', gear: [{ type: 'bench' }, { type: 'barbell', rack: true }],
    start: { lean: -58, arm: { hand: [17, 14, 17], elbow: 'down out' }, leg: { foot: [45, -48, 16], knee: 'forward up' } },
    end: { arm: { hand: [5, 58, 17], elbow: 'down out' } },
  },
  db_incline_press: {
    view: 'front-right', body: 'lying', gear: [{ type: 'bench' }, { type: 'dumbbells' }],
    start: { lean: -58, arm: { hand: [20, 16, 31], elbow: 'down out' }, leg: { foot: [45, -48, 16], knee: 'forward up' } },
    end: { arm: { hand: [5, 60, 3], elbow: 'down out' } },
  },
  smith_incline: {
    view: [-40, 20], body: 'lying', gear: [{ type: 'bench' }, { type: 'smith' }],
    start: { lean: -58, arm: { hand: [12, 14, 17], elbow: 'down out' }, leg: { foot: [45, -48, 16], knee: 'forward up' } },
    end: { arm: { hand: [12, 58, 17], elbow: 'down out' } },
  },
  mach_incline_press: {
    view: 'front-right', body: 'seated', gear: [{ type: 'seat' }, { type: 'lever', moves: 'hands', pivot: 'behind', length: 95, weight: 'plates' }],
    start: { lean: -32, arm: { hand: [18, 11, 18], elbow: 'down out' } },
    end: { arm: { hand: [41, 43, 8], elbow: 'down out' } },
  },
  bb_ohp: {
    view: [50, 12], body: 'standing', gear: [{ type: 'barbell' }],
    start: { head: -8, arm: { hand: [15, -9, 12], elbow: 'forward down' }, leg: { bend: 3, stance: 16 } },
    // Around the face, then over the head
    via: [{ head: -8, arm: { hand: [19, 24, 12], elbow: 'forward down out' } }],
    end: { head: 4, arm: { hand: [1, 59, 12], elbow: 'down out' } },
  },
  db_ohp: {
    view: [45, 14], body: 'seated', gear: [{ type: 'seat', back: 70 }, { type: 'dumbbells' }],
    start: { lean: -14, arm: { hand: [12, 18, 32], elbow: 'down out' } },
    end: { arm: { hand: [2, 60, 4], elbow: 'down out' } },
  },
  mach_shoulder_press: {
    view: [42, 14], body: 'seated', gear: [{ type: 'seat', back: 70 }, { type: 'lever', moves: 'hands', pivot: 'behind', length: 85 }],
    start: { lean: -8, arm: { hand: [9, 12, 23], elbow: 'down out' } },
    end: { arm: { hand: [-9, 56, 13], elbow: 'down out' } },
  },
  smith_ohp: {
    view: 'front-right', body: 'seated', gear: [{ type: 'seat', back: 70 }, { type: 'smith' }],
    start: { lean: -10, head: -6, arm: { hand: [16, 13, 13], elbow: 'forward down out' } },
    end: { arm: { hand: [16, 55, 13], elbow: 'forward down out' } },
  },
  push_up: {
    view: [32, 16], body: 'hands_and_feet', arrow: 'chest', gear: [{ type: 'mat' }],
    start: { arm: { hand: [0, -18, 12], elbow: 'back up out' } },
    end: { arm: { hand: [2, -60, 6], elbow: 'back out' } },
  },
  incline_push_up: {
    view: [32, 14], body: 'hands_and_feet', arrow: 'chest', gear: [{ type: 'bench_across', under: 'hands' }],
    start: { arm: { hand: [2, -18, 12], elbow: 'back up out' } },
    end: { arm: { hand: [8, -59, 6], elbow: 'back out' } },
  },
  landmine_press: {
    view: [30, 14], body: 'standing', gear: [{ type: 'landmine', pivot: 'front', hold: 'right_hand' }],
    start: { lean: 8, arm: { hand: [18, -2, 2], elbow: 'down back' }, leftArm: { hand: 'on_hips' }, leg: { foot: [-24, -82, 3], toes: 14 }, leftLeg: { foot: [22, -80, 3] } },
    end: { lean: 14, arm: { hand: [44, 38, -4], elbow: 'down' } },
  },
  bb_decline_bench: {
    view: [-40, 22], body: 'lying', hipHeight: 80, gear: [{ type: 'bench' }, { type: 'barbell' }],
    start: { lean: -105, arm: { hand: [10, 21, 17], elbow: 'down out' }, leg: { foot: [50, -15, 3], knee: 'up', toes: 20 } },
    end: { arm: { hand: [6, 60, 17], elbow: 'down out' } },
  },
};
