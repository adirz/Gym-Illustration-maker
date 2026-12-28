export { MUSCLES, muscleHeat, type Heat, type MuscleGroup, type Muscles } from './body.js';
export { build, type Built } from './build.js';
export { paintSketch } from './canvas.js';
export { check } from './check.js';
export { closest, type Match } from './closest.js';
export { guide } from './guide.js';
export { ANSWER, buildQuestion, illustrate, readTurn, type Attempt, type Options, type Picture, type Question, type Request, type Review, type Turn } from './illustrate.js';
export { measure } from './measure.js';
export { LIBRARY } from './library/index.js';
export { Sketcher, positionAt, repLength, type Frame, type Move } from './sketcher.js';
export { INK, type Paint } from './solids.js';
export { BODIES, GEAR, SpecError, VIEWS, readIllustration, shapeProblems, type Body, type Gear, type Illustration, type PoseSpec } from './spec.js';
export { toAnimatedSvg, toSvg } from './svg.js';

import { muscleHeat, type Muscles } from './body.js';
import { build } from './build.js';
import { Sketcher } from './sketcher.js';
import type { Illustration } from './spec.js';

/** Everything needed to draw an illustration: `still()`, `frame(t)` and `box`. */
export function sketch(illustration: Illustration, muscles: Muscles = illustration.muscles ?? { primary: [] }): Sketcher {
  return new Sketcher(build(illustration).move, muscleHeat(muscles));
}
