import { wheelFinish, optic, cockpitGlass } from "./coachwork.js?v=8";
// Osaka high-roof ambulance. +Z is forward, dimensions in metres.
// The rear step, roof lamps and mirrors are part of the mesh, not the decals.
import { mesh } from "./geometry.js?v=8";

const PI = Math.PI,
  TAU = PI * 2,
  axles = [-1.3, 1.81],
  hub = 0.346;
const both = [-1, 1];
const paint = [0.655, 0.672, 0.696],
  pearl = [0.787, 0.793, 0.81],
  enamel = [0.44, 0.463, 0.49];
const rubber = [0.026, 0.027, 0.035],
  black = [0.008, 0.01, 0.017],
  slate = [0.082, 0.092, 0.113];
const chrome = [0.445, 0.465, 0.499],
  polish = [0.68, 0.7, 0.735],
  silver = [0.24, 0.25, 0.268];
const glass = [0.048, 0.068, 0.098],
  tint = [0.019, 0.026, 0.044],
  navy = [0.033, 0.036, 0.115];
const ruby = [0.48, 0.006, 0.018],
  red = [1.18, 0.008, 0.012],
  amber = [1, 0.409, 0.037],
  ice = [1.13, 1.22, 1.39];
const mix = (a, b, t) => a + (b - a) * t;
const shade = (c, k) => c.map((v) => v * k);
const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
const clip = (t) => Math.min(1, Math.max(0, t));
// Cross sections at the sill, feature lines, glazing, gutter and roof moulding.
// y, half-width, nose, tail. Width excludes mirrors and handles.
const body = [
  [0.195, 0.864, 2.665, -2.495],
  [0.214, 0.896, 2.723, -2.537],
  [0.251, 0.919, 2.762, -2.568],
  [0.291, 0.928, 2.781, -2.591],
  [0.403, 0.938, 2.792, -2.595],
  [0.431, 0.943, 2.789, -2.589],
  [0.444, 0.933, 2.783, -2.576],
  [0.47, 0.937, 2.791, -2.562],
  [0.588, 0.941, 2.797, -2.56],
  [0.694, 0.943, 2.793, -2.558],
  [0.749, 0.944, 2.776, -2.556],
  [0.789, 0.944, 2.751, -2.555],
  [0.833, 0.944, 2.748, -2.554],
  [0.949, 0.947, 2.736, -2.554],
  [1.008, 0.942, 2.717, -2.553],
  [1.041, 0.944, 2.708, -2.553],
  [1.072, 0.947, 2.698, -2.552],
  [1.19, 0.944, 2.668, -2.549],
  [1.298, 0.94, 2.606, -2.545],
  [1.337, 0.937, 2.563, -2.543],
  [1.397, 0.931, 2.526, -2.541],
  [1.69, 0.901, 2.302, -2.52],
  [1.909, 0.875, 2.12, -2.492],
  [2.016, 0.861, 2.014, -2.465],
  [2.074, 0.856, 1.962, -2.447],
  [2.086, 0.864, 1.958, -2.44],
  [2.103, 0.863, 1.953, -2.433],
  [2.117, 0.851, 1.943, -2.421],
  [2.214, 0.847, 1.858, -2.391],
  [2.321, 0.836, 1.751, -2.358],
  [2.394, 0.815, 1.641, -2.31],
  [2.435, 0.775, 1.526, -2.243],
  [2.46, 0.71, 1.365, -2.164],
  [2.473, 0.603, 1.198, -2.058],
];
function section(y, k) {
  let i = 1;
  while (i < body.length - 1 && y > body[i][0]) i++;
  const a = body[i - 1],
    b = body[i];
  return mix(a[k], b[k], clip((y - a[0]) / (b[0] - a[0])));
}
const width = (y) => section(y, 1);
const extent = (f, y) => section(y, f > 0 ? 2 : 3);
const bend = (f, y) =>
  (f > 0 ? 0.229 : 0.169) * (1 - 0.18 * clip((y - 2.1) * 3));
const crown = (f, y) => (f > 0 ? 0.043 : 0.021);
function nose(f, x, y, d = 0) {
  const r = bend(f, y),
    a = width(y) - r;
  const t = clip((Math.abs(x) - a) / r);
  return [
    x,
    y,
    extent(f, y) +
      f *
        (d -
          crown(f, y) * Math.min(1, (x / a) ** 2) +
          r * (Math.sqrt(1 - t * t) - 1)),
  ];
}
function side(s, z, y, d = 0) {
  const f = z > 0 ? 1 : -1,
    r = bend(f, y);
  const t = clip((f * (z - extent(f, y)) + crown(f, y) + r) / r);
  return [s * (width(y) + d + r * (Math.sqrt(1 - t * t) - 1)), y, z];
}
function edge(f, y) {
  return extent(f, y) - f * (crown(f, y) + bend(f, y));
}

