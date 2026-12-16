import { wheelFinish, optic, cockpitGlass } from "./coachwork.js?v=8";
// Osaka-style municipal pumper. Metres, +Z forward. Both meshes share their
// hard points. The double cab and light bar follow the P191 photographs;
// the suction hose, ladder rack and equipment covers follow Osaka ST examples.
import { mesh } from "./geometry.js?v=8";

const pi = Math.PI,
  tau = 2 * pi,
  sin = Math.sin,
  cos = Math.cos;
const red = [0.801, 0.044, 0.022],
  lip = [0.979, 0.072, 0.035],
  dark = [0.435, 0.021, 0.014],
  glass = [0.018, 0.039, 0.058],
  black = [0.017, 0.019, 0.024],
  rubber = [0.041, 0.041, 0.052],
  steel = [0.364, 0.389, 0.411],
  chrome = [0.611, 0.647, 0.672],
  iron = [0.135, 0.156, 0.181],
  white = [0.947, 0.933, 0.869],
  yellow = [0.982, 0.625, 0.079],
  gold = [0.884, 0.476, 0.094],
  amber = [1, 0.318, 0.011],
  ruby = [0.978, 0.014, 0.009],
  blue = [0.041, 0.127, 0.292];
const tint = (c, f) => c.map((x) => x * f);
const seq = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k);
const unit = (a) => a.map((x) => x / (Math.hypot(...a) || 1));
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sides = [-1, 1];
const front =
  (z) =>
  (x, y, d = 0) => [x, y, z + d];
const flank =
  (s, x) =>
  (z, y, d = 0) => [s * (x + d), y, z];
const back =
  (z) =>
  (x, y, d = 0) => [x, y, z - d];

