const edgeBlack = [0.043, 0.041, 0.054],
  castBronze = [0.267, 0.164, 0.076],
  paleBrass = [0.59, 0.383, 0.151],
  warmStone = [0.47, 0.397, 0.307],
  faceStone = [0.268, 0.237, 0.229],
  amberLED = [1, 0.7, 0.38];

// A low, uplighted trough. The dark inner shell is continuous behind the
// individual sprigs, so it still reads as foliage at grazing angles.
function planting(m, P, slab, start, end, offset, seed, near) {
  let state = seed;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const profile = [
    [0, 0.045, 0.45, edgeBlack],
    [0.045, 0.075, 0.505, castBronze],
    [0.075, 0.294, 0.53, [0.298, 0.2, 0.15]],
    [0.294, 0.318, 0.548, [0.51, 0.347, 0.193]],
  ];
  for (const [y, k, q, c] of profile)
    slab(start, end, y, k, offset, offset + q, c, 10, true);
  slab(
    start,
    end,
    0.077,
    0.084,
    offset + 0.53,
    offset + 0.535,
    [0.74, 0.484, 0.19],
    11,
  );
  const leafColor = (t) => [
    0.109 + 0.298 * t,
    0.196 + 0.365 * t,
    0.038 + 0.094 * t,
  ];
  const n = Math.ceil((end - start) / 0.132);
  let prev;
  for (let i = 0; i <= n; i++) {
    const u = start + 0.02 + ((end - start - 0.04) * i) / n,
      edge = i === 0 || i === n,
      y = edge ? 0.321 : 0.48 + 0.08 * random(),
      v = offset + 0.216 + 0.09 * random();
    const row = [
      P(u, 0.318, offset + 0.017),
      P(u, y, v),
      P(u, 0.322, offset + 0.513),
    ];
    if (prev) {
      for (let j = 0; j < 2; j++)
        m.face(
          prev[j],
          row[j],
          row[j + 1],
          prev[j + 1],
          leafColor(0.18 + 0.35 * random()),
        );
    }
    prev = row;
    if (edge) continue;
    for (let j = 0; j < 6; j++) {
      const s = j % 2 === 0 ? 1 : -1,
        t = (Math.floor(j / 2) + random()) / 3,
        d = v + s * t * 0.195,
        root = y - t * 0.16 - 0.049,
        x = u + 0.099 * (random() - 0.5),
        twist = (random() - 0.5) * 0.09,
        r = 0.023 + random() * 0.034,
        tip = root + 0.084 + 0.06 * random();
      // Keep the silhouette and outer leaves on the mid-distance mesh.
      // Only the detail mesh needs the four inner shoots per cluster.
      const leaves = j < 4 ? near : m;
      leaves.face(
        P(x, root, d),
        P(x + r, root + 0.066, d + s * 0.049),
        P(x + twist, tip, d + s * 0.081),
        P(x - r, root + 0.057, d + s * 0.068),
        leafColor(0.29 + random() * 0.71),
      );
    }
  }
}

// The window surrounds project toward the viewer; the atlas behind the
// frames is the view through the glass. Leave the fascia lettering clear.
function boutique(m, P, slab, u, v, H, seed, landmark, theme, near) {
  const w = v - u,
    center = (u + v) * 0.5,
    halfDoor = Math.min(1.28, w * 0.153);
  const green = theme === 0,
    surround = green
      ? [0.052, 0.407, 0.139]
      : theme === 1
        ? [0.46, 0.421, 0.363]
        : theme === 2
          ? [0.168, 0.12, 0.107]
          : theme === 3
            ? [0.108, 0.107, 0.129]
            : [0.285, 0.236, 0.157],
    inset = green ? [0.107, 0.66, 0.219] : theme === 1 ? warmStone : castBronze,
    trim = theme === 3 ? [0.264, 0.27, 0.306] : paleBrass,
    reveal = green ? 0.64 : theme === 1 ? 0.394 : 0.221,
    sill = green ? 0.572 : 0.241,
    head = H * 0.785,
    threshold = green ? 0.124 : 0.039,
    planted = green || theme === 1 || (theme === 2 && seed % 3 === 0);
  // Entrance stonework, chamfered nosing and coir mat.
  const lip = green ? 1.26 : 0.536;
  slab(
    center - halfDoor - 0.09,
    center + halfDoor + 0.09,
    0,
    threshold,
    0,
    lip,
    faceStone,
    10,
    true,
  );
  slab(
    center - halfDoor - 0.09,
    center + halfDoor + 0.09,
    threshold - 0.019,
    threshold,
    lip,
    lip + 0.013,
    trim,
    8,
  );
  slab(
    center - halfDoor,
    center + halfDoor,
    threshold,
    threshold + 0.007,
    0.06,
    lip - 0.134,
    edgeBlack,
  );
  // The transom, door stiles and separate pulls line up with the centre glazing.
  slab(
    center - halfDoor,
    center + halfDoor,
    2.72,
    2.79,
    0,
    0.119,
    edgeBlack,
    8,
  );
  slab(center - 0.034, center + 0.034, threshold, 2.72, 0, 0.083, edgeBlack, 8);
  for (const s of [-1, 1]) {
    const outside = center + s * halfDoor,
      handle = center + s * 0.083;
    slab(
      outside - 0.042,
      outside + 0.042,
      threshold,
      head,
      0,
      0.098,
      surround,
      8,
    );
    for (const y of [0.848, 1.454]) {
      slab(
        handle - 0.024,
        handle + 0.024,
        y - 0.034,
        y + 0.034,
        0,
        0.067,
        trim,
        8,
      );
      m.tube(
        P(handle, y, 0.067),
        P(handle, y, 0.163),
        0.014,
        0.014,
        paleBrass,
        6,
      );
    }
    m.tube(
      P(handle, 0.799, 0.163),
      P(handle, 1.507, 0.163),
      0.016,
      0.016,
      paleBrass,
      8,
    );
    if (green) {
      const loc = outside + s * 0.026;
      for (const t of [0.398, 1.198]) {
        m.tube(P(loc, 0.115, t), P(loc, 0.888, t), 0.021, 0.021, paleBrass, 9);
        m.tube(P(loc, 0.117, t), P(loc, 0.153, t), 0.059, 0.05, castBronze, 9);
      }
      m.tube(
        P(loc, 0.888, 0.301),
        P(loc, 0.888, 1.254),
        0.027,
        0.027,
        paleBrass,
        9,
      );
    }
    const margin = green ? 0.251 : 0.183,
      left = s < 0 ? u + margin : center + w * 0.18,
      right = s < 0 ? center - w * 0.18 : v - margin,
      middle = (left + right) * 0.5;
    // The window has an illuminated return behind a flecked stone face.
    const jamb = green ? 0.238 : 0.093;
    for (const side of [-1, 1]) {
      const x = side < 0 ? left : right;
      slab(x - jamb, x + jamb, 0, head + 0.088, 0, reveal, surround, 10, true);
      const edge = x - side * jamb;
      slab(edge - 0.014, edge + 0.014, sill, head, 0, reveal - 0.018, inset);
      slab(
        x - 0.016,
        x + 0.016,
        0.21,
        head + 0.088,
        reveal,
        reveal + 0.012,
        trim,
        8,
      );
    }
    slab(
      left,
      right,
      0.006,
      sill - 0.041,
      0,
      reveal - 0.022,
      edgeBlack,
      10,
      true,
    );
    slab(left, right, sill - 0.041, sill, 0, reveal + 0.019, trim, 8);
    slab(
      left,
      right,
      head,
      head + 0.116,
      0,
      reveal + 0.021,
      surround,
      10,
      true,
    );
    slab(
      left + 0.05,
      right - 0.05,
      head - 0.043,
      head,
      0.034,
      reveal - 0.031,
      [1, 0.829, 0.599],
      11,
    );
    m.bulb(P(middle, head - 0.079, reveal - 0.044), amberLED, 0.216);
    if (planted) {
      planting(
        m,
        P,
        slab,
        left - 0.03,
        right + 0.03,
        reveal + 0.079,
        seed + (s + 1) * 3109,
        near,
      );
    } else if (theme === 3) {
      // Slim horizontal gallery blind on dark frontages.
      for (let j = 0; j < 5; j++)
        slab(
          left,
          right,
          head - 0.076 - j * 0.072,
          head - 0.055 - j * 0.072,
          0.06,
          0.198,
          surround,
          8,
        );
    }
    if (landmark === 12 || theme === 2) {
      // Art-deco sconce with a frosted centre and a bronze finial.
      const x = s < 0 ? left : right,
        q = reveal + 0.129;
      slab(x - 0.081, x + 0.081, 1.549, 2.73, reveal, q, castBronze, 8, true);
      slab(
        x - 0.055,
        x + 0.055,
        1.619,
        2.65,
        q,
        q + 0.042,
        [1, 0.721, 0.421],
        11,
        true,
      );
      for (let h of [1.68, 2.54])
        slab(x - 0.081, x + 0.081, h, h + 0.025, q, q + 0.057, paleBrass, 8);
      m.bulb(P(x, 2.125, q + 0.068), amberLED, 0.411);
    }
  }
  if (landmark === 12 || theme === 3) {
    const fabric =
        landmark === 12 ? [0.501, 0.039, 0.077] : [0.068, 0.079, 0.105],
      deep = landmark === 12 ? 1.29 : 1.034,
      drop = landmark === 12 ? 0.714 : 0.295;
    const l = u + 0.252,
      r = v - 0.252;
    // Stitched canvas bows slightly between the frame ribs. Give the
    // valance its own profile so the hem casts a narrow shadow line.
    const count = Math.ceil((r - l) / 1.26);
    let prev;
    for (let j = 0; j <= count * 4; j++) {
      const x = l + ((r - l) * j) / (count * 4);
      const sag = Math.sin((Math.PI * j) / 4) ** 2;
      const wave = 0.013 * Math.cos(0.87 * j + seed);
      const seam = [
        P(x, head + 0.07, 0.12),
        P(x, head - drop * 0.455 - 0.054 * sag, (deep + 0.12) / 2),
        P(x, head - drop, deep),
        P(x, head - drop - 0.181 - 0.019 * sag, deep + wave),
        P(x, head - drop - 0.198 - 0.019 * sag, deep + wave),
      ];
      if (prev)
        for (let k = 1; k < seam.length; k++) {
          const color =
            k === 4
              ? [0.676, 0.532, 0.388]
              : fabric.map((v) => v * (k === 3 ? 0.79 : 1.01 - 0.106 * sag));
          m.face(prev[k - 1], seam[k - 1], seam[k], prev[k], color);
        }
      prev = seam;
    }
    for (const x of [l + 0.081, r - 0.081]) {
      m.tube(
        P(x, head - drop - 0.595, 0.16),
        P(x, head - drop - 0.023, deep - 0.044),
        0.018,
        0.018,
        edgeBlack,
      );
      m.tube(
        P(x, head + 0.053, 0.16),
        P(x, head - drop - 0.023, deep - 0.044),
        0.016,
        0.016,
        edgeBlack,
      );
    }
  }
}

// Strokes on an 8 × 9 grid, ordered from the top left of each raised letter.
// The same geometry is visible in the main view and the glass reflections.
const letters = {
  A: ["094089", "2666"],
  C: ["8260200207296987"],
  D: ["090040718386684909"],
  E: ["80000989", "0474"],
  H: ["0009", "8089", "0484"],
  I: ["4049"],
  K: ["0009", "800489"],
  L: ["000989"],
  M: ["0900468089"],
  N: ["09008980"],
  O: ["20020307296987826020"],
  P: ["09006081836505"],
  R: ["09006081836505", "4589"],
  T: ["0080", "4049"],
  U: ["000729698780"],
};

