import type { Muscles } from './body.js';

/**
 * The description of an illustration. It is plain JSON, so that a person, a program or an AI can
 * write it. Lengths are in centimetres of a 180 cm lifter, angles in degrees.
 *
 * Points are `[forward, up, out]`: forwards is where the lifter faces when standing, and out is
 * away from the middle of the body on either side. When lying on the back the head points backwards.
 */
export type Point = readonly [forward: number, up: number, out: number];
/** Direction of a limb. raise: 0 down, 90 level, 180 up. toward: 0 forwards, 90 out to the side, 180 backwards. */
export type Aim = readonly [raise: number, toward: number];
/** "down", "back out", … or a point that gives the direction. */
export type Direction = string | Point;
export const HAND_PLACES = ['beside_head', 'on_hips', 'on_chest', 'crossed_on_chest', 'on_thighs', 'seat_handles', 'at_sides', 'on_frame', 'with_right_hand'] as const;
export type HandPlace = (typeof HAND_PLACES)[number];

export type ArmSpec =
  | { upper: Aim; fore: Aim }
  | { hand: Point | HandPlace; elbow?: Direction };
interface FootDetail {
  /** Toes pointing down (+) or up (-). */
  toes?: number;
  /** Toes turned out. */
  out?: number;
}
export type LegSpec = FootDetail &
  (
    | { thigh: Aim; shin: Aim }
    | { foot: Point; knee?: Direction }
    /** Standing: how far the knee bends. The hips find their own place so that the lifter keeps balance. */
    | { bend: number; tilt?: number; stance?: number; knees?: number }
  );

export interface PoseSpec {
  /** Torso: 0 upright, 90 face down, -90 lying on the back. */
  lean?: number;
  /** Extra tilt of the head, forwards. */
  head?: number;
  /** Rounded back, 0 to 4. */
  round?: number;
  /** Shoulders turned against the hips, right shoulder backwards. */
  twist?: number;
  /** Whole body rolled onto its left side. */
  roll?: number;
  /** Moves the body: centimetres forwards and up. */
  shift?: readonly [forward: number, up: number];
  arm?: ArmSpec;
  leg?: LegSpec;
  /** Only when the left side does something else. */
  leftArm?: ArmSpec;
  leftLeg?: LegSpec;
}

export const BODIES = {
  standing: 'the feet stay on the floor; when only one can stay it is the left one, so the right leg steps, lunges or kicks (see "stays")',
  seated: 'the hips stay on a seat 55 cm high, feet on the floor',
  lying: 'on the back on a bench, feet on the floor; use lean -90 for flat, about -58 for incline, -105 for decline',
  face_down: 'face down on a bench, the hips stay put',
  floor: 'sitting or lying on the floor, the hips stay put',
  kneeling: 'the knees stay on the floor',
  hanging: 'the hands stay on a bar or on dip bars and the body moves',
  plank: 'elbows and feet stay on the floor',
  hands_and_feet: 'hands and feet stay on the floor, as in a push-up; without a leg the body is straight and its angle follows from the arms',
  under_bar: 'face up under a low bar or straps, the hands stay on it and the heels on the floor, as in an inverted row; the straight body follows from the arms',
  on_shoulders: 'the upper back stays on a bench and the feet on the floor, as in a hip thrust',
  side_lying: 'left elbow and feet stay on the floor',
  carried: 'the hips stay at hipHeight and everything else is free, for walking and machines',
} as const;
export type Body = keyof typeof BODIES;

export const VIEWS = {
  'front-right': [40, 15], right: [10, 14], 'back-right': [-38, 17], front: [62, 15], back: [-62, 14],
} as const;
export type ViewName = keyof typeof VIEWS;

type Field =
  | { kind: 'word'; words: readonly string[]; about?: string; needed?: boolean }
  | { kind: 'number'; min: number; max: number; about?: string; needed?: boolean }
  | { kind: 'yes'; about?: string; needed?: boolean }
  | { kind: 'point'; about?: string; needed?: boolean };
const word = <const W extends readonly string[]>(words: W, about?: string) => ({ kind: 'word' as const, words, about });
const number = (min: number, max: number, about?: string) => ({ kind: 'number' as const, min, max, about });
const yes = (about?: string) => ({ kind: 'yes' as const, about });
const point = (about?: string) => ({ kind: 'point' as const, about });
const needed = <F extends Field>(field: F): F & { needed: true } => ({ ...field, needed: true });

