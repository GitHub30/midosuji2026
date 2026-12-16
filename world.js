import {
  onStreet,
  passage,
  sample,
  boardingCamera,
  insideCar,
} from "./sequence.js?v=8";
import { sizes } from "./fleet.js?v=8";
import { createDrive } from "./drive.js?v=8";
import { junctions } from "./geo-detail.js?v=8";
import { createPrisms } from "./prisms.js?v=8";
import { geography, scenery, clamp } from "./city.js?v=8";
import { createGPU } from "./gpu.js?v=8";
const PI = Math.PI;
export async function create(
  canvas,
  mini,
  data,
  areas,
  prefs,
  notify,
  stopAuto,
  toast,
  session,
) {
  const gpu = await createGPU(canvas),
    geo = geography(data, areas),
    { axis, district } = geo;
  const { gather, occupied } = await scenery(gpu, geo);
  let x,
    z,
    yaw,
    pitch,
    zoom = 1,
    cam = false,
    halt = true,
    auto = false,
    raf,
    speed = 0,
    bob = 0,
    elapsed = 0,
    prev = 0,
    ui = 0;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const drive = createDrive(geo, occupied),
    { car } = drive,
    fx = gpu.effects;
  const magic = createPrisms(
    areas,
    axis,
    fx,
    toast,
    session.sfx,
    session.earned,
  );
  let driving = false,
    first = false,
    angle = 0,
    phase = 0,
    stride = 0,
    shock = 0,
    braking = false,
    freeLook = 0,
    prevPitch = 0;
  const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let transition = null,
    parked = false;
  function clearTransition() {
    if (transition) session.transition(null);
    transition = null;
    parked = false;
  }
  function ride(on) {
    clearTransition();
    driving = on;
    reset();
    stopAuto();
    magic.clear();
    if (on) {
      drive.reset(z, elapsed, session.vehicle);
      x = car.x;
      z = car.z;
      yaw = car.yaw;
    } else {
      x = axis(z) - walkOffset;
      yaw = Math.atan((axis(z + 12) - axis(z)) / 12) + 0.135;
    }
    angle = yaw;
    pitch = first ? 0.016 : driving ? -0.158 : -0.053;
    stride = phase = shock = speed = freeLook = ui = 0;
    session.status(on ? car : null, null, first);
  }
  // A called vehicle meets the pedestrian at the service lane. When the previous
  // car is still within reach we keep its position, heading and panel damage.
  function board(enter, delivery = false) {
    if (transition || cam) return;
    const origin = { x, z, angle };
    reset();
    stopAuto();
    magic.clear();
    first = false;
    freeLook = 0;
    if (enter) {
      const reuse =
        !delivery &&
        parked &&
        car.kind === session.vehicle &&
        !car.dead &&
        Math.hypot(car.x - x, car.z - z) < 7.3;
      if (!reuse) {
        const curb = !delivery && Math.abs(x - axis(z) + 17) < 4.7;
        drive.reset(z, elapsed + 4.92, session.vehicle);
        if (curb) {
          const start = onStreet(car);
          const along = z - (start.z - car.z);
          const locked = clamp(along, -183, 3893);
          let chosen = locked,
            score = -1e9;
          for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
            const zz = clamp(locked + shift, -183, 3893);
            const dist = Math.min(
              ...geo.objects
                .filter(
                  (b) =>
                    b.x < axis(zz) - 13 &&
                    b.x > axis(zz) - 15 &&
                    Math.abs(b.z - zz) < 10 &&
                    /^(tree|lamp)/.test(b.type),
                )
                .map((b) => Math.abs(b.z - zz + 1)),
              6,
            );
            const value = dist - Math.abs(shift) * 0.66;
            if (value > score) {
              chosen = zz;
              score = value;
            }
          }
          car.z = chosen;
          car.x = axis(chosen) - 10.41;
          car.yaw = Math.atan((axis(chosen + 2) - axis(chosen - 2)) * 0.25);
        }
      }
      if (delivery) Object.assign(origin, onStreet(car));
      fx.clear();
    }
    parked = false;
    transition = passage(car, origin, enter);
    transition.brake = !enter && (Math.abs(car.speed) > 0.4 || car.lift > 0.04);
    transition.wait = 0;
    if (!transition.brake) drive.park();
    speed = shock = 0;
    session.transition(transition, car, 0);
  }
  function finishPassage() {
    if (!transition) return;
    driving = transition.enter;
    drive.park();
    parked = !driving;
    const street = onStreet(car);
    x = driving ? car.x : street.x;
    z = driving ? car.z : street.z;
    if (!driving && occupied(x, z)) {
      for (let d of [0.4, -0.4, 0.9, -0.9, 1.55, -1.55, 2.1, -2.1]) {
        const px = x + Math.sin(street.angle) * d,
          pz = z + Math.cos(street.angle) * d;
        if (!occupied(px, pz) && !insideCar(car, px, pz)) {
          x = px;
          z = pz;
          break;
        }
      }
    }
    yaw = angle = driving ? car.yaw : street.angle;
    pitch = driving ? -0.158 : -0.053;
    first = false;
    stride = phase = shock = speed = freeLook = ui = 0;
    reset();
    transition = null;
    session.transition(null);
    session.status(driving ? car : null, null, false);
  }
  function animateBoard(dt) {
    const m = transition;
    if (m.brake) {
      for (const e of drive.step(dt, { gas: 0, turn: 0, brake: true }, elapsed))
        fx.emit(e);
      x = car.x;
      z = car.z;
      angle = car.yaw;
      speed = Math.abs(car.speed);
      m.wait += dt;
      if ((speed < 0.44 && car.lift < 0.04) || m.wait >= 2.4) {
        drive.park();
        m.brake = false;
      }
      return;
    }
    m.time += dt;
    if (m.time >= m.duration) {
      finishPassage();
      return;
    }
    const at = sample(car, m);
    if (at.door > 0.04 && m.door <= 0.04) session.sfx("unlatch", 0.7);
    if (at.door < 0.045 && m.door >= 0.045) session.sfx("shut", 0.92);
    if (at.stride > 0.52 && Math.floor(at.phase / Math.PI) !== m.step)
      session.sfx("step", 0.32);
    m.step = Math.floor(at.phase / Math.PI);
    m.door = at.door;
    session.transition(m, car, m.time / m.duration);
  }
  function blocked(px, pz) {
    return occupied(px, pz) || (parked && insideCar(car, px, pz));
  }
  const walkOffset = 17.24;
  const goal = (i) => [axis(areas[i][2]) - walkOffset, areas[i][2]];
  const keys = new Set(),
    stick = document.getElementById("stick"),
    knob = stick.firstElementChild;
  let dx = 0,
    dy = 0,
    joy = -1,
    look = -1,
    lx,
    ly,
    light = false,
    res = 1;
  const soft = /swiftshader|llvmpipe/i.test(
    (() => {
      const g = canvas.getContext("webgl2"),
        e = g.getExtension("WEBGL_debug_renderer_info");
      return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "";
    })(),
  );
  const phone = matchMedia("(pointer:coarse) and (hover:none)").matches;
  function refresh() {
    light =
      prefs.quality === "low" ||
      (prefs.quality === "auto" && (soft || innerWidth < 730));
    res = soft && prefs.quality === "auto" ? 0.75 : 1;
  }
  refresh();
  let previousArea = -1;
  function downpour() {
    if (session.job?.info.rain) return session.job.info.rain;
    if (prefs.rain === 2) {
      const wave =
        Math.sin(elapsed * 0.058 - 1.21) + 0.29 * Math.sin(elapsed * 0.146);
      return clamp(0.41 + 0.67 * wave, 0, 1);
    }
    return prefs.rain || 0;
  }
  function spawn(i, inCar = false, showEntry = false) {
    clearTransition();
    driving = first = false;
    reset();
    fx.clear();
    magic.clear();
    stride = phase = shock = freeLook = 0;
    const a = areas[i][2] - 33;
    x = axis(a) - walkOffset;
    z = a;
    yaw =
      Math.atan((axis(a + 32) - axis(a)) / 32) +
      (i === 1 ? 0.035 : innerWidth < 650 ? 0.158 : i === 4 ? 0.225 : 0.314);
    angle = yaw;
    pitch = -0.053;
    previousArea = i;
    ui = 0;
    bob = 0;
    auto = false;
    speed = 0;
    if (inCar && showEntry) {
      session.status(null, null, false);
      board(true, true);
    } else if (inCar) ride(true);
    else session.status(null, null, first);
  }
  function stickReset() {
    dx = dy = 0;
    joy = -1;
    knob.style.transform = "";
  }
  function reset() {
    keys.clear();
    look = -1;
    braking = false;
    stickReset();
  }
  function pause(on) {
    if (lost) on = true;
    halt = on;
    // Menus need the cursor back.
    if (on && document.pointerLockElement === canvas) document.exitPointerLock();
    reset();
    cancelAnimationFrame(raf);
    if (!on) {
      prev = 0;
      ui = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  function joystick(e) {
    if (e.pointerId !== joy) return;
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      l = r.width * 0.32;
    let v = Math.max(l, Math.hypot(x, y));
    dx = x / v;
    dy = -y / v;
    knob.style.transform = "translate(" + dx * l + "px," + -dy * l + "px)";
    if (auto) stopAuto();
  }
  stick.onpointerdown = (e) => {
    if (joy !== -1 || halt) return;
    joy = e.pointerId;
    stick.setPointerCapture(joy);
    joystick(e);
  };
  stick.onpointermove = joystick;
  stick.onlostpointercapture =
    stick.onpointerup =
    stick.onpointercancel =
      (e) => {
        if (e.pointerId === joy) stickReset();
      };
  canvas.onpointerdown = (e) => {
    if (halt || look !== -1) return;
    look = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    canvas.setPointerCapture(look);
    // Mouse: a click locks the pointer so moving it looks around; Esc frees it.
    if (e.pointerType === "mouse" && document.pointerLockElement !== canvas)
      try {
        canvas.requestPointerLock()?.catch?.(() => {});
      } catch {}
    canvas.focus({ preventScroll: true });
  };
  canvas.onpointermove = (e) => {
    const locked = document.pointerLockElement === canvas;
    if ((!locked && e.pointerId !== look) || halt) return;
    const f =
      (2.65 * prefs.sensitivity) /
      Math.max(480, Math.min(innerWidth, innerHeight)) /
      zoom;
    freeLook = 0.95;
    yaw -= (locked ? e.movementX : e.clientX - lx) * f;
    pitch = clamp(
      pitch -
        (locked ? e.movementY : e.clientY - ly) * f * (prefs.invert ? -1 : 1),
      -1.23,
      first || (cam && !driving) ? 1.4 : driving ? 0.23 : 0.32,
    );
    lx = e.clientX;
    ly = e.clientY;
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        if (e.pointerId === look) look = -1;
      };
  canvas.oncontextmenu = (e) => e.preventDefault();
  window.addEventListener("keydown", (e) => {
    if (halt || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.code.startsWith("Arrow")) e.preventDefault();
    keys.add(e.code);
    if (auto && /^Key[WASD]$/.test(e.code)) stopAuto();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", () => {
    reset();
    prev = 0;
  });
  const on = (k) => +keys.has(k);
  function advance(dt) {
    if (!cam) {
      fx.step(dt);
      magic.step(dt, elapsed);
    }
    if (transition) {
      animateBoard(dt);
      return;
    }
    if (on("ArrowLeft") || on("ArrowRight") || on("ArrowUp") || on("ArrowDown"))
      freeLook = 0.85;
    yaw += ((on("ArrowLeft") - on("ArrowRight")) * dt * 1.7) / zoom;
    pitch = clamp(
      pitch + ((on("ArrowUp") - on("ArrowDown")) * dt) / zoom,
      -1.23,
      1.4,
    );
    if (cam) return;
    if (!first) pitch = Math.min(pitch, driving ? 0.23 : 0.32);
    let move = on("KeyW") - on("KeyS") + dy,
      side = on("KeyD") - on("KeyA") + dx;
    shock *= Math.exp(-dt * 5.4);
    if (driving) {
      for (const e of drive.step(
        dt,
        { gas: move, turn: -side, brake: braking || on("Space") },
        elapsed,
      )) {
        fx.emit(e);
        if (e.type === "hit" || e.type === "explosion") {
          shock = reduced ? 0 : e.power;
          session.sfx(e.type, e.power);
        }
      }
      x = car.x;
      z = car.z;
      speed = Math.abs(car.speed);
      angle = car.yaw;
      freeLook -= dt;
      if (first || (!car.dead && look === -1 && freeLook < 0 && speed > 0.08)) {
        if (!first || (look === -1 && freeLook < 0))
          yaw += delta(angle - yaw) * (first ? 1 : 1 - Math.exp(-6.7 * dt));
        if (look === -1 && freeLook < 0)
          pitch +=
            ((first ? 0.016 : -0.158) - pitch) * (1 - Math.exp(-3.2 * dt));
      }
      return;
    }
    let vx = move * Math.sin(yaw) - side * Math.cos(yaw),
      vz = move * Math.cos(yaw) + side * Math.sin(yaw);
    if (auto) {
      vx = clamp((axis(z + 3) - walkOffset - x) * 0.73, -1, 1);
      vz = 1;
    }
    let l = Math.hypot(vx, vz),
      pace =
        on("ShiftLeft") || on("ShiftRight") || Math.hypot(dx, dy) > 0.94
          ? 5.95
          : auto
            ? 2.55
            : 1.82;
    speed = pace * Math.min(l, 1);
    bob += speed * dt * 2.5;
    if (on("Space")) {
      angle = yaw;
      magic.cast(x, z, yaw, session.spell, elapsed);
    }
    if (!l) {
      stride *= Math.exp(-13 * dt);
      return;
    }
    angle += delta(Math.atan2(vx, vz) - angle) * (1 - Math.exp(-14 * dt));
    const oldX = x;
    const scale = (speed * dt) / l;
    let oldZ = z,
      nz = clamp(z + vz * scale, -189, 3899),
      nx = clamp(x + vx * scale, axis(nz) - 104, axis(nz) + 104);
    if (!blocked(nx, nz)) {
      x = nx;
      z = nz;
    } else if (!blocked(x, nz)) z = nz;
    else if (!blocked(nx, z)) x = nx;
    else if (auto) stopAuto();
    const travel = Math.hypot(z - oldZ, x - oldX);
    phase += travel * (pace > 5 ? 2.72 : auto ? 3.83 : 4.1);
    stride +=
      ((travel > 0.00001 ? (pace > 5 ? 1.51 : 1) : 0) - stride) *
      (1 - Math.exp(-14 * dt));
    let curr = district(z);
    if (auto && (z >= 3898 || (oldZ < areas[curr][2] && z >= areas[curr][2]))) {
      stopAuto();
      toast(
        z >= 3898 ? "御堂筋の南端に到着しました" : "撮影スポットに到着しました",
      );
    }
    if (previousArea !== curr) {
      previousArea = curr;
      toast(areas[curr][0] + "　/　" + areas[curr][1]);
    }
  }
  function map(i) {
    const c = mini.getContext("2d");
    c.fillStyle = "#0c1223";
    c.fillRect(0, 0, 340, 340);
    c.save();
    c.translate(170, 170);
    c.scale(1.08, 1.08);
    c.translate(-x, -z);
    for (let b of data.blocks) {
      if (Math.abs(b[2] - z) > 260 || Math.abs(b[1] - x) > 260) continue;
      c.fillStyle = "#1c263b";
      c.beginPath();
      for (let k = 1; k < b.length; k += 2) c.lineTo(b[k], b[k + 1]);
      c.fill();
    }
    for (let p of data.streets) {
      if (Math.abs(p[2] - z) > 360 || Math.abs(p[1] - x) > 370) continue;
      c.strokeStyle = "#41495c";
      c.lineWidth = p[0] * 0.69;
      c.beginPath();
      for (let k = 1; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]);
      c.stroke();
    }
    for (let b of data.water) {
      c.fillStyle = "#1c4a66";
      c.beginPath();
      for (let k = 0; k < b.length; k += 2) c.lineTo(b[k], b[k + 1]);
      c.fill();
    }
    c.lineWidth = 23;
    c.strokeStyle = "#62533d";
    c.beginPath();
    for (let p of data.route) c.lineTo(...p);
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = "#ffcf79";
    c.stroke();
    if (!driving)
      for (const p of magic.nearby(x, z)) {
        c.beginPath();
        c.arc(p.x, p.z, 4.5, 0, Math.PI * 2);
        c.fillStyle = "#d294ff";
        c.fill();
      }
    const waypoint = session.job?.next;
    const [gx, gz] = waypoint ? [waypoint.x, waypoint.z] : goal(i);
    if (waypoint) {
      const sign = Math.sign(gz - z);
      c.beginPath();
      c.moveTo(x, z);
      for (let j = 4; j < Math.min(179, Math.abs(gz - z)); j += 5)
        c.lineTo(axis(z + j * sign), z + j * sign);
      c.lineTo(gx, gz);
      c.strokeStyle = "#6ffbd7";
      c.lineWidth = 7;
      c.stroke();
    }
    c.save();
    c.translate(gx, gz);
    c.rotate(Math.PI / 4);
    c.fillStyle = waypoint ? "#44e9cb" : "#ffc358";
    c.fillRect(-8, -8, 16, 16);
    c.strokeStyle = "#fff";
    c.lineWidth = 2;
    c.strokeRect(-8, -8, 16, 16);
    c.restore();
    c.translate(x, z);
    c.rotate(PI - yaw);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 63, -2.28, -0.86);
    c.closePath();
    c.fillStyle = "#fff7dd36";
    c.fill();
    c.shadowBlur = 9;
    c.shadowColor = "#000";
    c.fillStyle = "#fff";
    c.beginPath();
    c.moveTo(0, -20);
    c.lineTo(-13, 14);
    c.lineTo(0, 8);
    c.lineTo(13, 14);
    c.closePath();
    c.fill();
    c.restore();
    c.textAlign = "center";
    c.font = "bold 24px sans-serif";
    c.fillStyle = "#fff";
    c.fillText("N", 170, 34);
  }
  function render(full = false) {
    if (lost) return;
    let w = innerWidth,
      h = innerHeight,
      high = prefs.quality === "ultra",
      economy = prefs.quality === "low",
      cheap = economy || light;
    let pixelBudget = full
      ? high
        ? 8294400
        : 5700000
      : high
        ? 6100000
        : light
          ? 810000
          : 2250000;
    // Phone GPUs lost the WebGL context at the full budget; draw fewer pixels.
    if (phone && !full) pixelBudget = high ? 1700000 : light ? 810000 : 1250000;
    let factor = full
      ? Math.min(
          Math.sqrt(pixelBudget / (w * h)),
          (high
            ? 3840
            : economy
              ? 1440
              : Math.max(1920, Math.min(3072, Math.max(w, h)))) /
            Math.max(w, h),
        )
      : Math.min(
          high ? Math.max(1.35, devicePixelRatio) : devicePixelRatio,
          Math.sqrt(pixelBudget / (w * h)),
        ) * res;
    gpu.resize(
      Math.max(2, Math.round(w * factor)),
      Math.max(2, Math.round(h * factor)),
      cheap ? 0.36 : full || (high && !phone) ? 0.72 : 0.52,
    );
    if (transition && !transition.brake) {
      const at = sample(car, transition);
      const camera = boardingCamera(car, at, w / h, reduced);
      const { ex, ez, head, yaw: ry, pitch: rp, focus } = camera;
      const state = {
        car,
        index: session.index,
        x: car.x,
        z: car.z,
        angle: car.yaw,
        time: elapsed,
        board: at,
        paint: session.paint,
        rain: downpour(),
        phase: at.phase,
        stride: at.stride,
        cast: 0,
        beacon: session.beacon,
        reduced,
        hide: false,
      };
      const list = gather(
        ex,
        ez,
        ry,
        rp,
        (focus * h) / w,
        elapsed,
        cheap,
        high && !cheap,
        state,
      );
      gpu.draw(
        list,
        [ex, head, ez],
        [Math.sin(ry), Math.cos(ry), Math.cos(rp), Math.sin(rp)],
        [(focus * h) / w, focus],
        elapsed,
        prefs.bloom,
        cheap,
        prefs.wet,
        state,
      );
      return;
    }
    const shape = sizes[car.kind] || sizes.ride;
    const extra = driving ? Math.max(0, shape.height - 1.42) : 0;
    const hidden = first || (!driving && cam);
    let viewYaw = yaw + shock * 0.052 * Math.cos(elapsed * 88);
    const sy = Math.sin(viewYaw),
      cy = Math.cos(viewYaw);
    let lensPitch = pitch + shock * 0.048 * Math.sin(elapsed * 62);
    let ex = x,
      ez = z,
      head = 1.63;
    const focus = Math.max(1.23, (0.87 * w) / h);
    if (!hidden) {
      lensPitch = clamp(lensPitch, -1.087, driving ? 0.23 : 0.32);
      const dist =
        (driving
          ? 7.15 + extra * 1.72 + Math.max(0, shape.width - 1.89) * 1.4
          : 3.54) * Math.min(1.54, Math.max(1, focus / 1.62));
      const sideways = driving ? 0 : Math.min(0.56, (0.63 * w) / h);
      const back = dist * Math.cos(lensPitch);
      ex = x - sy * back - cy * sideways;
      ez = z - cy * back + sy * sideways;
      head =
        (driving ? 1.72 + extra * 0.85 + (car.lift || 0) * 0.36 : 1.862) -
        dist * Math.sin(lensPitch);
      head += reduced
        ? 0
        : driving
          ? 0.036 * Math.sin(elapsed * 21) * car.slip
          : 0.016 * stride * Math.sin(phase * 2);
      head = Math.max(0.34, head);
      if (!driving && occupied(ex, ez)) {
        let f = 1;
        while (f > 0.17 && occupied(x + (ex - x) * f, z + (ez - z) * f))
          f -= 0.11;
        ex = x + (ex - x) * f;
        ez = z + (ez - z) * f;
        head = 1.61 + (head - 1.61) * f;
      }
    } else if (driving) {
      ex += 0.67 * Math.sin(car.yaw);
      ez += 0.67 * Math.cos(car.yaw);
      head = 1.25 + extra * 0.49 + (car.lift || 0) * 0.7;
    } else if (!cam && !reduced)
      head += Math.sin(bob) * Math.min(speed, 2.6) * 0.009;
    const cp = Math.cos(lensPitch),
      sp = Math.sin(lensPitch);
    const scale =
      (focus * zoom) /
      (driving && !reduced && !cam ? 1 + Math.min(0.12, speed * 0.0035) : 1);
    const t = elapsed;
    const state = {
      x,
      z,
      car: driving ? car : null,
      parked: parked ? car : null,
      angle,
      index: session.index,
      phase,
      stride,
      cast: magic.pulse,
      time: t,
      first,
      hide: hidden,
      spell: session.spell,
      beacon: session.beacon,
      reduced,
    };
    state.paint = session.paint;
    state.rain = downpour();
    const waypoint = cam ? null : session.job?.next;
    if (waypoint)
      state.target = [
        waypoint.x,
        waypoint.z,
        waypoint.rad,
        waypoint.wait ? 2 : 1,
      ];
    if (!cam && !driving) state.gems = magic.draw(state);
    const list = gather(
      ex,
      ez,
      viewYaw,
      lensPitch,
      (scale * h) / w,
      t,
      cheap,
      high && !cheap,
      state,
    );
    gpu.draw(
      list,
      [ex, head, ez],
      [sy, cy, cp, sp],
      [(scale * h) / w, scale],
      t,
      prefs.bloom,
      cheap,
      prefs.wet,
      state,
    );
    if (elapsed >= ui || !ui) {
      const i = district(z),
        [a, b] = waypoint ? [waypoint.x, waypoint.z] : goal(i),
        u = a - ex,
        v = b - ez;
      const direction = Math.cos(angle) >= 0 ? 1 : -1;
      let next = junctions.filter((p) => (p.z - z) * direction > 0);
      session.status(
        driving ? car : null,
        direction > 0 ? next[0] : next.at(-1),
        first,
        z,
      );
      const hor = u * sy + v * cy,
        dep = hor * cp + (2.7 - head) * sp;
      const sx = 50 + (((50 * scale * h) / w) * (v * sy - u * cy)) / dep,
        py = 50 - (50 * scale * ((2.7 - head) * cp - hor * sp)) / dep;
      notify(
        i,
        Math.hypot(a - x, b - z),
        dep > 0 && sx > 4 && sx < 96 && py > 10 && py < 83 ? [sx, py] : null,
      );
      if (!cam) map(i);
      ui = elapsed + 0.12;
    }
  }
  let ticks = 0,
    total = 0,
    slow = 0,
    span = 0,
    count = 0;
  function frame(now) {
    if (halt) return;
    const dt = prev ? (now - prev) / 1000 : 0;
    prev = now;
    if (dt > 0) {
      ticks++;
      total += Math.min(dt, 0.35);
    }
    // Default quality is the highest; step down after ~4s below about 22fps.
    if (dt > 0 && prefs.adapt && /high|ultra/.test(prefs.quality)) {
      span += Math.min(dt, 0.35);
      if (++count && span >= 2) {
        slow = span / count > 0.045 ? slow + 1 : 0;
        span = count = 0;
        if (slow >= 2) {
          slow = 0;
          prefs.lower();
        }
      }
    }
    if (ticks >= 45) {
      if (prefs.quality === "auto") {
        res = clamp(
          res *
            (total / ticks > 0.033 ? 0.9 : total / ticks < 0.019 ? 1.04 : 1),
          soft ? 0.59 : 0.61,
          1,
        );
        if (res < 0.78) light = true;
      }
      ticks = total = 0;
    }
    if (!cam) elapsed += Math.min(dt, 0.25);
    const tick = Math.min(dt, 0.25);
    advance(tick);
    if (session.job && !transition && !cam && driving) {
      const response = session.job.step(
        tick,
        car,
        elapsed,
        on("KeyW") || on("KeyS") || Math.abs(dy) > 0.07,
      );
      if (response) session.response(response);
    }
    render();
    if (halt) return;
    raf = requestAnimationFrame(frame);
  }
  // The browser can take the WebGL context away (GPU reset, memory pressure).
  // Ask for it back and reload once it returns; reloading earlier fails
  // because the browser refuses new contexts until then.
  let lost = false;
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    pause(true);
    toast("描画が中断されました。復旧を待っています…");
    setTimeout(() => {
      if (lost)
        toast("復旧しない場合は、このタブを閉じて開き直してください。");
    }, 12000);
  });
  canvas.addEventListener("webglcontextrestored", () => location.reload());
  return {
    spawn,
    axis,
    inPhotoRange(i) {
      const [a, b] = goal(i);
      return Math.hypot(x - a, z - b) <= 15;
    },
    pause,
    refresh,
    position: () => ({ x, z }),
    ride,
    board,
    skip: finishPassage,
    cancel: clearTransition,
    pov() {
      first = !first;
      pitch = first ? 0.025 : driving ? -0.158 : -0.053;
      ui = 0;
    },
    cast() {
      if (!halt && !driving && !cam) {
        angle = yaw;
        magic.cast(x, z, yaw, session.spell, elapsed);
        ui = 0;
      }
    },
    brake(on) {
      braking = on;
    },
    camera: (on) => {
      if (on && !cam) {
        prevPitch = pitch;
        if (!driving && !first) pitch += 0.137;
      }
      if (cam && !on && !driving && !first) pitch = prevPitch;
      cam = on;
      reset();
      ui = 0;
    },
    automatic: (on) => {
      auto = on;
    },
    zoom: (n) => {
      zoom = n;
    },
    capture() {
      ui = 0;
      render(true);
      return new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.96),
      );
    },
  };
}
