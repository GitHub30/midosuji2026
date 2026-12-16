import {
  wheelFinish,
  optic,
  screenTrim,
  cockpitGlass,
  bumperHardware,
} from "./coachwork.js?v=8";
import { mesh } from "./geometry.js?v=8";

// S210 Crown patrol saloon. The two LODs share the same hard points, including
// wheel tangency, glazing, plate recesses, trim lines and LED clusters.
const TAU = 2 * Math.PI;
const shade = (rgb, k) => rgb.map((t) => t * k);
const mix = (a, b, t) => a + (b - a) * t;
const strip = (m, pts, next, color, mat = 0) => {
  for (let i = 1; i < pts.length; i++)
    m.face(pts[i - 1], pts[i], next[i], next[i - 1], color, mat);
};
const seq = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));
const black = [0.018, 0.02, 0.031],
  rubber = [0.032, 0.033, 0.042];
const silver = [0.32, 0.335, 0.36],
  trim = [0.105, 0.115, 0.14];
const red = [1.1, 0.01, 0.017],
  warm = [1, 0.68, 0.28],
  white = [0.91, 0.97, 1.13];
const glass = [0.041, 0.057, 0.087];
const wheelZ = [-1.41, 1.44],
  radius = 0.337,
  arch = 0.38;

function wheel(m, s, z, hi) {
  // Revolved tire and rolled outer rim. Narrow polished edges alternate
  // with dark recesses so that the wheel reads in the reflected lights.
  const P = (x, r, a) => [s * x, radius + r * Math.cos(a), z + r * Math.sin(a)];
  const N = hi ? 64 : 16;
  const rings = hi
    ? [
        [0.704, 0.24],
        [0.704, 0.309],
        [0.729, 0.337],
        [0.755, 0.343],
        [0.783, 0.343],
        [0.788, 0.337],
        [0.796, 0.337],
        [0.802, 0.343],
        [0.847, 0.343],
        [0.852, 0.337],
        [0.86, 0.337],
        [0.865, 0.343],
        [0.893, 0.343],
        [0.915, 0.339],
        [0.928, 0.329],
        [0.938, 0.303],
        [0.938, 0.279],
        [0.931, 0.253],
        [0.937, 0.249],
        [0.942, 0.237],
        [0.923, 0.23],
        [0.87, 0.228],
        [0.87, 0.204],
        [0.872, 0.189],
        [0.872, 0.118],
        [0.87, 0.104],
        [0.87, 0.01],
      ]
    : [
        [0.715, 0.313],
        [0.916, 0.343],
        [0.941, 0.26],
        [0.941, 0.219],
        [0.895, 0.001],
      ];
  let prev = null;
  rings.forEach(([x, r], j) => {
    let points = seq(N, (t) => P(x, r, t * TAU));
    if (prev) {
      const chrome = hi ? j >= 18 && j <= 20 : j === 3;
      let c = chrome
        ? silver
        : hi && j === 24
          ? [0.163, 0.157, 0.145]
          : r < 0.23
            ? black
            : rubber;
      strip(
        m,
        prev,
        points,
        shade(c, hi && j === 19 ? 1.6 : 1),
        chrome ? 8 : 0,
      );
    }
    prev = points;
  });
  if (hi)
    for (let i = 0; i < N; i++) {
      const a = (i * TAU) / N;
      for (let side of [-1, 1]) {
        m.face(
          P(0.821, 0.344, a),
          P(0.821, 0.344, a + 0.027),
          P(0.821 + side * 0.08, 0.344, a + 0.105),
          P(0.821 + side * 0.08, 0.344, a + 0.064),
          black,
        );
      }
    }
  // Forged split-Y spokes with a machined face, beveled edge and dark pocket.
  for (let j = 0; j < 10; j++) {
    const a = (j * TAU) / 10;
    for (const branch of [-1, 1]) {
      const rail = (side, inset) =>
        seq(hi ? 4 : 1, (t) => {
          const z = t * t;
          return P(
            0.935 - 0.021 * Math.sin(t * Math.PI) + inset,
            0.049 + 0.184 * t,
            a +
              branch * (0.081 + 0.079 * z) +
              side * (0.09 - 0.048 * t) +
              0.007 * t,
          );
        });
      const l = rail(-1, 0),
        r = rail(1, 0);
      strip(m, l, r, silver, 8);
      if (hi) {
        strip(m, l, rail(-1.3, -0.005), [0.53, 0.52, 0.49], 8);
        strip(m, r, rail(1.25, -0.009), trim, 8);
        strip(m, rail(1.25, -0.009), rail(1.25, -0.033), black);
        strip(m, rail(-1.3, -0.005), rail(-1.3, -0.033), rubber);
      }
    }
  }
  const hub = (x, r) => seq(hi ? 24 : 8, (t) => P(x, r, t * TAU));
  strip(m, hub(0.933, 0.062), hub(0.947, 0.052), silver, 8);
  strip(m, hub(0.947, 0.052), hub(0.948, 0.021), trim, 8);
  strip(m, hub(0.948, 0.021), hub(0.949, 0.001), black);
  if (hi) {
    wheelFinish(m, P, "saloon");
    // Brake caliper, staggered rotor perforations and hub bolts.
    const fixed = m.tri.length;
    m.panel(
      s * 0.896,
      0.293,
      z - 0.158,
      0.012,
      0.134,
      0.033,
      [0.154, 0.15, 0.14],
    );
    for (let i = fixed; i < m.tri.length; i += 9) m.tri[i + 7] = -1;
    for (let j = 0; j < 25; j++) {
      const a = (j * TAU) / 25;
      const r = 0.153 + (j % 2) * 0.022;
      m.face(
        P(0.873, r - 0.006, a),
        P(0.873, r + 0.006, a),
        P(0.873, r + 0.006, a + 0.068),
        P(0.873, r - 0.006, a + 0.068),
        black,
      );
      if (j % 5 === 0) {
        m.face(
          P(0.951, 0.028, a),
          P(0.951, 0.044, a),
          P(0.951, 0.044, a + 0.43),
          P(0.951, 0.028, a + 0.43),
          silver,
          8,
        );
      }
    }
  }
}

