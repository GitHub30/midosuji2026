import { createWeather } from "./weather.js?v=8";
const neutral = new Float32Array(4);
import { lettering, contactPass } from "./finish.js?v=8";
import { junctions } from "./geo-detail.js?v=8";
import { createEffects } from "./effects.js?v=8";
function roadLabels(limit) {
  const sheet = document.createElement("canvas");
  const height = Math.min(216, Math.floor(limit / 32));
  sheet.width = Math.floor(height * 3.55);
  sheet.height = 32 * height;
  const g = sheet.getContext("2d");
  g.scale(sheet.width / 768, height / 216);
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const { name, en } of junctions) {
    const ink = g.createLinearGradient(0, 0, 0, 216);
    ink.addColorStop(0, "#07296e");
    ink.addColorStop(0.46, "#1658ac");
    ink.addColorStop(1, "#10397d");
    g.fillStyle = ink;
    g.fillRect(0, 0, 768, 216);
    g.strokeStyle = "#f2faff";
    g.lineWidth = 5;
    g.strokeRect(10, 10, 748, 196);
    g.fillStyle = "#fff";
    g.font = "bold 99px sans-serif";
    g.fillText(name, 384, 78, 701);
    g.font = "bold 51px sans-serif";
    g.fillText(en, 384, 168, 703);
    g.translate(0, 216);
  }
  return sheet;
}
import * as sh from "./shaders.js?v=8";
import { atlas, smoothNormals } from "./geometry.js?v=8";
export async function createGPU(canvas) {
  const g = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: true,
    stencil: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  if (!g) throw Error("WebGL2 required");
  const glsl = (v, f) => {
    let p = g.createProgram();
    for (const [src, kind] of [
      [v, g.VERTEX_SHADER],
      [f, g.FRAGMENT_SHADER],
    ]) {
      const s = g.createShader(kind);
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS))
        throw Error(g.getShaderInfoLog(s));
      g.attachShader(p, s);
      g.deleteShader(s);
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS))
      throw Error(g.getProgramInfoLog(p));
    return {
      p,
      ...Object.fromEntries(
        "eye view lens clock mirror viewport frame strength atlas albedo normalMap surface bark night barkN paving pavingN wet placards actor hero motion wound gait markings responders flashMode boardPose boardReach boardFeet depthMap mode nearLights lampColors headlamps rain target"
          .split(" ")
          .map((k) => [k, g.getUniformLocation(p, k)]),
      ),
    };
  };
  const solids = glsl(sh.vert, sh.solid),
    fast = glsl(sh.vert, sh.solid.replace("300 es", "300 es\n#define LITE")),
    dots = glsl(sh.vert.replace("300 es", "300 es\n#define LIGHT"), sh.light),
    sky = glsl(sh.screen.replace("p*2.-1.,0.,1.", "p*2.-1.,1.,1."), sh.skyline),
    post = glsl(sh.screen, sh.post);
  const buf = g.ARRAY_BUFFER,
    T = g.TEXTURE_2D,
    F = g.FRAMEBUFFER,
    R = g.RENDERBUFFER;
  const tex = (mips) => {
    let t = g.createTexture();
    g.bindTexture(T, t);
    g.texParameteri(
      T,
      g.TEXTURE_MIN_FILTER,
      mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR,
    );
    g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(T, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(T, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  };
  const target = (mips) => ({
    mips,
    t: tex(mips),
    f: g.createFramebuffer(),
    r: g.createRenderbuffer(),
  });
  let floatAvailable = !!g.getExtension("EXT_color_buffer_float");
  const frame = target(true),
    mirror = target(false);
  const sceneDepth = tex(false);
  g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.NEAREST);
  g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.NEAREST);
  g.activeTexture(g.TEXTURE1);
  const sheets = tex(true);
  const [stores, ...maps] = await Promise.all(
    [
      "stores",
      "asphalt_03-diff",
      "asphalt_03-nor_gl",
      "asphalt_03-arm",
      "bark_brown_02-diff",
      "shinsaibashi",
      "bark-normal",
      "granite",
      "granite-normal",
    ].map(async (name) => {
      let img = new Image();
      img.src = "assets/" + name + ".webp";
      await img.decode();
      return img;
    }),
  );
  let sheet = atlas(stores);
  const maxTexture = g.getParameter(g.MAX_TEXTURE_SIZE);
  const maxEdge = Math.min(
    maxTexture,
    g.getParameter(g.MAX_RENDERBUFFER_SIZE),
    ...g.getParameter(g.MAX_VIEWPORT_DIMS),
  );
  if (maxTexture < sheet.height) {
    const small = document.createElement("canvas");
    small.height = Math.floor(maxTexture / 12) * 12;
    small.width = small.height / 6;
    small.getContext("2d").drawImage(sheet, 0, 0, small.width, small.height);
    sheet = small;
  }
  g.texImage2D(T, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, sheet);
  g.generateMipmap(T);
  const anisotropy = g.getExtension("EXT_texture_filter_anisotropic");
  const sharp = () => {
    if (anisotropy)
      g.texParameterf(
        T,
        anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, g.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
  };
  sharp();
  g.useProgram(solids.p);
  maps.forEach((map, i) => {
    const slot = i + 2;
    g.activeTexture(g.TEXTURE0 + slot);
    tex(true);
    g.texParameteri(T, g.TEXTURE_WRAP_S, g.REPEAT);
    g.texParameteri(T, g.TEXTURE_WRAP_T, g.REPEAT);
    g.texImage2D(T, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, map);
    g.generateMipmap(T);
    if (i === 0 || i === 3 || i === 6) sharp();
    const name = [
      "albedo",
      "normalMap",
      "surface",
      "bark",
      "night",
      "barkN",
      "paving",
      "pavingN",
    ][i];
    for (const pass of [solids, fast]) {
      g.useProgram(pass.p);
      g.uniform1i(pass[name], slot);
    }
  });
  g.activeTexture(g.TEXTURE0 + 10);
  tex(true);
  g.texImage2D(T, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, roadLabels(maxTexture));
  g.generateMipmap(T);
  sharp();
  for (const pass of [solids, fast]) {
    g.useProgram(pass.p);
    g.uniform1i(pass.placards, 10);
  }
  g.activeTexture(g.TEXTURE0);
  g.activeTexture(g.TEXTURE0 + 11);
  tex(true);
  g.texImage2D(T, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, lettering(maxTexture));
  g.generateMipmap(T);
  sharp();
  for (const pass of [solids, fast]) {
    g.useProgram(pass.p);
    g.uniform1i(pass.markings, 11);
  }
  g.activeTexture(g.TEXTURE0);
  const contacts = contactPass(g, glsl);
  const effects = createEffects(g);
  const weather = createWeather(g);
  function resize(w, h, ratio) {
    const hdr = floatAvailable && ratio > 0.4;
    const ratioMax = Math.min(1, maxEdge / Math.max(w, h));
    w = Math.max(2, Math.round(w * ratioMax));
    h = Math.max(2, Math.round(h * ratioMax));
    if (
      canvas.width === w &&
      canvas.height === h &&
      mirror.w === Math.round(w * ratio) &&
      mirror.h === Math.round(h * ratio) &&
      frame.w &&
      frame.hdr === hdr
    )
      return;
    frame.hdr = hdr;
    canvas.width = w;
    canvas.height = h;
    for (let f of [frame, mirror]) {
      f.w = Math.round(w * (f === frame ? 1 : ratio));
      f.h = Math.round(h * (f === frame ? 1 : ratio));
      g.bindTexture(T, f.t);
      g.texImage2D(
        T,
        0,
        hdr ? g.RGBA16F : g.RGBA8,
        f.w,
        f.h,
        0,
        g.RGBA,
        hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE,
        null,
      );
      g.bindFramebuffer(F, f.f);
      g.framebufferTexture2D(F, g.COLOR_ATTACHMENT0, T, f.t, 0);
      if (f === frame) {
        g.bindTexture(T, sceneDepth);
        g.texImage2D(
          T,
          0,
          g.DEPTH_COMPONENT24,
          f.w,
          f.h,
          0,
          g.DEPTH_COMPONENT,
          g.UNSIGNED_INT,
          null,
        );
        g.framebufferTexture2D(F, g.DEPTH_ATTACHMENT, T, sceneDepth, 0);
        g.bindTexture(T, null);
      } else {
        g.bindRenderbuffer(R, f.r);
        g.renderbufferStorage(R, g.DEPTH_COMPONENT24, f.w, f.h);
        g.framebufferRenderbuffer(F, g.DEPTH_ATTACHMENT, R, f.r);
      }
      if (g.checkFramebufferStatus(F) !== g.FRAMEBUFFER_COMPLETE) {
        if (hdr && !g.isContextLost()) {
          floatAvailable = false;
          frame.w = 0;
          return resize(w, h, ratio);
        }
        frame.w = 0;
        throw Error("Framebuffer incomplete");
      }
    }
  }
  function upload(m, ground = false, curved = false) {
    const ins = g.createBuffer(),
      resources = [ins],
      entries = [];
    function attr(i, count, stride, offset, div = 0) {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, count, g.FLOAT, false, stride * 4, offset * 4);
      g.vertexAttribDivisor(i, div);
    }
    for (let a of [m.tri, m.light]) {
      if (!a.length) {
        entries.push(null);
        continue;
      }
      let data = g.createBuffer(),
        vao = g.createVertexArray();
      resources.push(data);
      g.bindVertexArray(vao);
      g.bindBuffer(buf, data);
      g.bufferData(buf, new Float32Array(a), g.STATIC_DRAW);
      attr(0, 3, 9, 0);
      attr(1, 3, 9, 3);
      attr(2, 3, 9, 6);
      if (curved && a === m.tri) {
        const normals = g.createBuffer();
        resources.push(normals);
        g.bindBuffer(buf, normals);
        g.bufferData(buf, smoothNormals(a), g.STATIC_DRAW);
        g.enableVertexAttribArray(5);
        g.vertexAttribPointer(5, 3, g.BYTE, true, 0, 0);
      }
      g.bindBuffer(buf, ins);
      attr(3, 4, 16, 0, 1);
      attr(4, 3, 16, 4, 1);
      attr(6, 1, 16, 7, 1);
      attr(7, 4, 16, 8, 1);
      attr(8, 4, 16, 12, 1);
      entries.push({ vao, n: a.length / 9 });
    }
    g.bindVertexArray(null);
    return {
      actor: m.name?.startsWith("avatar")
        ? 1
        : /^(ride|patrol|fire|ambulance|car(?:HD)?$|taxi(?:HD)?$)/.test(m.name)
          ? 2
          : m.name?.startsWith("gem")
            ? 3
            : 0,
      entries,
      ins,
      ground,
      count: 0,
      instances: [],
      dispose() {
        for (let b of resources) g.deleteBuffer(b);
        for (let e of entries) if (e) g.deleteVertexArray(e.vao);
      },
    };
  }
  function draw(
    list,
    eye,
    view,
    lens,
    time,
    bloom,
    cheap,
    wet = 0.28,
    state = {},
  ) {
    const rain = state.rain || 0;
    wet = wet + (1 - wet) * rain * 0.89;
    for (let batch of list) {
      batch.count = batch.instances.length / 16;
      if (batch.count) {
        g.bindBuffer(buf, batch.ins);
        g.bufferData(buf, new Float32Array(batch.instances), g.STREAM_DRAW);
        batch.instances.length = 0;
      }
    }
    // Use world-space samples on nearby real tree instances, including
    // just behind the eye. Fade distant contributors before dropping them.
    const incident = new Float32Array(24),
      hues = new Float32Array(18);
    if (!cheap && state.sources) {
      state.sources.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < Math.min(6, state.sources.length); i++) {
        const [d, b] = state.sources[i];
        incident.set(
          [b.x, 3.35 * b.s, b.z, Math.min(1, Math.max(0, (22 - d) / 9))],
          i * 4,
        );
        hues.set(b.t, i * 3);
      }
    }
    // Resolve positions before either pass so reflected and visible actors share lighting.
    const beams = new Float32Array(12);
    if (!cheap && state.contacts) {
      const nearest = [];
      for (const [
        x,
        z,
        angle,
        width,
        length,
        lift,
        vehicle,
        pilot,
      ] of state.contacts) {
        if (!vehicle || lift > 0.16 || (pilot && state.car?.dead)) continue;
        const s = Math.sin(angle),
          c = Math.cos(angle);
        const fx = x + s * length * 0.5,
          fz = z + c * length * 0.5;
        const d = (fx + 3 * s - eye[0]) ** 2 + (fz + 3 * c - eye[2]) ** 2;
        if (d < 576) nearest.push([d, fx, fz, s, c]);
      }
      nearest.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < Math.min(3, nearest.length); i++)
        beams.set(nearest[i].slice(1), 4 * i);
    }
    const emitters = new Float32Array(12);
    const lamps = (state.flashes || []).sort(
      (a, b) =>
        b[3] - a[3] ||
        Math.hypot(a[0] - eye[0], a[1] - eye[2]) -
          Math.hypot(b[0] - eye[0], b[1] - eye[2]),
    );
    lamps
      .slice(0, 3)
      .forEach(([x, z, y], i) =>
        emitters.set(
          [x, y, z, state.reduced ? 0.28 : 0.5 + 0.5 * Math.cos(time * 9.2)],
          4 * i,
        ),
      );
    g.enable(g.DEPTH_TEST);
    g.blendFunc(g.ONE, g.ONE);
    // Low mode reprojects a downsampled color buffer to avoid a second scene draw.
    for (let f of cheap ? [frame] : [mirror, frame]) {
      g.bindFramebuffer(F, f.f);
      g.viewport(0, 0, f.w, f.h);
      g.clearColor(0.021, 0.029, 0.062, 1);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.bindTexture(T, f === frame ? mirror.t : null);
      for (let [j, prog, groundOnly] of cheap
        ? [
            [0, fast, false],
            [1, dots, false],
            [0, fast, true],
          ]
        : [
            [0, solids, false],
            [1, dots, false],
          ]) {
        if (groundOnly) {
          g.bindTexture(T, null);
          g.bindFramebuffer(g.DRAW_FRAMEBUFFER, mirror.f);
          g.blitFramebuffer(
            0,
            0,
            frame.w,
            frame.h,
            0,
            0,
            mirror.w,
            mirror.h,
            g.COLOR_BUFFER_BIT,
            g.LINEAR,
          );
          g.bindFramebuffer(F, frame.f);
          g.bindTexture(T, mirror.t);
        }
        if (j) {
          g.useProgram(sky.p);
          g.uniform1f(sky.rain, rain);
          g.uniform1f(sky.clock, time);
          g.depthFunc(g.LEQUAL);
          g.depthMask(false);
          g.uniform4fv(sky.view, view);
          g.uniform4f(sky.lens, ...lens, f === mirror ? -1 : 1, 0);
          g.drawArrays(g.TRIANGLES, 0, 3);
          g.depthFunc(g.LESS);
          g.depthMask(true);
        }
        g.useProgram(prog.p);
        g.uniform1f(prog.rain, rain);
        if (!j) g.uniform4fv(prog.target, state.target || neutral);
        g.uniform3fv(prog.eye, eye);
        g.uniform4fv(prog.view, view);
        g.uniform4f(
          prog.lens,
          ...lens,
          f === mirror ? -1 : groundOnly ? 2 : 1,
          f.h * lens[1] * 0.56,
        );
        g.uniform1f(prog.clock, time);
        g.uniform1f(prog.flashMode, state.reduced ? 0 : 1);
        if (!j) g.uniform4fv(prog.responders, emitters);
        if (prog === solids) {
          g.uniform4fv(prog.headlamps, beams);
          g.uniform4fv(prog.nearLights, incident);
          g.uniform3fv(prog.lampColors, hues);
        }
        const car = state.car;
        g.uniform4f(
          prog.hero,
          state.hide ? 1e5 : state.x,
          state.z,
          state.angle,
          car ? 1 : 0,
        );
        g.uniform4f(
          prog.motion,
          car?.wheel || 0,
          car?.steer || 0,
          car?.pitch || 0,
          car?.roll || 0,
        );
        g.uniform4f(
          prog.wound,
          car?.hitX || 0,
          car?.hitZ || 0,
          car?.damage || 0,
          car?.dead ? -1 : car?.braking ? 1 : 0,
        );
        g.uniform4f(
          prog.gait,
          state.phase || 0,
          state.stride || 0,
          state.cast || 0,
          state.time || 0,
        );
        const rig = state.board;
        g.uniform4fv(prog.boardPose, rig?.pose || neutral);
        g.uniform4fv(prog.boardReach, rig?.reach || neutral);
        g.uniform4fv(prog.boardFeet, rig?.feet || neutral);
        let actor = -1;
        if (j) {
          g.enable(g.BLEND);
          g.depthMask(false);
        } else {
          g.uniform1i(prog.mirror, 0);
          g.uniform1i(prog.atlas, 1);
          g.uniform1f(prog.wet, wet);
          g.uniform2f(prog.viewport, f.w, f.h);
        }
        for (let b of list) {
          const e = b.entries[j];
          if (cheap && groundOnly !== b.ground) continue;
          if (!e || !b.count || (b.ground && f === mirror)) continue;
          if (actor !== b.actor) {
            actor = b.actor;
            g.uniform1i(prog.actor, actor);
          }
          g.bindVertexArray(e.vao);
          g.drawArraysInstanced(j ? g.POINTS : g.TRIANGLES, 0, e.n, b.count);
        }
        g.bindVertexArray(null);
        g.disable(g.BLEND);
        g.depthMask(true);
      }
    }
    contacts(state, eye, view, lens, wet);
    effects.draw(eye, view, lens, frame.w, frame.h);
    if (rain > 0.001)
      weather(
        eye,
        view,
        lens,
        time,
        cheap,
        state,
        frame.w,
        frame.h,
        rain,
        frame,
      );
    g.disable(g.DEPTH_TEST);
    g.bindFramebuffer(F, null);
    g.bindTexture(T, frame.t);
    g.generateMipmap(T);
    g.useProgram(post.p);
    g.uniform1i(post.frame, 0);
    g.uniform1f(post.strength, bloom);
    g.activeTexture(g.TEXTURE0 + 12);
    g.bindTexture(T, sceneDepth);
    g.uniform1i(post.depthMap, 12);
    g.uniform2f(post.viewport, frame.w, frame.h);
    g.uniform1f(post.mode, cheap ? 0 : 1);
    g.uniform4f(post.lens, lens[0], lens[1], 0, 0);
    g.activeTexture(g.TEXTURE0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.activeTexture(g.TEXTURE0 + 12);
    g.bindTexture(T, null);
    g.activeTexture(g.TEXTURE0);
  }
  return { upload, resize, draw, effects };
}
