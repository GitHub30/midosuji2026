const TAU = Math.PI * 2;
// Weld matching corners for lighting only, leaving UV seams intact. Reject
// large dihedral angles so wheel rims and the edges of trim remain crisp.
export function smoothNormals(vertices) {
  const weld = new Map(),
    corners = new Array(vertices.length / 9);
  for (let i = 0; i < vertices.length; i += 27) {
    const ax = vertices[i + 9] - vertices[i],
      ay = vertices[i + 10] - vertices[i + 1],
      az = vertices[i + 11] - vertices[i + 2];
    const bx = vertices[i + 18] - vertices[i],
      by = vertices[i + 19] - vertices[i + 1],
      bz = vertices[i + 20] - vertices[i + 2];
    let x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    let n = Math.hypot(x, y, z);
    if (n < 1e-12) continue;
    x /= n;
    y /= n;
    z /= n;
    for (let j = i; j < i + 27; j += 9) {
      const key =
        ((Math.round(vertices[j] * 2000) * 65536 +
          Math.round(vertices[j + 1] * 2000)) *
          65536 +
          Math.round(vertices[j + 2] * 2000)) *
          16 +
        vertices[j + 8];
      let g = weld.get(key);
      while (g && g.x * x + g.y * y + g.z * z < 0.67) g = g.next;
      if (!g) {
        g = { x, y, z, a: 0, b: 0, c: 0, next: weld.get(key) };
        weld.set(key, g);
      }
      g.a += x;
      g.b += y;
      g.c += z;
      corners[j / 9] = g;
    }
  }
  const out = new Int8Array(corners.length * 3);
  for (let i = 0; i < corners.length; i++) {
    const g = corners[i];
    if (!g) continue;
    const scale = 127 / (Math.hypot(g.a, g.b, g.c) || 1);
    out[i * 3] = Math.round(g.a * scale);
    out[i * 3 + 1] = Math.round(g.b * scale);
    out[i * 3 + 2] = Math.round(g.c * scale);
  }
  return out;
}
export function rng(seed) {
  let n = seed | 0;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function atlas(stores) {
  let a = document.createElement("canvas");
  a.width = 768;
  a.height = 384 * 12;
  const g = a.getContext("2d"),
    R = rng(77);
  for (let i = 0; i < 11; i++) {
    if (i < 6 && stores) {
      g.drawImage(
        stores,
        (i % 2) * 768,
        (Math.floor(i / 2) * 1024) / 3,
        768,
        1024 / 3,
        0,
        i * 384,
        768,
        384,
      );
      continue;
    }
    g.save();
    g.translate(0, i * 384);
    const light = i % 3 === 1 ? "#dce8ff" : "#ffe4b5",
      stone = ["#3b302d", "#142134", "#241d1e", "#695443", "#151826"][i % 5];
    g.fillStyle = stone;
    g.fillRect(0, 0, 768, 384);
    let b = g.createLinearGradient(0, 88, 0, 380);
    b.addColorStop(0, light);
    b.addColorStop(0.27, stone);
    b.addColorStop(0.81, light);
    b.addColorStop(1, stone);
    g.fillStyle = b;
    g.fillRect(0, 90, 768, 294);
    for (let j = 0; j < 12; j++) {
      g.fillStyle = "#241b1c9e";
      g.fillRect(j * 64, 98, 1, 270);
      g.fillStyle = light;
      g.shadowColor = light;
      g.shadowBlur = 13;
      g.fillRect(j * 64 + 6, 107, 43, 4);
      g.shadowBlur = 0;
      if (j % 3 === 0) continue;
      let h = R() * 125 + 37;
      g.fillStyle = "#22171586";
      g.fillRect(j * 64, 310 - h, 52, h);
      for (let s = 0; s < h; s += 22) {
        g.fillStyle = light;
        g.fillRect(j * 64, 310 - s, 52, 2);
        for (let q = 0; q < 4; q++) {
          g.fillStyle = R() > 0.5 ? "#170f12" : "#c69c72";
          g.fillRect(j * 64 + q * 13 + 4, 294 - s, 8, 14);
        }
      }
    }
    for (let j = 0; j < 7; j++) {
      g.fillStyle = "#0f111a";
      g.fillRect(j * 128, 86, 7, 298);
      g.fillStyle = "#f7ddbb52";
      g.fillRect(j * 128 + 8, 86, 2, 298);
    }
    for (let j = 0; j < 13; j++) {
      let x = R() * 768,
        y = R() * 290 + 95;
      g.fillStyle = ["#fcb85e46", "#8ab9ff40", "#ff609f50"][j % 3];
      g.shadowBlur = 15;
      g.shadowColor = g.fillStyle;
      g.beginPath();
      g.arc(x, y, R() * 5 + 2, 0, TAU);
      g.fill();
    }
    g.font = "34px Georgia,serif";
    g.textAlign = "center";
    g.fillStyle = light;
    g.shadowColor = light;
    g.shadowBlur = 8;
    g.fillText(
      [
        "MAISON   DE   LUMIÈRE",
        "C A F É    １ ２",
        "銀 杏 堂",
        "S O R A",
        "A T E L I E R",
        "み ど う す じ",
        "É T O I L E",
        "N O R T H",
        "御 堂 書 房",
        " O S A K A  STUDIO",
        "Ｋ Ｉ Ｒ Ｉ",
      ][i],
      384,
      57,
    );
    g.restore();
  }
  g.translate(0, 384 * 11);
  g.fillStyle = "#07489c";
  g.fillRect(0, 0, 768, 384);
  g.strokeStyle = "white";
  g.lineWidth = 9;
  g.strokeRect(9, 9, 750, 366);
  g.fillStyle = "white";
  g.textAlign = "center";
  g.font = "bold 144px sans-serif";
  g.fillText("御 堂 筋", 384, 190);
  g.font = "70px sans-serif";
  g.fillText("Mido-suji", 384, 303);
  return a;
}
const mul = (a, m) => [a[0] * m, a[1] * m, a[2] * m];
export function mesh() {
  const tri = [],
    light = [];
  const vertex = (p, c, u, v, k) => tri.push(...p, ...c, u, v, k);
  const face = (a, b, c, d, rgb, k = 0, us = 1, vs = 1, u0 = 0, v0 = 0) => {
    vertex(a, rgb, u0, v0, k);
    vertex(b, rgb, us, v0, k);
    vertex(c, rgb, us, vs, k);
    vertex(c, rgb, us, vs, k);
    vertex(d, rgb, u0, vs, k);
    vertex(a, rgb, u0, v0, k);
  };
  const panel = (x, y, z, w, h, d, col) => {
    let a = [x - w, y, z - d],
      b = [x + w, y, z - d],
      c = [x + w, y, z + d],
      e = [x - w, y, z + d],
      f = [x - w, y + h, z - d],
      g = [x + w, y + h, z - d],
      j = [x + w, y + h, z + d],
      l = [x - w, y + h, z + d];
    face(a, b, g, f, col);
    face(c, e, l, j, col);
    face(b, c, j, g, mul(col, 0.73));
    face(e, a, f, l, mul(col, 0.8));
    face(f, g, j, l, mul(col, 1.2));
  };
  const tube = (a, b, r, s, color, n = 5) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      h = Math.hypot(x, z) || 1,
      length = Math.hypot(x, y, z) || 1;
    let ax = z / h,
      az = -x / h;
    if (!x && !z) ax = 1;
    const bx = (az * y) / length,
      by = (ax * z - az * x) / length,
      bz = (-ax * y) / length;
    let u, v;
    for (let j = 0; j <= n; j++) {
      let angle = (TAU * j) / n,
        c = Math.cos(angle),
        d = Math.sin(angle),
        e = ax * c + bx * d,
        f = by * d,
        g = az * c + bz * d;
      let m = [a[0] + r * e, a[1] + r * f, a[2] + r * g],
        l = [b[0] + s * e, b[1] + s * f, b[2] + s * g];
      if (j) face(u, v, l, m, mul(color, 0.72 + 0.31 * c + 0.15 * d));
      u = m;
      v = l;
    }
  };
  const bulb = (p, col, size, star = 0) =>
    light.push(...p, ...col, p[0] * 0.87 + p[2] + p[1] * 0.43, size, star);
  return { tri, light, face, panel, tube, bulb };
}
// Simplified vehicles used only beyond the medium LOD range.
export function props(type) {
  const m = mesh(),
    white = [1, 1, 1],
    red = [1, 0.008, 0.01];
  if (type === "car" || type === "taxi") {
    const black = [0.025, 0.023, 0.04],
      paint = type === "taxi" ? [0.34, 0.35, 0.39] : [0.079, 0.086, 0.132];
    // Ring sections of bumper, shoulder, window glass and roof.
    const ring = (y, w, b, f) => [
      [-w + 0.18, y, b],
      [w - 0.18, y, b],
      [w, y, b + 0.18],
      [w, y, f - 0.2],
      [w - 0.15, y, f],
      [-w + 0.15, y, f],
      [-w, y, f - 0.2],
      [-w, y, b + 0.18],
    ];
    let prev;
    for (let [y, w, b, f, material] of [
      [0.18, 0.84, -2.06, 2.04, black],
      [0.31, 0.923, -2.18, 2.16, black],
      [0.64, 0.95, -2.23, 2.19, paint],
      [0.77, 0.94, -2.19, 2.15, mul(paint, 1.48)],
      [0.92, 0.885, -2.11, 1.86, paint],
      [0.996, 0.87, -1.66, 1.14, mul(paint, 1.8)],
      [1.425, 0.716, -1.07, 0.46, [0.077, 0.093, 0.136]],
      [1.49, 0.669, -0.96, 0.39, mul(paint, 1.3)],
    ]) {
      let next = ring(y, w, b, f);
      if (prev)
        for (let i = 0; i < 8; i++) {
          let j = (i + 1) % 8;
          m.face(
            prev[i],
            prev[j],
            next[j],
            next[i],
            mul(material, [0.87, 1.21, 0.88, 1.5, 1, 0.8, 0.94, 1.18][i]),
          );
        }
      prev = next;
    }
    m.panel(0, 1.476, -0.285, 0.62, 0.01, 0.64, paint);
    if (type === "taxi")
      m.panel(0, 1.5, 0.08, 0.22, 0.16, 0.1, [1, 0.72, 0.41]);
    m.panel(0, 0.41, -2.24, 0.194, 0.18, 0.012, [0.67, 0.69, 0.66]);
    m.panel(0, 0.33, 2.2, 0.54, 0.31, 0.025, black);
    m.panel(0, 0.675, -2.224, 0.69, 0.045, 0.011, [0.48, 0.006, 0.002]);
    m.panel(0, 0.74, -2.21, 0.082, 0.05, 0.02, [0.66, 0.65, 0.58]);
    for (let s of [-1, 1]) {
      for (let z of [1.36, -1.41]) {
        m.tube(
          [s * 0.745, 0.33, z],
          [s * 0.963, 0.33, z],
          0.333,
          0.333,
          black,
          14,
        );
        for (let j = 0; j < 12; j++) {
          let a = (j * TAU) / 12,
            b = a + TAU / 12;
          let wheel = (q, r) => [
            s * 0.965,
            0.33 + Math.sin(q) * r,
            z + Math.cos(q) * r,
          ];
          m.face(
            wheel(a, 0.003),
            wheel(b, 0.003),
            wheel(b, 0.31),
            wheel(a, 0.31),
            black,
          );
          m.face(
            wheel(a, 0.06),
            wheel(b, 0.06),
            wheel(b, 0.227),
            wheel(a + 0.25, 0.227),
            [0.34, 0.31, 0.29],
          );
        }
      }
      m.panel(s * 0.601, 0.67, -2.204, 0.183, 0.09, 0.05, red);
      m.panel(s * 0.739, 0.655, -2.15, 0.039, 0.154, 0.04, red);
      m.panel(s * 0.57, 0.69, 2.17, 0.17, 0.084, 0.04, white);
      m.bulb([s * 0.69, 0.71, -2.292], [1.8, 0.012, 0.014], 0.73, 6);
      m.bulb([s * 0.62, 0.71, 2.24], [1.7, 1.62, 1.5], 1.24, 6);
      m.panel(s * 0.886, 0.91, -0.21, 0.029, 0.024, 1.44, [0.45, 0.38, 0.3]);
      m.tube(
        [s * 0.87, 0.95, -0.29],
        [s * 0.724, 1.44, -0.27],
        0.045,
        0.041,
        black,
      );
      m.panel(s * 0.965, 1.04, 0.73, 0.11, 0.1, 0.1, paint);
    }
  }
  return m;
}
