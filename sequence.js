import { cabins } from "./doors.js?v=8";
import { boarding } from "./boarding.js?v=8";
import { sizes } from "./fleet.js?v=8";
const mix = (x, y, v) => x + (y - x) * v;
const wrap = (t) => Math.atan2(Math.sin(t), Math.cos(t));
const turn = (a, b, f) => a + wrap(b - a) * f;
const clip = (t) => Math.max(0, Math.min(1, t));
function ramp(x) {
  x = clip(x);
  return x * x * (3 - 2 * x);
}
function globalPoint(car, x, z) {
  const s = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  return [car.x + c * x + s * z, car.z + c * z - s * x];
}
export function onStreet(car, p = 0) {
  const joint = boarding(car.kind, p),
    [x, z] = globalPoint(car, joint.x, joint.z);
  return { ...joint, x, z, angle: joint.yaw + car.yaw, p };
}
export function passage(car, origin, enter) {
  const at = onStreet(car),
    dx = at.x - origin.x,
    dz = at.z - origin.z;
  const length = enter ? Math.hypot(dx, dz) : 0;
  const approach =
    length > 0.2 && length < 7.7 ? Math.max(0.48, length / 2.8) : 0;
  return {
    enter,
    origin,
    approach,
    heading: Math.atan2(dx, dz),
    length,
    duration: 4.3 + 0.62 + approach,
    time: 0,
    door: 0,
    closing: false,
    step: 0,
  };
}
export function sample(car, move) {
  const { time, approach, origin, heading, length, enter } = move;
  const t = enter ? time - approach : move.duration - time;
  const p = clip(t / 4.3);
  const at = onStreet(car, p);
  at.chase = ramp((t - 4.3) / 0.62);
  at.approaching = 0;
  if (t < 0 && approach > 0) {
    const v = clip(time / approach),
      f = ramp(v);
    at.approaching = 1 - f;
    at.x = mix(origin.x, at.x, f);
    at.z = mix(origin.z, at.z, f);
    at.angle = turn(
      turn(origin.angle, heading, ramp(v / 0.19)),
      at.angle,
      ramp((v - 0.77) / 0.23),
    );
    at.phase -= (1 - f) * length * 4.1;
    at.stride = ramp(v / 0.18) * (1 - ramp((v - 0.85) / 0.15));
  }
  return at;
}
// Aim at the space between the shoulder and the B pillar, then blend into the driving view.
export function boardingCamera(car, at, ratio, reduced) {
  const cabin = cabins[car.kind],
    height = sizes[car.kind].height;
  const tall = Math.max(0, height - 1.68);
  const [ax, az] = globalPoint(car, -1, cabin.seat[2]);
  const track = 0.3 + at.approaching * 0.57;
  const x = mix(ax, at.x, track),
    z = mix(az, at.z, track);
  const target =
    0.93 + tall * 0.42 + Math.min(0, cabin.seat[1] - 0.56) * ramp(at.p);
  const drift = reduced ? 0.5 : ramp((at.p - 0.03) / 0.8);
  const heading = car.yaw + mix(1.14, 0.77, drift);
  const inclination = -0.099 - 0.035 * drift;
  const vf = Math.max(1.58, Math.min(2.34, ratio * 1.22));
  const dist =
    (1.44 + tall * 0.28 + 0.2 * at.approaching) *
    Math.max(vf, 1.02 / ratio) *
    (1 - 0.09 * drift);
  const side = dist * Math.cos(inclination);
  const cx = x - Math.sin(heading) * side,
    cz = z - Math.cos(heading) * side,
    cy = target - dist * Math.sin(inclination);
  const c = at.chase,
    extra = Math.max(0, height - 1.42);
  const focus = Math.max(1.23, 0.87 * ratio);
  const radius =
    (7.15 + extra * 1.72 + Math.max(0, sizes[car.kind].width - 1.89) * 1.4) *
    Math.min(1.54, Math.max(1, focus / 1.62));
  const tail = radius * Math.cos(0.158);
  const ex = mix(cx, car.x - tail * Math.sin(car.yaw), c);
  const ez = mix(cz, car.z - tail * Math.cos(car.yaw), c);
  const head =
    mix(cy, 1.72 + extra * 0.85 + radius * Math.sin(0.158), c) +
    Math.sin(c * Math.PI) * 0.24;
  const dx = mix(x, car.x, c) - ex,
    dz = mix(z, car.z, c) - ez;
  return {
    ex,
    ez,
    head,
    yaw: Math.atan2(dx, dz),
    pitch: Math.atan2(
      mix(target, 1.72 + extra * 0.85, c) - head,
      Math.hypot(dx, dz),
    ),
    focus: mix(vf, focus, c),
  };
}
export function insideCar(car, x, z) {
  const dx = x - car.x,
    dz = z - car.z,
    c = Math.cos(car.yaw),
    s = Math.sin(car.yaw),
    model = sizes[car.kind];
  return (
    Math.abs(dx * c - dz * s) < model.width * 0.5 + 0.18 &&
    Math.abs(dx * s + dz * c) < model.length * 0.5 + 0.14
  );
}
