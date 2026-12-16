import { mesh } from "./geometry.js?v=8";
const tau = 2 * Math.PI;
export const spells = ["星弾", "光環"];
const ice = [0.16, 0.86, 1.6],
  sun = [1.65, 0.55, 0.17],
  amethyst = [0.81, 0.31, 1.38];
export function prism() {
  const m = mesh();
  const pt = (i, y = 0, r = 0.62) => [
    Math.sin((i * tau) / 8) * r,
    y,
    Math.cos((i * tau) / 8) * r,
  ];
  for (let j = 0; j < 8; j++) {
    const c = 0.57 + 0.33 * Math.sin(j * 4);
    m.face(
      pt(j),
      pt(j + 1),
      pt(j + 1, 1, 0.001),
      pt(j, 1, 0.001),
      [c, c, 1],
      11,
    );
    m.face(
      pt(j),
      pt(j + 1),
      pt(j + 1, -1, 0.001),
      pt(j, -1, 0.001),
      [c * 0.5, 0.26, c],
      11,
    );
    m.tube(pt(j), pt(j, 1, 0), 0.018, 0.012, [1.6, 1.6, 1.6]);
    m.tube(pt(j), pt(j, -1, 0), 0.018, 0.012, [1.2, 1.2, 1.2]);
  }
  const ring = (a) => [
    0.95 * Math.sin(a),
    0.48 * Math.cos(a),
    0.82 * Math.cos(a),
  ];
  for (let i = 0; i < 56; i++) {
    const p = ring((i * tau) / 56);
    m.tube(p, ring(((i + 1) * tau) / 56), 0.018, 0.018, [1.8, 1.8, 1.9]);
    if (!(i % 14)) m.bulb(p, [1.2, 1.25, 1.2], 0.55, 6);
  }
  m.bulb([0, 0, 0], [0.84, 0.96, 1.25], 4);
  return m;
}
export function createPrisms(areas, axis, fx, toast, sound, earned) {
  const spots = areas.flatMap((a, j) =>
    [-23, -12, 0].map((off, i) => {
      const z = a[2] + off;
      return { x: axis(z) - [16.91, 17.66, 17.21][i], z, id: j * 3 + i };
    }),
  );
  let active = [],
    cool = 0,
    pulse = 0;
  function nearby(x, z) {
    return spots.filter(
      (p) =>
        !earned.has(p.id) && Math.abs(p.z - z) < 55 && Math.abs(p.x - x) < 45,
    );
  }
  const height = (p, t) => 1.45 + 0.12 * Math.sin(t * 1.95 + p.id);
  function flash(x, y, z, color, power) {
    fx.emit({ type: "magic", x, y, z, yaw: 0, color, power });
  }
  function cast(x, z, yaw, mode, t) {
    if (cool > 0) return;
    cool = mode ? 0.95 : 0.47;
    pulse = 0.44;
    sound("cast", mode);
    const sx = Math.sin(yaw),
      sz = Math.cos(yaw);
    let targets = nearby(x, z)
      .map((p) => {
        let u = p.x - x,
          v = p.z - z,
          d = Math.hypot(u, v);
        return { p, d, along: (u * sx + v * sz) / (d || 1) };
      })
      .filter(({ d, along }) =>
        mode ? d < 13 : d < 26 && (along > 0.7 || d < 2),
      )
      .sort((a, b) => a.d - b.d);
    if (!mode) targets = targets.slice(0, 1);
    if (!targets.length)
      targets = [{ p: { x: x + sx * 17, z: z + sz * 17 }, d: 17 }];
    if (mode) flash(x, 1.15, z, sun, 0.73);
    for (const { p, d } of targets) {
      active.push({
        x: x - 0.28 * sz,
        z: z + 0.28 * sx,
        p,
        start: t,
        duration: 0.18 + d / 29,
        mode,
        phase: 0,
      });
    }
  }
  function step(dt, t) {
    cool = Math.max(0, cool - dt);
    pulse = Math.max(0, pulse - dt);
    active = active.filter((b) => {
      b.phase = (t - b.start) / b.duration;
      if (b.phase < 1) return true;
      const p = b.p;
      flash(p.x, p.id == null ? 1.6 : height(p, t), p.z, b.mode ? sun : ice, 1);
      if (p.id != null && !earned.has(p.id)) {
        earned.add(p.id);
        const j = Math.floor(p.id / 3);
        const count = [0, 1, 2].filter((i) => earned.has(j * 3 + i)).length;
        toast(
          earned.size === 18
            ? "全18個の光を解放しました！"
            : areas[j][0] +
                "　光の結晶　" +
                count +
                " / 3" +
                (count === 3 ? "　達成" : ""),
        );
        sound("gem", count);
      }
      return false;
    });
  }
  function draw({ x, z, angle, time, spell, first }) {
    const items = nearby(x, z).map((p) => [
      p.x,
      p.z,
      0.385,
      time * 1.7 + p.id,
      amethyst,
      height(p, time),
    ]);
    if (!first) {
      const a = angle + Math.sin(time * 1.3) * 0.28;
      items.push([
        x - 0.41 * Math.cos(a),
        z + 0.41 * Math.sin(a),
        0.1 + pulse * 0.14,
        time * 3,
        spell ? sun : ice,
        1.13 + 0.072 * Math.sin(time * 2.8) + pulse,
      ]);
    }
    for (const b of active) {
      for (let i = 0; i < 9; i++) {
        const u = b.phase - 0.029 * i;
        if (u < 0) break;
        const a = u * 13.4,
          orb = b.mode ? sun : ice;
        items.push([
          b.x + (b.p.x - b.x) * u + 0.14 * Math.sin(a),
          b.z + (b.p.z - b.z) * u,
          0.2 * (1 - i * 0.103),
          a,
          orb,
          1.32 + 0.17 * u + 0.82 * Math.sin(Math.PI * u) + 0.09 * Math.cos(a),
        ]);
      }
    }
    return items;
  }
  return {
    cast,
    step,
    draw,
    nearby,
    get pulse() {
      return Math.sin((Math.PI * pulse) / 0.44);
    },
    clear() {
      active = [];
      cool = pulse = 0;
    },
  };
}