function lettering(m, P, slab, word, u, y, size, depth, onBeam = false) {
  const pitch = size * 1.18,
    half = word.length * pitch * 0.5;
  const dark = [0.065, 0.06, 0.073],
    alloy = [0.27, 0.237, 0.2];
  if (!onBeam) {
    slab(
      u - half - 0.41,
      u + half + 0.41,
      y - 0.36,
      y + size + 0.36,
      0,
      depth,
      alloy,
      8,
      true,
    );
    slab(
      u - half - 0.35,
      u + half + 0.35,
      y - 0.3,
      y + size + 0.3,
      depth,
      depth + 0.036,
      dark,
      10,
      true,
    );
  }
  for (let j = 0; j < word.length; j++) {
    const x = u - half + (j + 0.5) * pitch;
    for (let path of letters[word[j]] || []) {
      let edge;
      // Mitered joins and separate metallic returns behind luminous faces.
      const loop = path.slice(0, 2) === path.slice(-2);
      function tangent(i) {
        const a = path[i + 2] - path[i],
          b = path[i + 1] - path[i + 3];
        const d = Math.hypot(a, b);
        return [a / d, b / d];
      }
      for (let i = 0; i < path.length; i += 2) {
        let [ax, ay] = tangent(i ? i - 2 : loop ? path.length - 4 : 0);
        let [bx, by] = tangent(i === path.length - 2 ? (loop ? 0 : i - 2) : i);
        const width = 0.51 / Math.max(0.56, 1 + ax * bx + ay * by);
        const point = (s, t) =>
          P(
            x + ((path[i] - 4 - s * width * (ay + by)) * size) / 9,
            y + ((9 - path[i + 1] + s * width * (ax + bx)) * size) / 9,
            depth + t,
          );
        const next = [
          point(-1, 0.16),
          point(1, 0.16),
          point(1, 0.036),
          point(-1, 0.036),
        ];
        if (edge) {
          m.face(edge[0], next[0], next[1], edge[1], [1, 0.91, 0.73], 11);
          m.face(edge[1], next[1], next[2], edge[2], alloy, 8);
          m.face(edge[3], next[3], next[0], edge[0], alloy, 8);
        }
        edge = next;
      }
    }
  }
}

// Vary the skyline with recessed lift over-runs, equipment screens, parapets
// and antennae. The setback keeps them above the actual building footprint.
function rooftop(m, P, slab, L, h, seed, metal) {
  const grey = [0.27, 0.267, 0.29],
    shadow = [0.068, 0.066, 0.085];
  const u = L * (0.35 + 0.07 * (seed % 5)),
    w = Math.min(L * 0.26, 2.5 + (seed % 7) * 0.61);
  const top = h + 1.7 + (seed % 4) * 0.9;
  const block = (a, b, y, k, p, q, c) => {
    slab(a, b, y, k, p, q, c, 10, true);
    slab(a, b, y, k, p, p, c, 10);
  };
  block(u - w, u + w, h, top, -4.5, -1.12, metal);
  block(u - w - 0.12, u + w + 0.12, top, top + 0.17, -4.61, -1.02, grey);
  for (let i = -1; i <= 1; i++) {
    const x = u + i * w * 0.61;
    slab(
      x - w * 0.245,
      x + w * 0.245,
      h + 0.37,
      top - 0.24,
      -1.08,
      -1.08,
      shadow,
    );
    for (let y = h + 0.47; y < top - 0.25; y += 0.29)
      slab(x - w * 0.245, x + w * 0.245, y, y + 0.048, -1.08, -1.02, grey, 8);
  }
  if (seed % 3 !== 0) {
    const height = top + 2.7 + (seed % 4) * 0.91;
    m.tube(P(u, top + 0.17, -3), P(u, height, -3), 0.082, 0.035, grey, 7);
    for (let y = top + 0.84; y < height - 0.3; y += 0.92)
      m.tube(P(u - 0.72, y, -3), P(u + 0.72, y, -3), 0.032, 0.032, grey, 5);
    if (h > 50) m.bulb(P(u, height, -3), [1, 0.025, 0.009], 0.43, 6);
  } else {
    for (let i of [-1, 1]) {
      m.tube(
        P(u + i * w * 0.57, top + 0.17, -2.7),
        P(u + i * w * 0.57, top + 1.03, -2.7),
        0.54,
        0.54,
        grey,
        12,
      );
      m.tube(
        P(u + i * w * 0.57, top + 1.03, -2.7),
        P(u + i * w * 0.57, top + 1.15, -2.7),
        0.64,
        0.64,
        metal,
        12,
      );
    }
  }
}

// Suspended canopy with a coffered soffit, recessed downlights and paired
// tension rods. It is cantilevered entirely above the pedestrian route.
function entrance(m, P, slab, u, width, depth, H, hotel) {
  const left = u - width / 2,
    right = u + width / 2,
    y = H - 0.56;
  const trim = hotel ? paleBrass : [0.28, 0.32, 0.4],
    frame = hotel ? castBronze : [0.13, 0.156, 0.2];
  const light = hotel ? [1, 0.71, 0.39] : [0.78, 0.822, 0.916];
  slab(left, right, y, y + 0.48, 0.14, depth, frame, 8, true);
  slab(
    left - 0.06,
    right + 0.06,
    y + 0.47,
    y + 0.566,
    0.12,
    depth + 0.084,
    trim,
    8,
    true,
  );
  slab(
    left - 0.025,
    right + 0.025,
    y - 0.083,
    y + 0.032,
    0.21,
    depth + 0.043,
    edgeBlack,
    8,
    true,
  );
  slab(
    left - 0.03,
    right + 0.03,
    y + 0.073,
    y + 0.124,
    depth - 0.04,
    depth + 0.022,
    light,
    11,
    true,
  );
  for (const x of [left - 0.05, right + 0.05])
    slab(
      x - 0.024,
      x + 0.024,
      y + 0.073,
      y + 0.124,
      0.22,
      depth,
      light,
      11,
      true,
    );
  const bays = Math.round(width / 1.3),
    step = (width - 0.24) / bays;
  const rows = Math.round((depth - 0.7) / 1.08),
    spacing = (depth - 0.7) / rows;
  for (let i = 0; i < bays; i++) {
    const x = left + 0.12 + (i + 0.5) * step;
    slab(
      x - 0.029,
      x + 0.029,
      y + 0.125,
      y + 0.47,
      depth,
      depth + 0.039,
      trim,
      8,
    );
    for (let j = 0; j < rows; j++) {
      const d = 0.52 + (j + 0.5) * spacing;
      const a = x - step * 0.46,
        b = x + step * 0.46;
      slab(
        a,
        b,
        y - 0.119,
        y - 0.082,
        d - spacing * 0.45,
        d + spacing * 0.45,
        frame,
        8,
        true,
      );
      slab(
        a + 0.049,
        b - 0.049,
        y - 0.131,
        y - 0.119,
        d - spacing * 0.39,
        d + spacing * 0.39,
        edgeBlack,
        10,
        true,
      );
      // Recessed warm lights in a slightly larger spun metal surround.
      const point = (r, a, h) =>
        P(x + Math.sin(a) * r, y - h, d + Math.cos(a) * r);
      for (let k = 0; k < 12; k++) {
        const A = (k * Math.PI) / 6,
          B = ((k + 1) * Math.PI) / 6;
        m.face(
          point(0.151, A, 0.133),
          point(0.151, B, 0.133),
          point(0.104, B, 0.151),
          point(0.104, A, 0.151),
          trim,
          8,
        );
        m.face(
          point(0.104, A, 0.151),
          point(0.104, B, 0.151),
          point(0.008, B, 0.151),
          point(0.008, A, 0.151),
          light,
          11,
        );
      }
      if (j === rows - 1) m.bulb(P(x, y - 0.166, d), light, 0.29);
    }
  }
  for (let x of [left + 0.44, right - 0.44]) {
    slab(x - 0.18, x + 0.18, H + 2.33, H + 2.89, 0, 0.49, frame, 8, true);
    for (let s of [-1, 1]) {
      const a = P(x + s * 0.128, H + 2.53, 0.43),
        b = P(x + s * 0.128, H, depth - 0.28);
      m.tube(a, b, 0.029, 0.029, trim, 8);
      m.tube(
        a,
        P(x + s * 0.128, H + 2.277, 0.43 + (depth - 0.71) * 0.1),
        0.052,
        0.052,
        frame,
        9,
      );
    }
  }
}

// Fine facade elements derived from the lit historic podium and the much
// lighter screened storeys above it. The long diagonal strips intersect at
// two distinct depths and terminate at each of the horizontal rails.
function daimaruGrille(m, P, slab, L, h) {
  const rail = [0.433, 0.405, 0.363],
    bronze = [0.32, 0.215, 0.115];
  const n = Math.max(1, Math.round(L / 1.48)),
    width = L / n;
  for (let y = 32.086, row = 0; y + 1.79 < h; y += 1.88, row++) {
    for (let i = 0; i < n; i++) {
      const a = i * width,
        b = a + width;
      for (const s of [1, -1]) {
        const d = s < 0 ? 0.212 : 0.25,
          v = s < 0 ? y : y + 1.79,
          t = s < 0 ? y + 1.79 : y;
        m.face(
          P(a, v, d),
          P(a + 0.064, v, d),
          P(b, t, d),
          P(b - 0.064, t, d),
          rail,
          8,
        );
      }
      if (row % 2 === 1 && i % 3 === 1) {
        const mid = (a + b) * 0.5;
        slab(
          mid - 0.072,
          mid + 0.072,
          y + 0.839,
          y + 0.958,
          0.255,
          0.255,
          [0.635, 0.486, 0.287],
          11,
        );
      }
    }
  }
  for (let u = 0; u < L; u += 4.45) {
    // Stepped bronze ribs, paired amber grazing lights, stone capitals.
    for (const side of [-1, 1]) {
      const x = u + side * 0.166;
      slab(x - 0.044, x + 0.044, 8.58, 26.703, 0.483, 0.565, bronze, 8);
      slab(
        x - 0.009,
        x + 0.009,
        8.607,
        11.638,
        0.566,
        0.566,
        [0.564, 0.317, 0.15],
        11,
      );
      slab(x - 0.057, x + 0.057, 8.481, 8.603, 0.503, 0.695, bronze, 8, true);
      slab(x - 0.044, x + 0.044, 8.603, 8.624, 0.566, 0.677, amberLED, 11);
    }
    for (let j = -2; j <= 2; j++) {
      const x = u + 0.124 * j;
      slab(
        x - 0.041,
        x + 0.041,
        25.623 + Math.abs(j) * 0.282,
        27.094,
        0.49,
        0.572,
        [0.473, 0.4, 0.312],
        10,
        true,
      );
    }
    if (u + 4.37 > L) continue;
    // Small paired arched transoms below the white illuminated crown.
    for (const center of [u + 1.31, u + 3.14]) {
      for (const side of [-1, 1]) {
        const x = center + side * 0.699;
        slab(x - 0.044, x + 0.044, 26.64, 27.764, 0.122, 0.36, rail, 10, true);
      }
      const ring = (i, r, d) =>
        P(
          center + r * Math.cos((i * Math.PI) / 14),
          27.76 + r * Math.sin((i * Math.PI) / 14),
          d,
        );
      for (let i = 0; i < 14; i++) {
        m.face(
          ring(i, 0.743, 0.36),
          ring(i + 1, 0.743, 0.36),
          ring(i + 1, 0.655, 0.36),
          ring(i, 0.655, 0.36),
          rail,
          10,
        );
        m.face(
          ring(i, 0.655, 0.36),
          ring(i + 1, 0.655, 0.36),
          ring(i + 1, 0.655, 0.149),
          ring(i, 0.655, 0.149),
          bronze,
          8,
        );
      }
      slab(center - 0.046, center + 0.046, 26.62, 28.393, 0.115, 0.31, rail);
      slab(
        center - 0.68,
        center + 0.68,
        26.56,
        26.63,
        0.301,
        0.43,
        [0.852, 0.799, 0.664],
        11,
      );
    }
  }
}

// Rectangular ceiling lanterns fitted to the canopy coffers. A brushed
// bronze lip shades each diffuser when seen from the opposite pavement.
function hotelCoffers(m, P, slab, x, width, depth, H) {
  const bays = Math.round(width / 1.3),
    step = (width - 0.24) / bays;
  const rows = Math.round((depth - 0.7) / 1.08),
    pitch = (depth - 0.7) / rows;
  const y = H - 0.72;
  for (let i = 1; i < bays; i += 3) {
    const c = x - width / 2 + 0.12 + (i + 0.5) * step,
      a = c - step * 0.393,
      b = c + step * 0.393;
    for (let j = 0; j < rows - 1; j++) {
      const t = 0.52 + (j + 0.5) * pitch,
        l = t - pitch * 0.365,
        r = t + pitch * 0.365;
      slab(
        a - 0.03,
        b + 0.03,
        y - 0.01,
        y + 0.036,
        l - 0.022,
        r + 0.022,
        castBronze,
        8,
        true,
      );
      m.face(
        P(a, y - 0.014, l),
        P(b, y - 0.014, l),
        P(b, y - 0.014, r),
        P(a, y - 0.014, r),
        [0.936, 0.764, 0.527],
        11,
      );
      for (let k = 1; k < 5; k++) {
        const u = a + ((b - a) * k) / 5;
        slab(u - 0.011, u + 0.011, y - 0.024, y - 0.013, l, r, paleBrass, 8);
      }
    }
  }
}

