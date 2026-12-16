// Model space: +Z points down the road. This is the right-hand-drive side.
// Hinge is [x,z], handle and seated hip are [x,y,z], distances in metres.
import { mesh } from "./geometry.js?v=8";

export const cabins = {
  ride: {
    hinge: [-0.935, 0.95],
    handle: [-0.98, 0.78, 0.14],
    seat: [-0.435, 0.445, 0.152],
    step: 0.265,
    angle: 1.2,
  },
  patrol: {
    hinge: [-0.89, 0.95],
    handle: [-0.93, 0.892, 0.053],
    seat: [-0.415, 0.505, 0.14],
    step: 0.272,
    angle: 1.19,
  },
  fire: {
    hinge: [-0.97, 2.783],
    handle: [-1.02, 1.218, 1.302],
    seat: [-0.476, 1.147, 1.64],
    step: 0.804,
    angle: 1.18,
  },
  ambulance: {
    hinge: [-0.914, 2.326],
    handle: [-0.99, 1.157, 1.297],
    seat: [-0.435, 0.933, 1.391],
    step: 0.725,
    angle: 1.16,
  },
};
const rubber = [0.014, 0.016, 0.024],
  vinyl = [0.038, 0.042, 0.057],
  charcoal = [0.069, 0.079, 0.1],
  stitch = [0.376, 0.364, 0.328],
  brushed = [0.242, 0.249, 0.263],
  chrome = [0.498, 0.519, 0.548],
  glow = [0.7, 0.885, 1.04],
  red = [0.61, 0.033, 0.014],
  black = [0.008, 0.009, 0.014],
  shades = {
    ride: [0.79, 0.155, 0.021],
    fire: [0.73, 0.021, 0.015],
    patrol: [0.71, 0.745, 0.776],
    ambulance: [0.87, 0.858, 0.84],
  };

// Surveyed along each side skin. Each row gives height, rear and front
// seam positions, then half-widths at both ends of the same belt section.
// Piecewise cuts follow the roof rake independently of the lower shut line.
const outlines = {
  ride: [
    [0.265, -0.017, 0.894, 0.912, 0.94],
    [0.311, -0.058, 0.947, 0.907, 0.943],
    [0.416, -0.058, 0.95, 0.902, 0.949],
    [0.524, -0.058, 0.95, 0.93, 0.961],
    [0.666, -0.058, 0.95, 0.969, 0.99],
    [0.729, -0.058, 0.95, 0.963, 1.0],
    [0.807, -0.058, 0.95, 0.934, 0.974],
    [0.859, -0.058, 0.95, 0.886, 0.926],
    [0.907, -0.064, 0.95, 0.876, 0.924],
    [0.984, -0.096, 0.827, 0.872, 0.895],
    [1.052, -0.134, 0.628, 0.85, 0.85],
    [1.103, -0.159, 0.422, 0.82, 0.794],
    [1.135, -0.175, 0.261, 0.786, 0.748],
    [1.158, -0.178, 0.111, 0.73, 0.698],
  ],
  patrol: [
    [0.272, -0.018, 0.906, 0.86, 0.867],
    [0.315, -0.058, 0.949, 0.863, 0.87],
    [0.541, -0.058, 0.949, 0.885, 0.891],
    [0.721, -0.058, 0.949, 0.884, 0.889],
    [0.826, -0.058, 0.949, 0.863, 0.866],
    [0.905, -0.058, 0.949, 0.823, 0.825],
    [0.982, -0.09, 0.869, 0.821, 0.818],
    [1.068, -0.133, 0.731, 0.822, 0.801],
    [1.158, -0.163, 0.533, 0.81, 0.79],
    [1.238, -0.187, 0.332, 0.794, 0.75],
    [1.291, -0.205, 0.156, 0.759, 0.712],
    [1.302, -0.185, 0.112, 0.743, 0.697],
  ],
  fire: [
    [0.902, 1.26, 2.732, 0.979, 0.978],
    [0.929, 1.207, 2.783, 0.983, 0.974],
    [1.362, 1.207, 2.783, 0.983, 0.974],
    [1.447, 1.207, 2.772, 0.983, 0.978],
    [1.627, 1.207, 2.704, 0.983, 0.978],
    [1.915, 1.207, 2.602, 0.983, 0.978],
    [2.18, 1.207, 2.497, 0.983, 0.978],
    [2.345, 1.207, 2.426, 0.983, 0.979],
    [2.384, 1.253, 2.362, 0.976, 0.974],
  ],
  ambulance: [
    [0.799, 1.125, 2.272, 0.944, 0.944],
    [0.839, 1.082, 2.326, 0.944, 0.944],
    [1.006, 1.07, 2.326, 0.944, 0.945],
    [1.265, 1.067, 2.326, 0.942, 0.942],
    [1.345, 1.064, 2.31, 0.936, 0.936],
    [1.399, 1.063, 2.284, 0.931, 0.931],
    [1.597, 1.057, 2.118, 0.91, 0.909],
    [1.777, 1.047, 1.966, 0.891, 0.891],
    [1.909, 1.039, 1.845, 0.875, 0.875],
    [2.017, 1.036, 1.718, 0.861, 0.861],
    [2.053, 1.068, 1.553, 0.857, 0.857],
  ],
};
export const pulls = {
  ride: [-0.771, 0.66, 0.29],
  patrol: [-0.759, 0.69, 0.25],
  fire: [-0.823, 1.27, 1.59],
  ambulance: [-0.794, 1.155, 1.43],
};
const mix = (a, b, t) => a + (b - a) * t;
const shade = (c, s) => c.map((v) => v * s);
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const tau = 2 * Math.PI;

