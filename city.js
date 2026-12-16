import { splitCabin, cabins } from "./doors.js?v=8";
import { fire } from "./fire.js?v=8";
import { ambulance } from "./ambulance.js?v=8";
import { patrol } from "./patrol.js?v=8";
import { sizes, fleetType } from "./fleet.js?v=8";
import { ride } from "./ride.js?v=8";
import { player } from "./player.js?v=8";
import { signs, junctions } from "./geo-detail.js?v=8";
import { trafficZ, flights, walkerPose } from "./drive.js?v=8";
import { prism } from "./prisms.js?v=8";
import { mesh, props, rng } from "./geometry.js?v=8";
import { vehicle } from "./cars.js?v=8";
import { person } from "./people.js?v=8";
import { street } from "./street.js?v=8";
import { tree } from "./trees.js?v=8";
import { facade, paving, manhole } from "./architecture.js?v=8";
// North, Semba 1, Semba 2, Minami 1 and Minami 2. The six camera destinations
// are independent of the five lighting districts in the 2026 guide.
const colors = [
  [
    [1, 0.671, 0.286],
    [1, 0.775, 0.431],
    [1, 0.586, 0.182],
  ],
  [
    [1, 0.819, 0.485],
    [1, 0.73, 0.322],
    [1, 0.86, 0.617],
  ],
  [
    [0.139, 0.31, 1],
    [1, 0.29, 0.62],
    [0.091, 0.82, 0.91],
    [1, 0.604, 0.245],
    [0.57, 0.17, 1],
  ],
  [
    [0.044, 0.225, 1.4],
    [0.28, 0.135, 1.34],
    [1.1, 0.194, 0.678],
    [0.092, 0.49, 1.29],
    [0.606, 0.22, 1.23],
  ],
  [
    [0.87, 0.959, 1],
    [0.087, 0.52, 1],
    [0.098, 1, 0.54],
    [0.77, 0.39, 1],
    [1, 0.45, 0.575],
    [0.98, 0.789, 0.34],
  ],
];
export const zone = (z) =>
  z < 813 ? 0 : z < 1992 ? 1 : z < 2761 ? 2 : z < 3426 ? 3 : 4;
const colorFor = (z, n) => {
  let p = colors[zone(z)];
  return p[Math.abs(n) % p.length];
};
export const clamp = (v, l, r) => Math.max(l, Math.min(r, v));
const bridge = (z) =>
  (z > 545 && z < 621) || (z > 749 && z < 803) || (z > 3427 && z < 3441);
