import { person } from "./people.js?v=8";
import { mesh, rng } from "./geometry.js?v=8";

const tau = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const clamp = (x) => Math.max(0, Math.min(1, x));
const bell = (x) => Math.exp(-x * x);
const rgb = (hex) => [
  (hex >> 16) / 255,
  ((hex >> 8) & 255) / 255,
  (hex & 255) / 255,
];
const scale = (color, w) => color.map((c) => c * w);
const snow = rgb(0xfff4e8),
  gold = rgb(0xffba54),
  graphite = rgb(0x292938),
  steel = rgb(0xa2b6ce);
const looks = [
  // Kureha, Yukino, Ren. Model measurements in metres.
  {
    base: 5,
    width: 0.93,
    height: 0.985,
    roll: -0.05,
    coat: rgb(0xd6152a),
    accent: rgb(0xffe0ae),
    hem: 0.815,
  },
  {
    base: 1,
    width: 0.94,
    height: 0.965,
    roll: 0.063,
    coat: rgb(0xf9f2e7),
    accent: rgb(0x14645d),
    hem: 0.405,
  },
  {
    base: 0,
    width: 1.02,
    height: 1.025,
    roll: -0.03,
    coat: rgb(0x1e202b),
    accent: rgb(0x365e91),
    hem: 0.837,
  },
];

// Extract the articulated anatomy, using joints and the neck transition
// rather than fixed offsets. Stage right is mirrored from the free arm so
// neither hand inherits the shoulder bag pose of the street pedestrians.
function anatomy(tri, height) {
  const run = (start, condition) => {
    for (let i = start; i < tri.length; i += 27)
      if (condition(tri[i], tri[i + 1] / height, tri[i + 6])) return i;
    throw Error("Incompatible pedestrian mesh");
  };
  // The two complete leg sections are followed by a central garment ring.
  const foot = run(0, (x, y) => x > 0.025 && y < 0.049);
  const legs = run(
    foot,
    (x, y, u) => Math.abs(x) < 0.005 && y > 0.42 && Math.abs(u) < 0.003,
  );
  const arm = run(legs, (x, y, u) => x < -0.14 && y > 0.8 && u > 0.068);
  const second = run(arm, (x, y) => x > 0.14 && y > 0.8);
  // The chin starts the connected head surface below the first cheek.
  let head = run(second, (x, y) => y > 1.535);
  while (head > second && tri[head - 26] / height > 1.476) head -= 27;
  return { legs, arm, second, head };
}