// Split a convex polygon against one plane. Reuse the exact intersection
// on each side, including the original atlas row and UVs of curved lettering.
function cut(poly, signed) {
  const pos = [],
    neg = [];
  if (!poly.length) return [pos, neg];
  let a = poly.at(-1),
    u = signed(a);
  for (const b of poly) {
    const v = signed(b);
    if (u * v < 0) {
      const p = lerp(a, b, u / (u - v));
      pos.push(p);
      neg.push(p);
    }
    if (v >= 0) pos.push(b);
    if (v <= 0) neg.push(b);
    a = b;
    u = v;
  }
  if (
    pos.length === poly.length &&
    neg.length === poly.length &&
    poly.every((p) => signed(p) === 0)
  )
    neg.length = 0;
  return [pos, neg];
}
function fill(m, poly) {
  for (let j = 2; j < poly.length; j++) {
    const a = poly[0],
      b = poly[j - 1],
      c = poly[j];
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const i = c[0] - a[0],
      k = c[1] - a[1],
      l = c[2] - a[2];
    if (
      Math.abs(y * l - z * k) +
        Math.abs(z * i - x * l) +
        Math.abs(x * k - y * i) <
      1e-11
    )
      continue;
    m.tri.push(...a, ...b, ...c);
  }
}
function partition(kind, m, body, door) {
  const rows = outlines[kind],
    low = rows[0][0],
    high = rows.at(-1)[0];
  const rear = Math.min(...rows.map((r) => r[1])),
    front = cabins[kind].hinge[1];
  const shell = m.tri;
  for (let j = 0; j < shell.length; j += 27) {
    const x = Math.min(shell[j], shell[j + 9], shell[j + 18]),
      y = Math.min(shell[j + 1], shell[j + 10], shell[j + 19]),
      Y = Math.max(shell[j + 1], shell[j + 10], shell[j + 19]),
      z = Math.min(shell[j + 2], shell[j + 11], shell[j + 20]),
      Z = Math.max(shell[j + 2], shell[j + 11], shell[j + 20]);
    const wheel =
      shell[j + 8] !== 17 && shell[j + 7] === 1 && Math.abs(shell[j + 6]) > 1.1;
    // The mirrors and their stalks overhang the raked leading glass edge.
    const mirror =
      kind === "fire"
        ? x < -0.998 && y > 1.45 && z > 2.316 && Z < 2.82 && Y < 2.4
        : kind === "patrol"
          ? x < -0.835 && y > 0.91 && Y < 1.22 && z > 0.649 && Z < 0.884
          : kind === "ride"
            ? x < -0.928 && y > 0.886 && Y < 1.123 && z > 0.635 && Z < 0.88
            : false;
    if (
      mirror ||
      wheel ||
      x > -0.583 ||
      Y < low ||
      y > high ||
      Z < rear ||
      z > front
    ) {
      const dst = mirror ? door.tri : body.tri;
      for (let v = j; v < j + 27; v++) dst.push(shell[v]);
      continue;
    }
    const src = [
      shell.slice(j, j + 9),
      shell.slice(j + 9, j + 18),
      shell.slice(j + 18, j + 27),
    ];
    let [rest, stay] = cut(src, (p) => -0.576 - p[0]);
    fill(body, stay);
    [rest, stay] = cut(rest, (p) => p[1] - low);
    fill(body, stay);
    for (let i = 1; i < rows.length && rest.length; i++) {
      const a = rows[i - 1],
        b = rows[i];
      if (b[0] < y) continue;
      let slab;
      [slab, rest] = cut(rest, (p) => b[0] - p[1]);
      if (!slab.length) continue;
      const edge = (p, k) => mix(a[k], b[k], (p[1] - a[0]) / (b[0] - a[0]));
      [slab, stay] = cut(slab, (p) => p[2] - edge(p, 1));
      fill(body, stay);
      [slab, stay] = cut(slab, (p) => edge(p, 2) - p[2]);
      fill(body, stay);
      fill(door, slab);
    }
    fill(body, rest);
  }
  for (let j = 0; j < m.light.length; j++) body.light.push(m.light[j]);
}

