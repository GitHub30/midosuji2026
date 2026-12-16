// Vehicle coordinates, metres. The driver's side is -X. No accumulated time
// or remembered poses: playing this curve backwards is the exit animation.
import { cabins, pulls } from "./doors.js?v=8";

const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
function ease(a, b, t) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
// Nearly constant speed through the middle of a walk, with a short acceleration
// and a longer deceleration at the handle. Integral of a trapezoidal speed curve.
function walk(t) {
  const u = clamp(t / 1.09);
  return (
    (u < 0.12
      ? (u * u) / 0.24
      : u > 0.76
        ? 0.82 - (1 - u) ** 2 / 0.48
        : u - 0.06) / 0.82
  );
}
function swing(c, point, angle) {
  const [x, z] = c.hinge,
    dx = point[0] - x,
    dz = point[2] - z;
  const co = Math.cos(angle),
    si = Math.sin(angle);
  return [x + co * dx + si * dz, point[1], z + co * dz - si * dx];
}

export function boarding(kind, p) {
  const cab = cabins[kind],
    [hx, hy, hz] = cab.handle,
    [sx, sy, sz] = cab.seat;
  const [ax, az] = cab.hinge,
    pull = pulls[kind];
  const t = 4.3 * clamp(p);
  const S = (a, b) => ease(a, b, t);
  const tall = clamp((cab.step - 0.28) / 0.44);
  const coupe = kind === "ride";
  const walkIn = walk(t);
  // Staggered feet: pass the trailing edge before crossing the sill. On a
  // truck the upper step is much higher and the handle swings farther.
  const retreat = S(1.085, 1.635);
  const around = S(1.703, 2.361);
  const pass = S(1.7 - 0.083 * tall, 2.346);
  const settle = S(2.324, 3.115);
  const swivel = S(2.739, 3.605);
  const outsideX = hx - 0.495 + 0.092 * walkIn - 0.221 * retreat;
  const outsideZ = hz - 1.86 + 1.552 * walkIn - 0.132 * retreat;
  const x = mix(mix(outsideX, ax - 0.361, around), sx, settle);
  const z = mix(mix(outsideZ, sz + 0.075, pass), sz, S(2.628, 3.151));

  // Hold a little opening while the trailing foot clears the jamb. Solve the
  // angle at which the inner grip is within a forearm and upper arm of the
  // driver's shoulder. A long lorry door needs a much smaller residual angle.
  const span = az - pull[2],
    inset = pull[0] - ax;
  const catchAngle =
    Math.asin(clamp((0.751 + ax - sx) / Math.hypot(span, inset))) +
    Math.atan2(inset, span);
  const open = S(1.1, 1.983);
  const drawIn = S(2.339, 3.158);
  const shut = S(3.583, 4.177);
  const door = open * mix(1, catchAngle / cab.angle, drawIn) * (1 - shut);
  const angle = cab.angle * door;
  const handle = swing(cab, cab.handle, angle);
  const travel = hx - handle[0];
  // Keep the handle in front of the same shoulder while it moves around
  // the hinge. Release as the door gains momentum, then pivot onto the seat.
  const reachTurn = Math.atan2(handle[0] - x, handle[2] - z) - 0.53;
  const approach = mix(0, reachTurn, S(0.633, 1.07) * (1 - S(1.301, 1.698)));
  const yaw =
    approach +
    0.29 * S(1.57, 1.958) * (1 - S(1.981, 2.272)) -
    1.389 * S(2.01, 2.609) * (1 - swivel);
  const slide = ease(ax - 0.172, ax + 0.254, x);
  const sit = S(2.286, 2.869);
  const sitBend = coupe ? 0.435 : kind === "patrol" ? 0.22 : 0.08;
  const headInside = S(coupe ? 3.14 : 2.975, 3.65);
  const duck = S(2.107, 2.548) * (1 - headInside);
  const crouch =
    0.31 * (1 - tall) * S(0.756, 1.093) * (1 - S(1.407, 1.902)) +
    (1 - 0.25 * tall) * duck +
    sitBend * headInside;
  const climb = 0.41 * S(2.143, 2.564) + 0.59 * S(2.414, 2.948);
  const lift =
    (sy - 0.45) * climb -
    (coupe ? 0.078 : kind === "patrol" ? 0.028 : 0) *
      S(2.531, 2.737) *
      (1 - S(2.775, 3.1));
  const lead = S(2.37 - 0.28 * tall, 3.147 - 0.27 * tall);
  const trailing = S(2.943, 3.588);
  const kneeYaw = 0.45 * S(2.327, 2.847) * (1 - S(2.934, 3.559));
  const twist =
    0.11 * S(0.81, 1.126) * (1 - S(1.278, 1.752)) +
    0.29 * S(2.232, 2.714) * (1 - S(2.787, 3.416)) -
    0.163 * S(3.062, 3.442) * (1 - S(3.68, 4.147));

  // Three contacts: exterior latch, inner top edge while backing onto the
  // cushion, then the armrest pull. Blend only with the arm relaxed, never
  // between two active grips. Targets are in the actor's unrotated frame.
  const ledge = swing(
    cab,
    [ax + 0.057, hy + 0.125, az - 0.69 * (az - sz)],
    angle,
  );
  const inner = swing(cab, pull, angle);
  const swap = S(1.721, 2.176),
    change = S(2.912, 3.137);
  const target = (i) => mix(mix(handle[i], ledge[i], swap), inner[i], change);
  const dx = target(0) - x,
    dz = target(2) - z,
    co = Math.cos(yaw),
    si = Math.sin(yaw);
  const localX = co * dx - si * dz;
  const outerGrip =
    S(0.747, 1.075) * (1 - ease(0.281, 0.582, travel)) * (1 - S(1.471, 1.721));
  const edgeGrip = S(2.221, 2.39) * (1 - S(2.721, 2.912));
  const innerGrip = S(3.137, 3.426) * (1 - S(4.132, 4.3));
  const weight =
    (outerGrip + edgeGrip) * ease(0.01, 0.1, localX) +
    innerGrip * ease(0.01, 0.1, -localX);

  // One long walking cycle, a short backwards shuffle, two steps through
  // the doorway. Advance phase by displacement rather than animation frames.
  const phase =
    Math.PI *
    (2.28 * walkIn - 0.91 * retreat + 1.67 * pass + 0.52 * S(2.325, 2.65));
  const stride =
    S(0, 0.147) * (1 - S(0.775, 1.089)) +
    0.41 * S(1.091, 1.285) * (1 - S(1.418, 1.701)) +
    (0.48 + 0.12 * tall) * S(1.7, 1.879) * (1 - S(2.213, 2.542));
  // The leading leg is the left (+X) leg. The excess magnitude in this
  // channel places each foot on its cabin floor independently of hip height.
  const soleOffset = cab.step - (sy - 0.45);
  return {
    x,
    z,
    yaw,
    lift,
    phase,
    stride,
    door,
    pose: [crouch, sit, 1 + soleOffset, slide],
    reach: [localX, target(1) - lift, si * dx + co * dz, weight],
    feet: [lead, trailing, kneeYaw, twist],
  };
}
