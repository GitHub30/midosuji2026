// Ginkgo biloba. Positions are metres in the tree's local coordinate system.
// Each level shares its skeleton, leaf attachment points and bulb positions.
import { mesh, rng } from "./geometry.js?v=8";

const TAU = 2 * Math.PI;
const add = (a, b, t = 1) => [
  a[0] + b[0] * t,
  a[1] + b[1] * t,
  a[2] + b[2] * t,
];
const scale = (v, s) => [v[0] * s, v[1] * s, v[2] * s];
const unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mix = (a, b, t) => add(a, add(b, a, -1), t);
const radial = (angle, up = 0) => [Math.cos(angle), up, Math.sin(angle)];
const gray = [0.201, 0.157, 0.116];
const rubber = [0.033, 0.032, 0.046];

// Bake the contribution of the installed strings into the bark and foliage.
// Quarter-metre cells cover the crown. Trilinear splatting and sampling use
// the same kernel, so neighbouring corners never see a hard cell boundary.
// All LODs use the full set of lamps, even when drawing a cheaper subset.
function canopyLight() {
  const grid = new Float32Array(64 * 64 * 80);
  function sample(x, y, z, energy = 0) {
    const u = 32 + x * 4,
      v = y * 4,
      w = 32 + z * 4;
    if (u < 0 || u >= 63 || w < 0 || w >= 63 || v < 0 || v >= 79) return 0;
    const i = u | 0,
      j = v | 0,
      k = w | 0;
    const a = u - i,
      b = v - j,
      c = w - k;
    const start = i + 64 * k + 4096 * j;
    let sum = 0;
    for (let h = 0; h < 2; h++) {
      const row = start + 4096 * h;
      const q = h ? b : 1 - b;
      for (let l = 0; l < 2; l++) {
        const t = q * (l ? c : 1 - c),
          index = row + 64 * l;
        if (energy) {
          grid[index] += energy * t * (1 - a);
          grid[index + 1] += energy * t * a;
        } else sum += t * ((1 - a) * grid[index] + a * grid[index + 1]);
      }
    }
    return sum;
  }
  function bake(t) {
    for (let i = 0; i < t.length; i += 9) {
      const k = t[i + 8];
      if (k !== 5 && k !== 9) continue;
      const y = t[i + 1];
      const e = y > 1.51 ? sample(t[i], y, t[i + 2]) : 0;
      const bounce = e / (0.88 + e);
      // Keep a dark inner crown between the strings. A second, narrower
      // falloff lifts the translucent edges of leaves immediately at LEDs.
      const margin = k === 9 ? t[i + 6] : 0;
      const rim = margin * bounce * bounce;
      const gain =
        k === 9 ? 0.77 + 0.71 * bounce + 0.47 * rim : 1.08 + 0.71 * bounce;
      const fill = (k === 9 ? 0.087 : 0.076) * bounce + 0.09 * rim;
      // Warm shop front bounce on the unlit part of the bole.
      const base = k === 5 ? 0.036 * Math.max(0, 1 - y / 4) : 0;
      t[i + 3] = t[i + 3] * gain + fill + base;
      t[i + 4] = t[i + 4] * gain + fill + base * 0.76;
      t[i + 5] = t[i + 5] * gain + fill + base * 0.52;
    }
  }
  return { sample, bake };
}