export function splitCabin(kind, m, hi = true) {
  const body = mesh(),
    door = mesh();
  partition(kind, m, body, door);
  trim(kind, body, door, hi);
  cockpit(kind, body, hi);
  return { body, door };
}
function box(m, x, y, z, w, h, d, col, k = 0) {
  const a = x - w * 0.5,
    b = x + w * 0.5,
    c = y - h * 0.5,
    e = y + h * 0.5,
    f = z - d * 0.5,
    g = z + d * 0.5;
  m.face([a, c, f], [b, c, f], [b, e, f], [a, e, f], col, k);
  m.face([a, c, g], [a, e, g], [b, e, g], [b, c, g], col, k);
  const side = shade(col, 0.81);
  for (const u of [a, b])
    m.face([u, c, f], [u, c, g], [u, e, g], [u, e, f], side, k);
  m.face([a, e, f], [b, e, f], [b, e, g], [a, e, g], shade(col, 1.19), k);
  m.face([a, c, f], [b, c, f], [b, c, g], [a, c, g], shade(col, 0.46), k);
}
function pipe(m, points, r, col, n = 6) {
  for (let i = 1; i < points.length; i++)
    m.tube(points[i - 1], points[i], r, r, col, n);
}
function trim(kind, body, door, hi) {
  const c = cabins[kind],
    rows = outlines[kind],
    ink = shades[kind],
    base = rows[0],
    [x, y, z] = pulls[kind],
    [hx, hz] = c.hinge;
  const belt = { ride: 0.87, patrol: 0.905, fire: 1.447, ambulance: 1.345 }[
      kind
    ],
    posts = [[], []],
    lips = [[], []];
  const width = kind === "fire" ? 0.105 : kind === "patrol" ? 0.083 : 0.1;
  // Fold the stamped lip into a full-depth door card. Above the beltline
  // the glazing is set into a thinner gasket, not into the armrest moulding.
  let prev;
  for (const [h, back, front, wr, wf] of rows) {
    const t = Math.min(1, Math.max(0, (h - belt + 0.055) / 0.09));
    const pushed = mix(width, 0.025, t);
    const curr = [];
    for (let i = 0; i < 2; i++) {
      const outer = [-(i ? wf : wr), h, i ? front : back],
        inner = [outer[0] + pushed, h, outer[2]];
      const edge = [...outer];
      edge[0] -= 0.002;
      posts[i].push(edge);
      lips[i].push(inner);
      curr.push({ outer, inner });
      if (prev) {
        door.face(
          prev[i].outer,
          outer,
          inner,
          prev[i].inner,
          shade(ink, 0.42),
          6,
        );
        const shift = (a, b) => [
          a[0] + 0.008,
          a[1],
          a[2] + (i ? 1 : -1) * 0.009 + b,
        ];
        const jamb = (a) => [a[0] + 0.048, a[1], a[2] + (i ? 1 : -1) * 0.029];
        body.face(
          shift(prev[i].outer, 0),
          shift(outer, 0),
          jamb(inner),
          jamb(prev[i].inner),
          rubber,
        );
      }
    }
    if (prev) {
      const upper = h > belt + 0.045;
      door.face(
        prev[0].inner,
        prev[1].inner,
        curr[1].inner,
        curr[0].inner,
        upper ? [0.026, 0.045, 0.062] : vinyl,
        upper ? 7 : 0,
      );
    }
    prev = curr;
  }
  for (let i = 0; i < 2; i++) {
    pipe(door, posts[i], 0.006, rubber, hi ? 6 : 3);
    pipe(door, lips[i], 0.011, black, hi ? 7 : 3);
    if (hi)
      pipe(
        body,
        lips[i].map(([x, y, z]) => [x + 0.038, y, z + (i ? 1 : -1) * 0.015]),
        0.015,
        charcoal,
      );
  }
  for (const i of [0, rows.length - 1]) {
    door.face(posts[0][i], posts[1][i], lips[1][i], lips[0][i], rubber);
    pipe(door, [posts[0][i], posts[1][i]], 0.008, black, hi ? 7 : 3);
    if (i) pipe(body, [lips[0][i], lips[1][i]], 0.023, vinyl);
  }
  // Front hinges, rotary latch and striker aligned in the closed pose.
  for (const h of [base[0] + 0.104, belt - 0.177]) {
    box(body, hx + 0.045, h, hz + 0.008, 0.115, 0.08, 0.07, brushed, 8);
    door.tube(
      [hx, h - 0.044, hz],
      [hx, h + 0.044, hz],
      0.021,
      0.021,
      brushed,
      hi ? 10 : 5,
    );
    box(door, hx + 0.04, h, hz - 0.053, 0.028, 0.054, 0.113, vinyl);
  }
  const gap = rows[2][1];
  box(door, x - 0.053, y, gap, 0.038, 0.082, 0.023, brushed, 8);
  box(door, x - 0.053, y, gap - 0.013, 0.021, 0.028, 0.009, rubber);
  if (hi)
    pipe(
      body,
      [
        [x - 0.078, y - 0.047, gap - 0.03],
        [x - 0.078, y - 0.047, gap + 0.008],
        [x - 0.078, y, gap + 0.008],
        [x - 0.078, y, gap - 0.03],
      ],
      0.007,
      chrome,
    );
  // Grained inside panel with armrest, pull recess, pockets and speaker.
  const zMid = (base[1] + base[2]) * 0.5,
    length = base[2] - base[1] - 0.08;
  box(door, x - 0.055, y - 0.076, zMid, 0.117, 0.066, length, vinyl);
  box(door, x - 0.045, y - 0.035, zMid, 0.105, 0.022, length - 0.04, charcoal);
  box(door, x - 0.033, y + 0.029, z, 0.061, 0.074, 0.226, rubber);
  pipe(
    door,
    [
      [x - 0.049, y + 0.008, z - 0.107],
      [x, y, z - 0.073],
      [x, y, z + 0.074],
      [x - 0.049, y + 0.027, z + 0.106],
    ],
    0.015,
    brushed,
    hi ? 11 : 5,
  );
  box(
    door,
    x - 0.057,
    base[0] + 0.107,
    zMid - 0.076,
    0.134,
    0.126,
    length * 0.61,
    vinyl,
  );
  box(
    door,
    x - 0.044,
    base[0] + 0.173,
    zMid - 0.076,
    0.071,
    0.006,
    length * 0.54,
    black,
  );
  if (hi) {
    // Matt leather welt with a contrast double-row top stitch, recessed
    // light pipe and a circular mirror selector in the front of the grip.
    for (let j = 0; j < 28; j++) {
      const a = (j + 0.4) / 28 - 0.5;
      const z = zMid + a * (length - 0.084);
      for (let offset of [0, 0.007])
        box(
          door,
          x + 0.004,
          y - 0.069 + offset,
          z,
          0.002,
          0.0019,
          (length - 0.084) * 0.02,
          kind === "ride" ? shades.ride : stitch,
        );
    }
    const pivot = [x - 0.025, y - 0.017, zMid + 0.166];
    door.tube(
      pivot,
      [pivot[0], pivot[1] + 0.013, pivot[2]],
      0.026,
      0.024,
      black,
      16,
    );
    door.tube(
      [pivot[0], pivot[1] + 0.013, pivot[2]],
      [pivot[0], pivot[1] + 0.016, pivot[2]],
      0.024,
      0.001,
      brushed,
      16,
    );
    box(
      door,
      pivot[0],
      pivot[1] + 0.017,
      pivot[2] + 0.012,
      0.002,
      0.002,
      0.011,
      glow,
      11,
    );
    // Left and right glass controls, courtesy light and mirror adjustment.
    for (let q = 0; q < 4; q++) {
      const a = x - 0.014 - 0.031 * (q & 1),
        b = zMid + 0.038 + 0.05 * (q >> 1);
      box(door, a, y - 0.017, b, 0.026, 0.015, 0.041, black);
      box(door, a, y - 0.008, b - 0.006, 0.012, 0.002, 0.003, glow, 11);
    }
    box(
      door,
      x - 0.026,
      base[0] + 0.045,
      gap + 0.115,
      0.082,
      0.024,
      0.113,
      red,
      11,
    );
    box(
      door,
      x - 0.049,
      y - 0.107,
      zMid,
      0.085,
      0.012,
      length - 0.03,
      brushed,
      8,
    );
    box(
      door,
      x - 0.027,
      y - 0.115,
      zMid,
      0.057,
      0.003,
      length - 0.044,
      glow,
      11,
    );
    const speaker = base[2] - 0.165;
    const face = (t, r) => [
      x - 0.006,
      base[0] + 0.146 + r * Math.sin(t),
      speaker + r * Math.cos(t),
    ];
    pipe(
      door,
      Array.from({ length: 21 }, (_, j) => face((tau * j) / 20, 0.085)),
      0.005,
      brushed,
      5,
    );
    for (let q = -6; q <= 6; q++) {
      const span = Math.sqrt(0.077 ** 2 - (q * 0.011) ** 2);
      box(
        door,
        x - 0.009,
        base[0] + 0.146 + q * 0.011,
        speaker,
        0.006,
        0.008,
        2 * span,
        rubber,
      );
    }
  }
  // The patrol car has a raised handle over the sculpted metal recess.
  if (kind === "patrol") {
    const [a, b, d] = c.handle;
    pipe(
      door,
      [
        [-0.835, b - 0.016, d - 0.075],
        [a + 0.014, b, d - 0.062],
        [a, b, d + 0.059],
        [-0.838, b - 0.022, d + 0.072],
      ],
      0.013,
      chrome,
      hi ? 10 : 5,
    );
  }
  // Inner rocker and metal scuff plate, with anti-slip ribs.
  const sill = -base[3] + 0.114,
    threshold = base[0];
  box(
    body,
    sill,
    (threshold + c.step) * 0.5 - 0.035,
    zMid,
    0.238,
    threshold - c.step + 0.068,
    length + 0.144,
    rubber,
  );
  box(body, sill, threshold + 0.004, zMid, 0.169, 0.014, length, brushed, 8);
  if (hi) {
    for (let i = -2; i <= 2; i++)
      box(
        body,
        sill + 0.029 * i,
        threshold + 0.013,
        zMid,
        0.009,
        0.005,
        length - 0.021,
        rubber,
      );
    box(body, sill, threshold + 0.018, zMid, 0.052, 0.007, 0.267, black);
    box(body, sill, threshold + 0.023, zMid, 0.008, 0.003, 0.204, glow, 11);
  }
}

