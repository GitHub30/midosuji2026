import { mesh, rng } from "./geometry.js?v=8";

// The palette is pre-exposed for night. Garments, lining, knitwear, hair,
// leather, build, stature and hem length vary as a set.
const looks = [
  ["252431", "23232e", "918076", "19171a", "302634", 1.02, 1.025, 0.685],
  ["b59778", "513f38", "744546", "34201d", "5b3530", 0.94, 0.965, 0.525],
  ["313844", "726249", "3b434b", "201818", "382f2a", 1.055, 1, 0.85],
  ["564651", "2a2430", "b39d84", "241b21", "c6a993", 0.944, 0.96, 0.813],
  ["3b3037", "242232", "683438", "18161b", "221c24", 0.99, 1.04, 0.755],
  ["adb1b7", "3b4153", "8e7780", "2d1c1c", "ba938d", 0.93, 0.985, 0.789],
];
const color = (s) =>
  [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const mul = (a, f) => a.map((v) => v * f);
const tau = 2 * Math.PI;

export function person(variant, detail, asSource = false) {
  const m = mesh(),
    v = variant % 6,
    random = rng(5200 + v);
  const [coat, pants, scarf, hair, bag] = looks[v].slice(0, 5).map(color);
  const [wide, tall, hem] = looks[v].slice(5);
  const down = v === 2 || v === 5,
    long = v === 1 || v === 3 || v === 5;
  const skin = color(
      ["aa7860", "c59177", "aa7868", "bb8168", "9e6a53", "bd856d"][v],
    ),
    boot = color(v === 5 ? "999191" : "242027");
  const metal = color("a98e6d"),
    sole = color(v === 2 || v === 5 ? "a69e92" : "19191d");
  const dark = color("130f18");
  // Encode movement of each joint in the material's two spare channels.
  // The feet rise on the forward swing, coat sleeves move in opposition.
  let gait = 0,
    cloth = false;
  function vertex(x, y, z, col, a, ao) {
    const nx = Math.sin(a),
      nz = Math.cos(a);
    const rim = Math.pow(Math.abs(nx), 8);
    const direct = ao * (0.665 + 0.21 * nx + 0.07 * nz + 0.16 * rim);
    const sky = ao * (0.13 - 0.09 * nx + 0.06 * rim);
    const arm = Math.abs(gait) >= 2;
    const swing = cloth
      ? Math.max(-1, Math.min(1, x / 0.062)) * Math.max(0, 0.8 - y) * 0.29
      : arm
        ? -Math.sign(gait) *
          Math.max(0, 1.32 - y) *
          (gait === 3 ? 0.047 : 0.222)
        : gait * Math.min(1, Math.max(0, (0.87 - y) / 0.756)) * 0.22;
    // See pose.js. Preserve limb identity at the shoulder and top of
    // the thigh where ordinary walking weights reach zero.
    const rise = arm
      ? Math.sign(gait) * 1e-6
      : gait * Math.max(3e-6, 0.072 * Math.min(1, (0.64 - y) / 0.53));
    return [
      x * wide,
      y * tall,
      z,
      col[0] * (direct * 1.12 + sky * 0.67) + 0.016 * rim,
      col[1] * (direct * 0.96 + sky * 0.94) + 0.011 * rim,
      col[2] * (direct * 0.84 + sky * 1.78) + 0.022 * rim,
      swing,
      rise,
      4,
    ];
  }
  // Rows describe anatomical sections in metres: y, centre x/z, x/z radii,
  // soft occlusion. A profile may modify each point for folds and hairlines.
  function loft(col, rows, n, profile) {
    let prev;
    for (let j = 0; j < rows.length; j++) {
      const [y, x, z, w, d, light = 1] = rows[j],
        curr = [];
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          s = Math.sin(a),
          c = Math.cos(a);
        const p = [x + w * s, y, z + d * c, light];
        profile?.(p, a, s, c, j, w, d);
        curr.push(vertex(p[0], p[1], p[2], p[4] ?? col, a, p[3]));
      }
      if (prev)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          if (rows[j - 1][3] > 1e-10 || rows[j - 1][4] > 1e-10)
            m.tri.push(...prev[i], ...prev[k], ...curr[k]);
          if (w > 1e-10 || d > 1e-10)
            m.tri.push(...prev[i], ...curr[k], ...curr[i]);
        }
      prev = curr;
    }
  }
  function oval(col, x, y, z, w, h, d, n = 8, bands = 4) {
    const rows = [];
    for (let i = 0; i <= bands; i++) {
      const a = (i / bands - 0.5) * Math.PI;
      rows.push([
        y + h * Math.sin(a),
        x,
        z,
        w * Math.cos(a),
        d * Math.cos(a),
        0.92 + 0.26 * Math.sin(a),
      ]);
    }
    loft(col, rows, n);
  }
  function strip(col, path, r) {
    // Woven edging, seams and straps. Cross-sections are oriented along
    // the path; the cross product stays in the plane of the garment.
    let prev;
    for (let j = 0; j < path.length; j++) {
      const [x, y, z] = path[j],
        a = path[Math.max(0, j - 1)],
        b = path[Math.min(path.length - 1, j + 1)];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1;
      const curr = [-1, 1].map((k) =>
        vertex(x + (k * r * dy) / l, y - (k * r * dx) / l, z, col, k * 0.55, 1),
      );
      if (prev)
        m.tri.push(
          ...prev[0],
          ...prev[1],
          ...curr[1],
          ...prev[0],
          ...curr[1],
          ...curr[0],
        );
      prev = curr;
    }
  }

  const clamp = (x) => Math.max(0, Math.min(1, x));
  const bell = (x) => Math.exp(-x * x);
  // Interpolate anatomical sections in physical space, preserving sharp
  // breaks at cuffs and seams. Never round over their boundary rings.
  function sample(rows, i, t) {
    const a = rows[i - 1],
      b = rows[i],
      dy = b[0] - a[0];
    const tangent = (l, r) => (l * r > 0 ? (2 * l * r) / (l + r) : 0);
    return a.map((x, k) => {
      const d = b[k] - x;
      if (k === 0 || k > 4 || !d) return x + t * d;
      const before = rows[i - 2],
        after = rows[i + 1];
      const left =
        before && a[0] > before[0]
          ? tangent(((x - before[k]) * dy) / (a[0] - before[0]), d)
          : d;
      const right =
        after && after[0] > b[0]
          ? tangent(((after[k] - b[k]) * dy) / (after[0] - b[0]), d)
          : d;
      return x + t * d + t * (1 - t) * ((1 - t) * (left - d) + t * (d - right));
    });
  }
  function sections(rows, step) {
    if (!detail) return rows;
    const result = [rows[0]];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1],
        b = rows[i],
        n = Math.ceil((b[0] - a[0]) / step);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        result.push(sample(rows, i, t));
      }
      result.push(b);
    }
    return result;
  }
  // Sweep a tapering, rounded profile along an arbitrary path. Transport
  // its normal to avoid twists as the wrist turns or the laces cross.
  function cord(col, path, radius, n = 6) {
    let u = [1, 0, 0],
      prev;
    const cross = ([x, y, z], [i, j, k]) => [
      y * k - z * j,
      z * i - x * k,
      x * j - y * i,
    ];
    const unit = (a) => mul(a, 1 / Math.hypot(...a));
    for (let j = 0; j < path.length; j++) {
      const p = path[j],
        a = path[Math.max(0, j - 1)],
        b = path[Math.min(j + 1, path.length - 1)];
      const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      let w = cross(u, t);
      if (Math.hypot(...w) < 0.01) w = cross([0, 1, 0], t);
      w = unit(w);
      u = cross(t, w);
      const curr = [];
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          r = p[3] ?? radius,
          x = r * Math.cos(a),
          y = r * Math.sin(a);
        const pos = u.map((v, k) => p[k] + x * v + y * w[k]);
        curr.push(
          vertex(
            ...pos,
            col,
            Math.atan2(pos[0] - p[0], pos[2] - p[2]),
            0.92 + 0.17 * Math.sin(a),
          ),
        );
      }
      if (prev)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          m.tri.push(
            ...prev[i],
            ...prev[k],
            ...curr[k],
            ...prev[i],
            ...curr[k],
            ...curr[i],
          );
        }
      prev = curr;
    }
  }
  // Compression creases sit mostly at articulated joints and hems.
  function fabric(p, a, s, c, stress, bias) {
    const h = p[1],
      phase =
        104 * h +
        bias * s * 4 +
        2 * c +
        Math.sin(5 * a + 12 * h) +
        1.4 * Math.sin(5 * a - 15 * h + v);
    const crease =
      stress * (0.75 * Math.sin(phase) + 0.23 * Math.sin(1.94 * phase + 2 * a));
    const texture =
      0.65 * Math.sin(12 * a + 31 * h + v) + 0.3 * Math.sin(17 * a - 50 * h);
    const relief = 0.005 * crease + 0.0016 * texture;
    p[0] += s * relief;
    p[2] += c * relief;
    p[3] *=
      1 + crease * 0.205 + 0.051 * texture + 0.026 * Math.cos(53 * a + 244 * h);
  }
  const folds = (p, a, s, c, j, w, d) => {
    const h = p[1],
      wrinkle = Math.cos(7 * a + h * 4) + 0.58 * Math.cos(13 * a - h * 9);
    const v = wrinkle * (0.019 + Math.max(0, 1 - h) * 0.061);
    p[0] += s * w * v;
    p[2] += c * d * v;
    p[1] += 0.004 * Math.sin(3 * a + h * 7);
    p[3] *= 1 + wrinkle * 0.042;
  };
  // Tailored trousers, ankle breaks, articulated footwear and shoe welts.
  for (let side of [-1, 1]) {
    gait = side;
    const x = side * (long ? 0.077 : 0.082),
      f = v === 3 || v === 2 ? 1.09 : 0.94;
    const rows = [
      [0.095, x, -0.008, 0.062 * f, 0.072, 0.62],
      [0.143, x, -0.012, 0.069 * f, 0.069, 0.96],
      [0.257, x, -0.008, 0.065 * f, 0.072, 1],
      [0.411, x, 0.018, 0.065 * f, 0.078, 0.82],
      [0.484, side * 0.092, 0.024, 0.068 * f, 0.076, 1.08],
      [0.626, side * 0.089, 0.005, 0.074 * f, 0.089, 0.92],
      [0.792, side * 0.085, -0.004, 0.084, 0.099, 0.6],
      [0.91, side * 0.082, 0, 0.09, 0.109, 0.34],
    ];
    if (detail) {
      rows.splice(
        1,
        0,
        [0.114, x, -0.003, 0.067 * f, 0.074, 1.07],
        [0.126, x, -0.014, 0.063 * f, 0.068, 0.7],
      );
      rows.splice(
        6,
        0,
        [0.427, x, 0.019, 0.069 * f, 0.08, 1],
        [0.444, x, 0.021, 0.065 * f, 0.072, 0.72],
      );
    }
    loft(pants, sections(rows, 0.019), detail ? 26 : 7, (p, ...args) => {
      folds(p, ...args);
      if (detail) {
        // Twin sewn ridges along the outside of the leg.
        const seam = bell(args[2] / 0.12) * Math.max(0, side * args[1]);
        p[0] += side * 0.0019 * seam;
        p[3] *= 1 + 0.19 * seam;
      }
      if (detail)
        fabric(
          p,
          ...args.slice(0, 3),
          0.18 +
            1.36 * bell((p[1] - 0.167) / 0.087) +
            bell((p[1] - 0.44) / 0.074),
          side,
        );
      p[3] *=
        Math.min(1, 0.6 + Math.abs(p[0]) * 5) *
        Math.min(1, 0.36 + (hem - p[1]) * 3.7 + 0.38);
      p[3] = Math.max(0.21, p[3]);
    });
    const toe = x + side * 0.009;
    if (!detail)
      loft(
        sole,
        [
          [0.004, toe, 0.045, 0.049, 0.123, 0.5],
          [0.019, toe, 0.047, 0.057, 0.134, 1],
          [0.032, toe, 0.046, 0.056, 0.132, 1.1],
        ],
        detail ? 18 : 8,
      );
    const upper = [
      [0.03, toe, 0.046, 0.056, 0.131, 0.88],
      [0.061, toe, 0.042, 0.055, 0.129, 1.25],
      [0.098, x, -0.003, 0.049, 0.064, 1.04],
      [0.134, x, -0.011, 0.043, 0.052, 0.74],
    ];
    if (detail)
      upper.splice(
        2,
        0,
        [0.078, toe, 0.028, 0.054, 0.119, 1.12],
        [0.083, x, 0.015, 0.052, 0.096, 0.82],
      );

    const last = (p, a, s, c) => {
      // Asymmetric toe box, raised toe spring and recessed instep.
      const front = clamp((p[2] - 0.052) * 8);
      p[0] += 0.006 * s * (1 - Math.abs(s)) + 0.005 * side * front;
      p[1] += 0.013 * front ** 3;
      p[3] *= 1 - 0.16 * bell((p[1] - 0.039) / 0.007);
    };
    loft(boot, sections(upper, 0.012), detail ? 24 : 8, detail ? last : null);
    if (detail) {
      loft(
        mul(sole, 0.67),
        [
          [0.003, toe, 0.045, 0.0003, 0.0004, 0.42],
          [0.003, toe, 0.045, 0.048, 0.124, 0.65],
          [0.016, toe, 0.048, 0.058, 0.134, 0.9],
          [0.021, toe, 0.048, 0.058, 0.134, 1.1],
          [0.023, toe, 0.047, 0.057, 0.132, 0.75],
          [0.034, toe, 0.046, 0.057, 0.132, 1.1],
          [0.036, toe, 0.046, 0.055, 0.13, 0.82],
        ],
        36,
        last,
      );
      // A leather heel counter and a piping strip over the sole.
      const piping = [];
      for (let j = 0; j <= 36; j++) {
        const a = (j * tau) / 36,
          s = Math.sin(a),
          c = Math.cos(a);
        const p = [toe + 0.057 * s, 0.032, 0.046 + 0.132 * c, 1];
        last(p, a, s, c);
        piping.push(p.slice(0, 3));
      }
      cord(mul(sole, 1.18), piping, 0.00165, 5);
      for (let sign of [-1, 1]) {
        cord(mul(boot, 1.31), [
          [toe + 0.054 * sign, 0.039, 0.017, 0.002],
          [toe + 0.048 * sign, 0.052, -0.021, 0.004],
          [toe + 0.034 * sign, 0.068, -0.055, 0.005],
          [toe + 0.014 * sign, 0.076, -0.077, 0.004],
          [toe, 0.076, -0.078, 0.002],
        ]);
      }
      // Recesses between raised ribs remain visible during the kick.
      for (let j = 0; j < 11; j++) {
        const z = -0.06 + 0.02 * j,
          w = 0.044 * Math.sqrt(1 - ((z - 0.045) / 0.121) ** 2);
        const spring = 0.013 * clamp((z - 0.052) * 8) ** 3;
        const tread = [];
        for (let sign of [-1, 1]) {
          const p = [toe + sign * w, 0.006 + spring, z];
          tread.push(p);
        }
        tread.splice(1, 0, [toe, 0.006 + spring, z - 0.005]);
        cord(mul(sole, 0.47), tread, 0.003, 6);
      }
      for (let sign of [-1, 1]) {
        cord(
          mul(boot, 1.42),
          [
            [x + 0.048 * sign, 0.071, -0.032],
            [x + 0.051 * sign, 0.07, 0.042],
            [toe + 0.04 * sign, 0.081, 0.088],
            [toe + 0.028 * sign, 0.076, 0.129],
          ],
          0.0023,
        );
      }
      for (let j = 0; j < 5; j++) {
        const y = 0.082 + j * 0.006,
          z = 0.123 - 0.016 * j,
          u = x + side * (0.012 - j * 0.002);
        for (let sign of [-1, 1]) {
          cord(
            mul(boot, v === 2 ? 2.35 : 1.42),
            [
              [u + sign * 0.026, y - 0.009, z],
              [u + sign * 0.017, y + 0.001, z],
              [u, y + 0.004, z - 0.006],
              [u - sign * 0.023, y - 0.001, z - 0.012],
            ],
            0.002,
            5,
          );
        }
      }
    }
  }
  gait = 0;
  const torso = [
    [hem, 0, -0.005, 0.235, 0.166, 0.57],
    [hem + 0.025, 0, -0.005, 0.239, 0.169, 1.07],
    [0.909, 0, -0.006, 0.202, 0.143, 0.99],
    [1.06, 0, -0.012, 0.176, 0.119, 0.85],
    [1.215, 0, 0.001, 0.189, 0.134, 0.98],
    [1.33, 0, 0.004, 0.199, 0.134, 0.99],
    [1.403, 0, 0.005, 0.201, 0.105, 1.21],
    [1.441, 0, 0.009, 0.12, 0.087, 1.14],
    [1.45, 0, 0.009, 0.055, 0.067, 0.76],
  ];
  if (down) {
    for (let row of torso) {
      row[3] *= 1.084;
      row[4] *= 1.1;
    }
    if (detail) {
      torso.splice(2, 4);
      for (let i = 0; i < 5; i++) {
        const y = 0.898 + i * 0.099;
        torso.splice(
          2 + 3 * i,
          0,
          [y, 0, 0.001, 0.202, 0.139, 0.69],
          [y + 0.019, 0, 0.001, 0.217, 0.152, 1.05],
          [y + 0.073, 0, 0.003, 0.214, 0.151, 1],
        );
      }
    }
  } else if (detail) {
    torso.splice(
      2,
      0,
      [hem + 0.052, 0, -0.003, 0.229, 0.162, 0.93],
      [0.901, 0, -0.004, 0.212, 0.152, 1],
    );
    torso.splice(
      6,
      0,
      [1.085, 0, -0.009, 0.182, 0.119, 1.04],
      [1.099, 0, -0.006, 0.178, 0.121, 0.94],
    );
  }
  cloth = hem < 0.8;
  loft(coat, sections(torso, 0.018), detail ? 48 : 12, (p, ...args) => {
    folds(p, ...args);
    if (detail) {
      const h = p[1],
        a = args[0],
        s = args[1],
        c = args[2];
      fabric(
        p,
        a,
        s,
        c,
        0.08 + 0.48 * bell((h - 1.07) / 0.088) + 0.36 * bell((h - hem) / 0.09),
        1,
      );
      // A narrow inverted centre pleat on the back of the overcoat.
      const seam = bell(s / 0.048) * Math.max(0, -c);
      p[2] += 0.005 * seam;
      p[3] *= 1 - 0.31 * seam;
      if (down) {
        p[1] +=
          0.012 * Math.sin(3 * a + h * 2) + 0.009 * Math.cos(5 * a - 6 * h);
        const expansion = 0.5 - 0.5 * Math.cos(64 * h + 0.49 * Math.sin(a * 3));
        p[0] += 0.008 * s * expansion;
        p[2] += 0.009 * c * expansion;
        p[3] *=
          (0.76 + 0.31 * expansion) *
          (1 - 0.15 * bell((Math.abs(s) - 0.71) / 0.057));
      }
    }
    if (cloth) p[2] += args[2] * Math.max(0, 0.74 - p[1]) * 0.106;
    const side = Math.abs(args[1]);
    p[3] *= 1 - 0.27 * side ** 5;
    p[3] *= 1 - 0.22 * Math.max(0, 1 - Math.abs(p[1] - 1.347) * 12);
  });
  cloth = false;
  if (detail) {
    strip(
      mul(coat, 0.53),
      torso.slice(0, -2).map(([y, x, z, w, d]) => [0.003, y, z + d + 0.004]),
      0.0034,
    );
    if (!down) {
      strip(
        mul(coat, 0.65),
        torso.slice(0, -2).map(([y, x, z, w, d]) => [0, y, z - d - 0.006]),
        0.002,
      );
      for (let s of [-1, 1]) {
        strip(
          mul(coat, 1.15),
          [
            [s * 0.115, 1.417, 0.075],
            [s * 0.091, 1.338, 0.135],
            [s * 0.031, 1.216, 0.148],
            [0, 1.164, 0.145],
          ],
          0.028,
        );
        strip(
          mul(coat, 0.64),
          [
            [s * 0.127, 1.03, 0.096],
            [s * 0.165, 0.926, 0.101],
          ],
          0.008,
        );
      }
      for (let i = 0; i < 4; i++)
        oval(
          mul(metal, 0.47),
          0.025,
          0.885 + i * 0.084,
          [0.151, 0.14, 0.116, 0.127][i] + 0.007,
          0.009,
          0.009,
          0.004,
          8,
          3,
        );
    }
  }
  // Sleeves angle out over the elbows. A wrist anchored to a bag swings
  // less than the free hand.
  const tote = v === 1 || v === 3 || v === 5;
  for (let s of [-1, 1]) {
    const carry = tote && s === 1;
    gait = carry ? 3 : s * 2;
    const x = carry ? 0.272 : s * (down ? 0.257 : 0.243);
    const z = carry
      ? 0.168
      : 0.025 + [0, 0.04, 0.022, 0.04, 0.021, 0.045][v] + 0.022 * s;
    const sleeve = [
      [0.863, x, z, 0.056, 0.057, 0.63],
      [0.889, x, z, 0.064, 0.066, 0.99],
      [1.01, s * 0.244, 0.014, 0.068, 0.082, 1.06],
      [1.074, s * 0.247, -0.024, 0.068, 0.079, 0.92],
      [1.194, s * 0.227, -0.019, 0.065, 0.085, 0.91],
      [1.309, s * 0.208, 0.002, 0.075, 0.086, 1.03],
      [1.386, s * 0.184, 0.006, 0.061, 0.065, 1.22],
      [1.421, s * 0.153, 0.004, 0.015, 0.021, 1.13],
    ];
    if (detail) {
      sleeve.splice(
        2,
        0,
        [0.916, x, z - 0.009, 0.059, 0.066, 0.74],
        [0.933, x, z - 0.021, 0.067, 0.071, 1.04],
      );
      sleeve.splice(
        5,
        0,
        [1.038, s * 0.249, -0.011, 0.059, 0.071, 0.71],
        [1.05, s * 0.249, -0.013, 0.066, 0.078, 0.96],
      );
    }
    loft(coat, sections(sleeve, 0.017), detail ? 24 : 6, (p, ...args) => {
      folds(p, ...args);
      if (detail) {
        const h = p[1];
        fabric(
          p,
          ...args.slice(0, 3),
          0.41 +
            0.79 * bell((h - 1.064) / 0.09) +
            0.35 * bell((h - 0.915) / 0.05),
          s,
        );
        if (down) {
          const quilt = Math.cos((h + 0.013 * args[2]) * 65);
          p[0] += 0.004 * args[1] * quilt;
          p[2] += 0.005 * args[2] * quilt;
          p[3] *= 1 + 0.105 * quilt;
        }
      }
      p[3] *= Math.min(1, 0.28 + 2.85 * Math.abs(p[0]));
    });
    const hand = down ? mul(boot, 0.84) : mul(skin, 0.76);
    if (!detail)
      loft(
        hand,
        [
          [0.749, x, z + 0.034, 0.013, 0.025, 0.68],
          [0.775, x, z + 0.031, 0.03, 0.049, 0.92],
          [0.824, x, z + 0.008, 0.028, 0.047, 0.96],
          [0.88, x, z, 0.028, 0.038, 0.55],
        ],
        detail ? 10 : 5,
      );
    if (detail) {
      // Gauntlet seam, recessed knit wrist, flared palm and individually
      // articulated digits, curling inward toward the thumb.
      loft(
        mul(coat, 0.76),
        [
          [0.842, x, z + 0.006, 0.036, 0.044, 0.65],
          [0.848, x, z + 0.006, 0.039, 0.045, 1.13],
          [0.854, x, z + 0.004, 0.038, 0.044, 0.8],
          [0.868, x, z, 0.051, 0.055, 1.03],
          [0.875, x, z, 0.049, 0.055, 0.78],
        ],
        24,
        (p, a) => (p[3] *= 1 + 0.16 * Math.sin(11 * a)),
      );
      loft(
        hand,
        [
          [0.776, x - 0.004 * s, z + 0.036, 0.012, 0.031, 0.68],
          [0.786, x, z + 0.033, 0.021, 0.043, 0.97],
          [0.798, x, z + 0.026, 0.024, 0.047, 1.09],
          [0.814, x, z + 0.018, 0.021, 0.042, 1],
          [0.839, x, z + 0.011, 0.021, 0.031, 0.9],
          [0.856, x, z + 0.003, 0.025, 0.033, 0.65],
        ],
        20,
      );
      for (let j = 0; j < 4; j++) {
        const q = z + 0.004 + 0.02 * j,
          dy = [0.012, 0.003, 0, 0.004][j],
          r = [0.009, 0.01, 0.0105, 0.01][j];
        cord(
          hand,
          [
            [x + 0.006 * s, 0.803 + dy, q - 0.009, r * 0.94],
            [x + 0.008 * s, 0.785 + dy, q, r * 1.15],
            [x + 0.006 * s, 0.766 + dy, q + 0.008, r * 0.96],
            [x + 0.003 * s, 0.76 + dy, q + 0.012, r],
            [x - s * 0.009, 0.748 + dy, q + 0.016, r * 0.85],
            [x - s * 0.021, 0.742 + dy, q + 0.017, r * 0.73],
            [x - s * 0.026, 0.743 + dy, q + 0.018, r * 0.36],
          ],
          r,
          9,
        );
      }
      cord(
        hand,
        [
          [x - 0.008 * s, 0.83, z + 0.035, 0.015],
          [x - 0.013 * s, 0.816, z + 0.051, 0.016],
          [x - 0.023 * s, 0.799, z + 0.068, 0.014],
          [x - 0.029 * s, 0.786, z + 0.073, 0.012],
          [x - 0.031 * s, 0.776, z + 0.075, 0.01],
          [x - 0.031 * s, 0.772, z + 0.075, 0.005],
        ],
        0.012,
        10,
      );
      // Raised darts on leather gloves, finger tendons on bare hands.
      for (let j = 0; j < 3; j++) {
        const offset = 0.01 + 0.019 * j;
        cord(
          mul(hand, down ? 1.48 : 1.064),
          [
            [x + s * 0.018, 0.836, z + 0.01 + offset * 0.45, 0.00083],
            [x + s * 0.022, 0.817, z + 0.009 + offset * 0.76, 0.0017],
            [x + s * 0.023, 0.798, z + 0.003 + offset, 0.0016],
            [x + s * 0.019, 0.788, z + 0.006 + offset, 0.00063],
          ],
          0.0015,
          5,
        );
      }
      const cuff = [];
      for (let j = 0; j <= 24; j++) {
        const a = (tau * j) / 24;
        cuff.push([
          x + 0.054 * Math.sin(a),
          0.862 + 0.0017 * Math.cos(3 * a),
          z + 0.056 * Math.cos(a),
        ]);
      }
      cord(mul(coat, 1.32), cuff, 0.0019, 5);
      // Rib-knit wrist guards and double-stitched shell cuffs.
      for (let n = 0; n < 28; n++) {
        const a = (n * tau) / 28,
          si = Math.sin(a),
          co = Math.cos(a);
        cord(
          mul(coat, 0.93 + 0.15 * Math.sin(3 * a)),
          [
            [x + 0.038 * si, 0.846, z + 0.006 + 0.044 * co, 0.0011],
            [x + 0.038 * si, 0.854, z + 0.004 + 0.044 * co, 0.00167],
            [x + 0.049 * si, 0.868, z + 0.055 * co, 0.001],
          ],
          0.0012,
          4,
        );
      }
      const tab = [];
      for (let n = 0; n <= 14; n++) {
        const a = (n / 14 - 0.5) * 1.42;
        tab.push([
          x + s * 0.068 * Math.cos(a),
          0.892 + 0.005 * Math.sin(2 * a),
          z + 0.069 * Math.sin(a),
        ]);
      }
      cord(mul(coat, 0.77), tab, 0.006, 5);
      oval(
        mul(metal, 0.65),
        x + 0.071 * s,
        0.892,
        z,
        0.004,
        0.007,
        0.007,
        9,
        6,
      );
    }
  }
  gait = 0;
  // Ribbed collars and layered, asymmetrically tied scarves.
  loft(
    mul(skin, 0.68),
    [
      [1.39, 0, 0.02, 0.066, 0.062],
      [1.55, 0, 0.03, 0.058, 0.062],
    ],
    detail ? 16 : 7,
  );
  loft(
    scarf,
    [
      [1.355, 0, 0.018, 0.124, 0.141, 0.57],
      [1.392, 0, 0.013, 0.149, 0.144, 0.97],
      [1.439, 0, 0.014, 0.133, 0.124, 1.19],
      [1.483, 0, 0.016, 0.115, 0.101, 0.83],
      [1.487, 0, 0.022, 0.06, 0.063, 0.51],
    ],
    detail ? 56 : 10,
    (p, ...args) => {
      folds(p, ...args);
      p[1] += 0.018 * args[1] - 0.011 * args[2];
    },
  );
  if (detail) {
    loft(
      mul(scarf, 1.03),
      [
        [1.387, 0, 0.015, 0.142, 0.14, 0.8],
        [1.403, 0, 0.016, 0.146, 0.145, 1.08],
        [1.43, 0, 0.01, 0.143, 0.136, 1.04],
        [1.441, 0, 0.007, 0.126, 0.12, 0.75],
      ],
      56,
      (p, a, s, c) => {
        p[3] *= 1 + 0.155 * Math.sin(23 * a + p[1] * 18);
        p[1] -= s * 0.031 + c * 0.018;
      },
    );

    // Woven rim with a thin contrasting piping along the diagonal.
    if (!asSource)
      for (const side of [-1, 1]) {
        const rim = [];
        for (let i = 0; i <= 58; i++) {
          const a = (i / 58) * tau,
            ss = Math.sin(a),
            cc = Math.cos(a);
          rim.push([
            0.146 * ss,
            1.405 +
              0.009 * side -
              ss * 0.031 -
              0.018 * cc +
              0.002 * Math.sin(17 * a),
            0.016 + 0.145 * cc,
          ]);
        }
        cord(mul(scarf, side > 0 ? 1.4 : 0.65), rim, 0.0022, 4);
      }
    // Three back folds around the collar conceal the closure.
    for (let j = 0; j < 3; j++) {
      const path = [];
      for (let i = 0; i <= 22; i++) {
        const a = 1.17 + i * 0.18;
        path.push([
          (0.14 - 0.006 * j) * Math.sin(a),
          1.391 + j * 0.019 + 0.025 * Math.sin(2 * a + j * 0.43),
          0.011 + (0.151 - j * 0.006) * Math.cos(a),
          0.004 + 0.006 * Math.sin((i * Math.PI) / 22),
        ]);
      }
      cord(mul(scarf, 0.92 + 0.06 * j), path, 0.007, 6);
    }
    if (v === 2 || v === 5) {
      // Down jacket hood gathered at the nape and folded over the yoke.
      loft(
        mul(coat, 0.91),
        [
          [1.159, 0, -0.129, 0.038, 0.017, 0.56],
          [1.206, 0, -0.142, 0.108, 0.035, 0.8],
          [1.254, 0, -0.134, 0.146, 0.058, 1.04],
          [1.313, 0, -0.14, 0.167, 0.068, 1.15],
          [1.353, 0, -0.127, 0.171, 0.061, 0.98],
          [1.386, 0, -0.112, 0.16, 0.057, 1.1],
          [1.397, 0, -0.101, 0.13, 0.055, 0.83],
          [1.368, 0, -0.114, 0.11, 0.043, 0.36],
        ],
        40,
        (p, a, s, c, j) => {
          p[1] += 0.063 * s * s + 0.012 * Math.sin(4 * a + j * 0.29);
          p[2] += 0.014 * Math.sin(4 * a - j * 0.53);
          p[3] *= 1 + 0.127 * Math.sin(4 * a - j * 0.4);
        },
      );
    }
    if (v === 0 || v === 1 || v === 4) {
      loft(
        scarf,
        [
          [1.035, -0.073, 0.111, 0.044, 0.016, 0.8],
          [1.13, -0.058, 0.134, 0.051, 0.018, 1],
          [1.27, -0.046, 0.152, 0.059, 0.026, 0.98],
          [1.41, 0.033, 0.131, 0.066, 0.04, 0.76],
        ],
        14,
        folds,
      );
      for (let i = 0; i < 10; i++)
        strip(
          scarf,
          [
            [-0.114 + 0.009 * i, 1.048, 0.12],
            [-0.12 + 0.009 * i, 1.008 + random() * 0.014, 0.12],
          ],
          0.0027,
        );
    }
  }
  if (tote) {
    const purseStart = m.tri.length;
    loft(
      bag,
      [
        [0.587, 0.268, -0.018, 0.042, 0.151, 0.6],
        [0.628, 0.267, -0.017, 0.074, 0.179, 0.83],
        [0.811, 0.264, -0.033, 0.071, 0.172, 1],
        [0.88, 0.261, -0.039, 0.06, 0.162, 1.13],
        [0.899, 0.259, -0.04, 0.05, 0.135, 0.64],
      ],
      detail ? 40 : 8,
      (p, a, s, c, j) => {
        if (detail) {
          p[0] += 0.008 * s * Math.abs(c);
          p[2] += 0.01 * c * Math.abs(s);
          p[1] -= 0.009 * Math.cos(3 * a + j * 0.65);
          p[3] *= 1 + 0.06 * Math.sin(9 * a + j);
        }
      },
    );

    if (detail) {
      // Reinforced outer pocket with contrasting welt and paired fasteners.
      loft(
        mul(bag, 1.08),
        [
          [0.648, 0.322, -0.025, 0.009, 0.081, 0.75],
          [0.661, 0.322, -0.025, 0.024, 0.115, 0.95],
          [0.77, 0.326, -0.03, 0.021, 0.12, 0.99],
          [0.781, 0.33, -0.03, 0.023, 0.121, 1.17],
          [0.791, 0.327, -0.03, 0.017, 0.116, 0.77],
          [0.795, 0.325, -0.03, 0.01, 0.103, 0.68],
        ],
        30,
      );
      cord(
        mul(bag, 0.72),
        [
          [0.336, 0.787, -0.137],
          [0.35, 0.78, -0.081],
          [0.353, 0.777, -0.023],
          [0.349, 0.78, 0.032],
          [0.336, 0.787, 0.087],
        ],
        0.0032,
      );
      cord(
        mul(bag, 0.68),
        [
          [0.326, 0.834, -0.155],
          [0.337, 0.835, -0.102],
          [0.34, 0.837, -0.033],
          [0.337, 0.839, 0.037],
          [0.326, 0.84, 0.087],
        ],
        0.0027,
      );
      for (let s of [-1, 1]) {
        const z = -0.04 + s * 0.103;
        cord(
          mul(bag, 1.15),
          [
            [0.324, 0.806, z],
            [0.333, 0.828, z],
            [0.334, 0.856, z],
            [0.303, 0.886, z],
          ],
          0.011,
          8,
        );
        oval(metal, 0.343, 0.828, z, 0.004, 0.005, 0.005, 9, 4);
        for (let i = 0; i < 8; i++) {
          const h = 0.667 + i * 0.013;
          cord(
            mul(bag, 1.43),
            [
              [0.342, h, -0.03 + s * 0.085],
              [0.342, h + 0.006, -0.03 + s * 0.085],
            ],
            0.0008,
            4,
          );
        }
      }
      oval(metal, 0.352, 0.736, -0.029, 0.004, 0.007, 0.014, 12, 6);
      // Lean the soft bag backward against the hip.
      for (let i = purseStart; i < m.tri.length; i += 9) {
        const h = m.tri[i + 1] / tall - 0.88;
        m.tri[i] += 0.014 - h * 0.034;
        m.tri[i + 2] += h * 0.21;
        m.tri[i + 1] -= 0.087 * (m.tri[i + 2] + 0.03);
      }
    }
    for (let s of [-1, 1]) {
      const strap = [
        [0.313, 0.866, -0.031 + s * 0.115],
        [0.246, 1.042, -0.008 + s * 0.118],
        [0.236, 1.234, 0.006 + s * 0.122],
        [0.181, 1.39, 0.005 + s * 0.082],
        [0.167, 1.426, 0.005],
      ];
      strip(bag, strap, 0.012);
      if (detail) {
        for (let i = 1; i < strap.length; i++) {
          m.tube(strap[i - 1], strap[i], 0.011, 0.011, bag, 8);
        }
      }
    }
    if (detail) {
      for (let s of [-1, 1]) {
        const path = [];
        for (let j = 0; j <= 12; j++) {
          const a = (tau * j) / 12;
          path.push([
            0.342,
            0.865 + 0.012 * Math.sin(a),
            -0.04 + s * 0.103 + 0.012 * Math.cos(a),
          ]);
        }
        cord(metal, path, 0.0028, 6);
      }
    }
  } else if (v === 2 || v === 4) {
    loft(
      bag,
      [
        [0.881, 0, -0.149, 0.091, 0.053, 0.67],
        [0.917, 0, -0.17, 0.151, 0.098, 1],
        [1.18, 0, -0.178, 0.147, 0.095, 0.89],
        [1.302, 0, -0.158, 0.109, 0.069, 1],
        [1.341, 0, -0.124, 0.043, 0.027, 1.23],
      ],
      detail ? 16 : 8,
    );
    for (let s of [-1, 1])
      strip(
        bag,
        [
          [s * 0.13, 0.995, 0.092],
          [s * 0.152, 1.223, 0.114],
          [s * 0.143, 1.431, 0.053],
          [s * 0.103, 1.217, -0.211],
        ],
        0.023,
      );
    if (detail) {
      loft(
        mul(bag, 1.18),
        [
          [0.935, 0, -0.243, 0.08, 0.033, 0.6],
          [0.981, 0, -0.248, 0.112, 0.053, 0.95],
          [1.089, 0, -0.251, 0.101, 0.048, 1.15],
          [1.101, 0, -0.214, 0.079, 0.024, 0.8],
        ],
        14,
      );

      // Backpack lid, U-shaped zip, side pockets and dangling pulls.
      const zipper = [];
      for (let j = 0; j <= 24; j++) {
        const a = (j / 24) * Math.PI;
        zipper.push([
          0.139 * Math.cos(a),
          1.044 + 0.252 * Math.sin(a) ** 0.56,
          -0.204 - 0.004 * Math.sin(a),
        ]);
      }
      cord(mul(bag, 1.64), zipper, 0.004);
      for (let s of [-1, 1]) {
        loft(
          mul(bag, 0.94),
          [
            [0.928, s * 0.134, -0.173, 0.019, 0.04, 0.63],
            [0.962, s * 0.137, -0.178, 0.036, 0.059, 0.97],
            [1.058, s * 0.138, -0.182, 0.035, 0.058, 1.07],
            [1.062, s * 0.138, -0.182, 0.036, 0.059, 0.82],
            [1.073, s * 0.136, -0.182, 0.032, 0.055, 0.74],
          ],
          18,
        );
        const loop = [];
        for (let j = 0; j <= 16; j++) {
          const a = (j * tau) / 16;
          loop.push([
            s * 0.066 + 0.005 * Math.cos(a),
            1.072 + 0.017 * Math.sin(a),
            -0.294 + 0.005 * Math.sin(a),
          ]);
        }
        cord(metal, loop, 0.0018);
      }
      cord(
        mul(bag, 1.75),
        [
          [-0.099, 1.066, -0.264],
          [-0.067, 1.079, -0.291],
          [0, 1.079, -0.302],
          [0.069, 1.077, -0.29],
          [0.101, 1.064, -0.258],
        ],
        0.0035,
      );
      strip(
        metal,
        [
          [-0.042, 1.246, -0.257],
          [0.042, 1.246, -0.257],
        ],
        0.005,
      );
    }
  }
  // Jaw, orbital ridge, cheeks and skull. Keep the facial features in
  // shadow from the fringe and the eyes slightly recessed.
  const firstHead = m.tri.length;
  // Material IDs are multiples of 128. The lower bits still carry
  // the existing scale correction and the fractional eyelid weight.
  const mark = (from, section) => {
    for (let k = from; k < m.tri.length; k += 9) {
      if (m.tri[k + 8] === 4 && m.tri[k + 6] < 1) m.tri[k + 6] += 128 * section;
    }
  };
  let facialEnd = firstHead;
  const head = [
    [1.488, 0, 0.075, 0.029, 0.033, 0.6],
    [1.514, 0, 0.056, 0.058, 0.068, 0.89],
    [1.57, 0, 0.035, 0.079, 0.091, 1],
    [1.621, 0, 0.026, 0.084, 0.097, 1],
    [1.682, 0, 0.02, 0.081, 0.092, 1.1],
    [1.727, 0, 0.014, 0.048, 0.061, 0.87],
  ];

  if (!detail) {
    loft(skin, head, 10);
    facialEnd = m.tri.length;
    if (!asSource) {
      // At the street LOD retain the silhouettes of the nose and ears
      // with just enough contrast to discern the direction of the gaze.
      for (let side of [-1, 1]) {
        oval(skin, 0.079 * side, 1.578, 0.019, 0.012, 0.026, 0.014, 5, 3);
        strip(
          hair,
          [
            [0.017 * side, 1.594, 0.124],
            [0.032 * side, 1.595, 0.119],
            [0.046 * side, 1.596, 0.111],
          ],
          0.0023,
        );
        strip(
          hair,
          [
            [0.014 * side, 1.61, 0.125],
            [0.038 * side, 1.614, 0.119],
            [0.055 * side, 1.612, 0.104],
          ],
          0.0028,
        );
      }
      oval(skin, 0, 1.568, 0.121, 0.012, 0.019, 0.015, 6, 4);
      strip(
        color("703e36"),
        [
          [-0.021, 1.535, 0.122],
          [0, 1.532, 0.127],
          [0.021, 1.535, 0.122],
        ],
        0.0026,
      );
    }
  } else {
    // Place facial features on the sculpted skin surface. Front depth
    // varies independently of skull length from chin to temple.
    const shape = [
      [1.487, 0, 0.084, 0.009, 0.011, 0.54],
      [1.491, 0, 0.078, 0.023, 0.035, 0.78],
      [1.501, 0, 0.065, long ? 0.036 : 0.042, 0.054, 0.95],
      [1.512, 0, 0.054, long ? 0.048 : 0.054, 0.067, 0.82],
      [1.525, 0, 0.044, long ? 0.058 : 0.063, 0.079, 0.89],
      [1.536, 0, 0.038, 0.066, 0.085, 0.94],
      [1.554, 0, 0.033, 0.071, 0.089, 1],
      [1.574, 0, 0.03, 0.078, 0.093, 1.06],
      [1.592, 0, 0.026, 0.081, 0.094, 0.96],
      [1.612, 0, 0.024, 0.082, 0.099, 1.06],
      [1.639, 0, 0.021, 0.083, 0.098, 0.95],
      [1.674, 0, 0.017, 0.069, 0.087, 0.78],
      [1.712, 0, 0.011, 0.052, 0.057, 0.76],
      [1.721, 0, 0.01, 0.021, 0.028, 0.74],
      [1.727, 0, 0.01, 0.002, 0.003, 0.71],
    ];
    // Distinct facial planes. Blend the width from jaw to cheekbones,
    // instead of scaling the whole head and moving the hair roots.
    for (const row of shape) {
      row[3] *=
        1 +
        [0.055, -0.049, 0.07, -0.006, -0.02, 0.038][v] *
          bell((row[0] - 1.521) / 0.037);
      row[4] +=
        [0.002, -0.001, 0.0005, -0.0003, 0.0015, 0.0024][v] *
        bell((row[0] - 1.571) / 0.034);
    }
    const eye = (long ? 0.032 : 0.0335) + 0.0012 * Math.cos(v * 2.15),
      eyeY = 1.593 + 0.002 * Math.sin(v);
    function anatomy(p, x, y, s, c) {
      const u = Math.abs(x);
      const orbital = bell((u - eye) / 0.0179) * bell((y - eyeY) / 0.0118);
      const bridge =
        bell(x / (long ? 0.0093 : 0.0104)) * bell((y - 1.578) / 0.024);
      const wing = bell((u - 0.0102) / 0.0056) * bell((y - 1.558) / 0.0058);
      const nostril = bell((u - 0.0072) / 0.0031) * bell((y - 1.5558) / 0.0024);
      const septum = bell(u / 0.0045) * bell((y - 1.554) / 0.0041);
      const philtrum =
        bell((u - 0.0031) / 0.00255) * bell((y - 1.545) / 0.0067);
      const cheek = bell((u - 0.043) / 0.021) * bell((y - 1.573) / 0.015);
      const brow = bell((u - eye) / 0.024) * bell((y - 1.61) / 0.01);
      const fold =
        bell((u - 0.019 + (y - 1.55) * 0.45) / 0.004) *
        bell((y - 1.545) / 0.016);
      const muzzle = bell(x / 0.025) * bell((y - 1.535) / 0.014);
      const tip = bell(x / 0.011) * bell((y - 1.563) / 0.008);
      const shade = bell(x / 0.015) * bell((y - 1.553) / 0.005);
      const temple = bell((u - 0.062) / 0.014) * bell((y - 1.605) / 0.021);
      const chin = bell(x / 0.027) * bell((y - 1.502) / 0.009);
      const hollow = bell((u - 0.043) / 0.017) * bell((y - 1.539) / 0.019);
      const lowerEye =
        bell((u - eye) / 0.018) *
        bell((y - eyeY + 0.0089 - (0.002 * (u - eye)) / 0.017) / 0.004);
      const trough =
        bell((u - eye + 0.005) / 0.016) * bell((y - eyeY + 0.013) / 0.0047);
      const canthus =
        bell((u - eye - 0.018) / 0.008) * bell((y - eyeY + 0.001) / 0.004);
      const jaw = bell((y - 1.516) / 0.017);
      const corner = bell((u - 0.023) / 0.004) * bell((y - 1.535) / 0.0048);
      const smile = bell((u - 0.026) / 0.0038) * bell((y - 1.53) / 0.005);
      const tone =
        0.011 * Math.sin(x * 389 + y * 421) +
        0.012 * Math.cos(x * 1225 - y * 271);
      p[2] +=
        c *
        (0.00069 * lowerEye -
          0.00041 * trough -
          0.00071 * canthus -
          0.0022 * corner -
          0.0008 * smile +
          0.00063 * jaw);
      p[3] *=
        1 -
        0.082 * trough +
        0.036 * lowerEye -
        0.134 * canthus -
        0.19 * corner -
        0.05 * smile +
        tone;
      const blush = cheek * 0.73 + tip * 0.56 + muzzle * 0.44 + wing * 0.55;
      p[2] +=
        c *
        (0.0074 * wing -
          0.0027 * nostril +
          0.006 * septum +
          0.00078 * philtrum);
      p[3] *=
        1 -
        0.42 * nostril -
        0.12 * wing -
        0.146 * bell((u - 0.016) / 0.0028) * bell((y - 1.558) / 0.006);
      const beard = long
        ? 0
        : bell((y - 1.509) / 0.021) * (0.5 + 0.5 * bell((u - 0.035) / 0.02));
      p[4] = [
        skin[0] * (1 + 0.053 * blush - 0.131 * beard),
        skin[1] * (1 - 0.092 * blush - 0.052 * beard),
        skin[2] * (1 - 0.05 * blush + 0.048 * beard),
      ];
      p[2] += c * (0.0021 * chin - 0.0015 * hollow - 0.002 * temple);
      p[3] *= 1 - 0.094 * temple - 0.064 * hollow;
      p[2] +=
        c *
        ((0.017 + 0.011 * clamp((y - 1.519) / 0.065)) * s * s -
          0.0045 * orbital +
          (long ? 0.0119 : 0.0144) * bridge +
          0.0039 * cheek +
          0.003 * brow -
          0.0014 * fold +
          0.003 * muzzle +
          (long ? 0.0124 : 0.0136) * tip);
      p[3] *=
        1 -
        0.181 * orbital -
        0.095 * fold -
        0.26 * shade +
        0.086 * tip +
        0.048 * cheek -
        0.35 * clamp((y - 1.607) / 0.038) -
        0.103 * bell((y - 1.526) / 0.007) * bell(x / 0.019);
      return p;
    }
    function face(x, y, lift = 0) {
      const j = shape.findIndex((r) => r[0] >= y),
        a = shape[j - 1],
        b = shape[j],
        t = (y - a[0]) / (b[0] - a[0]);
      const contour = sample(shape, j, t);
      const mix = (i) => contour[i];
      const s = x / mix(3),
        c = Math.sqrt(1 - s * s);
      return anatomy([x, y, mix(2) + mix(4) * c + lift, 1], x, y, s, c);
    }
    // Concentrate samples on the front plane. Contour, alar folds,
    // and bridge are part of one continuous mesh, including in profile.
    loft(skin, sections(shape, 0.00257), 90, (p, a, s, c, j, w, d) => {
      const b = a - 0.7 * s,
        si = Math.sin(b),
        co = Math.cos(b);
      p[0] = si * w;
      p[2] += d * (co - c);
      if (co > 0) anatomy(p, p[0], p[1], si, co);
    });
    const lip = color(long ? "9e524c" : "74463a");
    for (let sign of [-1, 1]) {
      const X = sign * eye;
      const lid = [],
        crease = [],
        brow = [],
        line = [],
        top = [],
        bottom = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14,
          f = Math.sin(Math.PI * t);
        const x = sign * (eye + (t - 0.5) * (long ? 0.0309 : 0.0303)),
          y =
            eyeY +
            (t - 0.5) * (0.0026 + 0.0007 * Math.sin(v * 1.87)) +
            0.00025 * Math.sin(t * 6.2);
        const upper = face(
          x,
          y + (long ? 0.00565 : 0.00488) * f ** 0.76 * (1.17 - 0.34 * t),
          0.00125 + 0.0011 * f,
        );
        const lower = face(x, y - 0.00375 * f ** 0.81, 0.00125 + 0.00094 * f);
        lid.push([upper, lower]);
        crease.push(face(x, y + 0.0041 + 0.00445 * f, 0.0009));
        brow.push(
          face(
            sign * (0.012 + 0.046 * t),
            eyeY +
              0.0126 +
              0.0014 * Math.sin(v * 2.12) +
              (long ? 0.0069 : 0.0047) * Math.sin(t * 2.86 - 0.21) -
              0.002 * t +
              0.001 * sign * Math.sin(t * 3.2),
            0.0013,
          ),
        );
        const u = sign * (long ? 0.024 : 0.025) * t,
          h =
            1.534 -
            0.00057 * f +
            (0.0016 + 0.0015 * Math.sin(v * 2.5)) * t ** 3 +
            0.00031 * Math.cos(t * 7) +
            0.00063 * sign * t * t;
        line.push(face(u, h, 0.00268 - 0.00228 * t * t));
        top.push(
          face(
            u,
            h + 0.0047 + 0.0019 * bell((t - 0.29) / 0.194) - 0.0043 * t * t,
            0.00022,
          ),
        );
        bottom.push(face(u, h - 0.0069 * (1 - 0.96 * t * t), 0.00033));
      }
      const path = (points, r) =>
        points.map(([x, y, z], i) => [
          x,
          y,
          z,
          r *
            (0.22 +
              0.78 * Math.sin((Math.PI * i) / (points.length - 1)) ** 0.53),
        ]);
      // A short curved fold crosses the infraorbital area. The rim sits
      // on the eyelid and rolls back onto the same surface as the cheek.
      // Keep this skin independent of the moving eyelash / cornea tags.
      for (const edge of [0, 1]) {
        let prev;
        for (let k = 0; k <= 6; k++) {
          const q = k / 6;
          const row = lid.map((pair, j) => {
            const [x, y, z] = pair[edge],
              t = j / 14,
              f = Math.sin(Math.PI * t);
            const w = 0.0006 + f * (edge ? 0.0038 : 0.0055);
            const [xx, yy, zz] = face(x, y + (edge ? -1 : 1) * q * w);
            const ridge =
              0.00085 * Math.sin(q * Math.PI) * (edge ? 0.56 : 1) * f;
            const depth =
              zz +
              0.00004 +
              (1 - q) * (0.0013 + 0.001 * f) +
              ridge -
              0.00233 * q * q * q;
            const tint = [
              skin[0] * 1.01,
              skin[1] * (edge ? 0.95 : 0.88),
              skin[2] * (edge ? 0.94 : 0.91),
            ];
            const shade =
              0.72 +
              0.23 * q +
              0.077 * Math.sin(q * Math.PI) -
              0.05 * bell((q - 0.73) / 0.14) * (edge ? 0.25 : 1);
            return vertex(xx, yy, depth, tint, sign * 0.45, shade);
          });
          if (prev)
            for (let j = 1; j < row.length; j++)
              m.tri.push(
                ...row[j - 1],
                ...prev[j - 1],
                ...prev[j],
                ...row[j - 1],
                ...prev[j],
                ...row[j],
              );
          prev = row;
        }
      }
      const firstEye = m.tri.length;
      // Curved sclera. At the inner and outer corners the lids converge,
      // so emit a fan at either end rather than zero-area quads.
      let band;
      for (let i = 0; i < lid.length; i++) {
        const [upper, lower] = lid[i],
          f = Math.sin((Math.PI * i) / 14);
        const row = [];
        for (let j = 0; j <= 5; j++) {
          const q = j / 5;
          const [x, y, z] = face(
            upper[0],
            upper[1] + (lower[1] - upper[1]) * q,
            0.00118 + f * (0.00108 + 0.001 * Math.sin(Math.PI * q)),
          );
          const sclera = i < 2 ? color("b67870") : color("c5bab0");
          row.push(
            vertex(x, y, z, sclera, sign * 0.21, 0.52 + 0.18 * f + 0.18 * q),
          );
        }
        if (band)
          for (let j = 1; j < row.length; j++) {
            if (i > 1) m.tri.push(...row[j - 1], ...band[j - 1], ...band[j]);
            if (i < 14) m.tri.push(...row[j - 1], ...band[j], ...row[j]);
          }
        band = row;
      }
      const firstIris = m.tri.length;
      // Conformal iris with a dark limbal ring, amber radial fibres,
      // recessed pupil, and a second catchlight from the boulevard.
      const [x, y, z] = face(X, eyeY + 0.00037, 0.0027);
      let previous;
      const rings = [0, 0.42, 0.51, 0.71, 0.92, 1];
      const baseIris = color(v === 1 || v === 4 ? "694431" : "50362a");
      for (const [k, r] of rings.entries()) {
        const rim = [];
        for (let j = 0; j < 24; j++) {
          const a = (tau * j) / 24,
            cs = Math.cos(a),
            sn = Math.sin(a);
          const dx = r * 0.00587 * cs,
            dy = r * (sn > 0 ? (long ? 0.00477 : 0.00423) : 0.00377) * sn;
          const sheen =
            1 -
            0.25 * sn +
            0.084 * Math.sin(a * 11 + v) +
            0.151 * Math.cos(a * 7 + v);
          const point = face(x + dx, y + dy, 0.00332 + 0.00098 * (1 - r * r));
          const col = mul(
            baseIris,
            [0.16, 0.19, 1.08, 0.8, 0.51, 0.211][k] * sheen,
          );
          rim.push(vertex(point[0], point[1], point[2], col, 0, 1.07));
        }
        if (previous)
          for (let j = 0; j < 24; j++) {
            const n = (j + 1) % 24;
            m.tri.push(...previous[j], ...rim[j], ...rim[n]);
            if (k > 1) m.tri.push(...previous[j], ...rim[n], ...previous[n]);
          }
        previous = rim;
      }
      for (const [dx, dy, sz, dye] of [
        [0.0019, 0.0016, 0.00098, "ffe5c4"],
        [-0.0029, -0.0008, 0.00051, "adcef0"],
      ]) {
        const t = face(x + dx, y + dy, 0.00458);
        oval(color(dye), t[0], t[1], t[2], sz, sz * 0.82, sz * 0.42, 7, 4);
      }
      const firstBrow = m.tri.length;
      cord(mul(hair, 1.35), path(brow, long ? 0.00248 : 0.00309), 0.002);
      for (let i = 0; i < 27; i++) {
        const u = 0.046 + (0.922 * i) / 26,
          q = u * 14;
        const p = brow[Math.floor(q)],
          r = brow[Math.ceil(q)];
        const [x, y, z] = p.map((v, k) => v + (r[k] - v) * (q % 1));
        const w = 0.00029 + 0.00093 * Math.sin(i * 5.83);
        const h =
          0.0023 + (long ? 0.00025 : 0.0013) * Math.sin(Math.PI * u) + w;
        cord(
          mul(hair, 0.8 + 0.56 * Math.sin(i * 2.46) ** 2),
          [
            [x - sign * 0.0012, y - h, z + 0.00056, 0.00026],
            [x + sign * 0.0016, y + h * 0.51, z + 0.0027, 0.00057],
            [x + sign * (0.003 + u * 0.003), y + h * 0.73, z + 0.0015, 0.00014],
          ],
          0.0005,
          4,
        );
      }
      for (let j = 1; j < 14; j++) {
        const [x, y, z] = brow[j];
        cord(
          mul(hair, 1.04 + 0.12 * Math.sin(j)),
          [
            [x - sign * 0.0014, y - 0.002, z + 0.0024, 0.0006],
            [x + sign * 0.003, y + 0.0024, z + 0.002, 0.00018],
          ],
          0.0005,
          4,
        );
      }
      mark(firstBrow, 1);
      const firstLash = m.tri.length;
      for (let j = 6; j < 14; j++) {
        const [x, y, z] = lid[j][0];
        cord(
          hair,
          [
            [x, y, z, 0.00051],
            [x + 0.0008 * sign, y + 0.0006, z + 0.0017, 0.00047],
            [x + sign * 0.0015, y + 0.0021, z + 0.0025, 0.00012],
          ],
          0.0005,
          4,
        );
      }
      // Small reflections on the lower lash line, shorter lashes below.
      for (let j = 3; j < 14; j++) {
        const [x, y, z] = lid[j][1];
        cord(
          mul(hair, 1.35),
          [
            [x, y, z, 0.00031],
            [x + 0.00085 * sign, y - 0.0011, z + 0.001, 0.00023],
            [
              x + 0.00166 * sign,
              y - 0.00133 - 0.0005 * Math.sin(j),
              z + 0.00125,
              0.00008,
            ],
          ],
          0.00026,
          4,
        );
      }
      cord(mul(skin, 0.62), path(crease, 0.00054), 0.001, 4);
      cord(
        hair,
        path(
          lid.map((p) => p[0]),
          long ? 0.00111 : 0.00092,
        ),
        0.001,
        5,
      );
      cord(
        mul(skin, 0.74),
        path(
          lid.map((p) => p[1]),
          0.00057,
        ),
        0.001,
        4,
      );
      // Preserve each eyelid's offset before the individual head turns.
      for (let k = firstEye; k < m.tri.length; k += 9) {
        if (k >= firstBrow && k < firstLash) continue;
        m.tri[k + 6] =
          (k >= firstIris && k < firstBrow ? 640 : 384) +
          10 * (m.tri[k + 1] / tall - eyeY);
      }
      // Roll both lips into the skin. The shallow central indentation
      // meets exactly at x=0 and tapers into the corners of the mouth.
      for (const edge of [top, bottom]) {
        const upper = edge === top;
        let prev;
        for (let n = 0; n <= 5; n++) {
          const u = n / 5;
          const row = line.map(([x, y, z], k) => {
            const t = k / 14,
              f = Math.sin(u * Math.PI);
            const yy = y + u * (edge[k][1] - y);
            const zz =
              z +
              u * (edge[k][2] - z) +
              f * (1 - t * t) * (upper ? 0.00093 : 0.0015);
            const shade =
              (upper ? 0.86 + 0.11 * f : 0.9 + 0.15 * f) *
              (1 - 0.08 * bell((t - 0.93) / 0.1));
            const tone = lip.map((v, j) => v * (1 - u ** 3) + skin[j] * u ** 3);
            return vertex(x, yy, zz, tone, x * 5, shade);
          });
          if (prev)
            for (let k = 1; k < row.length; k++) {
              m.tri.push(
                ...prev[k - 1],
                ...row[k - 1],
                ...row[k],
                ...prev[k - 1],
                ...row[k],
                ...prev[k],
              );
            }
          prev = row;
        }
      }
      cord(mul(lip, 0.49), path(line, 0.00052), 0.0005, 4);
      const nose = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const p = face(
          sign * (0.0042 + 0.0064 * t),
          1.5559 - 0.00071 * Math.sin(Math.PI * t) + 0.0008 * t,
          0.00125,
        );
        nose.push([
          p[0],
          p[1],
          p[2],
          0.00028 + 0.00046 * Math.sin(Math.PI * t),
        ]);
      }
      cord(mul(lip, 0.51), nose, 0.0007, 5);
      oval(
        mul(skin, 0.92),
        sign * 0.08,
        1.575,
        0.019,
        0.012,
        0.027,
        0.015,
        12,
        7,
      );
      oval(
        mul(skin, 0.64),
        sign * 0.09,
        1.574,
        0.02,
        0.003,
        0.014,
        0.007,
        10,
        6,
      );
      const ear = [];
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * 5.35;
        ear.push([
          sign * (0.09 + 0.002 * Math.sin(a)),
          1.576 + 0.022 * Math.sin(a),
          0.018 + 0.011 * Math.cos(a),
        ]);
      }
      cord(skin, ear, 0.0028);
      const helix = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * 3.74;
        helix.push([
          sign * 0.092,
          1.577 + 0.014 * Math.sin(a),
          0.019 + 0.006 * Math.cos(a),
          0.0011 + 0.00088 * Math.sin((Math.PI * i) / 16),
        ]);
      }
      cord(mul(skin, 1.03), helix, 0.0017);
      oval(skin, sign * 0.092, 1.573, 0.028, 0.003, 0.0051, 0.003, 9, 5);
      if (long) oval(metal, sign * 0.089, 1.55, 0.024, 0.0028, 0.0037, 0.003);
    }
    facialEnd = m.tri.length;
    if (v === 4)
      for (let s of [-1, 1]) {
        const rim = mul(metal, 0.65);
        const frame = [];
        for (let i = 0; i <= 16; i++) {
          const a = (i * tau) / 16;
          frame.push([
            s * (0.036 + 0.025 * Math.cos(a)),
            1.592 + 0.017 * Math.sin(a),
            0.129 - 0.005 * Math.cos(a),
          ]);
        }
        strip(rim, frame, 0.0013);
        m.tube(
          [s * 0.059, 1.596, 0.124],
          [s * 0.086, 1.6, 0.022],
          0.0017,
          0.002,
          rim,
          5,
        );
        m.tube(
          [s * 0.012, 1.597, 0.132],
          [0, 1.6, 0.131],
          0.0013,
          0.0015,
          rim,
          5,
        );
      }
  }
  // Flowing locks are a separate shell, cut away to follow the hairline.
  // Material boundaries for the playable variants. This keeps dark
  // eyebrows and brightly lit strands independent of the hat dye.
  m.hairStart = m.tri.length;
  const length = [0.067, 0.276, 0.086, 0.202, 0.088, 0.149][v];
  const locks = [
    [1.63, 0, 0.017, 0.091, 0.112, 0.84],
    [1.663, 0, 0.015, 0.096, 0.116, 1.02],
    [1.697, 0, 0.01, 0.089, 0.106, 1.1],
    [1.73, 0, 0.006, 0.063, 0.077, 1.21],
    [1.75, 0, 0.002, 0.002, 0.002, 1.11],
  ];
  if (detail)
    locks.splice(
      1,
      0,
      [1.642, 0, 0.013, 0.097, 0.113, 1.15],
      [1.65, 0, 0.014, 0.098, 0.115, 0.89],
    );
  if (detail) locks.splice(-1, 0, [1.746, 0, 0.004, 0.035, 0.041, 1.15]);

  function lockProfile(p, a, s, c, j) {
    const end = Math.min(1, Math.max(0, (0.66 - c) * 2.2));
    const q = (1 - j / (locks.length - 1)) ** 2,
      flow = end * q;
    const strand = Math.sin(15 * a + j * 0.17);
    const part = Math.sin(v * 3.9) * 0.38;
    const fringe = Math.max(c, 0) ** 3 * q;
    p[1] +=
      fringe * (0.022 * bell((s - part) / 0.24) - 0.009 * Math.cos(7 * s + v));
    p[1] -=
      flow * length + 0.014 * q * Math.sin(a * 4 + v) + 0.007 * q * strand;
    if (long) {
      p[2] -= flow * 0.027;
      p[0] += s * flow * 0.012;
    }
    if (down && p[1] > 1.623) p[2] = 0.015 + (p[2] - 0.015) * 0.91;

    p[3] *= 1 + 0.144 * strand;

    if (!long) {
      const sideburn = Math.max(0, 1 - Math.abs(c - 0.12) * 1.2) * q;
      p[1] += 0.044 * sideburn;
      p[0] *= 1 - 0.126 * sideburn;
      if (v === 0) p[1] += 0.007 * q * Math.max(0, c);
    }
    if (detail) {
      const wave =
        0.004 * Math.sin(9 * a + j * 0.7) + 0.002 * Math.cos(23 * a - j * 0.2);
      p[0] +=
        s * (0.002 + 0.74 * wave) +
        q * 0.003 * Math.cos(v) +
        0.004 * Math.sin(j * 0.61) * Math.sin(v + 1);
      p[2] += c * wave;
      if (!down) {
        // Side part. Flyaways on the forehead arc around it on either side.
        const lift = bell((s + 0.27) / 0.21);
        const arc = (v === 0 ? -0.019 : 0.012) * q * Math.max(c, 0);
        p[0] += arc;
        p[1] += (0.018 * lift - 0.006) * fringe;
        p[2] += 0.004 * lift * fringe;
        p[0] += 0.009 * Math.sin(3 * tau * q + v) * flow;
      }
      p[1] += 0.004 * q * Math.sin(17 * a + j * 0.53);
      const shine = bell((j - 3.4 + 0.62 * Math.sin(a * 3)) / 0.93);
      const accent = 0.021 * shine * (1 + 0.41 * Math.cos(a * 31 + j));
      p[4] = [
        hair[0] + accent,
        hair[1] + accent * 0.85,
        hair[2] + accent * 1.29,
      ];
    }
  }
  loft(hair, locks, detail ? 76 : 12, lockProfile);
  if (detail) {
    // Layer tapered locks over the scalp. The root travels more than
    // the tip on short cuts. Loose ends extend over the collar.
    for (let i = 0; i < 66; i++) {
      const angle = ((i + random() * 0.65) * tau) / 66;
      const thickness = 0.00105 + 0.0022 * random();
      const sweep = 0.42 * (random() - 0.32) + 0.13 * Math.sin(5 * angle + v);
      const path = [];
      for (let j = 0; j < locks.length; j++) {
        const t = j / (locks.length - 1),
          a = angle + sweep * t + 0.043 * Math.sin(4 * t + i);
        const [y, x, z, w, d] = locks[j],
          s = Math.sin(a),
          c = Math.cos(a);
        const p = [x + s * (w + 0.0025), y, z + c * (d + 0.0025), 1];
        lockProfile(p, a, s, c, j);
        path.push([p[0], p[1] + 0.002 * t, p[2], thickness * (1 - 0.72 * t)]);
      }
      const [x, y, z] = path[0];
      path.unshift([
        x - 0.004 * Math.cos(angle) + 0.002 * Math.sin(i * 7),
        y - (long && Math.cos(angle) < 0.54 ? 0.026 : 0.009) * (0.6 + random()),
        z + 0.003 * Math.sin(angle),
        0.00027,
      ]);
      const shade = 0.76 + random() * 0.83;
      // Narrow ruled ribbons around the lock. Their tapered tips are
      // free to curl out over the temple while the roots stay under the
      // scalp. Single-sided fibres share the silhouette without tubes.
      if (!down || Math.cos(angle) < 0.7) {
        const cs = Math.cos(angle),
          sn = Math.sin(angle);
        for (let layer = 0; layer < 2; layer++) {
          const tone = mul(hair, shade * (1.25 - 0.17 * layer));
          let prev;
          for (let j = 0; j < path.length; j++) {
            const [x, y, z, r] = path[j];
            const t = j / (path.length - 1);
            const clump =
              (layer - 0.5) * 0.004 + Math.sin(t * 5 + i + 3 * layer) * 0.003;
            const sweep =
              clump + 0.008 * bell((t - 0.35) / 0.19) * Math.cos(2.2 * i);
            const curl =
              0.0042 * Math.sin(Math.PI * t) * Math.sin(7 * t + 2.1 * i);
            const cap = 0.00014 + 0.00084 * Math.sqrt(Math.sin(Math.PI * t));
            const f =
              0.67 +
              0.56 * bell((t - 0.57 + 0.1 * Math.sin(i * 3.11)) / 0.21) +
              0.12 * Math.cos(8 * t + i);
            const row = [-1, 1].map((dir) =>
              vertex(
                x + cs * (sweep + cap * dir) + sn * (curl + r + 0.0011),
                y - 0.007 * (1 - t) ** 5,
                z - sn * (sweep + cap * dir) + cs * (curl + r + 0.0011),
                tone,
                angle,
                f + 0.09 * dir,
              ),
            );
            if (prev)
              m.tri.push(
                ...prev[0],
                ...prev[1],
                ...row[1],
                ...prev[0],
                ...row[1],
                ...row[0],
              );
            prev = row;
          }
        }
      }
      // Small flyaway wisps break the outline in front of the ear and at
      // the ends. Keep the original root and use a tapered, flat cross section.
      if (i % 3 === 0 && Math.cos(angle) < 0.68) {
        for (let n = 0; n < 3; n++) {
          let base;
          const reach = Math.sin(angle * 4 + n * 1.8);
          for (let j = 0; j <= 8; j++) {
            const u = j / 8,
              q = u * 3,
              k = Math.floor(q);
            const [x, y, z] = path[k].map(
              (v, h) => v + (q - k) * (path[k + 1][h] - v),
            );
            const c = Math.cos(angle),
              l = Math.sin(angle);
            const curl =
              (0.002 + 0.008 * Math.abs(reach)) * Math.sin(Math.PI * u) +
              0.0034 * (1 - u);
            const swept = 0.013 * reach * (1 - u) + 0.004 * Math.cos(6 * u + n);
            const a = x + l * curl + c * swept,
              b = z + c * curl - l * swept;
            const row = [-1, 1].map((r) => {
              const w = (0.00012 + 0.00043 * u) * r;
              return vertex(
                a + c * w,
                y - (long ? 0.026 : 0.013) * (1 - u) ** 3 * (1 + reach * 0.6),
                b - l * w,
                hair,
                angle,
                0.91 + 0.31 * Math.sin(5 * u + n) + 0.1 * r,
              );
            });
            if (base)
              m.tri.push(
                ...row[0],
                ...row[1],
                ...base[1],
                ...row[0],
                ...base[1],
                ...base[0],
              );
            base = row;
          }
        }
      }
      cord(mul(hair, shade), path, thickness, 5);
      if (i % 2 === 0) {
        // A fine strand escaping a lock. Its highlight follows the
        // direction of growth and fades as it rejoins the crown.
        const flow = [];
        for (let j = 0; j < path.length; j++) {
          const [x, y, z, r] = path[j],
            t = j / (path.length - 1);
          const sway = 0.004 * Math.sin(5 * t + i * 0.63);
          const lift = r + 0.0016 + 0.0021 * Math.cos(3 * t + i);
          flow.push([
            x + lift * Math.sin(angle) + sway * Math.cos(angle),
            y - 0.012 * (1 - t) ** 4,
            z + lift * Math.cos(angle) - sway * Math.sin(angle),
            0.00022 + 0.00055 * Math.sin(Math.PI * t),
          ]);
        }
        cord(mul(hair, shade * 1.27), flow, 0.0006, 4);
      }
    }
  }
  if (v === 3) {
    oval(
      hair,
      0.012,
      1.684,
      -0.118,
      0.063,
      0.065,
      0.064,
      detail ? 16 : 7,
      detail ? 10 : 5,
    );
    if (detail)
      for (let j = 0; j < 11; j++) {
        let x = (random() - 0.5) * 0.065;
        strip(
          mul(hair, 0.9 + random() * 0.5),
          [
            [x, 1.638, -0.125],
            [x + 0.01, 1.672, -0.188],
            [x + 0.004, 1.705, -0.178],
            [x, 1.736, -0.153],
          ],
          0.0028,
        );
      }
  }
  if (detail && long)
    for (let sign of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        const ratio = j / 8,
          end = 1.601 - length * (0.38 + 0.39 * random());
        strip(
          mul(hair, 1 + random() * 0.57),
          [
            [sign * (0.061 + ratio * 0.009), 1.696, 0.085 - ratio * 0.04],
            [sign * (0.074 + ratio * 0.017), 1.618, 0.077 - ratio * 0.035],
            [sign * (0.083 + ratio * 0.012), 1.554, 0.073 - ratio * 0.061],
            [sign * (0.084 + ratio * 0.021), end, 0.046 - ratio * 0.067],
          ],
          0.0028 + 0.002 * random(),
        );
      }
    }
  m.hatStart = m.tri.length;
  if (v === 2 || v === 5) {
    loft(
      scarf,
      [
        [1.627, 0, 0.014, 0.107, 0.126, 0.75],
        [1.657, 0, 0.013, 0.116, 0.131, 1.12],
        [1.672, 0, 0.012, 0.108, 0.124, 0.78],
        [1.717, 0, 0.004, 0.103, 0.115, 1.23],
        ...(detail
          ? [
              [1.747, 0, -0.003, 0.084, 0.096, 1.12],
              [1.762, 0, -0.006, 0.069, 0.077, 1.14],
            ]
          : []),
        [1.771, 0, -0.009, 0.052, 0.058, 1.14],
        [1.78, 0, -0.014, 0.002, 0.003, 0.97],
      ],
      detail ? 120 : 9,
      (p, a, s, c, j) => {
        if (detail) {
          const rib = Math.cos(40 * a + 0.23 * j);
          const plait = Math.sin(10 * a + j * 0.57) * 0.0017;
          const gather = 0.0014 * rib + plait;
          p[0] += s * gather;
          p[2] += c * gather;
          p[3] *= 1 + 0.13 * rib + 0.082 * Math.sin(22 * a + j * 0.6);
          p[1] += (0.011 * s - 0.008 * c) * clamp((1.779 - p[1]) * 22);
        }
      },
    );
    if (detail) {
      for (let n = 0; n < 2; n++) {
        const edge = [];
        for (let j = 0; j <= 72; j++) {
          const a = (tau * j) / 72,
            si = Math.sin(a),
            co = Math.cos(a);
          const yr = n ? 0.027 : 0.001;
          edge.push([
            (0.108 + n * 0.008) * si,
            1.63 + yr + 0.011 * si - 0.008 * co + 0.00066 * Math.sin(a * 24),
            0.014 + (0.128 + n * 0.004) * co,
          ]);
        }
        cord(mul(scarf, n ? 1.24 : 0.72), edge, 0.002, 5);
      }
      // Double cable loops follow the beanie crown and taper as its radius
      // decreases. The light along each braid alternates at the crossings.
      for (let i = 0; i < 28; i++) {
        const angle = (tau * i) / 28;
        for (let side of [-1, 1]) {
          let prev;
          for (let j = 0; j <= 18; j++) {
            const t = j / 18,
              swing = t * tau * 2.45 + 0.19 * i;
            const row = [];
            for (let n = 0; n < 3; n++) {
              const a =
                angle + (0.021 * Math.sin(swing) + 0.019 * (n - 1)) * side;
              const s = Math.sin(a),
                c = Math.cos(a);
              // Follow the same crown profile as the base loft. Bury both
              // ends and both edges so the cable cannot float in profile.
              const h = 1.668 + 0.088 * t;
              const band = h < 1.672 ? 1 : h < 1.717 ? 2 : h < 1.747 ? 3 : 4;
              const radii = [
                [1.657, 0.116, 0.131, 0.013],
                [1.672, 0.108, 0.124, 0.012],
                [1.717, 0.103, 0.115, 0.004],
                [1.747, 0.084, 0.096, -0.003],
                [1.762, 0.069, 0.077, -0.006],
              ];
              const lo = radii[band - 1],
                hi = radii[band];
              const f = (h - lo[0]) / (hi[0] - lo[0]),
                k = band + f;
              const base = lo.map((q, j) => q + (hi[j] - q) * f);
              const relief =
                0.0011 * Math.cos(40 * a + 0.23 * k) +
                0.00145 * Math.sin(10 * a + 0.57 * k);
              const r =
                relief +
                0.0011 * Math.cos(swing) * side +
                (n === 1 ? 0.0027 : -0.002) -
                0.004 * (2 * t - 1) ** 8;
              const x = (base[1] + r) * s;
              const z = (base[2] + r) * c + base[3];
              row.push(
                vertex(
                  x,
                  h + (0.011 * s - 0.008 * c) * clamp((1.779 - h) * 22),
                  z,
                  scarf,
                  a,
                  (n === 1 ? 1.31 : 0.9) + 0.122 * Math.cos(swing) * side,
                ),
              );
            }
            if (prev)
              for (let n = 1; n < 3; n++)
                m.tri.push(
                  ...prev[n - 1],
                  ...prev[n],
                  ...row[n],
                  ...prev[n - 1],
                  ...row[n],
                  ...row[n - 1],
                );
            prev = row;
          }
        }
      }
      for (let i = 0; i < 48; i++) {
        const x = Math.sin((tau * i) / 48),
          z = Math.cos((tau * i) / 48);
        m.tube(
          [0.108 * x, 1.63 + 0.011 * x - 0.008 * z, 0.014 + 0.129 * z],
          [0.117 * x, 1.657 + 0.011 * x - 0.008 * z, 0.013 + 0.133 * z],
          0.0018,
          0.0025,
          mul(scarf, 1.11),
          4,
        );
      }
    }
  }
  // Strip tube helper emits ordinary geometry; give its vertices the same
  // stature and world-space sway as the other rigid accessories.

  // A small, different line of sight for each pedestrian, plus a natural
  // contrapposto at the hips. Keep the soles level in the walk cycle.
  const yaw = [0.091, -0.232, 0.165, 0.279, -0.083, -0.175][v],
    pitch = [0.075, 0.021, -0.096, -0.128, 0.105, 0.049][v],
    roll = [-0.03, 0.063, -0.01, 0.048, 0.031, -0.05][v];
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  for (let i = 0; i < m.tri.length; i += 9) {
    if (m.tri[i + 8] !== 4) {
      m.tri[i] *= wide;
      m.tri[i + 1] *= tall;
      m.tri[i + 6] = 0;
      m.tri[i + 7] = 0;
      m.tri[i + 8] = 4;
    }

    const t = m.tri;
    let x = t[i],
      y = t[i + 1] / tall,
      z = t[i + 2];
    if (i >= firstHead) {
      if (t[i + 6] < 1)
        t[i + 6] +=
          i < facialEnd ? 768 : i >= m.hairStart && i < m.hatStart ? 256 : 128;
      const dy = y - 1.49,
        dz = z - 0.032;
      const shift = dz * cp + dy * sp;
      y = 1.49 + dy * cp - dz * sp;
      z = 0.032 + shift * cy - x * sy;
      x = x * cy + shift * sy;
    }
    const waist = clamp((y - 0.68) / 0.55);
    t[i] = x + roll * (y - 1.05) * waist;
    t[i + 1] = (y - x * roll * waist) * tall;
    t[i + 2] =
      z +
      (0.033 + 0.017 * Math.sin(v)) * clamp((y - 1.05) / 0.65) +
      0.05 * x * waist;
    // Store body height and section above the fractional swing channel.
    // A source mesh retains its limb coordinates for player.anatomy.
    if (!asSource) {
      t[i + 6] += Math.round(1000 * (tall - 0.95));
      if (tote && t[i + 7] === 1e-6) t[i + 6] += 512;
    }
  }
  return m;
}
