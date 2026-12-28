import { describe, expect, it } from 'vitest';
import { LIBRARY, SpecError, build, check, closest, guide, readIllustration, shapeProblems, type Muscles } from '../src/index.js';

const problemsOf = (value: unknown) => {
  try {
    readIllustration(value, (id) => LIBRARY[id]);
  } catch (err) {
    if (err instanceof SpecError) return err.problems;
    throw err;
  }
  return [];
};

describe('reading a description', () => {
  it('starts from a library entry with "like" and changes only what is given', () => {
    const made = readIllustration({ like: 'bb_curl', title: 'My Curl', view: 'right' }, (id) => LIBRARY[id]);
    expect(made).toMatchObject({ title: 'My Curl', view: 'right', body: LIBRARY.bb_curl.body, end: LIBRARY.bb_curl.end });
    expect(made).not.toHaveProperty('like');
  });

  it('names every mistake with its place', () => {
    expect(problemsOf('not json')[0]).toMatch(/JSON/);
    expect(problemsOf({ like: 'nothing_like_this' })[0]).toMatch(/nothing_like_this/);
    const problems = problemsOf({ body: 'flying', gear: [{ type: 'barbel' }], start: { lean: 'far', arm: { upper: [1] } }, end: {} }).join('\n');
    expect(problems).toMatch(/body/);
    expect(problems).toMatch(/barbel/);
    expect(problems).toMatch(/start\.lean/);
    expect(problems).toMatch(/start\.arm/);
  });

  it('refuses unknown fields and numbers outside their range', () => {
    expect(shapeProblems({ ...LIBRARY.bb_curl, speed: 3 }).join()).toMatch(/speed/);
    expect(shapeProblems({ ...LIBRARY.bb_curl, start: { lean: 1e9 } }).length).toBeGreaterThan(0);
    expect(shapeProblems({ ...LIBRARY.bb_curl, start: { lean: Number.NaN } }).length).toBeGreaterThan(0);
  });
});

describe('checking a drawing', () => {
  const lying = LIBRARY.bb_bench;
  it('notices arms that are too short', () => {
    expect(check({ ...LIBRARY.bb_curl, end: { arm: { hand: [90, 0, 0], elbow: 'down' } } }).join()).toMatch(/arm is too short/);
  });
  it('notices a bar inside the bench', () => {
    expect(check({ ...lying, start: { ...lying.start, arm: { hand: [10, -25, 20], elbow: 'down out' } } }).join()).toMatch(/bench/);
  });
  it('notices an exercise that does not move', () => {
    expect(check({ ...LIBRARY.bb_curl, via: undefined, end: {} }).length).toBeGreaterThan(0);
  });
});

it('the guide explains every body and piece of equipment and shows the asked examples', async () => {
  const { BODIES, GEAR } = await import('../src/index.js');
  const text = guide(['hack_squat']);
  for (const word of [...Object.keys(BODIES), ...Object.keys(GEAR)]) expect(text).toContain(word);
  expect(text).toContain('hack_squat');
});

describe('finding close illustrations', () => {
  const first = (name: string, primary?: Muscles['primary']) => closest(name, primary && { primary })[0]?.id;
  it('knows other names and short forms', () => {
    expect(first('Glute Bridge')).toBe('glute_bridge');
    expect(first('Chin-Up')).toBe('pullup');
    expect(first('DB RDL')).toBe('db_rdl');
    expect(first('Farmer\'s Walk')).toBe('generic_carry');
    expect(closest('Battle Something Else')).toEqual([]);
  });
  it('prefers the one for the same muscles', () => {
    expect(first('Single-Arm Landmine Row', ['lats', 'upper_back'])).toBe('tbar_row');
  });
});

it('the standing leg stays still when only the other one works', () => {
  const { rig } = build({ body: 'standing', gear: [{ type: 'cable', from: 'left', height: 18, handle: 'ankle_cuff' }], start: { leg: { bend: 6, stance: 10 } }, end: { leg: { foot: [4, -80, 36], knee: 'forward out' } } });
  const [start, end] = [rig.joints(0), rig.joints(1)];
  end.legL.ankle.forEach((v, i) => expect(v).toBeCloseTo(start.legL.ankle[i], 0));
  expect(end.leg.ankle[2] - start.leg.ankle[2]).toBeGreaterThan(6);
});
