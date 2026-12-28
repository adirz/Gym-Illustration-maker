import type { Illustration } from '../spec.js';

/** Squats, leg presses, hinges, leg machines and calf raises. */
export const LEGS: Record<string, Illustration> = {
  bb_back_squat: {
    view: [42, 14], body: 'standing', picture: 0, gear: [{ type: 'barbell', on: 'back' }],
    start: { lean: 44, head: -24, leg: { bend: 119, stance: 22, knees: 22, out: 20 } },
    end: { lean: 6, head: -4, leg: { bend: 6, stance: 22, knees: 22, out: 20 } },
  },
  smith_squat: {
    view: [40, 14], body: 'standing', picture: 0, gear: [{ type: 'smith', on: 'back' }],
    start: { lean: 14, leg: { bend: 114, tilt: -40, stance: 21, knees: 18, out: 16 } },
    end: { lean: 4, leg: { bend: 24, tilt: -16, stance: 21, knees: 18, out: 16 } },
  },
  goblet_squat: {
    view: [42, 14], body: 'standing', picture: 0, gear: [{ type: 'dumbbell', hold: 'both_hands', upright: true }],
    start: { lean: 24, head: -14, arm: { hand: [18, -21, -13], elbow: 'down' }, leg: { bend: 126, stance: 24, knees: 26, out: 26 } },
    end: { lean: 2, head: 0, arm: { hand: [25, -12, -13], elbow: 'down out' }, leg: { bend: 6, stance: 24, knees: 26, out: 26 } },
  },
  bulgarian_split_squat: {
    view: [36, 14], body: 'standing', picture: 0, gear: [{ type: 'bench_across', under: 'left_foot' }, { type: 'dumbbells', grip: 'along' }],
    start: { lean: 16, arm: { upper: [2, 20], fore: [6, 0] }, leg: { foot: [35, -42, 3] }, leftLeg: { foot: [-52, 3, 3], knee: 'down forward', toes: 158 } },
    end: { lean: 6, leg: { foot: [29, -76, 3] }, leftLeg: { foot: [-59, -31, 3], knee: 'down forward', toes: 158 } },
  },
  lever_squat: {
    view: [40, 14], body: 'standing', picture: 0, gear: [{ type: 'platform', height: 8, tilt: -6 }, { type: 'lever', moves: 'shoulders', pivot: 'behind', length: 95, weight: 'plates' }],
    start: { lean: 26, head: -16, leg: { bend: 112, stance: 21, knees: 18, out: 16 } },
    end: { lean: 4, head: 0, leg: { bend: 12, stance: 21, knees: 18, out: 16 } },
  },
  hack_squat: {
    view: [38, 14], body: 'standing', picture: 0, gear: [{ type: 'platform', height: 14, tilt: 18 }, { type: 'sled', moves: 'back', angle: 58, weight: 'plates' }],
    start: { lean: -32, head: 12, leg: { bend: 114, tilt: -49, stance: 19, knees: 14, out: 12 } },
    end: { leg: { bend: 38, tilt: -41, stance: 19, knees: 14, out: 12 } },
  },
  pendulum_squat: {
    view: [38, 14], body: 'standing', picture: 0, gear: [{ type: 'platform', height: 14, tilt: 18 }, { type: 'lever', moves: 'back', length: 110, weight: 'plates' }],
    start: { lean: 6, head: 4, leg: { bend: 104, tilt: -58, stance: 19, knees: 14, out: 12 } },
    end: { lean: -16, head: 6, leg: { bend: 56, tilt: -27, stance: 19, knees: 14, out: 12 } },
  },
  leg_press: {
    view: [24, 18], body: 'seated', hipHeight: 40, picture: 0, gear: [{ type: 'seat', back: 70, front: 12 }, { type: 'sled', moves: 'feet', weight: 'plates' }],
    start: { lean: -45, leg: { foot: [28, 33, 9], knee: 'up up back out', toes: -135, out: 6 } },
    end: { leg: { foot: [58, 60, 9], knee: 'up up back out', toes: -135, out: 6 } },
  },
  pin_leg_press: {
    view: [25, 16], body: 'seated', hipHeight: 45, picture: 0, gear: [{ type: 'seat', back: 70, front: 12 }, { type: 'sled', moves: 'feet', angle: 0 }],
    start: { lean: -28, leg: { foot: [41, 20, 7], knee: [0, 1, 0.3], toes: -90, out: 4 } },
    end: { leg: { foot: [82, 20, 7], knee: [0, 1, 0.3], toes: -90, out: 4 } },
  },
  bb_rdl: {
    view: [-32, 16], body: 'standing', picture: 0, arrow: 'head', gear: [{ type: 'barbell' }],
    start: { lean: 68, head: -24, arm: { hand: [-8, -59, 9], elbow: 'back out' }, leg: { bend: 22 } },
    end: { lean: 0, head: 0, arm: { hand: [12, -59, 9], elbow: 'back out' }, leg: { bend: 2 } },
  },
  db_rdl: {
    view: [-32, 16], body: 'standing', picture: 0, arrow: 'head', gear: [{ type: 'dumbbells' }],
    start: { lean: 68, head: -24, arm: { hand: [-5, -60, -1], elbow: 'back out' }, leg: { bend: 22 } },
    end: { lean: 0, head: 0, arm: { hand: [13, -58, 3], elbow: 'back out' }, leg: { bend: 2 } },
  },
  bb_deadlift: {
    view: [-34, 16], body: 'standing', picture: 0, gear: [{ type: 'barbell' }],
    start: { lean: 58, head: -26, arm: { hand: [2, -60, 11], elbow: 'back out' }, leg: { bend: 84 } },
    // The knees make way before the bar passes them
    via: [{ lean: 50, head: -20, arm: { hand: [0, -60, 11], elbow: 'back out' }, leg: { bend: 42 } }],
    end: { lean: 0, head: 0, arm: { hand: [11, -59, 11], elbow: 'back out' }, leg: { bend: 2 } },
  },
  trap_bar_deadlift: {
    view: [40, 18], body: 'standing', picture: 0, gear: [{ type: 'trap_bar' }],
    start: { lean: 42, head: -22, arm: { hand: [2, -60, 12], elbow: 'back out' }, leg: { bend: 94 } },
    end: { lean: 0, head: 0, arm: { hand: [3, -60, 12], elbow: 'back out' }, leg: { bend: 2 } },
  },
  back_extension: {
    view: [-34, 14], body: 'carried', hipHeight: 93, arrow: 'chest', gear: [{ type: 'back_extension_bench' }, { type: 'plate' }],
    start: { lean: 122, round: 0.8, arm: { hand: 'on_chest' }, leg: { foot: [-60, -61, 1], toes: 45 } },
    end: { lean: 45, round: 0 },
  },
  cable_pull_through: {
    view: [36, 14], body: 'standing', picture: 0, gear: [{ type: 'cable', from: 'behind', height: 22, handle: 'rope' }],
    start: { lean: 64, head: -22, arm: { hand: [-25, -47, -13], elbow: 'back out' }, leg: { bend: 26, stance: 26, tilt: -18, out: 14 } },
    end: { lean: -2, head: 0, arm: { hand: [14, -56, -13], elbow: 'back out' }, leg: { bend: 6, stance: 26, tilt: -1, out: 14 } },
  },
  hip_thrust: {
    view: [60, 14], body: 'on_shoulders', gear: [{ type: 'bench_across', under: 'shoulders' }, { type: 'barbell', on: 'hips' }], arrow: 'hips',
    start: { lean: -56, head: 14, leg: { foot: [49, -14, 8], knee: 'up' } },
    end: { lean: -90, head: 24, leg: { foot: [42, -49, 8], knee: 'up' } },
  },
  leg_extension: {
    view: [36, 14], body: 'carried', hipHeight: 60, gear: [{ type: 'seat' }, { type: 'lever', moves: 'shins_front' }],
    start: { lean: -14, arm: { hand: 'seat_handles' }, leg: { thigh: [86, 0], shin: [-14, 0], toes: 10 } },
    end: { leg: { thigh: [86, 0], shin: [84, 0], toes: -70 } },
  },
  seated_leg_curl: {
    view: [36, 14], body: 'carried', hipHeight: 60, gear: [{ type: 'seat' }, { type: 'thigh_pad' }, { type: 'lever', moves: 'shins_back' }],
    start: { lean: -20, arm: { hand: 'seat_handles' }, leg: { thigh: [86, 0], shin: [82, 0], toes: -90 } },
    end: { leg: { thigh: [86, 0], shin: [-28, 0], toes: 16 } },
  },
  lying_leg_curl: {
    view: [-34, 20], body: 'face_down', gear: [{ type: 'bench' }, { type: 'lever', moves: 'shins_back' }],
    start: { lean: 96, head: -26, arm: { hand: [8, -31, 3], elbow: 'forward out' }, leg: { thigh: [88, 180], shin: [90, 180], toes: 90 } },
    end: { leg: { thigh: [88, 180], shin: [196, 180], toes: 196 } },
  },
  nordic_curl: {
    view: [-30, 14], body: 'kneeling', picture: 0, gear: [{ type: 'mat' }, { type: 'ankle_lock' }],
    start: { lean: 58, arm: { hand: [11, -32, -2], elbow: 'down out' }, leg: { thigh: [54, 180], shin: [92, 180], toes: 172 } },
    end: { lean: 3, arm: { hand: [32, -9, -2], elbow: 'down out' }, leg: { thigh: [3, 180], shin: [92, 180], toes: 172 } },
  },
  sissy_squat: {
    view: [36, 14], body: 'standing', picture: 0, arrow: 'hips', gear: [{ type: 'side_rails' }],
    start: { lean: -44, head: 16, leg: { bend: 92, tilt: -4, stance: 14, knees: 4, toes: 34, out: 3 } },
    end: { lean: 0, head: 0, leg: { bend: 6, tilt: 2, stance: 14, knees: 4, toes: 6, out: 3 } },
  },
  hip_abduction_mach: {
    view: [58, 18], body: 'carried', hipHeight: 55, arrow: 'knees', gear: [{ type: 'seat' }, { type: 'lever', moves: 'thighs_out' }],
    start: { lean: -10, arm: { hand: 'seat_handles' }, leg: { thigh: [88, 4], shin: [2, 0], toes: 0, out: 4 } },
    end: { leg: { thigh: [88, 42], shin: [2, 0], toes: 0, out: 42 } },
  },
  standing_calf_raise: {
    view: [-38, 14], body: 'standing', arrow: 'hips', gear: [{ type: 'step' }, { type: 'lever', moves: 'shoulders', pivot: 'front' }],
    start: { leg: { bend: 2, tilt: 1, stance: 11, toes: -20, out: 4 } },
    end: { leg: { bend: 2, tilt: 1, stance: 11, toes: 40, out: 4 } },
  },
  smith_calf_raise: {
    view: [-62, 14], body: 'standing', arrow: 'hips', gear: [{ type: 'step' }, { type: 'smith', on: 'back' }],
    start: { leg: { bend: 2, stance: 11, toes: -20, out: 4 } },
    end: { leg: { bend: 2, stance: 11, toes: 40, out: 4 } },
  },
  db_calf_raise: {
    view: [-38, 14], body: 'standing', arrow: 'hips', gear: [{ type: 'step' }, { type: 'dumbbells', grip: 'along' }],
    start: { arm: { upper: [2, 20], fore: [6, 0] }, leg: { bend: 2, tilt: 1, stance: 11, toes: -20, out: 4 } },
    end: { leg: { bend: 2, tilt: 1, stance: 11, toes: 40, out: 4 } },
  },
  seated_calf_raise: {
    view: [-38, 16], body: 'seated', arrow: 'knees', gear: [{ type: 'seat', back: 0 }, { type: 'step' }, { type: 'lever', moves: 'knees', weight: 'plates' }],
    start: { lean: 4, leg: { foot: [41, -39, 2], knee: 'forward up', toes: -16, out: 3 } },
    end: { leg: { foot: [48, -29, 2], knee: 'forward up', toes: 34, out: 3 } },
  },
  leg_press_calf_raise: {
    view: [24, 18], body: 'seated', hipHeight: 40, arrow: 'feet', gear: [{ type: 'seat', back: 70, front: 12 }, { type: 'sled', moves: 'feet', angle: 45, weight: 'plates' }],
    start: { lean: -45, leg: { foot: [57, 60, 6], knee: 'up up back', toes: -152, out: 3 } },
    end: { leg: { foot: [57, 60, 6], knee: 'up up back', toes: -100, out: 3 } },
  },
  front_squat: {
    view: [42, 14], body: 'standing', picture: 0, gear: [{ type: 'barbell', on: 'front' }],
    start: { lean: 20, head: -8, leg: { bend: 122, stance: 22, knees: 24, out: 20 } },
    end: { lean: 2, head: 0, leg: { bend: 6, stance: 22, knees: 24, out: 20 } },
  },
  zercher_squat: {
    view: [42, 14], body: 'standing', picture: 0, gear: [{ type: 'barbell', on: 'elbows' }],
    start: { lean: 32, head: -16, leg: { bend: 118, stance: 23, knees: 24, out: 20 } },
    end: { lean: 4, head: 0, leg: { bend: 6, stance: 23, knees: 24, out: 20 } },
  },
  belt_squat: {
    view: [40, 14], body: 'standing', picture: 0, gear: [{ type: 'platform', height: 30 }, { type: 'belt', load: 'lever' }],
    start: { lean: 16, head: -8, leg: { bend: 112, stance: 24, knees: 24, out: 18 } },
    end: { lean: 4, head: 0, leg: { bend: 8, stance: 24, knees: 24, out: 18 } },
  },
  good_morning: {
    view: [-32, 16], body: 'standing', picture: 0, arrow: 'head', gear: [{ type: 'barbell', on: 'back' }],
    start: { lean: 70, head: -22, leg: { bend: 24, stance: 16 } },
    end: { lean: 2, head: 0, leg: { bend: 4, stance: 16 } },
  },
  reverse_lunge: {
    view: [30, 14], body: 'standing', picture: 0, arrow: 'hips', gear: [{ type: 'dumbbells', grip: 'along' }],
    // The left foot stays, the right one steps back
    start: { lean: 8, arm: { upper: [2, 20], fore: [6, 0] }, leg: { thigh: [8, 180], shin: [84, 180], toes: 66 }, leftLeg: { thigh: [86, 0], shin: [4, 180], toes: 0 } },
    end: { lean: 2, leg: { foot: [0, -86, 4], toes: 0 }, leftLeg: { foot: [0, -86, 4], toes: 0 } },
  },
  step_up: {
    view: [32, 14], body: 'standing', stays: 'right', arrow: 'hips', gear: [{ type: 'box', height: 45 }, { type: 'dumbbells', grip: 'along' }],
    start: { lean: 18, arm: { upper: [2, 20], fore: [6, 0] }, leg: { foot: [32, -38, 4] }, leftLeg: { foot: [-20, -80, 4], toes: 22 } },
    end: { lean: 2, leg: { foot: [0, -86, 4] }, leftLeg: { foot: [0, -86, 4], toes: 0 } },
  },
  kettlebell_swing: {
    view: [30, 14], body: 'standing', gear: [{ type: 'kettlebell', hold: 'both_hands' }],
    start: { lean: 62, head: -22, arm: { hand: [-20, -54, -15], elbow: 'back out' }, leg: { bend: 48, stance: 26, knees: 14, out: 14 } },
    via: [{ lean: 26, head: -10, arm: { hand: [22, -53, -15], elbow: 'back out' }, leg: { bend: 22, stance: 26, knees: 14, out: 14 } }],
    end: { lean: 0, head: 0, arm: { hand: [58, -4, -15], elbow: 'down out' }, leg: { bend: 4, stance: 26, knees: 14, out: 14 } },
  },
  cable_kickback: {
    view: [24, 14], body: 'standing', arrow: 'feet', gear: [{ type: 'cable', from: 'front', height: 18, handle: 'ankle_cuff' }],
    // Stands on the left leg, the right one works
    start: { lean: 14, head: -4, arm: { hand: 'on_frame' }, leg: { thigh: [30, 0], shin: [-16, 0] }, leftLeg: { bend: 6, stance: 9 } },
    end: { lean: 24, head: -8, leg: { thigh: [38, 180], shin: [44, 180] } },
  },
  glute_kickback_mach: {
    view: [24, 14], body: 'standing', arrow: 'feet', gear: [{ type: 'lever', moves: 'foot' }],
    start: { lean: 38, head: -14, arm: { hand: [46, -24, 4], elbow: 'down out' }, leg: { thigh: [58, 0], shin: [34, 180], toes: 40 }, leftLeg: { bend: 20, stance: 9 } },
    end: { leg: { thigh: [34, 180], shin: [46, 180], toes: 54 } },
  },
  glute_bridge: {
    view: [30, 18], body: 'floor', arrow: 'hips', gear: [{ type: 'mat' }],
    start: { lean: -90, arm: { upper: [78, 0], fore: [90, 0] }, leg: { foot: [42, -6, 6], knee: 'up' } },
    end: { lean: -118, head: 26, shift: [4, 24], arm: { upper: [70, 0], fore: [90, 0] }, leg: { foot: [38, -30, 6], knee: 'up' } },
  },
  hip_thrust_mach: {
    view: [54, 14], body: 'on_shoulders', arrow: 'hips', gear: [{ type: 'bench_across', under: 'shoulders' }, { type: 'lever', moves: 'hips', weight: 'plates' }],
    start: { lean: -56, head: 14, leg: { foot: [49, -14, 8], knee: 'up' } },
    end: { lean: -90, head: 24, leg: { foot: [42, -49, 8], knee: 'up' } },
  },
  hip_adduction_mach: {
    view: [58, 18], body: 'carried', hipHeight: 55, arrow: 'knees', gear: [{ type: 'seat' }, { type: 'lever', moves: 'thighs_in' }],
    start: { lean: -10, arm: { hand: 'seat_handles' }, leg: { thigh: [88, 42], shin: [2, 0], toes: 0, out: 42 } },
    end: { leg: { thigh: [88, 2], shin: [2, 0], toes: 0, out: 4 } },
  },
  walking_lunge: {
    view: [30, 14], body: 'standing', picture: 0, loop: { ms: 2600, alternate: true }, gear: [{ type: 'dumbbells', grip: 'along' }],
    // The right leg: in front with a bent knee, standing, behind with the knee low, swinging through
    start: { lean: 6, arm: { upper: [2, 20], fore: [6, 0] }, leg: { thigh: [84, 0], shin: [4, 180], toes: 0 } },
    via: [{ lean: 4, leg: { thigh: [2, 0], shin: [4, 180], toes: 0 } }, { lean: 6, leg: { thigh: [6, 180], shin: [84, 180], toes: 66 } }],
    end: { lean: 4, leg: { thigh: [44, 0], shin: [34, 180], toes: 20 } },
  },
  sumo_deadlift: {
    view: [44, 16], body: 'standing', picture: 0, gear: [{ type: 'barbell' }],
    start: { lean: 44, head: -20, arm: { hand: [2, -61, -4], elbow: 'back out' }, leg: { bend: 92, stance: 44, knees: 48, out: 40 } },
    end: { lean: 0, head: 0, arm: { hand: [11, -60, -4], elbow: 'back out' }, leg: { bend: 2, stance: 44, knees: 48, out: 40 } },
  },
};