// Rounded sections with stitched piping on the seat back and cushion.
function cushion(m, x, y, z, w, h, d, lean, col, hi) {
  const n = hi ? 16 : 8;
  const curve = (a) => Math.sign(a) * Math.pow(Math.abs(a), 0.44);
  const row = (t, r) =>
    Array.from({ length: n + 1 }, (_, j) => {
      const a = (tau * j) / n;
      return [
        x + w * 0.5 * r * curve(Math.cos(a)),
        y + t * h,
        z + d * 0.5 * r * curve(Math.sin(a)) - lean * t,
      ];
    });
  let prev;
  for (const [t, r] of hi
    ? [
        [0, 0.005],
        [0.01, 0.77],
        [0.12, 0.96],
        [0.31, 1],
        [0.79, 0.98],
        [0.95, 0.9],
        [1, 0.69],
        [1, 0.005],
      ]
    : [
        [0, 0.71],
        [0.19, 1],
        [0.83, 0.945],
        [1, 0.65],
        [1, 0.006],
      ]) {
    const next = row(t, r);
    if (prev)
      for (let j = 0; j < n; j++)
        m.face(
          prev[j],
          prev[j + 1],
          next[j + 1],
          next[j],
          shade(col, 0.73 + 0.32 * t),
        );
    prev = next;
  }
  if (hi && h < 0.19) pipe(m, row(0.81, 0.989), 0.0028, stitch, 4);
}