export function geography(data, areas) {
  const { route } = data;
  function axis(z) {
    let lo = 0,
      hi = route.length - 1;
    while (lo + 1 < hi) {
      let i = (lo + hi) >> 1;
      if (route[i][1] < z) lo = i;
      else hi = i;
    }
    const a = route[lo],
      b = route[hi];
    return a[0] + clamp((z - a[1]) / (b[1] - a[1]), 0, 1) * (b[0] - a[0]);
  }
  const district = (z) =>
    areas.reduce(
      (n, a, i) => (Math.abs(a[2] - z) < Math.abs(areas[n][2] - z) ? i : n),
      0,
    );
  const collision = [],
    builds = [],
    cross = [],
    objects = [];
  function obstacle(x, z, r, poly) {
    collision.push({ x, z, r, poly });
  }
  // Outward offsets (mm) for the bundled OSM extract only. See geo3/offsets-v8.csv.
  // Zero keeps the original footprint. Adjacent blocks may move as a group.
  const offsetMM = {
    194: 0,
    201: 0,
    223: 1551,
    234: 0,
    254: 1119,
    317: 610,
    364: 378,
    375: 967,
    390: 408,
    395: 280,
    404: 0,
    643: 0,
    871: 0,
    4065: 0,
    4259: 4435,
    4344: 1930,
    4554: 1070,
    4564: 0,
    4565: 2971,
    4566: 5226,
    4567: 9323,
    4568: 5097,
    4572: 1684,
    4573: 0,
    4863: 10547,
    4864: 3731,
    4868: 13471,
    4869: 6709,
    4871: 9642,
    4887: 1838,
    4901: 4492,
    4906: 3508,
    4907: 12778,
    4930: 6985,
    4938: 1769,
    4945: 7223,
    4946: 6984,
    4948: 8119,
    4949: 8018,
    4950: 7195,
    4954: 0,
    4961: 8168,
    4963: 4784,
    4965: 7364,
    5019: 296,
    5022: 1039,
  };
  for (let [blockIndex, p] of data.blocks.entries()) {
    let min = 1e9,
      max = -min,
      mz = min,
      Mz = max,
      edge = 999,
      side = 0;
    for (let j = 1; j < p.length; j += 2) {
      const x = p[j],
        z = p[j + 1];
      min = Math.min(x, min);
      max = Math.max(x, max);
      mz = Math.min(z, mz);
      Mz = Math.max(z, Mz);
      let off = x - axis(z);
      edge = Math.min(edge, Math.abs(off));
      side += Math.sign(off);
    }
    if (
      edge > 186 ||
      Mz - mz > 370 ||
      max - min > 360 ||
      Math.abs(side) < (p.length - 1) / 2
    )
      continue;
    const w = (max + min) / 2,
      z = (mz + Mz) / 2,
      r = Math.hypot(max - min, Mz - mz) * 0.5;
    if (r < 2.8 || edge < 5) continue;
    const shift =
      offsetMM[blockIndex] == null
        ? Math.max(0, 20.2 - edge)
        : offsetMM[blockIndex] / 1000;
    if (shift > 0) {
      p = p.slice();
      for (let j = 1; j < p.length; j += 2) p[j] += Math.sign(side) * shift;
    }
    const R = rng(Math.floor(w * 1077 + z * 173));
    // Stable OSM anchor vertices in the bundled extract, in local metres.
    const landmark =
      data.landmarks?.[blockIndex] ||
      {
        "54.6,3019.6": 12,
        "-44.6,2855.7": 13,
        "55.7,3799.3": 14,
        "55.8,2855.9": 15,
      }[p[1] + "," + p[2]] ||
      1;
    const height =
      p[0] || 10 + Math.floor(R() * 8) * 3.5 + (R() > 0.94 ? 33 : 0);
    builds.push({
      p,
      edge,
      landmark,
      z,
      height,
      color: [0.059 + R() * 0.105, 0.065 + R() * 0.053, 0.09 + R() * 0.055],
    });
    if (edge < 117) obstacle(w, z, r + 16, p);
  }
  for (let p of data.streets) {
    if (p[0] < 5) continue;
    for (let j = 3; j < p.length; j += 2) {
      const a = p[j - 2],
        b = p[j - 1],
        x = p[j],
        z = p[j + 1],
        m = (z + b) / 2;
      if (Math.abs(a - x) < Math.abs(b - z) || Math.abs(a - x) < 1) continue;
      if (
        Math.min(Math.abs(a - axis(b)), Math.abs(x - axis(z))) < 15 ||
        (a - axis(b)) * (x - axis(z)) < 0
      ) {
        let k = clamp((axis(m) - a) / (x - a), 0, 1),
          v = b + (z - b) * k;
        if (cross.every((c) => Math.abs(c - v) > 22)) cross.push(v);
      }
    }
  }
  cross.sort((a, b) => a - b);
  const distance = (z) =>
    cross.reduce((r, a) => Math.min(r, Math.abs(z - a)), 100);
  const add = (type, x, z, r, d = 250, s = 1, a = 0, t = [1, 1, 1]) =>
    objects.push({ type, x, z, r, d, s, a, t });
  const R = rng(3665);
  for (let i = -23; i < 384; i++) {
    const z = i * 10.65,
      x = axis(z),
      dist = distance(z);
    for (let side of [-1, 1]) {
      let treeX = x + side * 14.45;
      const c = colorFor(z, i + (side > 0 ? 2 : 0));
      let bridge =
        (z > 545 && z < 610) || (z > 741 && z < 807) || (z > 3405 && z < 3450);
      if (dist > 6 && !bridge) {
        add(
          "tree" + (Math.abs(i) % 3),
          treeX,
          z,
          9,
          209,
          0.85 + R() * 0.31,
          R() * 6.28,
          c,
        );
        obstacle(treeX, z, 0.65);
        if (i % 2 === 0 || zone(z) === 3) {
          let inner = side * 8.2 + x;
          add(
            "tree" + (Math.abs(i + 1) % 3),
            inner,
            z,
            7,
            159,
            0.61 + 0.18 * R(),
            R() * 6.28,
            colorFor(z, i + (side > 0 ? 0 : 1)),
          );
          obstacle(inner, z, 0.48);
        }
      }
      if (i % 3 === 0)
        add("lamp", treeX, z + 2.2, 7, 240, 1, side < 0 ? 0 : Math.PI);
      if (i % 4 === 0 && side === 1 && dist > 11)
        add("lid", x - 9.72, z + 4.7, 0.4, 27);
      if (z > 620 && z < 727 && side === 1) add("arch", x - 17.25, z, 6, 138);
    }
  }
  for (const j of junctions) obstacle(axis(j.z) - 13.47, j.z, 0.17);
  for (let i = 0; i < cross.length; i++) {
    const z = cross[i] + 6;
    if (
      z < -184 ||
      z > 3892 ||
      bridge(z) ||
      (i % 2 === 1 && !junctions.some((j) => Math.abs(j.z - cross[i]) < 1))
    )
      continue;
    add("sign", axis(z) - 8.3, z, 6, 137);
  }
  for (let z = -208; z < 3970; z += 2)
    if (distance(z) > 7)
      for (let s of [-1, 1]) {
        const a = Math.atan((axis(z + 2) - axis(z)) / 2);
        add(
          bridge(z) ? "barrier" : "rail",
          axis(z) + s * 13.42,
          z,
          2,
          70,
          1,
          a,
        );
        if (bridge(z)) add("barrier", axis(z) + s * 18.7, z, 2, 120, 1, a);
        else {
          if (z > 830 && z < 3410 && z % 4 === 0) {
            add("cone", axis(z) + s * 12.57, z, 0.6, 62);
            if (z + 4 < 3410 && distance(z + 4) > 7 && !bridge(z + 4))
              add(
                "coneBar",
                axis(z) + s * 12.57,
                z,
                4.25,
                62,
                1,
                Math.atan((axis(z + 4) - axis(z)) * 0.25),
              );
          }
          if (z > 836 && z < 3400)
            add("rail", axis(z) + s * 8.14, z, 2, 62, 1, a);
        }
      }
  return { axis, district, builds, cross, distance, objects, collision };
}
export async function scenery(gpu, geo) {
  const { axis, district, builds, cross, distance, objects, collision } = geo;
  const luminousTrees = objects.filter((o) => o.type.startsWith("tree"));
  const meshes = {},
    bundles = new Map();
  const upload = (name, m) => {
    m.name = name;
    meshes[name] = gpu.upload(
      m,
      false,
      /^(avatarHD|rideHD|fireHD|ambulanceHD|patrolHD|personHD|tree|carHD|taxiHD|lampHD|coneHD)/.test(
        name,
      ),
    );
  };
  const yieldFrame = () => new Promise((r) => requestAnimationFrame(r));
  for (let name of [
    "rail",
    "barrier",
    "lamp",
    "sign",
    "arch",
    "cone",
    "coneBar",
  ]) {
    upload(name, street(name, false));
    upload(name + "HD", street(name, true));
  }
  upload("lid", manhole(mesh()));
  for (let name of ["car", "taxi"]) {
    upload(name + "HD", vehicle(name, true));
    upload(name, vehicle(name, false));
    upload(name + "Far", props(name));
  }
  await yieldFrame();
  for (let i = 0; i < 6; i++) {
    upload("person" + i, person(i, false));
    upload("personHD" + i, person(i, true));
    if (i % 2 === 1) await yieldFrame();
  }
  for (let k = 0; k < 3; k++) {
    upload("tree" + k, tree(992 + k * 371, 0));
    upload("near" + k, tree(992 + k * 371, 1));
    upload("far" + k, tree(992 + k * 371, 2));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  const {
    instance: { exports: wasm },
  } = await WebAssembly.instantiate(
    await (await fetch("cull.wasm")).arrayBuffer(),
  );
  let buf = new Float32Array(wasm.memory.buffer, 0, 49152),
    out = new Int32Array(wasm.memory.buffer, 196608);
  if (objects.length + collision.length > 12288) throw Error("map size");
  objects.forEach(({ x, z, r, d }, i) => buf.set([x, z, r, d], i * 4));
  collision.forEach(({ x, z, r }, i) =>
    buf.set([x, z, r, 1], (i + objects.length) * 4),
  );
  function occupied(x, z) {
    if (bridge(z) && Math.abs(x - axis(z)) > 18.52) return true;
    const n = wasm.visible(
      objects.length + collision.length,
      x,
      z,
      0,
      0,
      1,
      1,
      0.06,
    );
    for (let j = 0; j < n; j++) {
      const obj = collision[out[j] - objects.length];
      if (!obj) continue;
      if (!obj.poly) return true;
      const p = obj.poly;
      let inside = false;
      for (let i = 1, k = p.length - 2; i < p.length; k = i, i += 2) {
        const a = p[i],
          b = p[i + 1],
          c = p[k],
          d = p[k + 1];
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
          inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }
  function chunk(k) {
    const m = mesh(),
      detail = mesh(),
      sidewalk = mesh(),
      rear = mesh(),
      ground = mesh(),
      from = k * 80,
      to = from + 80;
    for (let { p, z, height: h, color: c, edge, landmark } of builds) {
      if (z < from || z >= to) continue;
      for (let i = 1; i < p.length; i += 2) {
        const j = i + 2 === p.length ? 1 : i + 2,
          a = p[i],
          b = p[i + 1],
          x = p[j],
          y = p[j + 1];
        const l = Math.hypot(x - a, y - b);
        if (edge < 42)
          facade(detail, a, b, x, y, h, c, axis, landmark, sidewalk);
        if (l > 0.08)
          (edge < 49 || h > 52 ? m : rear).face(
            [a, 0, b],
            [x, 0, y],
            [x, h, y],
            [a, h, b],
            c,
            landmark,
            Math.max(1, Math.round(l / 11)) * 11,
            h,
          );
      }
    }
    for (let z = from; z < to; z++) {
      let c = colorFor(z, Math.round(z / 10.65)),
        d = distance(z);
      let v = d > 5 && d < 9 ? -1 : d < 6 ? 0 : 1;
      const u = axis(z),
        w = axis(z + 1);
      ground.face(
        [u - 365, 0, z],
        [u + 365, 0, z],
        [w + 365, 0, z + 1],
        [w - 365, 0, z + 1],
        c,
        2,
        365,
        v,
        -365,
        v,
      );
    }

    signs(m, axis, from);
    paving(sidewalk, from, axis, distance);
    m.name = "Buildings";
    ground.name = "Ground";
    rear.name = "Skyline";
    detail.name = "Storefronts";
    sidewalk.name = "Pavement";
    return [
      gpu.upload(m),
      gpu.upload(ground, true),
      gpu.upload(rear),
      gpu.upload(detail),
      gpu.upload(sidewalk),
    ];
  }
  const white = [1, 1, 1];
  const fleet = { ride, patrol, fire, ambulance };
  function push(
    batch,
    x = 0,
    z = 0,
    s = 1,
    a = 0,
    t = white,
    stretch = 1,
    air = null,
    rig = null,
    pilot = 0,
    beacon = 0,
  ) {
    batch.instances.push(
      x,
      z,
      s,
      a,
      ...t,
      stretch,
      air?.lift || 0,
      air?.bodyPitch ?? air?.pitch ?? 0,
      air?.bodyRoll ?? air?.roll ?? 0,
      air?.phase ?? -1,
      rig?.track || 0,
      rig?.radius || 0,
      pilot,
      beacon,
    );
  }
  function gather(
    x,
    z,
    yaw,
    pitch,
    lens,
    time,
    low,
    ultra = false,
    state = {},
  ) {
    const group = Math.floor(z / 80);
    for (let [k, b] of bundles)
      if (Math.abs(group - k) > 5) {
        b.forEach((m) => m.dispose());
        bundles.delete(k);
      }
    const list = [];
    const reach = low ? 2 : 4;
    for (let i = 0; i <= reach * 2; i++) {
      const k = group + (i % 2 ? -1 : 1) * Math.ceil(i / 2);
      if (
        Math.abs(pitch) < 0.55 &&
        Math.abs(Math.sin(yaw)) < 0.32 &&
        Math.cos(yaw) * (k - group) < -1
      )
        continue;
      if (!bundles.has(k)) bundles.set(k, chunk(k));
      let batches = bundles.get(k);
      for (let b of batches) {
        if (low && b === batches[2] && Math.abs(axis(z) - x) < 25) continue;
        let dz = Math.abs(k * 80 + 40 - z) - 40;
        if (b === batches[3] && dz > (low ? 38 : ultra ? 130 : 84)) continue;
        if (b === batches[4] && dz > (low ? 10 : 32)) continue;
        push(b);
        list.push(b);
      }
    }
    state.sources = [];
    if (!low)
      for (const b of luminousTrees) {
        if (Math.abs(b.z - z) > 22) continue;
        const r = Math.hypot(b.x - x, b.z - z);
        if (r < 22) state.sources.push([r, b]);
      }
    const tan = 1 / lens + 0.14 + Math.abs(pitch) * 1.5;
    let fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    if (Math.abs(pitch) > 0.75) {
      fx = fz = 0;
    }
    const visible = (a, b, r) => {
      const dx = a - x,
        dz = b - z,
        d = dx * fx + dz * fz;
      return (
        d >= -r &&
        Math.abs(dx * fz - dz * fx) <= d * tan + r * Math.hypot(1, tan)
      );
    };
    const n = wasm.visible(
      objects.length,
      x,
      z,
      fx,
      fz,
      tan,
      Math.hypot(1, tan),
      low ? 88 : 213,
    );
    for (let i = 0; i < n; i++) {
      const b = objects[out[i]];
      let name = b.type;
      const dist = Math.hypot(x - b.x, z - b.z);
      if (
        low &&
        dist > 31 &&
        (name === "cone" ||
          name === "coneBar" ||
          name === "rail" ||
          name === "barrier")
      )
        continue;
      // A short gap at the curb lets the driver cross the planted edge.
      const parking = state.board ? state.car : state.parked;
      if (
        parking &&
        Math.abs(b.z - parking.z) < 4.3 &&
        Math.abs(b.x - parking.x) < 4.8 &&
        /^(barrier|rail|cone)/.test(name)
      )
        continue;
      if (state.board && dist < 2.1 && name !== "lid") continue;
      if (name.startsWith("tree")) {
        // Keep a high chase camera clear of the canopy while retaining trunk collisions.
        if (state.car && !state.hide && !state.board && dist < b.s * 6.1)
          continue;
        if (dist > (low ? 17.8 : ultra ? 92 : 64)) name = "far" + name.at(-1);
        else if (dist > (low ? 2.3 : ultra ? 28 : 14.8))
          name = "near" + name.at(-1);
      } else if (name !== "lid" && dist < (low ? 2.9 : ultra ? 23 : 12))
        name += "HD";
      const strip =
        b.type === "rail" || b.type === "barrier" || b.type === "coneBar";
      push(
        meshes[name],
        b.x,
        b.z,
        b.s,
        b.a,
        b.t,
        strip ? 1 / Math.cos(b.a) : 1,
      );
    }
    const flying = flights(state.car),
      skip = new Set(flying.map((b) => b.id));
    const contacts = (state.contacts = []),
      flashes = (state.flashes = []);
    function carAt(type, px, pz, a, scale, tint, air = null, pilot = 0) {
      const d = Math.hypot(px - x, pz - z);
      const model = sizes[type],
        special = !!fleet[type];
      const high = pilot
        ? !low || !!state.board
        : d < (low ? 4.5 : ultra ? 37 : special ? 26 : 18);
      const name =
        type + (high ? "HD" : !special && d > (low ? 29 : 71) ? "Far" : "");
      const opened = pilot && state.board;
      // Negative stretch is reserved for the player's custom finish, including the opening door.
      const coat = pilot && type === "ride" && state.paint;
      const paint = coat || tint;
      if (opened) {
        const bodyKey = name + "Cabin",
          doorKey = name + "Door";
        if (!meshes[bodyKey]) {
          const { body, door } = splitCabin(type, fleet[type](high), high);
          upload(bodyKey, body);
          upload(doorKey, door);
        }
        const cabin = cabins[type],
          [hx, hz] = cabin.hinge,
          rot = a + opened.door * cabin.angle;
        const dx =
          hx * (Math.cos(a) - Math.cos(rot)) +
          hz * (Math.sin(a) - Math.sin(rot));
        const dz =
          hz * (Math.cos(a) - Math.cos(rot)) -
          hx * (Math.sin(a) - Math.sin(rot));
        push(
          meshes[doorKey],
          px + dx,
          pz + dz,
          1,
          rot,
          paint,
          coat ? -1 : 1,
          null,
          model,
          0,
          0,
        );
      } else if (!meshes[name]) upload(name, fleet[type](high));
      const beacon =
        special &&
        type !== "ride" &&
        (!pilot || (state.beacon && !state.car?.dead && !state.parked))
          ? 1
          : 0;
      push(
        meshes[opened ? name + "Cabin" : name],
        px,
        pz,
        scale,
        a,
        paint,
        coat ? -1 : 1,
        air,
        model,
        pilot,
        beacon,
      );
      if (d < 110) {
        contacts.push([
          px,
          pz,
          a,
          model.width * scale,
          model.length * scale,
          air?.lift || 0,
          1,
          pilot,
        ]);
        if (beacon && d < 29) flashes.push([px, pz, model.height, pilot]);
      }
    }
    function pedestrian(index, px, pz, scale, a, air = null) {
      const d = Math.hypot(px - x, pz - z);
      if (!visible(px, pz, 1.7) || (low && d > 40)) return;
      if (
        state.board &&
        Math.hypot(px - state.board.x, pz - state.board.z) < 1.35
      )
        return;
      let reaction = 0;
      if (!air && state.car && !state.reduced && !state.board) {
        const tx = state.x - px,
          tz = state.z - pz;
        const range = Math.hypot(tx, tz),
          speed = Math.abs(state.car.speed);
        const side = tx * Math.cos(a) - tz * Math.sin(a);
        const closeness = clamp(1 - (range - 2.4) / 8.9, 0, 1);
        reaction =
          clamp(side * 0.7, -1, 1) *
          closeness *
          closeness *
          (3 - 2 * closeness) *
          clamp((speed - 2) * 0.11 + (state.beacon ? 0.43 : 0), 0, 1);
      }
      const near = d < (low ? 2.3 : ultra ? 26 : 15) || (air && !low);
      push(
        meshes[(near ? "personHD" : "person") + index],
        px,
        pz,
        scale,
        a,
        white,
        1,
        air,
        null,
        0,
        reaction,
      );
      contacts.push([px, pz, a, 0.54, 0.72, air?.lift || 0, 0, 0]);
    }
    for (let lane = 0; lane < 4; lane++) {
      let speed = [8.1, 10.4, 11.9, 7.3][lane],
        gap = [57, 49, 63, 85][lane];
      let y = time * speed + lane * 5;
      for (
        let i = Math.floor((z - 156 - y) / gap);
        i * gap + y < z + 156;
        i++
      ) {
        if (skip.has("v:" + lane + ":" + i)) continue;
        let v = state.car
          ? trafficZ(state.car, lane, i, time, i * gap + y)
          : i * gap + y;
        if (
          state.car &&
          !state.hide &&
          (v - z) * fz + (axis(v) + lane * 3.6 - 5.4 - x) * fx < 4.25 &&
          Math.hypot(v - z, axis(v) + lane * 3.6 - 5.4 - x) < 4.8
        )
          continue;
        if (
          v > 3920 ||
          v < -185 ||
          !visible(axis(v) + lane * 3.6 - 5.4, v, 3.1) ||
          (low && Math.abs(v - z) > 88)
        )
          continue;
        const parked = state.board ? state.car : state.parked;
        if (
          parked &&
          Math.abs(v - parked.z) < 7.5 &&
          Math.abs(axis(v) + lane * 3.6 - 5.4 - parked.x) < 3.1
        )
          continue;
        let type = fleetType(lane, i);
        const tint = fleet[type]
          ? white
          : (lane + i) % 3 === 0
            ? [1.45, 1.39, 1.28]
            : [0.89, 0.83, 1];
        const sz = fleet[type] ? 1 : 0.94 + 0.06 * Math.abs((i + lane) % 3);
        carAt(
          type,
          axis(v) + lane * 3.6 - 5.4,
          v,
          Math.atan((axis(v + 1) - axis(v - 1)) * 0.5),
          sz,
          tint,
        );
      }
    }
    for (let j = 0; j < 6; j++) {
      const s = j % 2 === 0 ? -1 : 1,
        gap = [34, 39, 37, 46, 31, 43][j],
        phase = s * time * (1.07 + j * 0.069) + [0, 32, 20, 30, 26, 4][j];
      for (
        let i = Math.floor((z - 90 - phase) / gap);
        i * gap + phase < z + 90;
        i++
      ) {
        for (let k = 0; k < (((i + j) & 3) === 1 ? 2 : 1); k++) {
          if (skip.has("p:" + j + ":" + i + ":" + k)) continue;
          const p = walkerPose(geo, j, i, k, time);
          if (p.z < -186 || p.z > 3898 || (p.z - z) * fz < -35) continue;
          pedestrian(
            ((Math.abs(i + j * 3) % 6) + 2 * k) % 6,
            p.x,
            p.z,
            k ? 0.92 : 0.97 + Math.abs(i % 4) * 0.016,
            p.yaw,
          );
        }
      }
    }
    for (const b of flying) {
      if (b.kind === "person") pedestrian(b.index, b.x, b.z, b.scale, b.yaw, b);
      else if (visible(b.x, b.z, 4))
        carAt(b.kind, b.x, b.z, b.yaw, b.scale, white, b);
    }
    if (state.hide && state.car) {
      // Switching to the driver's view hides only the body, not its lights.
      const car = state.car,
        model = sizes[car.kind || "ride"];
      contacts.push([
        state.x,
        state.z,
        car.yaw,
        model.width,
        model.length,
        car.lift || 0,
        1,
        1,
      ]);
      if (car.kind !== "ride" && state.beacon && !car.dead)
        flashes.push([state.x, state.z, model.height, 1]);
    }
    if (state.index != null && !state.hide) {
      if (state.car)
        carAt(
          state.car.kind || "ride",
          state.x,
          state.z,
          state.angle,
          1,
          white,
          state.car,
          1,
        );
      if (!state.car || state.board) {
        const name =
          (low && !state.board ? "avatar" : "avatarHD") + state.index;
        if (!meshes[name])
          upload(name, player(state.index, !low || !!state.board));
        const a = state.board || state;
        push(
          meshes[name],
          a.x,
          a.z,
          1,
          a.angle,
          white,
          1,
          state.board ? { lift: a.lift } : null,
        );
        if (!state.board || a.pose[1] < 0.52)
          contacts.push([a.x, a.z, a.angle, 0.59, 0.81, 0, 0, 1]);
      }
    }
    if (state.parked && !state.car) {
      const p = state.parked;
      if (Math.hypot(x - p.x, z - p.z) < 105 && visible(p.x, p.z, 4))
        carAt(p.kind, p.x, p.z, p.yaw, 1, white, p, 1);
    }
    if (state.gems?.length) {
      if (!meshes.gem) upload("gem", prism());
      for (let params of state.gems) push(meshes.gem, ...params);
    }
    return [...list, ...Object.values(meshes)];
  }
  return { gather, occupied };
}
