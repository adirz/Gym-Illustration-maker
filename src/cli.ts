#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, guide, illustrate, measure, readIllustration, sketch, toAnimatedSvg, toSvg, LIBRARY, SpecError, type Illustration, type Question } from './index.js';
import { toPng } from './png.js';

const HELP = `gym-illustration-maker: exercise illustrations from short descriptions

  guide [id ...]             how to write a description, with these library entries as examples
  list                       ids and names of the library
  show <id>                  the description of a library entry
  check <file or id>         lists mistakes and what the drawing shows in numbers; status 1 when there are mistakes
  render <file or id> [-o picture.png] [--at 0.5] [--size 400]
                             .png: start, halfway and end side by side, or one moment with --at
                             .svg: the moving illustration, or one moment with --at
  draw "<exercise>" [-o exercise.json] [--details "..."] [--like id] [--rounds 3] [--ask "claude -p"]
                             lets an AI write, check and correct a description. The question goes
                             to the command in --ask, which answers on its output.

<file> is a JSON file, or - to read from the input.`;

/** Takes "--name value" out of the arguments. */
function option(args: string[], ...names: string[]): string | undefined {
  const at = args.findIndex((a) => names.includes(a));
  if (at < 0) return undefined;
  const [, value] = args.splice(at, 2);
  if (value === undefined) throw new Error(`${names[0]} needs a value.`);
  return value;
}
const load = (from: string | undefined): Illustration => {
  if (!from) throw new Error('Which illustration? Give a file, "-" or a library id.');
  if (from !== '-' && LIBRARY[from]) return LIBRARY[from];
  if (from !== '-' && !existsSync(from)) throw new Error(`There is no file and no library entry called "${from}".`);
  return readIllustration(readFileSync(from === '-' ? 0 : from, 'utf8'), (id) => LIBRARY[id]);
};

/** Sends a question to a command. Pictures are saved as files that the command can open. */
function askCommand(command: string, question: Question, folder: string): Promise<string> {
  const pictures = question.images.map(({ mediaType, base64 }, i) => {
    const file = join(folder, `picture-${i + 1}.${mediaType.split('/')[1]}`);
    writeFileSync(file, Buffer.from(base64, 'base64'));
    return file;
  });
  const text = [question.system, question.text, pictures.length && `Look at these picture files first: ${pictures.join(', ')}`, `Answer with one JSON object that fits this schema, and nothing else:\n${JSON.stringify(question.schema)}`].filter(Boolean).join('\n\n');
  return new Promise((resolve, reject) => {
    const child = spawn(command, { shell: true, stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', (part: Buffer) => { out += part.toString(); });
    child.on('error', reject);
    child.on('close', (code) => (code ? reject(new Error(`"${command}" ended with status ${code}.`)) : resolve(out)));
    child.stdin.end(text);
  });
}

async function main([command, ...args]: string[]): Promise<number> {
  switch (command) {
    case 'guide': console.log(guide(args)); return 0;
    case 'list': for (const [id, { title }] of Object.entries(LIBRARY)) console.log(`${id}  ${title}`); return 0;
    case 'show': console.log(JSON.stringify(load(args[0]), null, 2)); return 0;
    case 'check': {
      const illustration = load(args[0]);
      const problems = check(illustration);
      console.log(problems.length ? problems.join('\n') : 'No problems found.');
      console.log(`\nMeasured, 180° is a straight joint:\n${measure(illustration).join('\n')}`);
      return problems.length ? 1 : 0;
    }
    case 'render': {
      const [out, at, size] = [option(args, '-o', '--out') ?? 'illustration.png', option(args, '--at'), Number(option(args, '--size') ?? 400)];
      const drawing = sketch(load(args[0]));
      const t = at === undefined ? undefined : Number(at);
      if (!(size >= 16 && size <= 2000) || (t !== undefined && !(t >= 0 && t <= 1))) throw new Error('--size goes from 16 to 2000 and --at from 0 to 1.');
      if (out.endsWith('.svg')) writeFileSync(out, t === undefined ? toAnimatedSvg(drawing, { size }) : toSvg(drawing, t, size));
      else if (out.endsWith('.png')) writeFileSync(out, toPng(drawing, t === undefined ? [0, 0.5, 1] : [t], size));
      else throw new Error('The picture must end in .png or .svg.');
      console.log(out);
      return 0;
    }
    case 'draw': {
      const [out, details, like, rounds, ask] = [option(args, '-o', '--out'), option(args, '--details'), option(args, '--like'), Number(option(args, '--rounds') ?? 3), option(args, '--ask') ?? 'claude -p'];
      if (!args[0]) throw new Error('Which exercise?');
      const folder = mkdtempSync(join(tmpdir(), 'gym-illustration-'));
      const { illustration, problems } = await illustrate(
        { name: args[0], details, near: like ? [like] : [] },
        (question) => askCommand(ask, question, folder),
        { rounds, render: (drawing, t) => ({ mediaType: 'image/png', base64: toPng(drawing, [t], 360).toString('base64') }), onRound: (n) => console.error(`Round ${n} of at most ${rounds}`) },
      );
      const text = `${JSON.stringify(illustration, null, 2)}\n`;
      if (out) writeFileSync(out, text);
      console.log(out ?? text);
      if (problems.length) console.error(`Still to correct:\n${problems.join('\n')}`);
      return problems.length ? 1 : 0;
    }
    default: console.log(HELP); return command && command !== 'help' && command !== '--help' ? 1 : 0;
  }
}

main(process.argv.slice(2)).then(
  (code) => { process.exitCode = code; },
  (err: unknown) => {
    console.error(err instanceof SpecError ? err.problems.join('\n') : err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  },
);
