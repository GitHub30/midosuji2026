// Projectors, turned metal and rubber details common to the Osaka vehicles.
// Distances and offsets in metres. No camera-facing decal geometry.
const TAU = Math.PI * 2;
const rubber = [0.049, 0.053, 0.068],
  carbon = [0.013, 0.016, 0.021],
  alloy = [0.43, 0.458, 0.477],
  bright = [0.63, 0.658, 0.697],
  shadow = [0.104, 0.122, 0.147];
const cycle = (n, at) =>
  Array.from({ length: n + 1 }, (_, j) => at((j * TAU) / n));
function strip(m, a, b, color, mat = 0) {
  for (let j = 1; j < a.length; j++)
    m.face(a[j - 1], a[j], b[j], b[j - 1], color, mat, 0, 0);
}

// Called while the wheel is in its unwarped, axle-local coordinate system.
// The vehicle factory attaches spin metadata to the resulting triangles.
export function wheelFinish(m, P, kind) {
  const saloon = kind === "saloon",
    fire = kind === "fire";
  const [shoulder, inner, outer, offset, rim, lip, hubX, hubR] = saloon
    ? [0.938, 0.275, 0.31, 0.002, 0.234, 0.942, 0.951, 0.021]
    : fire
      ? [0.985, 0.3, 0.35, 0.003, 0.235, 0.994, 0.999, 0.047]
      : [0.924, 0.251, 0.304, 0.002, 0.19, 0.925, 0.937, 0.039];
  const wall = (r) => {
    if (saloon)
      return (
        shoulder -
        0.25 * Math.max(0, r - 0.303) -
        0.269 * Math.max(0, 0.279 - r)
      );
    if (fire)
      return (
        shoulder -
        0.08 * Math.max(0, r - 0.302) -
        0.276 * Math.max(0, 0.302 - r)
      );
    return (
      shoulder - 0.139 * Math.max(0, r - 0.276) - 0.13 * Math.max(0, 0.276 - r)
    );
  };
  const ring = (r, x) => cycle(56, (a) => P(x, r, a));
  for (const r of [inner, outer]) {
    // Fine raised bead, graded back to the sidewall at both shoulders.
    const peak = ring(r, wall(r) + offset);
    strip(m, ring(r - 0.0018, wall(r - 0.0018) - 0.0004), peak, carbon);
    strip(m, peak, ring(r + 0.0018, wall(r + 0.0018) - 0.0004), rubber);
  }
  // Staggered radial ribs separated by four smooth registration panels.
  const d = (outer - inner) * 0.17;
  for (let i = 0; i < 72; i++) {
    if (i % 18 < 5) continue;
    const a = (i * TAU) / 72;
    const u = inner + d,
      v = outer - d;
    m.face(
      P(wall(u) + 0.001, u, a),
      P(wall(v) + 0.001, v, a + 0.055),
      P(wall(v) + 0.001, v, a + 0.071),
      P(wall(u) + 0.001, u, a + 0.024),
      i % 3 === 1 ? rubber : carbon,
      0,
      0,
      0,
    );
  }
  // Two retaining clips with a dark trailing contact line.
  for (const a of [1.44, 1.59]) {
    const clip = (r, x) => [P(x, r, a), P(x, r, a + 0.13)];
    strip(
      m,
      clip(rim - 0.006, lip - 0.001),
      clip(rim - 0.004, lip + 0.003),
      shadow,
      8,
    );
    strip(
      m,
      clip(rim - 0.004, lip + 0.003),
      clip(rim + 0.006, lip + 0.002),
      alloy,
      8,
    );
  }
  // The valve stem protrudes obliquely past the edge of the wheel.
  function cap(r, a, n, profile) {
    let prev;
    for (const [x, size, c, mat = 0] of profile) {
      const b = cycle(n, (t) =>
        P(
          x,
          Math.hypot(r + size * Math.cos(t), size * Math.sin(t)),
          a + Math.atan2(size * Math.sin(t), r + size * Math.cos(t)),
        ),
      );
      if (prev) strip(m, prev, b, c, mat);
      prev = b;
    }
  }
  cap(rim - 0.005, 4.37, 8, [
    [lip - 0.016, 0.007],
    [lip + 0.004, 0.005, carbon],
    [lip + 0.006, 0.006, alloy, 8],
    [lip + 0.015, 0.005, rubber],
    [lip + 0.016, 0.001, carbon],
  ]);
  // Ball seats, nuts, machined cap rim and contrasting recessed centre.
  if (saloon)
    for (let i = 0; i < 5; i++)
      cap(0.039, (i * TAU) / 5 + 0.213, 6, [
        [0.947, 0.012],
        [0.952, 0.011, carbon],
        [0.9528, 0.008, shadow, 8],
        [0.956, 0.008, alloy, 8],
        [0.957, 0.005, bright, 8],
        [0.957, 0.0008, shadow, 8],
      ]);
  strip(
    m,
    ring(hubR + 0.001, hubX - 0.005),
    ring(hubR, hubX + 0.001),
    bright,
    8,
  );
  strip(
    m,
    ring(hubR, hubX + 0.001),
    ring(hubR - 0.004, hubX + 0.003),
    alloy,
    8,
  );
  strip(
    m,
    ring(hubR - 0.004, hubX + 0.003),
    ring(0.001, hubX + 0.003),
    fire ? [0.39, 0.018, 0.009] : carbon,
    6,
  );
}

