import {
  wheelFinish,
  optic,
  screenTrim,
  cockpitGlass,
  bumperHardware,
  antenna,
} from "./coachwork.js?v=8";
import { mesh } from "./geometry.js?v=8";

// One metre per unit. The two LODs share the same hard points, including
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
const wheelZ = [-1.386, 1.355],
  radius = 0.343,
  arch = 0.38;

function wheel(m, s, z, hi) {
  // Revolved tire and rolled outer rim. Narrow polished edges alternate
  // with dark recesses so that the wheel reads in the reflected lights.
  const P = (x, r, a) => [s * x, radius + r * Math.cos(a), z + r * Math.sin(a)];
  const N = hi ? 56 : 12;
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
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    for (const branch of [-1, 1]) {
      const rail = (side, inset) =>
        seq(hi ? 4 : 1, (t) => {
          const z = t * t;
          return P(
            0.935 - 0.021 * Math.sin(t * Math.PI) + inset,
            0.049 + 0.184 * t,
            a +
              branch * (0.095 + 0.105 * z) +
              side * (0.118 - 0.07 * t) +
              0.102 * t,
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
      [0.35, 0.046, 0.021],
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

export function vehicle(type, detail) {
  const taxi = type === "taxi",
    hi = !!detail,
    m = mesh();
  const paint = taxi ? [0.015, 0.031, 0.042] : [0.05, 0.057, 0.082];
  const endZ = 2.048,
    deck = 0.953,
    top = taxi ? 1.586 : 1.474;
  const left = taxi ? -1.819 : -1.77,
    right = 1.173;
  const w = (y, z) =>
    0.925 -
    0.096 * ((y - 0.605) / 0.537) ** 2 -
    0.136 * (Math.max(0, Math.abs(z) - 1.76) / (endZ - 1.76)) ** 2.18 +
    0.035 * Math.exp(-((Math.abs(z) - 1.37) ** 2) / 0.215) +
    0.021 * Math.exp(-((y - 0.813) ** 2) / 0.003) -
    0.014 * Math.exp(-((y - 0.425) ** 2) / 0.013);
  const point = (s, z, y, d = 0) => [s * (w(y, z) + d), y, z];
  const body = [];
  for (const t of seq(hi ? 11 : 3, (t) => t))
    body.push([mix(-endZ, -1.816, t), 0.186]);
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
    body.push([mix(1.811, endZ, t), 0.186]);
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
    for (let z of deckPoints) {
      let points = seq(widthSteps, (t) => lip(z, 2 * t - 1));
      if (prev) strip(m, prev, points, shade(paint, dir === 1 ? 1.23 : 1.1), 6);
      prev = points;
    }
    if (hi)
      for (let s of [-1, 1]) {
        const crease = (u, d) =>
          deckPoints.map((z) => {
            const p = lip(z, s * u);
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
        0.068 * Math.exp(-((x / 0.297) ** 6) - ((y - 0.552) / 0.133) ** 6);
      if (dir > 0) reach -= 0.086 * Math.exp(-((y - 0.964) ** 2) / 0.011);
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
      : [0.312, 0.543, 0.719, deck]) {
      const row = caprow(y);
      strip(m, under, row, y < 0.29 ? black : paint, 6);
      under = row;
    }
    // At the ends of this strip the two profiles join at a single
    // point. Cap with triangles rather than a collapsed pair of quads.
    const lipColor = shade(paint, 1.5);
    const corners = [
      under[0],
      under[1],
      prev[1],
      under[widthSteps - 1],
      under[widthSteps],
      prev[widthSteps - 1],
    ];
    for (const p of corners) m.tri.push(...p, ...lipColor, 0, 0, 6);
    strip(m, under.slice(1, -1), prev.slice(1, -1), lipColor, 6);
    if (hi) bumperHardware(m, cap, dir);
    const band = (l, r, y0, y1, d, col, material = 0, count = hi ? 12 : 3) => {
      const line = (y) => seq(count, (t) => cap(mix(l, r, t), y, d));
      strip(m, line(y0), line(y1), col, material);
    };
    if (dir > 0) {
      // Recessed grille and offset horizontal slats.
      const trimRow = (v, d) =>
        seq(hi ? 28 : 8, (t) => {
          const a = t * 2 - 1;
          return cap(
            a * (0.389 + 0.151 * (1 - v)),
            0.295 + v * 0.406 + 0.018 * a * a,
            d,
          );
        });
      for (let i = 0; i < (hi ? 10 : 3); i++) {
        const n = hi ? 10 : 3;
        strip(m, trimRow(i / n, 0.012), trimRow((i + 1) / n, 0.012), black);
      }
      if (hi)
        for (let i = 0; i < 12; i++)
          strip(
            m,
            trimRow(0.04 + i * 0.081, 0.023),
            trimRow(0.057 + i * 0.081, 0.024),
            trim,
            8,
          );
      if (hi) {
        if (taxi) {
          // Individual vertical chrome blades across the commercial grille.
          for (let i = -15; i <= 15; i++) {
            const post = (dx, d) =>
              seq(8, (v) =>
                cap((i * 0.024 + dx) * (1.15 - 0.17 * v), 0.343 + 0.342 * v, d),
              );
            strip(m, post(-0.006, 0.025), post(0.001, 0.032), trim, 8);
            strip(m, post(0.001, 0.032), post(0.005, 0.028), silver, 8);
          }
        } else {
          for (const s of [-1, 1]) {
            const surround = (dx, d) =>
              seq(14, (v) =>
                cap(s * (0.54 - 0.151 * v + dx), 0.311 + 0.405 * v, d),
              );
            strip(
              m,
              surround(-0.004, 0.024),
              surround(0.009, 0.022),
              silver,
              8,
            );
            strip(m, surround(0.009, 0.022), surround(0.012, 0.009), trim, 8);
          }
        }
        const crest = (rx, ry, d) =>
          seq(34, (t) =>
            cap(rx * Math.cos(t * TAU), 0.722 + ry * Math.sin(t * TAU), d),
          );
        strip(
          m,
          crest(0.084, 0.041, 0.041),
          crest(0.075, 0.035, 0.045),
          silver,
          8,
        );
        strip(m, crest(0.075, 0.035, 0.045), crest(0.001, 0.001, 0.047), black);
        for (const s of [-1, 1]) {
          const line = (dy) =>
            seq(5, (t) => cap(s * t * 0.058, 0.702 + dy + 0.034 * t, 0.049));
          strip(m, line(0), line(0.009), silver, 8);
        }
      }
      strip(m, trimRow(1, 0.02), trimRow(1.043, 0.015), silver, 8);
      band(-0.08, 0.08, 0.677, 0.72, 0.03, black, 8, 5);
    } else {
      band(-0.62, 0.62, 0.735, 0.804, 0.009, [0.118, 0.004, 0.011]);
      band(-0.6, 0.6, 0.768, 0.782, 0.017, [0.92, 0.003, 0.009], 11);
      if (hi) {
        band(-0.566, 0.566, 0.661, 0.675, 0.022, trim, 8);
        band(-0.097, 0.097, 0.832, 0.846, 0.011, silver, 8, 7);
        for (let j = 0; j < 5; j++)
          band(
            -0.574,
            0.574,
            0.204 + j * 0.021,
            0.226 + j * 0.021,
            0.008,
            black,
          );
        for (let s of [-1, 1]) {
          // Oval chrome diffuser outlets and recessed lamps above the plate.
          const oval = (r, d) =>
            seq(24, (t) =>
              cap(
                s * (0.454 + r * 0.105 * Math.cos(t * TAU)),
                0.247 + r * 0.042 * Math.sin(t * TAU),
                d,
              ),
            );
          strip(m, oval(1, 0.012), oval(0.87, 0.028), silver, 8);
          strip(m, oval(0.87, 0.028), oval(0.03, 0.021), black);
          band(
            s * 0.085,
            s * 0.135,
            0.654,
            0.663,
            0.026,
            [0.88, 0.83, 0.71],
            11,
            3,
          );
        }
      }
    }
    // Japanese plate aspect ratio and simulated registration strokes.
    const y = 0.46;
    const plate = taxi ? [0.025, 0.105, 0.063] : [0.59, 0.626, 0.561];
    // Flat Japanese-format prop plate with embossed geometric symbols.
    const decal = (x0, x1, y0, y1, d, c, k = 0) => {
      const at = (x, t) => [x, y + t, dir * (endZ + 0.214 + d)];
      m.face(at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), c, k);
    };
    decal(-0.183, 0.183, -0.015, 0.178, 0.001, black, 8);
    decal(-0.165, 0.165, 0, 0.165, 0.004, plate);
    if (hi) {
      const ink = taxi ? [0.78, 0.737, 0.69] : [0.019, 0.096, 0.056];
      // Fictional vehicle identifiers. Glyph strokes are model geometry
      // and use the same handedness when viewed from either road direction.
      const digits = [
        "01110/10001/10001/10001/10001/10001/01110",
        "00100/01100/00100/00100/00100/00100/01110",
        "01110/10001/00001/00010/00100/01000/11111",
        "11110/00001/00001/00110/00001/00001/11110",
        "00010/00110/01010/10010/11111/00010/00010",
        "11111/10000/10000/11110/00001/00001/11110",
        "00111/01000/10000/11110/10001/10001/01110",
        "11111/10001/00001/00010/00100/00100/00100",
        "01110/10001/10001/01110/10001/10001/01110",
        "01110/10001/10001/01111/00001/00010/11100",
      ];
      const print = (symbol, x0, base, dx, dy) => {
        symbol.split("/").forEach((row, r) => {
          const b = base - r * dy;
          for (const match of row.matchAll(/1+/g)) {
            const a = x0 + match.index * dx;
            decal(
              a * dir,
              (a + match[0].length * dx) * dir,
              b,
              b + dy + 0.00035,
              0.007,
              ink,
            );
          }
        });
      };
      const reg = taxi ? "7365" : type === "ride" ? "2807" : "2618";
      [...reg].forEach((n, i) =>
        print(
          digits[n],
          [-0.103, -0.046, 0.042, 0.099][i],
          0.09,
          0.0089,
          0.011,
        ),
      );
      const classCode = taxi ? "500" : "330";
      [...classCode].forEach((n, i) =>
        print(digits[n], 0.003 + 0.022 * i, 0.142, 0.0032, 0.0044),
      );
      const label = [
        "1001111/1010100/1101111/1010101/1010010/1010101/1001001",
        "0111111/0100000/0101111/0101001/0101010/0100100/1001011",
      ];
      label.forEach((a, i) =>
        print(a, -0.061 + i * 0.03, 0.142, 0.0034, 0.0044),
      );
      print(
        "0001000/0111110/0001000/0101010/1001111/0101010/0010010",
        -0.149,
        0.078,
        0.005,
        0.007,
      );
      decal(-0.015, 0.015, 0.056, 0.064, 0.007, ink);
      for (const e of [-1, 1]) {
        const ring = (r, h) =>
          seq(12, (t) => [
            e * 0.106 + r * Math.cos(TAU * t),
            y + 0.134 + r * Math.sin(TAU * t),
            dir * (endZ + 0.214 + h),
          ]);
        strip(m, ring(0.009, 0.005), ring(0.007, 0.01), trim, 8);
        strip(m, ring(0.007, 0.01), ring(0.001, 0.011), silver, 8);
      }
    }
    for (const s of [-1, 1]) {
      const front = dir > 0;
      const lens = front ? white : red;
      const inner = front ? 0.39 : 0.289;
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
      arc(0.015, 0.97, 0.01, 0.036, lens, 0.026, 11);
      arc(0.79, 0.959, -0.06, -0.04, lens, 0.03, 11);
      if (hi) {
        arc(0.03, 0.975, 0.038, 0.049, trim, 0.018, 8);
        for (let j = 0; j < (front ? 3 : 9); j++) {
          let t = 0.076 + j * (front ? 0.235 : 0.083);
          const q = front ? 0.162 : 0.038;
          arc(t, t + q, -0.07, -0.018, shade(lens, 0.82), 0.029, 11, 3);
          arc(t, t + q, -0.019, -0.009, shade(lens, 1.63), 0.031, 11, 3);
        }
        if (front) {
          for (const q of [0.211, 0.453, 0.689]) {
            const r = 0.023 + q * 0.012;
            optic(
              m,
              cap,
              s * mix(inner, 0.728, q),
              0.766 + 0.062 * q * q - 0.026,
              0.032,
              r,
              0.87,
            );
          }
          for (let j = 0; j < 4; j++)
            arc(
              0.846 + 0.03 * j,
              0.866 + 0.03 * j,
              -0.017,
              0.004,
              [1, 0.394, 0.064],
              0.033,
              11,
              2,
            );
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
    for (let t of hi
      ? [
          0.023, 0.06, 0.098, 0.155, 0.22, 0.274, 0.322, 0.432, 0.527, 0.62,
          0.677, 0.719, 0.77, 0.81, 0.864, 0.89, 0.936, 0.97, 1,
        ]
      : [0.247, 0.638, 0.851, 1]) {
      const next = body.map(([z, b]) =>
        point(s, z, mix(b, deck, t), t === 0.719 ? 0.007 : 0),
      );
      strip(
        m,
        prev,
        next,
        shade(paint, t < 0.12 ? 0.53 : t === 0.719 ? 1.08 : 1),
        6,
      );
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
          paint,
          6,
        );
        strip(
          m,
          archLine(arch + 0.022, 0.012),
          archLine(arch + 0.032, 0.003),
          shade(paint, 1.24),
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
    for (let z of [-0.92, 0.062]) {
      if (!hi) {
        ribbon(z, z + 0.152, 0.813, 0.843, silver, 8, 2);
        continue;
      }
      const grip = (u, v, d) =>
        seq(12, (t) =>
          point(
            s,
            z + 0.078 + 0.077 * u * Math.cos(t * TAU),
            0.796 + 0.021 * v * Math.sin(t * TAU),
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
      if (s === 1) {
        // Fuel door, a folded metal lip and a thumb scallop.
        const flap = (r, d) =>
          seq(32, (t) =>
            point(
              s,
              -1.588 + 0.097 * r * Math.cos(t * TAU),
              0.806 + 0.082 * r * Math.sin(t * TAU),
              d,
            ),
          );
        strip(m, flap(1, 0.012), flap(0.946, 0.014), black);
        strip(m, flap(0.946, 0.014), flap(0.91, 0.017), shade(paint, 1.38), 6);
        strip(m, flap(0.91, 0.017), flap(0.01, 0.017), paint, 6);
      }
      // Sharp lower edge and metal return along the rocker panel.
      for (const z of [-0.913, 0.896]) {
        const oval = (r, d) =>
          seq(16, (t) =>
            point(
              s,
              z + 0.022 * r * Math.sin(t * TAU),
              0.226 + 0.013 * r * Math.cos(t * TAU),
              d,
            ),
          );
        strip(m, oval(1, 0.013), oval(0.73, 0.016), trim, 8);
        strip(m, oval(0.73, 0.016), oval(0.035, 0.017), black);
      }
      if (taxi) {
        // A fictional private-hire crest with three gold fan blades.
        const livery = (z, y, d = 0.013) => point(s, z, y, d);
        const seal = (r, d) =>
          seq(20, (t) =>
            livery(
              0.424 + r * Math.sin(t * TAU),
              0.551 + r * Math.cos(t * TAU),
              d,
            ),
          );
        strip(m, seal(0.127, 0.009), seal(0.116, 0.013), [0.86, 0.63, 0.31], 8);
        strip(
          m,
          seal(0.116, 0.013),
          seal(0.002, 0.015),
          [0.012, 0.058, 0.104],
          6,
        );
        for (const u of [-1, 0, 1]) {
          const phi = u * 0.703;
          const petal = (r, a) =>
            livery(
              0.424 + r * Math.sin(phi + a),
              0.489 + r * Math.cos(phi + a),
              0.021,
            );
          m.face(
            petal(0.021, 0),
            petal(0.124, -0.29),
            petal(0.148, 0),
            petal(0.124, 0.29),
            [0.764, 0.533, 0.217],
            8,
          );
        }
        ribbon(-0.947, 0.92, 0.317, 0.337, [0.042, 0.068, 0.135], 6);
        ribbon(-0.947, 0.92, 0.341, 0.35, [0.699, 0.499, 0.238], 8);
        // Segmented diagonal band on the rear door.
        for (let j = 0; j < 4; j++) {
          const z = -0.89 + j * 0.141;
          for (let h = 0; h < 4; h++) {
            const side = (d, t) =>
              livery(z + d + 0.164 * t, 0.359 + 0.308 * t, 0.018);
            const a = h / 4,
              b = a + 0.25;
            m.face(
              side(0.008, a),
              side(0.093, a),
              side(0.093, b),
              side(0.008, b),
              j === 3 ? [0.705, 0.458, 0.157] : [0.21, 0.388, 0.417],
              6,
            );
          }
        }
        const stripe = (y) =>
          seq(52, (t) => point(s, mix(-1.695, 1.689, t), y, 0.023));
        strip(m, stripe(0.741), stripe(0.789), [0.022, 0.091, 0.117], 6);
        strip(m, stripe(0.731), stripe(0.741), [0.69, 0.45, 0.153], 8);
      }
    }
    // Door mirrors with separate mirror face.
    m.tube(
      [s * 0.842, 1.009, 0.772],
      [s * 1.011, 1.023, 0.79],
      0.031,
      0.036,
      black,
      hi ? 9 : 4,
    );
    const mirror = (depth, scale) =>
      seq(hi ? 18 : 7, (t) => [
        s * (1.04 + 0.117 * scale * Math.sin(t * TAU)),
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
            s * (1.04 + 0.117 * t),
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
  const rearTop = taxi ? -1.146 : -0.801,
    frontTop = taxi ? 0.36 : 0.231;
  const roofW = taxi ? 0.732 : 0.701;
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
  if (hi) antenna(m, upper, paint, taxi ? -0.921 : -0.567);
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
      cockpitGlass(m, windshield, type);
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
  if (taxi) {
    // Illuminated taxi roof beacon, alternating orange and white endcaps.
    m.panel(0, top - 0.035, -0.165, 0.248, 0.06, 0.102, black);
    const ring = (r) =>
      seq(hi ? 18 : 8, (t) => [
        0.221 * r * Math.sin(t * TAU),
        top + 0.024,
        -0.165 + 0.098 * r * Math.cos(t * TAU),
      ]);
    let a = ring(1),
      b = ring(0.865).map(([x, y, z]) => [x, y + 0.126, z]);
    strip(m, a, b, [1, 0.596, 0.116], 11);
    if (hi) {
      const gasket = (r, h) => ring(r).map(([x, y, z]) => [x, y + h, z]);
      strip(m, gasket(1.076, -0.031), gasket(1.061, -0.009), black);
      strip(m, gasket(1.061, -0.009), gasket(1.048, 0.009), silver, 8);
      strip(m, gasket(1.048, 0.009), gasket(0.981, 0.011), trim, 8);
      strip(
        m,
        gasket(0.884, 0.112),
        gasket(0.876, 0.124),
        [0.866, 0.284, 0.07],
        6,
      );
      strip(m, gasket(0.874, 0.127), gasket(0.825, 0.133), silver, 8);
    }
    strip(
      m,
      b,
      ring(0.005).map(([x, y, z]) => [x, y + 0.138, z]),
      white,
    );
    if (hi) {
      // Individual strokes follow the curvature of the translucent cab sign.
      const glyphs = [
        "111/010/010/010/010",
        "010/101/111/101/101",
        "101/101/010/101/101",
        "111/010/010/010/111",
      ];
      for (let dir of [-1, 1]) {
        const at = (x, t) => [
          x,
          top + 0.024 + t * 0.126,
          -0.165 +
            dir *
              (0.099 - 0.013 * t) *
              Math.sqrt(1 - (x / (0.221 - 0.03 * t)) ** 2),
        ];
        glyphs.forEach((letter, i) =>
          letter.split("/").forEach((row, j) => {
            for (const match of row.matchAll(/1+/g)) {
              const x = dir * (-0.103 + 0.056 * i + 0.013 * match.index),
                y = x + dir * 0.013 * match[0].length;
              const v = 0.716 - j * 0.12;
              m.face(
                at(x, v),
                at(y, v),
                at(y, v + 0.124),
                at(x, v + 0.124),
                black,
              );
            }
          }),
        );
      }
    }
    m.bulb([0, top + 0.135, -0.279], warm, 0.191);
    m.bulb([0, top + 0.135, -0.061], warm, 0.191);
  }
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
  sculpt(m.tri);
  sculpt(m.light);
  // The body rake should never flatten one arc of a spinning tyre. Build
  // wheels after the shell deformation and mark the entire rotor assembly.
  for (const s of [-1, 1])
    for (const z of wheelZ) {
      const i0 = m.tri.length;
      wheel(m, s, z, hi);
      const correction = hi ? radius / 0.344 : 1;
      for (let j = i0; j < m.tri.length; j += 9) {
        m.tri[j + 1] = radius + (m.tri[j + 1] - radius) * correction;
        m.tri[j + 2] = z + (m.tri[j + 2] - z) * correction;
        m.tri[j + 6] = z;
        if (m.tri[j + 7] !== -1) m.tri[j + 7] = 1;
      }
    }
  return m;
}