export function player(index, hi) {
  const id = ((index % 3) + 3) % 3;
  const { base, width, height, roll, coat, accent, hem } = looks[id];
  const red = id === 0,
    white = id === 1,
    black = id === 2;
  const random = rng(875 + id),
    m = mesh(),
    out = m.tri;
  const body = person(base, hi, true),
    t = body.tri;
  const { legs, arm, second, head } = anatomy(t, height);
  const push = (x, y, z, color, stride = 0, rise = 0) => [
    x,
    y * height,
    z,
    ...color,
    stride,
    rise,
    4,
  ];
  const shine = (a, y) =>
    bell((sin(a + 0.51) - 0.15 * sin(y * 22)) / 0.16) +
    0.45 * bell((sin(a - 0.9) - 0.08 * sin(y * 34)) / 0.065);

  for (let i = 0; i < legs; i += 9) {
    const y = t[i + 1] / height,
      x = t[i] * (1 - 0.14 * clamp((t[i + 1] / height - 0.77) / 0.1)),
      z = t[i + 2];
    const c = t.slice(i + 3, i + 6);
    if (y > 0.13) {
      c[0] *= white ? 0.56 : 0.79;
      c[1] *= white ? 0.63 : 0.97;
      c[2] *= white ? 0.83 : 1.19;
    } else if (red && y > 0.03 && Math.abs(x) > 0.11) {
      c[0] *= 1.35;
      c[1] *= 0.33;
      c[2] *= 0.38;
    }
    // Flatten the load-bearing sole. During swing the toe comes up
    // after the heel, while the planted foot stays on the ground.
    const lift = 1 - clamp((y - 0.03) / 0.08);
    const rise = t[i + 7] * (1 + lift * 0.15 * clamp((0.16 - z) * 4));
    out.push(
      ...push(
        x,
        Math.max(0, y - (hi ? 0.003 : 0.004) * lift),
        z,
        c,
        t[i + 6],
        rise,
      ),
    );
  }
  for (const side of [-1, 1]) {
    for (let i = arm; i < second; i += 9) {
      const rawY = t[i + 1] / height;
      const x0 = t[i] - roll * (rawY - 1.05) * clamp((rawY - 0.68) / 0.55);
      const y0 = rawY + x0 * roll * clamp((rawY - 0.68) / 0.55);
      const z0 = t[i + 2] - 0.05 * x0 * clamp((y0 - 0.68) / 0.55);
      const h = clamp((1.12 - y0) / 0.25),
        swing = side === 1 ? 0.285 : 0.135;
      const z = z0 + h * ((1.08 - y0) * sin(swing) + z0 * (cos(swing) - 1));
      const y = y0 + h * ((1.08 - y0) * (1 - cos(swing)) + z0 * sin(swing));
      let x = -side * x0 + side * (0.008 + 0.008 * h);
      const brightness = t[i + 3];
      const value = brightness / [0.67, 0.68, 0.15][id];
      let c;
      if (y0 > 0.84) {
        const sh = shine((Math.abs(x) - 0.23) * 15, y0);
        const pleat = cos(62 * y0 + z0 * 10);
        if (red) x += side * 0.006 * pleat;
        c = scale(
          y0 < 0.873 ? (white ? accent : graphite) : coat,
          value * (0.96 + 0.1 * pleat),
        );
        if (!white)
          c = c.map(
            (b, k) => b + sh * (red ? 0.052 : 0.071) * (k === 2 ? 1.13 : 1),
          );
        if (
          (red && hi && Math.abs(y0 - 1.205) < 0.013) ||
          (white && Math.abs(y0 - 0.915) < 0.008)
        )
          c = scale(white ? gold : snow, value * 0.93);
        if (hi) {
          const stitch =
            bell((z0 + 0.012 - 0.019 * sin(y0 * 11)) / 0.009) *
            clamp((Math.abs(x) - 0.255) * 32);
          const rib = bell((y0 - 0.883) / 0.023) * sin(170 * z0 + 28 * x);
          c = scale(c, 1 - 0.31 * stitch + 0.124 * rib);
          x += side * (0.0015 * rib - 0.0026 * stitch);
        }
      } else {
        const glove = red ? graphite : white ? rgb(0x834934) : rgb(0x312d35);
        c = scale(glove, brightness / (red ? 0.43 : 0.31));
      }
      out.push(
        ...push(
          x,
          y,
          z,
          c,
          -side * t[i + 6] * (side === 1 ? 0.86 : 1.06),
          side * 1e-6,
        ),
      );
    }
  }

  // Parametric panels, including sewn seams, a closed ring when periodic.
  function grid(n, r, point, closed = false) {
    let previous;
    for (let j = 0; j <= r; j++) {
      const row = [];
      for (let i = 0; i < (closed ? n : n + 1); i++)
        row.push(point(i / n, j / r, i, j));
      if (previous)
        for (let i = 0; i < n; i++) {
          const k = closed ? (i + 1) % n : i + 1;
          out.push(
            ...previous[i],
            ...previous[k],
            ...row[k],
            ...previous[i],
            ...row[k],
            ...row[i],
          );
        }
      previous = row;
    }
  }
  function globe(
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    n = hi ? 14 : 6,
    r = hi ? 9 : 4,
    rough = 0,
  ) {
    grid(
      n,
      r,
      (u, v) => {
        const a = tau * u,
          b = (v - 0.5) * 3.135,
          k = 1 + rough * sin(a * 7 + b * 5) * cos(a * 4 - b * 13);
        const p = cos(b) * k;
        return push(
          x + w * p * sin(a),
          y + h * k * sin(b),
          z + d * p * cos(a),
          scale(c, 0.9 + 0.22 * sin(b) + 0.13 * p * sin(a) + 0.26 * (k - 1)),
        );
      },
      true,
    );
  }
  function braid(c, points, r, n = hi ? 8 : 4) {
    const from = out.length;
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1],
        b = points[j];
      m.tube(a, b, a[3] ?? r, b[3] ?? r, c, n);
    }
    for (let i = from; i < out.length; i += 9) {
      out[i + 1] *= height;
      out[i + 6] = out[i + 7] = 0;
      out[i + 8] = 4;
    }
  }
  function ring(c, y, xr, zr, h, z = 0, n = hi ? 48 : 14, tilt = 0) {
    grid(
      n,
      hi ? 5 : 2,
      (u, v) => {
        const a = tau * u,
          b = Math.PI * v,
          k = 0.963 + 0.037 * sin(b);
        return push(
          xr * k * sin(a),
          y + h * (v - 0.5) + tilt * sin(a),
          z + zr * k * cos(a),
          scale(c, 0.69 + 0.26 * sin(b) + 0.14 * sin(a) + 0.19 * v),
        );
      },
      true,
    );
  }
  function contour(y, levels) {
    const j = levels.findIndex((q) => q[0] >= y);
    if (j <= 0) return levels[j === 0 ? 0 : levels.length - 1];
    const a = levels[j - 1],
      b = levels[j],
      f = (y - a[0]) / (b[0] - a[0]);
    const prev = levels[Math.max(0, j - 2)],
      next = levels[Math.min(levels.length - 1, j + 1)];
    return a.map((e, k) => {
      const d = b[k] - e,
        span = b[0] - a[0];
      const m0 = ((b[k] - prev[k]) * span) / (b[0] - prev[0]);
      const m1 = ((next[k] - e) * span) / (next[0] - a[0]);
      return e + d * f + f * (1 - f) * ((1 - f) * (m0 - d) + f * (d - m1));
    });
  }
  const sizes = [
    [hem, white ? 0.287 : 0.189, white ? 0.212 : 0.139],
    ...(white
      ? [
          [0.64, 0.244, 0.175],
          [0.88, 0.195, 0.141],
        ]
      : [[hem + 0.036, 0.207, 0.146]]),
    [0.965, white ? 0.179 : 0.184, 0.132],
    [1.066, white ? 0.153 : 0.18, 0.115],
    [1.205, 0.185, 0.136],
    [1.32, 0.203, 0.14],
    [1.394, 0.199, 0.112],
    [1.447, 0.107, 0.077],
    [1.457, 0.049, 0.045],
  ];
  // Match the dimensions of the baffles on either side of the front zip.
  function cloth(a, y) {
    const [, w, d] = contour(y, sizes),
      s = sin(a),
      c = cos(a);
    const fall = clamp((1.023 - y) / 0.5);
    const fold = sin(7 * a + y * 4) + 0.6 * cos(13 * a - 8 * y);
    const pleat =
      (1 -
        cos(((y - hem) * tau) / 0.097 + 0.42 * sin(3 * a) + 0.3 * cos(4 * a))) *
      0.5;
    const crease = sin(12 * a + y * 59 + sin(3 * a)) * bell((y - 1.07) / 0.108);
    const weave = hi
      ? 0.46 * sin(24 * a + 74 * y) +
        0.29 * cos(131 * y - 27 * a) +
        0.16 * sin(36 * a - 169 * y)
      : 0;
    const shoulder = bell((y - 1.349 + 0.133 * s * s) / 0.078);
    const dart = bell((Math.abs(s) - 0.683 - 0.089 * sin(y * 9)) / 0.063);
    const baseRelief = red
      ? 0.018 * pleat + 0.002 * fold
      : (white ? 0.003 + 0.009 * fall : 0.004) * fold + 0.004 * crease;
    const relief =
      baseRelief +
      0.0019 * weave +
      0.0026 * shoulder * sin(17 * a + 49 * y) +
      0.0047 *
        bell((y - 1.24 + 0.117 * Math.abs(s)) / 0.09) *
        sin(9 * a - 52 * y) *
        s *
        s -
      0.0024 * bell((y - 1.011) / 0.065) * cos(12 * a + 74 * y) -
      0.0027 * dart;
    const x = (w + relief) * s,
      z = (d + relief) * c + 0.021 * clamp((y - 1.1) / 0.36);
    const h = y + fall * 0.015 * sin(4 * a) + 0.004 * crease;
    const lit =
      0.88 +
      0.055 * fold +
      0.086 * crease +
      0.135 * s -
      0.17 * bell((y - 1.36) / 0.04) +
      0.025 * cos(34 * a + y * 51) +
      0.047 * weave -
      0.096 * dart;
    let dye = scale(coat, lit * (red ? 0.68 + 0.45 * pleat : 1));
    if (!white) {
      const gloss =
        (red ? 0.079 : 0.058) * shine(a, y) +
        (red ? 0.066 : 0.035) * bell((pleat - 0.76) / 0.14);
      dye = dye.map((b, k) => b + gloss * (k === 2 ? 1.28 : 1));
    }
    const stride = fall * clamp(Math.abs(x) * 15) * Math.sign(x) * 0.124;
    return push(x, h, z, dye, stride);
  }
  const panels = hi ? 88 : 25;
  grid(
    panels,
    hi ? (white ? 64 : 55) : red ? 18 : 19,
    (u, v) => cloth(u * tau, hem + (1.457 - hem) * v),
    true,
  );
  // The bottom ring folds inward. Its leading edge shares the exact
  // position and animation weight of the outer shell, even mid-stride.
  grid(
    panels,
    hi ? 5 : 2,
    (u, v) => {
      const a = u * tau,
        p = cloth(a, hem);
      p[0] *= 1 - 0.49 * v * v;
      p[1] += height * v * 0.063;
      p[2] *= 1 - 0.58 * v * v;
      p.splice(3, 3, ...scale(coat, 0.43 - 0.28 * v));
      return p;
    },
    true,
  );
  // The neck blends under the jaw. Neck and scarf remain attached
  // to the shoulders as the head glances. The sunken upper edge closes
  // the gap between the woollen roll and the nape.
  globe(rgb(0x885948), -0.006, 1.481, 0.027, 0.053, 0.097, 0.054);
  if (!hi) {
    ring(
      white ? accent : graphite,
      1.415,
      0.124,
      0.134,
      0.118,
      0.026,
      16,
      0.021,
    );
    ring(!red ? accent : snow, 1.452, 0.115, 0.12, 0.064, 0.027, 18, -0.019);
  } else {
    const wool = red ? snow : accent;
    for (const layer of [0, 1]) {
      const tone = layer ? wool : white ? scale(wool, 0.79) : graphite;
      grid(
        78,
        14,
        (u, v) => {
          const a = u * tau,
            cc = cos(a),
            ss = sin(a),
            t = v * Math.PI;
          const strain = sin(a * (layer ? 4 : 3) + v * 4);
          const rim = sin(t) ** 0.67;
          const fold =
            0.006 * strain +
            0.0016 * cos(24 * a + t) +
            0.0032 * sin(a * 8 - t * 3);
          const wrap = layer ? 1 - 0.59 * v ** 6 : 1 - 0.16 * v ** 10;
          const xr = (layer ? 0.11 : 0.121) + 0.013 * rim + fold;
          const zr = (layer ? 0.118 : 0.128) + 0.016 * rim + fold;
          const h =
            (layer ? 1.397 + 0.107 * v : 1.356 + 0.083 * v) +
            ss * (layer ? -0.014 : 0.016) -
            0.009 * cc +
            0.005 * sin(3 * a + 0.23 * layer) +
            0.006 * strain -
            0.023 * layer * v ** 9;
          const nap =
            0.66 +
            0.13 * strain +
            0.28 * rim +
            0.034 * sin(103 * a + 3 * v) +
            0.047 * sin(21 * t - 5 * a);
          const dye = white && layer && v < 0.17 ? scale(wool, 1.23) : tone;
          return push(
            xr * wrap * ss,
            h,
            0.021 + 0.005 * layer + zr * wrap * cc,
            scale(dye, nap * (1 - 0.4 * v ** 8)),
          );
        },
        true,
      );
    }
    // Topstitched diagonal overfold, secured under the throat.
    grid(39, 8, (u, v) => {
      const a = -1.66 + 3.79 * u;
      const ss = sin(a),
        cc = cos(a),
        fold = sin(Math.PI * v),
        taper = sin(Math.PI * u);
      const h =
        1.457 -
        0.013 * ss -
        0.01 * cc +
        0.009 * sin(4 * a) +
        (0.042 * v - 0.021) * (0.32 + 0.68 * taper);
      const drape = 0.009 * fold + 0.007 * taper + 0.003 * cos(13 * a - v * 5);
      const stitch = v > 0.82 && v < 0.94;
      const tone = stitch ? scale(wool, 1.23) : wool;
      return push(
        (0.12 + drape) * ss,
        h,
        0.021 + (0.132 + drape) * cc,
        scale(
          tone,
          0.59 +
            0.34 * fold +
            0.15 * ss +
            0.071 * sin(3 * a + 6 * v) +
            0.07 * cos(21 * a),
        ),
      );
    });
  }
  // The same walk channels animate the split hem, front placket and tails.
  function patch(u, v, c, offset = 0.005) {
    const point = cloth(u, v);
    point[0] += offset * sin(u);
    point[2] += offset * cos(u);
    point.splice(3, 3, ...c);
    return point;
  }
  if (hi) {
    // A rouleau along each shoulder and stitching that follows the
    // taper of the cut. Sewn into the same panel to share all poses.
    for (const side of [-1, 1]) {
      const piping = scale(coat, white ? 0.79 : 1.41);
      grid(4, 34, (u, v) => {
        const angle = side * (0.66 + v * 1.7);
        const y = 1.371 + 0.028 * sin(Math.PI * v) + 0.007 * (u - 0.5);
        return patch(
          angle,
          y,
          scale(piping, 0.74 + 0.48 * sin(Math.PI * u)),
          0.004 + 0.002 * sin(Math.PI * u),
        );
      });
      for (let j = 0; j < 21; j++) {
        const y = hem + 0.081 + (j * (1.234 - hem)) / 21;
        grid(1, 2, (u, v) =>
          patch(
            side * (0.853 + 0.017 * (u - 0.5)),
            y + 0.008 * v,
            scale(coat, white ? 0.76 : 1.62),
            0.003,
          ),
        );
      }
    }
  }
  if (hi) {
    // Double rows of recessed stitching across the back vent, as seen
    // from the third-person walking camera. Follow the bent garment skin.
    for (const side of [-1, 1]) {
      const color = scale(white ? coat : graphite, white ? 0.71 : 1.67);
      const finish = white ? 0.84 : 1.187;
      grid(4, 36, (u, v) => {
        const a = Math.PI + side * (0.038 + 0.009 * sin(5 * v) + 0.028 * u);
        const y = hem + 0.009 + v * (finish - hem);
        return patch(
          a,
          y,
          scale(color, 0.88 + 0.18 * sin(Math.PI * u)),
          0.001 + 0.0025 * sin(Math.PI * u),
        );
      });
      for (let i = 0; i < 28; i++) {
        grid(1, 2, (u, v) => {
          const t = (i + 0.5 * v) / 28;
          return patch(
            Math.PI + side * (0.051 + 0.009 * sin(5 * t) + 0.006 * u),
            hem + 0.013 + t * (finish - hem),
            scale(color, 1.34),
            0.004,
          );
        });
      }
    }
    if (white)
      for (let side of [-1, 1]) {
        // Welted side pockets with a slender shadow under the rolled lip.
        grid(8, 17, (u, v) =>
          patch(
            side * (0.623 + 0.334 * v + 0.141 * (u - 0.5)),
            1.002 - 0.151 * v - 0.014 * u,
            scale(coat, 0.59 + 0.34 * sin(Math.PI * u) + 0.12 * u),
            0.004 + 0.011 * sin(Math.PI * u),
          ),
        );
      }
    if (red)
      for (let j = 0; j < 4; j++) {
        grid(
          82,
          4,
          (u, v) => {
            const a = tau * u;
            const y =
              hem +
              0.097 * (j + 1) -
              (0.097 * (0.42 * sin(3 * a) + 0.3 * cos(4 * a))) / tau +
              0.007 * (v - 0.5);
            return patch(
              a,
              y,
              scale(coat, 0.46 + 0.29 * Math.abs(2 * v - 1)),
              0.0025,
            );
          },
          true,
        );
      }
    if (black)
      for (let side of [-1, 1]) {
        // Rolled panels sewn over the ribs of the leather jacket.
        for (let j = 0; j < 7; j++)
          grid(14, 5, (u, v) => {
            const a = Math.PI + side * (0.73 + 0.61 * u),
              y = 0.912 + 0.032 * j + 0.057 * u + 0.031 * v;
            const rise = sin(Math.PI * v) * sin(Math.PI * u);
            return patch(
              a,
              y,
              scale(coat, 0.76 + 0.43 * rise + 0.28 * v),
              0.003 + 0.008 * rise,
            );
          });
      }
  }
  grid(hi ? 4 : 2, hi ? 52 : 13, (u, v) =>
    patch(
      (u - 0.5) * (white ? 0.125 : 0.071),
      hem + 0.008 + v * (1.407 - hem),
      scale(white ? coat : graphite, 0.65 + 0.45 * u),
    ),
  );
  if (white) {
    for (const side of [-1, 1]) {
      grid(hi ? 7 : 2, hi ? 11 : 4, (u, v) => {
        const a = side * (0.04 + 0.66 * v + (0.32 - 0.07 * v) * u);
        return patch(
          a,
          1.105 + 0.292 * v - 0.048 * u * (1 - v),
          scale(coat, 0.74 + 0.32 * u + 0.074 * sin(3 * v)),
          0.013 + 0.016 * u,
        );
      });
      for (let j = 0; j < 4; j++) {
        const h = 0.838 + 0.082 * j;
        const [x, y, z] = patch(side * 0.24, h, gold, 0.009);
        globe(
          gold,
          x,
          y / height,
          z,
          0.009,
          0.009,
          0.004,
          hi ? 10 : 5,
          hi ? 5 : 3,
        );
      }
    }
    ring(rgb(0xe0ccad), 1.062, 0.177, 0.129, 0.059, 0, hi ? 52 : 18, 0.006);
    for (let side of [-1, 1]) {
      braid(
        gold,
        [
          [side * 0.032, 1.043, 0.131],
          [side * 0.032, 1.081, 0.131],
        ],
        0.004,
      );
      braid(
        gold,
        [
          [-0.032, 1.062 + side * 0.02, 0.131],
          [0.032, 1.062 + side * 0.02, 0.131],
        ],
        0.004,
      );
      // A knotted sash below the back waist.
      grid(hi ? 7 : 3, hi ? 16 : 4, (u, v) => {
        const h = 1.085 - 0.267 * v + side * v * 0.038;
        const a = Math.PI + side * (0.05 + 0.39 * v) + 0.31 * (u - 0.5);
        return patch(
          a,
          h,
          scale(coat, 0.82 + 0.21 * sin(u * 4 + v)),
          0.022 + 0.011 * sin(v * 4),
        );
      });
    }
    // Loose knit scarf. Vary the fall and motion of each end independently.
    for (let side of [-1, 1]) {
      grid(hi ? 10 : 4, hi ? 19 : 7, (u, v) => {
        const a = Math.PI + 0.47 + side * (0.27 + 0.33 * v) + 0.56 * (u - 0.5);
        const h = 1.441 - v * (0.406 + 0.078 * side);
        const c = hi && v > 0.84 && v < 0.96 ? gold : accent;
        const p = patch(
          a,
          h,
          scale(c, 0.78 + 0.22 * sin(9 * u + v * 6) + 0.25 * u),
          0.049 + 0.007 * sin(4 * v + u),
        );
        p[6] = v * v * 0.037;
        return p;
      });
      if (hi)
        for (let j = 0; j < 19; j++) {
          const u0 = (j + 0.42) / 19;
          const h0 = 1.441 - (0.406 + 0.078 * side);
          const a0 = Math.PI + 0.47 + side * 0.6 + 0.56 * (u0 - 0.5);
          grid(2, 4, (u, v) => {
            const a = a0 + 0.016 * (u - 0.5) + v * 0.026 * sin(j * 3.1 + v);
            const p = patch(
              a,
              h0 - (0.031 + 0.007 * cos(j)) * v,
              scale(accent, 0.77 + 0.39 * u + 0.21 * sin(j)),
              0.049 + 0.007 * sin(4 + u0) + v * 0.004,
            );
            p[6] = 0.037 + v * 0.009;
            return p;
          });
        }
    }
  } else {
    grid(
      panels,
      hi ? 5 : 2,
      (u, v) => {
        const p = patch(
          tau * u,
          hem + 0.003 + 0.032 * v,
          scale(graphite, 0.67 + 0.26 * sin(u * 48) + 0.18 * v),
          0.006,
        );
        return p;
      },
      true,
    );
    if (hi)
      for (let j = 0; j < 38; j++) {
        const h = 0.898 + j * 0.0125;
        const [x, y, z] = patch(0, h, steel, 0.01);
        braid(
          steel,
          [
            [x - 0.004, y / height, z],
            [x + 0.004, y / height + 0.003, z],
          ],
          0.0017,
          4,
        );
      }
    if (hi) {
      const [x, y, z] = patch(0, 1.319, steel, 0.014);
      const pull = [];
      for (let j = 0; j <= 16; j++) {
        const a = (tau * j) / 16;
        pull.push([
          x + 0.006 * cos(a),
          y / height - 0.018 + 0.017 * sin(a),
          z + 0.008 - 0.005 * sin(a),
        ]);
      }
      braid(steel, pull, 0.0018, 6);
      globe(steel, x, y / height, z, 0.007, 0.008, 0.007, 10, 6);
      for (const side of [-1, 1]) {
        grid(2, 48, (u, v) =>
          patch(
            Math.PI + side * (0.67 + 0.032 * (u - 0.5) + 0.081 * sin(8 * v)),
            hem + 0.05 + v * (1.331 - hem),
            scale(coat, 0.69 + 0.51 * u),
            0.004,
          ),
        );
      }
    }
    for (let side of [-1, 1]) {
      grid(hi ? 5 : 2, hi ? 16 : 5, (u, v) => {
        const a = side * (0.53 + 0.44 * v + 0.08 * (u - 0.5));
        return patch(
          a,
          1.081 - 0.149 * v,
          scale(graphite, 0.63 + 0.93 * u),
          0.008,
        );
      });
    }
  }
  if (red) {
    // Reflective yoke and a quilted hood, tucked beneath a fleece roll.
    for (let k = 0; k < 2; k++)
      grid(
        hi ? 54 : 18,
        hi ? 4 : 2,
        (u, v) => {
          const a = u * tau;
          return patch(
            a,
            1.237 + 0.085 * sin(a) ** 2 + k * 0.032 + v * (k ? 0.008 : 0.023),
            scale(k ? steel : snow, 0.77 + 0.15 * sin(a)),
            0.011,
          );
        },
        true,
      );
    grid(
      hi ? 42 : 14,
      hi ? 16 : 5,
      (u, v) => {
        const a = u * tau,
          s = sin(a),
          b = 0.29 + 0.71 * sin(1.86 * v);
        const x = 0.172 * b * s,
          y = 1.194 + (0.084 - 0.056 * v) * s * s + 0.172 * v;
        const z = -0.126 + 0.073 * cos(a) * b - 0.013 * sin(3 * a + v);
        return push(
          x,
          y,
          z,
          scale(coat, 0.79 + 0.27 * v + 0.19 * s + 0.115 * sin(5 * a + v * 6)),
        );
      },
      true,
    );
    globe(
      scale(coat, 0.51),
      0,
      1.349,
      -0.121,
      0.159,
      0.025,
      0.069,
      hi ? 24 : 9,
      hi ? 9 : 4,
    );
    // Layer the collar trim with short tapered tufts that radiate from
    // its softly curved edge and catch the coloured light behind the player.
    if (hi)
      for (let k = 0; k < 166; k++) {
        const a = 0.082 + (k / 165) * (Math.PI - 0.164);
        const x = 0.164 * cos(a),
          y = 1.39 - 0.081 * sin(a),
          z = -0.078 - 0.122 * sin(a);
        const angle = (k * 2.39996) % tau;
        const dye = scale(snow, 0.64 + 0.21 * cos(k * 2.13));
        grid(1, 4, (u, v) => {
          const reach = 0.017 + v * (0.011 + 0.005 * sin(k * 8.3));
          const offset = (u - 0.5) * (0.0067 - 0.0063 * v);
          return push(
            x +
              offset * sin(a) +
              reach * 0.9 * cos(angle) * cos(a) -
              0.007 * v * v,
            y + reach * sin(angle) - 0.004 * v * v,
            z + offset * cos(a) - reach * 0.94 * cos(angle) * sin(a),
            scale(dye, 0.83 + 0.37 * v + 0.08 * u),
          );
        });
      }
    const count = hi ? 24 : 12;
    for (let i = 0; i < count; i++) {
      const a = 0.082 + (i / (count - 1)) * (Math.PI - 0.164);
      globe(
        scale(snow, 0.84 + 0.11 * random()),
        0.164 * cos(a),
        1.39 - 0.081 * sin(a),
        -0.078 - 0.122 * sin(a),
        hi ? 0.022 : 0.038,
        0.028,
        0.027,
        hi ? 8 : 5,
        hi ? 5 : 3,
        0.12,
      );
    }
    globe(
      snow,
      -0.051,
      1.81,
      -0.007,
      0.052,
      0.052,
      0.052,
      hi ? 29 : 10,
      hi ? 19 : 6,
      0.159,
    );
    if (hi)
      for (let j = 0; j < 25; j++) {
        const a = (tau * j) / 25;
        globe(
          scale(snow, 0.84 + 0.15 * random()),
          -0.051 + 0.046 * sin(a),
          1.81 + 0.022 * sin(a * 6),
          -0.007 + 0.042 * cos(a),
          0.013,
          0.014,
          0.016,
          7,
          4,
          0.235,
        );
      }
  }
  // Folded leather epaulettes and the ginkgo embroidered across Ren's back.
  if (black) {
    for (const side of [-1, 1]) {
      grid(hi ? 16 : 6, hi ? 5 : 2, (u, v) => {
        const a = side * (0.59 + u * 1.94);
        return patch(
          a,
          1.343 + 0.032 * v + 0.011 * cos(a * 5),
          scale(steel, 0.54 + 0.24 * v),
          0.008,
        );
      });
      grid(hi ? 8 : 3, hi ? 13 : 5, (u, v) => {
        const a = side * (0.021 + 0.483 * v + 0.39 * u);
        return patch(
          a,
          1.139 + 0.257 * v - 0.04 * u,
          scale(graphite, 0.87 + 0.32 * u),
          0.016 + 0.026 * u,
        );
      });
    }
    // Fan-shaped veins continue into a single, curving stem.
    const stem = [];
    for (let i = 0; i <= 9; i++) {
      const q = i / 9;
      const [x, y, z] = patch(
        Math.PI - 0.124 * (1 - q) ** 2,
        1.059 + q * 0.129,
        gold,
        0.015,
      );
      stem.push([x, y / height, z]);
    }
    braid(gold, stem, 0.0034);
    grid(hi ? 64 : 21, hi ? 14 : 6, (u, v) => {
      const a = (u - 0.5) * 2.21 - 0.134;
      const w = 0.022 + 0.978 * v;
      const length =
        w *
        (0.135 +
          0.005 * sin(u * 62) -
          0.039 * bell((u - 0.5) / 0.031) -
          0.011 * bell((u - 0.31) / 0.018) -
          0.009 * bell((u - 0.74) / 0.018));
      const h = 1.187 + length * cos(a);
      return patch(
        Math.PI + length * sin(a) * 5.54,
        h,
        scale(gold, 0.68 + 0.24 * cos(105 * u) + 0.188 * v),
        0.016 + 0.005 * embroidery(a),
      );
    });
    function embroidery(a) {
      return sin(a * 14) * 0.4 + cos(a * 33) * 0.2;
    }
    grid(
      hi ? 36 : 12,
      hi ? 12 : 3,
      (u, v) => {
        const a = tau * u,
          r = 0.106 + 0.021 * sin(v * Math.PI);
        return push(
          r * sin(a),
          1.375 + 0.105 * v - 0.076 * clamp(cos(a)),
          0.03 + r * cos(a),
          scale(accent, 0.77 + 0.14 * sin(13 * a) + 0.21 * v),
        );
      },
      true,
    );
  }

  // Keep the sculpted face. Tint hair independently of skin and deepen
  // the shadow under the knitted hat. Secondary hair gets a small sway.
  for (let i = head; i < t.length; i += 9) {
    const x = t[i],
      y = t[i + 1] / height,
      z = t[i + 2];
    let c = t.slice(i + 3, i + 6);
    const hat = i >= body.hatStart;
    const hair = i >= body.hairStart && !hat;
    if (hat) c = c.map((b, k) => b * [0.265, 0.324, 0.422][k]);
    else if (hair)
      c = c.map(
        (b, k) =>
          b *
          (red
            ? [1.35, 0.86, 0.82]
            : white
              ? [0.65, 0.56, 0.91]
              : [0.78, 0.91, 1.24])[k],
      );
    const sway = t[i + 6];
    out.push(...push(x, y, z, c, sway));
  }
  const extraHead = out.length;
  if (!hi) {
    // The street LOD omits the face. Transfer a compact set of eyes,
    // eyebrows, nose and mouth to the same head pose for the player.
    const yaw = [-0.175, -0.232, 0.091][id],
      pitch = [0.049, 0.021, 0.075][id];
    function face(x, y, z) {
      const dz = z - 0.032,
        dy = y - 1.49;
      const h = 1.49 + dy * cos(pitch) - dz * sin(pitch),
        shift = dz * cos(pitch) + dy * sin(pitch);
      const left = x * width * cos(yaw) + shift * sin(yaw);
      return [
        left + roll * (h - 1.05),
        h - left * roll,
        0.032 +
          shift * cos(yaw) -
          x * width * sin(yaw) +
          (0.033 + 0.017 * sin(base)) * clamp((h - 1.05) / 0.65) +
          0.05 * left,
      ];
    }
    const hair = rgb(0x23191c);
    for (const side of [-1, 1]) {
      const eye = face(side * 0.032, 1.592, 0.121);
      globe(rgb(0x412b2a), ...eye, 0.007, 0.0041, 0.004, 7, 4);
      braid(
        hair,
        [
          face(side * 0.017, 1.594, 0.125),
          face(side * 0.032, 1.597, 0.122),
          face(side * 0.048, 1.595, 0.112),
        ],
        0.00155,
        5,
      );
      braid(
        hair,
        [
          face(side * 0.015, 1.608, 0.124),
          face(side * 0.035, 1.614, 0.118),
          face(side * 0.056, 1.612, 0.102),
        ],
        0.0026,
        5,
      );
      braid(
        rgb(0x884339),
        [face(0, 1.534, 0.127), face(side * 0.022, 1.534, 0.123)],
        0.0022,
        4,
      );
      globe(
        rgb(0xb37a65),
        ...face(side * 0.081, 1.575, 0.022),
        0.011,
        0.022,
        0.015,
        7,
        4,
      );
    }
    globe(rgb(0xba866d), ...face(0, 1.564, 0.127), 0.011, 0.009, 0.013, 9, 5);
    globe(rgb(0xb8816a), ...face(0, 1.578, 0.123), 0.007, 0.018, 0.009, 7, 4);
    // Close the underside of the hair shell in three-quarter views.
    globe(hair, ...face(0, 1.663, 0.003), 0.087, 0.078, 0.097, 13, 7);
    for (let j = 0; j < 10; j++) {
      const u = (j - 4.5) * 0.012;
      braid(
        scale(hair, 0.71 + random() * 0.57),
        [
          [...face(u - 0.013, 1.682, 0.101 - u * u * 5), 0.01],
          [...face(u, 1.639, 0.133 - u * u * 7), 0.008],
          [
            ...face(u + 0.009, 1.622 + 0.01 * sin(j * 0.86), 0.129 - u * u * 6),
            0.001,
          ],
        ],
        0.006,
        4,
      );
    }
  }
  if (white) {
    // Plum blossoms set on a pair of gold hairpins.
    const q = [0.09, 1.583, -0.045];
    for (let side of [-1, 1]) {
      braid(
        gold,
        [
          [0.015 + side * 0.003, 1.54, -0.066],
          [0.089 + side * 0.003, 1.58, -0.047],
          [0.119 + side * 0.01, 1.613, -0.035],
        ],
        0.0027,
      );
    }
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      globe(
        snow,
        q[0] + 0.016 * sin(a),
        q[1] + 0.017 * cos(a),
        q[2] + 0.007 * sin(a),
        0.012,
        0.013,
        0.009,
        hi ? 11 : 5,
        hi ? 7 : 3,
      );
    }
    globe(gold, 0.093, 1.582, -0.056, 0.01, 0.01, 0.007);
    if (hi)
      for (let k = 0; k < 2; k++) {
        const x = 0.09 + k * 0.009;
        braid(
          gold,
          [
            [x, 1.571, -0.051],
            [x + 0.006, 1.532 - 0.021 * k, -0.054],
          ],
          0.0012,
        );
        globe(
          accent,
          x + 0.006,
          1.53 - 0.021 * k,
          -0.054,
          0.005,
          0.008,
          0.005,
          9,
          5,
        );
      }
  }
  const extraHair = out.length;
  if (hi && !red) {
    // Add side-swept tapered strands where the part catches the lights.
    for (let i = 0; i < 27; i++) {
      const a = 1.12 + (3.94 * i) / 26;
      const r = 0.092 + random() * 0.005,
        stop = white ? 1.37 + random() * 0.113 : 1.544 + random() * 0.056;
      const p = white ? 0.037 : -0.018;
      braid(
        scale(white ? rgb(0x36232d) : rgb(0x202135), 0.75 + random() * 0.57),
        [
          [p, 1.739, 0.037, 0.0017],
          [
            p + 0.063 * sin(a - 0.21),
            1.703,
            0.034 + 0.084 * cos(a - 0.21),
            0.0047,
          ],
          [p + r * sin(a), 1.645, 0.037 + 0.104 * cos(a), 0.0042],
          [p + r * 0.98 * sin(a), 1.584, 0.029 + 0.109 * cos(a), 0.003],
          [p + r * 0.86 * sin(a), stop, 0.015 + 0.11 * cos(a), 0.0006],
        ],
        0.003,
        5,
      );
    }
  }
  for (let i = 0; i < out.length; i += 9) {
    if (i >= extraHair) out[i + 6] += 256;
    else if (i >= extraHead || (red && out[i + 1] > 1.69 && out[i + 6] < 1))
      out[i + 6] += 128;
    out[i + 6] += Math.round((height - 0.95) * 1000);
  }
  return m;
}