// Vehicle-specific surface map keeps each optic aligned with the bumper.
// Facets, a Fresnel step, and an off-axis highlight surround the LED chip.
export function optic(m, surface, centerX, centerY, depth, radius, scale = 1) {
  const circle = (r, d) =>
    cycle(16, (t) =>
      surface(
        centerX + radius * r * Math.cos(t),
        centerY + radius * scale * r * Math.sin(t),
        depth + radius * d,
      ),
    );
  let prev = circle(1, 0);
  for (const [r, d, c, k] of [
    [0.964, 0.036, shadow, 8],
    [0.85, 0.105, bright, 8],
    [0.74, 0.052, carbon, 0],
    [0.525, 0.085, [0.107, 0.18, 0.302], 7],
    [0.446, 0.126, [0.702, 0.803, 0.982], 11],
    [0.052, 0.188, [1.28, 1.34, 1.46], 11],
  ]) {
    const b = circle(r, d);
    strip(m, prev, b, c, k);
    prev = b;
  }
  for (let j = 0; j < 16; j += 2) {
    const arc = (r, d) => [circle(r, d)[j], circle(r, d)[j + 1]];
    strip(
      m,
      arc(0.746, 0.071),
      arc(0.555, 0.097),
      j === 4 ? [0.483, 0.587, 0.73] : alloy,
      8,
    );
  }
}

// Small silver strips on the actual glass, plus articulated wiper arms.
// Rear amber defroster remains in the parent so it follows the glass rake.
export function screenTrim(m, windshield) {
  const trace = (a, b, y0, y1, h, d, c, mat = 0, n = 10) => {
    const row = (v) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n;
        return windshield(a + (b - a) * u, y0 + (y1 - y0) * u + v, d);
      });
    strip(m, row(0), row(h), c, mat);
  };
  for (const s of [-1, 1]) {
    trace(s * 0.584, s * 0.544, 0.029, 0.065, 0.016, 0.033, carbon, 0, 3);
    trace(s * 0.544, s * 0.33, 0.063, 0.099, 0.013, 0.033, rubber);
    trace(s * 0.544, s * 0.33, 0.074, 0.11, 0.004, 0.035, shadow, 8);
    trace(s * 0.285, s * 0.395, 0.089, 0.1, 0.028, 0.039, carbon, 0, 4);
    trace(s * 0.074, s * 0.626, 0.087, 0.139, 0.005, 0.024, shadow, 8);
    for (const [a, b] of [
      [0.172, 0.33],
      [0.51, 0.37],
    ]) {
      trace(s * a, s * b, 0.081 + 0.084 * a, 0.102, 0.008, 0.027, carbon);
    }
    // Pivot caps and two small washer outlets.
    trace(s * 0.554, s * 0.614, 0.032, 0.032, 0.027, 0.037, rubber, 0, 4);
    trace(s * 0.571, s * 0.597, 0.04, 0.04, 0.012, 0.039, shadow, 8, 3);
    trace(s * 0.41, s * 0.451, 0.011, 0.011, 0.013, 0.02, carbon, 0, 3);
  }
  // The ceramic frit dots on the glass have a graduated edge count.
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 46; i++) {
      const a = -0.775 + (i + 0.5 * j) * 0.0336;
      trace(
        a,
        a + 0.01,
        0.923 + j * 0.013,
        0.923 + j * 0.013,
        0.008,
        0.014,
        carbon,
        0,
        1,
      );
    }
}

