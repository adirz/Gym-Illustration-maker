import { BONES, HIP, SHOULDER } from './body.js';
import { LIBRARY } from './library/index.js';
import { BODIES, GEAR, HAND_PLACES, POINTS, VIEWS, type GearType } from './spec.js';

/** The instructions for whoever writes a description. Lists come from the same tables that check it. */

const cm = (units: number) => Math.round(units * 2.5);
const short = (value: unknown) => JSON.stringify(value);
const lines = (entries: readonly (readonly [string, string])[]) => entries.map(([name, text]) => `- ${name}: ${text}`).join('\n');

function gearLine(type: GearType): string {
  const { about, fields } = GEAR[type] as { about: string; fields: Record<string, { kind: string; words?: readonly string[]; min?: number; max?: number; about?: string; needed?: boolean }> };
  const options = Object.entries(fields).map(([name, f]) => {
    const values = f.kind === 'word' ? f.words!.join(' | ') : f.kind === 'number' ? `${f.min}..${f.max}` : f.kind === 'yes' ? 'true' : '[forward, up, right]';
    return `${name}${f.needed ? ' (required)' : ''}: ${values}${f.about ? ` (${f.about})` : ''}`;
  });
  return `- ${type}: ${about}${options.length ? `. ${options.join('; ')}` : ''}`;
}

/** Examples that together show every way of writing a movement. */
const EXAMPLES = ['db_lat_raise', 'bb_back_squat', 'mach_chest_press_plate', 'lat_pulldown', 'reverse_lunge', 'cable_kickback', 'push_up', 'seated_leg_curl'];
export const example = (id: string): string => {
  const { muscles: _, ...illustration } = LIBRARY[id];
  return `${id}\n${short(illustration)}`;
};

