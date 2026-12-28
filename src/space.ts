/**
 * Space used by the exercise sketches: x forwards (where the lifter faces), y down with the
 * floor at 88, z towards the lifter's right hand. A standing lifter is 72 units tall, so one
 * unit is about 2.5 cm and equipment can be drawn to its real size.
 */
export type V3 = readonly [number, number, number];
/** Point on the sketch. */
export type P2 = readonly [number, number];

export const FLOOR = 88;
export const RAD = Math.PI / 180;

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => add(a, b, -1);
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3) => len(sub(b, a));
export const unit = (a: V3): V3 => scale(a, 1 / (len(a) || 1));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp = (a: V3, b: V3, t: number): V3 => add(a, sub(b, a), t);
/** The part of v at right angles to the unit vector n, as a unit vector. */
export const across = (v: V3, n: V3): V3 => unit(add(v, n, -dot(v, n)));
/** Same point on the lifter's other side. */
export const flip = (p: V3): V3 => [p[0], p[1], -p[2]];

/** Turn v around a unit axis. */
export function rotate(v: V3, axis: V3, degrees: number): V3 {
  const [c, s] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)];
  return add(add(scale(v, c), cross(axis, v), s), axis, dot(axis, v) * (1 - c));
}

/** Direction in the plane the lifter faces along: 0 forwards, 90 up, 180 backwards, -90 down. */
export const heading = (degrees: number): V3 => [Math.cos(degrees * RAD), -Math.sin(degrees * RAD), 0];

/** Point at a distance and heading from a pivot, for levers that swing. */
export const swing = (pivot: V3, radius: number, degrees: number): V3 => add(pivot, heading(degrees), radius);

/** Turns a point or direction into screen x, screen y and nearness to the viewer. */
export type Camera = (p: V3) => V3;

/** yaw 0 looks at the lifter's right side, 90 at the face, -90 at the back. pitch looks down from above. */
export function camera(yaw: number, pitch: number): Camera {
  const [cy, sy] = [Math.cos(yaw * RAD), Math.sin(yaw * RAD)];
  const [cp, sp] = [Math.cos(pitch * RAD), Math.sin(pitch * RAD)];
  return ([x, y, z]) => {
    const near = x * sy + z * cy;
    return [x * cy - z * sy, y * cp + near * sp, near * cp - y * sp];
  };
}