export function fire(hi = true) {
  const m = mesh(),
    N = hi ? 32 : 10;
  let axle = 0;
  function quad(a, b, c, d, color, k = 0) {
    const v = axle ? 1 : 0;
    m.face(a, b, c, d, color, k, axle, v, axle, v);
  }
  function tri(a, b, c, color, k = 0) {
    for (const p of [a, b, c])
      m.tri.push(...p, ...color, axle, axle ? 1 : 0, k);
  }
  function strip(a, b, color, k = 0) {
    for (let i = 1; i < a.length; i++)
      quad(a[i - 1], a[i], b[i], b[i - 1], color, k);
  }
  function loft(profile, line) {
    let prev;
    for (let [u, v, color, k] of profile) {
      const row = line(u, v);
      if (prev) strip(prev, row, color, k);
      prev = row;
    }
  }
  // Rounded perimeter, with straight rails shared by adjoining bevels.
  function rim(x, y, w, h, r, n, point) {
    const a = [];
    for (let j = 0; j < 4; j++) {
      const u = x + (j === 0 || j === 3 ? 1 : -1) * (w / 2 - r),
        v = y + (j < 2 ? 1 : -1) * (h / 2 - r);
      for (let k = 0; k <= n; k++) {
        const angle = (j + k / n) * pi * 0.5;
        a.push(point(u + r * cos(angle), v + r * sin(angle)));
      }
    }
    a.push(a[0]);
    return a;
  }
  function cap(points, p, c, k) {
    for (let i = 1; i < points.length; i++)
      tri(points[i - 1], points[i], p, c, k);
  }
  function rect(P, x, y, w, h, d, c, k = 0) {
    quad(
      P(x - w / 2, y - h / 2, d),
      P(x + w / 2, y - h / 2, d),
      P(x + w / 2, y + h / 2, d),
      P(x - w / 2, y + h / 2, d),
      c,
      k,
    );
  }
  function plaque(P, x, y, w, h, d, row, flip = 1) {
    const r = (flip * w) / 2;
    m.face(
      P(x - r, y + h / 2, d),
      P(x + r, y + h / 2, d),
      P(x + r, y - h / 2, d),
      P(x - r, y - h / 2, d),
      [1, 1, 1],
      17,
      1,
      row + 1,
      0,
      row,
    );
  }
  function pad(P, x, y, w, h, r, d, thick, c, k = 0, n = hi ? 3 : 1) {
    r = Math.min(r, w * 0.46, h * 0.46);
    const outline = (t) => rim(x, y, w, h, r, n, (u, v) => P(u, v, t));
    const a = outline(d + thick);
    if (thick) strip(outline(d), a, tint(c, 0.58), k);
    cap(a, P(x, y, d + thick), c, k);
  }
  function box(x, y, z, w, h, d, c, k = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      u = y + h / 2,
      p = z - d / 2,
      q = z + d / 2;
    const end = (t) => [
      [a, l, t],
      [a, u, t],
      [b, u, t],
      [b, l, t],
    ];
    const A = end(p),
      B = end(q);
    quad(...A, c, k);
    quad(...B, c, k);
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      quad(A[i], A[j], B[j], B[i], i === 3 ? tint(c, 0.55) : c, k);
    }
  }
  function barrel(P, x, y, profile, n = N) {
    loft(profile, (r, d) =>
      seq(n, (t) => P(x + r * cos(t * tau), y + r * sin(t * tau), d)),
    );
  }
  function disc(P, x, y, r, d, len, c, k = 8, n = hi ? 14 : 6) {
    const row = (h) =>
      seq(n, (t) => P(x + r * cos(t * tau), y + r * sin(t * tau), h));
    const a = row(d + len);
    if (len) strip(row(d), a, tint(c, 0.65), k);
    cap(a, P(x, y, d + len), c, k);
  }
  function pipe(path, r, c, k = 8, n = hi ? 8 : 4, seal = false) {
    let basis, first, prev;
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      const dir = unit(
        add(
          path[Math.min(path.length - 1, i + 1)],
          path[Math.max(i - 1, 0)],
          -1,
        ),
      );
      if (!basis) basis = Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const u = unit(cross(dir, basis));
      basis = cross(u, dir);
      const next = seq(n, (t) =>
        add(add(p, basis, r * cos(t * tau)), u, r * sin(t * tau)),
      );
      if (prev) strip(prev, next, c, k);
      else first = next;
      prev = next;
    }
    if (seal) {
      cap(first, path[0], c, k);
      cap(prev, path.at(-1), c, k);
    }
  }
  const rod = (a, b, r, c = steel, k = 8, n = hi ? 8 : 4) =>
    pipe([a, b], r, c, k, n);
  const strobe = (p, size) => m.bulb(p, [1.61, 0.012, 0.009], size, 10);
  // Red pressed-steel truck wheels, including stepped hubs, ventilation,
  // individual studs and tread cuts. Axle metadata excludes the mudguards.
  for (const s of sides)
    for (const z of [1.805, -1.626]) {
      const W = flank(s, 0);
      axle = z;
      const R = (d, r, a) => W(z + r * sin(a), 0.384 + r * cos(a), d);
      const profiles = hi
        ? [
            [0.01, 0.743],
            [0.302, 0.743, black],
            [0.365, 0.759, rubber],
            [0.383, 0.788, rubber],
            [0.3836, 0.82, rubber],
            [0.378, 0.824, black],
            [0.378, 0.831, black],
            [0.3836, 0.835, rubber],
            [0.3836, 0.876, rubber],
            [0.378, 0.88, black],
            [0.378, 0.887, black],
            [0.3836, 0.892, rubber],
            [0.3836, 0.94, rubber],
            [0.378, 0.966, rubber],
            [0.352, 0.981, rubber],
            [0.302, 0.985, rubber],
            [0.273, 0.977, rubber],
            [0.254, 0.979, black],
            [0.249, 0.991, dark, 6],
            [0.237, 0.994, lip, 6],
            [0.229, 0.974, red, 6],
            [0.218, 0.932, dark, 6],
            [0.187, 0.92, dark, 6],
            [0.151, 0.947, red, 6],
            [0.14, 0.963, lip, 6],
            [0.087, 0.969, red, 6],
            [0.079, 0.994, dark, 6],
            [0.068, 0.998, red, 6],
            [0.003, 0.998, red, 6],
          ]
        : [
            [0.001, 0.741],
            [0.373, 0.741, black],
            [0.384, 0.965, rubber],
            [0.25, 0.982, rubber],
            [0.23, 0.99, red, 6],
            [0.16, 0.94, dark, 6],
            [0.074, 0.983, red, 6],
            [0.004, 0.99, red, 6],
          ];
      barrel(W, z, 0.384, profiles, hi ? 48 : 12);
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6,
          b = a + pi / 6;
        disc(
          W,
          z + 0.183 * sin(a),
          0.384 + 0.183 * cos(a),
          0.032,
          0.949,
          0,
          black,
          0,
          hi ? 12 : 5,
        );
        disc(
          W,
          z + 0.118 * sin(b),
          0.384 + 0.118 * cos(b),
          0.017,
          0.965,
          0.026,
          steel,
          8,
          6,
        );
        if (hi)
          disc(
            W,
            z + 0.118 * sin(b),
            0.384 + 0.118 * cos(b),
            0.009,
            0.991,
            0.003,
            iron,
            8,
            6,
          );
      }
      if (hi)
        for (let j = 0; j < 48; j++) {
          let a = (j * tau) / 48;
          for (let k of sides)
            quad(
              R(0.852, 0.384, a),
              R(0.852, 0.384, a + 0.018),
              R(0.852 + k * 0.096, 0.384, a + 0.073),
              R(0.852 + k * 0.096, 0.384, a + 0.05),
              black,
            );
        }
      if (hi) {
        const start = m.tri.length;
        wheelFinish(m, R, "fire");
        for (let j = start; j < m.tri.length; j += 9) {
          m.tri[j + 6] = z;
          m.tri[j + 7] = 1;
        }
      }
      axle = 0;
      const arch = (d, r) => seq(hi ? 32 : 12, (t) => R(d, r, (t - 0.5) * pi));
      strip(arch(0.716, 0.42), arch(0.993, 0.42), black);
      strip(arch(0.993, 0.42), arch(1.005, 0.452), dark, 6);
      strip(arch(1.005, 0.452), arch(0.997, 0.516), red, 6);
      strip(arch(0.997, 0.516), arch(0.74, 0.516), lip, 6);
      strip(arch(0.74, 0.516), arch(0.714, 0.42), black);
      box(s * 0.851, 0.283, z - 0.457, 0.27, 0.337, 0.024, black);
    }
  box(0, 0.524, -0.08, 1.42, 0.392, 5.63, black);
  for (const s of sides) box(s * 0.352, 0.362, 0, 0.115, 0.241, 5.615, iron, 8);
  // Cab-over double cab. The projected windscreen and blades follow its rake.
  const nose = (y) =>
    2.959 - 0.365 * Math.max(0, y - 1.45) - 0.09 * Math.max(0, y - 2.18);
  const wind = (x, y, d = 0) => [x, y, nose(y) - 0.059 * x * x + d];
  const cabshape = (y, inset = 0) =>
    rim(
      0,
      (nose(y) + 0.031) / 2,
      1.966 - inset * 2,
      nose(y) - 0.031 - inset * 2,
      0.17,
      hi ? 8 : 3,
      (x, z) => [x, y, z - (z > 2 ? 0.059 * x * x : 0)],
    );
  const cab = [
    [0.875, 0.01],
    [0.901, 0, red, 6],
    [0.94, 0, red, 6],
    [0.948, 0.007, dark, 6],
    [0.962, 0, red, 6],
    [1.35, 0, red, 6],
    [1.45, 0, red, 6],
    [2.18, 0, red, 6],
    [2.36, 0, red, 6],
    [2.428, 0.014, lip, 6],
    [2.474, 0.069, red, 6],
    [2.495, 0.136, red, 6],
  ];
  loft(cab, cabshape);
  cap(cabshape(2.495, 0.136), [0, 2.51, 1.27], red, 6);
  box(0, 0.694, 0.697, 1.94, 0.39, 1.335, red, 6);
  box(0, 0.703, 2.597, 1.927, 0.386, 0.683, red, 6);
  box(0, 0.497, 2.682, 1.913, 0.253, 0.436, iron, 8);
  const glassLine = (v, margin, d) =>
    seq(hi ? 32 : 12, (t) => {
      const u = 2 * t - 1;
      return wind(
        u * (0.905 - v * 0.046 - margin),
        1.432 + 0.917 * v + 0.043 * (1 - 2 * v) * u ** 10,
        d,
      );
    });
  for (const [margin, d, c, k] of [
    [0, 0.009, black, 0],
    [0.022, 0.022, glass, 7],
  ]) {
    let prev;
    for (let j = 0; j <= (hi ? 10 : 3); j++) {
      let v = j / (hi ? 10 : 3);
      const row = glassLine(
        0.026 * (margin ? 1 : 0) + v * (margin ? 0.95 : 1),
        margin,
        d,
      );
      if (prev)
        strip(prev, row, v > 0.89 && margin ? [0.012, 0.019, 0.026] : c, k);
      prev = row;
    }
  }
  if (hi)
    cockpitGlass(
      m,
      (u, t, d) => wind(u * (0.88 - 0.046 * t), 1.463 + 0.852 * t, 0.023 + d),
      "fire",
    );
  const F = front(2.962);
  // Faceted chrysanthemum on the nose with a dark, recessed centre.
  disc(F, 0, 1.189, 0.114, 0, 0.015, iron, 8, N);
  for (let i = 0; i < (hi ? 16 : 8); i++) {
    const a = (i * tau) / (hi ? 16 : 8);
    const petal = (r, b, d) => F(r * cos(a + b), 1.189 + r * sin(a + b), d);
    quad(
      petal(0.028, 0, 0.041),
      petal(0.074, -0.173, 0.028),
      petal(0.11, 0, 0.023),
      petal(0.074, 0.173, 0.028),
      chrome,
      8,
    );
  }
  disc(F, 0, 1.189, 0.035, 0.028, 0.023, steel, 8);
  pad(F, 0, 0.799, 1.87, 0.259, 0.048, -0.039, 0.028, steel, 8);
  pad(F, 0, 0.791, 1.106, 0.218, 0.031, -0.012, 0.023, black);
  for (let j = 0; j < 4; j++)
    box(0, 0.713 + j * 0.054, 2.98, 1.056, 0.015, 0.024, chrome, 8);
  if (hi)
    for (let j = -8; j <= 8; j++)
      box(j * 0.061, 0.791, 2.976, 0.006, 0.196, 0.015, iron, 8);
  pad(F, 0, 0.478, 1.98, 0.276, 0.077, -0.18, 0.218, red, 6);
  pad(F, 0, 0.47, 0.978, 0.171, 0.022, 0.038, 0.009, black);
  pad(F, 0, 0.463, 0.365, 0.192, 0.014, 0.049, 0.027, steel, 8);
  plaque(F, 0, 0.462, 0.331, 0.166, 0.083, 2);
  for (const s of sides) {
    const bladeX = s * 0.425;
    pipe(
      [
        wind(bladeX, 1.431, 0.039),
        wind(bladeX + 0.022, 1.47, 0.09),
        wind(bladeX - 0.193, 1.555, 0.085),
      ],
      0.014,
      black,
      0,
    );
    pipe(
      seq(hi ? 8 : 2, (t) =>
        wind(bladeX - 0.374 + 0.69 * t, 1.58 - 0.055 * t, 0.063),
      ),
      0.012,
      rubber,
      0,
    );
    pad(F, s * 0.746, 0.79, 0.349, 0.21, 0.024, -0.02, 0.03, chrome, 8);
    for (const x of [0.669, 0.777]) {
      disc(F, s * x, 0.8, 0.066, 0.01, 0.017, steel, 8, N);
      disc(F, s * x, 0.8, 0.048, 0.027, 0.009, white, 11, N);
      if (hi) optic(m, F, s * x, 0.8, 0.037, 0.049);
    }
    pad(F, s * 0.886, 0.792, 0.053, 0.145, 0.013, 0.011, 0.025, amber, 11);
    pad(F, s * 0.711, 0.476, 0.16, 0.092, 0.032, 0.038, 0.011, black);
    pad(F, s * 0.711, 0.476, 0.13, 0.067, 0.022, 0.05, 0.01, white, 11);
    m.bulb(F(s * 0.693, 0.8, 0.057), [1.21, 1.28, 1.4], 0.88, 6);
    m.bulb(F(s * 0.711, 0.476, 0.076), [0.803, 0.836, 0.914], 0.31);
    pad(F, s * 0.586, 1.135, 0.204, 0.104, 0.016, -0.023, 0.023, chrome, 8);
    pad(F, s * 0.586, 1.135, 0.178, 0.079, 0.014, 0, 0.019, ruby, 18);
    strobe(F(s * 0.586, 1.135, 0.038), 0.55);
    // Front and crew door glazing with the Osaka descending sill.
    const C = flank(s, 0.983);
    pad(C, 0.646, 1.904, 1.002, 0.782, 0.069, 0.004, 0.007, black);
    pad(C, 0.646, 1.905, 0.933, 0.717, 0.045, 0.012, 0.004, glass, 7);
    const win = (v, q, d) =>
      seq(hi ? 19 : 6, (t) => {
        const z = 1.293 + q + t * (1.442 - 0.327 * v - 2 * q);
        return C(
          z,
          1.623 +
            v * 0.705 -
            0.249 * t * (1 - v) +
            q * (1 - 2 * v) +
            0.04 * (1 - 2 * v) * (2 * t - 1) ** 12,
          d,
        );
      });
    for (const [q, d, c, k] of [
      [0, 0.007, black, 0],
      [0.039, 0.014, glass, 7],
    ]) {
      let prev;
      for (let i = 0; i <= (hi ? 9 : 3); i++) {
        const row = win(i / (hi ? 9 : 3), q, d);
        if (prev) strip(prev, row, c, k);
        prev = row;
      }
    }
    for (let z of [0.145, 1.207]) {
      rect(C, z, 1.578, 0.012, 1.658, 0.009, black);
      pad(C, z + 0.092, 1.213, 0.072, 0.239, 0.022, 0.01, 0.023, black);
      rect(C, z + 0.095, 1.218, 0.021, 0.152, 0.036, iron, 8);
    }
    for (let z of [0.64, 1.85])
      box(s * 1.002, 2.342, z, 0.04, 0.025, 0.99, steel, 8);
    plaque(C, 0.713, 1.031, 0.813, 0.203, 0.014, 0, -s);
    if (hi) {
      // The diagonal lower driver-window belt follows the cab rake.
      const stripe = (y, d) =>
        seq(22, (t) => C(1.401 + t * 1.235, 1.554 - 0.209 * t + y, d));
      strip(stripe(-0.063, 0.016), stripe(-0.022, 0.014), steel, 8);
      strip(stripe(-0.022, 0.014), stripe(-0.012, 0.017), chrome, 8);
      pad(
        C,
        2.307,
        1.167,
        0.682,
        0.19,
        0.029,
        0.009,
        0.005,
        [0.91, 0.916, 0.908],
        6,
      );
      for (let i = 0; i < 3; i++)
        rect(C, 2.307, 1.124 + i * 0.037, 0.527 - 0.04 * i, 0.009, 0.018, iron);
      for (const v of [-1, 1])
        disc(C, 2.307 + v * 0.29, 1.172, 0.011, 0.015, 0.004, steel, 8, 8);
      pad(C, 1.736, 1.276, 0.357, 0.108, 0.022, 0.006, 0.018, iron, 8);
      pad(C, 1.736, 1.276, 0.319, 0.077, 0.016, 0.022, 0.007, amber, 11);
      for (let i = -3; i <= 3; i++)
        rect(C, 1.736 + i * 0.041, 1.276, 0.005, 0.065, 0.031, iron);
      // Cab corner fasteners and white reflectors on the crew step.
      for (const z of [0.21, 0.49, 0.75, 1.055]) {
        disc(C, z, 0.875, 0.01, 0.022, 0.006, chrome, 8, 8);
        rect(C, z, 0.448, 0.153, 0.023, 0.027, steel, 8);
      }
    }
    // Small, generic shield with gold crossed bands, avoiding a copied crest.
    pad(C, 0.627, 1.315, 0.198, 0.227, 0.019, 0.002, 0.016, white);
    pad(C, 0.627, 1.32, 0.177, 0.207, 0.018, 0.018, 0.006, blue);
    for (let d of sides)
      rod(
        C(0.563, 1.318 + d * 0.071, 0.031),
        C(0.69, 1.318 - d * 0.071, 0.031),
        0.009,
        gold,
      );
    for (let y of [0.412, 0.552])
      box(s * 0.92, y, 2.536, 0.219, 0.039, 0.442, steel, 8);
    if (hi)
      for (let i = 0; i < 7; i++)
        box(
          s * 0.941,
          0.579,
          2.377 + 0.051 * i,
          0.172,
          0.009,
          0.011,
          chrome,
          8,
        );
    box(s * 0.894, 0.42, 0.691, 0.21, 0.145, 1.077, black);
    // Double-braced mirrors and an upper convex mirror.
    pipe(
      [
        C(2.367, 2.303, 0.012),
        C(2.502, 2.362, 0.095),
        C(2.726, 2.34, 0.142),
        C(2.774, 1.635, 0.142),
        C(2.726, 1.52, 0.11),
        C(2.534, 1.49, 0.013),
      ],
      0.016,
      rubber,
      0,
    );
    pad(
      back(2.666),
      s * 1.118,
      1.997,
      0.166,
      0.352,
      0.039,
      -0.086,
      0.086,
      rubber,
    );
    pad(back(2.666), s * 1.118, 1.997, 0.137, 0.317, 0.031, 0, 0.006, steel, 7);
    pad(
      back(2.67),
      s * 1.118,
      2.258,
      0.161,
      0.114,
      0.041,
      -0.062,
      0.063,
      rubber,
    );
    pad(
      back(2.67),
      s * 1.118,
      2.258,
      0.131,
      0.091,
      0.034,
      0.002,
      0.009,
      glass,
      7,
    );
  }
  // Oval emergency beacon with polished centre speaker and red optics.
  for (const s of sides)
    box(s * 0.483, 2.553, 2.044, 0.09, 0.119, 0.13, iron, 8);
  const bar = (y, r) =>
    rim(0, 2.044, 1.531 * r, 0.314 * r, 0.151 * r, hi ? 10 : 3, (x, z) => [
      x,
      y,
      z,
    ]);
  loft(
    [
      [2.593, 0.932],
      [2.611, 1, iron, 8],
      [2.622, 0.998, chrome, 8],
      [2.74, 0.997, ruby, 18],
      [2.773, 0.96, ruby, 18],
      [2.782, 0.89, ruby, 18],
    ],
    bar,
  );
  cap(bar(2.782, 0.89), [0, 2.786, 2.044], ruby, 18);
  box(0, 2.695, 2.044, 0.461, 0.181, 0.321, steel, 8);
  if (hi)
    for (const s of sides)
      for (let j = -3; j <= 3; j++)
        box(
          0,
          2.695 + j * 0.018,
          2.044 + s * 0.163,
          0.417,
          0.009,
          0.009,
          iron,
          8,
        );
  for (const s of sides)
    for (const d of sides) strobe([s * 0.547, 2.71, 2.044 + d * 0.175], 0.94);
  // The pump console and rear locker stop below an independent deck.
  // Both sides share mounting points but carry different service equipment.
  box(0, 1.47, -1.452, 1.85, 1.179, 2.776, red, 6);
  box(0, 0.69, -0.619, 1.81, 0.436, 1.086, dark, 6);
  box(0, 0.692, -2.501, 1.827, 0.46, 0.685, red, 6);
  box(0, 2.087, -1.453, 1.944, 0.078, 2.795, steel, 8);
  box(0, 2.144, -0.389, 1.61, 0.208, 0.544, iron, 8);
  for (const s of sides) {
    const P = flank(s, 0.929);
    box(s * 0.958, 1.413, -0.584, 0.083, 1.192, 1.064, red, 6);
    box(s * 0.923, 0.488, -0.617, 0.249, 0.102, 1.083, steel, 8);
    box(s * 0.935, 0.348, -2.503, 0.195, 0.087, 0.636, chrome, 8);
    box(s * 0.967, 1.139, -2.756, 0.095, 1.873, 0.139, lip, 6);
    if (hi)
      for (let j = 0; j < 23; j++)
        box(
          s * 0.976,
          0.544,
          -1.11 + j * 0.045,
          0.123,
          0.008,
          0.016,
          chrome,
          8,
        );
    // Flanged metal delivery ports, swivel couplings and small retaining chains.
    function port(z, y, r) {
      const A = flank(s, 0.967);
      const shape = hi
        ? [
            [1.31, 0],
            [1.31, 0.036, iron, 8],
            [1.12, 0.044, chrome, 8],
            [1, 0.055, steel, 8],
            [1, 0.091, steel, 8],
            [1.13, 0.099, chrome, 8],
            [1.13, 0.127, steel, 8],
            [1.04, 0.138, iron, 8],
            [0.83, 0.145, chrome, 8],
            [0.803, 0.116, black],
            [0.024, 0.111, rubber],
          ]
        : [
            [1.29, 0.01],
            [1.17, 0.114, steel, 8],
            [0.842, 0.12, chrome, 8],
            [0.012, 0.12, rubber],
          ];
      barrel(
        A,
        z,
        y,
        shape.map(([v, d, c, k]) => [v * r, d, c, k]),
        hi ? 22 : 8,
      );
      if (hi) {
        for (const j of sides)
          box(s * 1.074, y + j * r * 1.124, z, 0.056, 0.018, 0.041, iron, 8);
        pipe(
          seq(10, (t) =>
            A(
              z + t * r * 1.27,
              y - 0.067 - 0.11 * sin(pi * t),
              0.148 - 0.061 * t,
            ),
          ),
          0.005,
          chrome,
          8,
          4,
        );
      }
    }
    const Q = flank(s, 1.002);
    pad(Q, -0.636, 1.377, 0.918, 0.33, 0.021, 0, 0.017, iron, 8);
    pad(Q, -0.636, 1.377, 0.88, 0.307, 0.019, 0.018, 0.009, steel, 8);
    for (let j = 0; j < 3; j++) {
      const z = -0.944 + 0.207 * j;
      disc(Q, z, 1.395, 0.091, 0.027, 0.011, black, 0, N);
      disc(Q, z, 1.395, 0.076, 0.039, 0.005, chrome, 8, N);
      disc(Q, z, 1.395, 0.067, 0.044, 0.004, white, 0, N);
      if (hi) {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12 - 0.5) * 5.4;
          rod(
            Q(z + 0.049 * sin(a), 1.395 + 0.049 * cos(a), 0.049),
            Q(z + 0.063 * sin(a), 1.395 + 0.063 * cos(a), 0.049),
            0.002,
            black,
            0,
            3,
          );
        }
        rod(
          Q(z, 1.395, 0.05),
          Q(z - 0.039 + j * 0.034, 1.43, 0.05),
          0.003,
          ruby,
          0,
          4,
        );
      }
    }
    rect(Q, -0.306, 1.422, 0.158, 0.093, 0.034, black);
    for (let j = 0; j < 4; j++)
      disc(
        Q,
        -0.369 + j * 0.044,
        1.307,
        0.013,
        0.033,
        0.021,
        [yellow, blue, ruby, black][j],
        6,
        hi ? 9 : 5,
      );
    pad(Q, -0.529, 0.937, 0.752, 0.398, 0.025, -0.01, 0.018, dark, 6);
    pad(Q, -0.535, 0.955, 0.717, 0.36, 0.015, 0.009, 0.016, black);
    port(-0.407, 0.992, 0.091);
    port(-0.754, 1.023, 0.106);
    port(-0.196, 0.666, 0.049);
    for (let z of [-0.424, -0.732]) {
      rod(Q(z, 1.079, 0.047), Q(z, 1.186, 0.035), 0.014, chrome);
      box(s * 1.057, 1.177, z, 0.05, 0.028, 0.146, lip, 6);
    }
    rect(Q, -0.707, 0.696, 0.694, 0.048, 0.014, white, 11);
    // Folded tarpaulin draped over the equipment shelf.
    const cover = (y, k) =>
      rim(-0.588, 0.765, 0.969 * k, 0.524 * k, 0.062, hi ? 10 : 2, (z, x) => [
        s * (x + 0.015 * sin(39 * z + 3 * y) + 0.008 * cos(55 * x - y)),
        y + 0.011 * sin(44 * z + 21 * x),
        z,
      ]);
    const canvas = [
      [1.585, 0.966],
      [1.625, 1.03, yellow],
      [1.66, 0.99, tint(yellow, 0.82)],
      [1.78, 1, yellow],
      [1.955, 0.91, yellow],
      [2, 0.799, yellow],
    ];
    loft(canvas, cover);
    cap(cover(2, 0.799), [s * 0.758, 2.013, -0.578], yellow);
    for (let z of [-0.899, -0.267]) {
      pipe(
        [
          [s * 1.022, 1.547, z],
          [s * 1.054, 1.638, z],
          [s * 1.019, 1.929, z],
          [s * 0.951, 2.012, z],
          [s * 0.607, 2.016, z],
        ],
        0.012,
        dark,
        6,
        hi ? 8 : 4,
      );
      box(s * 1.058, 1.719, z, 0.017, 0.052, 0.051, steel, 8);
    }
    // Safety rails, welded uprights and amber belt markers.
    rod(P(-2.817, 2.287, -0.028), P(-0.115, 2.287, -0.028), 0.019, chrome);
    for (let z of [-2.766, -2.128, -1.49, -0.836, -0.124]) {
      rod(P(z, 2.113, -0.028), P(z, 2.292, -0.028), 0.016, steel);
      if (hi) disc(P, z, 2.08, 0.013, 0.043, 0.008, chrome, 8, 6);
    }
    for (let z of [-2.546, -0.756, 1.187, 2.493]) {
      pad(P, z, 0.594, 0.113, 0.042, 0.012, 0.042, 0.017, amber, 11);
    }
    if (s === 1) {
      // Aluminium roll-up locker. Shallow sloped slats catch reflected lights.
      pad(P, -1.941, 1.498, 1.545, 1.068, 0.033, 0, 0.009, iron, 8);
      const n = hi ? 31 : 12;
      for (let i = 0; i < n; i++) {
        const a = 0.997 + (0.981 * i) / n,
          b = 0.997 + (0.981 * (i + 1)) / n;
        quad(
          P(-2.67, a, 0.037),
          P(-1.207, a, 0.037),
          P(-1.207, b - 0.005, 0.016),
          P(-2.67, b - 0.005, 0.016),
          red,
          6,
        );
        if (hi) rect(P, -1.94, a + 0.003, 1.463, 0.006, 0.038, lip, 6);
      }
      for (let z of [-2.683, -1.188])
        box(0.979, 1.489, z, 0.041, 1.048, 0.033, chrome, 8);
      rect(P, -1.945, 1.147, 1.46, 0.055, 0.044, white, 11);
      pipe(
        [
          P(-2.244, 1.041, 0.039),
          P(-2.244, 1.075, 0.102),
          P(-1.655, 1.075, 0.102),
          P(-1.655, 1.041, 0.039),
        ],
        0.021,
        chrome,
      );
      for (let z of [-2.403, -1.484])
        pad(P, z, 1.046, 0.099, 0.051, 0.013, 0.038, 0.022, black);
    } else {
      // Two turns of black suction hose with yellow tracer lines. The winding
      // has its own corrugations, retaining straps and a coupling at each end.
      const H = flank(s, 1.012);
      pad(P, -1.92, 1.537, 1.418, 0.986, 0.026, 0, 0.021, dark, 6);
      pad(P, -1.952, 1.545, 0.636, 0.367, 0.031, 0.022, 0.04, red, 6);
      rect(P, -1.947, 1.574, 0.534, 0.071, 0.065, white, 11);
      const n = hi ? 96 : 32;
      for (let j = 0; j < 2; j++) {
        const path = (t, edge = 0, depth = 0) => {
          const a = t * tau;
          return H(
            -1.933 + (0.68 - 0.127 * j + edge) * cos(a),
            1.562 + (0.61 - 0.123 * j + edge) * sin(a),
            depth,
          );
        };
        pipe(
          seq(n, (t) => path(t)),
          0.056,
          black,
          0,
          hi ? 12 : 6,
        );
        pipe(
          seq(n, (t) => path(t, 0, 0.054)),
          0.009,
          yellow,
          0,
          hi ? 5 : 3,
        );
        if (hi) {
          pipe(
            seq(n, (t) => path(t, 0.031, 0.045)),
            0.0035,
            white,
            0,
            4,
          );
          for (let i = 0; i < 54; i++) {
            const a = i / 54;
            const p = path(a),
              q = path(a + 0.0035);
            rod(p, q, 0.057, rubber, 0, 7);
          }
        }
      }
      for (let z of [-2.554, -1.322])
        for (let y of [1.369, 1.756]) {
          box(-1.046, y, z, 0.114, 0.062, 0.306, red, 6);
          if (hi)
            for (const d of sides)
              disc(H, z + d * 0.119, y, 0.012, 0.094, 0.01, steel, 8, 6);
        }
      pipe(
        [
          H(-1.362, 1.518),
          H(-1.283, 1.331),
          H(-1.135, 1.142),
          H(-0.925, 1.031, 0.053),
          H(-0.757, 1.038, 0.084),
        ],
        0.058,
        rubber,
        0,
        hi ? 14 : 6,
      );
      rod(H(-1.14, 1.14), H(-0.926, 1.033, 0.054), 0.072, chrome);
    }
  }
  // Roof-mounted three-stage extension ladder with paired rails and rungs.
  const levels = hi ? 3 : 2;
  for (let z of [-2.506, -1.217, -0.127]) {
    for (const s of sides) {
      box(s * 0.482, 2.356, z, 0.065, 0.462, 0.074, iron, 8);
      if (hi) rod([s * 0.445, 2.524, z], [s * 0.22, 2.151, z], 0.018, steel);
    }
    box(0, 2.542, z, 1.042, 0.066, 0.093, steel, 8);
  }
  for (let l = 0; l < levels; l++) {
    const a = 0.375 - 0.057 * l,
      y = 2.621 + 0.087 * l;
    for (const s of sides) {
      box(a * s, y, -0.945, 0.043, 0.066, 3.902, chrome, 8);
      if (hi) box(a * s, y + 0.034, -0.945, 0.023, 0.006, 3.87, iron, 8);
      for (let d of sides)
        box(s * a, y, -0.945 + d * 1.943, 0.048, 0.069, 0.044, rubber);
    }
    for (let j = 0; j < 13; j++) {
      const z = -2.767 + j * 0.297 + 0.041 * l;
      rod([-a, y, z], [a, y, z], 0.016, steel, 8, hi ? 10 : 4);
      if (hi)
        for (const s of sides)
          disc(flank(s, a), z, y, 0.012, 0.022, 0.007, chrome, 8, 6);
    }
  }
  for (let z of [-2.53, -0.11]) {
    box(0, 2.856, z, 0.819, 0.014, 0.046, dark, 6);
    for (let s of sides) box(s * 0.413, 2.708, z, 0.012, 0.305, 0.046, dark, 6);
  }
  // Rear hose reel with a wound canvas hose, handwheel, feed rollers,
  // access ladder and a polished step. All pieces stay within the rear bumper.
  const B = back(-2.842);
  pad(B, 0, 1.432, 1.739, 1.163, 0.055, 0, 0.014, iron, 8);
  pad(B, 0, 1.422, 1.675, 1.095, 0.043, 0.016, 0.009, dark, 6);
  plaque(B, 0, 1.916, 0.912, 0.225, 0.028, 1, -1);
  const reel = (x, y) => [0.154 + x, 1.317 + y];
  const [cx, cy] = reel(0, 0);
  disc(B, cx, cy, 0.429, 0.026, 0.034, iron, 8, N);
  const turns = hi ? 9 : 5;
  const spiral = seq((hi ? 42 : 20) * turns, (t) => {
    const a = tau * t * turns,
      r = 0.082 + 0.293 * t;
    return B(cx + r * cos(a), cy + r * sin(a), 0.092);
  });
  pipe(spiral, hi ? 0.016 : 0.029, [0.831, 0.743, 0.57], 0, hi ? 8 : 4, true);
  barrel(
    B,
    cx,
    cy,
    [
      [0.429, 0.045],
      [0.429, 0.127, red, 6],
      [0.41, 0.146, lip, 6],
      [0.383, 0.146, red, 6],
      [0.38, 0.126, dark, 6],
    ],
    hi ? 48 : 18,
  );
  disc(B, cx, cy, 0.102, 0.047, 0.109, red, 6, N);
  disc(B, cx, cy, 0.055, 0.156, 0.012, chrome, 8, N);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    const spoke = (r, b, d) =>
      B(cx + r * cos(a) - b * sin(a), cy + r * sin(a) + b * cos(a), d);
    quad(
      spoke(0.081, -0.033, 0.146),
      spoke(0.411, -0.016, 0.146),
      spoke(0.411, 0.016, 0.146),
      spoke(0.081, 0.033, 0.146),
      red,
      6,
    );
    if (hi)
      disc(
        B,
        cx + 0.406 * cos(a),
        cy + 0.406 * sin(a),
        0.012,
        0.148,
        0.007,
        chrome,
        8,
        6,
      );
  }
  for (let x of [-0.814, -0.388]) {
    pipe(
      [
        B(x, 0.598, 0.006),
        B(x, 0.66, 0.131),
        B(x, 2.181, 0.131),
        B(x, 2.293, 0.08),
        B(x, 2.31, -0.069),
        B(x, 2.12, -0.118),
      ],
      0.025,
      chrome,
    );
  }
  for (let j = 0; j < 6; j++)
    rod(
      B(-0.814, 0.718 + j * 0.28, 0.126),
      B(-0.388, 0.718 + j * 0.28, 0.126),
      0.022,
      steel,
    );
  box(0, 0.466, -2.921, 1.975, 0.198, 0.225, red, 6);
  box(0, 0.345, -2.935, 1.989, 0.062, 0.227, chrome, 8);
  box(0, 0.697, -2.89, 1.843, 0.199, 0.151, red, 6);
  pad(B, 0, 0.685, 0.406, 0.196, 0.018, 0.127, 0.015, black);
  plaque(B, 0, 0.684, 0.333, 0.166, 0.148, 2, -1);
  for (let s of sides) {
    pad(B, s * 0.64, 0.689, 0.489, 0.168, 0.022, 0.126, 0.021, black);
    for (let j = 0; j < 3; j++) {
      const x = s * (0.491 + j * 0.15);
      pad(
        B,
        x,
        0.688,
        0.142,
        0.128,
        0.017,
        0.15,
        0.022,
        [white, ruby, amber][j],
        11,
      );
      if (hi)
        for (let i = -3; i <= 3; i++)
          rect(B, x + i * 0.017, 0.688, 0.003, 0.104, 0.174, iron, 8);
    }
    rect(B, s * 0.569, 0.472, 0.734, 0.058, 0.193, white, 11);
    m.bulb(B(s * 0.64, 0.688, 0.195), ruby, 0.452);
    box(s * 0.768, 2.195, -2.609, 0.162, 0.157, 0.158, iron, 8);
    const beacon = (r, y) =>
      seq(hi ? 24 : 8, (t) => [
        s * 0.768 + r * cos(tau * t),
        y,
        -2.609 + r * sin(tau * t),
      ]);
    loft(
      [
        [0.091, 2.237],
        [0.109, 2.264, chrome, 8],
        [0.109, 2.283, black],
        [0.103, 2.401, ruby, 18],
        [0.081, 2.431, ruby, 18],
        [0.011, 2.443, ruby, 18],
      ],
      beacon,
    );
    strobe(B(s * 0.768, 2.361, -0.117), 0.75);
  }
  return m;
}