export function guide(near: readonly string[] = []): string {
  const known = near.filter((id) => LIBRARY[id]);
  const examples = [...new Set([...known, ...EXAMPLES])].slice(0, Math.max(EXAMPLES.length, known.length + 3));
  return `# Drawing a gym exercise

You describe one repetition as JSON. The program draws the lifter and the equipment in 3D from it, fits the machine to the body, moves everything between the positions and adds an arrow. Somebody who has never seen the exercise must be able to copy the movement and find the machine in a gym. Accuracy of posture, grip, joint angles and equipment matters most.

## Measures
Centimetres for a lifter of 180 cm, and degrees. Points are [forward, up, out]: forward is where the lifter faces when standing (when lying on the back, the head points backwards and the feet forwards), out is away from the middle of the body on that side; a negative "out" crosses the middle.
Upper arm ${cm(BONES.upperArm)}, forearm to grip ${cm(BONES.forearm)}, thigh ${cm(BONES.thigh)}, shin to ankle ${cm(BONES.shin)}, hips to shoulder line ${cm(BONES.torso)}, shoulders to middle of the head ${cm(BONES.neck)}. Each shoulder is ${cm(SHOULDER)} out from the middle, each hip ${cm(HIP)}. An arm therefore reaches ${cm(BONES.upperArm + BONES.forearm)} and a leg ${cm(BONES.thigh + BONES.shin)}.

## Fields
- title: name of the exercise
- like: id of a library illustration to start from. Everything you leave out stays the same; start and end change key by key, an arm, a leg or "gear" is replaced as a whole. Use it whenever the exercise is a variation.
- body (required): what stays in place
${lines(Object.entries(BODIES)).replace(/^/gm, '  ')}
- hipHeight: height of the hips in cm, for seated, lying, face_down, floor and carried
- start (required): the position with the muscle stretched. end: the finished effort. What "end" leaves out stays as at the start.
- stays: left or right, only for a standing lifter whose feet change places: the foot that keeps standing. Default left, so describe steps, lunges, kicks and one-leg stands with the right leg working and the left leg standing. For a step-up the right foot is on the box and stays: "right". Never compute where the hips go: give both legs from the hips, and the standing foot puts the body in its place.
- via: list of positions between start and end, only when the path is not direct (a bar around the face, the feet of a stride)
- loop: {"ms": 1200, "alternate": true} for movements that go round, such as walking. The positions start, via, end are then spread over one round, and with alternate the left side does the same half a round later, so give only the right side. With body standing the lower foot is always on the floor.
- view: ${Object.keys(VIEWS).join(', ')} or [yaw, pitch] (yaw 0 shows the right side, 90 the face, -90 the back). Choose the side from which the working joint and the machine are easy to see: presses, curls and squats from the front-right, rows and pulldowns from the back-right, raises to the side from the front.
- picture: 0 or 1, the position for the small picture (0 for squats and deadlifts, otherwise 1)
- arrow: ${POINTS.join(', ')} or none. Chosen by itself when left out.
- gear: list of equipment

## A position
- lean: torso, 0 upright, 45 bent forwards, 90 face down, -90 on the back. head: extra tilt of the head forwards. round: rounded back 0..4. twist: shoulders turned to the right. roll: body rolled onto its left side. shift: [forward, up] moves the whole body.
- arm, leg: the right side; the left mirrors it. leftArm, leftLeg: only when the left side does something else.
- arm as angles: {"upper": [raise, toward], "fore": [raise, toward]}. raise 0 hangs down, 90 is level, 180 points up. toward 0 is forwards, 90 out to the side, 180 backwards, negative crosses the body. Both are directions in the room, not relative to the torso. The hands then follow an arc: use it for curls, raises, flies and extensions. Hanging arm: {"upper": [4, 20], "fore": [10, 0]}. Curled: {"upper": [12, 0], "fore": [150, 0]}. Raised to the side: {"upper": [88, 78], "fore": [90, 62]}.
- arm as a point: {"hand": [forward, up, out], "elbow": "down out"}. The point is measured from the shoulder joint of that arm, so "up" is negative for everything below the shoulders: hanging down [6, -61, 0], bar at the hips [12, -59, 0], at the belly [24, -40, 0], at the chest [18, -12, 0], at the chin [18, 8, -6], overhead [0, 60, 0]. Lying on the back, the bar on the chest is [13, 20, 17] and over the chest [2, 59, 17]. elbow is the direction it points: words out of forward, back, up, down, out, in, or three numbers. The hands then move in a straight line: use it for presses, rows and pulldowns. A bar needs the same "out" at both ends.
- hand can also be a place: ${HAND_PLACES.join(', ')}. on_frame holds the cable tower in front, with_right_hand (left arm only) puts both hands on one handle
- leg while standing: {"bend": knee angle (0 straight, 120 deep squat), "stance": cm from the middle to each foot, "knees": degrees the knees point out, "out": toes turned out}. The hips find the place where the lifter is in balance. Add "tilt" only when something else holds the lifter: the angle of the leg line, negative puts the feet in front of the hips.
- leg as angles: {"thigh": [raise, toward], "shin": [raise, toward]}, the same way as an arm. Sitting: {"thigh": [88, 0], "shin": [2, 0]}. Kneeling: {"thigh": [0, 180], "shin": [90, 180]}.
- leg as a point: {"foot": [forward, up, out], "knee": "forward up"}, the ankle measured from the hip joint of that leg: standing [0, -87, 0], sitting [46, -47, 5], stretched out in front [86, -8, 0]
- toes: degrees the toes point down, negative up. In the air the foot follows the shin when left out.
- With seated, lying and floor bodies the feet stay where they are unless "end" gives another leg.

## Equipment
It is fitted to the hands, feet, back or hips by itself, so the body decides where it stands. List every piece the lifter uses, and nothing else.
${(Object.keys(GEAR) as GearType[]).map(gearLine).join('\n')}
A machine without an entry here is built from the nearest one, or from several "part" pieces.

## How to get it right
1. Think of the real exercise first: which joints move, which stay still, where the hands and feet are, how wide the grip is, which way the machine turns.
2. Look for the nearest library illustration and use "like" if only details differ.
3. Joints that do not work in this exercise keep the same angle at start and end.
4. Check with the measures that hands and feet are within reach. Hands stay 12 cm or more from the middle of the head, and a bar passes in front of the body.
5. Show the full range of motion, not a small part of it.

## Library
${Object.entries(LIBRARY).map(([id, { title }]) => `${id} (${title})`).join(', ')}

## Examples
${examples.map(example).join('\n\n')}
`;
}