function cockpit(kind, m, hi) {
  const c = cabins[kind],
    rows = outlines[kind],
    [x, y, z] = c.seat;
  const tall = kind === "fire" || kind === "ambulance",
    width = tall ? 0.804 : 0.752;
  const dashZ = c.hinge[1] - 0.093,
    back = rows[0][1] - 0.48;
  const dashY =
    kind === "fire"
      ? 1.486
      : kind === "ambulance"
        ? 1.274
        : kind === "ride"
          ? 0.839
          : 0.887;
  const leather =
    kind === "ride"
      ? [0.135, 0.069, 0.045]
      : tall
        ? [0.063, 0.088, 0.138]
        : [0.079, 0.084, 0.098];
  const highlight = kind === "ride" ? shades.ride : [0.154, 0.197, 0.251];
  const headY = y + (tall ? 0.615 : 0.533);
  // Floor, transmission tunnel and bulkheads hide the empty engine volume.
  box(
    m,
    0,
    c.step - 0.034,
    (back + dashZ) * 0.5,
    2 * width,
    0.068,
    dashZ - back + 0.36,
    rubber,
  );
  box(
    m,
    0,
    c.step + 0.5 * (dashY - c.step),
    dashZ + 0.078,
    width * 2,
    dashY - c.step,
    0.186,
    vinyl,
  );
  box(m, 0, c.step + 0.34, back, width * 2, 0.68, 0.114, vinyl);
  box(m, 0, c.step + 0.096, z + 0.08, 0.277, 0.212, 0.993, charcoal);
  box(m, 0, c.step + 0.23, z - 0.016, 0.228, 0.053, 0.326, vinyl);
  for (const side of [-1, 1]) {
    const a = side * Math.abs(x);
    for (const offset of [-0.152, 0.152]) {
      box(
        m,
        a + offset,
        c.step + 0.035,
        z + 0.052,
        0.046,
        0.052,
        0.597,
        brushed,
        8,
      );
      box(
        m,
        a + offset,
        (c.step + y) * 0.5 - 0.024,
        z + 0.036,
        0.092,
        y - c.step - 0.035,
        0.417,
        black,
      );
    }
    cushion(
      m,
      a,
      y - 0.123,
      z + 0.091,
      0.488,
      0.108,
      0.467,
      -0.016,
      leather,
      hi,
    );
    cushion(
      m,
      a,
      y - 0.042,
      z - 0.114,
      0.489,
      tall ? 0.592 : 0.502,
      0.145,
      0.093,
      leather,
      hi,
    );
    cushion(m, a, headY, z - 0.202, 0.266, 0.169, 0.143, 0.016, leather, hi);
    for (const off of [-1, 1]) {
      if (!hi) continue;
      m.tube(
        [a + off * 0.063, headY - 0.119, z - 0.203],
        [a + off * 0.063, headY + 0.021, z - 0.203],
        0.009,
        0.009,
        brushed,
        8,
      );
      const bol = a + off * 0.196;
      cushion(
        m,
        bol,
        y - 0.088,
        z + 0.076,
        0.09,
        0.115,
        0.424,
        0,
        shade(leather, 1.27),
        true,
      );
      cushion(
        m,
        bol,
        y - 0.012,
        z - 0.085,
        0.097,
        tall ? 0.521 : 0.471,
        0.147,
        0.103,
        shade(leather, 1.32),
        true,
      );
      pipe(
        m,
        [
          [bol, y + 0.055, z - 0.028],
          [bol, y + 0.312, z - 0.074],
          [bol, y + 0.418, z - 0.11],
        ],
        0.0038,
        highlight,
        5,
      );
      if (off < 0) continue;
      const buckle = a - side * 0.259;
      box(m, buckle, y + 0.013, z - 0.019, 0.044, 0.077, 0.07, black);
      box(m, buckle, y + 0.055, z - 0.019, 0.035, 0.009, 0.053, red);
    }
    if (hi) {
      for (let j = 0; j < 6; j++) {
        const dy = 0.047 + j * 0.058;
        box(
          m,
          a,
          y + dy,
          z - 0.043 - dy * 0.179,
          0.267,
          0.006,
          0.006,
          shade(leather, 0.43),
        );
      }
      // Belt runs back to the pillar without crossing the access path.
      pipe(
        m,
        [
          [a + side * 0.244, y - 0.034, z - 0.142],
          [a + side * 0.208, headY + 0.065, z - 0.287],
        ],
        0.016,
        rubber,
        6,
      );
    }
  }
  // The van and truck have external glass laid over a painted shell.
  // Recreate the inner weatherstrip, window and roof lining for the open view.
  if (tall) {
    const truck = kind === "fire";
    const glass = [0.039, 0.071, 0.113],
      top = truck ? 2.319 : 1.941;
    const shield = (u, v) => {
      const h = mix(dashY + 0.023, top, v),
        x = u * (truck ? 0.792 : 0.697);
      const z = truck
        ? 2.959 -
          0.365 * Math.max(0, h - 1.45) -
          0.09 * Math.max(0, h - 2.18) -
          0.126 -
          0.062 * u * u
        : 2.542 - 0.765 * (h - 1.28) - 0.099 - 0.065 * u * u;
      return [x, h, z];
    };
    const N = hi ? 10 : 4;
    for (let i = 0; i < N; i++) {
      let l = (2 * i) / N - 1,
        r = (2 * (i + 1)) / N - 1;
      m.face(shield(l, 0), shield(r, 0), shield(r, 1), shield(l, 1), glass, 7);
      for (const h of [0, 1])
        pipe(m, [shield(l, h), shield(r, h)], 0.026, rubber, 5);
    }
    for (const u of [-1, 1])
      pipe(m, [shield(u, 0), shield(u, 1)], 0.039, charcoal, 6);
    const s = truck ? 0.903 : 0.793,
      q = truck ? 1.256 : 1.092;
    const win = [
      [s, dashY + 0.022, q],
      [s, dashY + 0.022, dashZ - 0.019],
      [s, top - 0.018, truck ? 2.307 : 1.744],
      [s, top - 0.018, q],
    ];
    m.face(...win, glass, 7);
    pipe(m, [...win, win[0]], 0.038, vinyl);
    box(m, 0, top + 0.047, z + 0.176, 1.46, 0.054, truck ? 1.25 : 0.946, vinyl);
    if (truck) {
      box(m, 0.769, 1.185, 2.44, 0.096, 0.605, 0.53, vinyl);
      box(m, 0, 0.903, 1.987, 1.647, 0.021, 1.525, rubber);
      box(m, 0, 1.155, 2.572, 1.6, 0.597, 0.436, vinyl);
      box(m, 0, 1.03, 1.302, 1.62, 0.261, 0.176, vinyl);
    }
  }
  // Side lining, padded dashboard, metal waist trim, vents and navigation.
  box(
    m,
    width - 0.035,
    (dashY + c.step) * 0.5,
    z,
    0.09,
    dashY - c.step,
    1.255,
    vinyl,
  );
  box(m, 0, dashY - 0.149, dashZ, width * 2, 0.238, 0.344, charcoal);
  box(
    m,
    0,
    dashY - 0.021,
    dashZ - 0.018,
    width * 2 + 0.013,
    0.058,
    0.398,
    vinyl,
  );
  box(
    m,
    0,
    dashY - 0.135,
    dashZ - 0.177,
    width * 2 - 0.016,
    0.015,
    0.012,
    brushed,
    8,
  );
  const panelZ = dashZ - 0.191;
  box(m, 0, dashY - 0.041, panelZ, 0.307, 0.184, 0.054, black);
  box(
    m,
    0,
    dashY - 0.039,
    panelZ - 0.029,
    0.26,
    0.14,
    0.005,
    [0.014, 0.054, 0.103],
    6,
  );
  if (hi) {
    const screen = panelZ - 0.034;
    for (let j = 0; j < 5; j++)
      box(
        m,
        0.018,
        dashY - 0.092 + j * 0.028,
        screen,
        0.154,
        0.0018,
        0.002,
        [0.046, 0.205, 0.35],
        11,
      );
    for (const t of [-0.075, -0.031, 0.041, 0.083])
      box(
        m,
        t,
        dashY - 0.038,
        screen,
        0.003,
        0.118,
        0.002,
        [0.098, 0.171, 0.26],
        11,
      );
    pipe(
      m,
      [
        [-0.096, dashY - 0.099, screen - 0.004],
        [-0.024, dashY - 0.071, screen - 0.004],
        [-0.024, dashY - 0.017, screen - 0.004],
        [0.038, dashY - 0.017, screen - 0.004],
        [0.051, dashY + 0.018, screen - 0.004],
      ],
      0.0035,
      [0.12, 0.714, 0.876],
      4,
    );
    for (const a of [-0.649, -0.219, 0.219, 0.649]) {
      box(m, a, dashY - 0.069, panelZ + 0.008, 0.109, 0.076, 0.027, black);
      for (let i = 0; i < 4; i++)
        box(
          m,
          a,
          dashY - 0.091 + 0.014 * i,
          panelZ - 0.01,
          0.098,
          0.005,
          0.014,
          brushed,
          8,
        );
    }
    for (const a of [-0.085, 0.085]) {
      m.tube(
        [a, dashY - 0.19, panelZ + 0.01],
        [a, dashY - 0.19, panelZ - 0.025],
        0.039,
        0.035,
        brushed,
        14,
      );
      m.tube(
        [a, dashY - 0.19, panelZ - 0.025],
        [a, dashY - 0.19, panelZ - 0.03],
        0.031,
        0.03,
        black,
        14,
      );
      box(m, a, dashY - 0.169, panelZ - 0.032, 0.005, 0.011, 0.004, glow, 11);
    }
  }
  // Steering wheel, oblique column and three spokes. The wheel is centred
  // directly over the driver's legs in the local negative-X half of the cab.
  const wy = y + (tall ? 0.342 : 0.31),
    wz = z + (tall ? 0.451 : 0.403),
    r = tall ? 0.18 : 0.159;
  const rim = (a, R = r) => [
    x + R * Math.cos(a),
    wy + R * Math.sin(a),
    wz + 0.39 * R * Math.sin(a),
  ];
  const n = hi ? 32 : 14;
  pipe(
    m,
    Array.from({ length: n + 1 }, (_, j) => rim((tau * j) / n)),
    0.016,
    rubber,
    hi ? 8 : 5,
  );
  const hub = [x, wy, wz];
  m.tube(hub, [x, wy - 0.09, dashZ], 0.042, 0.062, rubber, hi ? 14 : 7);
  for (const a of [0, Math.PI, Math.PI * 1.5])
    m.tube(hub, rim(a), 0.03, 0.018, brushed, hi ? 8 : 4);
  box(m, x, wy, wz - 0.012, 0.151, 0.101, 0.053, vinyl);
  box(m, x, wy, wz - 0.042, 0.042, 0.018, 0.007, chrome, 8);
  if (hi) {
    // Wheel-mounted keys, thumb pads and two stalks on the column.
    for (const s of [-1, 1]) {
      const a = x + s * 0.098;
      box(m, a, wy, wz - 0.015, 0.046, 0.058, 0.029, vinyl);
      for (let j = -1; j <= 1; j++) {
        box(m, a, wy + j * 0.014, wz - 0.032, 0.032, 0.011, 0.005, black);
        box(m, a, wy + j * 0.014, wz - 0.035, 0.012, 0.0018, 0.002, glow, 11);
      }
      const start = [x + s * 0.03, wy + 0.011, wz + 0.084],
        end = [x + s * 0.121, wy + 0.029, wz + 0.098],
        tip = [x + s * 0.183, wy + 0.042, wz + 0.103];
      m.tube(start, end, 0.015, 0.009, rubber, 10);
      m.tube(end, tip, 0.017, 0.019, charcoal, 12);
      m.tube(
        tip,
        [tip[0] + s * 0.004, tip[1], tip[2]],
        0.019,
        0.001,
        rubber,
        12,
      );
      for (let j = 0; j < 3; j++)
        m.tube(
          lerp(end, tip, 0.55 + j * 0.104),
          lerp(end, tip, 0.589 + j * 0.104),
          0.0191,
          0.0191,
          brushed,
          12,
        );
      if (kind === "ride") {
        box(
          m,
          x + s * 0.102,
          wy + 0.013,
          wz + 0.058,
          0.038,
          0.119,
          0.012,
          brushed,
          8,
        );
        box(
          m,
          x + s * 0.102,
          wy + 0.052,
          wz + 0.05,
          0.016,
          0.004,
          0.003,
          black,
        );
        if (s === -1)
          box(
            m,
            x + s * 0.102,
            wy + 0.052,
            wz + 0.048,
            0.004,
            0.016,
            0.003,
            black,
          );
      }
    }
    // Parallel lines across the dashboard, interrupted at each vent.
    for (let i = -1; i <= 1; i += 2) {
      box(
        m,
        i * 0.436,
        dashY - 0.077,
        panelZ + 0.016,
        0.297,
        0.085,
        0.018,
        leather,
      );
      box(
        m,
        i * 0.436,
        dashY - 0.095,
        panelZ + 0.005,
        0.297,
        0.002,
        0.009,
        kind === "ride" ? [0.85, 0.26, 0.035] : [0.057, 0.23, 0.37],
        11,
      );
    }
    box(m, x, dashY - 0.026, panelZ, 0.345, 0.174, 0.106, black);
    const front = panelZ - 0.056;
    if (front > wz + 0.055)
      for (const g of [-1, 1]) {
        const gx = x + g * 0.078,
          gy = dashY - 0.018;
        const dial = (a, r) => [
          gx + r * Math.cos(a),
          gy + r * Math.sin(a),
          front - 0.004,
        ];
        pipe(
          m,
          Array.from({ length: 21 }, (_, i) => dial((tau * i) / 20, 0.065)),
          0.004,
          brushed,
          4,
        );
        for (let i = 0; i < 13; i++) {
          const a = tau * (i / 16 - 0.122);
          pipe(m, [dial(a, 0.049), dial(a, 0.056)], 0.0019, glow, 4);
        }
        pipe(m, [dial(0, 0), dial(g > 0 ? 1.29 : 2.51, 0.049)], 0.0024, red, 4);
      }
    m.tube(
      [0, c.step + 0.181, z + 0.307],
      [0, c.step + 0.298, z + 0.292],
      0.015,
      0.012,
      brushed,
      8,
    );
    cushion(
      m,
      0,
      c.step + 0.28,
      z + 0.295,
      0.063,
      0.065,
      0.063,
      0.009,
      black,
      false,
    );
    for (const a of [-0.09, 0.07]) {
      box(
        m,
        x + a,
        c.step + 0.077,
        dashZ - 0.099,
        a < 0 ? 0.061 : 0.108,
        0.106,
        0.022,
        black,
      );
      for (let j = 0; j < 4; j++)
        box(
          m,
          x + a,
          c.step + 0.043 + j * 0.019,
          dashZ - 0.112,
          0.057,
          0.005,
          0.006,
          brushed,
          8,
        );
    }
    // A-pillar grab rail on high-floor emergency vehicles.
    if (tall)
      pipe(
        m,
        [
          [x - 0.252, dashY + 0.011, dashZ - 0.035],
          [x - 0.236, dashY + 0.121, dashZ - 0.16],
          [x - 0.224, dashY + 0.368, dashZ - 0.305],
          [x - 0.224, dashY + 0.438, dashZ - 0.29],
        ],
        0.016,
        brushed,
        9,
      );
  }
}
