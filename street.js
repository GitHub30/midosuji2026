import { mesh, rng } from "./geometry.js?v=8";

// Dimensions in metres. Local +Z is along the kerb, -Z faces oncoming traffic.
const tau = Math.PI * 2;
const metal = 8,
  satin = 10,
  emit = 11,
  foliage = 9;
const iron = [0.079, 0.087, 0.101],
  brass = [0.25, 0.18, 0.112],
  zinc = [0.27, 0.28, 0.3];
const black = [0.027, 0.029, 0.034],
  slate = [0.215, 0.201, 0.196];
const ice = [0.74, 0.89, 1.16];
const mul = (rgb, k) => rgb.map((v) => v * k);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function street(type, detail) {
  const m = mesh(),
    hi = !!detail,
    R = rng(32829);
  const N = hi ? 20 : 8;
  function mat(start, k) {
    if (k !== 0) for (let j = start + 8; j < m.tri.length; j += 9) m.tri[j] = k;
  }
  function tri(a, b, c, col, k = 0) {
    m.tri.push(
      ...a,
      ...col,
      0,
      0,
      k,
      ...b,
      ...col,
      1,
      0,
      k,
      ...c,
      ...col,
      1,
      1,
      k,
    );
  }
  function box(x, y, z, w, h, d, col, k = 0) {
    let i = m.tri.length;
    m.panel(x, y, z, w * 0.5, h, d * 0.5, col);
    mat(i, k);
  }
  function rod(a, b, r, col = iron, n = hi ? 8 : 4, k = metal, r2 = r) {
    let i = m.tri.length;
    m.tube(a, b, r, r2, col, n);
    mat(i, k);
  }
  // Turn a sequence of [height, radius, material color] into a stepped profile.
  function turn(x, z, profile, n = N, k = metal) {
    for (let i = 1; i < profile.length; i++) {
      const [y, r] = profile[i - 1],
        [y2, r2, c] = profile[i];
      rod([x, y, z], [x, y2, z], r, c, n, k, r2);
    }
  }
  const disc = (x, y, z, r, col, n, vertical = false, k = 0) => {
    const point = (t) =>
      vertical
        ? [x + r * Math.cos(t), y + r * Math.sin(t), z]
        : [x + r * Math.cos(t), y, z + r * Math.sin(t)];
    for (let i = 0; i < n; i++)
      tri([x, y, z], point((tau * i) / n), point((tau * (i + 1)) / n), col, k);
  };
  function foot(x, z, r = 1) {
    box(x, 0, z, 0.373 * r, 0.05, 0.373 * r, iron, metal);
    if (hi)
      for (let u of [-1, 1])
        for (let v of [-1, 1]) {
          let a = x + 0.141 * u * r,
            b = z + 0.141 * v * r;
          rod([a, 0.05, b], [a, 0.083, b], 0.022 * r, zinc, 6);
          disc(a, 0.083, b, 0.022 * r, zinc, 6, false, metal);
          // Thin washer and a slightly proud end on the threaded stud.
          rod([a, 0.05, b], [a, 0.055, b], 0.029 * r, brass, 12, satin);
          rod(
            [a, 0.083, b],
            [a, 0.088, b],
            0.013 * r,
            iron,
            8,
            satin,
            0.011 * r,
          );
          disc(a, 0.088, b, 0.011 * r, zinc, 8, false, satin);
        }
  }
  function curb() {
    const first = m.tri.length;
    // A long buff-coloured planter with a satin cap, two routed reveals
    // and a dark base course, as seen in E7Vd0qT_2KU at 03:07.8.
    box(0, 0.002, 1, 0.566, 0.192, 1.997, [0.159, 0.126, 0.108]);
    box(0, 0.194, 1, 0.636, 0.023, 1.997, [0.294, 0.254, 0.183], satin);
    box(0, 0.217, 1, 0.541, 0.011, 1.996, [0.071, 0.052, 0.038]);
    for (const s of [-1, 1]) {
      box(s * 0.294, 0.006, 1, 0.023, 0.045, 1.995, [0.201, 0.159, 0.128]);
      if (!hi) {
        box(s * 0.291, 0.051, 1, 0.02, 0.142, 1.997, [0.452, 0.345, 0.235]);
        continue;
      }
      const random = rng(3182);
      for (const [y, d] of [
        [0.149, 0.0038],
        [0.171, 0.0046],
      ]) {
        // Narrow channels below the cap carry a kick of bounce from the lamps.
        for (let i = 0; i < 4; i++) {
          const a = i * 0.5 + 0.004,
            b = a + 0.492;
          const v = (h, r, z) => [s * r, h, z];
          for (const [h0, r0, h1, r1, c] of [
            [y - d, 0.304, y - 0.002, 0.306, [0.256, 0.191, 0.12]],
            [y - 0.002, 0.306, y + 0.003, 0.306, [0.103, 0.083, 0.062]],
            [y + 0.003, 0.306, y + 0.006, 0.31, [0.731, 0.577, 0.396]],
            [y + 0.006, 0.31, y + 0.013, 0.304, [0.612, 0.478, 0.305]],
          ])
            m.face(
              v(h0, r0, a),
              v(h0, r0, b),
              v(h1, r1, b),
              v(h1, r1, a),
              c,
              0,
            );
        }
      }
      for (let i = 0; i < 4; i++) {
        let a = i * 0.5 + 0.002,
          b = a + 0.496;
        const cap = [0.349, 0.307, 0.251];
        box(s * 0.29, 0.196, a + 0.248, 0.061, 0.032, 0.496, cap, satin);
        m.face(
          [s * 0.32, 0.228, a],
          [s * 0.32, 0.228, b],
          [s * 0.311, 0.235, b],
          [s * 0.311, 0.235, a],
          mul(cap, 1.68),
          satin,
        );
        box(s * 0.287, 0.228, a + 0.248, 0.048, 0.007, 0.496, cap, metal);
      }
      for (let row = 0; row < 2; row++) {
        const y = 0.053 + row * 0.071;
        for (let j = 0; j <= 6; j++) {
          const a = Math.max(0.001, (j - 0.5 * row) / 3),
            b = Math.min(1.999, (j + 1 - 0.5 * row) / 3);
          if (b - a < 0.01) continue;
          let stone = mul([0.617, 0.48, 0.336], 0.877 + random() * 0.141);
          box(s * 0.293, y, (a + b) / 2, 0.022, 0.068, b - a - 0.002, stone);
          m.face(
            [s * 0.304, y + 0.068, a],
            [s * 0.304, y + 0.068, b - 0.002],
            [s * 0.307, y + 0.064, b - 0.002],
            [s * 0.307, y + 0.064, a],
            mul(stone, 1.13),
          );
        }
      }
    }
    // Moisture rises further from the bottom in porous areas of the stone.
    const t = m.tri;
    for (let i = first; i < t.length; i += 9) {
      const y = t[i + 1],
        a = t[i + 2] * Math.PI;
      if (y > 0.194) continue;
      const wash =
        0.5 + 0.29 * Math.sin(3 * a + t[i] * 4.5) + 0.21 * Math.cos(7 * a);
      const stain = Math.max(0, 1 - y / (0.071 + 0.072 * wash));
      const damp = 1 - 0.18 * stain - 0.046 * wash;
      t[i + 3] *= damp;
      t[i + 4] *= damp + 0.015 * stain;
      t[i + 5] *= damp + 0.061 * stain;
    }
  }
  function hedge() {
    curb();
    const stoneEnd = m.tri.length;
    const leaves = rng(83877),
      lights = rng(7732);
    // Four crowns in each 2m bed. Foliage reaches past the stone lip,
    // with a clear valley between the crowns of adjacent shrubs.
    function crown(a, z, delta = 0) {
      const edge = Math.sin(a),
        top = Math.cos(a);
      // A two-metre periodic profile joins the next bed without an end seam.
      const phase = Math.PI * z;
      const mound =
        0.5 + 0.5 * Math.cos(phase * 4 - 2.82 + 0.68 * Math.sin(phase * 3));
      const overhang =
        0.023 * Math.sin(4 * phase + 2 * a) +
        0.013 * Math.sin(7 * phase - 3 * a);
      return [
        (0.211 + 0.041 * mound + delta + overhang) * edge,
        0.263 +
          (0.216 + 0.093 * mound + 0.03 * Math.cos(phase) + delta) * top +
          overhang,
        z,
      ];
    }
    const darkGreen = [0.04, 0.109, 0.022];
    let prev;
    const rows = hi ? 21 : 11,
      cols = hi ? 8 : 5;
    for (let i = 0; i <= rows; i++) {
      let row = [];
      for (let j = 0; j <= cols; j++) {
        const p = crown(
          (j / cols - 0.5) * Math.PI,
          (i * 2) / rows,
          i === 0 || i === rows ? 0 : -0.011 + R() * 0.026,
        );
        row.push(p);
        if (j && i)
          m.face(
            prev[j - 1],
            prev[j],
            p,
            row[j - 1],
            mul(darkGreen, 0.64 + R() * 0.48),
            foliage,
          );
        if (j && (i === 0 || i === rows))
          tri([0, 0.223, (i * 2) / rows], row[j - 1], p, darkGreen, foliage);
      }
      prev = row;
    }
    const bulbs = [];
    for (let strand of [-1, 0, 1]) {
      // Each two-metre section shares its end clamps with the next one.
      const anchor = (z) => crown(0.875 * strand, z, 0.042);
      let last = anchor(0);
      for (let j = 0; j < 17; j++) {
        const z = 0.014 + (j + 0.79 * lights()) * 0.1175;
        const a =
          strand * 0.86 +
          0.251 * Math.cos(z * 7 + strand * 1.23) +
          (lights() - 0.5) * 0.59;
        const p = crown(a, z, 0.078 + (lights() - 0.45) * 0.044);
        if (hi) {
          const mid = lerp(last, p, 0.5);
          mid[1] -= Math.min(
            0.035,
            0.12 * Math.hypot(last[0] - p[0], last[2] - p[2]),
          );
          rod(last, mid, 0.0028, black, 3, 0);
          rod(mid, p, 0.0028, black, 3, 0);
          const socket = crown(a, z, 0.052);
          rod(socket, p, 0.0068, [0.114, 0.156, 0.103], 4, 0, 0.0072);
          const dome = lerp(socket, p, 1.26);
          rod(p, dome, 0.0064, ice, 5, emit, 0.002);
        }
        m.bulb(
          p,
          mul(ice, 0.71 + 1.23 * lights()),
          0.085 + lights() * 0.086,
          j % 9 === 2 ? 6 : 0,
        );
        bulbs.push(p);
        last = p;
      }
      if (hi) {
        rod(last, anchor(2), 0.0028, black, 3, 0);
        const clip = anchor(0);
        rod(clip, crown(0.875 * strand, 0.023, 0.035), 0.008, iron, 5, satin);
        rod(clip, crown(0.875 * strand, 0.018, -0.009), 0.0038, black, 4, 0);
      }
    }
    // LED spill on stone, evaluated once per vertex. The moist coping
    // takes a colder highlight than the matte, recessed granite below.
    for (let i = 0; i < stoneEnd; i += 9) {
      const x = m.tri[i],
        y = m.tri[i + 1],
        z = m.tri[i + 2];
      if (Math.abs(x) < 0.26) continue;
      let flux = 0;
      for (const b of bulbs) {
        // Include neighbouring beds across both ends of this tile.
        const dz = Math.abs(b[2] - z);
        const d = (b[0] - x) ** 2 + (b[1] - y) ** 2 + Math.min(dz, 2 - dz) ** 2;
        if (d < 0.43) flux += (1 - d / 0.43) ** 2;
      }
      const gain = 0.047 * flux * (y < 0.193 ? 0.38 : 1);
      for (let c = 0; c < 3; c++) m.tri[i + 3 + c] += gain * ice[c];
    }
    if (hi) {
      // Clips holding the branch cable at the bed ends. Keep them inside
      // the 2 m module so consecutive planters have one clip per join.
      for (const sign of [-1, 1]) {
        const p = crown(0.875 * sign, 0, 0.042),
          q = [sign * 0.267, 0.249, 0.067];
        rod(p, q, 0.0037, black, 4, 0);
        rod(q, [sign * 0.247, 0.213, 0.083], 0.0044, black, 4, 0);
        box(sign * 0.282, 0.235, 0.068, 0.056, 0.005, 0.018, zinc, metal);
        rod(
          [sign * 0.27, 0.239, 0.068],
          [sign * 0.27, 0.249, 0.068],
          0.011,
          iron,
          6,
          satin,
        );
        disc(sign * 0.27, 0.249, 0.068, 0.011, zinc, 6, false, metal);
      }
    }
    // Decussate leaf pairs around rising twigs. The nearest LED tints each
    // leaf at construction time, avoiding a per-fragment loop over emitters.
    const twigCount = hi ? 154 : 47;
    for (let j = 0; j < twigCount; j++) {
      const a = (leaves() - 0.5) * 3.066,
        z = 0.055 + leaves() * 1.89;
      const stem = crown(a, z, -0.047),
        end = crown(a, z, 0.026 + leaves() * 0.063);
      if (hi) rod(stem, end, 0.0038, [0.213, 0.157, 0.072], 3, 0, 0.0014);
      const az = leaves() * tau;
      for (let k = 0; k < (hi ? 7 : 4); k++) {
        const p = lerp(stem, end, 0.28 + k * (hi ? 0.11 : 0.202));
        const l = (hi ? 0.048 : 0.086) * (1 + leaves() * 0.58);
        const angle = az + 2.39996 * k + leaves() * 0.32;
        const ex = Math.sin(angle),
          ez = Math.cos(angle);
        const sx = ex * l,
          sz = ez * l,
          sy = (leaves() * 0.87 - 0.24) * l;
        const [x, y, h] = p;
        const tip = [x + sx, y + sy, h + sz];
        let d2 = 1;
        for (const b of bulbs) {
          if (Math.abs(b[2] - h) > 0.145) continue;
          d2 = Math.min(
            d2,
            (x - b[0]) ** 2 + (y - b[1]) ** 2 + (h - b[2]) ** 2,
          );
        }
        const lit = Math.exp(-d2 * 336);
        const shade = 0.43 + leaves() * 0.76 + lit * 0.94 + 0.29 * Math.cos(a);
        const green = mul(
          [
            0.073 + leaves() * 0.083 + lit * 0.107,
            0.184 + leaves() * 0.129 + lit * 0.235,
            0.023 + 0.037 * leaves() + 0.062 * lit,
          ],
          shade,
        );
        if (!hi) {
          tri(
            p,
            [
              x + sx * 0.54 + sz * 0.42,
              y + sy * 0.42 - 0.011,
              h + sz * 0.54 - sx * 0.42,
            ],
            tip,
            green,
            foliage,
          );
          tri(
            p,
            tip,
            [
              x + sx * 0.54 - sz * 0.42,
              y + sy * 0.44 + 0.016,
              h + sz * 0.54 + sx * 0.42,
            ],
            mul(green, 0.78),
            foliage,
          );
          continue;
        }
        const w = 0.204 + 0.082 * leaves(),
          curl = 0.004 + leaves() * 0.012,
          roll = (leaves() - 0.5) * 0.025;
        const mid = [x + sx * 0.46, y + sy * 0.46 + curl, h + sz * 0.46];
        // A fine central vein bends towards the leaf apex. Select only the
        // uppermost leaves in the brightest pools to avoid subpixel noise.
        if (k > 3 && lit > 0.085) {
          const u = [
            mid[0] + ez * 0.00145,
            mid[1] + 0.00083,
            mid[2] - ex * 0.00145,
          ];
          const v = [
            mid[0] - ez * 0.00145,
            mid[1] + 0.00083,
            mid[2] + ex * 0.00145,
          ];
          const midrib = mul(green, 1.39);
          tri([x, y + 0.0008, h], u, v, midrib, satin);
          tri(u, [tip[0], tip[1] + 0.001, tip[2]], v, midrib, satin);
        }
        for (let t of [-1, 1]) {
          let side = mul(green, t < 0 ? 0.84 : 1.11);
          const point = (v, width) => [
            x + sx * v + sz * t * width,
            y + sy * v + roll * t + curl * 0.38,
            h + sz * v - sx * t * width,
          ];
          const a0 = point(0.286, w * 0.89),
            a1 = point(0.682, w);
          tri(p, a0, mid, mul(side, 0.81), foliage);
          // Waxy cuticle catches a broken line of white spill near the LEDs.
          tri(mid, a0, a1, side, lit > 0.24 && t > 0 ? satin : foliage);
          tri(mid, a1, tip, mul(side, 1.15), foliage);
        }
      }
    }
    // A few curled ginkgo leaves caught on the ledge.
    if (hi) {
      for (const [s, z, tilt] of [
        [1, 0.377, 0.29],
        [-1, 1.327, -0.47],
        [1, 1.819, -0.22],
      ]) {
        const p = [s * 0.283, 0.243, z];
        const stem = [p[0] - s * 0.021, 0.238, z - 0.032];
        rod(stem, p, 0.0018, [0.36, 0.186, 0.052], 3, 0);
        const edge = (t) => {
          const a = (t - 0.5) * 1.91 + tilt;
          const len = 0.069 * (1 - 0.23 * Math.exp(-((t - 0.5) ** 2) * 177));
          return [
            p[0] + s * len * Math.sin(a),
            0.244 + 0.014 * Math.sin(t * 5.7) ** 2 + 0.007 * Math.cos(t * 15),
            z + len * Math.cos(a),
          ];
        };
        for (let j = 0; j < 8; j++)
          tri(
            p,
            edge(j / 8),
            edge((j + 1) / 8),
            mul([0.478, 0.302, 0.069], 0.97 + 0.19 * Math.cos(j * 3 + z)),
            foliage,
          );
      }
    }
  }
  function rail(planting) {
    if (planting) {
      hedge();
      return;
    }
    const h = 0.866;
    foot(0, 0, 0.74);
    turn(
      0,
      0,
      hi
        ? [
            [0.045, 0.082],
            [0.11, 0.082, iron],
            [0.135, 0.064, iron],
            [h - 0.078, 0.064, iron],
            [h - 0.062, 0.071, brass],
            [h + 0.039, 0.071, iron],
            [h + 0.065, 0.052, zinc],
            [h + 0.068, 0.001, iron],
          ]
        : [
            [0, 0.064],
            [h + 0.04, 0.064, iron],
            [h + 0.065, 0.006, brass],
          ],
      hi ? 22 : 6,
      satin,
    );
    for (let y of [h * 0.52, h]) {
      rod([0, y, 0], [0, y, 2], 0.035, iron, hi ? 18 : 5, satin);
      if (hi)
        for (let z of [0.043, 1.892]) {
          rod([0, y, z], [0, y, z + 0.065], 0.044, iron, 16, satin);
          rod([0, y, z + 0.056], [0, y, z + 0.066], 0.0446, brass, 16);
          rod([-0.057, y, z + 0.023], [0.057, y, z + 0.023], 0.01, zinc, 6);
          for (let s of [-1, 1])
            rod(
              [s * 0.044, y, z + 0.023],
              [s * 0.052, y, z + 0.023],
              0.016,
              zinc,
              6,
            );
        }
    }
    for (let s of [-1, 1]) {
      // Round directional amber reflectors on steel backplates.
      const rx = 0.078 * s;
      box(rx, 0.531, 0, 0.04, 0.109, 0.087, iron, satin);
      for (let j = 0; j < 2; j++) {
        const z = s * (0.049 + 0.009 * j),
          r = j ? 0.038 : 0.045;
        const paint = j ? [1, 0.414, 0.042] : brass;
        rod(
          [rx, 0.584, z - s * 0.01],
          [rx, 0.584, z],
          r,
          paint,
          hi ? 20 : 8,
          j ? emit : satin,
        );
        disc(rx, 0.584, z, r, paint, hi ? 20 : 8, true, j ? emit : satin);
      }
    }
    // Prismatic inserts in the two reflector lenses. Let the forward
    // and rear amber plates scatter slightly different intensities.
    if (hi)
      for (const s of [-1, 1]) {
        const x = s * 0.078;
        for (let i = -3; i <= 3; i++)
          for (let j = -3; j <= 3; j++) {
            if (i * i + j * j > 10) continue;
            const cx = x + 0.009 * i,
              cy = 0.584 + 0.009 * j,
              z = 0.059 * s;
            const top = [cx, cy, s * 0.061];
            for (let k = 0; k < 3; k++) {
              const point = (d) => [
                cx + 0.0048 * Math.cos((tau * d) / 3),
                cy + 0.0048 * Math.sin((tau * d) / 3),
                z,
              ];
              tri(
                point(k),
                point(k + 1),
                top,
                mul([1, 0.369, 0.037], 0.55 + 0.32 * k),
                k === 1 ? metal : emit,
              );
            }
          }
        // Rolled collar and a countersunk fixing at the post shoulder.
        if (s > 0)
          turn(
            0,
            0,
            [
              [0.741, 0.064],
              [0.743, 0.068, zinc],
              [0.755, 0.068, iron],
              [0.758, 0.064, zinc],
            ],
            16,
            satin,
          );
        disc(0, 0.696, s * 0.064, 0.012, brass, 8, true, metal);
        disc(0, 0.696, s * 0.065, 0.006, black, 6, true, 0);
      }
    if (hi) {
      // Splayed cap closes the open tube. A shallow brass detail runs
      // around the crest; on the Midosuji bridges the rail catches cool light.
      turn(
        0,
        0,
        [
          [h + 0.066, 0.051],
          [h + 0.072, 0.052, brass],
          [h + 0.083, 0.038, iron],
          [h + 0.09, 0.015, zinc],
          [h + 0.091, 0.001, brass],
        ],
        18,
        satin,
      );
      for (const level of [h * 0.52, h])
        for (const z of [0.11, 1.89]) {
          rod([0, level, z - 0.009], [0, level, z], 0.041, zinc, 12, metal);
          rod(
            [0, level, z],
            [0, level, z + 0.006],
            0.041,
            iron,
            12,
            satin,
            0.037,
          );
        }
    }
    // Tie the drooping wire around the end sleeves and resolve lamp seats.
    if (hi)
      for (const z of [0.081, 1.919]) {
        rod([0, h - 0.026, z], [0, h - 0.076, z], 0.0055, black, 5, 0);
        rod([0, h, z - 0.007], [0, h, z + 0.007], 0.048, black, 12, satin);
      }
    let last;
    for (let k = 0; k <= 25; k++) {
      const t = k / 25;
      const p = [
        0.006 * Math.sin(t * tau),
        h - 0.049 - 0.364 * t * (1 - t),
        k * 0.08,
      ];
      if (k && hi) rod(last, p, 0.0024, black, 3, 0);
      if (k && k < 25) {
        const q = [
          p[0] + 0.006 * Math.sin(2.1 * k),
          p[1] - 0.016,
          p[2] + 0.003,
        ];
        if (hi) {
          const cap = lerp(p, q, 0.55);
          rod(p, cap, 0.006, black, 3, 0, 0.0047);
          rod(cap, q, 0.0047, ice, 3, emit, 0.0019);
        }
        m.bulb(
          q,
          mul(ice, 0.976 + 0.211 * Math.sin(k * 1.24)),
          0.091 + 0.013 * Math.sin(k * 4.3),
        );
      }
      last = p;
    }
  }
  // Protective escutcheon and silver hex fasteners above each lamp base.
  function accessPanel() {
    const y = 0.322;
    box(0, y, -0.117, 0.139, 0.29, 0.021, [0.05, 0.052, 0.057], satin);
    box(0, y + 0.007, -0.131, 0.121, 0.276, 0.011, mul(iron, 1.22), satin);
    for (let t of [-1, 1])
      for (const y1 of [y + 0.028, y + 0.26]) {
        const x = t * 0.045;
        rod([x, y1, -0.139], [x, y1, -0.146], 0.0055, zinc, 6);
        disc(x, y1, -0.146, 0.0055, zinc, 6, true, metal);
      }
    for (let k = 0; k < 5; k++)
      box(0, y + 0.078 + k * 0.013, -0.139, 0.075, 0.004, 0.005, black);
  }
  function lamp() {
    foot(0, 0);
    turn(
      0,
      0,
      hi
        ? [
            [0.05, 0.153],
            [0.088, 0.153, iron],
            [0.106, 0.149, brass],
            [0.14, 0.134, iron],
            [0.8, 0.119, iron],
            [0.836, 0.135, iron],
            [0.863, 0.133, brass],
            [0.92, 0.102, iron],
            [1.03, 0.079, iron],
            [4.52, 0.065, iron],
            [4.58, 0.085, brass],
            [4.71, 0.079, iron],
            [4.75, 0.047, zinc],
            [4.81, 0.005, brass],
          ]
        : [
            [0.05, 0.135],
            [0.82, 0.11, iron],
            [1, 0.077, iron],
            [4.65, 0.067, iron],
            [4.79, 0.004, brass],
          ],
    );
    if (hi)
      for (let k = 0; k < 12; k++) {
        const a = (k * tau) / 12,
          u = Math.cos(a),
          v = Math.sin(a);
        rod(
          [0.13 * u, 0.15, 0.13 * v],
          [0.117 * u, 0.795, 0.117 * v],
          0.008,
          iron,
          5,
        );
      }
    if (hi) {
      accessPanel();
      // Soft stepped aluminum drip collars catch the overhead light.
      for (let [y, r] of [
        [0.165, 0.138],
        [0.782, 0.126],
        [1.095, 0.088],
        [1.85, 0.083],
        [4.105, 0.074],
      ]) {
        turn(
          0,
          0,
          [
            [y, r - 0.005],
            [y + 0.004, r, zinc],
            [y + 0.026, r, iron],
            [y + 0.033, r - 0.005, brass],
          ],
          20,
          satin,
        );
      }
    }
    // Paired Meiji-style lanterns with six frosted glass panels.
    for (let s of [-1, 1]) {
      const x = s * 0.615;
      rod([0, 4.58, 0], [x, 4.58, 0], 0.04, iron);
      // Concave cast bracket is part of the silhouette at both distances.
      const segments = hi ? 16 : 3;
      let prev = [0, 4.13, 0];
      for (let j = 1; j <= segments; j++) {
        const f = ((j / segments) * Math.PI) / 2;
        const next = [x * Math.sin(f), 4.13 + 0.45 * (1 - Math.cos(f)), 0];
        rod(prev, next, 0.03, iron, hi ? 8 : 3);
        prev = next;
      }
      turn(
        x,
        0,
        [
          [4.54, 0.06],
          [4.64, 0.081, iron],
          [4.7, 0.174, brass],
        ],
        hi ? 12 : 6,
      );
      const wall = (a) => [x + 0.169 * Math.cos(a), 4.7, 0.169 * Math.sin(a)];
      const shoulder = (a) => [
        x + 0.235 * Math.cos(a),
        5.19,
        0.235 * Math.sin(a),
      ];
      for (let k = 0; k < 6; k++) {
        const a = (tau * k) / 6,
          b = (tau * (k + 1)) / 6;
        const lit = mul([1.42, 0.993, 0.497], 0.92 + 0.1 * Math.cos(a));
        // Opal panes bow out between the brass ribs. Interpolate the lamp
        // colour at shared corners so there are no horizontal stripes.
        if (!hi)
          m.face(
            wall(a),
            wall(b),
            shoulder(b),
            shoulder(a),
            mul(lit, 1.07),
            emit,
          );
        else {
          const point = (u, v) => {
            const p = lerp(
              lerp(wall(a), wall(b), u),
              lerp(shoulder(a), shoulder(b), u),
              v,
            );
            const vertical = Math.sin(Math.PI * v);
            const middle = Math.sin(Math.PI * u) * vertical;
            const bow = 0.012 * middle;
            const gradient = 0.58 + 0.549 * vertical + 0.371 * middle;
            return [
              p[0] + bow * Math.cos((a + b) / 2),
              p[1],
              p[2] + bow * Math.sin((a + b) / 2),
              lit[0] * gradient,
              lit[1] * gradient,
              lit[2] * (gradient + 0.21 * v),
              0,
              0,
              emit,
            ];
          };
          let previous;
          for (let i = 0; i <= 6; i++) {
            const row = [0, 0.25, 0.5, 0.75, 1].map((u) => point(u, i / 6));
            if (previous)
              for (let j = 1; j < row.length; j++)
                m.tri.push(
                  ...previous[j - 1],
                  ...previous[j],
                  ...row[j],
                  ...row[j],
                  ...row[j - 1],
                  ...previous[j - 1],
                );
            previous = row;
          }
        }
        if (hi)
          for (let t of [0.052, 0.842, 0.925]) {
            const edge = (u) => lerp(wall(u), shoulder(u), t);
            rod(edge(a), edge(b), 0.007, brass, 6);
          }
        rod(wall(a), shoulder(a), 0.013, brass, hi ? 6 : 3);
      }
      turn(
        x,
        0,
        [
          [5.19, 0.248],
          [5.224, 0.261, brass],
          [5.33, 0.074, iron],
          [5.4, 0.005, brass],
        ],
        6,
      );
      if (hi)
        for (let k = 0; k < 6; k++) {
          const a = (tau * k) / 6;
          rod(
            [x + 0.26 * Math.cos(a), 5.224, 0.26 * Math.sin(a)],
            [x + 0.074 * Math.cos(a), 5.33, 0.074 * Math.sin(a)],
            0.006,
            brass,
            5,
          );
        }
      for (let d of [-1, 1])
        m.bulb([x, 4.925, 0.222 * d], [1.16, 0.706, 0.332], 1.97, 6);
      if (hi) {
        turn(
          x,
          0,
          [
            [5.335, 0.032],
            [5.367, 0.04, brass],
            [5.391, 0.025, iron],
            [5.45, 0.001, brass],
          ],
          12,
        );
        for (let i = 0; i < 4; i++) {
          const o = s * (0.071 + i * 0.141);
          rod([o, 4.58, 0], [o + 0.021 * s, 4.58, 0], 0.053, iron, 14, satin);
        }
        // Reflected light on the underside of the hexagonal canopy and
        // a short brass visor above each glass pane. Visible from below.
        for (let i = 0; i < 6; i++) {
          const a = (tau * i) / 6,
            b = (tau * (i + 1)) / 6;
          const edge = (t, y, r) => [x + Math.cos(t) * r, y, Math.sin(t) * r];
          m.face(
            edge(a, 5.184, 0.235),
            edge(a, 5.192, 0.257),
            edge(b, 5.192, 0.257),
            edge(b, 5.184, 0.235),
            [0.643, 0.441, 0.244],
            satin,
          );
          rod(edge(a, 5.193, 0.25), edge(b, 5.193, 0.25), 0.008, brass, 6);
          const rib = edge(a, 4.69, 0.167);
          rod(rib, edge(a, 4.707, 0.17), 0.017, brass, 8);
          rod(edge(a, 4.664, 0.146), rib, 0.011, iron, 6, metal, 0.017);
        }
        // Hinged glass and brass latches on the uprights. The warm
        // reflection runs across the inner lip below each opal pane.
        for (let k = 0; k < 6; k++) {
          const a = (tau * k) / 6,
            b = (tau * (k + 1)) / 6;
          const p = (u, v) => lerp(wall(u), shoulder(u), v);
          const inset = (u, v) => lerp(p(a, v), p(b, v), u);
          for (const u of [0.235, 0.765]) {
            rod(inset(u, 0.012), inset(u, 0.105), 0.009, brass, 6);
            rod(inset(u, 0.873), inset(u, 0.957), 0.008, brass, 6);
          }
          rod(
            inset(0.02, 0.014),
            inset(0.98, 0.014),
            0.009,
            [0.65, 0.392, 0.149],
            8,
          );
          for (const t of [0.331, 0.719])
            rod(p(a, t), p(a, t + 0.054), 0.016, brass, 8);
        }
        // Cast openwork with brass rosettes on the two visible faces.
        const hub = [s * 0.265, 4.377, 0];
        for (const d of [-1, 1]) {
          rod(hub, [hub[0], hub[1], d * 0.039], 0.052, iron, 12);
          disc(hub[0], hub[1], d * 0.039, 0.052, brass, 12, true, satin);
          disc(hub[0], hub[1], d * 0.04, 0.017, zinc, 8, true, metal);
        }
        for (let j = 0; j < 8; j++) {
          const t = (tau * j) / 8;
          const pt = (v) => [
            hub[0] + 0.157 * Math.cos(v),
            hub[1] + 0.164 * Math.sin(v),
            0,
          ];
          rod(hub, pt(t), 0.01, brass, 5);
          rod(pt(t), pt(t + tau / 16), 0.014, iron, 6);
          rod(pt(t + tau / 16), pt(t + tau / 8), 0.014, iron, 6);
        }
        rod([hub[0], 4.527, 0], [hub[0], 4.58, 0], 0.021, iron);
        rod([s * 0.111, 4.377, 0], [s * 0.05, 4.377, 0], 0.021, iron);
      }
      m.bulb([x, 4.68, 0], [1, 0.77, 0.41], 0.84);
    }
  }
  // Osaka's circular red-on-blue regulatory sign is attached to the
  // traffic-light post using two saddle clamps, below the horizontal arm.
  function regulatorySign() {
    const n = hi ? 48 : 12,
      y = 3.91;
    rod([0, y, -0.098], [0, y, -0.148], 0.313, zinc, n, satin);
    disc(0, y, -0.098, 0.313, zinc, n, true, satin);
    disc(0, y, -0.149, 0.309, [0.864, 0.829, 0.765], n, true);
    disc(0, y, -0.15, 0.294, [0.881, 0.058, 0.038], n, true);
    disc(0, y, -0.152, 0.234, [0.034, 0.107, 0.548], n, true);
    for (let s of [-1, 1]) {
      const d = (t, w) => [t + s * w, y + s * t - w, -0.155];
      m.face(
        d(-0.168, -0.025),
        d(0.168, -0.025),
        d(0.168, 0.025),
        d(-0.168, 0.025),
        [0.853, 0.043, 0.034],
      );
      if (hi) {
        const yy = y + 0.113 * s;
        rod([0, yy - 0.016, 0], [0, yy + 0.016, 0], 0.119, zinc, 20);
        box(0, yy - 0.018, -0.095, 0.53, 0.036, 0.036, zinc, satin);
        for (let x of [-0.104, 0.104]) {
          rod([x, yy, -0.024], [x, yy, -0.098], 0.009, zinc, 6);
          disc(x, yy, -0.161, 0.007, zinc, 8, true, metal);
        }
      }
    }
  }
  // The smaller green walking figure is visible below the overhead signal
  // in E7Vd0qT_2KU at 05:40. Keep its silhouette readable in the far mesh.
  function pedestrianSignal() {
    const x = -0.421,
      walk = [0.028, 1.65, 0.924],
      enamel = [0.19, 0.213, 0.236];
    box(x, 2.503, 0, 0.375, 0.773, 0.162, enamel, satin);
    for (const upper of [0, 1]) {
      const y = 2.705 + upper * 0.368;
      rod([-0.069, y, 0], [x, y, 0.04], 0.03, iron, hi ? 12 : 4);
      box(x, y - 0.173, -0.089, 0.342, 0.346, 0.033, iron, satin);
      box(
        x,
        y - 0.148,
        -0.103,
        0.301,
        0.296,
        0.018,
        upper ? [0.065, 0.033, 0.033] : [0.017, 0.098, 0.085],
      );
      if (hi) {
        rod([0, y - 0.022, 0], [0, y + 0.022, 0], 0.122, zinc, 20);
        box(x, y + 0.157, -0.169, 0.335, 0.01, 0.138, zinc, metal);
        for (const sign of [-1, 1]) {
          const side = x + sign * 0.161;
          m.face(
            [side, y + 0.158, -0.236],
            [side, y + 0.158, -0.101],
            [side, y - 0.151, -0.101],
            [side, y - 0.123, -0.152],
            iron,
            satin,
          );
          for (const h of [-0.162, 0.162])
            disc(side, y + h, -0.109, 0.005, zinc, 6, true, metal);
          box(
            x + 0.135 * sign,
            y - 0.129,
            0.093,
            0.021,
            0.258,
            0.038,
            zinc,
            metal,
          );
        }
        for (let i = -3; i <= 3; i++)
          box(x, y + i * 0.025, 0.085, 0.208, 0.009, 0.01, iron);
      }
      if (upper && !hi) continue;
      // Each row is a bit mask on an 11 by 15 LED matrix. Join contiguous
      // pixels in the distant model to avoid subpixel shimmer.
      const rows = upper
        ? [
            112, 248, 112, 32, 508, 1022, 886, 886, 886, 372, 216, 216, 216,
            216, 476,
          ]
        : [
            28, 62, 28, 56, 248, 504, 886, 627, 96, 240, 216, 396, 780, 1542,
            775,
          ];
      rows.forEach((mask, j) => {
        for (let i = 0; i < 11; i++) {
          if (!(mask & (1 << i))) continue;
          const start = i;
          if (!hi) while (i < 10 && mask & (2 << i)) i++;
          const q = hi ? 0.0069 : 0.0085;
          const a = x + (start - 5) * 0.017 - q,
            b = x + (i - 5) * 0.017 + q,
            h = y + (7 - j) * 0.017;
          m.face(
            [a, h - q, -0.121],
            [b, h - q, -0.121],
            [b, h + q, -0.121],
            [a, h + q, -0.121],
            upper ? [0.193, 0.051, 0.047] : walk,
            upper ? satin : emit,
          );
        }
      });
      if (!upper) m.bulb([x, y, -0.129], walk, 0.512);
    }
    if (hi) {
      // A shallow visor with corner braces and two roller hinges on the
      // access edge. Do not cover the walking figure or the stop panel.
      for (let y of [2.705, 3.073]) {
        for (let s of [-1, 1]) {
          const q = x + s * 0.155;
          const b = [q, y + 0.162, -0.232];
          rod([q, y + 0.162, -0.104], b, 0.007, zinc, 6, satin);
          rod(b, [q, y + 0.071, -0.133], 0.006, iron, 6, satin);
          for (let j = 0; j < 2; j++) {
            const h = y - 0.112 + j * 0.185;
            rod([q, h, -0.107], [q, h + 0.038, -0.107], 0.009, zinc, 8, satin);
            rod(
              [q, h + 0.038, -0.107],
              [q, h + 0.042, -0.107],
              0.009,
              brass,
              8,
            );
          }
        }
      }
      const cable = [
        [x, 2.55, 0.078],
        [x + 0.049, 2.479, 0.126],
        [-0.21, 2.443, 0.124],
        [-0.075, 2.52, 0.117],
        [0, 2.594, 0.115],
      ];
      for (let i = 1; i < cable.length; i++)
        rod(cable[i - 1], cable[i], 0.009, black, 6);
    }
  }
  function signal() {
    pedestrianSignal();
    regulatorySign();
    foot(0, 0);
    turn(0, 0, [
      [0.05, 0.137],
      [0.29, 0.122, iron],
      [5.87, 0.082, iron],
      [5.899, 0.047, zinc],
      [5.905, 0.004, zinc],
    ]);
    rod([0, 5.65, 0], [4.66, 5.618, 0], 0.074, iron, N, metal, 0.049);
    rod(
      [4.65, 5.618, 0],
      [4.69, 5.618, 0],
      0.054,
      zinc,
      hi ? 12 : 4,
      satin,
      0.018,
    );
    rod([0, 5.07, 0], [1.12, 5.64, 0], 0.035, iron);
    for (const y of [1.18, 4.98, 5.64])
      rod([0, y, 0], [0, y + 0.078, 0], y < 2 ? 0.127 : 0.102, zinc);
    box(1.805, 4.335, -0.14, 2.423, 1.037, 0.062, zinc, metal);
    for (const x of [0.754, 2.853]) {
      rod([x, 4.385, -0.089], [x, 5.66, -0.055], 0.035, zinc);
      if (hi)
        for (let y of [4.54, 5.13])
          box(x, y, -0.071, 0.103, 0.052, 0.065, iron, metal);
    }
    m.face(
      [2.99, 5.351, -0.173],
      [0.62, 5.351, -0.173],
      [0.62, 4.354, -0.173],
      [2.99, 4.354, -0.173],
      [1, 1, 1],
      3,
    );
    box(4.074, 5.053, -0.136, 1.398, 0.5, 0.151, black, metal);
    box(4.074, 5.078, -0.229, 1.365, 0.45, 0.043, [0.082, 0.087, 0.092], metal);
    // The thin perimeter of the folded aluminium housing catches sky light.
    for (const y of [5.051, 5.535])
      box(4.074, y, -0.217, 1.394, 0.018, 0.028, [0.175, 0.186, 0.212], metal);
    for (let x of [3.66, 4.473])
      rod([x, 5.11, -0.04], [x, 5.64, -0.04], 0.029, zinc);
    for (let i = 0; i < 3; i++) {
      const x = 3.656 + i * 0.418,
        y = 5.304,
        n = hi ? 32 : 12;
      rod([x, y, -0.241], [x, y, -0.277], 0.175, iron, n);
      disc(x, y, -0.277, 0.175, black, n, true);
      disc(
        x,
        y,
        -0.28,
        0.145,
        i === 2
          ? [0.015, 0.87, 0.515]
          : i === 1
            ? [0.114, 0.073, 0.052]
            : [0.107, 0.042, 0.036],
        n,
        true,
      );
      // Half cylindrical hoods project above the three signal lenses.
      function lip(a, front) {
        return [
          x + 0.164 * Math.cos(a),
          y + 0.164 * Math.sin(a),
          front ? -0.38 - 0.141 * Math.sin(a) : -0.266,
        ];
      }
      for (let j = 0; j < n / 2; j++) {
        let a = (tau * j) / n,
          b = (tau * (j + 1)) / n;
        m.face(lip(a, 0), lip(b, 0), lip(b, 1), lip(a, 1), iron, metal);
      }
      if (hi) {
        for (let j = 0; j < n / 2; j++) {
          const a = (tau * j) / n,
            b = (tau * (j + 1)) / n;
          rod(lip(a, 1), lip(b, 1), 0.0048, zinc, 5, satin);
        }
        const lens =
          i === 0
            ? [0.152, 0.041, 0.037]
            : i === 1
              ? [0.161, 0.114, 0.033]
              : [0.071, 0.846, 0.517];
        for (let row = 0; row < 3; row++) {
          const radius = 0.134 - row * 0.039;
          for (let u = 0; u < 24; u++) {
            const a = (tau * (u + row * 0.5)) / 24;
            disc(
              x + radius * Math.sin(a),
              y + radius * Math.cos(a),
              -0.282,
              0.0061,
              lens,
              6,
              true,
            );
          }
        }
        // Vents and mounting feet on the reverse of the signal housing.
        for (let j = 0; j < 6; j++)
          box(x, 5.184 + j * 0.035, -0.056, 0.254, 0.012, 0.023, iron, satin);
        box(x, 5.152, -0.031, 0.288, 0.016, 0.091, zinc, satin);
        box(x, 5.402, -0.031, 0.288, 0.016, 0.091, zinc, satin);
      }
      if (i === 2) {
        m.bulb([x, y, -0.301], [0.026, 1.92, 0.91], 2.28, 6);
        if (hi)
          for (let u = -5; u <= 5; u++)
            for (let v = -5; v <= 5; v++) {
              if (u * u + v * v <= 27)
                disc(
                  x + 0.025 * u,
                  y + 0.025 * v,
                  -0.283,
                  0.008,
                  [0.31, 1.63, 0.99],
                  5,
                  true,
                );
            }
      }
    }
    if (hi) {
      // Exposed rear harness. Each span hangs between two saddle clamps.
      const harness = [0.073, 0.754, 1.58, 2.213, 2.853, 3.66, 4.473];
      for (let i = 1; i < harness.length; i++) {
        const a = harness[i - 1],
          b = harness[i];
        const catenary = (t) => {
          const x = a + (b - a) * t;
          return [
            x,
            5.634 - x * 0.00688 - (b - a) * 0.34 * t * (1 - t),
            0.075 + 0.018 * Math.sin(Math.PI * t),
          ];
        };
        for (let j = 0; j < 6; j++)
          rod(catenary(j / 6), catenary((j + 1) / 6), 0.011, black, 5, satin);
        rod(
          [b - 0.01, 5.65 - b * 0.00688, 0],
          [b + 0.01, 5.65 - b * 0.00688, 0],
          0.089,
          zinc,
          14,
          satin,
        );
      }
      const tail = [
        [4.473, 5.6, 0.075],
        [4.5, 5.39, 0.099],
        [4.4, 5.294, 0.116],
        [4.29, 5.268, 0.098],
        [4.247, 5.303, 0.061],
        [4.247, 5.308, -0.064],
      ];
      for (let j = 1; j < tail.length; j++)
        rod(tail[j - 1], tail[j], 0.012, black, 6, satin);
      box(
        -0.066,
        1.327,
        0.078,
        0.26,
        0.402,
        0.216,
        [0.17, 0.165, 0.153],
        metal,
      );
      for (let j = 0; j < 7; j++)
        box(-0.199, 1.409 + j * 0.025, 0.078, 0.012, 0.01, 0.149, black);
      rod([0, 1.6, 0.124], [0, 4.879, 0.095], 0.016, black);
      rod([0, 4.879, 0.095], [0, 5.554, 0.094], 0.016, black, 6, satin);
      rod([0, 5.554, 0.094], [0.022, 5.613, 0.093], 0.016, black, 6, satin);
      rod(
        [0.022, 5.613, 0.093],
        [harness[0], 5.633, 0.075],
        0.016,
        black,
        6,
        satin,
      );
      // Tension clips for the Mido-suji nameplate and galvanised straps
      // around the arm. Small geometric rims keep the silhouette distinct.
      for (let x of [0.754, 2.853, 3.66, 4.473]) {
        const y = 5.65 - (0.03 * x) / 4.36;
        rod([x - 0.036, y, 0], [x + 0.036, y, 0], 0.084, iron, 20, satin);
        for (let y0 of [y - 0.024, y + 0.024])
          disc(x, y0, -0.086, 0.008, zinc, 6, true, metal);
      }
      for (let y of [4.345, 5.358]) {
        box(1.805, y - 0.009, -0.174, 2.425, 0.018, 0.018, zinc, satin);
      }
      for (let x of [0.609, 3.001]) {
        box(x, 4.346, -0.176, 0.02, 1.005, 0.022, zinc, satin);
      }
      for (let i = 0; i < 13; i++) {
        const y = 1.77 + 0.24 * i;
        rod([0, y, 0], [0, y + 0.012, 0], 0.13 - 0.003 * i, zinc, 14, satin);
      }
      for (let x of [3.47, 4.677])
        for (let y of [5.102, 5.477]) disc(x, y, -0.26, 0.014, zinc, 8, true);
    }
  }
  // Separate four-metre link. The half-collars are stacked when two bars
  // share a cone; no component relies on an adjacent instance for support.
  function coneBar() {
    const blue = [0.059, 0.214, 0.652],
      white = [0.925, 0.911, 0.827],
      rubber = [0.06, 0.079, 0.138];
    const point = (z, a, r) => [
      r * Math.cos(a),
      0.607 +
        (0.03 * z) / 4 -
        0.011 * Math.sin((Math.PI * z) / 4) +
        r * Math.sin(a),
      z,
    ];
    const segments = hi ? 24 : 6,
      bands = 23;
    for (let end of [0, 1]) {
      const z = 4 * end,
        y = end ? 0.637 : 0.607,
        s = end ? -1 : 1;
      const outer = end ? 0.05 : 0.055,
        inner = end ? 0.036 : 0.041;
      const n = hi ? 28 : 8;
      const ring = (i, r, h) => [
        r * Math.cos((tau * i) / n),
        y + h,
        z + r * Math.sin((tau * i) / n),
      ];
      for (let i = 0; i < n; i++)
        for (let [r, h, t, k] of [
          [outer, -0.011, outer, 0.011],
          [outer, 0.011, inner, 0.011],
          [inner, 0.011, inner, -0.011],
          [inner, -0.011, outer, -0.011],
        ]) {
          m.face(
            ring(i, r, h),
            ring(i + 1, r, h),
            ring(i + 1, t, k),
            ring(i, t, k),
            rubber,
            satin,
          );
        }
      rod(
        [0, y, z + s * 0.049],
        [0, y, z + s * 0.118],
        0.022,
        rubber,
        n,
        satin,
      );
      if (hi)
        for (let c of [0.065, 0.077, 0.089, 0.107])
          rod(
            [0, y, z + s * c],
            [0, y, z + s * (c + 0.005)],
            0.024,
            blue,
            16,
            satin,
          );
    }
    const lo = 0.113,
      span = 4 - 2 * lo;
    const stripe = (j, a) => {
      const f = lo + (span * j) / bands;
      return j === 0 || j === bands ? f : f + 0.013 * Math.cos(a);
    };
    for (let j = 0; j < bands; j++)
      for (let k = 0; k < segments; k++) {
        const a = (tau * k) / segments,
          b = (tau * (k + 1)) / segments;
        const edge = (v, t) => point(stripe(v, t), t, 0.018);
        m.face(
          edge(j, a),
          edge(j, b),
          edge(j + 1, b),
          edge(j + 1, a),
          // Reflective banding on the barriers (UboOhrveZzE, 07:00).
          // The upper edge catches more light, the underside is in shadow.
          mul(j % 2 ? white : blue, 0.97 + 0.28 * Math.sin((a + b) * 0.5)),
          satin,
        );
      }
    if (hi)
      for (const end of [0, 1]) {
        // Pinned rubber end sleeves where the tubes meet the collar.
        const s = end ? -1 : 1,
          z = end ? 3.947 : 0.053,
          y = end ? 0.637 : 0.607;
        rod([-0.023, y, z], [0.023, y, z], 0.005, zinc, 8);
        for (const side of [-1, 1]) {
          rod([0.021 * side, y, z], [0.025 * side, y, z], 0.008, zinc, 6);
          rod(
            [0.025 * side, y, z],
            [0.026 * side, y, z],
            0.008,
            iron,
            6,
            satin,
            0.0006,
          );
          rod(
            [0.018 * side, y - 0.007, z],
            [0.019 * side, y + 0.005, z + s * 0.052],
            0.003,
            rubber,
            5,
            satin,
          );
        }
      }
    if (hi) {
      // End stops for the sliding insert. Each narrow ring follows
      // the sag and slope of this four-metre link.
      for (const z of [0.121, 0.135, 3.867, 3.881]) {
        for (let i = 0; i < segments; i++) {
          const a = (tau * i) / segments,
            b = (tau * (i + 1)) / segments;
          m.face(
            point(z, a, 0.019),
            point(z, b, 0.019),
            point(z + 0.005, b, 0.019),
            point(z + 0.005, a, 0.019),
            rubber,
            satin,
          );
        }
      }
    }
    if (hi)
      for (let j = 1; j < bands; j++)
        for (let k = 0; k < segments; k++) {
          const a = (tau * k) / segments,
            b = (tau * (k + 1)) / segments;
          const fold = (t, d) => point(stripe(j, t) + d, t, 0.01849);
          m.face(
            fold(a, -0.001),
            fold(b, -0.001),
            fold(b, 0.001),
            fold(a, 0.001),
            [0.3, 0.38, 0.64],
            satin,
          );
        }
  }
  function cone() {
    // Blue cones carry a dark recycled rubber weight, two broad retroreflective
    // wraps and a hollow socket at their peak.
    const blue = [0.047, 0.247, 0.756],
      white = [1.057, 1.051, 1.002],
      base = [0.039, 0.041, 0.055];
    for (const [h, w, d, k] of [
      [0.004, 0.183, 0.024, 0.035],
      [0.028, 0.177, 0.012, 0.034],
      [0.04, 0.167, 0.019, 0.027],
    ]) {
      const edge = [
        [-w + k, -w],
        [w - k, -w],
        [w, -w + k],
        [w, w - k],
        [w - k, w],
        [-w + k, w],
        [-w, w - k],
        [-w, -w + k],
      ];
      for (let i = 0; i < 8; i++) {
        const [a, b] = edge[i],
          [c, e] = edge[(i + 1) % 8];
        m.face(
          [a, h, b],
          [c, h, e],
          [c, h + d, e],
          [a, h + d, b],
          mul(base, 0.81 + i * 0.061),
        );
        tri([0, h + d, 0], [a, h + d, b], [c, h + d, e], mul(base, 1.3));
      }
    }
    const n = hi ? 56 : 12;
    turn(
      0,
      0,
      [
        [0.059, 0.151],
        [0.076, 0.151, blue],
        [0.081, 0.14, blue],
        [0.282, 0.103, blue],
        [0.381, 0.084, white],
        [0.49, 0.065, blue],
        [0.579, 0.048, white],
        [0.677, 0.03, blue],
        [0.691, 0.03, blue],
        [0.698, 0.024, blue],
        [0.699, 0.016, blue],
        [0.661, 0.016, black],
      ],
      n,
      0,
    );
    disc(0, 0.661, 0, 0.016, black, n);
    // Physical seam where each retroreflective wrap overlaps. Two thin
    // bands overlap the blue substrate without displacing its profile.
    if (hi) {
      const tape = [0.862, 0.866, 0.897],
        fold = [0.546, 0.563, 0.589];
      for (const [y0, y1, r0, r1] of [
        [0.282, 0.381, 0.103, 0.084],
        [0.49, 0.579, 0.065, 0.048],
      ]) {
        for (let i = 0; i < 4; i++) {
          const p = (t, a, r) => {
            const radius = r0 + (r1 - r0) * t + r;
            return [
              Math.cos(a) * radius,
              y0 + (y1 - y0) * t,
              Math.sin(a) * radius,
            ];
          };
          const t = i / 4,
            u = (i + 1) / 4;
          const a = -1.81 + 0.04 * t,
            b = -1.81 + 0.04 * u;
          for (const [f, g, r, h, c] of [
            [0, 0.019, 0.0008, 0.0019, fold],
            [0.019, 0.076, 0.0019, 0.0016, tape],
            [0.076, 0.084, 0.0016, 0.0005, fold],
          ]) {
            m.face(
              p(t, a + f, r),
              p(t, a + g, h),
              p(u, b + g, h),
              p(u, b + f, r),
              c,
              satin,
            );
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        const a = (tau * i) / 4;
        const local = (d, r, h) => [
          Math.cos(a) * r - Math.sin(a) * d,
          h,
          Math.sin(a) * r + Math.cos(a) * d,
        ];
        for (let j = -3; j <= 3; j++) {
          const d = 0.027 * j;
          m.face(
            local(d - 0.006, 0.171, 0.006),
            local(d + 0.006, 0.171, 0.006),
            local(d + 0.006, 0.187, 0.027),
            local(d - 0.006, 0.187, 0.027),
            [0.086, 0.092, 0.106],
            satin,
          );
        }
      }
    }
    // The moulded blue shell is smooth. Pigment and tape have separate
    // reflectance, with a band of grime just above the rubber skirt.
    for (let i = 0; i < m.tri.length; i += 9) {
      const x = m.tri[i],
        y = m.tri[i + 1],
        z = m.tri[i + 2];
      if (y < 0.059 || m.tri[i + 5] < 0.7) continue;
      m.tri[i + 8] = satin;
      const t = Math.atan2(z, x);
      const gain =
        1 -
        0.36 * Math.exp(-Math.max(0, y - 0.079) * 18) +
        0.063 * Math.sin(7 * t + 3 * y) +
        0.051 * Math.sin(17 * t - 11 * y);
      for (let j = 3; j <= 5; j++) m.tri[i + j] *= gain;
    }
    if (hi) {
      for (let i = 0; i < 40; i++) {
        const a = (i * tau) / 40,
          b = ((i + 0.5) * tau) / 40;
        const p = (t, r, h) => [r * Math.cos(t), h, r * Math.sin(t)];
        m.face(
          p(a, 0.127, 0.083),
          p(b, 0.127, 0.083),
          p(b, 0.155, 0.065),
          p(a, 0.155, 0.065),
          mul(blue, 0.68 + R() * 0.28),
          satin,
        );
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * tau) / 4,
          u = Math.cos(a),
          v = Math.sin(a);
        for (let j = -5; j <= 5; j++) {
          const d = 0.024 * j;
          const x = u * 0.158 - v * d,
            z = v * 0.158 + u * d;
          rod(
            [x - 0.009 * u, 0.059, z - 0.009 * v],
            [x + 0.006 * u, 0.059, z + 0.006 * v],
            0.0026,
            [0.087, 0.099, 0.137],
            5,
            0,
          );
        }
        // Pressed lugs let the rubber weight lift away from the shell.
        // Shallow recesses and a moulded lip surround each corner.
        const cx = 0.126 * (u - v),
          cz = 0.126 * (u + v);
        disc(cx, 0.0595, cz, 0.016, black, 12);
        turn(
          cx,
          cz,
          [
            [0.059, 0.017],
            [0.062, 0.014, base],
            [0.0625, 0.01, [0.105, 0.121, 0.147]],
            [0.06, 0.008, black],
          ],
          12,
          0,
        );
        // A single narrow longitudinal weld in the molded cone wall.
        if (!i)
          rod(
            [0.14, 0.081, 0],
            [0.03, 0.677, 0],
            0.00145,
            [0.119, 0.267, 0.487],
            4,
            0,
          );
      }
    }
    if (hi)
      for (let y of [0.282, 0.381, 0.49, 0.579]) {
        const r = 0.14 - (y - 0.081) * 0.184;
        rod(
          [0, y - 0.001, 0],
          [0, y + 0.002, 0],
          r + 0.0016,
          [0.495, 0.557, 0.651],
          n,
          0,
        );
      }
  }
  function arch() {
    // Osaka City Hall promenade: lattice portal, paired scrolls framing a
    // central snow crystal, and two smaller hanging crystals on the shoulders.
    const truss = [0.51, 0.54, 0.612],
      edge = [0.66, 0.68, 0.709];
    // A single LED sits at each shared junction of the snowflake arms.
    // Coincident sprites otherwise clip to white and shimmer in motion.
    const sites = new Set();
    function lit(a, b, r = 0.013, pitch = 0.069) {
      if (hi) rod(a, b, r, edge, 6);
      const n = Math.ceil(Math.hypot(...a.map((q, i) => q - b[i])) / pitch);
      for (let i = 0; i < n; i++) {
        const p = lerp(a, b, i / n);
        const key = p.map((x) => Math.round(x * 1000)).join();
        if (sites.has(key)) continue;
        sites.add(key);
        const sparkle = 0.91 + 0.15 * Math.sin(11.73 * p[0] + 28.8 * p[1]);
        m.bulb(p, mul([1.185, 1.18, 1.246], sparkle), hi ? 0.135 : 0.146);
      }
    }
    for (let s of [-1, 1]) {
      const x = s * 2.145;
      box(x, 0.016, 0, 0.62, 0.1, 0.662, slate);
      // The white ballast covers, curved filigree and offset scrolls are
      // based on the promenade arch in UboOhrveZzE at 02:40.
      box(x, 0.116, 0, 0.4, 0.39, 0.42, [0.68, 0.585, 0.46], satin);
      if (hi) {
        box(x, 0.503, 0, 0.417, 0.021, 0.425, edge, metal);
        for (const sign of [-1, 1]) {
          for (const depth of [-1, 1]) {
            const u = x + sign * 0.266,
              v = depth * 0.264;
            rod([u, 0.003, v], [u, 0.111, v], 0.018, zinc, 8);
            rod([u, 0.002, v], [u, 0.012, v], 0.042, iron, 10);
            rod([u, 0.113, v], [u, 0.138, v], 0.025, zinc, 6);
            disc(u, 0.138, v, 0.025, zinc, 6, false, metal);
          }
          // Continuous arch from the inside foot of the first bay to the
          // upper scroll, where the steel leaves meet the silver stem.
          const side = (t) => [
            x + sign * (0.189 * Math.sin(Math.PI * t) + 0.011),
            0.482 + 1.938 * t,
            -0.252,
          ];
          for (let i = 0; i < 21; i++)
            rod(side(i / 21), side((i + 1) / 21), 0.008, edge, 5, satin);
          rod(
            side(0),
            [x + sign * 0.011, 0.505, -0.208],
            0.008,
            edge,
            5,
            satin,
          );
          rod(side(1), [x, 2.353, -0.207], 0.008, edge, 5, satin);
          for (const center of [0.758, 1.396]) {
            const curve = (t) => {
              const r = 0.184 - 0.149 * t,
                a = t * 1.19 * tau;
              return [
                x + sign * (0.092 - r * Math.cos(a) * 0.46),
                center + 0.176 + r * Math.sin(a),
                -0.235,
              ];
            };
            let last = [x + sign * 0.009, center, -0.216];
            for (let i = 0; i <= 22; i++) {
              const p = curve(i / 22);
              rod(last, p, 0.009, edge, 5, satin);
              last = p;
            }
          }
        }
      }
      // An illuminated return loop wraps the outside shoulder, joined
      // to the filigree by a curved stay as in the Nakanoshima reference.
      const loop = (t) => [
        x + s * (0.014 + 0.335 * Math.sin(t * Math.PI)),
        1.715 + t * 1.005,
        -0.268,
      ];
      for (let n = 0; n < 21; n++)
        lit(loop(n / 21), loop((n + 1) / 21), 0.009, 0.057);
      if (hi) {
        rod(loop(0), [x, 1.715, -0.207], 0.008, truss, 5);
        rod(loop(1), [x, 2.662, -0.202], 0.011, truss, 5);
      }
      for (const dir of [-1, 1]) {
        let last = [s * 0.416, 3.041, 0];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24,
            r = 0.167 - 0.141 * t,
            a = t * tau * 1.3;
          const p = [
            s * (0.418 + dir * (0.167 - r * Math.cos(a))),
            3.154 + r * Math.sin(a),
            -0.224,
          ];
          if (i || dir === 1) lit(last, p, 0.009, 0.051);
          last = p;
        }
      }
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          rod(
            [x + a * 0.211, 0.112, b * 0.207],
            [x + a * 0.211, 2.695, b * 0.207],
            0.022,
            truss,
            hi ? 8 : 4,
          );
          if (hi || b < 0)
            for (let j = 0; j < 4; j++) {
              const y = 0.12 + j * 0.638;
              rod(
                [x + a * 0.211, y, b * 0.207],
                [x - a * 0.211, y + 0.638, b * 0.207],
                0.012,
                truss,
                hi ? 5 : 3,
              );
              if (hi)
                rod(
                  [x + a * 0.211, y, b * 0.207],
                  [x + a * 0.211, y + 0.638, -b * 0.207],
                  0.012,
                  truss,
                  5,
                );
            }
        }
      for (let j = 1; j <= 4; j++) {
        const y = 0.12 + j * 0.638;
        for (let side of [-1, 1]) {
          rod(
            [x - 0.211, y, side * 0.207],
            [x + 0.211, y, side * 0.207],
            0.019,
            truss,
            hi ? 6 : 3,
          );
          if (hi)
            rod(
              [x + side * 0.211, y, -0.207],
              [x + side * 0.211, y, 0.207],
              0.019,
              truss,
              6,
            );
        }
      }
      const far = [x + s * 0.21, 2.689, 0],
        near = [x - s * 0.21, 2.689, 0];
      const pole = [0, 3.122, 0],
        peak = [0, 3.018, 0];
      for (let [a, b] of [
        [far, pole],
        [near, peak],
        [
          [x, 2.312, 0],
          [0, 3.088, 0],
        ],
      ]) {
        rod(a, b, 0.022, truss, hi ? 6 : 3);
        lit(a, b);
      }
      for (let j = 0; j < 12; j++) {
        const a = lerp(near, peak, j / 12),
          b = lerp(far, pole, (j + 1) / 12);
        if (hi) {
          rod(a, b, 0.009, truss, 6);
          let mid = lerp(a, b, 0.5),
            right = lerp(near, peak, (j + 1) / 12);
          // The two halves meet at the ridge. Draw its vertical tie once.
          if (j !== 11 || s > 0) rod(b, right, 0.009, truss, 6);
          rod(mid, [mid[0], mid[1], -0.16], 0.007, truss, 5);
        }
      }
      // Silver hanging chain beneath the main pair of upper curls.
      // A second, unlit chain attaches it to the front face of the truss.
      const swag = (t) => [
        s * (0.537 + 1.007 * t),
        3.086 - 0.143 * t - 0.246 * Math.sin(t * Math.PI),
        -0.247,
      ];
      for (let j = 0; j < 20; j++)
        lit(swag(j / 20), swag((j + 1) / 20), 0.006, 0.046);
      if (hi)
        for (let k = 0; k < 4; k++) {
          const a = swag(k / 3);
          rod(
            a,
            [a[0], 3.122 - (0.433 * s * a[0]) / 2.355, 0],
            0.005,
            truss,
            5,
            satin,
          );
        }
      for (let i = 0; i < 2; i++) {
        let last;
        const cx = i ? x : 1.126 * s,
          cy = i ? 2.27 : 2.998;
        for (let j = 0; j <= 36; j++) {
          const t = j / 36,
            a = t * tau * 1.32,
            r = (1 - t) * 0.349 + 0.077;
          const p = [cx + s * r * Math.cos(a), cy + r * Math.sin(a), -0.24];
          if (last) lit(last, p, 0.008, 0.056);
          if (hi && !j) {
            // Lugs fixing the two large spirals to the suspended chain
            // and the outer loop. Bolt each one at its free end.
            const linked = i ? loop((cy - 1.715) / 1.005) : swag(1);
            rod(p, linked, 0.009, edge, 6, satin);
            rod(p, [p[0], p[1], p[2] - 0.016], 0.013, edge, 6, satin);
            disc(p[0], p[1], p[2] - 0.016, 0.013, zinc, 6, true, metal);
          }
          last = p;
        }
      }
    }
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.553,
        y = i === 0 ? 2.805 : 2.44,
        r = i === 0 ? 0.35 : 0.24;
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6;
        const point = (n, b = 0) => [
          x + r * (n * Math.sin(a) + b * Math.cos(a)),
          y + r * (n * Math.cos(a) - b * Math.sin(a)),
          -0.276,
        ];
        lit(point(0), point(1), 0.013, 0.046);
        if (hi) {
          const end = point(1);
          rod(end, [end[0], end[1], -0.292], 0.017, edge, 6, satin, 0.013);
          disc(end[0], end[1], -0.293, 0.013, ice, 6, true, emit);
        }
        for (let s of [-1, 1])
          lit(point(0.53), point(0.76, s * 0.22), 0.01, 0.042);
      }
      if (hi) {
        const beamY = 3.122 - (0.433 * Math.abs(x)) / 2.355;
        rod([x, beamY, 0], [x, beamY, -0.276], 0.009, truss, 6);
        rod([x, beamY, -0.276], [x, y + r, -0.276], 0.005, truss, 6);
        if (i !== 0) {
          const a = x * 1.153;
          // A second diagonal suspension wire holds each small hanging
          // star on the inner corners of the inclined crossbar.
          rod(
            [a, 3.122 - (0.433 * Math.abs(a)) / 2.355, 0],
            [x + i * 0.208, y + 0.12, -0.276],
            0.0035,
            truss,
            5,
            satin,
          );
        }
        for (let j = 0; j < 12; j++) {
          const angle = (tau * j) / 12;
          const p = (a, r) => [
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
            -0.273,
          ];
          tri(
            p(angle, 0.072),
            p(angle + tau / 12, 0.072),
            [x, y, -0.297],
            mul(ice, 0.6 + 0.35 * Math.sin(angle)),
            satin,
          );
        }
      }
      m.bulb([x, y, -0.294], ice, 0.27, 6);
    }
  }
  function weathered() {
    // Enamelled poles are powder-coated, with bare metal confined to fittings.
    for (let i = 8; i < m.tri.length; i += 9) {
      if (m.tri[i] === metal && m.tri[i - 5] < 0.155) m.tri[i] = satin;
      if (m.tri[i] !== satin && m.tri[i] !== metal) continue;
      // Salt flecks and a damp lower collar are fixed in local coordinates.
      const x = m.tri[i - 8],
        y = m.tri[i - 7],
        z = m.tri[i - 6];
      const patina =
        0.5 +
        0.31 * Math.sin(35 * x + 11 * y) +
        0.19 * Math.cos(z * 61 - y * 4);
      const fade = 1 - 0.25 * Math.exp(-y * 4.3) + 0.126 * (patina - 0.5);
      m.tri[i - 5] *= fade;
      m.tri[i - 4] *= fade + 0.031 * patina;
      m.tri[i - 3] *= fade + 0.046 * patina;
    }
  }
  switch (type) {
    case "rail":
      rail(true);
      break;
    case "barrier":
      rail(false);
      break;
    case "lamp":
      lamp();
      weathered();
      break;
    case "arch":
      arch();
      break;
    case "sign":
      signal();
      weathered();
      break;
    case "coneBar":
      coneBar();
      break;
    case "cone":
      cone();
      break;
    default:
      throw new Error("Unknown street prop " + type);
  }
  return m;
}
