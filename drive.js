import { fleetType, sizes } from "./fleet.js?v=8";
// Local SI units. +Z is south, positive yaw turns towards +X (driver's left).
// Fleet dimensions drive the wheelbase, body contacts and inertia.
const north = -189,
  south = 3899;
const gaps = [57, 49, 63, 85],
  cruise = [8.1, 10.4, 11.9, 7.3];
const walkGaps = [34, 39, 37, 46, 31, 43],
  walkPhase = [0, 32, 20, 30, 26, 4];
const walkX = [-15.6, -18.42, 16.3, 17.54, -16.32, 15.5];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sane = (v) => (Number.isFinite(v) ? v : 0);
const toward = (v, a) => Math.sign(v) * Math.max(0, Math.abs(v) - a);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const laneX = (l) => l * 3.6 - 5.4;
const trafficPhase = (lane, t) => t * cruise[lane] + lane * 5;

// The renderer reads the *same* queue that provides contact velocities.
// Delay is tracked per NPC, so an overtaken car does not teleport on release.
// The renderer and physics may carry distinct module cache version strings.
const flightState = Symbol.for("midosuji.drive.flights");
function suspensionHeight(pitch, roll, half, width) {
  return (
    Math.abs(Math.sin(pitch)) * half * 0.72 +
    Math.abs(Math.sin(roll)) * width * 0.8
  );
}
export function flights(car) {
  return Array.from(car?.[flightState]?.values() ?? []);
}
const npcScale = (kind, l, i) =>
  kind === "taxi" || kind === "car" ? 0.94 + 0.06 * Math.abs((i + l) % 3) : 1;
const mass = (k) =>
  k === "fire" ? 2.65 : k === "ambulance" ? 1.65 : k === "patrol" ? 1.1 : 1;
const walkSpeed = (j) => (j % 2 ? 1 : -1) * (1.07 + j * 0.069);

// Keep the longitudinal schedule stable between map junctions. Some walkers
// turn onto a crossing. The same path and derivatives drive drawing and contacts.
export function walkerPose(geo, j, i, k, time) {
  const v = walkSpeed(j),
    raw = walkPhase[j] + i * walkGaps[j] + time * v;
  let z = raw,
    x = walkX[j],
    vx = 0,
    vz = v;
  let crossing = false;
  const list = geo.cross;
  if (j >= 4 && list?.length && (i + j) % 3 !== 0) {
    let lo = 0,
      hi = list.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (list[m] < raw) lo = m + 1;
      else hi = m;
    }
    // Alternating crossings keep each walker on the new sidewalk until
    // the next eligible turn. Adjacent junctions are at least 22 m apart.
    const parity = (i + j) & 1;
    const before = Math.floor((lo + 1 - parity) / 2);
    if (before & 1) x = -x;
    const q = (lo & 1) === parity ? lo : lo - 1;
    if (q >= 0 && q < list.length) {
      const d = raw - list[q],
        u = d / 12;
      if (Math.abs(u) < 1) {
        const start = d <= 0 ? x : -x,
          a = Math.PI * 0.5 * u;
        x = -start * Math.sin(a);
        vx = ((-start * Math.cos(a) * Math.PI) / 24) * v;
        z = list[q] + d * (1 - 0.8 * (1 - u * u) ** 2);
        vz = v * (1 - 0.8 * (1 - u * u) * (1 - 5 * u * u));
        crossing = true;
      }
    }
  }
  const slope = geo.axis(z + 0.5) - geo.axis(z - 0.5);
  vx += slope * vz;
  return {
    x: geo.axis(z) + x + (k ? (j === 1 ? 0.75 : -0.75) : 0),
    z: z + 0.32 * k,
    yaw: Math.atan2(vx, vz),
    vx,
    vz,
    crossing,
  };
}
const trafficState = Symbol.for("midosuji.drive.traffic");
export function trafficZ(car, lane, index, time, rawZ) {
  const laneState = car?.[trafficState]?.[lane];
  const npc = laneState?.get(index);
  if (!npc || Math.abs(time - npc.t) > 0.48) return rawZ;
  return npc.z + (time - npc.t) * npc.v;
}

// Broad phase over the static scene. Keep only nearby segment slices in each
// eight-metre cell, so repeated chassis probes do not traverse the entire city.
function streetGrid(geo) {
  const grid = new Map();
  const key = (x, z) => Math.floor(x / 8) + 65536 * Math.floor(z / 8);
  function add(ax, az, bx, bz, r = 0) {
    const dx = bx - ax,
      dz = bz - az;
    const item = { ax, az, dx, dz, r, len2: dx * dx + dz * dz };
    const pad = r + 1.15;
    for (
      let x = Math.floor((Math.min(ax, bx) - pad) / 8);
      x <= Math.floor((Math.max(ax, bx) + pad) / 8);
      x++
    )
      for (
        let z = Math.floor((Math.min(az, bz) - pad) / 8);
        z <= Math.floor((Math.max(az, bz) + pad) / 8);
        z++
      ) {
        const k = x + 65536 * z;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(item);
      }
  }
  for (const { x, z, r, poly } of geo.collision ?? []) {
    if (!poly) {
      add(x, z, x, z, r);
      continue;
    }
    for (let j = 1, k = poly.length - 2; j < poly.length; k = j, j += 2)
      add(poly[k], poly[k + 1], poly[j], poly[j + 1]);
  }
  for (const { x, z, type, a = 0 } of geo.objects ?? []) {
    if (type === "rail" || type === "barrier" || type === "coneBar") {
      const n = type === "coneBar" ? 4 : 2;
      add(x, z, x + n * Math.tan(a), z + n, type === "coneBar" ? 0.075 : 0.15);
    } else if (type === "lamp" || type === "sign" || type === "cone")
      add(x, z, x, z, 0.165);
  }
  return (x, z) => grid.get(key(x, z));
}

