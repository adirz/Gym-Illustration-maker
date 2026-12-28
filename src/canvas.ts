import type { Paint } from './solids.js';
import type { P2 } from './space.js';

/** Draws a sketch on a canvas. `box` is the part of the sketch that fills it. */
export function paintSketch(ctx: CanvasRenderingContext2D, paints: Paint[], [left, top, size]: readonly [number, number, number]): void {
  const { width } = ctx.canvas;
  const k = width / size;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, ctx.canvas.height);
  ctx.setTransform(k, 0, 0, k, -left * k, -top * k);
  ctx.lineJoin = 'round';
  for (const { lines, open, soft, blunt, fill, stroke, w, opacity } of paints) {
    ctx.beginPath();
    for (const line of lines) (soft ? traceSoft : trace)(ctx, line, !open);
    ctx.globalAlpha = opacity ?? 1;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = w ?? 1;
      ctx.lineCap = blunt ? 'butt' : 'round';
      ctx.stroke();
    }
  }
}

function trace(ctx: CanvasRenderingContext2D, line: P2[], close: boolean): void {
  line.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  if (close) ctx.closePath();
}

/** Closed curve that rounds off the corners. */
function traceSoft(ctx: CanvasRenderingContext2D, line: P2[]): void {
  const last = line[line.length - 1];
  ctx.moveTo((last[0] + line[0][0]) / 2, (last[1] + line[0][1]) / 2);
  line.forEach((p, i) => {
    const next = line[(i + 1) % line.length];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + next[0]) / 2, (p[1] + next[1]) / 2);
  });
  ctx.closePath();
}