export function patrol(hi = true) {
  const m = mesh(),
    paint = [0.82, 0.838, 0.856];
  const endZ = 2.18,
    deck = 0.955,
    top = 1.465,
    left = -1.762,
    right = 1.086;
  const label = (row, A, B, C, D, start = 0, end = 1) =>
    m.face(A, B, C, D, [1, 1, 1], 17, end, row + 1, start, row);
  const w = (y, z) =>
    0.891 -
    0.065 * ((y - 0.605) / 0.537) ** 2 -
    0.136 * (Math.max(0, Math.abs(z) - 1.76) / (endZ - 1.76)) ** 2.18 +
    0.011 * Math.exp(-((Math.abs(z) - 1.42) ** 2) / 0.215) +
    0.013 * Math.exp(-((y - 0.829) ** 2) / 0.003) -
    0.014 * Math.exp(-((y - 0.425) ** 2) / 0.013);
  const point = (s, z, y, d = 0) => [s * (w(y, z) + d), y, z];
  const body = [];
  for (const t of seq(hi ? 11 : 3, (t) => t))
    body.push([mix(-endZ, -1.861, t), 0.186]);
  for (let z of wheelZ) {
    body.push([z - arch - 0.027, 0.186]);
    body.push(
      ...seq(hi ? 22 : 7, (t) => [
        z - arch * Math.cos(t * Math.PI),
        radius + arch * Math.sin(t * Math.PI),
      ]),
    );
    body.push([z + arch + 0.027, 0.186]);
    if (hi && z < 0)
      for (let i = 0; i < 11; i++) body.push([-0.894 + i * 0.178, 0.186]);
  }
  for (const t of seq(hi ? 11 : 3, (t) => t))
    body.push([mix(1.878, endZ, t), 0.186]);
  const widthSteps = hi ? 32 : 8;
  const lip = (z, u) => {
    const t = Math.abs(
      (z - (z < 0 ? left : right)) /
        ((z < 0 ? -endZ : endZ) - (z < 0 ? left : right)),
    );
    let h = (1 - u * u) * ((z < 0 ? 0.095 : 0.083) * (1 - 0.57 * t));
    h += 0.009 * (1 - u * u) * Math.exp(-((Math.abs(u) - 0.66) ** 2) / 0.003);
    return [w(deck, z) * u, deck + h, z];
  };
  for (let dir of [-1, 1]) {
    let edge = dir * endZ;
    let start = dir < 0 ? left : right;
    let prev = null;
    const deckPoints = seq(hi ? 16 : 4, (t) => mix(start, edge, t));
    // Warp a complete row of vertices onto the two-tone bonnet boundary.
    // The outside edge stays welded to the fender in both LODs.
    function deckPoint(z, u) {
      if (dir < 0) return lip(z, u);
      const q = (z - start) / (edge - start),
        v = Math.abs(u);
      const seam =
        edge -
        mix(
          0.061 + 0.315 * v * v,
          (edge - start) * 0.25,
          Math.max(0, (v - 0.75) * 4),
        );
      return lip(
        q <= 0.75
          ? mix(start, seam, q / 0.75)
          : mix(seam, edge, (q - 0.75) * 4),
        u,
      );
    }
    for (let z of deckPoints) {
      let points = seq(widthSteps, (t) => deckPoint(z, 2 * t - 1));

      if (prev && dir > 0) {
        for (let j = 1; j < points.length; j++) {
          const x = Math.abs((2 * j - 1) / widthSteps - 1);
          const dark = z > mix(start, edge, 0.75) + 0.001;
          m.face(
            prev[j - 1],
            prev[j],
            points[j],
            points[j - 1],
            dark && x < 0.75 ? black : paint,
            6,
          );
        }
      } else if (prev) strip(m, prev, points, paint, 6);
      prev = points;
    }
    if (hi)
      for (let s of [-1, 1]) {
        const crease = (u, d) =>
          deckPoints.map((z) => {
            const p = deckPoint(z, s * u);
            p[1] += d;
            return p;
          });
        strip(m, crease(0.754, 0.003), crease(0.762, 0.003), black);
        strip(
          m,
          crease(0.762, 0.003),
          crease(0.794, 0.005),
          shade(paint, 1.22),
          6,
        );
      }
    // Squircle corners let the lamp lenses wrap onto the rear quarters.
    const cap = (x, y, d = 0) => {
      const u = x / w(y, edge),
        v = 1 - u * u;
      const shoulder = 1 - u ** 4;
      let reach = 0.22 + 0.047 * Math.exp(-((y - 0.336) ** 2) / 0.007);
      reach -= 0.048 * Math.exp(-((y - 0.191) ** 2) / 0.006);
      const plateWell =
        (dir < 0 ? 0.068 : 0) *
        Math.exp(-((x / 0.297) ** 6) - ((y - 0.552) / 0.133) ** 6);
      if (dir > 0)
        reach -=
          0.049 * Math.exp(-((y - 0.964) ** 2) / 0.011) +
          0.03 * Math.exp(-((y - 0.356) ** 2) / 0.012) +
          0.017 * Math.exp(-((y - 0.713) ** 2) / 0.004);
      else reach -= 0.028 * Math.exp(-((y - 0.625) ** 2) / 0.042);
      return [
        x,
        y,
        dir * (endZ + (0.26 * v + 0.74 * shoulder) * reach - plateWell + d),
      ];
    };
    const caprow = (y) =>
      seq(widthSteps, (t) => cap((2 * t - 1) * w(y, edge), y));
    let under = caprow(0.186);
    for (let y of hi
      ? [
          0.214,
          0.252,
          0.296,
          0.307,
          0.326,
          0.347,
          0.382,
          0.421,
          0.442,
          0.462,
          0.5,
          0.576,
          0.608,
          0.633,
          0.66,
          0.68,
          0.704,
          0.735,
          0.777,
          0.825,
          0.867,
          0.91,
          0.938,
          deck,
        ]
      : [0.312, 0.543, 0.704, 0.825, deck]) {
      const row = caprow(y);

      for (let j = 1; j < row.length; j++) {
        const x = Math.abs((row[j - 1][0] + row[j][0]) * 0.5);
        const isDark = y <= 0.704 || (dir > 0 && x < 0.51);
        m.face(
          under[j - 1],
          under[j],
          row[j],
          row[j - 1],
          isDark ? black : paint,
          6,
        );
      }
      under = row;
    }
    // At the ends of this strip the two profiles join at a single
    // point. Cap with triangles rather than a collapsed pair of quads.
    const lipColor = dir > 0 ? black : paint;
    const corners = [
      under[0],
      under[1],
      prev[1],
      under[widthSteps - 1],
      under[widthSteps],
      prev[widthSteps - 1],
    ];
    for (const p of corners) m.tri.push(...p, ...lipColor, 0, 0, 6);

    for (let j = 2; j < widthSteps; j++)
      m.face(
        under[j - 1],
        under[j],
        prev[j],
        prev[j - 1],
        dir > 0 && Math.abs(under[j][0] + under[j - 1][0]) < 1.035
          ? black
          : paint,
        6,
      );
    if (hi) bumperHardware(m, cap, dir);
    const band = (l, r, y0, y1, d, col, material = 0, count = hi ? 12 : 3) => {
      const line = (y) => seq(count, (t) => cap(mix(l, r, t), y, d));
      strip(m, line(y0), line(y1), col, material);
    };
    if (dir > 0) {
      // Flared lower intake with the stepped Crown chrome surround.
      const silhouette = [
        [0.265, 0.205],
        [0.3, 0.36],
        [0.368, 0.51],
        [0.475, 0.66],
        [0.382, 0.66],
        [0.442, 0.863],
      ];
      const at = (x, y, d) => cap(x, y, d);
      const contour = (s, e, d) =>
        silhouette.map(([x, y]) => at(s * (x + e), y, d));
      for (const s of [-1, 1]) {
        strip(m, contour(s, 0, 0.025), contour(s, 0.017, 0.027), silver, 8);
        strip(m, contour(s, 0.017, 0.027), contour(s, 0.023, 0.009), trim, 8);
        if (hi)
          strip(m, contour(s, -0.004, 0.026), contour(s, 0, 0.025), white, 8);
        band(
          s * 0.192,
          s * 0.284,
          0.346,
          0.409,
          0.03,
          [0.32, 0.009, 0.009],
          6,
          3,
        );
        band(s * 0.199, s * 0.276, 0.359, 0.401, 0.032, red, 18, 3);
        m.bulb(at(s * 0.238, 0.383, 0.044), red, 0.465, 10);
      }
      band(-0.461, 0.461, 0.857, 0.879, 0.029, silver, 8);
      band(-0.274, 0.274, 0.2, 0.218, 0.013, silver, 8);
      const limit = (y) =>
        y > 0.66
          ? 0.382 + (y - 0.66) * 0.302
          : y > 0.51
            ? 0.368 + (y - 0.51) * 0.71
            : y > 0.36
              ? 0.3 + 0.45 * (y - 0.36)
              : 0.265 + 0.226 * (y - 0.205);
      for (let j = 0; j < (hi ? 22 : 6); j++) {
        const y = 0.218 + j * (0.635 / (hi ? 22 : 6)),
          w = limit(y) - 0.012;
        band(-w, w, y, y + 0.007, 0.014, [0.073, 0.078, 0.085], 6, hi ? 12 : 6);
        if (hi)
          for (let i = -Math.floor(w / 0.038); i < Math.floor(w / 0.038); i++) {
            const x = i * 0.038;
            for (const s of [-1, 1]) {
              const end = y + 0.014 * s;
              m.face(
                at(x, y, 0.016),
                at(x + 0.019, end, 0.016),
                at(x + 0.019, end + 0.004, 0.018),
                at(x, y + 0.004, 0.018),
                trim,
                6,
              );
              m.face(
                at(x + 0.019, end, 0.016),
                at(x + 0.038, y, 0.016),
                at(x + 0.038, y + 0.004, 0.018),
                at(x + 0.019, end + 0.004, 0.018),
                trim,
                6,
              );
            }
          }
      }
      // Gilt radiating police emblem raised from a black circular plinth.
      const gold = [0.89, 0.54, 0.14],
        brass = [0.35, 0.173, 0.031];
      const star = (r, d, flare = 0) =>
        seq(hi ? 100 : 20, (t, i) => {
          const f = r + flare * (0.5 + 0.5 * Math.cos(t * TAU * 10));
          return at(f * Math.sin(t * TAU), 0.713 + f * Math.cos(t * TAU), d);
        });
      strip(m, star(0.094, 0.018), star(0.083, 0.041), black, 6);
      strip(m, star(0.083, 0.041), star(0.003, 0.046), black, 6);
      strip(m, star(0.055, 0.047, 0.022), star(0.024, 0.059), brass, 8);
      strip(m, star(0.022, 0.06), star(0.001, 0.064), gold, 8);
      for (let i = 0; i < (hi ? 32 : 12); i++) {
        const a = (i * TAU) / (hi ? 32 : 12);
        const F = (r, t, d) => at(r * Math.sin(t), 0.713 + r * Math.cos(t), d);
        const w = hi ? 0.083 : 0.168,
          r = 0.065 + 0.012 * Math.sin(10 * a);
        m.face(
          F(0.019, a - w, 0.061),
          F(r, a - w, 0.048),
          F(r, a, 0.053),
          F(0.019, a, 0.065),
          gold,
          8,
        );
        m.face(
          F(0.019, a, 0.065),
          F(r, a, 0.053),
          F(r, a + w, 0.048),
          F(0.019, a + w, 0.061),
          brass,
          8,
        );
      }
    } else {
      band(-0.636, 0.636, 0.736, 0.783, 0.009, black);
      band(-0.616, 0.616, 0.757, 0.772, 0.012, silver, 8);
      // Pair of LED ring lamps each side of the rear fascia.
      for (const s of [-1, 1]) {
        const halo = (x, y, r, d) =>
          seq(hi ? 36 : 10, (t) =>
            cap(s * (x + r * Math.sin(t * TAU)), y + r * Math.cos(t * TAU), d),
          );
        for (const x of [0.387, 0.555]) {
          let A = (r, d) => halo(x, 0.807, r, d);
          strip(m, A(0.087, 0.035), A(0.076, 0.044), [0.24, 0.004, 0.008], 6);
          strip(m, A(0.076, 0.044), A(0.061, 0.046), red, 11);
          strip(m, A(0.061, 0.046), A(0.046, 0.043), [0.49, 0.006, 0.013], 6);
          strip(m, A(0.046, 0.043), A(0.002, 0.042), [0.093, 0.005, 0.013], 7);
          if (hi)
            for (let i = 0; i < 18; i++) {
              const a = (i * TAU) / 18;
              const led = halo(
                x + 0.069 * Math.sin(a),
                0.807 + 0.069 * Math.cos(a),
                0.0045,
                0.048,
              );
              strip(
                m,
                led.slice(0, 18),
                led.slice(18, 36).reverse(),
                [1.5, 0.066, 0.043],
                11,
              );
            }
        }
        if (hi) {
          const oval = (r, d) =>
            seq(28, (t) =>
              cap(
                s * (0.54 + r * 0.082 * Math.cos(t * TAU)),
                0.239 + r * 0.033 * Math.sin(t * TAU),
                d,
              ),
            );
          strip(m, oval(1, 0.014), oval(0.861, 0.024), silver, 8);
          strip(m, oval(0.861, 0.024), oval(0.001, 0.017), black);
        }
      }
      // Rear deck lid badge and curved dark surround.
      const loop = (rx, ry, y, d) =>
        seq(hi ? 32 : 12, (t) =>
          cap(rx * Math.sin(t * TAU), y + ry * Math.cos(t * TAU), d),
        );
      strip(
        m,
        loop(0.082, 0.05, 0.853, 0.007),
        loop(0.007, 0.005, 0.853, 0.008),
        black,
        7,
      );
      for (const [a, b, c] of [
        [0.079, 0.048, 0.853],
        [0.063, 0.018, 0.87],
        [0.019, 0.044, 0.853],
      ])
        strip(
          m,
          loop(a, b, c, 0.012),
          loop(a - 0.006, b - 0.006, c, 0.014),
          silver,
          8,
        );
      const back = (x, y) => [-x, y, -2.45];
      label(
        9,
        back(-0.251, 0.41),
        back(0.251, 0.41),
        back(0.251, 0.286),
        back(-0.251, 0.286),
      );
    }
    const D = dir > 0 ? 2.449 : 2.414;
    const y = dir > 0 ? 0.425 : 0.552;
    const plate = (x, dy, d = 0) => [dir * x, y + dy, dir * (D + d)];
    m.face(
      plate(-0.185, 0.106, -0.003),
      plate(0.185, 0.106, -0.003),
      plate(0.185, -0.106, -0.003),
      plate(-0.185, -0.106, -0.003),
      black,
      6,
    );
    label(
      8,
      plate(-0.165, 0.0825),
      plate(0.165, 0.0825),
      plate(0.165, -0.0825),
      plate(-0.165, -0.0825),
    );
    for (const s of [-1, 1]) {
      const x = s * 0.106;
      m.face(
        plate(x - 0.006, 0.063, 0.001),
        plate(x + 0.006, 0.063, 0.001),
        plate(x + 0.006, 0.051, 0.001),
        plate(x - 0.006, 0.051, 0.001),
        silver,
        8,
      );
    }
    for (const s of [-1, 1]) {
      const front = dir > 0;
      const lens = front ? white : red;
      const inner = front ? 0.443 : 0.312;
      // Progressive arc with a tapered inner corner and a hooked return.
      const lensPoint = (t, b, d) => {
        const x = mix(inner, 0.728, t);
        const rise = front ? 0.062 * t * t : 0.027 * Math.sin(t * 2.12);
        const h = front ? 0.766 : 0.781;
        return cap(s * x, h + rise + b * (0.35 + 0.65 * Math.sqrt(t)), d);
      };
      const arc = (a, b, l, h, c, d, mat = 0, n = hi ? 18 : 4) => {
        const row = (y) => seq(n, (q) => lensPoint(mix(a, b, q), y, d));
        strip(m, row(l), row(h), c, mat);
      };
      arc(0, 1, -0.112, 0.057, black, 0.011);
      arc(0.02, 0.985, -0.09, 0.041, shade(lens, 0.215), 0.018, 6);
      if (front) arc(0.012, 0.97, -0.068, -0.051, lens, 0.027, 11);
      if (front) arc(0.824, 0.908, -0.047, 0.023, lens, 0.03, 11);
      if (front) {
        const projector = (r, d) =>
          seq(hi ? 28 : 9, (t) =>
            cap(
              s * (0.632 + 0.057 * r * Math.sin(TAU * t)),
              0.778 + 0.049 * r * Math.cos(TAU * t),
              d,
            ),
          );
        strip(m, projector(1.18, 0.029), projector(1, 0.034), silver, 8);
        strip(m, projector(1, 0.034), projector(0.761, 0.041), glass, 7);
        strip(m, projector(0.761, 0.041), projector(0.001, 0.046), white, 11);
        if (hi) {
          optic(m, cap, s * 0.632, 0.778, 0.047, 0.0375, 0.866);
          optic(m, cap, s * 0.534, 0.765, 0.029, 0.031, 0.882);
          for (let j = 0; j < 5; j++)
            arc(
              0.05 + 0.043 * j,
              0.075 + 0.043 * j,
              -0.028,
              0.017,
              [0.937, 0.391, 0.075],
              0.033,
              11,
              2,
            );
        }
        // The lower bumper has a narrow hooked moulding which rises to
        // meet the outer ends of the two recessed fog light housings.
        const moulding = (offset, d) =>
          seq(hi ? 22 : 7, (t) => {
            const x = 0.297 + 0.427 * t;
            const h = 0.259 + 0.103 * t ** 5 + 0.025 * t;
            return cap(x * s, h + offset, d);
          });
        strip(m, moulding(-0.018, 0.015), moulding(0, 0.023), black, 6);
        strip(m, moulding(0, 0.023), moulding(0.012, 0.025), silver, 8);
        const spot = (r, d) =>
          seq(hi ? 20 : 8, (t) =>
            cap(
              s * (0.618 + 0.061 * r * Math.sin(TAU * t)),
              0.373 + 0.034 * r * Math.cos(TAU * t),
              d,
            ),
          );
        strip(m, spot(1, 0.026), spot(0.79, 0.031), silver, 8);
        strip(m, spot(0.79, 0.031), spot(0.022, 0.032), [0.57, 0.6, 0.64], 11);
        if (hi) {
          for (let i = 0; i < 5; i++) {
            const row = (dy, d) =>
              seq(9, (t) =>
                cap(
                  s * mix(0.439 + 0.016 * i, 0.687, t),
                  0.406 + 0.022 * i + dy + 0.023 * t * t,
                  d,
                ),
              );
            strip(m, row(0, 0.015), row(0.006, 0.022), trim, 6);
            strip(m, row(0.006, 0.022), row(0.016, 0.014), black, 6);
          }
        }
      }
      if (hi) {
        arc(0.03, 0.975, 0.038, 0.049, trim, 0.018, 8);
        for (let j = 0; front && j < 2; j++) {
          let t = 0.076 + j * 0.235;
          const q = 0.162;
          arc(t, t + q, -0.07, -0.018, shade(lens, 0.82), 0.029, 11, 3);
          arc(t, t + q, -0.019, -0.009, shade(lens, 1.63), 0.031, 11, 3);
        }
        band(s * 0.548, s * 0.692, 0.34, 0.413, 0.015, black, 0, 6);
        band(
          s * 0.56,
          s * 0.683,
          0.362,
          0.376,
          0.023,
          front ? [0.39, 0.41, 0.46] : red,
          11,
          5,
        );
      }
      // Tangent continuation into the shoulders. Match the end points of the
      // face lens and quarter panel light instead of leaving a dark gap.
      const elbow = (height, depth) =>
        seq(hi ? 6 : 2, (t) => {
          const h = front ? 0.827 : 0.801;
          const p = lensPoint(1, height, depth);
          const q = point(s, dir * endZ, h + height, depth * 0.72);
          const center = [
            s * (w(q[1], edge) + depth * 0.62),
            h + height,
            dir * (endZ + depth),
          ];
          return p.map((c, j) =>
            mix(mix(c, center[j], t), mix(center[j], q[j], t), t),
          );
        });
      strip(m, elbow(-0.094, 0.022), elbow(0.037, 0.022), black);
      strip(
        m,
        elbow(-0.076, 0.033),
        elbow(0.033, 0.033),
        front ? trim : shade(red, 0.36),
        6,
      );
      strip(m, elbow(0.008, 0.041), elbow(0.034, 0.041), lens, 11);
      m.bulb(
        lensPoint(0.79, 0.01, 0.052),
        front ? [1.32, 1.49, 1.7] : [1.98, 0.007, 0.009],
        front ? 0.98 : 0.654,
        6,
      );
      if (hi) m.bulb(lensPoint(0.32, 0.011, 0.053), lens, 0.222);
    }
  }
  // Form real cutouts for the arches, with dark return flanges.
  for (let s of [-1, 1]) {
    let prev = body.map(([z, b]) => point(s, z, b));
    const base = body.map(([z, b]) => point(s, z, b, -0.199));
    strip(m, base, prev, black);

    for (const t of hi
      ? [
          0.025, 0.074, 0.151, 0.237, 0.309, 0.41, 0.545, 0.672, 0.781, 0.842,
          0.899, 0.96, 1,
        ]
      : [0.31, 0.68, 1]) {
      const next = body.map(([z, b]) => point(s, z, mix(b, 0.721, t)));
      strip(m, prev, next, black, 6);
      prev = next;
    }
    for (const h of hi
      ? [0.729, 0.749, 0.79, 0.815, 0.833, 0.855, 0.889, 0.912, 0.938, deck]
      : [0.835, deck]) {
      const next = body.map(([z]) => point(s, z, h));
      strip(m, prev, next, paint, 6);
      prev = next;
    }
    // The front and rear lens tips wrap around the tapered shoulders.
    for (let dir of [-1, 1]) {
      const sideBand = (v, d) =>
        seq(hi ? 14 : 3, (t) => {
          const z = dir * (endZ - (dir === 1 ? 0.198 : 0.315) * t);
          const y = (dir > 0 ? 0.827 : 0.801) + 0.043 * t + v * (1 - 0.96 * t);
          return point(s, z, y, d);
        });
      strip(m, sideBand(-0.082, 0.007), sideBand(0.043, 0.007), black);
      strip(
        m,
        sideBand(-0.073, 0.01),
        sideBand(0.031, 0.01),
        dir > 0 ? trim : [0.304, 0.003, 0.011],
        6,
      );
      strip(
        m,
        sideBand(0.008, 0.014),
        sideBand(0.033, 0.014),
        dir > 0 ? white : red,
        11,
      );
    }
    for (const z of wheelZ) {
      if (hi) {
        const archLine = (r, d) =>
          seq(24, (t) =>
            point(
              s,
              z - r * Math.cos(t * Math.PI),
              radius + r * Math.sin(t * Math.PI),
              d,
            ),
          );
        strip(
          m,
          archLine(arch, 0.005),
          archLine(arch + 0.022, 0.012),
          black,
          6,
        );
        strip(
          m,
          archLine(arch + 0.022, 0.012),
          archLine(arch + 0.032, 0.003),
          trim,
          6,
        );
      }
    }
    // Sill, handles and door shut lines.
    const ribbon = (za, zb, ya, yb, color, mat = 0, n = hi ? 8 : 2) => {
      const row = (y) => seq(n, (t) => point(s, mix(za, zb, t), y, 0.012));
      strip(m, row(ya), row(yb), color, mat);
    };
    ribbon(-0.956, 0.921, 0.189, 0.261, black);
    ribbon(-0.946, 0.919, 0.25, 0.268, trim, 8);
    for (let z of [-0.92, -0.025]) {
      if (!hi) {
        ribbon(z, z + 0.152, 0.883, 0.914, silver, 8, 2);
        continue;
      }
      const grip = (u, v, d) =>
        seq(12, (t) =>
          point(
            s,
            z + 0.078 + 0.077 * u * Math.cos(t * TAU),
            0.892 + 0.021 * v * Math.sin(t * TAU),
            d,
          ),
        );
      strip(m, grip(1.19, 1.37, 0.009), grip(0.01, 0.01, 0.012), black);
      strip(m, grip(1, 0.71, 0.011), grip(0.92, 0.652, 0.029), trim, 8);
      strip(m, grip(0.92, 0.652, 0.029), grip(0.01, 0.01, 0.034), silver, 8);
    }
    if (hi) {
      for (let gate of [-0.991, -0.058, 0.949]) {
        let side = (d) =>
          seq(10, (t) =>
            point(
              s,
              gate + (gate < -0.5 ? -0.353 * t ** 3 : 0) + d,
              mix(0.28, 0.943, t),
              0.009,
            ),
          );
        strip(m, side(-0.004), side(0.004), black);
      }
      ribbon(-1.812, 1.79, 0.911, 0.924, trim, 8, 22);
    }
    // Skin the labels in narrow strips so the ink follows the convex doors.
    const wrap = (row, center, width, top, h) => {
      const n = hi ? 22 : 6;
      const at = (u, v) =>
        point(s, center + s * (0.5 - u) * width, top - h * v, 0.011);
      for (let j = 0; j < n; j++) {
        let a = j / n,
          b = (j + 1) / n;
        label(row, at(a, 0), at(b, 0), at(b, 1), at(a, 1), a, b);
      }
    };
    wrap(6, -0.13, 1.38, 0.861, 0.119);
    wrap(7, -0.092, 1.414, 0.67, 0.246);
    // Small enamel medallion on the leading edge of each front door.
    const shield = (u, v, d = 0.015) => point(s, 0.767 + u, 0.577 + v, d);
    const ring = (r, d) =>
      seq(hi ? 48 : 12, (t) =>
        shield(r * Math.sin(TAU * t), r * Math.cos(TAU * t) * 1.16, d),
      );
    strip(m, ring(0.131, 0.013), ring(0.119, 0.017), [0.71, 0.495, 0.17], 8);
    strip(m, ring(0.119, 0.017), ring(0.086, 0.018), [0.086, 0.14, 0.298], 6);
    strip(m, ring(0.086, 0.018), ring(0.001, 0.018), paint, 6);
    if (hi)
      for (let j = 0; j < 24; j++) {
        let a = (j * TAU) / 24;
        const at = (r, t) =>
          shield(r * Math.sin(t), r * Math.cos(t) * 1.16, 0.021);
        m.face(
          at(0.017, a),
          at(0.077, a),
          at(0.077, a + 0.123),
          at(0.017, a + 0.123),
          [0.75, 0.45, 0.125],
          8,
        );
      }
    // Secondary observer mirror, mounting neck and perimeter gasket.
    if (hi) {
      const extra = (z, r) =>
        seq(20, (t) => [
          s * (0.93 + r * 0.055 * Math.sin(TAU * t)),
          1.177 + r * 0.032 * Math.cos(TAU * t),
          0.785 + z,
        ]);
      strip(m, extra(-0.021, 1), extra(-0.022, 0.001), silver, 7);
      strip(m, extra(-0.021, 1), extra(0.011, 1.06), black, 6);
      strip(m, extra(0.011, 1.06), extra(0.039, 0.011), black, 6);
      m.tube(
        [s * 0.933, 1.1, 0.78],
        [s * 0.933, 1.15, 0.78],
        0.012,
        0.014,
        black,
        8,
      );
    }

    // Door mirrors with separate mirror face.
    m.tube(
      [s * 0.842, 1.009, 0.772],
      [s * 0.94, 1.023, 0.79],
      0.031,
      0.036,
      black,
      hi ? 9 : 4,
    );
    const mirror = (depth, scale) =>
      seq(hi ? 18 : 7, (t) => [
        s * (0.957 + 0.094 * scale * Math.sin(t * TAU)),
        1.068 + 0.064 * scale * Math.cos(t * TAU),
        0.772 + depth - 0.033 * scale * Math.sin(t * TAU),
      ]);
    let shape = hi
      ? [
          [-0.043, 1],
          [-0.018, 1.056],
          [0.014, 1.015],
          [0.049, 0.835],
          [0.069, 0.64],
          [0.078, 0.333],
          [0.081, 0.01],
        ]
      : [
          [-0.043, 1],
          [0.038, 0.88],
          [0.081, 0.01],
        ];
    for (let i = 1; i < shape.length; i++)
      strip(
        m,
        mirror(...shape[i - 1]),
        mirror(...shape[i]),
        i === 1 ? black : paint,
        i === 1 ? 0 : 6,
      );
    if (hi) {
      // Swept light guide moulded into the painted mirror housing.
      const guide = (a, b, h, d) =>
        seq(8, (q) => {
          const t = mix(a, b, q),
            depth = 0.082 - 0.059 * t ** 2;
          return [
            s * (0.957 + 0.094 * t),
            1.054 + 0.011 * t + h,
            0.772 + depth - 0.033 * t + d,
          ];
        });
      strip(
        m,
        guide(-0.672, 0.949, -0.005, 0),
        guide(-0.672, 0.949, 0.011, 0),
        black,
      );
      for (let i = 0; i < 7; i++) {
        const t = -0.615 + i * 0.218;
        strip(
          m,
          guide(t, t + 0.199, 0, 0.004),
          guide(t, t + 0.199, 0.006, 0.004),
          [0.714, 0.528, 0.274],
          8,
        );
      }
    }
    strip(m, mirror(-0.043, 1), mirror(-0.045, 0.897), black);
    strip(
      m,
      mirror(-0.045, 0.897),
      mirror(-0.044, 0.008),
      [0.109, 0.118, 0.13],
      7,
    );
  }
  m.face(
    [-0.79, 0.185, -2.12],
    [0.79, 0.185, -2.12],
    [0.79, 0.185, 2.12],
    [-0.79, 0.185, 2.12],
    black,
  );
  // Curved roof, rear glass, A/B/C pillars and side glazing. The two
  // profiles differ in roof height and the rake of the back light.
  const rearTop = -0.91,
    frontTop = 0.24,
    roofW = 0.695;
  const upper = (u, z) => {
    const f = (z - rearTop) / (frontTop - rearTop);
    const a = (f - 0.454) * 2;
    const tip = u ** 6;
    return [
      u * (roofW - 0.037 * a * a),
      top - 0.048 * u * u - 0.068 * tip - 0.059 * a * a,
      z + (1 - 2 * f) * tip * 0.107,
    ];
  };
  let prev = null;
  for (let z of seq(hi ? 16 : 3, (t) => mix(rearTop, frontTop, t))) {
    const row = seq(widthSteps, (t) => upper(2 * t - 1, z));
    if (prev) strip(m, prev, row, shade(paint, 1.073), 6);
    prev = row;
  }
  const loft = (lo, up, t) => {
    const p = lo.map((v, k) => mix(v, up[k], t));
    p[1] += (up[1] - lo[1]) * 0.19 * Math.sin(t * Math.PI);
    return p;
  };
  for (let dir of [-1, 1]) {
    const windshield = (u, t, d = 0) => {
      const lo = lip(dir === 1 ? right : left, u),
        up = upper(u, dir === 1 ? frontTop : rearTop);
      const p = loft(lo, up, t);
      p[2] += dir * (d + 0.032 * (1 - u * u) * Math.sin(Math.PI * t));
      p[0] += Math.sign(u) * 0.042 * u ** 6 * Math.sin(Math.PI * t);
      return p;
    };
    if (hi && dir > 0) {
      screenTrim(m, windshield);
      cockpitGlass(m, windshield, "patrol");
    }
    const bands = hi
      ? [
          0, 0.025, 0.056, 0.118, 0.18, 0.217, 0.264, 0.32, 0.36, 0.432, 0.526,
          0.583, 0.64, 0.72, 0.77, 0.84, 0.88, 0.918, 0.93, 0.952, 0.979, 1,
        ]
      : [0, 0.096, 0.51, 0.897, 1];
    // The frame and glazing share boundary vertices. This avoids a second
    // overlapping pillar surface disappearing into the window at grazing angles.
    const opening = dir < 0 ? 0.826 : 0.926;
    const sections = hi
      ? [
          [-1, -0.9, 4, 6],
          [-0.9, -0.78, 1, 0],
          [-0.78, 0.78, 24, 7],
          [0.78, 0.9, 1, 0],
          [0.9, 1, 4, 6],
        ]
      : [
          [-1, -0.78, 1, 6],
          [-0.78, 0.78, 6, 7],
          [0.78, 1, 1, 6],
        ];
    const bound = (u, t) => {
      const e = 2 * t - 1;
      const a = opening - (1 - opening) * 0.49 * e ** 6;
      return (
        Math.sign(u) *
        (Math.abs(u) === 1 ? 1 : a + (Math.abs(u) > 0.85 ? 0.013 : 0))
      );
    };
    for (const [l, r, n, k] of sections) {
      const line = (t) =>
        seq(n, (v) => windshield(mix(bound(l, t), bound(r, t), v), t));
      for (let j = 1; j < bands.length; j++) {
        const lo = bands[j - 1],
          up = bands[j];
        const rim = j === 1 || j === bands.length - 1;
        const shadow = j === 2 || j === bands.length - 2;
        const material = rim ? 6 : shadow && hi && k === 7 ? 0 : k;
        strip(
          m,
          line(lo),
          line(up),
          material === 6
            ? paint
            : material === 0
              ? black
              : shade(glass, 0.61 - 0.33 * lo),
          material,
        );
      }
    }
    if (hi)
      for (let s of [-1, 1]) {
        // The forward view is supplied by cockpitGlass.
        if (dir > 0) continue;
        const pad = (t, k) =>
          seq(11, (v) =>
            windshield(
              s * (0.389 + k * (v - 0.5)),
              t - 0.049 * (2 * v - 1) ** 4,
              0.009,
            ),
          );
        strip(
          m,
          pad(0.097, 0.526),
          pad(0.241, 0.499),
          [0.009, 0.013, 0.019],
          6,
        );
        strip(m, pad(0.241, 0.499), pad(0.365, 0.444), [0.012, 0.014, 0.02], 6);
        strip(
          m,
          pad(0.361, 0.166),
          pad(0.412, 0.151),
          [0.018, 0.017, 0.023],
          6,
        );
        strip(m, pad(0.406, 0.294), pad(0.503, 0.285), [0.011, 0.013, 0.02], 6);
        strip(
          m,
          pad(0.503, 0.285),
          pad(0.569, 0.253),
          [0.012, 0.014, 0.022],
          6,
        );
        strip(
          m,
          pad(0.569, 0.253),
          pad(0.577, 0.227),
          [0.031, 0.033, 0.048],
          6,
        );
      }
    if (dir < 0) {
      if (hi)
        for (let t = 0.22; t < 0.886; t += 0.091) {
          const line = (y) =>
            seq(24, (q) => windshield(q * 1.58 - 0.79, y, 0.011));
          strip(m, line(t), line(t + 0.002), [0.128, 0.075, 0.052], 6);
        }
      const stop = (t) =>
        seq(8, (q) => windshield(q * 0.358 - 0.179, t, 0.017));
      strip(m, stop(0.08), stop(0.114), red, 11);
      m.bulb(windshield(0, 0.096, 0.052), red, 0.298);
    }
  }
  for (let s of [-1, 1]) {
    const side = (a, t, d = 0) => {
      const lo = point(s, mix(left, right, a), deck),
        up = upper(s, mix(rearTop, frontTop, a));
      const p = loft(lo, up, t);
      p[0] += s * (d + 0.042 * Math.sin(Math.PI * t));
      return p;
    };
    const keyA = hi
      ? [
          0, 0.044, 0.08, 0.106, 0.133, 0.159, 0.19, 0.222, 0.258, 0.308, 0.338,
          0.392, 0.452, 0.508, 0.553, 0.584, 0.637, 0.68, 0.716, 0.766, 0.805,
          0.853, 0.896, 0.912, 0.948, 0.958, 0.983, 1,
        ]
      : [0, 0.159, 0.508, 0.553, 0.948, 1];
    const keyT = hi
      ? [
          0, 0.039, 0.056, 0.084, 0.13, 0.22, 0.34, 0.46, 0.53, 0.62, 0.725,
          0.796, 0.831, 0.865, 0.892, 0.921, 0.943, 0.967, 1,
        ]
      : [0, 0.08, 0.461, 0.86, 1];
    const panel = (a, t, d = 0) => {
      // Inset corner glass with an upswept lower edge and a bowed C pillar.
      const sail = Math.max(0, 1 - a / 0.48) ** 3;
      const e = 2 * t - 1;
      const v = t + t * (1 - t) * (0.084 + sail * 0.72);
      const u =
        a +
        (1 - a) * a * (0.27 * e ** 4 * (0.58 - a) + 0.189 * (1 - a) * (1 - t));
      return side(u, v, d);
    };
    for (let j = 1; j < keyA.length; j++) {
      const a = keyA[j - 1],
        b = keyA[j],
        post = a >= 0.508 && b <= 0.553,
        pillar = a < 0.159 || a >= 0.948;
      for (let i = 1; i < keyT.length; i++) {
        let t = keyT[i - 1],
          y = keyT[i],
          rim = i === 1 || i === keyT.length - 1,
          seal = hi && (i === 2 || i === keyT.length - 2);
        let mat = pillar ? 6 : rim ? 8 : post || seal ? 0 : 7;
        let c = pillar
          ? paint
          : rim
            ? silver
            : post || seal
              ? black
              : shade(glass, 0.55 + t * 0.39);
        m.face(panel(a, t), panel(b, t), panel(b, y), panel(a, y), c, mat);
      }
    }
    if (hi) {
      // Chrome window surround, quarter-light divider, dim headrests.
      const seam = (u, d) => seq(18, (t) => panel(u, 0.044 + t * 0.912, d));
      strip(m, seam(0.159, 0.005), seam(0.17, 0.005), silver, 8);
      strip(m, seam(0.231, 0.005), seam(0.241, 0.005), black);
      strip(m, seam(0.934, 0.005), seam(0.948, 0.005), black);
      for (let u of [0.354, 0.632]) {
        const cushion = (a, t) =>
          seq(6, (v) =>
            panel(u + (v - 0.5) * a, t - 0.07 * (2 * v - 1) ** 6, 0.008),
          );
        strip(
          m,
          cushion(0.122, 0.125),
          cushion(0.075, 0.47),
          [0.011, 0.016, 0.023],
          6,
        );
        strip(
          m,
          cushion(0.056, 0.455),
          cushion(0.096, 0.69),
          [0.018, 0.02, 0.031],
          6,
        );
      }
    }
  }
  beacon(m, hi, top);
  // A continuous shoulder, trunk kick and tapered front. Apply the same
  // deformation to trim, lighting and bodywork to keep the skin closed.
  const ramp = (t) => Math.min(1, Math.max(0, t));
  const ease = (v) => {
    const u = ramp(v);
    return u * u * (3 - 2 * u);
  };
  const sculpt = (buffer) => {
    for (let i = 0; i < buffer.length; i += 9) {
      const x = Math.abs(buffer[i]),
        y = buffer[i + 1],
        z = buffer[i + 2];
      const shoulder =
        ease((y - 0.723) / 0.224) * (1 - ease((y - 0.95) / 0.429));
      const flank = ease((x - 0.514) / 0.408);
      const belt =
        0.051 * ease((-z - 0.724) / 1.169) - 0.097 * ease((z - 0.897) / 1.363);
      const rake = ease((y - 0.32) / 0.592);
      buffer[i + 1] +=
        rake * (belt - 0.051 * flank * shoulder) -
        0.023 * ease((Math.abs(z) - 1.846) / 0.376) * shoulder;
      buffer[i] -=
        Math.sign(buffer[i]) *
        (0.039 * flank * shoulder +
          0.047 *
            ease((Math.abs(z) - 1.787) / 0.396) *
            ease((x - 0.368) / 0.466));
      buffer[i + 2] -=
        Math.sign(z) *
        (0.111 *
          ease((x - 0.532) / 0.331) *
          ease((Math.abs(z) - 1.688) / 0.748) +
          0.039 *
            ease((y - 0.821) / 0.122) *
            ease((Math.abs(z) - 1.937) / 0.277));
    }
  };
  if (hi) {
    // Low roof radio mount with insulating base and a tapered whip.
    const base = upper(0, -0.671);
    const ring = (r, h) =>
      seq(20, (t) => [
        base[0] + r * Math.cos(t * TAU),
        base[1] + h,
        base[2] + r * Math.sin(t * TAU),
      ]);
    strip(m, ring(0.052, -0.012), ring(0.047, 0.012), black);
    strip(m, ring(0.047, 0.012), ring(0.044, 0.02), silver, 8);
    strip(m, ring(0.044, 0.02), ring(0.015, 0.045), black);
    m.tube(
      [0, base[1] + 0.044, base[2]],
      [0, base[1] + 0.082, base[2] - 0.021],
      0.017,
      0.012,
      black,
      12,
    );
    m.tube(
      [0, base[1] + 0.082, base[2] - 0.021],
      [0, base[1] + 0.248, base[2] - 0.121],
      0.005,
      0.003,
      black,
      8,
    );
  }
  sculpt(m.tri);
  sculpt(m.light);

  for (let j = 0; j < m.tri.length; j += 9)
    if (m.tri[j + 8] !== 17) {
      m.tri[j + 6] = 0;
      m.tri[j + 7] = 0;
    }
  for (const s of [-1, 1])
    for (const z of wheelZ) {
      const start = m.tri.length;
      wheel(m, s, z, hi);
      for (let j = start; j < m.tri.length; j += 9) {
        m.tri[j] -= s * 0.049;
        const tyre = hi ? 0.344 : 0.343;
        m.tri[j + 1] = radius + ((m.tri[j + 1] - radius) * radius) / tyre;
        m.tri[j + 2] = z + ((m.tri[j + 2] - z) * radius) / tyre;
        m.tri[j + 6] = z;
        m.tri[j + 7] = m.tri[j + 7] === -1 ? 0 : 1;
      }
    }
  return m;
}

