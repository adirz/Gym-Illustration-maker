import type { Muscles } from './body.js';
import { LIBRARY } from './library/index.js';

/** Finds the library illustrations that are most like an exercise, by the words in its name and its muscles. */

const SAME: Record<string, string> = {
  db: 'dumbbell', dumbell: 'dumbbell', bb: 'barbell', kb: 'kettlebell', bw: 'bodyweight', ez: 'ezbar', rdl: 'romanian deadlift', sldl: 'romanian deadlift', ohp: 'overhead press',
  shoulder: 'overhead', military: 'overhead', tricep: 'triceps', bicep: 'biceps', flye: 'fly', flies: 'fly', pushup: 'push up', pullup: 'pull up', chinup: 'pull up', chin: 'pull', situp: 'sit up',
  pressup: 'push up', raises: 'raise', sl: 'single leg', sa: 'single arm', one: 'single', unilateral: 'single', selectorized: 'pin', tbar: 't bar', skull: 'skullcrusher', crusher: '',
  hyperextension: 'back extension', abductor: 'abduction', adductor: 'adduction', deltoid: 'delt', hamstring: 'leg', cycling: 'bike', running: 'treadmill', run: 'treadmill', rower: 'rowing', stairs: 'stair', farmer: 'carry', suitcase: 'carry',
};
const SKIP = new Set(['the', 'a', 'with', 'on', 'of', 'to', 'for', 'and', 'or', 'in', 'at']);
/** What the load is matters less than the movement. */
const EQUIPMENT = new Set(['machine', 'pin', 'plate', 'loaded', 'dumbbell', 'barbell', 'cable', 'kettlebell', 'smith', 'ezbar', 'bar', 'band', 'bodyweight', 'weighted', 'rope', 'standing', 'seated', 'single', 'arm']);

function words(name: string): Set<string> {
  const parts = name.toLowerCase().replace(/'s\b/g, '').split(/[^a-z0-9\u0590-\u05ff]+/).filter((w) => w && !SKIP.has(w));
  return new Set(parts.flatMap((w) => {
    const one = w.length > 3 && /[^s]s$/.test(w) && !SAME[w] && w !== 'triceps' && w !== 'biceps' ? w.slice(0, -1) : w;
    return (SAME[one] ?? one).split(' ').filter(Boolean);
  }));
}

const entries = Object.entries(LIBRARY).map(([id, { title = id, muscles }]) => ({ id, words: words(title), muscles: new Set(muscles?.primary) }));
/** Rare words say more than common ones. */
const weight = (word: string) => Math.log(1 + entries.length / (1 + entries.filter((e) => e.words.has(word)).length)) * (EQUIPMENT.has(word) ? 0.5 : 1);
const size = (set: Set<string>) => Math.hypot(...[...set].map(weight));

export interface Match {
  id: string;
  /** 1 = the same words, 0 = nothing in common. */
  score: number;
}

export function closest(name: string, muscles?: Muscles, count = 3): Match[] {
  const asked = words(name);
  const length = size(asked) || 1;
  return entries
    .map((e) => {
      const shared = [...asked].reduce((sum, w) => sum + (e.words.has(w) ? weight(w) ** 2 : 0), 0) / (length * size(e.words) || 1);
      const together = muscles?.primary.filter((m) => e.muscles.has(m)).length ?? 0;
      return { id: e.id, score: muscles && shared > 0 && !together ? shared * 0.5 : shared };
    })
    .filter((m) => m.score > 0.12)
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}
