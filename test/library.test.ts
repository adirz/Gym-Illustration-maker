import { describe, expect, it } from 'vitest';
import { LIBRARY, MUSCLES, build, check, measure, readIllustration, sketch, toSvg } from '../src/index.js';

describe('library', () => {
  it.each(Object.entries(LIBRARY))('%s is valid, has no mistakes and can be drawn', (_id, illustration) => {
    expect(check(illustration)).toEqual([]);
    expect(readIllustration(JSON.stringify(illustration), () => undefined)).toEqual(illustration);
    expect(illustration.title).toBeTruthy();
    for (const muscle of [...illustration.muscles!.primary, ...(illustration.muscles!.secondary ?? [])]) expect(MUSCLES).toContain(muscle);
    expect(illustration.muscles!.primary.length).toBeGreaterThan(0);
    const drawing = sketch(illustration);
    for (const t of [0, 0.5, 1]) {
      const svg = toSvg(drawing, t);
      expect(svg).toMatch(/^<svg/);
      expect(svg).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it('keeps the bones of the body the same length during every movement', () => {
    const between = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (const [id, illustration] of Object.entries(LIBRARY)) {
      const { rig } = build(illustration);
      const lengths = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
        const { arm, leg } = rig.joints(t);
        return [between(arm.shoulder, arm.elbow), between(arm.elbow, arm.hand), between(leg.hip, leg.knee), between(leg.knee, leg.ankle)];
      });
      for (const now of lengths) now.forEach((length, i) => expect(Math.abs(length - lengths[0][i]), id).toBeLessThan(0.6));
    }
  });

  it('describes a movement in numbers', () => {
    const [start, end] = measure(LIBRARY.bb_curl);
    expect(start).toMatch(/^Start: torso upright.*hand at the (thighs|hips)/);
    expect(end).toMatch(/^End:.*hand at the shoulders/);
  });
});