// The closed windshield is a reflective, opaque surface in this renderer.
// Follow its actual bow and put the interior silhouettes into the same
// optical layer rather than leaving the empty rear of the shell visible.
// The articulated cabin in doors.js supplies real volume during boarding.
export function cockpitGlass(m, glass, kind) {
  const taxi = kind === "taxi";
  const high = kind === "fire" || kind === "ambulance";
  const dark = [0.008, 0.011, 0.02],
    leather = [0.036, 0.049, 0.073],
    blue = [0.037, 0.092, 0.134];
  const patch = (a, b, v, w, d, c, mat = 7, n = 8) => {
    const edge = (t) =>
      Array.from({ length: n + 1 }, (_, i) =>
        glass(a + ((b - a) * i) / n, t, d),
      );
    strip(m, edge(v), edge(w), c, mat);
  };
  const band = (cx, cy, rx, ry, r, d, count, start = 0, end = TAU) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const t = start + ((end - start) * i) / count;
      return glass(cx + r * rx * Math.cos(t), cy + r * ry * Math.sin(t), d);
    });
  for (const s of [-1, 1]) {
    // Rounded upper corners on the headrests and a hint of reflected cabin
    // light on the near shoulder. Linen taxi covers differ from leather.
    const x = s * 0.437;
    const cushion = (w, y, h, d) =>
      Array.from({ length: 15 }, (_, j) => {
        const a = (j - 7) / 7;
        return glass(x + w * a, y - h * a ** 6, d);
      });
    strip(
      m,
      cushion(0.26, 0.142, 0.012, 0.009),
      cushion(0.221, 0.438, 0.109, 0.009),
      taxi ? [0.085, 0.096, 0.11] : dark,
      7,
    );
    strip(
      m,
      cushion(0.23, 0.392, 0.075, 0.01),
      cushion(0.22, 0.437, 0.084, 0.011),
      taxi ? [0.141, 0.152, 0.174] : leather,
      7,
    );
    for (const u of [-1, 1])
      patch(
        x + 0.054 * u - 0.007,
        x + 0.054 * u + 0.007,
        0.428,
        0.495,
        0.012,
        leather,
      );
    strip(
      m,
      cushion(0.121, 0.463, 0.008, 0.012),
      cushion(0.149, 0.521, 0.022, 0.013),
      dark,
      7,
    );
    strip(
      m,
      cushion(0.149, 0.521, 0.022, 0.013),
      cushion(0.132, 0.69, 0.054, 0.014),
      taxi ? [0.116, 0.145, 0.16] : dark,
      7,
    );
    strip(
      m,
      cushion(0.132, 0.69, 0.054, 0.014),
      cushion(0.131, 0.705, 0.052, 0.014),
      taxi ? [0.185, 0.207, 0.215] : [0.061, 0.073, 0.094],
      7,
    );
    patch(s * 0.128, s * 0.747, 0.815, 0.904, 0.006, dark);
    patch(s * 0.136, s * 0.742, 0.807, 0.818, 0.009, leather);
    patch(s * 0.25, s * 0.548, 0.829, 0.863, 0.01, [0.026, 0.031, 0.048]);
    if (high) {
      const frame = (w, d) =>
        Array.from({ length: 12 }, (_, j) =>
          glass(
            s * (0.779 + (0.048 * j) / 11 + w),
            0.127 + (0.638 * j) / 11,
            d,
          ),
        );
      strip(m, frame(0, 0.007), frame(0.029, 0.007), dark, 7);
      strip(m, frame(0.029, 0.007), frame(0.036, 0.008), shadow, 7);
    }
  }
  // Instrument binnacle, visor lip and reflected centre screen.
  const edge = (h, d) =>
    Array.from({ length: 49 }, (_, i) => {
      const u = (i / 24 - 1) * 0.81;
      return glass(
        u,
        0.186 +
          h +
          0.086 * Math.exp(-((u + 0.433) ** 2) / 0.051) +
          0.011 * u * u,
        d,
      );
    });
  strip(m, edge(-0.112, 0.016), edge(-0.022, 0.017), dark, 7);
  strip(m, edge(-0.022, 0.017), edge(0, 0.017), leather, 7);
  strip(m, edge(0, 0.017), edge(0.006, 0.018), blue, 7);
  patch(-0.16, 0.16, 0.184, 0.325, 0.019, dark);
  patch(-0.142, 0.142, 0.199, 0.305, 0.02, blue);
  patch(-0.118, -0.09, 0.209, 0.297, 0.021, [0.08, 0.224, 0.287]);
  patch(-0.082, 0.122, 0.247, 0.266, 0.021, [0.099, 0.192, 0.227]);
  // Right-hand steering wheel seen through the front screen.
  const radius = high ? 0.2 : 0.174;
  const arc = (r, d) =>
    band(-0.434, 0.218, 0.221, radius, r, d, 36, -0.316, Math.PI + 0.316);
  strip(m, arc(1, 0.021), arc(0.81, 0.021), dark, 7);
  strip(m, arc(1.039, 0.022), arc(1, 0.021), [0.071, 0.091, 0.117], 7);
  patch(-0.586, -0.282, 0.242, 0.259, 0.022, dark);
  patch(-0.522, -0.346, 0.221, 0.289, 0.023, dark);
  patch(-0.456, -0.412, 0.25, 0.267, 0.024, shadow);
  // Mirror stem, dashcam and its small lens near the roof line.
  patch(-0.027, 0.027, 0.791, 0.926, 0.011, dark);
  patch(-0.16, 0.16, 0.759, 0.843, 0.012, dark);
  patch(-0.15, 0.15, 0.753, 0.765, 0.013, blue);
  patch(0.172, 0.277, 0.765, 0.83, 0.012, dark);
  const lens = (r, d) => band(0.223, 0.794, 0.022, 0.029, r, d, 12);
  strip(m, lens(1, 0.013), lens(0.79, 0.014), shadow, 7);
  strip(m, lens(0.79, 0.014), lens(0.056, 0.015), blue, 7);
  // Physical vehicle inspection decal and its two-tone border.
  patch(-0.729, -0.649, 0.719, 0.796, 0.009, [0.05, 0.121, 0.154]);
  patch(-0.722, -0.657, 0.727, 0.789, 0.011, [0.218, 0.262, 0.252]);
  patch(-0.703, -0.677, 0.738, 0.777, 0.012, [0.054, 0.085, 0.114]);
  if (taxi) {
    // Passenger-side red "空車" dot matrix bends with the windscreen.
    const signal = [
      [
        "0001000",
        "1111111",
        "1010101",
        "0100010",
        "0011100",
        "0001000",
        "0001000",
        "1111111",
      ],
      [
        "0001000",
        "1111111",
        "0101010",
        "0111110",
        "0101010",
        "0111110",
        "0001000",
        "1111111",
        "0001000",
      ],
    ];
    patch(0.322, 0.705, 0.211, 0.393, 0.023, [0.026, 0.007, 0.009], 0);
    patch(0.331, 0.696, 0.22, 0.384, 0.024, [0.076, 0.007, 0.011], 0);
    for (const [index, letter] of signal.entries())
      for (const [row, stroke] of letter.entries())
        for (let j = 0; j < stroke.length; j++)
          if (stroke[j] === "1") {
            const u = 0.356 + index * 0.165 + j * 0.022,
              t = 0.358 - row * 0.0165;
            patch(
              u,
              u + 0.017,
              t,
              t + 0.013,
              0.028,
              [1.84, 0.044, 0.011],
              11,
              1,
            );
          }
  }
}