// Swept-back emergency light bar. Raised feet meet the curved roof and
// the aluminium rail carries a moulded lens on each side of the centre.
function beacon(m, hi, top) {
  const darkRed = [0.265, 0.003, 0.012],
    scarlet = [0.69, 0.009, 0.018];
  const y = top + 0.054;
  for (let s of [-1, 1]) {
    for (let z of [-0.288, -0.14]) {
      m.panel(
        s * 0.43,
        top - 0.057,
        z,
        0.05,
        0.108,
        0.052,
        [0.81, 0.816, 0.83],
      );
      m.panel(s * 0.43, top - 0.046, z, 0.066, 0.012, 0.062, black);
    }
    const center = (t) => -0.074 - 0.249 * Math.hypot(0.085, t);
    const lens = (t, h, k, face) => {
      const r = 0.154 * k;
      const end = Math.max(0, (t - 0.84) / 0.16);
      return [
        s * (0.576 * t + 0.055 * k * end),
        y + h,
        center(t) + face * r * Math.sqrt(Math.max(0, 1 - end * end)),
      ];
    };
    const sections = hi
      ? [
          [0, 0.82, trim, 8],
          [0.017, 0.936, black, 6],
          [0.027, 0.974, silver, 8],
          [0.033, 1, darkRed, 6],
          [0.068, 0.994, scarlet, 18],
          [0.082, 1, red, 18],
          [0.088, 1.016, darkRed, 6],
          [0.096, 1, scarlet, 6],
          [0.127, 0.914, red, 18],
          [0.147, 0.818, scarlet, 18],
          [0.157, 0.72, darkRed, 6],
        ]
      : [
          [0, 0.82, trim, 8],
          [0.023, 1, black, 6],
          [0.121, 0.951, red, 18],
          [0.157, 0.72, darkRed, 6],
        ];
    const line = (h, k, sign) => seq(hi ? 32 : 9, (t) => lens(t, h, k, sign));
    for (let face of [-1, 1]) {
      for (let i = 1; i < sections.length; i++) {
        const [a, b] = sections[i - 1],
          [h, k, c, mat] = sections[i];
        strip(m, line(a, b, face), line(h, k, face), c, mat);
      }
      for (let t of [0.24, 0.52, 0.852])
        m.bulb(
          lens(t, 0.095, 1.045, face),
          [2.22, 0.008, 0.017],
          t === 0.852 ? 0.823 : 0.58,
          10,
        );
      if (hi) {
        for (let j = 4; j <= 18; j++) {
          const t = j * 0.05;
          const rail = (a, d) => seq(4, (q) => lens(t + q * 0.042, a, d, face));
          strip(
            m,
            rail(0.046, 1.027),
            rail(0.081, 1.03),
            [1, 0.018, 0.018],
            18,
          );
          strip(
            m,
            rail(0.047, 1.033),
            rail(0.053, 1.033),
            [1.68, 0.16, 0.105],
            18,
          );
          strip(
            m,
            rail(0.103, 0.998),
            rail(0.121, 0.967),
            [1.31, 0.041, 0.018],
            18,
          );
        }
        for (let j = 0; j < 13; j++) {
          const h = 0.038 + j * 0.008;
          const row = (dh, k) =>
            seq(6, (t) => lens(t * 0.186, h + dh, k, face));
          strip(m, row(0, 1.052), row(0.004, 1.056), darkRed, 6);
          strip(m, row(0.004, 1.056), row(0.007, 1.035), black);
        }
      }
    }
    // Split each cap midway to keep a rounded single point at the end.
    for (let [h, k, c, mat] of [
      [0, 0.82, black, 6],
      [0.157, 0.72, scarlet, 6],
    ]) {
      let a = line(h, k, 1),
        b = line(h, k, -1);
      const last = a.pop();
      b.pop();
      strip(m, a, b, c, mat);
      for (const point of [a.at(-1), b.at(-1), last])
        m.tri.push(...point, ...c, 0, 0, mat);
    }
  }
  if (hi) {
    m.tube(
      [0, top - 0.047, -0.718],
      [0, top + 0.012, -0.718],
      0.04,
      0.023,
      black,
      12,
    );
    m.tube(
      [0, top + 0.012, -0.718],
      [0, top + 0.376, -0.996],
      0.006,
      0.002,
      trim,
      8,
    );
    m.tube(
      [0, top + 0.373, -0.993],
      [0, top + 0.381, -1],
      0.004,
      0.004,
      black,
      8,
    );
  }
}