const WEIGHT = word(['stack', 'plates'], 'what loads it: a weight stack (default) or plates');
const GRIP = word(['across', 'along', 'square'], 'the handle: across the body (default), pointing forwards (palms face each other), or square to the forearm (hammer grip)');
const PULL_FROM = word(['front', 'behind', 'right', 'left', 'both_sides', 'above'], 'where it pulls from');
const HEIGHT = number(0, 230, 'height of the pulley or anchor in cm: 18 low, 115 middle, 205 high');

/** Everything that can stand in the gym. This table checks a description and writes the guide. */
export const GEAR = {
  // held or carried
  barbell: { about: 'straight bar with plates', fields: { on: word(['hands', 'back', 'front', 'hips', 'elbows'], 'where it rests, default hands; front = front squat, elbows = Zercher'), plates: word(['big', 'small']), rack: yes('two uprights that hold the bar') } },
  ez_bar: { about: 'short cambered curl bar', fields: {} },
  trap_bar: { about: 'six-sided bar around the lifter', fields: {} },
  dumbbells: { about: 'one in each hand', fields: { grip: GRIP, size: number(0.6, 1.6) } },
  dumbbell: { about: 'a single one', fields: { hold: word(['right_hand', 'both_hands']), grip: GRIP, upright: yes('held on end') } },
  kettlebells: { about: 'one in each hand', fields: {} },
  kettlebell: { about: 'a single one', fields: { hold: word(['right_hand', 'both_hands']) } },
  plate: { about: 'a weight plate held against the chest or between the hands', fields: {} },
  ball: { about: 'a ball', fields: { under: word(['hands', 'hips', 'back', 'feet'], 'held in the hands, or a big ball under a part of the body'), radius: number(8, 40) } },
  ab_wheel: { about: 'wheel rolled on the floor by both hands', fields: {} },
  smith: { about: 'Smith machine: a bar on two upright rails', fields: { on: word(['hands', 'back']) } },
  landmine: { about: 'bar with one end on the floor and plates near the hands, as in a T-bar row or landmine press', fields: { pivot: word(['front', 'behind'], 'side of the fixed end'), hold: word(['both_hands', 'right_hand']) } },
  belt: { about: 'belt around the hips with a load hanging between the legs', fields: { load: word(['plate', 'kettlebell', 'lever'], 'lever = belt squat machine') } },
  jump_rope: { about: 'skipping rope', fields: {} },
  push_sled: { about: 'sled pushed over the floor by its two posts', fields: {} },
  // to lie, sit, stand or hang on
  bench: { about: 'bench under a lying body; it follows the lean: flat, incline or decline', fields: {} },
  bench_across: { about: 'flat bench standing sideways', fields: { under: needed(word(['shoulders', 'left_foot', 'hands', 'feet'])) } },
  flat_bench: { about: 'flat bench along the body, under a hand and a knee', fields: {} },
  seat: { about: 'seat with a backrest', fields: { back: number(0, 80, 'length of the backrest in cm, 0 for none'), front: number(10, 40) } },
  long_seat: { about: 'low long seat with foot plates, as in a cable row', fields: {} },
  chest_pad: { about: 'pad the chest leans on', fields: {} },
  preacher_pad: { about: 'sloping pad under the upper arms', fields: {} },
  thigh_pad: { about: 'roller that holds the thighs down, as in a pulldown', fields: {} },
  mat: { about: 'exercise mat', fields: {} },
  step: { about: 'block under the balls of the feet, for calf raises', fields: {} },
  box: { about: 'box or step under the right foot, for step-ups; under both feet with hands_and_feet', fields: { height: needed(number(10, 90)) } },
  platform: { about: 'tilted foot plate of a machine', fields: { height: number(2, 60), tilt: number(-20, 50) } },
  pullup_bar: { about: 'bar on two posts to hang from', fields: { height: number(60, 260, 'default 225, or 95 with body under_bar'), width: number(50, 70, 'distance of the posts from the middle') } },
  dip_bars: { about: 'two parallel bars', fields: {} },
  captains_chair: { about: 'back pad with arm pads, the legs hang free', fields: {} },
  back_extension_bench: { about: '45 degree bench with a hip pad and foot rollers', fields: {} },
  ankle_lock: { about: 'roller that holds the ankles on the floor, as in a Nordic curl', fields: {} },
  side_rails: { about: 'rails at both sides to hold on to', fields: {} },
  wall: { about: 'a wall', fields: { side: word(['front', 'behind']) } },
  // pulling
  cable: { about: 'cable tower with a weight stack', fields: { from: needed(PULL_FROM), height: HEIGHT, handle: word(['handle', 'bar', 'wide_bar', 'rope', 'v_handle', 'ankle_cuff'], 'handle = one in each hand, from two towers; with a leftArm that does something else, one tower and one handle'), distance: number(40, 160, 'cm from the lifter') } },
  band: { about: 'elastic band', fields: { from: needed(word(['front', 'behind', 'right', 'left', 'both_sides', 'above', 'under_feet', 'between_hands'], 'where it pulls from')), height: HEIGHT } },
  straps: { about: 'suspension straps from above', fields: {} },
  // machines
  lever: {
    about: 'machine with an arm that turns around a pivot',
    fields: {
      moves: needed(word(
        ['hands', 'shoulders', 'back', 'shins_front', 'shins_back', 'thighs_out', 'thighs_in', 'elbows', 'arms_together', 'chest', 'forearms', 'knees', 'hips', 'foot'],
        'the part of the body that moves it: hands = press, row or pulldown machine; shoulders = pads on the shoulders; back = pendulum squat; shins_front = leg extension; shins_back = leg curl; thighs_out / thighs_in = abduction / adduction; elbows = lateral raise machine; arms_together = pec deck and its reverse; chest = crunch machine; forearms = curl machine; knees = seated calf raise; hips = hip thrust machine; foot = glute kickback machine, pushed back by the right foot',
      )),
      pivot: word(['above', 'below', 'behind', 'front'], 'side on which the arm turns'), length: number(30, 160, 'length of the arm in cm'), weight: WEIGHT,
      grip: word(['across', 'along', 'upright']), stack: word(['behind', 'front']),
    },
  },
  sled: { about: 'carriage on rails: under the feet (leg press) or behind the back (hack squat)', fields: { moves: needed(word(['feet', 'back'])), angle: number(0, 90, 'slope of the rails; feet follow the legs by themselves'), weight: WEIGHT } },
  assist: { about: 'knee pad with a counterweight, as in an assisted pull-up', fields: {} },
  // cardio, each with its own movement
  treadmill: { about: 'treadmill', fields: { incline: number(0, 20) } },
  bike: { about: 'stationary bike; it moves the legs', fields: {} },
  air_bike: { about: 'fan bike with moving handles; it moves arms and legs', fields: {} },
  elliptical: { about: 'cross-trainer; it moves arms and legs', fields: {} },
  rower: { about: 'rowing machine', fields: {} },
  stair_climber: { about: 'moving stairs; it moves the legs', fields: {} },
  // anything else
  part: {
    about: 'one extra piece for a machine that has no entry here',
    fields: {
      shape: needed(word(['beam', 'tube', 'pad', 'box', 'disc'])), from: needed(point('from the hips on the floor below them: forward, up from the floor, right')), to: needed(point()),
      thick: number(1, 60), wide: number(1, 90), color: word(['frame', 'pad', 'load', 'cable']), follows: word(['hands', 'feet', 'hips', 'chest'], 'moves along with this part; from and to are then measured from it'),
      both: yes('mirror it on the left'),
    },
  },
} as const satisfies Record<string, { about: string; fields: Record<string, Field> }>;

