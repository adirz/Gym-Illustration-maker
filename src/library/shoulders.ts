import type { Illustration } from '../spec.js';

/** Raises, rear delts and face pulls. */
export const SHOULDERS: Record<string, Illustration> = {
  db_lat_raise: {
    view: [58, 24], body: 'standing', gear: [{ type: 'dumbbells' }],
    start: { arm: { upper: [8, 60], fore: [16, 40] } },
    end: { arm: { upper: [88, 78], fore: [90, 62] } },
  },
  cable_lat_raise: {
    view: [62, 22], body: 'standing', gear: [{ type: 'cable', from: 'left', height: 18 }],
    start: { arm: { upper: [10, -30], fore: [32, -58] }, leftArm: { hand: 'on_hips' } },
    end: { arm: { upper: [88, 78], fore: [90, 62] } },
  },
  mach_lat_raise: {
    view: [55, 24], body: 'seated', gear: [{ type: 'seat', back: 40 }, { type: 'lever', moves: 'elbows' }], arrow: 'elbows',
    start: { lean: -2, arm: { upper: [14, 50], fore: [92, 0] } },
    end: { arm: { upper: [86, 84], fore: [92, 0] } },
  },
  db_front_raise: {
    view: [38, 14], body: 'standing', gear: [{ type: 'dumbbells' }],
    start: { arm: { upper: [8, 20], fore: [16, 0] } },
    end: { arm: { upper: [94, 8], fore: [98, 0] } },
  },
  reverse_pec_deck: {
    view: [-52, 18], body: 'seated', gear: [{ type: 'seat', back: 0 }, { type: 'chest_pad' }, { type: 'lever', moves: 'arms_together' }],
    start: { lean: 6, arm: { upper: [86, 12], fore: [90, -8] }, leg: { foot: [25, -48, 23], knee: 'forward up out' } },
    end: { arm: { upper: [88, 102], fore: [90, 92] } },
  },
  cable_face_pull: {
    view: [-40, 14], body: 'standing', gear: [{ type: 'cable', from: 'front', height: 165, handle: 'rope' }],
    start: { arm: { hand: [56, 3, -11], elbow: 'out' }, leg: { foot: [15, -84, 3] }, leftLeg: { foot: [-17, -84, 3] } },
    end: { lean: -6, arm: { hand: [16, 21, 13], elbow: 'out back' } },
  },
  db_rear_delt_fly: {
    view: [-48, 24], body: 'face_down', hipHeight: 100, gear: [{ type: 'bench' }, { type: 'dumbbells', grip: 'along' }],
    start: { lean: 52, head: -14, arm: { upper: [8, 60], fore: [4, 0] }, leg: { foot: [-22, -82, 8], toes: 42 } },
    end: { arm: { upper: [84, 104], fore: [94, 96] } },
  },
  db_bent_reverse_fly: {
    view: [40, 22], body: 'standing', gear: [{ type: 'dumbbells', grip: 'along' }],
    start: { lean: 72, head: -20, arm: { upper: [8, 50], fore: [4, 0] }, leg: { bend: 28, stance: 16 } },
    end: { arm: { upper: [84, 102], fore: [92, 96] } },
  },
  upright_row: {
    view: [48, 14], body: 'standing', gear: [{ type: 'ez_bar' }],
    start: { arm: { hand: [12, -59, -6], elbow: 'out back' } },
    end: { arm: { hand: [16, -6, -6], elbow: 'up out' } },
  },
  bb_shrug: {
    view: [40, 14], body: 'standing', arrow: 'hands', gear: [{ type: 'barbell' }],
    start: { head: 4, arm: { hand: [11, -60, 6], elbow: 'back out' } },
    end: { head: -4, arm: { hand: [11, -51, 6], elbow: 'back out' } },
  },
  band_pull_apart: {
    view: [58, 16], body: 'standing', gear: [{ type: 'band', from: 'between_hands' }],
    start: { arm: { upper: [88, 8], fore: [90, 2] } },
    end: { arm: { upper: [88, 76], fore: [90, 62] } },
  },
  cable_upright_row: {
    view: [48, 14], body: 'standing', gear: [{ type: 'cable', from: 'front', height: 18, handle: 'bar' }],
    start: { arm: { hand: [14, -58, -6], elbow: 'out back' } },
    end: { arm: { hand: [18, -6, -6], elbow: 'up out' } },
  },
};