export function createDrive(geo, occupied = () => false) {
  const { axis } = geo;
  const solids = streetGrid(geo);
  const car = {};
  const airborne = new Map(),
    people = [],
    nearby = [];
  Object.defineProperty(car, flightState, { value: airborne });
  let half, width, shaft, patches, heft, up, hop, tilt, bank;
  let front, rear, track, radius, inertia;
  const traffic = gaps.map(() => new Map());
  Object.defineProperty(car, trafficState, { value: traffic });
  let lateral,
    spin,
    pitchRate,
    rollRate,
    heldLane,
    impactTimer,
    smokeTimer,
    lastTrack,
    brakeDelay,
    skidding,
    previousTime;
  const tangent = (z) => Math.atan((axis(z + 2.5) - axis(z - 2.5)) / 5);
  const trafficOn = geo.traffic !== false,
    peopleOn = geo.people !== false;
  function reset(z, time = 0, kind = "ride") {
    if (!["ride", "fire", "ambulance", "patrol"].includes(kind)) kind = "ride";
    const spec = sizes[kind] ?? sizes.car;
    half = Math.max(kind === "ride" ? 2.289 : 0, spec.length * 0.5);
    width = kind === "ride" ? 0.949 : spec.width * 0.5;
    shaft = half - width;
    heft = mass(kind);
    patches = Array.from(
      { length: Math.ceil((2 * shaft) / 0.91) + 1 },
      (_, i) => shaft * ((2 * i) / Math.ceil((2 * shaft) / 0.91) - 1),
    );
    front = (1.355 * half) / 2.289;
    rear = (1.386 * half) / 2.289;
    track = spec.track;
    radius = spec.radius;
    inertia = 1.92 * (half / 2.289) ** 2;
    airborne.clear();
    up = hop = tilt = bank = 0;
    z = clamp(sane(z), north + 6, south - 6);
    time = sane(time);
    // A time-dependent clear start, favouring a long runway in front and
    // sufficient braking room for the nearest vehicle approaching from behind.
    let best = -Infinity;
    heldLane = -1.8;
    const requested = z;
    if (trafficOn)
      for (const adjust of [0, 6, -6, 12, -12, 18, -18]) {
        const trial = clamp(requested + adjust, north + 6, south - 6);
        for (let l of [1, 2, 0, 3]) {
          const gap = gaps[l],
            phase = trafficPhase(l, time);
          const tail = trial - phase - Math.floor((trial - phase) / gap) * gap;
          if (Math.min(tail, gap - tail) < Math.max(6.4, half + 3.8)) continue;
          const score =
            Math.min(tail * 1.6, gap - tail) - Math.abs(laneX(l)) * 0.3;
          if (score > best) {
            best = score;
            heldLane = laneX(l);
            z = trial;
          }
        }
        if (Number.isFinite(best)) break;
      }
    Object.assign(car, {
      kind,
      lift: 0,
      bodyPitch: 0,
      bodyRoll: 0,
      x: axis(z) + heldLane,
      z,
      yaw: tangent(z),
      speed: 0,
      damage: 0,
      steer: 0,
      roll: 0,
      pitch: 0,
      wheel: 0,
      braking: false,
      slip: 0,
      dead: false,
      hitX: 0,
      hitZ: 0,
    });
    for (const lane of traffic) lane.clear();
    lateral =
      spin =
      pitchRate =
      rollRate =
      impactTimer =
      smokeTimer =
      brakeDelay =
        0;
    previousTime = time;
    skidding = false;
    lastTrack = null;
    return car;
  }
  reset(0);

  function step(dt, input = {}, time = previousTime + dt) {
    const events = [];
    if (!(dt > 0) || !Number.isFinite(dt)) return events;
    dt = Math.min(0.5, dt);
    time = Number.isFinite(time) ? time : previousTime + dt;
    const frozen = Math.abs(time - previousTime) < 1e-7;
    if (Math.abs(time - previousTime) > 0.65)
      for (const lane of traffic) lane.clear();
    previousTime = time;
    const count = Math.ceil(dt * 120),
      h = dt / count;
    const gas = clamp(sane(input?.gas), -1, 1),
      turn = clamp(sane(input?.turn), -1, 1);
    const hand = Boolean(input?.brake);
    let sx, sz, ux, uz;
    function frame() {
      sx = Math.sin(car.yaw);
      sz = Math.cos(car.yaw);
      ux = sz;
      uz = -sx;
    }
    function emit(type, x, z, yaw, power, len = 0) {
      events.push({ type, x, z, yaw, power: clamp(power, 0, 1), len });
    }
    // Ballistic height is independent from the standing actor's foot pivot.
    // Contact energy drives angular velocity; tyre damping takes over at rest.
    function launch(body, nx, nz, closing, lever = 0) {
      if (closing < 1.1 || airborne.has(body.id)) return;
      const person = body.kind === "person";
      const strength = clamp(closing / (person ? 20 : 24), 0, 1.25);
      const side = nx * Math.cos(body.yaw) - nz * Math.sin(body.yaw);
      const axial = nx * Math.sin(body.yaw) + nz * Math.cos(body.yaw);
      const impulse =
        (closing * (person ? 0.76 : 0.61)) / Math.sqrt(mass(body.kind));
      const angle = person ? 4.1 : 1.75;
      Object.assign(body, {
        lift: 0,
        altitude: 0,
        pitch: 0,
        roll: 0,
        phase: 0,
        ground: 0,
        vx: body.vx + nx * impulse,
        vz: body.vz + nz * impulse,
        up: ((person ? 5.3 : 4.35) * strength) / Math.sqrt(mass(body.kind)),
        turn: clamp(
          (lever * 1.1 + side * 0.74 + axial * 0.38) * strength,
          -2.8,
          2.8,
        ),
        tilt: -axial * angle * strength,
        bank: (side + 0.19 * axial) * angle * strength,
      });
      airborne.set(body.id, body);
    }
    function settle(t) {
      if (hop > 0 || up > 0) {
        up -= 9.81 * h;
        hop += up * h;
        if (hop <= 0) {
          hop = 0;
          up = up < -0.85 ? -up * 0.28 : 0;
        }
      }
      const spring = hop > 0 ? 8 : 65,
        damper = hop > 0 ? 2.6 : 12;
      tilt -= h * (car.bodyPitch * spring + tilt * damper);
      bank -= h * (car.bodyRoll * spring + bank * damper);
      car.bodyPitch += tilt * h;
      car.bodyRoll += bank * h;
      car.lift =
        hop + suspensionHeight(car.bodyPitch, car.bodyRoll, half, width);
      if (
        car.lift < 0.0001 &&
        hop === 0 &&
        Math.abs(tilt) + Math.abs(bank) < 0.001
      ) {
        car.bodyPitch = car.bodyRoll = car.lift = tilt = bank = 0;
      }
      for (const [id, b] of airborne) {
        const person = b.kind === "person";
        b.phase += h;
        if (!b.ground) {
          b.up -= 9.81 * h;
          b.altitude += b.up * h;
          if (b.altitude <= 0) {
            b.altitude = 0;
            if (b.up < -1.15) {
              b.up *= -0.31;
              b.turn *= 0.71;
              b.tilt *= -0.22;
              b.bank *= -0.22;
            } else {
              b.up = 0;
              b.ground = h;
            }
          }
        } else b.ground += h;
        const spring = b.ground ? 41 : person ? 2.3 : 4.2;
        const damp = b.ground ? 10.5 : person ? 1.45 : 2.4;
        b.tilt -= h * (b.pitch * spring + b.tilt * damp);
        b.bank -= h * (b.roll * spring + b.bank * damp);
        b.roll += b.bank * h;
        b.pitch += b.tilt * h;
        b.lift =
          b.altitude +
          (person ? 0 : suspensionHeight(b.pitch, b.roll, b.half, b.width));
        b.yaw += b.turn * h;
        b.turn *= Math.exp(-h * (b.ground ? 5 : 0.6));
        const drag = Math.exp(-h * (b.ground ? 5 : person ? 0.98 : 0.36));
        b.vx *= drag;
        if (person || !b.ground) b.vz *= drag;
        b.x += b.vx * h;
        b.z += b.vz * h;
        // Resolve impacts with facades and street furniture during the slide.
        if (!b.ground) {
          const r = person ? 0.26 : sizes[b.kind].width * b.scale * 0.5;
          const cell = solids(b.x, b.z);
          if (cell)
            for (const wall of cell) {
              const dx = b.x - wall.ax,
                dz = b.z - wall.az;
              const f = wall.len2
                ? clamp((dx * wall.dx + dz * wall.dz) / wall.len2, 0, 1)
                : 0;
              const x = dx - wall.dx * f,
                z = dz - wall.dz * f,
                d = Math.hypot(x, z);
              if (d < 1e-6 || d > r + wall.r) continue;
              const nx = x / d,
                nz = z / d;
              b.x += nx * (r + wall.r - d);
              b.z += nz * (r + wall.r - d);
              const rebound = 1.33 * Math.min(0, nx * b.vx + nz * b.vz);
              b.vx -= nx * rebound;
              b.vz -= nz * rebound;
            }
        }
        if (b.ground > 0) {
          // Blend into the same live path (including any stopped queue).
          // Match endpoint velocity so the renderer can release the override.
          const duration = person ? 2.25 : 2.7;
          const p = clamp(b.ground / duration, 0, 1);
          let pose;
          if (person) pose = walkerPose(geo, b.l, b.i, b.k, t);
          else {
            // Resume the lane at the displaced position. Never drag a struck
            // vehicle backwards through its pursuer to catch a fixed timetable.
            const z = b.z;
            b.vz +=
              ((frozen ? 0 : cruise[b.l]) - b.vz) * (1 - Math.exp(-h * 2.2));
            pose = { x: axis(z) + laneX(b.l), z, yaw: tangent(z) };
            if (p === 1)
              traffic[b.l].set(b.i, {
                z,
                v: b.vz,
                t,
                ahead: z > trafficPhase(b.l, t) + b.i * gaps[b.l],
              });
          }
          const blend = 1 - Math.exp((-h * 6 * p) / Math.max(0.001, 1 - p));
          b.x += (pose.x - b.x) * blend;
          b.z += (pose.z - b.z) * blend;
          b.yaw += wrap(pose.yaw - b.yaw) * blend;
          if (p === 1) airborne.delete(id);
        }
      }
    }
    function impact(nx, nz, penetration, x, z, vx = 0, vz = 0, other = null) {
      if (car.dead) return;
      const rx = x - car.x,
        rz = z - car.z;
      const arm = rz * nx - rx * nz;
      const forward = nx * sx + nz * sz,
        side = nx * ux + nz * uz;
      const closing =
        nx * vx + nz * vz - car.speed * forward - lateral * side - spin * arm;
      car.x += nx * (penetration + 0.0003);
      car.z += nz * (penetration + 0.0003);
      if (closing <= 0) return;
      if (other && airborne.has(other.id)) {
        const dv = (closing * heft) / (heft + mass(other.kind));
        other.vx -= nx * dv;
        other.vz -= nz * dv;
      } else if (other) {
        const armB = (x - other.x) * nz - (z - other.z) * nx;
        launch(other, -nx, -nz, closing, armB);
      }
      const impulse =
        (closing * (closing > 2 ? 1.18 : 1)) /
        (1 + (arm * arm) / inertia + (other ? heft / mass(other.kind) : 0));
      car.speed += forward * impulse;
      lateral += side * impulse;
      spin = clamp(spin + (arm * impulse) / inertia, -3.3, 3.3);
      if (closing < 1.3 || impactTimer > 0) return;
      impactTimer = 0.28;
      const localX = clamp(rx * ux + rz * uz, -width, width);
      const localZ = clamp(rx * sx + rz * sz, -half, half);
      car.hitX = localX;
      car.hitZ = localZ;
      const severity = closing / (23 * Math.sqrt(heft));
      if (closing > 7.5) {
        const kick =
          clamp((closing - 7.5) / (other ? 21 : 18), 0, 1.35) / Math.sqrt(heft);
        up = Math.max(up, kick * (other ? 3.6 : 4.85));
        tilt = clamp(tilt - forward * kick * 1.56, -2.1, 2.1);
        bank = clamp(bank + (side * 1.85 + localX * 0.45) * kick, -2.5, 2.5);
      }
      const zone =
        1 + 0.26 * Math.abs(side) + 0.11 * Math.max(0, localZ / half);
      car.damage = clamp(car.damage + severity * severity * zone, 0, 1);
      pitchRate += clamp(-forward * severity * 2.7, -2.5, 2.5);
      rollRate += clamp(side * severity * 3, -2.4, 2.4);
      emit("hit", x, z, Math.atan2(nx, nz), severity);
      if (car.damage >= 1) {
        car.dead = true;
        car.braking = true;
        car.speed = lateral = spin = car.slip = 0;
        emit("explosion", car.x, car.z, car.yaw, Math.max(0.75, severity));
      }
    }
    function walls() {
      // The four overlapping contact discs put a radius on each bumper and
      // still catch low obstacles and thin rails between wheel centres.
      for (const offset of patches) {
        if (car.dead) break;
        const x = car.x + sx * offset,
          z = car.z + sz * offset,
          r = width;
        let depth = 0,
          nx = 0,
          nz = 0;
        const roadX = x - axis(z),
          edge = geo.objects ? 104 : 7.73;
        if (z < north + r) {
          depth = north + r - z;
          nz = 1;
        }
        if (z > south - r) {
          depth = z - south + r;
          nz = -1;
        }
        if (Math.abs(roadX) > edge - r) {
          const tangentSlope = axis(z + 0.5) - axis(z - 0.5);
          const n = Math.hypot(1, tangentSlope);
          depth = (Math.abs(roadX) - edge + r) / n;
          nx = -Math.sign(roadX) / n;
          nz = -nx * tangentSlope;
        }
        const cell = solids(x, z);
        if (cell)
          for (const wall of cell) {
            const dx = x - wall.ax,
              dz = z - wall.az;
            const t = wall.len2
              ? clamp((dx * wall.dx + dz * wall.dz) / wall.len2, 0, 1)
              : 0;
            const u = dx - wall.dx * t,
              v = dz - wall.dz * t;
            const rr = r + wall.r,
              q = u * u + v * v;
            if (q >= rr * rr) continue;
            const d = Math.sqrt(q);
            if (rr - d <= depth || d < 1e-7) continue;
            depth = rr - d;
            nx = u / d;
            nz = v / d;
          }
        if (depth > 0) impact(nx, nz, depth, x - nx * r, z - nz * r);
      }
    }
    function actors(t) {
      const across = car.x - axis(car.z);
      for (let l = 0; l < 4; l++) {
        const map = traffic[l],
          base = trafficPhase(l, t),
          gap = gaps[l],
          speed = cruise[l];
        const nearest = Math.round((car.z - base) / gap);
        for (const [id, npc] of map)
          if (Math.abs(id - nearest) > 6 || Math.abs(npc.z - car.z) > 220)
            map.delete(id);
        let leader = Infinity,
          leadSize = 2.29;
        for (let i = nearest + 2; i >= nearest - 5; i--) {
          const raw = base + i * gap;
          let npc = map.get(i);
          const moving = airborne.size && airborne.get("v:" + l + ":" + i);
          if (moving) {
            leader = moving.z;
            leadSize = moving.half;
            collidePlayer(moving);
            continue;
          }
          const current = npc?.z ?? raw;
          if (!npc && current < car.z - 207) break;
          const kind = fleetType(l, i),
            scale = npcScale(kind, l, i);
          const peerHalf = sizes[kind].length * scale * 0.5;
          const peerWidth = sizes[kind].width * scale * 0.5;
          let bound = leader - leadSize;
          if (peopleOn)
            for (const p of people) {
              const dz = p.z - current;
              if (!p.crossing || dz <= 0 || dz > 24 || airborne.has(p.id))
                continue;
              const ahead = clamp(dz / Math.max(npc?.v ?? speed, 1), 0, 0.85);
              const off = p.x - axis(p.z) - laneX(l);
              if (
                Math.abs(off + p.vx * ahead) < peerWidth + 0.7 ||
                Math.abs(off) < peerWidth + 0.42
              )
                bound = Math.min(bound, p.z - 0.36);
            }
          if (
            current <= car.z - half - peerHalf + 0.43 &&
            Math.abs(across - laneX(l)) <
              (car.dead ? 3.2 : width + peerWidth + 0.17) &&
            car.speed * sz - lateral * sx >= -0.18
          )
            bound = Math.min(bound, car.z - half);
          const distance = bound - current - peerHalf;
          let z = raw,
            v = frozen ? 0 : speed;
          if (npc || distance < 21) {
            if (!npc) npc = { z: raw, v };
            const target = Math.min(
              speed * (npc.ahead && npc.z > raw ? 0.79 : 1.17),
              Math.sqrt(Math.max(0, 2 * 6.8 * (distance - 1.52))),
            );
            v = frozen ? 0 : clamp(target, npc.v - 8.8 * h, npc.v + 3.3 * h);
            z = Math.max(
              npc.z,
              Math.min(
                npc.ahead ? Infinity : raw,
                npc.z + v * h,
                bound - peerHalf - 0.86,
              ),
            );
            if (npc.ahead && z <= raw) npc.ahead = false;
            if (!npc.ahead && z >= raw - 0.0001 && distance >= 21)
              map.delete(i);
            else {
              v = frozen ? 0 : clamp((z - npc.z) / h, 0, speed * 1.2);
              npc.z = z;
              npc.v = v;
              npc.t = t;
              map.set(i, npc);
            }
          }
          leader = z;
          leadSize = peerHalf;
          if (
            z < -185 ||
            z > 3920 ||
            Math.abs(car.z - z) >
              (people.length || airborne.size ? 45 : half + peerHalf)
          )
            continue;
          const id = "v:" + l + ":" + i;
          const x = axis(z) + laneX(l);

          const slope = (axis(z + 1) - axis(z - 1)) * 0.5;
          const peer = {
            x,
            z,
            id,
            kind,
            scale,
            l,
            i,
            index: i,
            yaw: Math.atan(slope),
            vx: v * slope,
            vz: v,
            half: peerHalf,
            width: peerWidth,
          };
          if (peopleOn || airborne.size) nearby.push(peer);
          collidePlayer(peer);
        }
      }
    }
    function collidePlayer(peer) {
      const { x, z, kind, half: peerHalf, width: peerWidth } = peer;
      const dx = car.x - x,
        dz = car.z - z;
      if (
        car.dead ||
        Math.abs(car.lift - (peer.lift || 0)) > sizes[kind].height ||
        dx * dx + dz * dz > (half + peerHalf) ** 2
      )
        return;
      const tz = Math.cos(peer.yaw),
        tx = Math.sin(peer.yaw);
      // Nearest points between two swept bumper centerlines. Both end
      // projections are needed for grazing, reverse and perpendicular hits.
      let best = 1e9,
        nx = 0,
        nz = 0,
        px = 0,
        pz = 0;
      const a = shaft,
        b = peerHalf - peerWidth;
      for (let side of [-1, 1]) {
        const u = side * a;
        const w = clamp((dx + sx * u) * tx + (dz + sz * u) * tz, -b, b);
        const e = side * b;
        const q = clamp((tx * e - dx) * sx + (tz * e - dz) * sz, -a, a);
        for (let k = 0; k < 2; k++) {
          const d = k ? u : q,
            f = k ? w : e;
          const ax = dx + sx * d - tx * f,
            az = dz + sz * d - tz * f;
          const dist = ax * ax + az * az;
          if (dist < best) {
            best = dist;
            nx = ax;
            nz = az;
            px = car.x + d * sx;
            pz = car.z + d * sz;
          }
        }
      }
      const r = width + peerWidth;
      if (best < r * r && best > 1e-12) {
        let d = Math.sqrt(best);
        nx /= d;
        nz /= d;
        impact(
          nx,
          nz,
          r - d,
          px - width * nx,
          pz - width * nz,
          peer.vx,
          peer.vz,
          peer,
        );
      }
    }
    // Build the same local walkers as city.js, including crossing companions.
    function walkers(t) {
      people.length = 0;
      const center = Math.abs(car.x - axis(car.z)) < 9.4 && Math.abs(sx) < 0.18;
      let range = Math.max(26, Math.hypot(car.speed, lateral) * 1.4);
      for (let j = center && range <= 26 ? 4 : 0; j < 6; j++) {
        const phase = walkPhase[j] + t * walkSpeed(j),
          gap = walkGaps[j];
        for (
          let i = Math.ceil((car.z - range - 6 - phase) / gap);
          i * gap + phase < car.z + range + 6;
          i++
        ) {
          if (i * gap + phase < -186 || i * gap + phase > 3898) continue;
          for (let k = 0; k < (((i + j) & 3) === 1 ? 2 : 1); k++) {
            const p = walkerPose(geo, j, i, k, t);
            if (center && !p.crossing && range <= 26) continue;
            const id = "p:" + j + ":" + i + ":" + k;
            if (airborne.has(id)) continue;
            if (frozen) p.vx = p.vz = 0;
            p.id = id;
            p.kind = "person";
            p.scale = k ? 0.92 : 0.97 + Math.abs(i % 4) * 0.016;
            p.index = (Math.abs(i + j * 3) + 2 * k) % 6;
            p.l = j;
            p.i = i;
            p.k = k;
            people.push(p);
          }
        }
      }
    }
    function emergency() {
      const vx = car.speed * sx + lateral * ux,
        vz = car.speed * sz + lateral * uz;
      const speed = Math.hypot(vx, vz);
      const direction = car.speed < 0 || (!car.speed && gas < 0) ? -1 : 1;
      const ax = speed > 0.8 ? vx / speed : sx * direction,
        az = speed > 0.8 ? vz / speed : sz * direction;
      let level = 0;
      for (const p of people) {
        const rx = p.x - car.x,
          rz = p.z - car.z;
        const along = rx * ax + rz * az;
        if (
          along < 0.12 ||
          along > half + 1.85 + speed * 0.31 + (speed * speed) / 17
        )
          continue;
        const look = Math.min(1.1, along / Math.max(1, speed));
        const miss = Math.min(
          Math.abs(rx * az - rz * ax),
          Math.abs((rx + look * p.vx) * az - (rz + look * p.vz) * ax),
        );
        if (miss > width + 0.91) continue;
        // A crossing walker can emerge inside the stopping distance. Do
        // not force the speed to zero on the crosswalk before actual contact.
        if (p.crossing) level = Math.max(10.3, level);
        else
          level = Math.max(
            level,
            clamp(
              (speed * speed) / (2 * Math.max(0.1, along - half - 1.2)),
              12.8,
              29,
            ),
          );
      }
      return level;
    }
    function touch(p, body, s, c, end, r, vx, vz) {
      const dx = p.x - body.x,
        dz = p.z - body.z;
      const q = clamp(dx * s + dz * c, -end, end);
      const x = dx - q * s,
        z = dz - q * c,
        rr = r + 0.275 * p.scale;
      if (x * x + z * z >= rr * rr) return;
      const dist = Math.hypot(x, z);
      if (dist < 0.00001) return;
      const nx = x / dist,
        nz = z / dist;
      const closing = (vx - p.vx) * nx + (vz - p.vz) * nz;
      if (closing <= 1.1 || Math.hypot(vx, vz) < 1.35) return;
      launch(p, nx, nz, closing, (dx * c - dz * s) * 0.65);
      if (body === car) {
        car.speed *= 0.95;
        pitchRate -= clamp(closing * 0.032, 0, 0.8);
        car.braking = true;
      }
    }
    // A struck car can graze another lane during the slide. Test against the
    // visible actor, not its unperturbed schedule. Transfer momentum only when
    // the contacting surfaces approach one another.
    function chainContacts() {
      for (const a of airborne.values()) {
        if (a.kind === "person" || a.ground > 0.85) continue;
        const sx = Math.sin(a.yaw),
          sz = Math.cos(a.yaw),
          u = a.half - a.width;
        for (const b of nearby) {
          if (airborne.has(b.id) || a.lift > sizes[b.kind].height) continue;
          const ex = b.x - a.x,
            ez = b.z - a.z;
          if (ex * ex + ez * ez > (a.half + b.half) ** 2) continue;
          const tx = Math.sin(b.yaw),
            tz = Math.cos(b.yaw),
            v = b.half - b.width;
          const r = a.width + b.width;
          let best = r * r,
            nx = 0,
            nz = 0,
            lever = 0;
          for (const sign of [-1, 1]) {
            for (let source = 0; source < 2; source++) {
              const q = source
                ? sign * u
                : clamp(
                    (ex + tx * v * sign) * sx + (ez + tz * v * sign) * sz,
                    -u,
                    u,
                  );
              const w = source
                ? clamp((sx * q - ex) * tx + (sz * q - ez) * tz, -v, v)
                : sign * v;
              const dx = ex + tx * w - sx * q,
                dz = ez + tz * w - sz * q;
              const d = dx * dx + dz * dz;
              if (d < best) {
                best = d;
                nx = dx;
                nz = dz;
                lever = w;
              }
            }
          }
          if (best >= r * r || best < 1e-8) continue;
          const d = Math.sqrt(best);
          nx /= d;
          nz /= d;
          const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          a.x -= nx * (r - d);
          a.z -= nz * (r - d);
          if (closing <= 0) continue;
          const dv = (closing * mass(b.kind)) / (mass(a.kind) + mass(b.kind));
          a.vx -= nx * dv;
          a.vz -= nz * dv;
          launch(b, nx, nz, closing, lever * (nx * tz - nz * tx));
        }
      }
    }
    function walkerContacts() {
      for (const p of people) {
        if (!car.dead && car.lift < 1.5)
          touch(
            p,
            car,
            sx,
            sz,
            shaft,
            width,
            sx * car.speed + ux * lateral,
            sz * car.speed + uz * lateral,
          );
        if (!p.crossing || airborne.has(p.id)) continue;
        for (const a of nearby) {
          if (Math.abs(a.z - p.z) > a.half + 0.4 || airborne.has(a.id))
            continue;
          touch(
            p,
            a,
            Math.sin(a.yaw),
            Math.cos(a.yaw),
            a.half - a.width,
            a.width,
            a.vx,
            a.vz,
          );
          if (airborne.has(p.id)) break;
        }
      }
    }
    for (let j = 0; j < count; j++) {
      const t = frozen ? time : time - dt + (j + 1) * h;
      frame();
      impactTimer = Math.max(0, impactTimer - h);
      smokeTimer -= h;
      settle(t);
      if (peopleOn) walkers(t);
      nearby.length = 0;
      if (!car.dead) {
        const v = car.speed,
          abs = Math.abs(v);
        const emergencyLevel = peopleOn ? emergency() : 0;
        const stopping = gas * v < 0;
        if (stopping || emergencyLevel > 0) brakeDelay = 0.15;
        else if (!gas) brakeDelay = 0;
        else brakeDelay = Math.max(0, brakeDelay - h);
        car.braking = hand || stopping || emergencyLevel > 0 || brakeDelay > 0;
        const torque =
          (gas > 0 ? 7.6 / (1 + abs * 0.023) : 4.2) / Math.sqrt(heft);
        const power = car.braking ? 0 : gas * torque * (1 - 0.48 * car.damage);
        const decel = emergencyLevel
          ? emergencyLevel
          : stopping
            ? 11.4 * Math.abs(gas)
            : hand || brakeDelay > 0
              ? 7.2
              : 0.27;
        let u = toward(
          v + power * h,
          h * (decel + 0.00183 * v * v + 0.01 * abs),
        );
        // Gentle heading and lane hold. Turning, sliding, leaving the main road
        // or pointing across it suspends assistance; reverse uses reverse feedback.
        const offset = car.x - axis(car.z);
        const heading = tangent(car.z);
        const dir = v < 0 ? -1 : 1;
        const ahead = dir * clamp(5 + abs * 0.68, 5, 24);
        const desired = Math.atan((axis(car.z + ahead) - axis(car.z)) / ahead);
        const error = wrap(desired - car.yaw);
        if (Math.abs(turn) > 0.04 || hand || Math.abs(offset) > 8)
          heldLane = clamp(offset, -5.6, 5.6);
        const assist =
          !hand &&
          Math.abs(offset) < 7.1 &&
          Math.abs(wrap(heading - car.yaw)) < 0.53
            ? clamp(
                (error * dir + ((heldLane - offset) * 0.41) / Math.abs(ahead)) *
                  0.78,
                -0.138,
                0.138,
              ) *
              (1 - Math.min(1, Math.abs(turn) * 5))
            : 0;
        const lock = 0.575 / (1 + 0.038 * abs + 0.00223 * abs * abs);
        car.steer +=
          (turn * lock + assist - car.steer) *
          (1 - Math.exp(-h * (turn ? 7.5 : 11.5)));
        // Dynamic bicycle model. Front and rear forces saturate independently;
        // longitudinal loading shifts their grip and a locked rear axle slides.
        const c = Math.cos(car.steer),
          s = Math.sin(car.steer);
        const transfer = clamp(car.pitch * 2.3, -0.17, 0.17);
        const gf = 10.5 * (0.51 - transfer) * (stopping ? 0.79 : 1);
        const gr = 10.5 * (0.49 + transfer) * (hand ? 0.11 : 1);
        const af = Math.atan2(
          (lateral + front * spin) * c - u * s,
          Math.max(2, abs),
        );
        const ar = Math.atan2(lateral - rear * spin, Math.max(2, abs));
        const ff = -gf * Math.tanh((af * 74) / gf),
          fr = -gr * Math.tanh((ar * 76) / gr);
        const sideForce = ff * c + fr;
        spin +=
          h *
          ((front * ff * c - rear * fr) / inertia -
            spin * (hand ? 0.62 : 1.68));
        const slow = clamp((4.2 - abs) * 0.45, 0, 1);
        const kinematic = (u * Math.tan(car.steer)) / (front + rear);
        spin += (kinematic - spin) * slow * (1 - Math.exp(-h * 21));
        spin = clamp(spin, -2.6, 2.6);
        lateral += h * (sideForce - spin * u);
        lateral +=
          (kinematic * rear - lateral) * slow * (1 - Math.exp(-h * 21));
        u += h * (-s * ff + spin * lateral);
        car.speed = clamp(u, -10.8, 39.5);
        if (Math.abs(car.speed) < 0.018 && !power) car.speed = 0;
        car.yaw = wrap(car.yaw + spin * h);
        frame();
        const px = car.x,
          pz = car.z;
        const wx = sx * car.speed + ux * lateral,
          wz = sz * car.speed + uz * lateral;
        car.x += h * wx;
        car.z += h * wz;
        walls();
        // The injected walker occupancy function also covers custom geometry
        // and boundaries not present in the street object list.
        if (
          !car.dead &&
          (!geo.collision || !geo.collision.length || Math.abs(offset) > 18)
        ) {
          const tip = car.speed < 0 ? -half : half;
          if (occupied(car.x + sx * tip, car.z + sz * tip)) {
            car.x = px;
            car.z = pz;
            impact(
              -Math.sign(tip) * sx,
              -Math.sign(tip) * sz,
              0,
              px + tip * sx,
              pz + tip * sz,
            );
          }
        }
        if (trafficOn) actors(t);
        if (!car.dead) walls();
        const strain =
          clamp(
            Math.max(Math.abs(ar) * 3.5, Math.abs(af) * 1.7, hand ? 0.87 : 0),
            0,
            1,
          ) * clamp((abs - 1) / 4, 0, 1);
        car.slip += (strain - car.slip) * (1 - Math.exp(-12 * h));
        if (car.dead) car.slip = 0;
        car.wheel = wrap(car.wheel + (hand ? 0 : (car.speed * h) / radius));
        const accel = clamp((car.speed - v) / h, -12, 8);
        pitchRate += h * (88 * (0.006 * accel - car.pitch) - 13 * pitchRate);
        rollRate += h * (76 * (0.009 * sideForce - car.roll) - 11 * rollRate);
        car.pitch = clamp(car.pitch + pitchRate * h, -0.149, 0.149);
        car.roll = clamp(car.roll + rollRate * h, -0.17, 0.17);
        if (!car.dead && car.slip > 0.49 && abs > 2.8) {
          const cx = car.x - rear * sx,
            cz = car.z - rear * sz;
          if (!skidding) {
            skidding = true;
            lastTrack = [cx, cz, car.yaw];
          }
          const len = Math.hypot(cx - lastTrack[0], cz - lastTrack[1]);
          if (len > 0.265) {
            for (const side of [-track, track]) {
              const x = cx + ux * side,
                z = cz + uz * side;
              const dx = x - lastTrack[0] - Math.cos(lastTrack[2]) * side;
              const dz = z - lastTrack[1] + Math.sin(lastTrack[2]) * side;
              emit(
                "skid",
                x,
                z,
                Math.atan2(dx, dz),
                car.slip,
                Math.hypot(dx, dz),
              );
            }
            lastTrack = [cx, cz, car.yaw];
          }
        } else skidding = false;
      } else if (trafficOn) actors(t);
      if (airborne.size && nearby.length) chainContacts();
      if (peopleOn) walkerContacts();
      if (
        smokeTimer <= 0 &&
        (car.dead || car.damage > 0.53 || car.slip > 0.72)
      ) {
        const trunk = car.damage > 0.53 || car.dead;
        const d = trunk ? 1.52 : -rear;
        emit(
          "smoke",
          car.x + sx * d,
          car.z + sz * d,
          car.yaw,
          trunk ? car.damage : car.slip * 0.53,
        );
        smokeTimer = 0.09;
      }
    }
    return events;
  }
  function park() {
    lateral =
      spin =
      pitchRate =
      rollRate =
      up =
      hop =
      tilt =
      bank =
      brakeDelay =
      impactTimer =
      smokeTimer =
        0;
    skidding = false;
    lastTrack = null;
    airborne.clear();
    Object.assign(car, {
      lift: 0,
      bodyPitch: 0,
      bodyRoll: 0,
      speed: 0,
      steer: 0,
      roll: 0,
      pitch: 0,
      braking: false,
      slip: 0,
    });
  }
  return { car, reset, step, park };
}