export type GearType = keyof typeof GEAR;
type ValueOf<F> = F extends { kind: 'word'; words: readonly (infer W)[] } ? W : F extends { kind: 'number' } ? number : F extends { kind: 'yes' } ? boolean : Point;
type FieldsOf<T extends GearType> = (typeof GEAR)[T]['fields'];
type NeededKeys<F> = { [K in keyof F]: F[K] extends { needed: true } ? K : never }[keyof F];
export type GearOf<T extends GearType> = { type: T } & { [K in NeededKeys<FieldsOf<T>>]: ValueOf<FieldsOf<T>[K]> } & {
  [K in Exclude<keyof FieldsOf<T>, NeededKeys<FieldsOf<T>>>]?: ValueOf<FieldsOf<T>[K]>;
};
export type Gear = { [T in GearType]: GearOf<T> }[GearType];

export const POINTS = ['hands', 'elbows', 'feet', 'knees', 'hips', 'chest', 'head'] as const;

export interface Illustration {
  title?: string;
  /** Start from an illustration of the library; only what is written here changes. */
  like?: string;
  /** Used to colour the body when the caller gives no muscles of its own. */
  muscles?: Muscles;
  view?: ViewName | readonly [yaw: number, pitch: number];
  body: Body;
  /** Height of the hips above the floor, for bodies whose hips stay put. */
  hipHeight?: number;
  /** The rep: `start` with the muscle stretched, `end` after the effort. Whatever `end` leaves out stays as it was. */
  start: PoseSpec;
  end?: PoseSpec;
  /** Positions on the way from start to end, when it is not a direct path. */
  via?: PoseSpec[];
  /** Standing: the foot that stays when the other one moves. */
  stays?: 'left' | 'right';
  /** Movements that go round. `alternate`: the left side does the same half a round later. */
  loop?: { ms: number; alternate?: boolean };
  /** Position that shows the exercise best, for the small picture. 0 is the start, 1 the end. */
  picture?: number;
  /** Part of the body whose path the arrow shows. Chosen automatically when left out; "none" for no arrow. */
  arrow?: (typeof POINTS)[number] | 'none';
  gear?: Gear[];
}