export function ambulance(hi = true) {
  const m = mesh();
  const face = (a, b, c, d, col, k = 0) => m.face(a, b, c, d, col, k, 0, 0);
  const tri = (a, b, c, col, k = 0) => {
    for (const p of [a, b, c]) m.tri.push(...p, ...col, 0, 0, k);
  };
  function strip(a, b, col, k = 0) {
    for (let j = 1; j < a.length; j++)
      face(a[j - 1], a[j], b[j], b[j - 1], col, k);
  }
  function grid(fn, n, h, col, k = 0) {
    let prev;
    for (let i = 0; i <= h; i++) {
      const row = seq(n, (t) => fn(t, i / h));
      if (prev) strip(prev, row, col, k);
      prev = row;
    }
  }
  function tube(a, b, r, col, k = 0, n = hi ? 8 : 4, r2 = r) {
    const start = m.tri.length;
    m.tube(a, b, r, r2, col, n);
    for (let i = start; i < m.tri.length; i += 9) {
      m.tri[i + 6] = m.tri[i + 7] = 0;
      m.tri[i + 8] = k;
    }
  }
  function wire(v, r, c, k = 0, n) {
    for (let j = 1; j < v.length; j++) tube(v[j - 1], v[j], r, c, k, n);
  }
  function box(x, y, z, w, h, l, col, k = 0) {
    const bottom = [
      [x - w / 2, y - h / 2, z - l / 2],
      [x + w / 2, y - h / 2, z - l / 2],
      [x + w / 2, y - h / 2, z + l / 2],
      [x - w / 2, y - h / 2, z + l / 2],
    ];
    bottom.push(bottom[0]);
    const top = bottom.map(([u, v, t]) => [u, v + h, t]);
    strip(bottom, top, col, k);
    face(...top.slice(0, 4), col, k);
    face(...bottom.slice(0, 4), col, k);
  }
  // Conforming surface patch. Its horizontal limits may rake toward the roof.
  function patch(P, a, b, low, high, d, c, k = 0, n = 1, h = 1, r = 0) {
    const boundary = (v, x) => (typeof x === "function" ? x(v) : x);
    grid(
      (u, v) => {
        const y = mix(low, high, v),
          dy = Math.min(high - y, y - low);
        const gap =
          dy < r ? r - Math.sqrt(Math.max(0, r * r - (r - dy) ** 2)) : 0;
        return P(mix(boundary(v, a) + gap, boundary(v, b) - gap, u), y, d);
      },
      n,
      h,
      c,
      k,
    );
  }
  function lens(P, x, y, w, h, d, c, k = 11, n = hi ? 18 : 8) {
    const ring = seq(n, (t) =>
      P(x + w * Math.cos(t * TAU), y + h * Math.sin(t * TAU), d),
    );
    const center = P(x, y, d + 0.005);
    for (let j = 0; j < n; j++) tri(center, ring[j], ring[j + 1], c, k);
  }
  function label(P, dir, x, y, w, h, row, d) {
    const at = (u, v) => P(x + dir * w * u * 0.5, y + v * h * 0.5, d);
    m.face(
      at(-1, 1),
      at(1, 1),
      at(1, -1),
      at(-1, -1),
      [1, 1, 1],
      17,
      1,
      row + 1,
      0,
      row,
    );
  }
  const front = (x, y, d) => nose(1, x, y, d);
  const back = (x, y, d) => nose(-1, x, y, d);
  const blinker = (p, size) => m.bulb(p, red, size, 10);
  const stage = hi
    ? body
    : body.filter((_, i) =>
        [
          0, 2, 5, 8, 10, 11, 14, 17, 19, 21, 23, 24, 26, 28, 30, 32, 33,
        ].includes(i),
      );
  // The front and rear faces flow continuously into quarter-round shoulders.
  for (const f of both) {
    let prev;
    for (const [y, w] of stage) {
      const r = bend(f, y);
      const arc = (s) =>
        seq(hi ? 10 : 4, (t) => {
          const a = ((s > 0 ? t : 1 - t) * PI) / 2;
          return [
            s * (w - r + r * Math.sin(a)),
            y,
            edge(f, y) + f * r * Math.cos(a),
          ];
        });
      const row = [
        ...arc(-1),
        ...seq(hi ? 20 : 6, (t) => nose(f, (w - r) * (2 * t - 1), y)).slice(
          1,
          -1,
        ),
        ...arc(1),
      ];
      if (prev) strip(prev, row, y < 0.31 ? enamel : paint, 6);
      prev = row;
    }
  }
  for (const s of both) {
    const P = (z, y, d = 0) => side(s, z, y, d);
    let prev;
    for (const [y] of stage) {
      const a = edge(-1, y),
        b = edge(1, y);
      const row = seq(hi ? 5 : 1, (t) =>
        P(mix(y <= 0.789 ? -2.24 : a, y <= 0.789 ? 2.235 : b, t), y),
      );
      if (prev) {
        const low = prev[0][1];
        if (y <= 0.789) {
          for (const f of both) {
            const z = f > 0 ? 2.235 : -2.24;
            face(
              P(z, low),
              P(edge(f, low), low),
              P(edge(f, y), y),
              P(z, y),
              paint,
              6,
            );
          }
        } else {
          if (low === 0.789)
            prev = seq(hi ? 5 : 1, (t) =>
              P(mix(edge(-1, low), edge(1, low), t), low),
            );
          strip(prev, row, y > 2.085 && y < 2.099 ? slate : paint, 6);
        }
      }
      prev = row;
    }
    // Actual apertures and rolled arch returns, with a dark inner tub.
    let begin = -2.24;
    function lower(a, b) {
      const ys = stage.filter(([y]) => y <= 0.789);
      for (let j = 1; j < ys.length; j++)
        patch(P, a, b, ys[j - 1][0], ys[j][0], 0, paint, 6);
    }
    for (const z0 of axles) {
      const a = z0 - 0.412,
        b = z0 + 0.412;
      lower(begin, a);
      begin = b;
      const arc = seq(hi ? 32 : 10, (t) => [
        z0 - 0.396 * Math.cos(t * PI),
        hub + 0.396 * Math.sin(t * PI),
      ]);
      const path = [[a, 0.195], ...arc, [b, 0.195]];
      const arch = path.map(([z, y]) => P(z, y, 0.004));
      grid(
        (u, v) => {
          const [z, h] = path[Math.round(u * (path.length - 1))];
          return P(z, mix(h, 0.789, v));
        },
        path.length - 1,
        hi ? 5 : 1,
        paint,
        6,
      );
      const inner = path.map(([z, y]) => [s * 0.638, y, z]);
      strip(arch, inner, rubber);
      for (let j = 1; j < inner.length; j++)
        tri(inner[j - 1], inner[j], [s * 0.638, hub, z0], black);
      const lip = (d, r) =>
        arc.map(([z, y]) => P(z + (z - z0) * r, y + (y - hub) * r, d));
      strip(lip(0.003, 0), lip(0.012, 0.032), enamel, 6);
      strip(lip(0.012, 0.032), lip(0.005, 0.073), pearl, 6);
      if (hi) wire(arch, 0.005, slate);
      box(s * 0.817, 0.245, z0 - 0.417, 0.182, 0.195, 0.022, rubber);
      wheel(s, z0);
    }
    lower(begin, 2.235);
    patch(P, -2.31, 2.337, 0.991, 1.038, 0.009, [0.476, 0.496, 0.544], 6);
    patch(P, -2.31, 2.337, 1.04, 1.047, 0.01, pearl, 6);
    patch(P, -2.296, 1.661, 2.079, 2.09, 0.01, slate);
    patch(P, -2.275, 1.668, 2.091, 2.11, 0.012, pearl, 6);
    patch(P, -0.847, 1.351, 0.281, 0.312, 0.01, enamel, 6);
    patch(P, -0.847, 1.351, 0.313, 0.325, 0.01, pearl, 6);
    // Patient compartment glazing and rising leading edge of the sliding door.
    const lead = (t) => 0.672 + 0.318 * t;
    patch(
      P,
      -2.281,
      lead,
      1.289,
      1.892,
      0.014,
      black,
      0,
      hi ? 12 : 3,
      hi ? 16 : 6,
      0.085,
    );
    patch(
      P,
      -2.259,
      (t) => 0.661 + 0.305 * t,
      1.306,
      1.876,
      0.021,
      tint,
      7,
      hi ? 14 : 3,
      hi ? 16 : 6,
      0.077,
    );
    patch(
      P,
      -2.214,
      (t) => 0.656 + 0.054 * t,
      1.34,
      1.44,
      0.026,
      glass,
      7,
      4,
      2,
      0.017,
    );
    for (const z of [-1.027, -0.472]) {
      patch(
        P,
        z - 0.012,
        z + 0.012,
        1.3,
        1.878,
        0.029,
        black,
        0,
        1,
        hi ? 8 : 2,
      );
      if (hi)
        patch(P, z + 0.012, z + 0.016, 1.305, 1.875, 0.031, silver, 8, 1, 8);
    }
    if (hi) {
      // Slim black edging on the privacy panel, with a latch and folded blinds.
      for (const [a, b] of [
        [-2.134, -1.097],
        [-0.398, 0.598],
      ]) {
        for (let j = 0; j < 5; j++) {
          const h = 1.365 + j * 0.051;
          patch(P, a, b, h, h + 0.008, 0.029, [0.039, 0.046, 0.067], 0, 5, 1);
        }
        patch(P, a, b, 1.783, 1.817, 0.028, slate, 8, 8, 1);
        patch(P, a, b, 1.77, 1.783, 0.032, rubber, 0, 8, 1);
        const x = b - 0.13;
        patch(
          P,
          x - 0.089,
          x + 0.089,
          1.644,
          1.687,
          0.033,
          black,
          0,
          4,
          2,
          0.009,
        );
        patch(
          P,
          x - 0.082,
          x + 0.082,
          1.659,
          1.685,
          0.038,
          slate,
          8,
          4,
          2,
          0.008,
        );
        for (const u of both)
          lens(P, x + u * 0.063, 1.672, 0.004, 0.004, 0.041, polish, 8, 6);
      }
    }
    // Cab glazing and its rain deflector.
    const A = (t) => 2.287 - 0.538 * t + 0.055 * Math.sin(PI * t);
    patch(
      P,
      1.094,
      A,
      1.333,
      1.892,
      0.013,
      rubber,
      0,
      hi ? 8 : 2,
      hi ? 16 : 5,
      0.063,
    );
    patch(
      P,
      1.116,
      (t) => A(t) - 0.02,
      1.353,
      1.868,
      0.019,
      glass,
      7,
      hi ? 8 : 2,
      hi ? 16 : 5,
      0.056,
    );
    patch(
      P,
      1.083,
      (t) => 1.879 - 0.113 * t,
      1.804,
      1.901,
      0.034,
      slate,
      7,
      2,
      4,
      0.038,
    );
    patch(P, 1.085, 1.77, 1.895, 1.906, 0.044, silver, 8, 2);
    // Panel gaps, weather seals and the horizontal sliding runner.
    const path = (pts, r = 0.005, c = slate, d = 0.016) =>
      wire(
        pts.map(([z, y]) => P(z, y, d)),
        r,
        c,
        0,
        hi ? 6 : 3,
      );
    path([
      [1.245, 0.46],
      [1.123, 0.695],
      [1.072, 0.9],
      [1.069, 1.24],
      [1.058, 1.72],
      [1.025, 2.08],
    ]);
    path([
      [2.24, 0.287],
      [2.324, 0.33],
      [2.327, 1.259],
      [2.293, 1.397],
      [1.824, 1.94],
      [1.709, 2.014],
      [1.565, 2.051],
      [1.033, 2.058],
    ]);
    path(
      [
        [-0.53, 0.229],
        [-0.525, 1],
        [-0.521, 1.28],
        [-0.521, 1.89],
        [-0.504, 2.08],
      ],
      0.004,
    );
    patch(P, -1.839, -0.5, 1.126, 1.178, 0.015, enamel, 6);
    patch(P, -1.8, -0.51, 1.134, 1.161, 0.019, black);
    patch(P, -1.789, -0.506, 1.155, 1.165, 0.022, chrome, 8);
    label(P, -s, 0.116, 1.163, 1.077, 0.173, 3, 0.025);
    label(P, -s, -1.076, 1.983, 1.52, 0.169, 4, 0.024);
    for (const [z, y, horiz] of [
      [1.297, 1.157, true],
      [0.861, 1.159, false],
    ]) {
      const w = horiz ? 0.097 : 0.044,
        h = horiz ? 0.038 : 0.084;
      lens(P, z, y, w * 1.17, h * 1.22, 0.015, slate, 0);
      lens(P, z, y, w, h, 0.021, black, 0);
      const dz = horiz ? w * 0.83 : 0,
        dy = horiz ? 0 : h * 0.79;
      const handle = [
        P(z - dz, y - dy, 0.018),
        P(z - dz * 0.85, y - dy * 0.85, 0.044),
        P(z + dz * 0.85, y + dy * 0.85, 0.044),
        P(z + dz, y + dy, 0.018),
      ];
      wire(handle, 0.017, polish, 8);
      if (hi)
        lens(P, z + dz * 0.91, y + dy * 0.91, 0.018, 0.018, 0.052, chrome, 8);
    }
    // Shield and abstract unit markings, deliberately no real unit identifier.
    const shield = [
      [1.555, 1.251],
      [1.71, 1.251],
      [1.7, 1.121],
      [1.628, 1.073],
      [1.567, 1.12],
      [1.555, 1.251],
    ];
    const emblem = shield.map(([z, y]) => P(z, y, 0.02));
    for (let j = 1; j < emblem.length; j++)
      tri(emblem[j - 1], emblem[j], P(1.627, 1.18, 0.021), navy, 6);
    wire(emblem, 0.006, [0.803, 0.566, 0.211], 8, hi ? 6 : 3);
    for (const dir of both)
      path(
        [
          [1.628 - dir * 0.045, 1.136],
          [1.628 + dir * 0.045, 1.221],
        ],
        0.008,
        [0.92, 0.632, 0.067],
        0.031,
      );
    // A fictional fleet code in small burgundy strokes on the cab.
    const code = [
      [
        [
          [0, 0],
          [0.5, 1],
          [1, 0],
        ],
        [
          [0.2, 0.41],
          [0.81, 0.41],
        ],
      ],
      [
        [
          [0, 0.81],
          [0.17, 1],
          [0.8, 1],
          [1, 0.87],
          [1, 0.58],
          [0, 0],
          [1, 0],
        ],
      ],
      [
        [
          [0, 0.81],
          [0.17, 1],
          [0.8, 1],
          [1, 0.87],
          [1, 0.58],
          [0, 0],
          [1, 0],
        ],
      ],
      [
        [
          [0, 1],
          [1, 1],
          [0.28, 0],
        ],
      ],
    ];
    code.forEach((glyph, i) => {
      for (const line of glyph)
        path(
          line.map(([u, v]) => [
            1.856 - s * ((i - 1.5) * 0.055 + (u - 0.5) * 0.04),
            1.128 + 0.079 * v,
          ]),
          0.0055,
          ruby,
          0.017,
        );
    });
    lens(P, 1.427, 2.216, 0.049, 0.025, 0.019, amber, 11);
    if (hi) {
      path(
        [
          [1.244, 0.457],
          [1.073, 0.371],
          [1.067, 0.249],
          [-0.52, 0.245],
        ],
        0.004,
        silver,
        0.012,
      );
      path(
        [
          [-2.295, 0.429],
          [-2.296, 1.2],
          [-2.276, 1.773],
          [-2.222, 2.081],
        ],
        0.004,
      );
      path(
        [
          [0.768, 1.306],
          [1.037, 1.85],
          [1.071, 1.946],
        ],
        0.004,
      );
      for (let j = 0; j < 3; j++)
        patch(
          P,
          -1.197,
          -1.086,
          0.794 + j * 0.017,
          0.803 + j * 0.017,
          0.023,
          silver,
        );
      // Auxiliary amber side repeater and small reflective service labels.
      lens(P, 1.23, 0.536, 0.04, 0.037, 0.019, chrome, 8);
      lens(P, 1.23, 0.536, 0.029, 0.026, 0.026, amber, 11);
      patch(P, -0.989, -0.647, 0.796, 0.947, 0.012, [0.718, 0.655, 0.378], 6);
      patch(P, -0.414, 0.271, 0.791, 0.923, 0.013, pearl, 6);
      for (let j = 0; j < 4; j++)
        patch(
          P,
          -0.372,
          0.226 - 0.047 * j,
          0.811 + j * 0.024,
          0.818 + j * 0.024,
          0.017,
          slate,
        );
    }
    tube(P(2.041, 1.364, 0.009), [s * 1.035, 1.344, 2.102], 0.038, black);
    mirror(s);
  }
  // A slightly ridged GRP roof, flush with the last profile ring.
  grid(
    (u, v) => {
      const x = (2 * u - 1) * 0.603;
      return [
        x,
        2.473 + 0.011 * Math.sin(PI * u) * Math.sin(PI * v),
        mix(back(x, 2.473)[2], front(x, 2.473)[2], v),
      ];
    },
    hi ? 44 : 16,
    hi ? 8 : 3,
    paint,
    6,
  );
  if (hi) {
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.127;
      tube([x, 2.476, -1.958], [x, 2.476, 0.997], 0.014, pearl, 6, 8);
    }
  }
  box(0, 0.253, 0, 1.332, 0.136, 5.14, black);
  frontTrim();
  rearTrim();
  roofLights();
  return m;

  function wheel(s, z) {
    const start = m.tri.length;
    const at = (x, r, a) => [s * x, hub + r * Math.cos(a), z + r * Math.sin(a)];
    const n = hi ? 52 : 16;
    const bands = hi
      ? [
          [0.726, 0.169],
          [0.726, 0.29],
          [0.737, 0.321],
          [0.749, 0.338],
          [0.765, 0.346],
          [0.79, 0.346],
          [0.795, 0.338],
          [0.801, 0.346],
          [0.823, 0.346],
          [0.828, 0.337],
          [0.833, 0.346],
          [0.85, 0.346],
          [0.856, 0.339],
          [0.862, 0.346],
          [0.887, 0.346],
          [0.902, 0.34],
          [0.919, 0.312],
          [0.924, 0.276],
          [0.921, 0.253],
          [0.923, 0.248],
          [0.922, 0.241],
          [0.919, 0.208],
          [0.922, 0.202, chrome],
          [0.925, 0.191, polish],
          [0.917, 0.186, chrome],
          [0.9, 0.179, silver],
          [0.887, 0.163, chrome],
          [0.889, 0.122, chrome],
          [0.914, 0.108, polish],
          [0.92, 0.091, chrome],
          [0.918, 0.066, silver],
          [0.935, 0.052, polish],
          [0.936, 0.004, chrome],
        ]
      : [
          [0.727, 0.26],
          [0.749, 0.346],
          [0.905, 0.346],
          [0.923, 0.299],
          [0.922, 0.204],
          [0.923, 0.19, chrome],
          [0.893, 0.139, chrome],
          [0.929, 0.079, polish],
          [0.932, 0.003, chrome],
        ];
    let old;
    for (const [x, r, c] of bands) {
      const row = seq(n, (t) => at(x, r, TAU * t));
      if (old) strip(old, row, c || rubber, c ? 8 : 0);
      old = row;
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      const P = (u, v, x) => [
        s * x,
        hub + v * Math.cos(a) - u * Math.sin(a),
        z + u * Math.cos(a) + v * Math.sin(a),
      ];
      lens(P, 0, 0.144, 0.046, 0.019, 0.904, black, 0, hi ? 16 : 6);
      if (hi) {
        lens(P, 0, 0.081, 0.018, 0.018, 0.925, slate, 0, 10);
        lens(P, 0, 0.081, 0.011, 0.011, 0.934, polish, 8, 6);
        tube(P(0, 0.081, 0.917), P(0, 0.081, 0.935), 0.011, silver, 8, 6);
      }
    }
    if (hi)
      for (let i = 0; i < 56; i++) {
        const a = (TAU * i) / 56;
        for (const dir of both)
          face(
            at(0.826, 0.346, a),
            at(0.826, 0.346, a + 0.025),
            at(0.826 + dir * 0.063, 0.345, a + 0.091),
            at(0.826 + dir * 0.063, 0.345, a + 0.056),
            black,
          );
      }
    if (hi) wheelFinish(m, at, "ambulance");
    for (let j = start; j < m.tri.length; j += 9) {
      m.tri[j + 6] = z;
      m.tri[j + 7] = 1;
    }
  }
  function mirror(s) {
    const n = hi ? 20 : 8;
    let prev;
    for (const [z, w, h, c] of [
      [2.018, 0.087, 0.08, slate],
      [2.024, 0.105, 0.104, black],
      [2.054, 0.113, 0.107, black],
      [2.097, 0.108, 0.105, chrome],
      [2.146, 0.095, 0.087, polish],
      [2.17, 0.059, 0.065, chrome],
      [2.181, 0.002, 0.002, silver],
    ]) {
      const p = seq(n, (t) => {
        const round = (v) => Math.sign(v) * Math.abs(v) ** 0.65;
        return [
          s * (1.038 + round(Math.cos(t * TAU)) * w),
          1.431 + h * round(Math.sin(t * TAU)),
          z,
        ];
      });
      if (prev) strip(prev, p, c, c === black ? 0 : 8);
      else
        for (let j = 0; j < n; j++)
          tri(p[j], p[j + 1], [s * 1.038, 1.431, z - 0.008], glass, 7);
      prev = p;
    }
  }
  function frontTrim() {
    const F = front;
    // Screen and ceramic surround follow the transverse bow and A-pillar rake.
    const edge = (t) => 0.859 - 0.091 * t;
    patch(
      F,
      (t) => -edge(t),
      edge,
      1.31,
      2.01,
      0.016,
      black,
      0,
      hi ? 28 : 10,
      hi ? 20 : 6,
      0.084,
    );
    patch(
      F,
      (t) => -0.834 + 0.092 * t,
      (t) => 0.834 - 0.092 * t,
      1.369,
      1.986,
      0.028,
      glass,
      7,
      hi ? 28 : 10,
      hi ? 20 : 6,
      0.081,
    );
    if (hi)
      cockpitGlass(
        m,
        (u, t, d) => F(u * (0.829 - 0.092 * t), 1.377 + 0.604 * t, 0.029 + d),
        "ambulance",
      );
    patch(F, -0.722, 0.722, 1.336, 1.358, 0.023, slate, 0, hi ? 20 : 6);
    for (const s of both) {
      const p = (a) => F(s * a, 1.355, 0.05);
      wire(
        [p(0.517), F(s * 0.366, 1.412, 0.051), F(s * 0.275, 1.417, 0.056)],
        0.012,
        rubber,
      );
      wire(
        seq(hi ? 6 : 2, (t) =>
          F(s * (0.055 + 0.618 * t), 1.411 + t * 0.035, 0.071),
        ),
        0.012,
        black,
      );
      if (hi) {
        tube(p(0.519), F(s * 0.519, 1.356, 0.077), 0.015, chrome, 8, 8);
        for (let i = 0; i < 13; i++)
          patch(
            F,
            s * (0.07 + i * 0.046),
            s * (0.1 + i * 0.046),
            1.322,
            1.338,
            0.029,
            rubber,
          );
        wire(
          seq(12, (t) => F(s * (0.56 + 0.018 * t), 1.056 + 0.254 * t, 0.012)),
          0.004,
          silver,
          6,
          5,
        );
      }
    }
    // Lower intake, painted lip, grille perforations and two floating chrome bars.
    const intake = (t) => 0.519 + 0.065 * t;
    patch(
      F,
      (t) => -intake(t),
      intake,
      0.44,
      0.629,
      0.017,
      black,
      0,
      hi ? 14 : 5,
      hi ? 9 : 3,
      0.028,
    );
    for (let i = 0; i < (hi ? 5 : 2); i++) {
      const y = 0.46 + i * (hi ? 0.035 : 0.126);
      patch(
        F,
        -0.523,
        0.523,
        y,
        y + 0.009,
        0.023,
        i === 0 ? silver : slate,
        8,
        hi ? 16 : 4,
      );
    }
    patch(F, -0.517, 0.517, 0.244, 0.281, 0.022, black, 0, hi ? 12 : 4);
    patch(F, -0.505, 0.505, 0.278, 0.287, 0.027, chrome, 8, hi ? 12 : 4);
    patch(
      F,
      -0.569,
      0.569,
      0.639,
      0.986,
      0.017,
      black,
      0,
      hi ? 18 : 6,
      hi ? 13 : 4,
      0.044,
    );
    if (hi) {
      for (let j = -20; j <= 20; j++) {
        const x = j * 0.024;
        patch(F, x, x + 0.005, 0.451, 0.608, 0.019, slate);
        patch(F, x, x + 0.005, 0.67, 0.961, 0.024, slate);
      }
      for (let i = 0; i < 6; i++)
        patch(
          F,
          -0.52,
          0.52,
          0.681 + 0.047 * i,
          0.688 + 0.047 * i,
          0.029,
          slate,
          0,
          16,
        );
    }
    for (const [y0, y1] of [
      [0.64, 0.717],
      [0.84, 0.917],
    ]) {
      patch(F, -0.584, 0.584, y0, y1, 0.038, chrome, 8, hi ? 16 : 6, 3);
      patch(F, -0.586, 0.586, y1 - 0.014, y1, 0.044, polish, 8, hi ? 16 : 6);
      patch(F, -0.579, 0.579, y0, y0 + 0.012, 0.047, silver, 8, hi ? 16 : 6);
    }
    for (const s of both) {
      patch(F, s * 0.37, s * 0.479, 0.684, 0.888, 0.055, black, 0, 2, 4);
      patch(F, s * 0.332, s * 0.487, 0.799, 0.906, 0.061, ruby, 6, 3, 3, 0.016);
      for (let j = 0; j < (hi ? 4 : 1); j++) {
        const x = 0.347 + j * 0.034;
        patch(
          F,
          s * x,
          s * (hi ? x + 0.026 : 0.471),
          0.816,
          0.891,
          0.071,
          red,
          18,
        );
      }
      blinker(F(s * 0.407, 0.851, 0.096), 0.341);
      // The headlight wraps around the front fender. Projector cups, multifaceted
      // bezels, reflector bars and the indicator are separate pieces.
      const lamp = (a, b, d, c, k) =>
        patch(
          F,
          s * a,
          s * b,
          0.762,
          0.993,
          d,
          c,
          k,
          hi ? 18 : 5,
          hi ? 9 : 3,
          0.023,
        );
      lamp(0.532, 0.926, 0.021, slate, 0);
      lamp(0.548, 0.911, 0.038, chrome, 8);
      patch(
        F,
        s * 0.567,
        s * 0.775,
        0.781,
        0.974,
        0.044,
        glass,
        7,
        hi ? 11 : 3,
        hi ? 6 : 2,
        0.019,
      );
      const count = hi ? 26 : 10;
      for (const [r, d, c, k] of [
        [0.093, 0.049, polish, 8],
        [0.081, 0.058, silver, 8],
        [0.063, 0.063, ice, 11],
        [0.037, 0.075, ice, 11],
      ])
        lens(F, s * 0.676, 0.881, r, 0.94 * r, d, c, k, count);
      patch(
        F,
        s * 0.788,
        s * 0.867,
        0.793,
        0.951,
        0.054,
        chrome,
        8,
        hi ? 8 : 3,
        3,
      );
      patch(
        F,
        s * 0.794,
        s * 0.861,
        0.809,
        0.923,
        0.062,
        amber,
        11,
        hi ? 8 : 3,
        3,
      );
      if (hi)
        for (let j = 0; j < 7; j++) {
          patch(
            F,
            s * 0.781,
            s * 0.882,
            0.798 + j * 0.023,
            0.805 + j * 0.023,
            0.068,
            polish,
            8,
            8,
          );
        }
      if (hi) optic(m, F, s * 0.676, 0.881, 0.076, 0.059, 0.94);
      m.bulb(F(s * 0.68, 0.884, 0.108), ice, 0.54, 6);
      m.bulb(F(s * 0.745, 0.87, 0.109), [0.62, 0.715, 0.91], 0.262);
      patch(
        F,
        s * 0.673,
        s * 0.831,
        0.358,
        0.553,
        0.019,
        black,
        0,
        hi ? 8 : 3,
        hi ? 10 : 3,
        0.035,
      );
      lens(F, s * 0.751, 0.451, 0.057, 0.059, 0.039, chrome, 8);
      lens(F, s * 0.751, 0.451, 0.043, 0.043, 0.054, ice, 11);
      m.bulb(F(s * 0.754, 0.455, 0.081), [1, 0.922, 0.76], 0.263);
    }
    lens(F, 0, 1.036, 0.092, 0.091, 0.044, chrome, 8);
    lens(F, 0, 1.036, 0.072, 0.073, 0.058, rubber, 0);
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12;
      tri(
        F(0, 1.036, 0.089),
        F(0.074 * Math.cos(a), 1.036 + 0.074 * Math.sin(a), 0.065),
        F(0.071 * Math.cos(a + 0.4), 1.036 + 0.071 * Math.sin(a + 0.4), 0.065),
        i % 2 ? chrome : polish,
        8,
      );
    }
    box(0, 0.345, 2.794, 0.351, 0.183, 0.031, slate);
    label(F, 1, 0, 0.345, 0.33, 0.165, 5, 0.057);
    // Raised kerb mirror.
    wire(
      [
        [-0.85, 1.253, 2.474],
        [-0.987, 1.302, 2.619],
        [-1.007, 1.42, 2.615],
      ],
      0.018,
      rubber,
    );
    lens(
      (u, v, d) => [-1.004 + u, v, 2.619 + d],
      0,
      1.425,
      0.072,
      0.068,
      0.003,
      rubber,
      0,
    );
    lens(
      (u, v, d) => [-1.004 + u, v, 2.611 - d],
      0,
      1.425,
      0.062,
      0.06,
      0.004,
      glass,
      7,
    );
  }
  function rearTrim() {
    patch(
      back,
      -0.803,
      0.803,
      1.237,
      1.981,
      0.017,
      black,
      0,
      hi ? 20 : 8,
      hi ? 14 : 6,
      0.091,
    );
    patch(
      back,
      -0.778,
      0.778,
      1.26,
      1.955,
      0.032,
      tint,
      7,
      hi ? 20 : 8,
      hi ? 14 : 6,
      0.082,
    );
    if (hi) {
      for (let i = 0; i < 11; i++)
        patch(
          back,
          -0.7,
          0.7,
          1.329 + i * 0.052,
          1.332 + i * 0.052,
          0.035,
          [0.119, 0.083, 0.059],
          6,
          16,
        );
      wire(
        [
          back(-0.512, 1.266, 0.06),
          back(-0.354, 1.331, 0.067),
          back(-0.233, 1.353, 0.071),
        ],
        0.016,
        rubber,
      );
      wire(
        seq(8, (t) => back(0.084 - t * 0.675, 1.38 - t * 0.047, 0.078)),
        0.013,
        black,
      );
    }
    label(back, -1, 0, 1.118, 1.032, 0.183, 3, 0.037);
    label(back, -1, 0, 2.039, 0.799, 0.105, 4, 0.033);
    patch(back, -0.262, 0.262, 0.947, 0.973, 0.019, rubber, 0, 4);
    patch(back, -0.254, 0.254, 0.963, 0.985, 0.032, chrome, 8, 6);
    patch(back, -0.224, 0.224, 0.691, 0.922, 0.021, enamel, 6, 4, 4, 0.046);
    box(0, 0.809, -2.587, 0.353, 0.185, 0.021, black);
    label(back, -1, 0, 0.809, 0.33, 0.165, 5, 0.069);
    patch(back, -0.227, 0.227, 1.901, 1.941, 0.051, ruby, 6, 6);
    for (const s of both) {
      wire(
        seq(hi ? 18 : 6, (t) =>
          back(s * (0.751 - 0.023 * t), 0.47 + t * 1.535, 0.026),
        ),
        0.006,
        slate,
      );
      patch(
        back,
        s * 0.784,
        s * 0.924,
        0.536,
        1.211,
        0.016,
        black,
        0,
        hi ? 8 : 3,
        hi ? 16 : 5,
        0.027,
      );
      for (const [a, b, c] of [
        [0.559, 0.67, ruby],
        [0.68, 0.773, ice],
        [0.785, 0.924, amber],
        [0.937, 1.184, red],
      ]) {
        patch(
          back,
          s * 0.794,
          s * 0.919,
          a,
          b,
          0.032,
          c,
          11,
          hi ? 9 : 3,
          hi ? 5 : 2,
          0.009,
        );
        if (hi)
          for (let n = 1; n < 6; n++) {
            const y = mix(a, b, n / 6);
            patch(
              back,
              s * 0.801,
              s * 0.912,
              y,
              y + 0.005,
              0.039,
              shade(c, 0.54),
              11,
              8,
            );
          }
      }
      m.bulb(back(s * 0.833, 1.048, 0.075), red, 0.288);
      patch(
        back,
        s * 0.67,
        s * 0.824,
        0.292,
        0.331,
        0.025,
        ruby,
        11,
        hi ? 8 : 3,
      );
      box(s * 0.577, 0.224, -2.622, 0.06, 0.068, 0.312, slate);
      box(s * 0.714, 0.286, -2.696, 0.044, 0.133, 0.234, rubber);
      lens(back, s * 0.386, 0.36, 0.019, 0.019, 0.021, slate, 0);
      if (hi) {
        tube(
          [s * 0.717, 0.238, -2.713],
          [s * 0.717, 0.433, -2.595],
          0.018,
          chrome,
          8,
        );
        for (let j = 0; j < 6; j++)
          lens(
            back,
            s * (0.48 + j * 0.021),
            0.533,
            0.006,
            0.009,
            0.028,
            silver,
            8,
            6,
          );
      }
    }
    box(0, 0.26, -2.706, 1.401, 0.088, 0.251, chrome, 8);
    box(0, 0.311, -2.705, 1.353, 0.017, 0.231, rubber);
    for (let j = -2; j <= 2; j++)
      box(0, 0.322, -2.703 + j * 0.04, 1.334, 0.008, 0.012, silver, 8);
    if (hi)
      for (let j = -17; j <= 17; j++)
        box(j * 0.037, 0.324, -2.711, 0.007, 0.006, 0.181, slate);
  }
  function roofLights() {
    // Flush wraparound front lamp and paired rear corner pods. The rear lens
    // tapers forward in side view, following the slope of the raised roof.
    for (const s of both)
      for (const f of both) {
        const front = f === 1;
        const start = front ? 0 : 0.39;
        const end = front ? 1.04 : 1.276;
        function surface(t, v, extrude) {
          const shoulder = 0.57;
          const progress = clip((t - start) / (end - start));
          const taper = clip((progress - 0.78) / 0.22) ** 2;
          const y =
            2.127 +
            v * 0.304 +
            taper * (0.102 - 0.154 * v) +
            (front ? 0.03 : 0.022) * progress;
          const r = bend(f, y);
          const g = width(y) - r;
          if (t < shoulder) return nose(f, (s * t * g) / shoulder, y, extrude);
          const phase = (t - shoulder) / 0.34;
          if (phase < 1) {
            const a = (phase * PI) / 2;
            return [
              s * (g + (r + extrude) * Math.sin(a)),
              y,
              edge(f, y) + f * (r + extrude) * Math.cos(a),
            ];
          }
          return [
            s * (width(y) + extrude),
            y,
            edge(f, y) - f * (t - 0.91) * (front ? 1.08 : 1.53),
          ];
        }
        const layer = (a, b, d, c, k, n, h = 1, l = start, r = end) =>
          grid((u, v) => surface(mix(l, r, u), mix(a, b, v), d), n, h, c, k);
        const steps = hi ? 28 : 10;
        layer(0, 1, 0.014, rubber, 0, steps, hi ? 10 : 4);
        layer(
          0.06,
          0.956,
          0.033,
          ruby,
          6,
          steps,
          hi ? 10 : 4,
          start + (front ? 0 : 0.009),
          end - 0.016,
        );
        layer(0.101, 0.148, 0.036, [0.86, 0.018, 0.027], 11, steps);
        layer(0.831, 0.909, 0.037, [0.78, 0.082, 0.092], 6, steps);
        const n = hi ? 16 : 6;
        for (let j = 0; j < n; j++) {
          const a = mix(start, end, (j + 0.08) / n),
            b = mix(start, end, (j + 0.92) / n);
          if (hi) {
            layer(0.189, 0.795, 0.038, [0.73, 0.013, 0.025], 6, 3, 3, a, b);
            for (let i = 0; i < 3; i++)
              layer(
                0.216 + i * 0.195,
                0.36 + i * 0.195,
                0.042,
                red,
                18,
                3,
                2,
                a + 0.003,
                b - 0.003,
              );
          } else layer(0.21, 0.739, 0.044, red, 18, 2, 2, a, b);
        }
        for (let i = 0; i < (front ? 5 : 4); i++) {
          const t = mix(start, end, (i + 0.5) / (front ? 5 : 4));
          blinker(surface(t, 0.47, 0.079), front ? 0.52 : 0.45);
        }
        if (hi) {
          wire(
            seq(steps, (u) => surface(mix(start, end, u), 0.047, 0.034)),
            0.008,
            black,
          );
          wire(
            seq(steps, (u) => surface(mix(start, end, u), 0.802, 0.043)),
            0.005,
            [0.952, 0.172, 0.112],
            6,
            5,
          );
        }
      }
  }
}
