import { describe, expect, it } from 'vitest';
import { LIBRARY, SpecError, illustrate, type Question } from '../src/index.js';

const reply = (illustration: unknown, good = false) => JSON.stringify({ plan: 'p', good, illustration: typeof illustration === 'string' ? illustration : JSON.stringify(illustration) });
/** An AI that gives these answers one after the other. */
function scripted(...answers: string[]) {
  const asked: Question[] = [];
  return { asked, ask: (question: Question) => { asked.push(question); return Promise.resolve(answers[Math.min(asked.length, answers.length) - 1]); } };
}
const curl = LIBRARY.bb_curl;
const muscles = { primary: ['biceps'] } as const;

describe('illustrate', () => {
  it('shows the AI its mistakes, numbers and pictures, and takes the corrected version', async () => {
    const ai = scripted(reply({ body: 'flying' }), reply({ like: 'bb_curl', end: { arm: { hand: [90, 0, 0], elbow: 'down' } } }), reply({ like: 'bb_curl' }));
    const { illustration, problems } = await illustrate({ name: 'My Curl', muscles, near: ['bb_curl'] }, ai.ask, { render: (_s, t) => ({ mediaType: 'image/png', base64: `at${t}` }) });
    expect(problems).toEqual([]);
    expect(illustration).toMatchObject({ title: 'My Curl', muscles, body: curl.body });
    expect(ai.asked[0].system).toContain('bb_curl');
    expect(ai.asked[1].text).toMatch(/body/);
    expect(ai.asked[1].images).toEqual([]);
    expect(ai.asked[2].text).toMatch(/arm is too short/);
    expect(ai.asked[2].text).toMatch(/Start: torso upright/);
    expect(ai.asked[2].images.map((i) => i.base64)).toEqual(['at0', 'at0.5', 'at1']);
  });

  it('stops as soon as the AI is content', async () => {
    const ai = scripted(reply({ like: 'bb_curl' }), reply('', true));
    expect((await illustrate({ name: 'Curl' }, ai.ask)).problems).toEqual([]);
    expect(ai.asked).toHaveLength(2);
  });

  it('keeps the better version when a correction makes it worse', async () => {
    const ai = scripted(reply({ like: 'bb_curl' }), reply({ like: 'bb_curl', end: { arm: { hand: [90, 0, 0], elbow: 'down' } } }), 'no idea');
    const { illustration, problems } = await illustrate({ name: 'Curl' }, ai.ask);
    expect(problems).toEqual([]);
    expect(illustration.end).toEqual(curl.end);
  });

  it('reads answers with text around them and answers that are the illustration itself', async () => {
    const ai = scripted(`Here it is:\n\`\`\`json\n${JSON.stringify({ like: 'bb_curl' })}\n\`\`\``, reply('', true));
    expect((await illustrate({ name: 'Curl' }, ai.ask)).illustration.body).toBe(curl.body);
  });

  it('gets more tries only while mistakes remain', async () => {
    const bad = reply({ like: 'bb_curl', end: { arm: { hand: [90, 0, 0], elbow: 'down' } } });
    const good = reply({ like: 'bb_curl' });
    const slow = scripted(bad, bad, bad, good);
    expect((await illustrate({ name: 'Curl' }, slow.ask)).problems).toEqual([]);
    expect(slow.asked).toHaveLength(4);
    const quick = scripted(good);
    await illustrate({ name: 'Curl' }, quick.ask);
    expect(quick.asked).toHaveLength(3);
  });

  it('shows the closest library illustrations without being told', async () => {
    const ai = scripted(reply({ like: 'glute_bridge' }), reply('', true));
    await illustrate({ name: 'Glute Bridge' }, ai.ask);
    expect(ai.asked[0].text).toContain('glute_bridge');
    expect(ai.asked[0].system).toContain('"title":"Glute Bridge"');
  });

  it('fails with the reasons when nothing usable came back', async () => {
    const ai = scripted('?');
    await expect(illustrate({ name: 'Curl' }, ai.ask)).rejects.toThrow(SpecError);
    expect(ai.asked).toHaveLength(5);
  });

  it('puts the photo of the machine first in every question', async () => {
    const ai = scripted(reply({ like: 'bb_curl' }), reply('', true));
    await illustrate({ name: 'Curl', photo: { mediaType: 'image/jpeg', base64: 'photo' } }, ai.ask, { render: () => ({ mediaType: 'image/png', base64: 'drawing' }) });
    expect(ai.asked.map((q) => q.images.map((i) => i.base64))).toEqual([['photo'], ['photo', 'drawing', 'drawing', 'drawing']]);
  });
});
