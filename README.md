# Gym-illustration-maker

Turns a short description of an exercise into a moving vector illustration: the lifter, the machine and the load, with the working muscles coloured in.

![Eight exercises, each shown performing one repetition](docs/examples.gif)

You say how the body is placed at the start and at the end of a repetition and which equipment is used. The program does the rest: it solves the joints, builds the machine to fit the body, moves everything, picks the arrow and checks for mistakes such as a bar passing through the head. The description is small enough for an AI to write, and the tool includes the loop that lets one do so and correct itself.

- 134 exercises are included.
- No dependencies. It runs in the browser and in Node 18 or newer.
- Green = main muscles, blue = helping muscles, amber = the load.

## Install

```sh
npm install github:adirz/Gym-illustration-maker
```

## A description

```json
{
  "title": "Wide-Grip Lat Pulldown",
  "body": "seated",
  "view": "back-right",
  "gear": [
    { "type": "seat", "back": 0 },
    { "type": "thigh_pad" },
    { "type": "cable", "from": "above", "handle": "wide_bar" }
  ],
  "start": { "lean": 2, "arm": { "hand": [13, 51, 27], "elbow": "down out" } },
  "end": { "lean": -16, "arm": { "hand": [24, 1, 27], "elbow": "down out" } }
}
```

Measures are centimetres and degrees. `hand` is `[forward, up, out]` from the shoulder. A variation of an exercise in the library only needs what differs:

```json
{ "like": "lat_pulldown", "title": "Pulldown to the Side", "view": "back" }
```

`npx gym-illustration-maker guide` prints every field, body position and piece of equipment, with examples.

## Command line

```sh
npx gym-illustration-maker list                              # the library
npx gym-illustration-maker show lat_pulldown                 # its description
npx gym-illustration-maker check my.json                     # mistakes, and the pose in numbers
npx gym-illustration-maker render my.json -o my.png          # start, halfway, end
npx gym-illustration-maker render my.json -o my.svg          # moves by itself in a browser
npx gym-illustration-maker draw "Arnold Press" -o arnold.json
```

`draw` asks an AI. By default it runs `claude -p`; `--ask "<command>"` uses any other command that reads a question and prints the answer.

## In a program

```ts
import { LIBRARY, check, closest, paintSketch, readIllustration, sketch, toAnimatedSvg } from 'gym-illustration-maker';

const drawing = sketch(LIBRARY.lat_pulldown);
paintSketch(canvas.getContext('2d'), drawing.still(), drawing.box);     // summary with an arrow
paintSketch(canvas.getContext('2d'), drawing.frame(0.5), drawing.box);  // halfway through the effort
const svg = toAnimatedSvg(drawing);

const mine = readIllustration(json, (id) => LIBRARY[id]);  // throws SpecError with a list of problems
check(mine);                                               // [] when nothing is wrong
closest('Chin-Up');                                        // [{ id: 'pullup', score: 0.86 }, ...]
```

`sketch(illustration, { primary: ['lats'], secondary: ['biceps'] })` colours other muscles.

## Letting an AI draw

```ts
import { illustrate } from 'gym-illustration-maker';

const { illustration, problems } = await illustrate(
  { name: 'Arnold Press', muscles: { primary: ['front_delts'] } },
  async ({ system, text, images, schema }) => askYourModel({ system, text, images, schema }),
  { render: (drawing, t) => ({ mediaType: 'image/png', base64: pictureOf(drawing, t) }) },
);
```

1. The AI gets the guide and the closest library illustrations, and writes a description.
2. The program checks it, measures the joints and draws the start, the middle and the end.
3. The AI gets the mistakes, the numbers and the pictures, and corrects itself. After three rounds it stops, or after five when mistakes remain.

A request can also hold `details`, a `photo` of the machine, or a `previous` illustration with a `note` on what to change. In Node, `render` can use `toPng` from `gym-illustration-maker/png`.

When a server holds the AI account, send it the second argument of `ask` (`{ request, last }`). There, `readTurn` checks it and `buildQuestion(turn.request, turn.last)` writes the same question.

The checks find impossible positions, not every wrong one, so look at the result before relying on it.

### For AI agents

To add an exercise to a project that uses this tool: run `guide`, write the JSON, run `check` until it reports no problems, `render` it to a PNG and look at the picture. Correct it until somebody who does not know the exercise could copy it.

## Development

```sh
npm install
npm test
npm run build
```

`src/spec.ts` defines the description, `src/rig.ts` turns it into joints, `src/body.ts` and `src/gear.ts` build the lifter and the equipment, `src/library/` holds the included exercises.