// A pleated, internally lit shop facade inspired by E7Vd0qT_2KU ~35s.
// Keep the silhouette and fill at building LOD. The thin bronze edge caps
// and the individual joints only enter the pavement batch.
function foldedScreen(m, P, slab, trim, L, H) {
  const left = 1.033,
    right = L - left;
  const count = Math.ceil((right - left) / 1.24),
    pitch = (right - left) / count;
  const base = H + 0.256,
    top = H + 7.112,
    ym = (base + top) * 0.5;
  const brass = [0.413, 0.325, 0.188];
  slab(left, right, base - 0.045, base, 0.095, 0.824, brass, 8, true);
  slab(left, right, top, top + 0.083, 0.095, 0.824, brass, 8, true);
  for (const x of [left, right])
    slab(x - 0.035, x + 0.035, base, top, 0.12, 0.824, brass, 8, true);
  for (let j = 0; j < count; j++) {
    const a = left + j * pitch,
      b = a + pitch,
      x = (a + b) * 0.5;
    const gold = [0.735, 0.612, 0.382],
      shade = [0.556, 0.446, 0.286];
    // Crease planes meet at a projecting central ridge. Split the facets
    // at the midpoint so the light falls off towards the top of the panel.
    for (const s of [-1, 1]) {
      const edge = s < 0 ? a : b,
        lit = s < 0 ? gold : shade;
      const low = P(edge, base, 0.737),
        high = P(edge, top, 0.737),
        middle = P(edge, ym, 0.505);
      const l = P(x, base, 0.538),
        h = P(x, top, 0.538),
        c = P(x, ym, 0.808);
      m.face(low, l, c, middle, lit, 11);
      m.face(
        c,
        h,
        high,
        middle,
        lit.map((v) => v * 0.82),
        11,
      );
      const A = P(edge, base, 0.746),
        B = P(x, ym, 0.817),
        C = P(edge, top, 0.746);
      const width = 0.026 * s;
      // Two narrow, slightly proud seams on the sloping outer facets.
      const D = P(edge - width, base, 0.746),
        E = P(x - width, ym, 0.817),
        F = P(edge - width, top, 0.746);
      m.face(A, D, E, B, brass, 8);
      m.face(B, E, F, C, brass, 8);
    }
    trim(
      a + 0.033,
      b - 0.033,
      base + 0.004,
      base + 0.039,
      0.753,
      0.773,
      [0.989, 0.838, 0.527],
      11,
    );
    trim(a + 0.037, b - 0.037, ym - 0.009, ym + 0.009, 0.819, 0.827, brass, 8);
  }
}

function windows(m, P, slab, L, floor, h, landmark, seed, pitch, reversed) {
  const iron = [0.093, 0.111, 0.125],
    silver = [0.382, 0.371, 0.366];
  if (landmark === 15) {
    // PARCO's pleated aluminium skin folds out and back at each storey.
    // Individual vertical ribs give it a different silhouette in profile.
    const count = Math.floor(L / 0.346);
    for (let j = 0; j < count; j++) {
      const x = ((j + 0.5) * L) / count;
      const ribbon = (y, k, d, e) => {
        const A = P(x - 0.026, y, d),
          B = P(x + 0.026, y, d),
          C = P(x + 0.026, k, e),
          D = P(x - 0.026, k, e);
        m.face(A, B, C, D, silver, 8);
        m.face(P(x - 0.026, y, 0.05), A, D, P(x - 0.026, k, 0.05), iron, 10);
        m.face(B, P(x + 0.026, y, 0.05), P(x + 0.026, k, 0.05), C, iron, 10);
      };
      for (let y = 10.95; y < 35; y += 4.95) ribbon(y, y + 4.93, 0.467, 0.197);
    }
    for (let x = 0.42; x < L - 0.41; x += 1.23) {
      slab(x - 0.032, x + 0.032, 6.26, 10.91, 0.081, 0.298, iron, 8);
      if (x > 9 && x < L - 9 && x % 6 < 1.3)
        slab(
          x - 0.41,
          x + 0.41,
          9.99,
          10.057,
          0.121,
          0.167,
          [0.78, 0.629, 0.446],
          11,
        );
    }
    return;
  }
  if (landmark === 12) {
    daimaruGrille(m, P, slab, L, h);
    // Twin casements and shallow carved lintels between the stone piers.
    for (let u = 0; u + 4.37 < L; u += 4.45) {
      const x = u + 2.225;
      for (let j = 0; j < 5; j++) {
        const y = 9.321 + j * 3.58;
        slab(
          x - 1.809,
          x + 1.809,
          y - 0.121,
          y,
          0.18,
          0.452,
          warmStone,
          10,
          true,
        );
        slab(
          x - 1.699,
          x + 1.699,
          y + 2.55,
          y + 2.807,
          0.102,
          0.237,
          faceStone,
        );
        slab(x - 0.119, x + 0.119, y, y + 2.56, 0, 0.221, warmStone);
        slab(x - 1.615, x + 1.615, y + 1.74, y + 1.788, 0.01, 0.183, iron, 8);
        for (let s of [-1, 1]) {
          const center = x + s * 0.864;
          slab(center - 0.03, center + 0.03, y, y + 2.53, 0, 0.127, iron, 8);
          slab(
            center - 0.23,
            center + 0.23,
            y + 2.582,
            y + 2.868,
            0.237,
            0.319,
            warmStone,
          );
        }
      }
      for (let j = 0; j < 3; j++) {
        const mid = u + 1.1 + j * 1.12;
        for (let i = 0; i < 8; i++) {
          const point = (t, r) =>
            P(
              mid + r * Math.sin((t * Math.PI) / 4),
              6.8 + r * Math.cos((t * Math.PI) / 4),
              0.393,
            );
          m.face(
            point(i, 0.36),
            point(i + 1, 0.36),
            point(i + 1, 0.292),
            point(i, 0.292),
            warmStone,
            10,
          );
        }
      }
    }
    return;
  }
  if (landmark === 13) {
    // The hotel podium has inset bands of grouped horizontal windows.
    for (let row = 0; row < 5; row++) {
      const y = 6.69 + row * 4.65;
      slab(0, L, y - 0.151, y, 0, 0.287, silver, 10, true);
      slab(0, L, y + 1.92, y + 2.04, 0, 0.219, iron);
      const n = Math.ceil(L / 2.4);
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) * L) / n;
        slab(x - 0.023, x + 0.023, y, y + 1.92, 0.077, 0.159, silver, 8);
        if ((j + 2 * row + seed) % 5 === 1)
          for (let i = 0; i < 6; i++) {
            const k = y + 1.85 - 0.115 * i;
            slab(
              x - (L / n) * 0.41,
              x + (L / n) * 0.41,
              k - 0.06,
              k,
              0.011,
              0.049,
              silver,
              8,
            );
          }
      }
    }
    return;
  }
  if (landmark !== 1) return;
  // Fit the upper-floor detail to the same module as the curtain-wall shader.
  for (let i = 0; i < 4; i++) {
    const y = floor + 3.55 * i + 0.38;
    if (y + 2.83 > h) break;
    for (let j = 0; (j + 1) * pitch < L; j++) {
      const n = (seed * 17 + j * 23 + i * 19) % 13;
      const start = pitch * (j + 0.095),
        end = pitch * (j + 0.945),
        l = reversed ? L - end : start,
        r = reversed ? L - start : end;
      if (n < 3) {
        const bottom = y + 2.233 - 0.409 * n;
        for (let k = 0; k < 5; k++) {
          let v = bottom + 0.095 * k;
          m.face(
            P(l, v, 0.076),
            P(r, v, 0.076),
            P(r, v + 0.073, 0.027),
            P(l, v + 0.073, 0.027),
            n === 1 ? warmStone : silver,
            8,
          );
        }
        slab(l, r, bottom - 0.032, bottom, 0.026, 0.089, iron);
      } else if (n === 6 || n === 10) {
        slab(l, r, y + 1.848, y + 1.908, 0.05, 0.143, iron, 8);
        const x = (l + r) * 0.5;
        slab(x - 0.024, x + 0.024, y, y + 1.846, 0.017, 0.125, iron, 8);
      }
    }
  }
}