export function tree(seed, detail = 0) {
  const m = mesh(),
    near = detail === 0,
    far = detail === 2,
    spill = canopyLight();
  const skeleton = rng(seed),
    lamps = rng(seed + 881),
    trim = rng(seed + 4475),
    barkDetail = rng(seed + 1693),
    leaves = rng(seed + 9941);
  const lean = skeleton() * TAU,
    leanDir = radial(lean);
  const apex = 11.25 + skeleton() * 1.55,
    twist = skeleton() * TAU,
    spread = skeleton() - 0.5,
    diameter = 0.53 + skeleton() * 0.16,
    elbow = 2.41 + skeleton() * 0.66;
  const hue = Math.min(1, Math.max(0, leaves() * 2.7 - 1.36)),
    foliage = mix([0.286, 0.41, 0.092], [0.69, 0.429, 0.083], hue);
  // The lowest forks pull the leader off-axis. A change of direction above
  // the pollarded part keeps the trunk and crown from sharing one straight axis.
  function leader(y) {
    const offset = Math.max(0, y - elbow);
    const bend =
      0.127 * Math.min(y, elbow) -
      0.27 * Math.sin(Math.min(offset * 1.36, 2.55)) +
      0.04 * offset;
    const curl =
      0.048 * (Math.sin(1.62 * y + twist) - Math.sin(twist)) +
      0.24 * Math.sin(offset * 1.24 + twist) * Math.min(1, offset * 0.72);
    return add(
      add([0, y, 0], leanDir, bend),
      radial(lean + Math.PI * 0.5),
      curl,
    );
  }
  const trunkRadius = (y) =>
    diameter *
      0.5 *
      (1 - (0.94 * y) / apex) ** 0.84 *
      (1 + 0.04 * Math.sin(y * 4.25 + twist)) +
    0.159 * Math.exp(-y * 4.33) +
    0.053 * Math.exp(-5 * (y - elbow) ** 2);

  // Transport the section's local basis along the centreline. Adjacent
  // stretches share their end ring, including the natural bark corrugations.
  function sweep(
    path,
    radii,
    sides,
    bark,
    fluted = false,
    material = 5,
    bole = false,
  ) {
    let prev,
      tangent,
      across = [1, 0, 0];
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        y = p[1];
      tangent = unit(
        add(
          path[Math.min(i + 1, path.length - 1)],
          path[Math.max(i - 1, 0)],
          -1,
        ),
      );
      const along = unit(cross(tangent, across));
      across = unit(cross(along, tangent));
      const ring = [];
      for (let j = 0; j < sides; j++) {
        const a = (j * TAU) / sides;
        const u = add(scale(across, Math.cos(a)), along, Math.sin(a));
        const ridge = fluted
          ? 0.053 * Math.sin(a * 7 + 0.6 * y) +
            0.027 * Math.sin(a * 15 + Math.sin(2 * y)) +
            0.025 * Math.cos(a * 23 + 1.18 * y) -
            (bole
              ? 0.064 *
                Math.max(
                  0,
                  Math.cos(
                    21 * a +
                      1.57 * Math.sin(y * 1.33 + twist) +
                      0.7 * Math.sin(7 * a),
                  ),
                ) **
                  4
              : 0) +
            0.26 * Math.exp(-y * 2.22) * Math.cos(6 * a + twist)
          : 0;
        ring.push(add(p, u, radii[i] * (1 + ridge)));
      }
      if (prev)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides;
          const v = add(ring[j], p, -1);
          const a = ((j + 0.5) * TAU) / sides;
          // Long fissures stay in register with the ridges of the bole.
          // Their shadow grows deeper towards the damp root flare.
          const furrow = fluted
            ? 0.092 * Math.sin(a * 7 + 0.6 * y) +
              0.066 * Math.sin(a * 15 + Math.sin(2 * y)) +
              0.036 * Math.cos(a * 23 + 1.18 * y) -
              (bole
                ? 0.183 *
                  Math.max(
                    0,
                    Math.cos(
                      21 * a +
                        1.57 * Math.sin(y * 1.33 + twist) +
                        0.7 * Math.sin(7 * a),
                    ),
                  ) **
                    2
                : 0) -
              0.11 * Math.exp(-y * 3)
            : 0;
          const shade =
            0.78 + (0.28 * v[0]) / radii[i] + (0.12 * v[1]) / radii[i] + furrow;
          // A full circumference spans one texture period. Share the same
          // longitudinal coordinate at adjacent rings, even on inclined
          // segments, so grooves follow the bole instead of streaking
          // across faces tangent to the old world-space projection.
          const u0 = j / sides,
            u1 = (j + 1) / sides,
            v0 = path[i - 1][1] + 2,
            v1 = y + 2;
          m.face(
            prev[j],
            prev[k],
            ring[k],
            ring[j],
            scale(bark, shade),
            material,
            bole ? u1 : 1,
            bole ? v1 : 1,
            bole ? u0 : 0,
            bole ? v0 : 0,
          );
          // Irregular raised plates of old bark. Both ends of each plate
          // taper into the exact surface of its parent trunk segment.
          if (
            bole &&
            near &&
            y < 3.4 &&
            y - path[i - 1][1] > 0.06 &&
            barkDetail() < 0.59
          ) {
            const at = (s, h) => {
              const q = mix(
                mix(prev[j], prev[k], s),
                mix(ring[j], ring[k], s),
                h,
              );
              // Keep raised flakes and the bark visible beneath them in register.
              q.u = u0 + (u1 - u0) * s;
              q.v = v0 + (v1 - v0) * h;
              return q;
            };
            const from = at(
              0.18 + barkDetail() * 0.6,
              0.02 + barkDetail() * 0.18,
            );
            const to = at(0.18 + barkDetail() * 0.6, 0.8 + barkDetail() * 0.18);
            const normal = unit(v);
            const height = 0.003 + barkDetail() * 0.008;
            const mid = 0.31 + barkDetail() * 0.35;
            const center = at(0.48, mid);
            const peak = add(center, normal, height);
            peak.u = center.u;
            peak.v = center.v;
            const left = at(0.06, mid - 0.12),
              right = at(0.95, mid + 0.09);
            const plate = scale(bark, shade * (0.91 + barkDetail() * 0.33));
            triangle(from, peak, left, plate, 5);
            triangle(left, peak, to, scale(plate, 1.18), 5);
            triangle(from, right, peak, scale(plate, 0.57), 5);
            triangle(peak, right, to, scale(plate, 0.73), 5);
          }
        }
      prev = ring;
    }
  }
  function triangle(a, b, c, color, k = 9) {
    if (k !== 9) {
      for (const p of [a, b, c])
        m.tri.push(...p, ...color, p.u ?? 0, p.v ?? 0, k);
      return;
    }
    // Each face spans petiole to outer margin. The stem is shaded by
    // neighbouring leaves, with warmer, translucent edges near the lights.
    const [r, g, l] = color;
    m.tri.push(
      ...a,
      r * 0.71,
      g * 0.81,
      l * 0.74,
      0,
      0,
      k,
      ...b,
      r * 1.11,
      g * 1.067,
      l * 0.96,
      1,
      0,
      k,
      ...c,
      r * 1.13,
      g * 1.084,
      l,
      1,
      1,
      k,
    );
  }

  // Fan-shaped bilobed leaves grow in small whorls along each terminal
  // shoot. Their shared petiole starts at a point on the actual twig.
  function spray(tip, axis, size, base, tone, count) {
    // Sun-exposed whorls start turning amber before the sheltered leaves.
    // Keep the change coherent across a twig, with a little variation
    // between shoots. Colour does not depend on camera or level of detail.
    const outside = Math.min(1, Math.hypot(tip[0], tip[2]) / 4);
    const season = Math.max(
      0,
      Math.min(
        1,
        0.32 * outside +
          0.31 * Math.sin(tip[1] * 1.07 + twist) +
          0.22 * Math.sin(tip[0] * 1.72 + tip[2]) +
          0.12,
      ),
    );
    const color = scale(
      mix(foliage, [0.85, 0.61, 0.135], season),
      tone * (0.81 + 0.29 * outside),
    );
    const n = near ? count : 3;
    for (let i = 0; i < n; i++) {
      const a = base + i * 2.39996;
      const d = unit(
        add(radial(a, 0.85 * Math.sin(a * 2.58 + base) - 0.21), axis, 0.46),
      );
      const across = unit(cross(d, [0, 1, 0]));
      const normal = cross(across, d);
      const roll = 0.73 * Math.cos(3.2 * a);
      const width = add(scale(across, Math.cos(roll)), normal, Math.sin(roll));
      const len =
        size *
        (0.91 + 0.16 * Math.sin(6.14 * a)) *
        (near ? 1 : far ? 4.38 : 2.02);
      const petiole = near && i === 0;
      const origin = petiole ? add(tip, d, len * 0.155) : tip;
      const end = add(tip, d, len);
      const edge = add(end, d, -0.23 * len);
      const left = add(edge, width, -0.697 * len),
        right = add(edge, width, 0.703 * len);
      const translucent = 0.12 * normal[1] * Math.cos(roll);
      const albedo = scale(
        color,
        0.91 + translucent + 0.25 * Math.sin(4.36 * a),
      );
      if (near) {
        const fold = Math.sin(3.15 * a + tip[1]);
        // Highlight a curved petiole and the shaded notch on each leading leaf.
        if (petiole) {
          const ridge = add(tip, width, 0.0017);
          const toe = add(tip, width, -0.0017);
          const neck = add(origin, width, 0.0012);
          const stalk = scale(albedo, 0.68);
          m.face(ridge, neck, origin, toe, stalk, 9);
        }
        const middle = add(
          add(end, d, -(0.164 + 0.087 * fold) * len),
          normal,
          (0.108 + 0.069 * fold) * len,
        );
        const lobe1 = add(
            add(end, width, -0.33 * len),
            normal,
            fold * len * 0.084,
          ),
          lobe2 = add(add(end, width, 0.31 * len), normal, -fold * len * 0.081);
        if (i === 0 || i === 3) {
          // Unfurled leaves have a scalloped outer edge and paired folds.
          const fan = (s) =>
            add(
              add(add(end, width, s * len * 0.56), d, -len * 0.062),
              normal,
              -len * 0.096,
            );
          const l = fan(-1),
            r = fan(1);
          triangle(origin, left, l, scale(albedo, 0.78));
          triangle(origin, l, lobe1, scale(albedo, 1.09));
          triangle(origin, lobe2, r, scale(albedo, 0.88));
          triangle(origin, r, right, scale(albedo, 1.19));
        } else {
          triangle(origin, left, lobe1, scale(albedo, 0.84));
          triangle(origin, lobe2, right, scale(albedo, 0.94));
        }
        triangle(origin, lobe1, middle, albedo);
        triangle(origin, middle, lobe2, scale(albedo, 1.14));
      } else if (!far && i === 0) {
        const ridge = add(end, normal, len * 0.15);
        triangle(tip, left, ridge, scale(albedo, 0.88));
        triangle(tip, ridge, right, scale(albedo, 1.1));
      } else {
        // One coarser leaflet spans several short shoots at this distance.
        triangle(tip, left, add(right, d, len * 0.24), albedo);
      }
    }
  }

  // Ribbons retain actual attachment points at distance, including the
  // branchlets carrying the leaves. Keep the sharp tip on the centreline.
  function twig(a, b, width) {
    const u = unit(cross(add(b, a, -1), [0, 1, 0]));
    triangle(add(a, u, -width), add(a, u, width), b, gray, 5);
  }
  function bulb(p, radiance = 1) {
    // Dimmers are shared by short sections of wire. Give a few
    // points a brilliant core while keeping valleys between clusters.
    const zone =
      Math.sin(p[0] * 2.41 + p[2] * 1.57 + twist) *
      Math.cos(p[1] * 2.79 - p[0]);
    const brightness = (0.54 + lamps() * 1.04) * radiance * (1 + 0.24 * zone);
    const size = 0.078 + lamps() * 0.092;
    const star = lamps() > 0.974 ? 6 : 0;
    const chroma = lamps(),
      sample = lamps();
    spill.sample(p[0], p[1], p[2], brightness);
    // Prefer the brightest of the existing lamp positions at distance.
    // A single threshold keeps any far lamp present in both closer LODs.
    const importance = sample / Math.min(1.47, 0.69 + 0.267 * brightness);
    if ((far && importance > 0.145) || (!near && !far && importance > 0.407))
      return;
    const color = scale(
      [1, 0.812 + 0.273 * chroma, 0.703 + 0.404 * chroma],
      brightness,
    );
    m.bulb(p, color, size * (far ? 2.31 : near ? 1 : 1.402), star);
  }

  // Curved, flared trunk and short root buttresses.
  // Keep a centreline ring at every branch collar, even for the coarsest
  // tree. The upper trunk is slim enough to show a gap if one is skipped.
  const heights = near
    ? [
        0,
        0.08,
        0.18,
        0.26,
        0.39,
        0.55,
        0.64,
        0.79,
        0.91,
        1.03,
        1.14,
        1.25,
        1.37,
        1.5,
        1.65,
        1.8,
        1.91,
        2.06,
        2.18,
        2.36,
        9.58,
        apex,
      ]
    : far
      ? [0, 0.35, 9.58, apex]
      : [0, 0.24, 0.85, 1.7, 2.25, 9.58, apex];
  if (!far) heights.push(elbow);
  if (near) {
    // A pruned limb leaves an asymmetric rolled lip. The concentric rings
    // are recessed into the cut, not flat markings projected onto the bole.
    function scar(y, bearing, size) {
      const dir = radial(bearing),
        tangent = radial(bearing + Math.PI / 2);
      const slope = 0.36;
      const outward = unit(radial(bearing, slope));
      const up = cross(tangent, outward);
      const fore = add(leader(y), dir, trunkRadius(y) + size * 0.59);
      let prev;
      for (const [r, depth, tint] of [
        [1.48, -1.64, gray],
        [1.19, -0.49, scale(gray, 0.83)],
        [1, -0.14, gray],
        [0.85, 0.0, scale(gray, 1.28)],
        [0.74, -0.054, scale(gray, 0.71)],
        [0.69, -0.15, [0.123, 0.078, 0.047]],
        [0.53, -0.16, [0.39, 0.269, 0.163]],
        [0.48, -0.17, [0.289, 0.178, 0.093]],
        [0.27, -0.18, [0.36, 0.217, 0.117]],
        [0.22, -0.19, [0.245, 0.156, 0.111]],
      ]) {
        const ring = [];
        for (let i = 0; i < 17; i++) {
          const a = (TAU * i) / 17;
          const rad =
            r *
            size *
            (1 + 0.051 * Math.sin(5 * a + twist) + 0.092 * Math.sin(3 * a));
          const center = add(fore, outward, size * depth);
          ring.push(
            add(
              add(center, tangent, Math.cos(a) * rad),
              up,
              1.18 * Math.sin(a) * rad,
            ),
          );
        }
        if (prev)
          for (let i = 0; i < 17; i++) {
            const k = (i + 1) % 17;
            m.face(prev[i], ring[i], ring[k], prev[k], tint, 5);
          }
        prev = ring;
      }
      for (let i = 0; i < 17; i++)
        triangle(
          prev[i],
          add(fore, outward, -0.21 * size),
          prev[(i + 1) % 17],
          [0.26, 0.158, 0.082],
          5,
        );
    }
    scar(1.17, lean - 1.6, 0.055);
    scar(elbow - 0.28, lean + 1.08, 0.101);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + lean + Math.sin(i * 4.7 + twist) * 0.175;
      const w = radial(a);
      const reach = 1 + 0.19 * Math.cos(a * 2.17);
      sweep(
        [0.89, 0.61, 0.37, 0.19, 0.06, -0.065].map((y, j) =>
          add(
            add(
              leader(y * reach),
              w,
              [0.141, 0.21, 0.245, 0.33, 0.439, 0.627][j] * reach,
            ),
            radial(a + Math.PI / 2),
            0.075 * Math.sin(j * 0.77 + a),
          ),
        ),
        [0.04, 0.087, 0.104, 0.118, 0.096, 0.037],
        10,
        scale(gray, 0.81),
      );
    }
  }
  // Wide indigo tree wrap, separate from the narrow supply cable ties.
  // Use horizontal rings here so the buckle and gland stay flush to the band.
  function strap(y, h, offset, color, material) {
    const n = near ? 40 : far ? 6 : 10;
    const a = leader(y),
      b = leader(y + h);
    const r = trunkRadius(y) * 1.105 + offset;
    const s = trunkRadius(y + h) * 1.105 + offset;
    for (let i = 0; i < n; i++) {
      const u = radial((TAU * i) / n),
        v = radial((TAU * (i + 1)) / n);
      m.face(
        add(a, u, r),
        add(a, v, r),
        add(b, v, s),
        add(b, u, s),
        color,
        material,
      );
    }
  }
  strap(1.37, 0.174, 0.006, [0.065, 0.12, 0.255], 10);
  // The ochre windings below the first fork and the smaller blue
  // armband are visible separately in E7Vd0qT_2KU at 03:07. Follow
  // the changing centreline and tuck the short tail under the last turn.
  if (!far) {
    const linen = [0.411, 0.286, 0.164];
    const h = elbow - 0.372;
    if (!near) strap(h, 0.242, 0.022, linen, 10);
    else {
      const n = 134;
      let prev;
      for (let i = 0; i <= n; i++) {
        const phase = i / n;
        const a = TAU * 3.35 * phase + twist;
        const y = h + 0.176 * phase + 0.029 * Math.sin(a + lean);
        const u = radial(a);
        const section = [];
        for (const [rise, dr] of [
          [0, 0.006],
          [0.007, 0.012],
          [0.058, 0.005],
          [0.073, 0.007],
        ]) {
          const y0 = y + rise;
          section.push(
            add(
              leader(y0),
              u,
              trunkRadius(y0) * 1.096 +
                0.016 +
                0.005 * phase +
                dr +
                0.006 * Math.sin(7 * a + 0.26 * y),
            ),
          );
        }
        if (prev)
          for (let j = 1; j < section.length; j++) {
            const weave =
              0.914 + 0.058 * Math.sin(5 * a) + 0.054 * Math.sin(17 * a);
            m.face(
              prev[j - 1],
              section[j - 1],
              section[j],
              prev[j],
              scale(linen, weave * [0, 0.68, 1, 0.837][j]),
              10,
            );
          }
        prev = section;
      }
    }
  }
  if (!far) {
    const p = leader(1.46);
    const x = p[0],
      z = p[2] + trunkRadius(1.46) * 1.105;
    const buckle = [0.32, 0.307, 0.294];
    m.panel(x, 1.356, z + 0.032, 0.073, 0.204, 0.056, rubber);
    m.panel(x, 1.368, z + 0.094, 0.065, 0.18, 0.011, [0.69, 0.28, 0.041]);
    if (near) {
      // Amber identification tab, folded gasket and two plated fasteners.
      m.panel(x, 1.375, z + 0.107, 0.061, 0.164, 0.003, [0.711, 0.342, 0.087]);
      for (const side of [-1, 1]) {
        m.panel(x + 0.067 * side, 1.37, z + 0.098, 0.004, 0.176, 0.014, rubber);
        for (const y of [1.391, 1.526]) {
          const u = x + 0.047 * side;
          m.tube(
            [u, y, z + 0.108],
            [u, y, z + 0.113],
            0.0054,
            0.0053,
            buckle,
            8,
          );
          m.tube(
            [u, y, z + 0.113],
            [u, y, z + 0.114],
            0.0053,
            0.001,
            rubber,
            8,
          );
        }
      }
      for (const y of [1.372, 1.533])
        strap(y, 0.011, 0.009, [0.097, 0.198, 0.335], 10);
      // Rolled edges and a narrow woven stripe on the wide fabric band.
      for (const y of [1.386, 1.522])
        strap(y, 0.004, 0.009, [0.197, 0.318, 0.477], 10);
      for (const y of [0.43, 1.077, 1.878])
        strap(y, 0.016, 0.018, [0.11, 0.107, 0.117], 10);
      for (const s of [-1, 1]) {
        m.panel(x + s * 0.092, 1.383, z, 0.012, 0.143, 0.015, buckle);
        for (const y of [1.385, 1.53])
          m.tube(
            [x + s * 0.05, y, z + 0.102],
            [x + s * 0.05, y, z + 0.111],
            0.007,
            0.004,
            buckle,
            6,
          );
      }
      for (let j = 0; j < 5; j++)
        m.panel(
          x,
          1.407 + 0.022 * j,
          z + 0.112,
          j === 0 ? 0.022 : 0.039,
          0.006,
          0.002,
          [0.139, 0.073, 0.024],
        );
      // Feed enters the lower gland. The return curves back onto the bole
      // at the start of the helix, with a drip loop below the enclosure.
      const feed = [],
        line = [];
      for (let i = 0; i <= 20; i++) {
        const y = (1.235 * i) / 20;
        feed.push(
          add(
            leader(y),
            radial(1.95 + 0.062 * Math.cos(y * 6)),
            trunkRadius(y) * 1.094 + 0.011,
          ),
        );
      }
      feed.push(
        [x - 0.094, 1.214, z + 0.049],
        [x - 0.062, 1.195, z + 0.053],
        [x - 0.032, 1.225, z + 0.053],
        [x - 0.032, 1.362, z + 0.053],
      );
      line.push([x + 0.027, 1.55, z + 0.047], [x + 0.027, 1.622, z + 0.047]);
      for (let i = 0; i <= 6; i++) {
        const y = 1.67 + i * 0.04;
        line.push(
          add(leader(y), radial(Math.PI / 2), trunkRadius(y) * 1.083 + 0.014),
        );
      }
      for (const path of [feed, line])
        sweep(
          path,
          path.map(() => 0.012),
          6,
          rubber,
          false,
          10,
        );
      for (const [u, y] of [
        [-0.032, 1.327],
        [0.027, 1.559],
      ])
        m.tube(
          [x + u, y, z + 0.05],
          [x + u, y + 0.033, z + 0.05],
          0.022,
          0.021,
          buckle,
          8,
        );
    }
  }
  // Short ceramic seats and translucent caps resolve into physical fittings
  // when looking along the wire. The sprite is just beyond each lens.
  function diode(base, out) {
    const seat = add(base, out, 0.012),
      cap = add(base, out, 0.022);
    m.tube(base, seat, 0.0105, 0.0076, rubber, 4);
    const first = m.tri.length;
    m.tube(seat, cap, 0.0066, 0.0023, [0.83, 0.765, 0.716], 4);
    for (let i = first + 8; i < m.tri.length; i += 9) m.tri[i] = 11;
  }
  // Uneven helix above the power supply. The lower bole is left bare.
  let last;
  for (let i = 0; i <= 335; i++) {
    const t = i / 335,
      y = 1.91 + t * (apex - 1.91),
      a = t * TAU * 16.6 + 0.49 * Math.sin(t * 30) + Math.PI * 0.5;
    const offset = trunkRadius(y) * 1.083 + 0.014;
    const tip = add(leader(y), radial(a), offset);
    if (near && last) {
      if (y < 4.8) {
        m.tube(last, tip, 0.006, 0.006, rubber, 4);
        if (i % 2 === 0) diode(tip, radial(a));
        // Thin black clips straddle the wire. The post under the ferrule
        // follows both the spiral's pitch and the varying trunk radius.
        if (i % 5 === 3) {
          const direction = unit(add(tip, last, -1));
          const anchor = mix(last, tip, 0.5);
          const nickel = [0.253, 0.249, 0.236];
          m.tube(
            add(anchor, radial(a), -0.056),
            anchor,
            0.012,
            0.009,
            rubber,
            5,
          );
          m.tube(
            add(anchor, direction, -0.007),
            add(anchor, direction, 0.007),
            0.009,
            0.009,
            nickel,
            6,
          );
        }
      } else {
        const lift = [0, 0.008, 0];
        m.face(last, add(last, lift), add(tip, lift), tip, rubber);
      }
    }
    if (i % 2 === 0)
      bulb(
        add(tip, radial(a), y < 4.8 ? 0.024 : 0.017),
        y < elbow ? 0.38 : 1.04,
      );
    last = tip;
  }

  // Drops start at a real lamp on a long span. Their small bow leans in
  // a shared breeze, and each one ends in a slightly larger lensed star.
  // Stagger the existing light shader's pulse down the cable. No per-frame
  // CPU work and the same wave phase survives all distance transitions.
  function drop(anchor, side, phase) {
    const length = Math.min(anchor[1] - 3.86, 0.39 + 1.43 * trim());
    if (length < 0.36) return;
    const n = Math.ceil(length / 0.116);
    const width = 0.017 + 0.049 * trim();
    const drift = radial(lean + 1.72);
    let prev = anchor;
    for (let i = 1; i <= n; i++) {
      const t =
        (i + (i === n ? 0 : 0.165 * Math.sin(phase * 194 + 3.4 * i))) / n;
      const p = add(
        add(anchor, drift, width * t * (2 - t)),
        side,
        Math.sin(t * Math.PI) * 0.01,
      );
      p[1] -= length * t;
      const end = i === n;
      const pos = end ? add(p, [0, -0.024, 0]) : p;
      const intensity = end ? 1.56 : 0.66 + trim() * 0.79;
      const keep = trim();
      spill.sample(pos[0], pos[1], pos[2], intensity);
      if (near) {
        if (p[1] < 6.25) m.tube(prev, p, 0.0031, 0.0031, rubber, 3);
        else {
          const edge = scale(side, 0.0055);
          m.face(prev, add(prev, edge), add(p, edge), p, rubber);
        }
        if (end) {
          m.tube(add(p, [0, 0.032, 0]), p, 0.008, 0.013, rubber, 5);
          diode(p, [0, -1, 0]);
        }
      }
      if (end || near || keep < (far ? 0.096 : 0.48)) {
        const color = scale(
          end ? [1, 1.04, 1.19] : [1, 0.984, 0.934],
          intensity,
        );
        const size = end ? 0.197 : 0.096;
        m.bulb(pos, color, size * (near ? 1 : far ? 1.95 : 1.27), end ? 6 : 0);
        m.light[m.light.length - 3] = phase - (TAU * t) / 87;
      }
      prev = p;
    }
  }

  // Between neighbouring tips, a continuous string hangs in a shallow
  // arc. The lamp count follows cable length and the slack varies by pair.
  function garland(a, b, between = false) {
    const length = Math.hypot(...add(b, a, -1));
    const count = Math.ceil(length * (between ? 6.6 : 7.1));
    const slack =
      length * (between ? 0.116 + lamps() * 0.071 : 0.085 + lamps() * 0.22);
    const span = add(b, a, -1);
    const side = unit(cross(span, [0, 1, 0]));
    const lateral = between ? 0.025 * Math.sin(a[1] + b[2]) : 0.009;
    const spacing = between ? 5 + Math.floor(trim() * 4) : 0;
    const offset = between ? 2 + Math.floor(trim() * 3) : 0;
    const phase = between ? trim() : 0;
    let prev = a;
    for (let i = 1; i <= count; i++) {
      const t =
        (i + (i === count ? 0 : 0.189 * Math.sin(i * 2.179 + length * 5.2))) /
        count;
      const sag = 4 * t * (1 - t);
      const p = add(mix(a, b, t), side, lateral * sag);
      p[1] -= sag * (1 + 0.058 * (1 - sag)) * slack;
      if (near) {
        if (between && p[1] < 5.8) {
          m.tube(prev, p, 0.0032, 0.0032, rubber, 3);
          if (i < count) diode(p, [0, -1, 0]);
        } else {
          const edge = scale(side, 0.0055);
          m.face(prev, add(prev, edge), add(p, edge), p, rubber);
        }
      }
      if (i < count)
        bulb(
          between && p[1] < 5.8 ? add(p, [0, -0.024, 0]) : p,
          between ? 1.32 : 1.16,
        );
      if (between && i < count - 1 && (i - offset) % spacing === 0)
        drop(p, side, phase + i * 0.017);
      prev = p;
    }
  }

  // A single skeleton pass drives all LODs. The primary boughs bend out
  // under their weight and turn upward. Shorter forks spread on both sides.
  function limb(start, bearing, lift, length, radius, order) {
    const steps = [8, 5, 3, 2][order],
      leg = length / steps;
    const path = [start],
      radii = [radius * (order === 0 ? 1.68 : 1.21)];
    const phase = skeleton() * TAU;
    const sweepAngle = (skeleton() - 0.5) * (1.03 + 0.095 * order);
    let dir = bearing;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps;
      // Coherent curvature of heavy branches. Fine twigs are less stiff.
      dir +=
        sweepAngle / steps +
        (skeleton() - 0.5) * (0.51 + order * 0.16) +
        0.064 * Math.cos(phase + 3.72 * t);
      const arc =
        order === 0
          ? 0.132 * Math.sin(5.45 * t + phase) -
            0.147 * Math.sin(Math.PI * t) +
            0.311 * t * t
          : 0.12 * Math.sin(phase + 4.5 * t) + 0.065 * t;
      const rise = Math.max(
        -0.44,
        Math.min(0.983, lift + arc + (skeleton() - 0.5) * 0.245),
      );
      const d = scale(radial(dir), Math.sqrt(1 - rise * rise));
      d[1] = rise;
      path.push(add(path[j - 1], d, leg));
      const knot =
        1 + 0.09 * Math.cos(j * 2.16 + phase) + 0.22 * Math.exp(-j * 0.82);
      radii.push(radius * (1 - 0.824 * t) ** 0.81 * knot);
    }
    if (near && order === 0) {
      // A thick callus where the primary emerges from the trunk. Ease the
      // flared base into the taper without moving secondary attachments.
      const graft = [
        start,
        mix(start, path[1], 0.44),
        mix(start, path[1], 0.62),
        mix(start, path[1], 0.81),
        ...path.slice(1),
      ];
      const profile = [
        radii[0],
        radius * 1.35,
        radius * 1.39,
        radius * 1.16,
        ...radii.slice(1),
      ];
      sweep(graft, profile, 18, gray, true);
    } else if (near) {
      sweep(path, radii, [12, 6, 4, 3][order], gray);
    } else if (!order) {
      // Every second joint carries a secondary. Preserve those rings.
      const keep = (_, i) => i % 2 === 0;
      if (far) {
        for (let j = 2; j <= steps; j += 2)
          twig(path[j - 2], path[j], radii[j - 2] * 1.28);
      } else sweep(path.filter(keep), radii.filter(keep), 4, gray);
    } else if (order === 1) {
      if (far) twig(path[0], path[steps], radius * 1.5);
      else {
        // Taper the secondary into its terminal branchlet, keeping the
        // first two branch collars exactly on the ribbon centreline.
        const u = unit(cross(add(path[steps], path[0], -1), [0, 1, 0]));
        for (const [a, b] of [
          [0, 3],
          [3, 4],
        ]) {
          m.face(
            add(path[a], u, radii[a]),
            add(path[a], u, -radii[a]),
            add(path[b], u, -radii[b]),
            add(path[b], u, radii[b]),
            gray,
            5,
          );
        }
        triangle(
          add(path[4], u, radii[4]),
          add(path[4], u, -radii[4]),
          path[5],
          gray,
          5,
        );
      }
    } else if (!far) {
      if (order === 2) {
        twig(path[0], path[2], radius * 1.35);
        twig(path[2], path[3], radii[2] * 1.5);
      } else twig(path[0], path[2], radius * 1.35);
    }

    // Radial wraps on thick branches, shorter runs to the outer twigs.
    const count = Math.max(
      2,
      Math.round(length * [9.4, 10.1, 10.6, 7.1][order]),
    );
    let wire;
    const locality = 0.96 + 0.165 * Math.sin(phase * 2.3);
    for (let i = 0; i < count; i++) {
      const s = (steps * (i + 0.38 * lamps())) / count,
        j = Math.floor(s);
      const axis = unit(add(path[j + 1], path[j], -1));
      const a =
        phase + s * (order === 0 ? 2.73 : 1.91) + 0.51 * Math.sin(1.72 * s);
      const basis = unit(cross(axis, [0, 1, 0]));
      const normal = add(
        scale(basis, Math.cos(a)),
        cross(axis, basis),
        Math.sin(a),
      );
      const r = radii[j] + (radii[j + 1] - radii[j]) * (s - j);
      const p = add(
        mix(path[j], path[j + 1], s - j),
        normal,
        r + 0.019 + 0.041 * lamps(),
      );
      const fitted = order === 0 && j < 4 && p[1] < 6;
      if (near && order === 0) {
        if (wire) m.tube(wire, p, 0.004, 0.004, rubber, 3);
        if (fitted) diode(p, normal);
      } else if (near && order === 1 && wire) {
        const w = scale(basis, 0.005);
        m.face(wire, add(wire, w), add(p, w), p, rubber);
      }
      wire = p;
      bulb(
        add(p, normal, fitted ? 0.024 : 0.017),
        locality * [1.34, 1.22, 1.02, 0.9][order],
      );
    }

    const tip = path[steps];
    const axis = unit(add(tip, path[steps - 1], -1));
    // Draw proxy foliage directly on the last visible parent. Always draw
    // the random values first so each LOD retains the same parent colours.
    const size = 0.118 + 0.098 * leaves(),
      base = TAU * leaves();
    const tone = 0.72 + leaves() * 0.65;
    if (far && order === 1) spray(tip, axis, size, base, tone, 3);
    if (near && order === 2) {
      spray(path[1], axis, size * 0.91, base, tone * 0.87, 6);
      spray(path[2], axis, size * 0.84, base + 1.7, tone * 0.92, 4);
      spray(
        mix(path[1], path[2], 0.54),
        axis,
        size * 0.76,
        base - 1.3,
        tone * 0.79,
        4,
      );
    }
    if (near && order === 1) {
      for (let i = 2; i <= 4; i++)
        spray(path[i], axis, size * 0.87, base + 2.4 * i, tone * 0.79, 4);
    }
    if (order === 3) {
      if (!far) spray(tip, axis, size, base, tone, 6);
      if (near) {
        spray(path[1], axis, size * 0.91, base + 1.53, tone * 0.84, 6);
        spray(
          mix(path[0], path[1], 0.41),
          axis,
          size * 0.84,
          base - 1.19,
          tone * 0.78,
          5,
        );
      }
      return tip;
    }
    const children = [4, 3, 2][order],
      flip = skeleton() > 0.5 ? -1 : 1;
    let prev;
    for (let i = 0; i < children; i++) {
      const j = steps - (children - 1 - i) * (order === 0 ? 2 : 1);
      const tangent = add(path[j], path[j - 1], -1);
      const bend = (j === steps ? 0.21 : 0.77) + skeleton() * 0.84;
      const heading =
        Math.atan2(tangent[2], tangent[0]) + bend * flip * (i % 2 ? 1 : -1);
      const rise =
        order === 2 ? -0.29 + skeleton() * 1.16 : 0.12 + skeleton() * 0.78;
      const size =
        order === 0
          ? 1.28 + skeleton() * 0.82
          : order === 1
            ? 0.57 + skeleton() * 0.63
            : 0.28 + skeleton() * 0.41;
      const child = limb(
        path[j],
        heading,
        rise,
        size,
        radius * (order === 0 ? 0.356 : 0.405),
        order + 1,
      );
      if (order === 2 && i === 1) garland(prev, child);
      // Longer swags bridge neighbouring secondary branches, leaving
      // alternating openings between the lit fans of the crown.
      if (
        order === 0 &&
        i > 0 &&
        i !== 2 &&
        Math.hypot(...add(child, prev, -1)) < 3.6
      )
        garland(prev, child, true);
      prev = child;
    }
    return tip;
  }
  for (let i = 0; i < 15; i++) {
    const f = i / 14;
    const y = elbow + f * (apex - elbow - 1.89) + skeleton() * 0.23;
    heights.push(y);
    const bearing = lean + i * 2.39996 + 0.94 * (skeleton() - 0.5);
    const lift = 0.409 + f * 0.337 + skeleton() * 0.223 - 0.18 * spread;
    // Winter silhouettes taper upward, with uneven gaps where pruned
    // laterals leave the light of individual secondary leaders visible.
    const len =
      3.19 +
      skeleton() * 0.94 -
      1.65 * f ** 1.36 +
      spread * 0.47 +
      0.212 * Math.sin(bearing * 2 + twist);
    limb(
      leader(y),
      bearing,
      lift,
      len,
      (0.161 - 0.093 * f) * (0.86 + 0.26 * skeleton()),
      0,
    );
  }
  heights.sort((a, b) => a - b);
  sweep(
    heights.map(leader),
    heights.map(trunkRadius),
    near ? 72 : far ? 4 : 7,
    gray,
    true,
    5,
    true,
  );
  spill.bake(m.tri);
  return m;
}