// ---------------------------------------------------------------- reading

export class SpecError extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join('\n'));
  }
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const COMPASS: Record<string, Point> = { forward: [1, 0, 0], back: [-1, 0, 0], up: [0, 1, 0], down: [0, -1, 0], out: [0, 0, 1], in: [0, 0, -1] };

/** "down out" becomes a direction. Null when a word is unknown. */
export function direction(value: Direction): Point | null {
  if (typeof value !== 'string') return value;
  const parts = value.toLowerCase().split(/[\s,+_-]+/).filter(Boolean).map((w) => COMPASS[w.replace(/wards?$/, '').replace('front', 'forward').replace('outside', 'out').replace(/^for$/, 'forward')]);
  if (!parts.length || parts.some((p) => !p)) return null;
  return parts.reduce((a, b) => [a[0] + b![0], a[1] + b![1], a[2] + b![2]] as const, [0, 0, 0] as Point)!;
}

/** Lists everything in a value that is not a valid description, in words that say how to correct it. */
export function shapeProblems(value: unknown): string[] {
  const out: string[] = [];
  if (!isObject(value)) return ['The illustration must be a JSON object.'];
  const say = (path: string, text: string) => out.push(`${path}: ${text}`);
  const num = (path: string, v: unknown, min: number, max: number) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) say(path, 'must be a number.');
    else if (v < min || v > max) say(path, `${v} is outside ${min} to ${max}.`);
  };
  const oneOf = (path: string, v: unknown, words: readonly string[]) => {
    if (!words.includes(v as string)) say(path, `"${String(v)}" is not one of ${words.join(', ')}.`);
  };
  const numbers = (path: string, v: unknown, count: number, min: number, max: number) => {
    if (!Array.isArray(v) || v.length !== count) say(path, `must be a list of ${count} numbers.`);
    else v.forEach((n, i) => num(`${path}[${i}]`, n, min, max));
  };
  const known = (path: string, v: Json, keys: readonly string[]) => {
    for (const key of Object.keys(v)) if (!keys.includes(key)) say(path ? `${path}.${key}` : key, `is unknown here. Known: ${keys.join(', ')}.`);
  };
  const towards = (path: string, v: unknown) => {
    if (typeof v === 'string' ? !direction(v) : !(Array.isArray(v) && v.length === 3)) say(path, 'must be words such as "down out" (forward, back, up, down, out, in) or three numbers.');
  };
  const limb = (path: string, v: unknown, parts: readonly [string, string], end: 'hand' | 'foot', bends: string) => {
    if (!isObject(v)) return say(path, 'must be an object.');
    const angled = parts[0] in v || parts[1] in v;
    const detail = end === 'foot' ? ['toes', 'out'] : [];
    if (end === 'foot' && 'bend' in v) {
      known(path, v, ['bend', 'tilt', 'stance', 'knees', ...detail]);
      num(`${path}.bend`, v.bend, 0, 150);
      if ('tilt' in v) num(`${path}.tilt`, v.tilt, -80, 80);
      if ('stance' in v) num(`${path}.stance`, v.stance, 0, 60);
      if ('knees' in v) num(`${path}.knees`, v.knees, -30, 70);
    } else if (angled) {
      known(path, v, [...parts, ...detail]);
      for (const p of parts) numbers(`${path}.${p}`, v[p], 2, -360, 360);
    } else if (end in v) {
      known(path, v, [end, bends, ...detail]);
      if (end === 'hand' && typeof v[end] === 'string') oneOf(`${path}.${end}`, v[end], HAND_PLACES);
      else numbers(`${path}.${end}`, v[end], 3, -100, 100);
      if (bends in v) towards(`${path}.${bends}`, v[bends]);
    } else say(path, `needs ${parts.join(' and ')}, or ${end}${end === 'foot' ? ', or bend' : ''}.`);
    for (const d of detail) if (d in v) num(`${path}.${d}`, v[d], -270, 270);
  };
  const pose = (path: string, v: unknown) => {
    if (!isObject(v)) return say(path, 'must be an object.');
    known(path, v, ['lean', 'head', 'round', 'twist', 'roll', 'shift', 'arm', 'leg', 'leftArm', 'leftLeg']);
    const limits = { lean: [-130, 135], head: [-60, 60], round: [-2, 5], twist: [-60, 60], roll: [-90, 90] } as const;
    for (const [key, [min, max]] of Object.entries(limits)) if (key in v) num(`${path}.${key}`, v[key], min, max);
    if ('shift' in v) numbers(`${path}.shift`, v.shift, 2, -120, 120);
    for (const key of ['arm', 'leftArm']) if (key in v) limb(`${path}.${key}`, v[key], ['upper', 'fore'], 'hand', 'elbow');
    for (const key of ['leg', 'leftLeg']) if (key in v) limb(`${path}.${key}`, v[key], ['thigh', 'shin'], 'foot', 'knee');
  };

  known('', value, ['title', 'like', 'muscles', 'view', 'body', 'hipHeight', 'stays', 'start', 'end', 'via', 'loop', 'picture', 'arrow', 'gear']);
  if (Array.isArray(value.view)) numbers('view', value.view, 2, -180, 180);
  else if ('view' in value) oneOf('view', value.view, Object.keys(VIEWS));
  oneOf('body', value.body, Object.keys(BODIES));
  if ('hipHeight' in value) num('hipHeight', value.hipHeight, 0, 200);
  if ('stays' in value) oneOf('stays', value.stays, ['left', 'right']);
  if ('picture' in value) num('picture', value.picture, 0, 1);
  if ('arrow' in value) oneOf('arrow', value.arrow, [...POINTS, 'none']);
  pose('start', value.start);
  if ('end' in value) pose('end', value.end);
  if ('via' in value) {
    if (Array.isArray(value.via)) value.via.forEach((v, i) => pose(`via[${i}]`, v));
    else say('via', 'must be a list of positions.');
  }
  if ('loop' in value) {
    if (!isObject(value.loop)) say('loop', 'must be an object such as {"ms": 1200, "alternate": true}.');
    else {
      known('loop', value.loop, ['ms', 'alternate']);
      num('loop.ms', value.loop.ms, 200, 10_000);
    }
  }
  if ('gear' in value) {
    if (!Array.isArray(value.gear)) say('gear', 'must be a list.');
    else value.gear.forEach((item, i) => {
      const path = `gear[${i}]`;
      if (!isObject(item) || !(String(item.type) in GEAR)) return say(path, `needs a type out of ${Object.keys(GEAR).join(', ')}.`);
      const fields: Record<string, Field> = GEAR[item.type as GearType].fields;
      known(path, item, ['type', ...Object.keys(fields)]);
      for (const [name, field] of Object.entries(fields)) {
        const v = item[name];
        if (v === undefined) {
          if (field.needed) say(`${path}.${name}`, `is missing for "${item.type}"${field.kind === 'word' ? `: ${field.words.join(', ')}` : ''}.`);
        } else if (field.kind === 'word') oneOf(`${path}.${name}`, v, field.words);
        else if (field.kind === 'number') num(`${path}.${name}`, v, field.min, field.max);
        else if (field.kind === 'point') numbers(`${path}.${name}`, v, 3, -250, 250);
        else if (typeof v !== 'boolean') say(`${path}.${name}`, 'must be true or false.');
      }
    });
  }
  return out;
}

/** Puts changes over a description. Limbs and gear are replaced as a whole, positions key by key. */
export function overlay(base: Illustration, changes: Partial<Illustration>): Illustration {
  const { like: _, start, end, ...rest } = changes;
  return { ...base, ...rest, start: { ...base.start, ...start }, end: { ...base.end, ...end } };
}

/** Reads a description from JSON text or a value. `find` looks up the illustration named by `like`. */
export function readIllustration(input: unknown, find: (id: string) => Illustration | undefined): Illustration {
  let value = input;
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input);
    } catch (err) {
      throw new SpecError([`Not valid JSON: ${err instanceof Error ? err.message : String(err)}`]);
    }
  }
  if (!isObject(value)) throw new SpecError(['The illustration must be a JSON object.']);
  if (value.like !== undefined) {
    const base = find(String(value.like));
    if (!base) throw new SpecError([`like: there is no illustration called "${String(value.like)}".`]);
    for (const key of ['start', 'end']) if (value[key] !== undefined && !isObject(value[key])) throw new SpecError([`${key}: must be an object.`]);
    value = overlay(base, value as Partial<Illustration>);
  }
  const problems = shapeProblems(value);
  if (problems.length) throw new SpecError(problems);
  return value as unknown as Illustration;
}
