import type { MuscleGroup } from '../body.js';
import type { Illustration } from '../spec.js';
import { ARMS } from './arms.js';
import { BACK } from './back.js';
import { CARDIO } from './cardio.js';
import { CORE } from './core.js';
import { LEGS } from './legs.js';
import { NAMES } from './names.js';
import { PRESS } from './press.js';
import { SHOULDERS } from './shoulders.js';

const list = (names: string) => (names ? (names.split(' ') as MuscleGroup[]) : []);

/** Ready-made illustrations, by id. */
export const LIBRARY: Readonly<Record<string, Illustration>> = Object.fromEntries(
  Object.entries({ ...PRESS, ...SHOULDERS, ...BACK, ...LEGS, ...ARMS, ...CORE, ...CARDIO }).map(([id, illustration]) => {
    const [title, primary, secondary] = NAMES[id];
    return [id, { title, muscles: { primary: list(primary), secondary: list(secondary) }, ...illustration }];
  }),
);