// The shop number follows the *original* winding used by the atlas shader.
// Put physical displays in front of its deep room image. Depth stays inside
// each reveal. All small parts belong to the short-range pavement batch.
function showcase(m, P, slab, l, r, head, theme, shop, seed, s) {
  const mid = (l + r) * 0.5,
    w = r - l;
  const champagne = [0.875, 0.684, 0.412],
    ivory = [0.83, 0.709, 0.56],
    walnut = [0.245, 0.112, 0.054];
  if (theme === 0) {
    // E7Vd0qT_2KU ~185s: a bright opal panel recessed behind jade returns.
    const a = l + 0.32,
      b = r - 0.32;
    for (let i = 0; i < 16; i++) {
      const y = 0.679 + ((head - 0.723) * i) / 16;
      const glow = 1 - 0.25 * Math.pow((i - 8) / 8, 2);
      slab(
        a,
        b,
        y,
        y + (head - 0.723) / 16,
        0.019,
        0.019,
        [glow, 0.935 * glow, 0.672 * glow],
        11,
      );
    }
    for (const x of [a, b]) {
      slab(
        x - 0.026,
        x + 0.026,
        0.687,
        head - 0.044,
        0.02,
        0.27,
        [0.042, 0.264, 0.108],
        6,
        true,
      );
      slab(
        x - 0.01,
        x + 0.01,
        0.69,
        head - 0.044,
        0.27,
        0.273,
        [0.349, 0.818, 0.263],
        11,
      );
    }
    slab(a, b, 0.699, 0.735, 0.1, 0.343, ivory, 11);
    return;
  }
  const shift =
    theme === 2 || theme === 4 ? -s * Math.min(0.224, w * 0.075) : 0;
  const x = mid + shift;
  // Turned forms. A radius pair at each height permits flattened ovals.
  function lathe(x, y, z, profile, color, n = 10) {
    const rings = profile.map(([dy, rx, rz = rx]) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i * Math.PI * 2) / n;
        return P(x + rx * Math.sin(a), y + dy, z + rz * Math.cos(a));
      }),
    );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        shade = 0.73 + 0.23 * Math.cos((6.283 * i) / n - 0.42);
      const tint = color.map((v) => v * shade);
      for (let k = 1; k < rings.length; k++) {
        const low = rings[k - 1],
          high = rings[k];
        m.face(low[i], low[j], high[j], high[i], tint, 11);
      }
    }
  }
  if (shop === 1 || shop === 5 || shop === 3) {
    // Rice-paper lanterns for the bookseller, metal shades for the cafe,
    // satin brass downlights in the office lobby.
    const y = head - (shop === 3 ? 0.71 : 1.16) + ((seed + s + 2) % 4) * 0.077;
    const center = x + (shop === 3 ? 0 : s * 0.105 * w);
    slab(
      center - 0.007,
      center + 0.007,
      y,
      head - 0.041,
      0.079,
      0.093,
      castBronze,
      8,
    );
    slab(
      center - 0.042,
      center + 0.042,
      y - 0.037,
      y + 0.05,
      0.055,
      0.135,
      paleBrass,
      8,
      true,
    );
    if (shop === 5) {
      lathe(
        center,
        y,
        0.108,
        [
          [-0.395, 0.059, 0.045],
          [-0.32, 0.151, 0.076],
          [-0.18, 0.196, 0.092],
          [-0.073, 0.149, 0.078],
          [-0.022, 0.061, 0.043],
        ],
        [1, 0.741, 0.403],
        10,
      );
      slab(
        center - 0.063,
        center + 0.063,
        y - 0.414,
        y - 0.393,
        0.05,
        0.165,
        castBronze,
        8,
      );
    } else {
      const radius = shop === 1 ? 0.174 : 0.059;
      lathe(
        center,
        y,
        0.105,
        [
          [-0.211, radius, 0.087],
          [-0.177, radius, 0.087],
          [-0.02, 0.042, 0.042],
        ],
        shop === 1 ? champagne : [0.53, 0.491, 0.412],
        10,
      );
      slab(
        center - radius * 0.9,
        center + radius * 0.9,
        y - 0.227,
        y - 0.21,
        0.054,
        0.176,
        [1, 0.853, 0.605],
        11,
      );
    }
    m.bulb(
      P(center, y - 0.23, 0.194),
      shop === 3 ? [0.77, 0.782, 0.732] : amberLED,
      0.29,
    );
    if (shop !== 5) return;
    // Tiered copies of books in the window. Spines, page blocks and foil bands.
    const width = Math.min(0.59, w * 0.31);
    slab(x - width, x + width, 0.257, 0.816, 0.011, 0.159, walnut, 10, true);
    slab(
      x - width - 0.021,
      x + width + 0.021,
      0.815,
      0.863,
      0.014,
      0.2,
      paleBrass,
      8,
      true,
    );
    const covers = [
      [0.32, 0.086, 0.052],
      [0.128, 0.193, 0.186],
      [0.233, 0.097, 0.089],
      [0.304, 0.238, 0.168],
    ];
    for (let i = -1; i <= 1; i++) {
      const u = x + width * 0.63 * i,
        h = 1.09 + ((seed + i + 4) % 4) * 0.039;
      slab(
        u - 0.098,
        u + 0.098,
        0.863,
        h,
        0.067,
        0.152,
        covers[(seed + i + 4) % 4],
        11,
        true,
      );
      slab(u - 0.09, u + 0.09, h, h + 0.008, 0.073, 0.141, ivory, 11);
      slab(
        u - 0.075,
        u + 0.075,
        h - 0.075,
        h - 0.051,
        0.154,
        0.154,
        champagne,
        11,
      );
      slab(u - 0.061, u + 0.061, h - 0.113, h - 0.106, 0.154, 0.154, ivory, 11);
    }
    return;
  }
  if (shop === 2) {
    // The mannequins are already in the window. Add side-hung mirror
    // lighting without masking their silhouettes.
    for (const dir of [-1, 1]) {
      const post = x + dir * w * 0.287;
      slab(
        post - 0.014,
        post + 0.014,
        0.245,
        head - 0.069,
        0.02,
        0.164,
        castBronze,
        8,
      );
      slab(
        post - 0.007,
        post + 0.007,
        0.287,
        head - 0.139,
        0.164,
        0.169,
        ivory,
        11,
      );
    }
    return;
  }
  // Stepped marble plinth with a recessed light line and a metal name card.
  const R = Math.min(0.439, w * 0.212),
    h = 1.003 + 0.092 * ((seed + s + 3) % 4);
  slab(
    x - R + 0.032,
    x + R - 0.032,
    0.245,
    h - 0.074,
    0.015,
    0.174,
    [0.276, 0.201, 0.143],
    11,
    true,
  );
  slab(x - R, x + R, h - 0.075, h, 0.012, 0.199, ivory, 11, true);
  slab(
    x - R + 0.035,
    x + R - 0.035,
    h - 0.088,
    h - 0.075,
    0.168,
    0.179,
    champagne,
    11,
  );
  const card = x + s * R * 0.66;
  m.face(
    P(card - 0.057, h, 0.21),
    P(card + 0.057, h, 0.21),
    P(card + 0.057, h + 0.071, 0.169),
    P(card - 0.057, h + 0.071, 0.169),
    paleBrass,
    8,
  );
  if (shop === 0 && s < 0) {
    // Tapered leather tote, flap, brass buckle and a curved stitched handle.
    const hide = seed % 2 ? [0.52, 0.241, 0.111] : [0.152, 0.094, 0.072];
    lathe(
      x,
      h,
      0.105,
      [
        [0, 0.198, 0.078],
        [0.023, 0.214, 0.086],
        [0.276, 0.173, 0.054],
        [0.282, 0.152, 0.019],
      ],
      hide,
      12,
    );
    m.face(
      P(x - 0.139, h + 0.141, 0.194),
      P(x + 0.139, h + 0.141, 0.194),
      P(x + 0.145, h + 0.269, 0.16),
      P(x - 0.145, h + 0.269, 0.16),
      hide.map((c) => c * 1.24),
      11,
    );
    slab(
      x - 0.027,
      x + 0.027,
      h + 0.117,
      h + 0.163,
      0.175,
      0.201,
      champagne,
      11,
      true,
    );
    const point = (i, d) =>
      P(
        x + (0.103 + d) * Math.cos((i * Math.PI) / 12),
        h + 0.26 + (0.149 + d) * Math.sin((i * Math.PI) / 12),
        0.13,
      );
    for (let i = 0; i < 12; i++)
      m.face(
        point(i, 0.01),
        point(i + 1, 0.01),
        point(i + 1, -0.01),
        point(i, -0.01),
        hide,
        11,
      );
  } else if (shop === 0) {
    // A velvet neck form and the chain crossing it in a catenary.
    lathe(
      x,
      h,
      0.103,
      [
        [0, 0.086, 0.053],
        [0.059, 0.092, 0.061],
        [0.277, 0.201, 0.092],
        [0.325, 0.115, 0.063],
        [0.43, 0.071, 0.051],
        [0.443, 0.012, 0.012],
      ],
      [0.132, 0.074, 0.059],
      12,
    );
    const point = (i, d) =>
      P(x + 0.11 * i, h + 0.185 + 0.145 * i * i + d, 0.203 - 0.031 * i * i);
    for (let i = -8; i < 8; i++) {
      const a = i / 8,
        b = (i + 1) / 8;
      m.face(
        point(a, 0),
        point(b, 0),
        point(b, 0.011),
        point(a, 0.011),
        champagne,
        11,
      );
    }
    lathe(
      x,
      h,
      0.203,
      [
        [0.136, 0.006],
        [0.169, 0.024],
        [0.193, 0.008],
      ],
      ivory,
      8,
    );
    m.bulb(P(x, h + 0.163, 0.225), champagne, 0.084);
  } else {
    // Clock face and index markers on a brushed metal watch stand.
    slab(x - 0.086, x + 0.086, h, h + 0.343, 0.052, 0.116, edgeBlack, 6, true);
    const y = h + 0.199;
    const point = (j, r, d) =>
      P(
        x + Math.sin((j * Math.PI) / 6) * r,
        y + Math.cos((j * Math.PI) / 6) * r,
        d,
      );
    for (let j = 0; j < 12; j++) {
      m.face(
        point(j, 0.11, 0.143),
        point(j + 1, 0.11, 0.143),
        point(j + 1, 0.092, 0.153),
        point(j, 0.092, 0.153),
        champagne,
        11,
      );
      m.face(
        point(j, 0.093, 0.152),
        point(j + 1, 0.093, 0.152),
        point(j + 1, 0.003, 0.152),
        point(j, 0.003, 0.152),
        [0.066, 0.073, 0.075],
        11,
      );
      m.face(
        point(j - 0.052, 0.086, 0.155),
        point(j + 0.052, 0.086, 0.155),
        point(j + 0.052, 0.071, 0.155),
        point(j - 0.052, 0.071, 0.155),
        ivory,
        11,
      );
    }
    for (const j of [2, 10])
      m.face(
        point(j - 0.105, 0.068, 0.159),
        point(j + 0.105, 0.068, 0.159),
        P(x + 0.006, y - 0.004, 0.159),
        P(x - 0.006, y - 0.004, 0.159),
        champagne,
        11,
      );
  }
}

function frontage(m, P, slab, u, w, H, theme, seed, landmark, shop) {
  const center = u + w * 0.5,
    head = H * 0.785;
  const frame = theme === 3 ? faceStone : paleBrass;
  // Door closer, presence sensor, perimeter seals and stainless kick plates.
  const half = Math.min(w * 0.153, 1.28);
  slab(
    center - 0.183,
    center + 0.183,
    2.747,
    2.837,
    0.069,
    0.154,
    edgeBlack,
    6,
    true,
  );
  slab(
    center - 0.057,
    center + 0.057,
    2.761,
    2.814,
    0.154,
    0.166,
    [0.086, 0.137, 0.154],
    7,
  );
  slab(
    center + 0.091,
    center + 0.107,
    2.797,
    2.807,
    0.154,
    0.159,
    [0.1, 0.926, 0.37],
    11,
  );
  for (const s of [-1, 1]) {
    const x = center + s * half * 0.5;
    slab(
      x - half * 0.44,
      x + half * 0.44,
      0.142,
      0.203,
      0.011,
      0.062,
      frame,
      8,
      true,
    );
    slab(x - 0.142, x + 0.142, 1.083, 1.106, 0.021, 0.024, faceStone, 8);
    const margin = theme === 0 ? 0.251 : 0.183;
    const l = s < 0 ? u + margin : center + w * 0.18,
      r = s < 0 ? center - w * 0.18 : u + w - margin;
    const mid = (l + r) * 0.5;
    const jamb = s < 0 ? l : r;
    showcase(m, P, slab, l, r, head, theme, shop, seed, s);
    if (theme === 0) {
      // Deep jade reveals, rough-cut buff stone, warm linear uplighting.
      // The broad luminous panel sits behind the polished edge rather
      // than replacing the centre display, which retains its reflections.
      const green = [0.073, 0.333, 0.144],
        stone = [0.534, 0.468, 0.37];
      for (const side of [-1, 1]) {
        const post = mid + side * ((r - l) * 0.5 - 0.292);
        const p = (y, t) => P(post + side * (t - 0.02) * 0.093, y, t);
        m.face(
          p(0.575, 0.032),
          p(0.575, 0.659),
          p(head, 0.659),
          p(head, 0.032),
          green,
          6,
        );
        slab(
          post - 0.043,
          post + 0.043,
          0.579,
          head,
          0.026,
          0.059,
          [0.303, 0.712, 0.267],
          11,
        );
        const x = post + side * 0.311;
        for (let k = 0; k < 16; k++) {
          const y = 0.387 + ((head - 0.387) * k) / 16,
            top = y + (head - 0.387) / 16 - 0.009;
          const d = 0.678 + 0.021 * Math.sin(7 * k + post);
          const tone = stone.map((c) => c * (0.93 + 0.13 * Math.cos(k + post)));
          slab(x - 0.172, x + 0.172, y, top, 0.637, d, tone, 10, true);
        }
        slab(
          x - 0.077,
          x + 0.077,
          1.584,
          2.413,
          0.681,
          0.779,
          edgeBlack,
          8,
          true,
        );
        for (const y of [1.54, 2.41]) {
          slab(
            x - 0.061,
            x + 0.061,
            y,
            y + 0.044,
            0.7,
            0.78,
            amberLED,
            11,
            true,
          );
          m.bulb(P(x, y, 0.79), amberLED, 0.43);
        }
      }
      slab(l + 0.281, r - 0.281, 0.581, 0.672, 0.028, 0.591, green, 8, true);
      slab(
        l + 0.281,
        r - 0.281,
        0.673,
        0.697,
        0.449,
        0.471,
        [0.72, 0.964, 0.461],
        11,
      );
      for (let i = 0; i < 6; i++) {
        const x = mid + ((i - 2.5) * (r - l - 0.54)) / 6;
        m.bulb(P(x, 0.484, 0.886), [0.617, 0.991, 0.354], 0.266);
      }
    } else if (theme === 2 || theme === 4) {
      // Gathered velvet side curtains with a fitted brass tie. Only the
      // outer margin of a display is used, leaving the central sightline open.
      const breadth = Math.min(0.582, (r - l) * 0.197);
      const cloth = theme === 2 ? [0.475, 0.063, 0.073] : [0.59, 0.46, 0.316];
      const pleat = (k, a) => {
        const v = k / 16;
        const width = breadth * (a === 1 ? 0.39 : a === 0 ? 0.71 : 1);
        const d =
          0.082 +
          0.037 * Math.cos(k * Math.PI * 0.625) +
          0.016 * Math.sin(v * 4);
        return P(
          jamb - s * (0.099 + v * width),
          a === 0
            ? 0.335 + 0.034 * Math.cos(k * 1.34)
            : a === 1
              ? 1.397
              : head - 0.053,
          d,
        );
      };
      for (let k = 0; k < 16; k++) {
        const c = cloth.map((v) => v * (0.84 + 0.24 * Math.sin(1.963 * k)));
        for (let a = 0; a < 2; a++)
          m.face(
            pleat(k, a),
            pleat(k + 1, a),
            pleat(k + 1, a + 1),
            pleat(k, a + 1),
            c,
          );
      }
      const middle = jamb - s * (0.099 + breadth * 0.195);
      slab(
        middle - breadth * 0.22,
        middle + breadth * 0.22,
        1.373,
        1.425,
        0.091,
        0.163,
        paleBrass,
        8,
        true,
      );
    } else if (theme === 1) {
      // Low frosted stripes break up the reflection at the base of each pane.
      for (let k = 0; k < 7; k++) {
        const y = 0.371 + k * 0.079;
        slab(
          l + 0.102,
          r - 0.102,
          y,
          y + 0.046 - k * 0.005,
          0.029,
          0.029,
          [0.476, 0.432, 0.38],
          7,
        );
      }
    }
    if (theme !== 0 && theme !== 3) {
      const shade = theme === 2 ? [0.92, 0.536, 0.207] : [0.979, 0.9, 0.731];
      for (let k = -1; k <= 1; k++) {
        const x = mid + k * (r - l) * 0.26;
        slab(
          x - 0.077,
          x + 0.077,
          head - 0.096,
          head - 0.032,
          0,
          0.189,
          edgeBlack,
          8,
          true,
        );
        slab(
          x - 0.056,
          x + 0.056,
          head - 0.115,
          head - 0.096,
          0.079,
          0.175,
          shade,
          11,
        );
      }
    }
  }
  if (theme !== 0 && landmark !== 12 && seed % 7 === 2)
    clockSign(m, P, slab, u + 0.149, Math.min(3.35, head - 0.487));
}

