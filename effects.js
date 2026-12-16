// World-space marks and short-lived effects, composited into the main scene
// before its HDR mip chain and bloom. The mirror pass doesn't advance time.
const TRACK = 0,
  POOL = 1,
  SMOKE = 2,
  FIRE = 3,
  SPARK = 4,
  FLASH = 5,
  RING = 6,
  CHIP = 7,
  CRYSTAL = 8;
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 corner;
layout(location=1) in vec4 origin;
layout(location=2) in vec4 dims;
layout(location=3) in vec4 tint;
layout(location=4) in vec4 motion;
uniform vec3 eye;
uniform vec4 view;
uniform vec2 lens;
uniform float unit;
out vec2 uv;
out vec3 world;
flat out vec4 color;
flat out int mode;
flat out vec2 phase;
mat2 turn(float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c);
}
void main(){
 mode=int(origin.w+.5);
 phase=vec2(motion.w,dims.w);
 float age=phase.x;
 float rotation=dims.z;
 vec3 right=vec3(-view.y,0.,view.x);
 vec3 up=vec3(-view.x*view.w,view.z,-view.y*view.w);
 vec3 fwd=vec3(view.x*view.z,view.w,view.y*view.z);
 float d=dot(origin.xyz-eye,fwd);
 vec3 p=origin.xyz;
 uv=corner.xy;
 color=tint;
 if(mode<=1||mode==6){
   // Local +Z is the tangent of the tyre's path.
   p.xz+=turn(-rotation)*(uv*dims.xy);
 }else if(mode>=7){
   vec3 q=corner*dims.xyx;
   q.xy=turn(rotation)*q.xy;
   q.yz=turn(rotation*1.61+phase.y*8.)*q.yz;
   p+=q;
 }else{
   vec2 shift;
   if(mode==4){
     vec2 vel=vec2(dot(right,motion.xyz),dot(up,motion.xyz));
     float v=length(vel);
     vec2 dir=v<.001?vec2(0.,1.):vel/v;
     float radius=max(dims.x,unit*d);
     float trail=radius*1.6+min(.55,v*dims.y);
     shift=vec2(dir.y,-dir.x)*uv.x*radius+dir*(uv.y*trail);
     color.a*=min(1.,dims.x/radius+.22);
   }else{
     shift=turn(rotation)*(uv*dims.xy);
     color.a*=smoothstep(.10,.63,d/max(.25,dims.x));
   }
   p+=right*shift.x+up*shift.y;
 }
 world=p;
 vec3 offset=p-eye;
 float z=dot(offset,fwd);
 gl_Position=vec4(dot(offset,right)*lens.x,dot(offset,up)*lens.y,z*1.00024-.12,z);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D flow;
in vec2 uv;
in vec3 world;
flat in vec4 color;
flat in int mode;
flat in vec2 phase;
out vec4 frag;
void main(){
 float age=phase.x;
 float seed=phase.y;
 float a=color.a;
 vec3 c=color.rgb;
 float rr=dot(uv,uv);
 if(mode==0){
   // Continuous rubber ribs, diagonal sipes, aggregate and rough shoulders.
   vec2 g=texture(flow,world.xz*vec2(1.09,.81)).rg;
   float u=abs(uv.x)+.029*(g.x-.5);
   float rib=abs(u-.44);
   float aa=max(fwidth(u),.009);
   float groove=smoothstep(.028-aa,.053+aa,rib);
   float cut=abs(fract((world.z+world.x)*13.+u*.54)-.5);
   float block=mix(.60,1.,smoothstep(.018,.125,cut));
   float ink=1.-smoothstep(.81-aa,.993+aa,u+.16*(g.y-.5));
   a*=ink*(.52+.57*g.x)*(.35+.65*groove)*block;
   frag=vec4(c*a,a);
 }else if(mode==1||mode==6){
   float noise=texture(flow,world.xz*vec2(.92,2.7)).r;
   float light=exp(-3.82*rr)*(1.-smoothstep(.5,1.,rr));
   if(mode==6){
     float ring=length(uv)-.82;
     light+=exp(-550.*ring*ring)*1.9;
   }
   frag=vec4(c*light*a*(.58+.8*noise),0.);
 }else if(mode==2||mode==3){
   // Two independently advected, warped noise fields sculpt the silhouette.
   vec2 q=uv*vec2(.37,.30)+vec2(seed*5.,seed*8.-age*.48);
   vec2 w=texture(flow,q).rg-.5;
   vec2 n=texture(flow,q*1.91+w*.19+vec2(.03,-.13)*age).rg;
   vec2 fine=texture(flow,q*4.81+n*.31).rg;
   float grain=.48*w.x+.35*(n.x-.5)+.17*(fine.y-.5);
   vec2 edge=uv+w*.28+(n-.5)*.09;
   float h=1.-dot(edge,edge)+grain*1.41;
   a*=smoothstep(-.054,.22,world.y)*(1.-smoothstep(.64,1.,rr));
   if(mode==2){
     float density=smoothstep(.01,.97,h)*(.57+.77*n.y);
     vec3 lit=c*(.66+.32*uv.y+.43*w.y+.32*fine.x);
     float heat=smoothstep(.06,.87,.48-.48*uv.y+grain)*(1.-age);
     lit+=vec3(.54,.107,.018)*heat*heat*(1.-smoothstep(.08,.17,c.b));
     float cover=min(.95,a*density);
     frag=vec4(lit*cover,cover);
   }else{
     float fuel=h+.26*n.y+.1*fine.x-.26*uv.y-.54*age;
     float heat=smoothstep(.09,1.31,fuel);
     vec3 fire=mix(vec3(.62,.029,.002),vec3(2.3,.37,.026),smoothstep(.09,.66,heat));
     fire=mix(fire,vec3(3.95,2.45,.54),smoothstep(.57,.97,heat));
     float emission=a*smoothstep(.035,.53,fuel)*(.59+.53*fine.x);
     frag=vec4(fire*c*emission,.69*emission);
   }
 }else if(mode==4){
   float r=uv.x*uv.x;
   float streak=(.3*exp(-3.6*r)+3.4*exp(-34.*r))*(1.-smoothstep(.1,1.,abs(uv.y)));
   streak*=.69+.31*uv.y;
   frag=vec4(a*streak*(c+.17*exp(-13.*rr)),0.);
 }else if(mode==5){
   float core=exp(-11.*rr)*2.7+.56*exp(-4.*rr);
   float glint=exp(-161.*abs(uv.x*uv.y))*(1.-smoothstep(.08,1.,rr));
   frag=vec4(c*a*(core+glint),0.);
 }else{
   vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(1.e-15));
   float spec=abs(dot(N,normalize(vec3(.36,.85,.4))));
   float glint=pow(spec,13.);
   if(mode==7){
     c=c*(.38+.92*spec)+vec3(.76,.54,.28)*glint;
   }else{
     c=c*(.32+1.36*spec)+vec3(.9,.96,1.)*(glint*3.1+.075);
   }
   frag=vec4(c*a,a);
 }
}`;

// Tileable smoothstep value noise. Filtering and mip levels come from
// the sampler, so even close-ups need just three fetches per smoke fragment.
function turbulence() {
  const N = 128,
    pixels = new Uint8Array(2 * N * N);
  const smooth = (t) => t * t * (3 - 2 * t);
  let seed = 5378;
  for (let k = 0; k < 2; k++) {
    const field = new Float32Array(N * N);
    for (let cells = 8, weight = 0.55; cells <= N; cells *= 2, weight *= 0.53) {
      const lattice = new Float32Array(cells * cells);
      for (let j = 0; j < lattice.length; j++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        lattice[j] = seed / 4294967296 - 0.5;
      }
      for (let y = 0; y < N; y++) {
        const t = (y * cells) / N,
          j = Math.floor(t),
          b = smooth(t - j);
        const r0 = j * cells,
          r1 = ((j + 1) % cells) * cells;
        for (let x = 0; x < N; x++) {
          const s = (x * cells) / N,
            i = Math.floor(s),
            f = (i + 1) % cells,
            a = smooth(s - i);
          field[y * N + x] +=
            weight *
            ((1 - b) * (lattice[r0 + i] * (1 - a) + lattice[r0 + f] * a) +
              b * (lattice[r1 + i] * (1 - a) + lattice[r1 + f] * a));
        }
      }
    }
    for (let i = 0; i < field.length; i++)
      pixels[2 * i + k] = Math.min(255, Math.max(0, 128 + field[i] * 367));
  }
  return pixels;
}

export function createEffects(gl) {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  const loc = Object.fromEntries(
    ["eye", "view", "lens", "unit", "flow"].map((k) => [
      k,
      gl.getUniformLocation(program, k),
    ]),
  );
  const B = gl.ARRAY_BUFFER,
    T = gl.TEXTURE_2D;
  const oldVAO = gl.getParameter(gl.VERTEX_ARRAY_BINDING),
    oldBuffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  const oldTex = gl.getParameter(gl.TEXTURE_BINDING_2D);
  const flow = gl.createTexture();
  gl.bindTexture(T, flow);
  gl.texImage2D(
    T,
    0,
    gl.RG8,
    128,
    128,
    0,
    gl.RG,
    gl.UNSIGNED_BYTE,
    turbulence(),
  );
  gl.generateMipmap(T);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.bindTexture(T, oldTex);

  const vao = gl.createVertexArray(),
    corners = gl.createBuffer(),
    instances = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(B, corners);
  const coords = [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0];
  // Eight-facet irregular bipyramid for tumbling debris and crystals.
  const rim = [
    [1, 0, 0],
    [0, 0.12, 0.68],
    [-0.78, 0, 0],
    [0, -0.14, -0.57],
  ];
  for (let i = 0; i < 4; i++) {
    const a = rim[i],
      b = rim[(i + 1) % 4];
    coords.push(...a, ...b, 0.07, 1, 0, ...b, ...a, -0.18, -0.81, 0.06);
  }
  gl.bufferData(B, new Float32Array(coords), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  // Independent rings keep sustained tyre smoke from displacing an explosion.
  const slots = [];
  function pool(n) {
    const first = slots.length;
    for (let i = 0; i < n; i++) slots.push({ life: 0 });
    return { first, end: slots.length, next: first };
  }
  const tracks = pool(420),
    mist = pool(132),
    flames = pool(172),
    glints = pool(344),
    ashes = pool(112),
    flares = pool(40);
  const packed = new Float32Array(slots.length * 16);
  gl.bindBuffer(B, instances);
  gl.bufferData(B, packed.byteLength, gl.STREAM_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i + 1);
    gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 64, i * 16);
    gl.vertexAttribDivisor(i + 1, 1);
  }
  gl.bindBuffer(B, oldBuffer);
  gl.bindVertexArray(oldVAO);

  const tau = Math.PI * 2,
    R = Math.random;
  const gold = [1, 0.29, 0.04],
    orange = [1, 0.178, 0.018],
    white = [1, 1, 1],
    blue = [0.22, 0.68, 1.35];
  const soot = [0.039, 0.038, 0.05],
    exhaust = [0.104, 0.109, 0.158],
    vapour = [0.32, 0.34, 0.425],
    rubber = [0.008, 0.008, 0.011];
  const metal = [0.21, 0.175, 0.15],
    rust = [0.43, 0.161, 0.038];
  function add(bank, kind, x, y, z, life, size, rgb, opacity, delay = 0) {
    const p = slots[bank.next++];
    if (bank.next === bank.end) bank.next = bank.first;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.z = z;
    p.life = life;
    p.age = -delay;
    p.vx = p.vy = p.vz = p.spin = p.growth = 0;
    p.size = p.height = size;
    p.rgb = rgb;
    p.opacity = opacity;
    p.seed = R();
    p.angle = tau * R();
    return p;
  }
  function emit(e) {
    const { x, z, type, yaw = 0 } = e;
    if (!Number.isFinite(x + z + yaw)) return;
    const power = Number.isFinite(e.power)
      ? Math.max(0, Math.min(1, e.power))
      : 1;
    const s = 0.42 + 0.58 * power;
    const magic = type === "magic",
      blast = type === "explosion";
    const y = Number.isFinite(e.y) ? e.y : magic ? 1.05 : blast ? 0.86 : 0.54;
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    if (type === "skid") {
      const len = Number.isFinite(e.len) ? Math.min(9, e.len) : 0.26;
      if (len <= 0) return;
      const p = add(
        tracks,
        TRACK,
        x - sin * len * 0.5,
        0.014,
        z - cos * len * 0.5,
        18,
        0.109,
        rubber,
        0.79 * s,
      );
      p.angle = yaw;
      p.height = len * 0.5 + 0.012;
      return;
    }
    if (type === "smoke") {
      // Drive reports tyre slip up to .53 and damaged bonnet smoke above it.
      const engine = power > 0.53;
      const p = add(
        mist,
        SMOKE,
        x,
        Number.isFinite(e.y) ? e.y : engine ? 0.91 : 0.16,
        z,
        (engine ? 1.2 : 0.63) + R() * 0.82,
        0.17,
        engine ? exhaust : vapour,
        (engine ? 0.66 : 0.59) * s,
      );
      p.vx = (R() - 0.44) * 0.87 - sin * 0.45;
      p.vy = (engine ? 0.91 : 0.36) + R() * 0.89;
      p.vz = (R() - 0.5) * 0.84 - cos * 0.45;
      p.growth = 0.61 * s;
      p.spin = R() - 0.5;
      return;
    }
    if (!(blast || magic || type === "hit")) return;
    const tint = magic ? e.color || blue : gold;
    const flash = add(
      flares,
      FLASH,
      x,
      y,
      z,
      blast ? 0.37 : magic ? 0.43 : 0.18,
      (blast ? 2.6 : magic ? 1.2 : 0.63) * s,
      tint,
      1.63 * s,
    );
    flash.angle = 0;
    flash.growth = 0.84;
    const poolLight = add(
      flares,
      magic ? RING : POOL,
      x,
      0.024,
      z,
      blast ? 0.87 : magic ? 0.52 : 0.18,
      (blast ? 6.7 : magic ? 0.42 : 1.62) * s,
      tint,
      blast ? 1.53 : 0.91 * s,
    );
    if (magic) poolLight.growth = 6.7 * s;
    for (let i = 0; i < (blast ? 87 : magic ? 48 : 28) * s; i++) {
      const a = R() * tau,
        v = (blast ? 15 : magic ? 9 : 8.5) * (0.23 + 0.77 * R()) * s;
      const p = add(
        glints,
        SPARK,
        x,
        y,
        z,
        (blast ? 0.48 : 0.16) + R() * (blast ? 1.36 : 0.59),
        0.018 + 0.032 * R(),
        tint,
        1.16,
        R() * 0.046,
      );
      p.height = 0.013 + 0.022 * R();
      p.vx = Math.sin(a) * v + sin * 1.52;
      p.vz = Math.cos(a) * v + cos * 1.52;
      p.vy = (R() - 0.18) * (blast ? 13 : 6.1) * s;
    }
    for (let i = 0; i < (blast ? 29 : magic ? 26 : 9) * s; i++) {
      const a = tau * R(),
        v = (0.9 + R() * (blast ? 7.8 : 4.7)) * s;
      const size = (0.025 + R() * 0.059) * s;
      const p = add(
        ashes,
        magic ? CRYSTAL : CHIP,
        x,
        y,
        z,
        (magic ? 0.62 : 1.08) + R() * 0.94,
        size,
        magic ? tint : R() > 0.65 ? rust : metal,
        0.98,
      );
      p.height = size * (magic ? 3.26 : 1.65);
      p.vx = v * Math.sin(a);
      p.vz = v * Math.cos(a);
      p.vy = (R() - 0.06) * (blast ? 10.4 : 6.21) * s;
      p.spin = (R() - 0.5) * 24;
    }
    if (!blast) return;
    // A short radial roll, then narrower rising tongues and drifting soot.
    for (let i = 0; i < 11; i++) {
      const a = (tau * i) / 11,
        v = R() * 5 * s;
      const p = add(
        flames,
        FIRE,
        x,
        y,
        z,
        0.49 + R() * 0.46,
        0.54 * s,
        white,
        0.94,
        R() * 0.095,
      );
      p.vx = v * Math.sin(a);
      p.vz = v * Math.cos(a);
      p.vy = 1.25 + R() * 2.88;
      p.growth = 2.1 * s;
      p.spin = R() * 2 - 1;
    }
    for (let i = 0; i < 44; i++) {
      const time = i * 0.081;
      const w = (1 - (0.53 * time) / 3.6) * s;
      const p = add(
        flames,
        FIRE,
        x + (R() - 0.5) * 1.92 * w,
        0.57,
        z + (R() - 0.5) * 1.92 * w,
        0.73 + R() * 0.79,
        0.66 * w,
        white,
        0.88,
        time,
      );
      p.height = 1.18 * w;
      p.angle = (R() - 0.5) * 0.53;
      p.vx = R() - 0.32;
      p.vz = R() - 0.5;
      p.vy = (1.68 + 2.32 * R()) * w;
      p.growth = 0.59 * w;
      p.spin = (R() - 0.5) * 0.78;
      if (!(i % 5))
        add(flares, POOL, x, 0.022, z, 0.79, 3.86 * w, orange, 0.6 * w, time);
    }
    for (let i = 0; i < 26; i++) {
      const p = add(
        mist,
        SMOKE,
        x + (R() - 0.5) * 1.4,
        y + 1,
        z + (R() - 0.5) * 1.4,
        2.6 + R() * 1.78,
        0.68 * s,
        soot,
        0.93,
        0.22 + i * 0.155,
      );
      p.vx = 0.25 + R() * 1.26;
      p.vy = 1.73 + R() * 1.86;
      p.vz = R() - 0.35;
      p.spin = (R() - 0.5) * 1.21;
      p.growth = 0.85 * s;
    }
  }
  function step(dt) {
    if (!(dt > 0)) return;
    for (const p of slots) {
      if (!p.life) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.life = 0;
        continue;
      }
      if (p.age <= 0 || p.kind === TRACK) continue;
      const t = Math.min(dt, p.age);
      const solid = p.kind === SPARK || p.kind >= CHIP;
      const gravity = p.kind === CRYSTAL ? 4.7 : 9.81;
      if (solid) p.vy -= gravity * t * 0.5;
      p.x += p.vx * t;
      p.y += p.vy * t;
      p.z += p.vz * t;
      p.angle += p.spin * t;
      if (solid) {
        p.vy -= gravity * t * 0.5;
        if (p.y < p.size) {
          p.y = p.size;
          p.vy = Math.abs(p.vy) * 0.37;
          p.vx *= 0.66;
          p.vz *= 0.66;
          p.spin *= 0.59;
        }
      } else if (p.kind === FIRE) {
        const drag = Math.exp(-3.2 * t);
        p.vx *= drag;
        p.vz *= drag;
      }
    }
  }
  function clear() {
    for (const p of slots) p.life = 0;
  }
  const drawn = [],
    chips = [];
  function pack(list) {
    let k = 0;
    for (const p of list) {
      const age = p.age / p.life;
      const growth = p.growth * p.age;
      let alpha = p.opacity,
        scale = 1;
      switch (p.kind) {
        case TRACK:
          alpha *= Math.min(1, (1 - age) * 3);
          break;
        case FIRE:
          alpha *= Math.min(1, age * 13, (1 - age) * 2.15);
          break;
        case SMOKE:
          alpha *= Math.min(1, age * 7) * (1 - age * age);
          break;
        case CHIP:
        case CRYSTAL:
          scale = Math.min(1, (1 - age) * 3);
          break;
        case SPARK:
          alpha *= 1 - age * age;
          break;
        default:
          alpha *= (1 - age) ** 2;
      }
      packed[k++] = p.x;
      packed[k++] = p.y;
      packed[k++] = p.z;
      packed[k++] = p.kind;
      packed[k++] = (p.size + growth) * scale;
      packed[k++] = (p.height + growth) * scale;
      packed[k++] = p.angle;
      packed[k++] = p.seed;
      packed[k++] = p.rgb[0];
      packed[k++] = p.rgb[1];
      packed[k++] = p.rgb[2];
      packed[k++] = alpha;
      packed[k++] = p.vx;
      packed[k++] = p.vy;
      packed[k++] = p.vz;
      packed[k++] = age;
    }
    gl.bufferSubData(B, 0, packed, 0, k);
  }
  function draw(eye, view, lens, w, h) {
    drawn.length = chips.length = 0;
    for (const p of slots) {
      if (!p.life || p.age < 0) continue;
      const dx = p.x - eye[0],
        dy = p.y - eye[1],
        dz = p.z - eye[2];
      const forward = dx * view[0] + dz * view[1];
      const depth = forward * view[2] + dy * view[3];
      const r =
        p.kind === SPARK
          ? 0.66
          : 1.44 * (Math.max(p.size, p.height) + p.age * p.growth);
      if (depth + r < 0.06 || depth > (p.kind === TRACK ? 68 : 165)) continue;
      if (Math.abs(dz * view[0] - dx * view[1]) > (depth + r) / lens[0] + r)
        continue;
      if (
        Math.abs(dy * view[2] - forward * view[3]) >
        (depth + r) / lens[1] + r
      )
        continue;
      p.depth = depth;
      (p.kind >= CHIP ? chips : drawn).push(p);
    }
    if (!drawn.length && !chips.length) return;
    drawn.sort((a, b) => b.depth - a.depth);
    const programBefore = gl.getParameter(gl.CURRENT_PROGRAM),
      vaoBefore = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    const bufferBefore = gl.getParameter(gl.ARRAY_BUFFER_BINDING),
      texBefore = gl.getParameter(gl.TEXTURE_BINDING_2D);
    const slot = gl.getParameter(gl.ACTIVE_TEXTURE) - gl.TEXTURE0;
    const blend = gl.isEnabled(gl.BLEND);
    const src = gl.getParameter(gl.BLEND_SRC_RGB),
      dst = gl.getParameter(gl.BLEND_DST_RGB);
    const srcA = gl.getParameter(gl.BLEND_SRC_ALPHA),
      dstA = gl.getParameter(gl.BLEND_DST_ALPHA);
    gl.useProgram(program);
    gl.uniform3fv(loc.eye, eye);
    gl.uniform4fv(loc.view, view);
    gl.uniform2f(loc.lens, lens[0], lens[1]);
    gl.uniform1f(loc.unit, Math.max(4 / (h * lens[1]), 4 / (w * lens[0])));
    gl.uniform1i(loc.flow, slot);
    gl.bindTexture(T, flow);
    gl.bindVertexArray(vao);
    gl.bindBuffer(B, instances);
    if (chips.length) {
      if (blend) gl.disable(gl.BLEND);
      pack(chips);
      gl.drawArraysInstanced(gl.TRIANGLES, 4, 24, chips.length);
    }
    if (drawn.length) {
      pack(drawn);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drawn.length);
      gl.blendFuncSeparate(src, dst, srcA, dstA);
      gl.depthMask(true);
    }
    if (blend) gl.enable(gl.BLEND);
    else gl.disable(gl.BLEND);
    gl.bindVertexArray(vaoBefore);
    gl.bindBuffer(B, bufferBefore);
    gl.bindTexture(T, texBefore);
    gl.useProgram(programBefore);
  }
  return { emit, step, draw, clear };
}
