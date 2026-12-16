// Custom two-tone grand tourer. Forward is +Z, dimensions in metres.
// The tyres rotate about [±0.867, 0.343, 1.355 or -1.386].
import { vehicle } from "./cars.js?v=8";

const lacquer = [0.906, 0.219, 0.027],
  burnt = [0.52, 0.086, 0.014],
  black = [0.013, 0.014, 0.021],
  graphite = [0.047, 0.052, 0.073],
  titanium = [0.22, 0.24, 0.265],
  bright = [0.59, 0.607, 0.644],
  ember = [0.81, 0.008, 0.014],
  lens = [0.26, 0.003, 0.009];
const TAU = 2 * Math.PI;
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const tint = (rgb, s) => rgb.map((c) => c * s);
function smooth(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

// Widen the hips, undercut the doors and lower the upper glasshouse into a
// fastback. This is applied to all trim, lighting and seams at the same time.
function skin(x, y, z) {
  let u = Math.abs(x);
  const flank = smooth(u / 0.72),
    haunch = Math.exp(-((Math.abs(z) - 1.37) ** 2) / 0.32);
  const belt = smooth((y - 0.7) / 0.26);
  const roof = smooth((y - 0.948) / 0.526);
  const arch = 0.045 + 0.028 * haunch + 0.026 * haunch * belt;
  const inset =
    0.046 *
    Math.exp(-((y - 0.411) ** 2) / 0.032) *
    Math.exp(-((z - 0.24) ** 2) / 0.85);
  return [
    x + Math.sign(x) * flank * (arch - inset - 0.105 * roof),
    y -
      0.054 * belt -
      0.091 * roof +
      0.039 * haunch * flank * belt -
      0.026 * smooth((z - 0.74) / 1.43) * belt,
    z - 0.128 * roof + 0.092 * smooth((z - 1.79) / 0.49),
  ];
}

export function ride(hi = true) {
  const m = vehicle("ride", hi),
    t = m.tri,
    lights = m.light;
  const count = hi ? 48 : 18;
  // Mark whole triangles. A wheel well or sill touching a tyre must not
  // inherit its rotation, and brake calipers remain fixed on their carriers.
  for (let i = 0; i < t.length; i += 27) {
    let mat = t[i + 8],
      r = t[i + 3],
      g = t[i + 4],
      b = t[i + 5];
    const z0 = t[i + 6];
    const wheel = Math.abs(z0) > 1.1;
    const caliper = wheel && t[i + 7] === -1;
    const paint =
      mat === 6 &&
      Math.abs(g - 1.14 * r) < 0.00001 &&
      Math.abs(b - 1.64 * r) < 0.00001;
    const panorama =
      paint &&
      Math.abs(r - 0.05365) < 1e-6 &&
      Math.abs((t[i] + t[i + 9] + t[i + 18]) / 3) < 0.528;
    const stop = mat === 11 && t[i + 2] < 0 && g < 0.06;
    let col = null;
    if (panorama) {
      col = [0.029, 0.042, 0.068];
      mat = 7;
    } else if (paint) col = tint(lacquer, r / 0.05);
    else if (stop) col = tint(ember, t[i + 1] > 1 ? 0.53 : 0.92);
    else if (caliper) col = [0.77, 0.115, 0.012];
    else if (wheel && mat === 8) col = [r * 0.94, g * 0.76, b * 0.57];
    for (let j = i; j < i + 27; j += 9) {
      const p = wheel
        ? [t[j] + 0.046 * Math.sign(t[j]), t[j + 1], t[j + 2]]
        : skin(t[j], t[j + 1], t[j + 2]);
      t[j] = p[0];
      t[j + 1] = p[1];
      t[j + 2] = p[2];
      if (col) {
        t[j + 3] = col[0];
        t[j + 4] = col[1];
        t[j + 5] = col[2];
      }
      t[j + 6] = wheel && !caliper ? z0 : 0;
      t[j + 7] = wheel && !caliper ? 1 : stop ? 2 : 0;
      t[j + 8] = mat;
    }
  }
  // Keep the headlamps and the high-mounted centre stop light. Outer stop
  // light points are placed on the new optical path below.
  let keep = 0;
  for (let j = 0; j < lights.length; j += 9) {
    const [x, y, z] = skin(lights[j], lights[j + 1], lights[j + 2]);
    if (z < 0 && y < 0.95) continue;
    lights[keep] = x;
    lights[keep + 1] = y;
    lights[keep + 2] = z;
    for (let k = 3; k <= 8; k++) lights[keep + k] = lights[j + k];
    if (z < 0) {
      lights[keep + 3] = 0.44;
      lights[keep + 8] = 9;
    }
    keep += 9;
  }
  lights.length = keep;

  // UVs are reserved for motion flags. Offsets on the light stream still
  // carry the phase and screen size expected by the point-sprite pass.
  function face(a, b, c, d, color, mat = 0, stop = false) {
    const mode = stop ? 2 : 0;
    m.face(a, b, c, d, color, mat, 0, mode, 0, mode);
  }
  function strip(p, q, color, mat = 0, stop = false) {
    for (let j = 1; j < p.length; j++)
      face(p[j - 1], p[j], q[j], q[j - 1], color, mat, stop);
  }
  function section(profiles, rails) {
    let prev;
    for (const [a, b, c, k, stop] of profiles) {
      const next = rails(a, b);
      if (prev) strip(prev, next, c, k, stop);
      prev = next;
    }
  }

  // The airfoil sweeps forward over the outer haunches. A folded metallic
  // edge and two sculpted mounting feet resolve the silhouette from above.
  const foil = (v, h) =>
    line(count, (t) => {
      const u = 2 * t - 1;
      return [
        0.872 * u,
        1.073 + h + 0.059 * u ** 4 + 0.011 * Math.cos(u * TAU),
        -2.224 + 0.202 * u ** 4 + v * (1 - 0.38 * u ** 2),
      ];
    });
  const wing = [
    [0.164, 0],
    [0.158, 0.021, graphite, 6],
    [0.139, 0.029, lacquer, 6],
    [0.075, 0.037, lacquer, 6],
    [-0.021, 0.061, lacquer, 6],
    [-0.046, 0.075, graphite, 6],
    [-0.054, 0.074, titanium, 8],
    [-0.053, 0.048, black, 6],
    [0.022, 0.012, black, 6],
    [0.127, -0.003, graphite, 6],
    [0.164, 0, graphite, 6],
  ];
  section(wing, foil);
  for (const s of [-1, 1]) {
    const end = (v, h) => foil(v, h)[s > 0 ? count : 0];
    const foot = (y, d) =>
      line(hi ? 20 : 8, (t) => [
        s * (0.499 + 0.034 * Math.cos(TAU * t) + 0.082 * (y - 0.94)),
        y,
        -2.05 - 0.46 * (y - 0.94) + d * Math.sin(TAU * t),
      ]);
    section(
      [
        [0.882, 0.108],
        [0.95, 0.103, black],
        [0.973, 0.098, titanium, 8],
        [1, 0.071, graphite, 6],
        [1.078, 0.066, black, 6],
        [1.105, 0.092, graphite, 8],
      ],
      foot,
    );
    const cap = (w) =>
      line(hi ? 18 : 7, (t) => {
        const a = t * TAU;
        const [x, y, z] = end(
          0.053 + 0.116 * Math.cos(a),
          0.028 + 0.057 * Math.sin(a) - 0.025 * Math.cos(a),
        );
        return [x + s * w, y, z];
      });
    strip(cap(-0.007), cap(0.007), titanium, 8);
    strip(
      cap(0.007),
      cap(0.008).map((p) => [
        p[0],
        1.174 + (p[1] - 1.174) * 0.008,
        -1.975 + (p[2] + 1.975) * 0.008,
      ]),
      graphite,
      6,
    );
  }

  // Deep rear mask with a continuous ribbon and pairs of slender blades.
  // The red lines have separate side walls, reflectors and luminous faces.
  function tail(s, u, v, d) {
    const x = u * 0.795;
    const curl = u ** 4;
    return [
      s * x,
      0.786 +
        0.068 * curl +
        0.011 * Math.sin(u * Math.PI) +
        v * (1 - 0.58 * curl ** 3),
      -2.323 + 0.071 * u * u + 0.245 * curl - d,
    ];
  }
  for (const s of [-1, 1]) {
    const band = (
      u0,
      u1,
      v0,
      v1,
      d,
      color,
      mat,
      stop = false,
      n = hi ? 32 : 12,
    ) => {
      const row = (v) => line(n, (t) => tail(s, u0 + t * (u1 - u0), v, d));
      strip(row(v0), row(v1), color, mat, stop);
    };
    section(
      [
        [-0.087, -0.055],
        [-0.085, -0.008, graphite, 6],
        [-0.079, 0, titanium, 8],
        [-0.067, 0.002, black],
        [0.061, 0.002, black],
        [0.074, 0.001, graphite, 6],
        [0.08, -0.012, burnt, 6],
        [0.082, -0.064, lacquer, 6],
      ],
      (v, d) => line(hi ? 32 : 12, (t) => tail(s, t, v, d)),
    );
    section(
      [
        [-0.002, 0.003],
        [0.008, 0.013, lens, 6],
        [0.011, 0.016, ember, 11, true],
        [0.027, 0.016, [1.03, 0.019, 0.012], 11, true],
        [0.031, 0.013, ember, 11, true],
        [0.041, 0.002, lens, 6],
      ],
      (v, d) => line(hi ? 32 : 12, (t) => tail(s, t, v, d)),
    );
    const cells = hi ? 21 : 10;
    for (let i = 0; i < cells; i++) {
      const u = 0.302 + (i * 0.664) / cells;
      const blade = (v, d) =>
        line(hi ? 3 : 1, (t) =>
          tail(s, u + (0.552 * t) / cells + v * 0.19, v, d),
        );
      const lower = -0.029 - 0.026 * Math.sin((Math.PI * i) / cells);
      section(
        [
          [lower - 0.004, 0.004],
          [lower, 0.016, lens, 6],
          [lower * 0.45, 0.021, ember, 11, true],
          [-0.012, 0.017, [1, 0.012, 0.021], 11, true],
          [-0.008, 0.004, lens, 6],
        ],
        blade,
      );
    }
    band(0.295, 0.978, -0.068, -0.062, 0.008, graphite, 8);
    // A pair of machined, inset chevrons in the central blackout.
    for (let j = 0; j < 2; j++) {
      const row = (v) =>
        line(hi ? 8 : 3, (t) =>
          tail(
            s,
            0.128 * t,
            -0.062 + j * 0.019 + 0.027 * Math.pow(t, 0.72) + v,
            0.013 + 0.005 * (1 - t),
          ),
        );
      strip(row(0), row(0.006), bright, 8);
      strip(row(0.006), row(0.01), titanium, 8);
    }
    for (let u of [0.23, 0.39, 0.54, 0.67, 0.81, 0.935]) {
      m.bulb(
        tail(s, u, 0.018, 0.03),
        [0.58, 0.005, 0.008],
        u === 0.81 ? 0.425 : 0.181,
        9,
      );
    }
    {
      // Recessed flank intakes and brushed metal vanes.
      const duct = (depth, r) =>
        line(hi ? 32 : 12, (t) => {
          const a = TAU * t;
          const z = 0.758 + 0.13 * r * Math.cos(a) + 0.061 * r * Math.sin(a);
          const y = 0.558 + 0.195 * r * Math.sin(a);
          return skin(s * (0.931 + depth - 0.02 * Math.sin(a) ** 2), y, z);
        });
      section(
        [
          [0.009, 1.08],
          [0.032, 1, burnt, 6],
          [0.034, 0.91, graphite, 8],
          [0.032, 0.05, black, 6],
        ],
        duct,
      );
      for (let j = 0; j < 4; j++) {
        const y = 0.448 + 0.066 * j;
        const rail = (d) =>
          line(4, (t) => skin(s * 0.974, y + d, 0.625 + 0.231 * t + 0.029 * j));
        strip(rail(0), rail(0.012), titanium, 8);
      }
    }
    const sill = (x, y) =>
      line(hi ? 24 : 6, (t) => [
        s * (x + 0.042 * (2 * t - 1) ** 4),
        y + 0.039 * (2 * t - 1) ** 6,
        -0.962 + t * 1.887,
      ]);
    section(
      [
        [0.851, 0.249],
        [0.967, 0.2, burnt, 6],
        [0.981, 0.182, lacquer, 6],
        [0.986, 0.163, graphite, 6],
        [0.972, 0.139, black],
        [0.782, 0.145, black],
      ],
      sill,
    );
  }
  // Arched venturi apron with an exposed upper lip. The concave lower
  // surface extends under the car, with seven flared vertical strakes.
  const apron = (y, d) =>
    line(count, (t) => {
      const x = t * 2 - 1;
      return [
        0.793 * x,
        y + 0.062 * x ** 4,
        -2.371 + 0.266 * x ** 4 + 0.044 * x * x + d,
      ];
    });
  section(
    [
      [0.389, 0.109],
      [0.393, 0.043, burnt, 6],
      [0.39, 0.014, lacquer, 6],
      [0.383, 0.007, graphite, 6],
      [0.368, 0.006, titanium, 8],
      [0.348, 0.022, black],
      [0.294, 0.035, black],
      [0.22, 0.024, graphite, 6],
      [0.183, 0.004, black],
      [0.162, -0.002, titanium, 8],
      [0.145, 0.009, graphite, 6],
      [0.126, 0.187, black],
      [0.128, 0.609, black],
    ],
    apron,
  );
  for (let i = -3; i <= 3; i++) {
    const fin = (x) =>
      [
        [0.114, -2.389],
        [0.144, -2.407],
        [0.337, -2.331],
        [0.32, -2.281],
        [0.147, -1.84],
        [0.114, -2.389],
      ].map(([y, z]) => [
        i * (0.113 - 0.035 * (z + 2.38)) + x,
        y,
        z + 0.029 * (i / 3) ** 2,
      ]);
    const a = fin(-0.01),
      b = fin(0.01);
    strip(a, b, graphite, 8);
    for (const p of [a, b]) {
      face(p[0], p[1], p[2], p[4], black, 6);
      for (const j of [2, 3, 4]) t.push(...p[j], ...graphite, 0, 0, 6);
    }
  }
  for (const s of [-1, 1]) {
    // Each twin outlet has a rolled metallic mouth and dark inner wall.
    for (let j = 0; j < 2; j++) {
      const outlet = (r, d) =>
        line(hi ? 32 : 12, (t) => {
          const a = t * TAU;
          const x = 0.485 + 0.154 * j + 0.075 * r * Math.cos(a);
          return [
            s * x,
            0.266 + 0.027 * j + 0.062 * r * Math.sin(a),
            -2.381 + 0.081 * j + 0.009 * Math.sin(a) + 0.035 * Math.cos(a) + d,
          ];
        });
      section(
        [
          [1, 0.141],
          [1, 0.016, graphite, 8],
          [0.988, 0.004, titanium, 8],
          [0.962, 0, bright, 8],
          [0.875, -0.002, bright, 8],
          [0.825, 0.005, titanium, 8],
          [0.794, 0.041, black],
          [0.032, 0.047, black],
        ],
        outlet,
      );
    }
    // Inset reflector and corner brake light.
    const corner = (v, d) =>
      line(hi ? 12 : 5, (t) => [
        s * (0.433 + 0.28 * t),
        0.446 + 0.07 * t * t + v,
        -2.322 + 0.165 * t ** 1.8 - d,
      ]);
    section(
      [
        [-0.046, -0.065],
        [-0.035, 0.002, graphite, 6],
        [-0.017, 0.006, black],
        [-0.012, 0.012, lens, 6],
        [0.007, 0.012, ember, 11, true],
        [0.018, 0.008, lens, 6],
        [0.033, 0, black],
        [0.039, -0.052, burnt, 6],
      ],
      corner,
    );
  }
  if (!hi) {
    // The shared economy car omits the plate stamping. Retain the fictional
    // plate and slatted grille for close-range mobile driving.
    const symbols = [
      "11110/00001/01110/10000/11111",
      "01110/10001/01110/10001/01110",
      "01110/10001/10001/10001/01110",
      "11111/00001/00010/00100/00100",
    ];
    for (let s of [-1, 1]) {
      symbols.forEach((symbol, i) =>
        symbol.split("/").forEach((row, j) => {
          for (const match of row.matchAll(/1+/g)) {
            const x = (i - 1.5) * 0.078 + (match.index - row.length / 2) * 0.01;
            const y = 0.564 - j * 0.014;
            const p = (u, v) => skin(s * (x + u), y + v, s * 2.272);
            const w = 0.01 * match[0].length;
            face(
              p(0, 0),
              p(w, 0),
              p(w, -0.014),
              p(0, -0.014),
              [0.021, 0.102, 0.058],
            );
          }
        }),
      );
    }
    for (let j = 0; j < 9; j++) {
      const rail = (v) =>
        line(14, (t) => {
          const u = t * 2 - 1,
            y = 0.288 + j * 0.043 + v;
          return [
            u * (0.651 - 0.375 * y),
            y + 0.014 * u * u,
            2.41 - 0.073 * u ** 4 - 0.054 * smooth((y - 0.383) / 0.089),
          ];
        });
      strip(rail(0), rail(0.038), black);
      strip(rail(0.038), rail(0.043), graphite, 8);
    }
  }
  // Front splitter rolled over a graphite lower edge.
  const splitter = (v, d) =>
    line(count, (t) => {
      const x = 2 * t - 1;
      return [0.85 * x, v + 0.041 * x ** 4, 2.444 - 0.365 * x ** 4 - d];
    });
  section(
    [
      [0.207, 0.162],
      [0.19, 0.031, burnt, 6],
      [0.165, 0, graphite, 8],
      [0.141, 0.014, black],
      [0.141, 0.25, black],
    ],
    splitter,
  );
  return m;
}