// A thin double-sided projecting clock is legible in profile down the street.
function clockSign(m, P, slab, x, y) {
  slab(
    x - 0.114,
    x + 0.114,
    y - 0.27,
    y + 0.27,
    0.08,
    0.38,
    edgeBlack,
    8,
    true,
  );
  for (let d of [-0.178, 0.178])
    m.tube(P(x, y + d, 0.354), P(x, y + d, 0.835), 0.031, 0.031, castBronze, 7);
  const p = (a, r, t) => P(x + t, y + r * Math.cos(a), 1.053 + r * Math.sin(a));
  const N = 36,
    step = (2 * Math.PI) / N;
  for (let j = 0; j < N; j++) {
    const a = step * j,
      b = a + step;
    m.face(
      p(a, 0.371, -0.078),
      p(b, 0.371, -0.078),
      p(b, 0.371, 0.078),
      p(a, 0.371, 0.078),
      edgeBlack,
      8,
    );
    for (let s of [-1, 1]) {
      const part = (r, R, d, D, c, mat) =>
        m.face(
          p(a, r, d * s),
          p(b, r, d * s),
          p(b, R, D * s),
          p(a, R, D * s),
          c,
          mat,
        );
      part(0.371, 0.344, 0.078, 0.101, paleBrass, 8);
      part(0.344, 0.318, 0.101, 0.084, edgeBlack, 8);
      part(0.318, 0.003, 0.084, 0.084, [0.928, 0.809, 0.612], 11);
      if (j % 3 === 0)
        m.face(
          p(a - 0.035, 0.259, s * 0.091),
          p(a + 0.035, 0.259, s * 0.091),
          p(a + 0.035, 0.298, s * 0.091),
          p(a - 0.035, 0.298, s * 0.091),
          edgeBlack,
        );
    }
  }
  for (let s of [-1, 1]) {
    for (let [angle, length] of [
      [-1.94, 0.156],
      [2.11, 0.231],
    ])
      m.tube(
        p(angle + Math.PI, 0.041, s * 0.092),
        p(angle, length, s * 0.092),
        0.016,
        0.009,
        edgeBlack,
        6,
      );
  }
}

function wallSurfaces(m, P) {
  return (u, v, y, k, p, q, color, material = 10, edges = false) => {
    const A = P(u, y, q),
      B = P(v, y, q),
      C = P(v, k, q),
      D = P(u, k, q);
    m.face(A, B, C, D, color, material, v - u, k - y);
    if (p === q) return;
    if (edges || k - y > v - u) {
      m.face(P(u, y, p), A, D, P(u, k, p), color, material);
      m.face(B, P(v, y, p), P(v, k, p), C, color, material);
    }
    if (edges || k - y <= v - u) {
      m.face(A, P(u, y, p), P(v, y, p), B, color, material);
      m.face(D, C, P(v, k, p), P(u, k, p), color, material);
    }
  };
}

// Sloping pale piers and narrow ribbons of red canvas on the lower floors.
// Align pier spacing to each OSM polygon edge so the canopy frames meet it.
function hotelFront(m, near, P, slab, trim, L, H, h, units) {
  const pearl = [0.585, 0.587, 0.593],
    shadow = [0.279, 0.303, 0.349],
    glass = [0.045, 0.057, 0.089];
  const bays = units * 2,
    w = L / bays;
  const depth = (y) => 1.41 - 0.087 * y;
  for (let i = 0; i <= bays; i++) {
    const x = i * w,
      W = 0.451;
    const pier = (d, y, a = 0) => P(x + d, y, depth(y) + a);
    for (const [l, r, color, p, q] of [
      [-W, 0.0, pearl, -0.045, 0.0],
      [0.0, W, pearl, 0, -0.045],
    ]) {
      m.face(
        pier(l, 0, p),
        pier(r, 0, q),
        pier(r, 12.11, q),
        pier(l, 12.11, p),
        color,
        10,
      );
    }
    for (const dir of [-1, 1]) {
      const e = dir * W;
      m.face(
        pier(e, 0, -0.045),
        P(x + e, 0, 0.114),
        P(x + e, 12.11, 0.114),
        pier(e, 12.11, -0.045),
        shadow,
        10,
      );
      m.face(
        pier(e, 0, -0.045),
        pier(e * 0.89, 0, -0.027),
        pier(e * 0.89, 12.11, -0.027),
        pier(e, 12.11, -0.045),
        [0.699, 0.661, 0.608],
        10,
      );
      for (let k = 1; k < 8; k++) {
        const e = dir * k * 0.049;
        near.face(
          pier(e, 0, 0.003 - 0.1 * Math.abs(e)),
          pier(e + 0.005, 0, 0.003 - 0.1 * Math.abs(e)),
          pier(e + 0.005, 12.11, 0.003 - 0.1 * Math.abs(e)),
          pier(e, 12.11, 0.003 - 0.1 * Math.abs(e)),
          shadow,
          10,
        );
      }
    }
    for (let k = 1; k < 12; k++) {
      const y = k * 0.906;
      for (const dir of [-1, 1])
        near.face(
          pier(0, y, 0.005),
          pier(W * dir, y, -0.04),
          pier(W * dir, y + 0.009, -0.04),
          pier(0, y + 0.009, 0.005),
          shadow,
          10,
        );
    }
    trim(x - 0.33, x + 0.33, 0.031, 0.111, 1.42, 1.449, glass, 8, true);
    trim(
      x - 0.274,
      x + 0.274,
      0.065,
      0.097,
      1.448,
      1.457,
      [0.966, 0.83, 0.57],
      11,
    );
    if (i === bays) continue;
    const l = x + W,
      r = x + w - W;
    // The hotel side facing the avenue has a repeating run of shallow windows.
    for (let j = 0; j < 5; j++) {
      const y = 6.69 + 4.65 * j,
        z = j === 0 ? 0.628 : 0.406;
      const ledge = [0.398, 0.418, 0.446];
      slab(l - 0.08, r + 0.08, y - 0.67, y - 0.017, 0.115, z, pearl, 10, true);
      slab(l, r, y + 1.981, y + 4.019, 0.117, z - 0.067, pearl, 10, true);
      trim(l, r, y - 0.058, y + 0.005, z - 0.035, z + 0.109, ledge, 8, true);
      for (let k = 1; k < 5; k++) {
        const u = l + (r - l) * k * 0.2;
        trim(u - 0.018, u + 0.018, y, y + 1.922, 0.132, 0.24, shadow, 8);
        trim(
          u - 0.008,
          u + 0.008,
          y + 2.05,
          y + 3.947,
          z - 0.061,
          z - 0.061,
          ledge,
        );
      }
      if (!i) {
        const u = L - 0.28;
        trim(u - 0.043, u + 0.043, y + 0.106, y + 1.83, 0.19, 0.469, shadow, 8);
      }
    }
    if ((L >= 16 && L < 22) || (L >= 22 && i % 3 === 0)) {
      const claret = [0.621, 0.065, 0.106];
      // Canvas aprons, pale piping, gold monogram in the centre.
      m.face(
        P(l, 8.588, 0.33),
        P(r, 8.588, 0.33),
        P(r, 7.964, 0.883),
        P(l, 7.964, 0.883),
        claret,
        10,
      );
      slab(l, r, 7.746, 7.964, 0.812, 0.883, claret, 10, true);
      trim(l, r, 7.746, 7.768, 0.881, 0.889, [0.763, 0.526, 0.284], 8);
      for (let j = -1; j <= 1; j++) {
        const q = (l + r) * 0.5 + j * 0.086;
        near.face(
          P(q - 0.037, 7.852, 0.899),
          P(q, 7.805, 0.899),
          P(q + 0.037, 7.852, 0.899),
          P(q, 7.899, 0.899),
          [0.92, 0.84, 0.735],
          11,
        );
      }
    }
  }
  // Thin veins in the pale stone around the high row of bedroom windows.
  for (let y = 35.68; y < h - 0.3; y += 3.3)
    trim(0, L, y, y + 0.033, 0.009, 0.009, shadow);
  if (L <= 22) return;
  const center = L * 0.5,
    b = H - 0.56;
  // Brushed brass headboard carried by the real canopy rather than on the wall.
  const left = center - 9.68,
    right = center + 9.68;
  slab(
    left,
    right,
    b - 0.066,
    b + 0.495,
    5.61,
    5.694,
    [0.422, 0.271, 0.117],
    8,
    true,
  );
  trim(left, right, b - 0.068, b - 0.048, 5.69, 5.718, paleBrass, 8);
  trim(left, right, b + 0.46, b + 0.482, 5.69, 5.718, paleBrass, 8);
  for (let j = -4; j <= 4; j++) {
    const x = center + j * 1.929;
    trim(x - 0.006, x + 0.006, b - 0.035, b + 0.45, 5.692, 5.698, edgeBlack);
  }
  lettering(m, P, slab, "HOTEL NIKKO", center, b + 0.016, 0.385, 5.695, true);
  // The glass vestibule spans two bays beneath the canopy. Keep the pilaster
  // on the lintel, behind the sliding panels below it. The lobby uses atlas
  // entry 3 without the shop fascia. Break up the reflected view with seals.
  const l = center - 4.88,
    r = center + 4.88;
  m.face(
    P(l, 0.063, 1.526),
    P(r, 0.063, 1.526),
    P(r, 3.832, 1.526),
    P(l, 3.832, 1.526),
    [63.25 / 1024, 0.068, 0.087],
    1,
    10.835,
    3.781,
    0.165,
    0.192,
  );
  const brass = [0.391, 0.27, 0.151],
    black = [0.073, 0.064, 0.083];
  slab(l, r, 0, 0.062, 0, 1.829, brass, 8, true);
  slab(l, r, 3.832, b - 0.151, 0.322, 1.627, black, 8, true);
  slab(l, r, 3.828, 3.944, 1.628, 1.719, brass, 8);
  slab(l, r, 3.777, 3.817, 1.519, 1.724, [1, 0.782, 0.49], 11);
  slab(l, r, 3.119, 3.171, 1.501, 1.622, brass, 8, true);
  for (let d of [-4.875, -3.522, -1.642, 0, 1.642, 3.522, 4.875]) {
    const x = center + d;
    const wide = Math.abs(d) > 4;
    const v = wide ? 0.126 : 0.037;
    slab(
      x - v,
      x + v,
      0.062,
      wide ? b - 0.128 : 3.817,
      0.025,
      1.602,
      black,
      8,
      true,
    );
    trim(
      x - v * 0.62,
      x + v * 0.62,
      0.065,
      3.811,
      1.605,
      1.626,
      brass,
      8,
      true,
    );
  }
  trim(
    center - 0.229,
    center + 0.229,
    3.072,
    3.241,
    1.623,
    1.694,
    edgeBlack,
    7,
    true,
  );
  // Mat, copper nosing, presence sensor and etched safety strip.
  m.face(
    P(center - 2.112, 0.024, 1.841),
    P(center + 2.112, 0.024, 1.841),
    P(center + 2.112, 0.024, 4.582),
    P(center - 2.112, 0.024, 4.582),
    black,
    10,
  );
  for (let s of [-1, 1]) {
    const u = center + s * 2.086;
    trim(u - 0.022, u + 0.022, 0.022, 0.028, 1.837, 4.59, brass, 8, true);

    for (let j = 0; j < 20; j++) {
      const x = center + s * (0.17 + j * 0.23);
      trim(
        x - 0.05,
        x + 0.05,
        1.275,
        1.297,
        1.546,
        1.546,
        [0.694, 0.676, 0.614],
        7,
      );
    }
    const post = center + s * 3.082;
    for (let k = 0; k < 2; k++) {
      const d = 2.438 + 1.221 * k;
      near.tube(
        P(post, 0.004, d),
        P(post, 0.041, d),
        0.137,
        0.128,
        edgeBlack,
        12,
      );
      near.tube(P(post, 0.041, d), P(post, 0.061, d), 0.128, 0.026, brass, 12);
      near.tube(
        P(post, 0.061, d),
        P(post, 0.817, d),
        0.027,
        0.027,
        paleBrass,
        10,
      );
      near.tube(P(post, 0.817, d), P(post, 0.919, d), 0.04, 0.04, brass, 10);
      near.tube(
        P(post, 0.919, d),
        P(post, 0.967, d),
        0.043,
        0.002,
        paleBrass,
        10,
      );
      for (let i = 0; i < 3; i++) {
        const h = 0.855 + 0.026 * i;
        near.tube(
          P(post, h, d),
          P(post, h + 0.007, d),
          0.041,
          0.041,
          edgeBlack,
          9,
        );
      }
    }
    const rail = (q) =>
      P(post, 0.859 - 0.172 * Math.sin(q * Math.PI), 2.439 + q * 1.221);
    for (let j = 0; j < 12; j++)
      near.tube(
        rail(j / 12),
        rail((j + 1) / 12),
        0.018,
        0.018,
        [0.275, 0.018, 0.021],
        7,
      );
  }

  // Parallel glass strips and bronze beams match the outer line of the roof.
  for (let j = -3; j <= 3; j++) {
    const x = center + j * 0.829;
    trim(
      x - 0.408,
      x + 0.408,
      b - 0.179,
      b - 0.156,
      1.342,
      5.467,
      [0.694, 0.613, 0.479],
      11,
    );
    trim(
      x - 0.424,
      x - 0.389,
      b - 0.217,
      b - 0.137,
      1.355,
      5.47,
      castBronze,
      8,
    );
  }
  for (let j = 0; j < 4; j++) {
    const d = 1.317 + 1.364 * j;
    trim(
      center - 2.923,
      center + 2.923,
      b - 0.241,
      b - 0.17,
      d,
      d + 0.104,
      castBronze,
      8,
      true,
    );
  }
}