// Machined chrome surround for the washer system and circular proximity
// sensors. All rings are sampled on the actual bumper, including its taper.
export function bumperHardware(m, cap, dir) {
  const sensor = (x, y, r, d) =>
    cycle(12, (t) => cap(x + r * Math.cos(t), y + r * Math.sin(t), d));
  for (const s of [-1, 1])
    for (const u of [0.293, 0.661]) {
      const x = s * u,
        y = u > 0.5 ? 0.515 : 0.534;
      if (dir > 0 && u < 0.5) continue;
      strip(
        m,
        sensor(x, y, 0.016, 0.008),
        sensor(x, y, 0.013, 0.009),
        carbon,
        0,
      );
      strip(
        m,
        sensor(x, y, 0.013, 0.009),
        sensor(x, y, 0.011, 0.012),
        alloy,
        8,
      );
      strip(m, sensor(x, y, 0.011, 0.012), sensor(x, y, 0.001, 0.012), rubber);
    }
  if (dir > 0)
    for (const s of [-1, 1]) {
      const hatch = (w, h, d) =>
        cycle(20, (t) => {
          const curve = (v) => Math.sign(v) * Math.sqrt(Math.abs(v));
          return cap(
            s * (0.608 + w * curve(Math.cos(t))),
            0.618 + h * curve(Math.sin(t)),
            d,
          );
        });
      strip(m, hatch(0.068, 0.023, 0.009), hatch(0.062, 0.018, 0.011), carbon);
      strip(
        m,
        hatch(0.062, 0.018, 0.011),
        hatch(0.059, 0.015, 0.014),
        shadow,
        8,
      );
    }
}

// Body-coloured shark-fin aerial with a recessed black gasket.
export function antenna(m, upper, paint, z) {
  const loop = (x, width, height, elev, length, bias) =>
    cycle(20, (t) => {
      const tip = Math.cos(t);
      const p = upper(
        x + width * Math.sin(t) * (1 - 0.418 * tip),
        z + bias + length * tip,
      );
      p[1] += elev + height * (1 - tip);
      return p;
    });
  const base = loop(0, 0.064, 0, -0.008, 0.111, 0);
  const gasket = loop(0, 0.063, 0, 0.008, 0.111, 0);
  const foot = loop(0, 0.059, 0, 0.013, 0.102, 0);
  const ridge = loop(0, 0.023, 0.012, 0.049, 0.061, -0.036);
  const tip = loop(0, 0.008, 0.002, 0.093, 0.019, -0.088);
  strip(m, base, gasket, carbon);
  strip(m, gasket, foot, shadow, 8);
  strip(m, foot, ridge, paint, 6);
  strip(m, ridge, tip, paint, 6);
  strip(m, tip, loop(0, 0.001, 0, 0.097, 0.001, -0.088), paint, 6);
}