// The upper lintel of the period department store. Five radiating fillets
// per arch sit proud of the warm stone. The open areas retain their glazing.
function fanlights(m, P, slab, L, H) {
  const bays = Math.max(1, Math.round(L / 4.45)),
    width = L / bays,
    foot = H - 0.134;
  for (let k = 0; k < bays; k++) {
    const x = (k + 0.5) * width;
    const ox = width * 0.365,
      oy = 1.063;
    slab(
      x - ox - 0.11,
      x + ox + 0.11,
      foot - 0.054,
      foot + 1.085,
      0.393,
      0.742,
      [0.057, 0.045, 0.04],
      10,
    );
    const p = (a, r, t) =>
      P(x + ox * r * Math.sin(a), foot + oy * r * Math.cos(a), t);
    for (let i = 0; i < 16; i++) {
      const a = ((i - 8) * Math.PI) / 16,
        b = a + Math.PI / 16;
      m.face(
        p(a, 0.434, 0.746),
        p(a, 0.948, 0.746),
        p(b, 0.948, 0.746),
        p(b, 0.434, 0.746),
        [0.758, 0.474, 0.231],
        11,
      );
      for (const r of [0.333, 0.93]) {
        m.face(
          p(a, r, 0.811),
          p(a, r + 0.075, 0.811),
          p(b, r + 0.075, 0.811),
          p(b, r, 0.811),
          paleBrass,
          8,
        );
        m.face(
          p(a, r, 0.751),
          p(a, r, 0.811),
          p(b, r, 0.811),
          p(b, r, 0.751),
          castBronze,
          8,
        );
      }
    }
    for (let j = -4; j <= 4; j++) {
      const a = (j * Math.PI) / 10;
      m.face(
        p(a - 0.057, 0.379, 0.806),
        p(a - 0.022, 0.963, 0.806),
        p(a + 0.022, 0.963, 0.806),
        p(a + 0.057, 0.379, 0.806),
        castBronze,
        8,
      );
    }
    slab(
      x - ox - 0.147,
      x + ox + 0.147,
      foot - 0.077,
      foot + 0.052,
      0.748,
      0.86,
      paleBrass,
      8,
    );
    for (let s of [-1, 1]) {
      const X = x + s * (ox + 0.072);
      slab(
        X - 0.067,
        X + 0.067,
        foot + 0.061,
        foot + 1.013,
        0.742,
        0.817,
        warmStone,
        10,
      );
    }
  }
}

// Door hardware, inset runner and a freestanding lit shop guide. Keep the
// projection within the existing plinth and away from the pedestrian line.
function entryDetails(m, P, slab, u, width, H, theme, seed, landmark) {
  const x = u + width * 0.5,
    half = Math.min(1.28, width * 0.153),
    top = theme === 0 ? 0.131 : 0.046;
  const satin = [0.219, 0.183, 0.147],
    black = [0.018, 0.022, 0.033],
    pad = theme === 0 ? 1.091 : 0.383;
  for (let j = 0; j < 7; j++) {
    const l = x - half + 0.093 + (j * (half - 0.093) * 2) / 7;
    const r = l + ((half - 0.093) * 2) / 7 - 0.012;
    m.face(
      P(l, top + 0.004, 0.093),
      P(r, top + 0.004, 0.093),
      P(r, top + 0.004, pad),
      P(l, top + 0.004, pad),
      [0.088, 0.068, 0.07],
      10,
    );
  }
  for (let s of [-1, 1]) {
    const edge = x + s * (half - 0.078);
    for (const y of [0.253, 2.303]) {
      slab(
        edge - 0.033,
        edge + 0.033,
        y,
        y + 0.109,
        0.032,
        0.123,
        satin,
        8,
        true,
      );
      slab(
        edge - 0.014,
        edge + 0.014,
        y + 0.016,
        y + 0.096,
        0.12,
        0.129,
        black,
        8,
      );
    }
    const l = s > 0 ? x + 0.04 : edge + 0.021,
      r = s > 0 ? edge - 0.021 : x - 0.04;
    // Individual safety decals on glass, seen at the viewer's eye level.
    for (let j = 0; j < 7; j++) {
      const a = l + ((j + 0.5) * (r - l)) / 7;
      m.face(
        P(a - 0.026, 1.356, 0.072),
        P(a, 1.33, 0.072),
        P(a + 0.026, 1.356, 0.072),
        P(a, 1.382, 0.072),
        [0.567, 0.55, 0.525],
        7,
      );
    }
  }
  if (theme === 0 || width < 8 || seed % 4 !== 1 || landmark === 12) return;
  const c = x + half - 0.23;
  slab(c - 0.162, c + 0.162, 0.645, 1.052, 0.148, 0.194, satin, 8, true);
  slab(
    c - 0.143,
    c + 0.143,
    0.676,
    1.03,
    0.194,
    0.199,
    [0.773, 0.718, 0.608],
    11,
  );
  for (let j = 0; j < 6; j++) {
    const y = 0.751 + 0.035 * j;
    slab(
      c - 0.094,
      c + 0.03 + ((seed + j) % 4) * 0.019,
      y,
      y + 0.006,
      0.202,
      0.202,
      edgeBlack,
    );
  }
  slab(c - 0.1, c + 0.1, 0.999, 1.011, 0.205, 0.205, castBronze);
  m.tube(P(c, 0.049, 0.184), P(c, 0.646, 0.184), 0.017, 0.017, satin, 8);
  m.tube(P(c, 0.049, 0.184), P(c, 0.067, 0.184), 0.116, 0.064, edgeBlack, 10);
}

// Local coordinates along a wall (u), above ground (h), and out toward the street (t).
// The last mesh is the pavement batch, culled independently of the skyline.
export function facade(m, a, b, x, z, h, c, axis, landmark = 1, near = m) {
  const L = Math.hypot(x - a, z - b),
    sign = axis((z + b) * 0.5) > (x + a) * 0.5 ? 1 : -1;
  if (L < 2.35 || Math.abs(x - axis(z)) > 44 || Math.abs(a - axis(b)) > 44)
    return;
  const reversed = (z - b) * sign > 0;
  if (reversed) {
    [x, a] = [a, x];
    [z, b] = [b, z];
  }
  const du = (x - a) / L,
    dv = (z - b) / L;
  const P = (u, y, t) => [a + du * u - dv * t, y, b + dv * u + du * t];
  const seed = Math.floor(c[0] * 1024),
    floor = landmark > 1 ? 5.47 : 4.7 + (seed % 3) * 0.55;
  const mat = seed % 5,
    brass = [0.37, 0.25, 0.145],
    steel = [0.16, 0.175, 0.204],
    bronze = [0.15, 0.105, 0.093],
    stone = [0.34, 0.296, 0.25];
  const casing = [steel, bronze, stone, steel, brass][mat];
  const gold = [0.98, 0.76, 0.45],
    cold = [0.61, 0.73, 0.9],
    lamp = seed % 4 === 0 ? cold : gold;
  const slab = wallSurfaces(m, P),
    trim = wallSurfaces(near, P);
  // Ground floor columns, stone skirting and polished brass mullions.
  const units = Math.max(1, Math.round(L / 11)),
    retail =
      L >= 6 &&
      Math.abs(dv) > 0.84 &&
      Math.abs(axis((z + b) * 0.5) - (x + a) * 0.5) < 31,
    n = retail ? units : Math.max(1, Math.round(L / 5.6)),
    span = L / n;
  for (let j = 0; j <= n; j++) {
    const u = j * span,
      w = j % 2 === 0 ? 0.135 : 0.054;
    slab(u - w, u + w, 0, floor, 0, 0.185, casing, 10);
    slab(u - w * 0.7, u + w * 0.7, 0.08, floor - 0.13, 0.185, 0.205, casing, 8);
    if (j % 2 === 0) {
      slab(u - 0.184, u + 0.184, 0.07, 0.46, 0.15, 0.245, steel, 10, true);
      slab(u - 0.07, u + 0.07, 0.48, floor - 0.27, 0.21, 0.25, brass, 8);
      if (!retail && j !== n && span > 3.5) {
        const r = u + span * 0.52;
        slab(r - 0.068, r + 0.068, 0.1, floor * 0.79, 0.01, 0.071, steel, 8);
        slab(r - 0.052, r - 0.028, 0.85, 1.36, 0.075, 0.132, brass, 8, true);
        slab(r + 0.028, r + 0.052, 0.85, 1.36, 0.075, 0.132, brass, 8, true);
      }
    }
    if (j !== n && span > 3.2) {
      const pos = u + span / 2;
      if (mat !== 2) m.bulb(P(pos, floor - 0.135, 0.64), lamp, 0.26);
      if (retail) {
        const streetZ = b + pos * dv;
        const theme =
          sign > 0 && streetZ > 2855 && streetZ < 2884
            ? 0
            : landmark === 12
              ? 2
              : 1 + ((seed + j) % 4);
        boutique(
          m,
          P,
          slab,
          u,
          u + span,
          floor,
          seed * 831 + j * 19 + Math.round(streetZ),
          landmark,
          theme,
          near,
        );
        entryDetails(near, P, trim, u, span, floor, theme, seed + j, landmark);
        const shop = (seed + (reversed ? n - 1 - j : j) * 5) % 6;
        frontage(
          near,
          P,
          trim,
          u,
          span,
          floor,
          theme,
          seed + 17 * j,
          landmark,
          shop,
        );
      }
    }
  }
  // Polygon winding varies between footprints. Preserve the wall shader's
  // original U direction when positioning mullions and individual blinds.
  const bay = ((1.65 + (seed % 4) * 0.23) * L) / (units * 11);
  if (retail)
    windows(near, P, trim, L, floor, h, landmark, seed, bay, reversed);
  if (!retail) slab(0, L, 0.013, 0.23, 0.006, 0.112, steel, 10);
  slab(0, L, floor * 0.79, floor * 0.79 + 0.055, 0.0, 0.186, steel, 8);
  slab(0, L, floor - 0.11, floor + 0.2, 0, 0.69, casing, 10, true);
  slab(0, L, floor - 0.105, floor - 0.069, 0.69, 0.702, lamp, 11);
  slab(0, L, floor + 0.197, floor + 0.246, 0.68, 0.706, brass, 8);
  if (retail && L > 10 && h >= 9) {
    if (L > 14 && (landmark === 1 || L > 22))
      rooftop(m, P, slab, L, h, seed, casing);
    if (landmark === 15) {
      lettering(m, P, slab, "PARCO", L * 0.8, 7.18, 2.17, 0.57);
      entrance(m, P, slab, L * 0.8, 16, 3.75, floor, false);
      entrance(m, P, slab, L * 0.2, 14, 3.75, floor, false);
      // Deep corner portals clad in brushed aluminium, inset light strips.
      for (const u of [1.2, L - 1.2]) {
        slab(u - 1, u + 1, 5.73, 25.3, 0.12, 0.65, steel, 8, true);
        for (let i = -3; i <= 3; i++) {
          const x = u + i * 0.267;
          slab(x - 0.052, x + 0.052, 5.77, 25.22, 0.65, 0.85, steel, 8, true);
          slab(
            x - 0.032,
            x + 0.032,
            5.79,
            25.2,
            0.85,
            0.86,
            i % 2 ? cold : gold,
            11,
          );
        }
      }
      for (let j = 1; j < 8; j++) {
        let u = (L * j) / 8;
        slab(u - 0.094, u + 0.094, 6.25, 20.88, 0.12, 0.49, steel, 8, true);
        m.bulb(P(u, 6.32, 0.59), cold, 0.37);
      }
    }
    if (landmark === 13) hotelFront(m, near, P, slab, trim, L, floor, h, units);
    if (landmark === 12) fanlights(near, P, trim, L, floor);
    if (landmark === 13 && L > 22) {
      entrance(m, P, slab, L * 0.5, 19.36, 5.64, floor, true);
      hotelCoffers(near, P, trim, L * 0.5, 19.36, 5.64, floor);
    }
    if (landmark === 12 && L < 36)
      lettering(m, P, slab, "DAIMARU", L * 0.5, 9.52, 1.58, 0.66);
    if (landmark === 14)
      lettering(m, P, slab, "MARUI", L * 0.5, 7.21, 1.82, 0.52);
    if (landmark === 1 && seed % 4 === 1 && L > 13)
      entrance(
        m,
        P,
        slab,
        L * 0.5,
        Math.min(12, L * 0.73),
        3.06,
        floor,
        mat !== 3,
      );
    // Two representative west-side boutiques in the Shinsaibashi district.
    // The screen placement is interpretive and carries no real tenant name.
    if (
      landmark === 1 &&
      sign > 0 &&
      h > floor + 7.5 &&
      L > 18 &&
      [2711, 3048].some((z0) => Math.abs((z + b) * 0.5 - z0) < 4)
    ) {
      foldedScreen(m, P, slab, trim, L, floor);
    }
    if (landmark === 1 && seed % 3 !== 0) {
      // Corner pilasters have a narrow lit reveal on the return, visible
      // at the grazing angles of an approaching driver.
      const top = Math.min(h - 0.3, floor + 3.55 * (2 + (seed % 6)));
      for (let u of [0.59, L - 0.59]) {
        slab(
          u - 0.36,
          u + 0.36,
          floor + 0.26,
          top,
          0.05,
          0.61,
          casing,
          10,
          true,
        );
        for (let i of [-1, 1]) {
          const x = u + i * 0.34;
          slab(
            x - 0.041,
            x + 0.041,
            floor + 0.31,
            top - 0.08,
            0.57,
            0.69,
            steel,
            8,
          );
          slab(
            x - 0.022,
            x + 0.022,
            floor + 0.37,
            top - 0.15,
            0.69,
            0.725,
            lamp,
            11,
          );
        }
        for (let y = floor + 3.55; y < top - 0.2; y += 3.55)
          slab(u - 0.39, u + 0.39, y, y + 0.15, 0.4, 0.74, casing, 8, true);
      }
    }
  }
  if (landmark === 12) {
    // Daimaru: stepped piers, a warm stone base and ornamental diamond grilles.
    for (let u = 0; u < L; u += 4.45) {
      slab(u - 0.41, u + 0.41, 0, 29.8, 0, 0.34, stone, 10);
      slab(u - 0.27, u + 0.27, 0.48, 29.2, 0.29, 0.49, stone, 10);
      for (let r = 0; r < 4; r++)
        slab(
          u - 0.5 - r * 0.06,
          u + 0.5 + r * 0.06,
          27 + r * 0.39,
          27.35 + r * 0.39,
          0.22,
          0.57 + r * 0.05,
          stone,
          10,
          true,
        );
      for (let n = 0; n < 3; n++) {
        const mid = u + 1.1 + n * 1.12;
        if (mid + 0.51 > L) continue;
        for (let t of [-1, 1]) {
          m.tube(
            P(mid - 0.49, 6.8 + t * 0.89, 0.31),
            P(mid + 0.49, 6.8 - t * 0.89, 0.31),
            0.059,
            0.059,
            stone,
            5,
          );
        }
      }
      m.bulb(P(u, 8.5, 0.62), gold, 0.58);
    }
    for (let y of [8.1, 28.8, 31.1])
      slab(0, L, y, y + 0.44, 0.0, 0.6, stone, 10, true);
    for (let y = 32; y < h; y += 0.94)
      slab(0, L, y, y + 0.085, 0, 0.2, steel, 8);
    return;
  }
  if (landmark === 14) {
    for (let y = 5.6; y < h; y += 4.45)
      slab(0, L, y, y + 0.128, 0.0, 0.21, brass, 8);
    for (let u = 0; u < L; u += 0.35)
      slab(u, u + 0.061, floor + 0.23, h, 0, 0.2, bronze, 10);
    return;
  }
  if (landmark === 15) {
    for (let y = 6; y < h; y += 4.95) {
      slab(0, L, y, y + 0.23, 0.0, 0.42, steel, 8);
      slab(0, L, y - 0.09, y - 0.03, 0.33, 0.36, [0.81, 0.756, 0.635], 11);
    }
    for (let u = 0; u < L; u += 2.9)
      slab(u, u + 0.064, floor + 0.22, h, 0.0, 0.089, steel, 10);
    return;
  }
  if (landmark === 13) {
    for (let y = 5.9; y < 36; y += 4.65)
      slab(0, L, y, y + 0.3, 0, 0.31, stone, 10);
    for (let u = 0; u < L; u += 2.4)
      slab(u, u + 0.14, 5.75, h, 0, 0.102, stone, 10);
    return;
  }
  // Bay-specific fenestration: ribs, floor bands, horizontal and vertical sun shades.
  const height = Math.min(h, 54);
  for (let y = floor, i = 0; y < height - 0.68; y += 3.55, i++) {
    const d = mat === 3 ? 0.39 : 0.13;
    slab(0, L, y + 0.15, y + 0.245, 0, d, casing, 10);
    if (mat === 2 || mat === 4)
      slab(0, L, y + 0.41, y + 0.46, 0, 0.17, steel, 8);
    if (i === 1 && mat === 1)
      slab(0, L, y + 0.29, y + 0.347, 0.14, 0.17, lamp, 11);
  }
  for (let pos = 0; pos < L; pos += bay) {
    const u = reversed ? L - pos : pos;
    const d = mat === 1 || mat === 2 ? 0.31 : 0.102;
    slab(u - 0.028, u + 0.038, floor + 0.23, h, 0.0, d, casing, 10);
    if (mat === 1 || mat === 2)
      slab(u - 0.025, u + 0.036, floor + 0.24, h, d, d + 0.014, brass, 8);
  }
  slab(0, L, h - 0.25, h + 0.27, -0.03, 0.32, casing, 10, true);
  if (L > 20 && h > 50)
    m.bulb(P(0.15, h + 0.39, 0.15), [1, 0.025, 0.016], 0.47, 6);
}
// Quadrants of a cast iron tree surround. The radial drain slots leave the
// central planting bed open, allowing the flared roots to extend above it.
function treeWell(m, x, z) {
  function point(a, r, y) {
    return [x + r * Math.cos(a), y, z + r * Math.sin(a)];
  }
  const frame = [0.153, 0.134, 0.123],
    inner = [0.09, 0.084, 0.079],
    black = [0.028, 0.024, 0.031];
  const n = 32;
  for (let i = 0; i < n; i++) {
    const a = i * ((Math.PI * 2) / n),
      b = (i + 1) * ((Math.PI * 2) / n);
    const A = 0.728 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const B = 0.728 / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)));
    m.face(
      point(a, 0.435, 0.006),
      point(a, A, 0.006),
      point(b, B, 0.006),
      point(b, 0.435, 0.006),
      black,
    );
    m.face(
      point(a, 0.423, 0.014),
      point(a, 0.455, 0.019),
      point(b, 0.455, 0.019),
      point(b, 0.423, 0.014),
      frame,
      8,
    );
    m.face(
      point(a + 0.019, 0.464, 0.014),
      point(a + 0.019, A - 0.049, 0.014),
      point(b - 0.019, B - 0.049, 0.014),
      point(b - 0.019, 0.464, 0.014),
      inner,
      10,
    );
    m.face(
      point(a, A - 0.044, 0.02),
      point(a, A, 0.017),
      point(b, B, 0.017),
      point(b, B - 0.044, 0.02),
      frame,
      8,
    );
  }
}

// The one-way carriageway bends with the route. Locate each marking by
// its centre so crossing a cell boundary neither clips nor duplicates it.
function roadPaint(m, start, axis, distance) {
  const paint = [0.56, 0.548, 0.55],
    casing = [0.13, 0.122, 0.14],
    lens = [0.76, 0.724, 0.6];
  const intersection = (k) => {
    const d = distance(k);
    return d <= 0.5 && d < distance(k - 1) && d <= distance(k + 1);
  };
  for (let z = start; z < start + 80; z++) {
    if (distance(z) < 9) continue;
    const p = (x, s, y = 0.009) => [axis(z + s) + x, y, z + s];
    if (intersection(z + 11)) {
      for (let x of [-7.41, 0])
        m.face(
          p(x, -0.21),
          p(x, 0.21),
          p(x + 7.41, 0.21),
          p(x + 7.41, -0.21),
          paint,
          10,
        );
    }
    // A second row only fits on long blocks free of intervening junctions.
    if (
      distance(z) > 13 &&
      (intersection(z + 17) || (intersection(z + 56) && distance(z + 28) > 27))
    ) {
      for (let x of [-5.4, -1.8, 1.8, 5.4]) {
        m.face(
          p(x - 0.09, -2.4),
          p(x - 0.09, 1.49),
          p(x + 0.09, 1.49),
          p(x + 0.09, -2.4),
          paint,
          10,
        );
        for (let s of [-1, 1]) {
          m.face(
            p(x, 1.49),
            p(x, 2.39),
            p(x + s * 0.64, 0.44),
            p(x + s * 0.43, 0.44),
            paint,
            10,
          );
        }
      }
    }
    if ((z - 3) % 11 === 0 && distance(z) > 12) {
      for (let x of [-3.6, 0, 3.6]) {
        // Flush cast-in studs at the gaps between lane stripes.
        const A = p(x - 0.048, 0.03, 0.024),
          B = p(x + 0.048, 0.03, 0.024);
        const C = p(x + 0.048, -0.03, 0.024),
          D = p(x - 0.048, -0.03, 0.024);
        m.face(D, A, B, C, casing, 8);
        m.face(p(x - 0.062, -0.08), D, C, p(x + 0.062, -0.08), lens, 11);
        m.face(p(x - 0.062, 0.08), A, B, p(x + 0.062, 0.08), casing, 8);
      }
    }
  }
}

// Separate bevelled curb stones; dropped curbs at crossings.
// A recessed drainage run at the carriageway edge. Transverse irons sit
// above the three longitudinal ties, inside the perimeter of each frame.
function kerbside(m, A, strip, z, side) {
  const iron = [0.112, 0.122, 0.127],
    steel = [0.274, 0.268, 0.264],
    shadow = [0.027, 0.026, 0.033];
  for (const edge of [7.94, 13.07]) {
    // Close the exposed ends of the chamfered stones at the mortar joint.
    for (let t of [0.008, 0.992]) {
      m.face(
        A(edge, 0, t),
        A(edge + 0.25, 0, t),
        A(edge + 0.25, 0.101, t),
        A(edge, 0.102, t),
        iron,
        10,
      );
      m.face(
        A(edge, 0.102, t),
        A(edge + 0.25, 0.101, t),
        A(edge + 0.225, 0.125, t),
        A(edge + 0.024, 0.125, t),
        [0.207, 0.198, 0.209],
        10,
      );
    }
  }
  strip(13.028, 13.067, 0.004, 0.012, [0.228, 0.231, 0.241], 0, 1);
  strip(13.325, 13.357, 0.011, 0.002, iron, 0, 1);
  // Typical inset drain and slotted cover. Stagger the runs across the street.
  if ((z + (side > 0 ? 2 : 0)) % 5 === 0) {
    strip(12.67, 13.025, 0.006, 0.006, shadow, 0.112, 0.808);
    strip(12.67, 12.685, 0.009, 0.016, steel, 0.11, 0.81, 8);
    strip(13.01, 13.025, 0.016, 0.009, steel, 0.11, 0.81, 8);
    for (let t of [0.11, 0.789])
      strip(12.685, 13.01, 0.016, 0.016, steel, t, t + 0.021, 8);
    for (let x of [12.746, 12.844, 12.929])
      strip(x, x + 0.009, 0.011, 0.011, iron, 0.132, 0.787, 8);
    for (let i = 0; i < 12; i++) {
      const t = 0.141 + 0.054 * i;
      strip(12.685, 13.01, 0.017, 0.017, steel, t, t + 0.022, 8);
      m.face(
        A(12.685, 0.017, t),
        A(13.01, 0.017, t),
        A(13.01, 0.006, t - 0.003),
        A(12.685, 0.006, t - 0.003),
        iron,
        10,
      );
      m.face(
        A(12.685, 0.017, t + 0.022),
        A(13.01, 0.017, t + 0.022),
        A(13.01, 0.006, t + 0.025),
        A(12.685, 0.006, t + 0.025),
        iron,
        10,
      );
    }
    m.face(
      A(13.067, 0.029, 0.122),
      A(13.067, 0.032, 0.791),
      A(13.067, 0.084, 0.791),
      A(13.067, 0.084, 0.122),
      shadow,
      10,
    );
    for (let t of [0.218, 0.379, 0.54, 0.701]) {
      m.face(
        A(13.056, 0.028, t),
        A(13.056, 0.028, t + 0.016),
        A(13.057, 0.084, t + 0.016),
        A(13.057, 0.084, t),
        iron,
        8,
      );
    }
  }
  if ((z + (side < 0 ? 2 : 9)) % 17 === 0) {
    // A flush inspection hatch with two lifting slots, screws and a recessed
    // piece of matching granite. A slim kerf continues below the cover.
    strip(16.654, 17.21, 0.004, 0.004, shadow, 0.168, 0.737);
    strip(16.662, 17.202, 0.006, 0.006, steel, 0.176, 0.729, 8);
    strip(16.677, 17.187, 0.008, 0.008, [0.254, 0.222, 0.208], 0.19, 0.716);
    for (let x of [16.686, 17.124]) {
      strip(x, x + 0.053, 0.011, 0.011, iron, 0.369, 0.523, 8);
      strip(x + 0.014, x + 0.039, 0.013, 0.013, shadow, 0.391, 0.501);
      for (let t of [0.229, 0.665])
        strip(x + 0.018, x + 0.037, 0.011, 0.011, steel, t, t + 0.018, 8);
    }
  }
}

export function paving(m, start, axis, distance) {
  roadPaint(m, start, axis, distance);
  const slate = [0.25, 0.24, 0.255],
    border = [0.37, 0.347, 0.32],
    dark = [0.095, 0.1, 0.12],
    metal = [0.163, 0.168, 0.18];
  for (let j = Math.ceil(start / 10.65); j * 10.65 < start + 80; j++) {
    const z = j * 10.65;
    if (
      j < -23 ||
      j >= 384 ||
      distance(z) <= 6 ||
      (z > 545 && z < 610) ||
      (z > 741 && z < 807) ||
      (z > 3405 && z < 3450)
    )
      continue;
    for (let s of [-1, 1]) treeWell(m, axis(z) + 14.45 * s, z);
  }
  for (let i = 0; i < 80; i++) {
    const z = start + i;
    if (distance(z) < 7) continue;
    for (let s of [-1, 1]) {
      const w = axis(z),
        v = axis(z + 1);
      function A(dx, h, t) {
        return [w + (v - w) * t + s * dx, h, z + t];
      }
      function strip(u, x, h, k, color, t = 0.008, b = 0.992, mat = 10) {
        m.face(
          A(u, h, t),
          A(x, k, t),
          A(x, k, b),
          A(u, h, b),
          color,
          mat,
          Math.abs(x - u) + Math.abs(k - h),
          b - t,
        );
      }
      for (let edge of [7.94, 13.07]) {
        strip(edge, edge, 0, 0.103, slate);
        strip(edge, edge + 0.024, 0.103, 0.125, border);
        strip(edge + 0.024, edge + 0.225, 0.125, 0.125, border);
        strip(edge + 0.225, edge + 0.25, 0.125, 0.102, slate);
        strip(edge + 0.25, edge + 0.25, 0.102, 0, dark);
      }
      kerbside(m, A, strip, z, s);
      // Inlaid square paving blocks between planting and the guidance strip.
      if (z > 1992 && z < 3427) {
        for (let j = 0; j < 2; j++) {
          const t = j * 0.5;
          strip(
            15.245,
            15.78,
            0.004,
            0.004,
            [0.212, 0.179, 0.182],
            t + 0.01,
            t + 0.49,
          );
          strip(
            15.306,
            15.719,
            0.008,
            0.008,
            [0.109, 0.092, 0.115],
            t + 0.063,
            t + 0.437,
          );
        }
      }
      const approach = distance(z - 1) < 7,
        departure = distance(z + 1) < 7;
      if (approach || departure) {
        // A raised warning tile at each end of the tactile strip.
        const t = approach ? 0.01 : 0.66;
        strip(
          15.917,
          16.256,
          0.011,
          0.011,
          [0.626, 0.407, 0.126],
          t,
          t + 0.329,
        );
        for (let row = 0; row < 5; row++)
          for (let col = 0; col < 5; col++) {
            const x = 15.965 + col * 0.061,
              y = t + 0.042 + row * 0.061;
            strip(
              x - 0.015,
              x + 0.015,
              0.013,
              0.022,
              [0.404, 0.244, 0.05],
              y - 0.014,
              y + 0.014,
            );
            strip(
              x - 0.009,
              x + 0.009,
              0.023,
              0.023,
              [0.758, 0.521, 0.178],
              y - 0.01,
              y + 0.01,
            );
          }
      }
      const t = approach ? 0.344 : 0.01,
        end = departure ? 0.654 : 0.99;
      for (let j = 0; j < 4; j++) {
        const u = 15.94 + j * 0.081;
        strip(u, u + 0.012, 0.007, 0.021, [0.43, 0.257, 0.044], t, end);
        strip(u + 0.012, u + 0.052, 0.021, 0.021, [0.58, 0.389, 0.105], t, end);
        strip(u + 0.052, u + 0.064, 0.021, 0.007, [0.32, 0.19, 0.048], t, end);
      }
    }
  }
}
// A stylised cast lid with an inset keep, drifting blossom and ripples.
// Unique artwork based on Osaka's recurring motifs. Local units are metres.
// The relief uses short strokes with independent end caps under grazing light.
export function manhole(m) {
  const iron = [0.069, 0.063, 0.066],
    edge = [0.241, 0.214, 0.188];
  const jade = [0.076, 0.173, 0.178],
    chalk = [0.593, 0.535, 0.417],
    brass = [0.516, 0.325, 0.138];
  const angle = Math.PI / 30;
  const P = (x, y, h) => [x, h, y],
    polar = (r, a, h) => [r * Math.cos(a), h, r * Math.sin(a)];
  function line(x, y, X, Y, w, c, h, mat = 10) {
    const len = Math.hypot(X - x, Y - y),
      a = ((Y - y) * w * 0.5) / len,
      b = ((x - X) * w * 0.5) / len;
    m.face(
      P(x - a, y - b, h),
      P(X - a, Y - b, h),
      P(X + a, Y + b, h),
      P(x + a, y + b, h),
      c,
      mat,
    );
  }
  function band(r, R, y, Y, a, b, c, mat) {
    m.face(
      polar(r, a, y),
      polar(R, a, Y),
      polar(R, b, Y),
      polar(r, b, y),
      c,
      mat,
    );
  }
  for (let i = 0; i < 60; i++) {
    const a = angle * i,
      b = angle * (i + 1);
    band(0.001, 0.283, 0.012, 0.012, a, b, iron, 10);
    band(0.283, 0.29, 0.012, 0.017, a, b, edge, 8);
    band(0.29, 0.311, 0.017, 0.017, a, b, iron, 10);
    band(0.311, 0.318, 0.017, 0.012, a, b, edge, 8);
    band(0.318, 0.321, 0.012, 0.012, a, b, iron, 10);
    band(0.321, 0.337, 0.013, 0.013, a, b, edge, 8);
    band(0.337, 0.355, 0.013, 0.001, a, b, iron, 10);
    if (i % 20 < 2) {
      band(0.294, 0.31, 0.018, 0.018, a, b, [0.016, 0.014, 0.017], 10);
    } else {
      band(0.297, 0.302, 0.019, 0.019, a + 0.009, b - 0.013, edge, 8);
    }
  }
  for (let j = 0; j < 4; j++) {
    const y = -0.112 + 0.066 * j,
      half = 0.197 - 0.041 * j,
      peak = y + 0.107,
      end = y + 0.037;
    line(-half * 0.74, y, half * 0.74, y, 0.004, brass, 0.017);
    line(-half * 0.75, y + 0.019, half * 0.75, y + 0.019, 0.029, chalk, 0.016);
    for (let i = -3; i <= 3; i++)
      line(
        i * half * 0.182,
        y + 0.005,
        i * half * 0.182,
        y + 0.024,
        0.013,
        iron,
        0.018,
      );
    for (let side of [-1, 1]) {
      const e = side * half,
        t = e * 0.67;
      m.face(
        P(0, end, 0.019),
        P(e, end, 0.019),
        P(t, end + 0.019, 0.019),
        P(0, peak, 0.019),
        jade,
        10,
      );
      line(0, peak, t, end + 0.019, 0.007, chalk, 0.021);
      line(t, end + 0.019, e, end + 0.013, 0.007, chalk, 0.021);
      line(e, end + 0.013, e + side * 0.015, end + 0.024, 0.006, brass, 0.021);
      line(0.001 * side, end, e, end, 0.005, brass, 0.021);
      line(0, peak - 0.021, t * 0.56, end + 0.026, 0.004, edge, 0.022);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = 0.067 * i,
      y = -0.152 - 0.037 * Math.cos(0.69 * i);
    line(x - 0.034, y + 0.024, x - 0.017, y, 0.008, brass, 0.016);
    line(x - 0.017, y, x + 0.006, y - 0.006, 0.008, brass, 0.016);
    line(x + 0.006, y - 0.006, x + 0.033, y + 0.019, 0.008, brass, 0.016);
  }
  function blossom(x, y, r) {
    const p = (s, a, h) =>
      P(x + r * s * Math.cos(a), y + r * s * Math.sin(a), h);
    for (let j = 0; j < 5; j++) {
      const a = 12.93 * x + Math.PI * 0.4 * j;
      for (let s of [-1, 1]) {
        m.face(
          p(0.138, a, 0.024),
          p(0.758, a + s * 0.532, 0.024),
          p(1, a + s * 0.152, 0.024),
          p(0.842, a, 0.024),
          s < 0 ? [0.764, 0.431, 0.426] : [0.641, 0.343, 0.278],
          10,
        );
      }
      line(
        x + r * 0.058 * Math.cos(a),
        y + r * 0.058 * Math.sin(a),
        x + r * 0.435 * Math.cos(a),
        y + r * 0.435 * Math.sin(a),
        0.0027,
        brass,
        0.025,
      );
    }
  }
  for (let [x, y, r] of [
    [-0.199, 0.118, 0.046],
    [-0.139, 0.16, 0.035],
    [-0.112, 0.218, 0.021],
    [0.16, 0.13, 0.053],
    [0.128, 0.2, 0.027],
    [0.218, 0.077, 0.023],
    [0.158, -0.143, 0.039],
    [-0.122, -0.2, 0.022],
  ])
    blossom(x, y, r);
  return m;
}
