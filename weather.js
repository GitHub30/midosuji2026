// The rain pass uses the scene's depth buffer before tone mapping. Streaks are
// world-space samples. Each one becomes an expanding ripple when it lands.
const common = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size;
uniform vec4 meteo; // time, precipitation, car speed, reduced motion
vec4 random4(uint key) {
  uvec4 v = uvec4(key)*uvec4(97u,73u,653u,547u)+uvec4(3u,11u,7u,5u);
  v=(v^(v>>16u))*2246822519u;
  v=(v^(v>>13u))*3266489917u;
  return vec4(v^(v>>16u))*(1./4294967296.);
}
vec2 corner(){return vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;}
`;
const dropsVS =
  common +
  `
uniform vec3 eye;
uniform vec4 view;
uniform vec2 lens;
uniform vec4 lightPos[4];
uniform vec3 lightColor[4];
out vec2 q;
flat out vec3 energy;
flat out float ring;
vec3 project(vec3 v){
  float az=dot(v.xz,view.xy);
  return vec3(lens*vec2(v.z*view.x-v.x*view.y,v.y*view.z-az*view.w),az*view.z+v.y*view.w);
}
void main(){
  q=corner();
  float t=meteo.x;
  vec4 r=random4(uint(gl_InstanceID));
  // Repeating volume, fixed in world coordinates. Distances are in metres.
  vec2 wind=vec2(.74+.35*cos(.83*t),-.28+.14*sin(.34*t));
  vec2 offset=vec2(.74*t+.422*sin(.83*t),-.28*t-.412*cos(.34*t));
  vec2 delta=mod((r.xy-.5)*36.+offset-eye.xz+18.,36.)-18.;
  float v=5.2+r.z*3.34;
  float h=mod(r.w*14.-v*t,14.)-1.;
  vec3 center=vec3(delta.x,max(.024,h)-eye.y,delta.y);
  vec3 projected=project(center);
  float z=projected.z;
  if(z<.5 || max(abs(projected.x),abs(projected.y))>z+.43){
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
  vec3 lum=vec3(.22,.27,.35);
  for(int i=0;i<4;i++){
    vec4 p=lightPos[i];
    if(p.w<=0.) break;
    vec3 rel=p.xyz-eye-center;
    lum+=lightColor[i]*(p.w/(1.+.095*dot(rel,rel)));
  }
  // Brighter glints ahead in a moving car's headlamps.
  lum+=vec3(.228,.256,.285)*smoothstep(0.,8.,abs(meteo.z))*(1.-smoothstep(1.,4.,h));
  float fade=(1.-smoothstep(10.,18.,length(delta)))*smoothstep(.5,1.8,z);
  energy=lum*fade*mix(.124,.308,meteo.y)*(.27+r.z*r.z);
  ring=max(0.,-h);
  if(h<0.){
    float radius=.017+ring*.113;
    projected=project(center+vec3(q.x,0.,q.y)*radius);
    energy*=.59*(1.-ring);
  } else {
    // Project the endpoints separately, so speed, perspective and camera
    // pitch all affect streak length. Keep a minimum sub-pixel footprint.
    vec2 flow=wind-meteo.z*view.xy;
    vec3 trail=vec3(flow.x,-v,flow.y)*(.010+.015*r.z);
    vec3 tip=project(center+trail);
    vec2 direction=(tip.xy/max(tip.z,.06)-projected.xy/z)*size;
    vec2 ortho=vec2(direction.y,-direction.x)/max(length(direction),.1);
    float width=clamp(size.y*lens.y*.00345/z,1.48,4.65);
    projected.xy+=(ortho*width*q.x+.5*direction*q.y)*(z/size);
    energy*=.92*(1.-.6*meteo.w);
  }
  gl_Position=vec4(projected.xy,projected.z*1.00024-.12,projected.z);
}`;
const dropsFS = `#version 300 es
precision highp float;
in vec2 q;
flat in vec3 energy;
flat in float ring;
out vec4 frag;
void main(){
  float profile;
  if(ring>0.) {
    float d=length(q);
    profile=(1.-smoothstep(.0,.21,abs(d-.77)))+.74*(1.-smoothstep(.04,.39,d));
  }else{
    profile=(1.-q.x*q.x)*(1.-q.y*q.y)*(.78+.21*q.y);
  }
  frag=vec4(profile*energy,0.);
}`;

// Glass beads form, refract the street and slide under gravity. Each blade
// clears only drops older than the time when it last crossed their radius.
const glassVS =
  common +
  `
out vec2 q;
flat out vec4 bead;
flat out float blade;
const float tau=6.2831853;
const float motion=.665, low=.103, high=1.672;
float aspect;
vec2 hinge(float i){
 return vec2(.39*min(aspect,2.)-i*.425*min(aspect,2.),-.111);
}
float ageAt(vec2 p,float phase){
 float last=10.;
 for(int i=0;i<2;i++){
    vec2 v=p-hinge(float(i));
    float radius=length(v);
    if(radius>1.089 || radius<.196)continue;
    float u=(atan(v.y,-v.x)-low)/(high-low);
    if(u>=0.&&u<=1.){
      float pos=acos(clamp(1.-2.*u,-1.,1.))*motion/tau;
      last=min(last,min(fract(phase-pos),fract(phase-motion+pos)));
    }
 }
 return last;
}
void main(){
 float t=meteo.x;
 aspect=size.x/size.y;
 float rate=.566;
 float phase=meteo.w>.5?.94:fract(t*rate+.183);
 vec2 v=corner();
 vec2 p;
 q=v;
 bead=vec4(0.);
 blade=0.;
 if(gl_InstanceID<2){
   blade=1.;
   float theta=mix(low,high,.5-.5*cos(tau*min(phase/motion,1.)));
   vec2 axis=vec2(-cos(theta),sin(theta));
   q=vec2(.5445*(v.x+1.),v.y*.041);
   p=hinge(float(gl_InstanceID))+axis*q.x+vec2(axis.y,-axis.x)*q.y;
 }else{
   vec4 seed=random4(uint(gl_InstanceID));
   float lifetime=1.2+seed.z*2.44;
   float age=fract(t/lifetime+seed.y);
   vec4 r=random4(uint(gl_InstanceID)+uint(floor(t/lifetime+seed.y))*12373u);
   vec2 c=vec2((r.x-.5)*aspect,r.y*1.09-.023);
   float large=r.z*r.z*r.z;
   float slide=.163*large*age*age*age;
   c+=slide*vec2(.16*sin(c.y*81.+seed.w*20.),-1.+.013*meteo.z);
   float wiped=ageAt(c,phase)/rate;
   float unwiped=meteo.w>.5?1.:step(age*lifetime,wiped);
   float visibility=unwiped*smoothstep(0.,.079,age)*(1.-smoothstep(.82,.995,age));
   float rad=max(1.26/size.y, .00194+.0071*large);
   float skew=1.+age*age*.62*large;
   p=c+v*rad*vec2(1.,skew);
   q.x+=v.y*.127*(r.w-.5);
   bead=vec4(.5+c.x/aspect,c.y,rad,visibility);
   if(visibility<.001) p=vec2(-3.*aspect,-2.);
 }
 gl_Position=vec4(2.*p.x/aspect,2.*p.y-1.,0.,1.);
}`;
const glassFS = `#version 300 es
precision highp float;
in vec2 q;
flat in vec4 bead;
flat in float blade;
uniform sampler2D street;
uniform vec2 size;
uniform vec4 meteo;
out vec4 frag;
float path(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
void main(){
 if(blade>.5){
   float rubber=path(q,vec2(.197,0.),vec2(1.084,0.));
   float spring=path(q,vec2(0.,-.023),vec2(.594,-.012));
   float mount=path(q,vec2(.565,-.004),vec2(.693,-.004));
   float d=min(min(rubber-.008,spring-.0075),mount-.016);
   float a=1.-smoothstep(-.001,.0036,d);
   float rim=1.-smoothstep(0.,.003,abs(d+.0024));
   vec3 c=vec3(.007,.010,.017)+vec3(.038,.043,.059)*rim;
   float pin=length(q-vec2(.617,-.005));
   c+=vec3(.12,.127,.137)*(1.-smoothstep(.0,.002,abs(pin-.0065)));
   c+=vec3(.036,.042,.052)*(1.-smoothstep(.0,.002,abs(q.y-.003)));
   frag=vec4(c,a*smoothstep(.0,.15,meteo.y)*(.75+.25*meteo.y));
 }else{
   vec2 t=q;
   t.x*=1.+.152*q.y;
   float d=dot(t,t);
   float opacity=1.-smoothstep(.54,1.,d);
   vec2 inv=vec2(size.y/size.x,1.);
   vec2 uv=bead.xy;
   vec2 ray=uv-t*inv*(.018+3.2*bead.z)*(1.+.96*d);
   vec3 light=min(textureLod(street,ray,0.).rgb,vec3(1.45));
   vec3 rim=min(textureLod(street,uv+inv*vec2(-.014,.045),0.).rgb,vec3(1.4));
   float shine=1.-smoothstep(.0,.068,dot(t-vec2(-.24,.41),t-vec2(-.24,.41)));
   float glint=1.-smoothstep(0.,.16,abs(d-.49));
   vec3 c=light*(.79-.44*d)+(.26+rim)*shine+vec3(.16,.18,.21)*glint*max(0.,-t.y);
   frag=vec4(c,opacity*bead.w*(.69+.19*meteo.y));
 }
}`;
function shader(g, vs, fs, uniforms) {
  const p = g.createProgram();
  for (const [kind, source] of [
    [g.VERTEX_SHADER, vs],
    [g.FRAGMENT_SHADER, fs],
  ]) {
    const s = g.createShader(kind);
    g.shaderSource(s, source);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS))
      throw Error(g.getShaderInfoLog(s));
    g.attachShader(p, s);
    g.deleteShader(s);
  }
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS))
    throw Error(g.getProgramInfoLog(p));
  const locations = { p };
  for (const n of ["size", "meteo", ...uniforms])
    locations[n] = g.getUniformLocation(p, n);
  return locations;
}

// Called on the still-bound scene framebuffer, after opaque geometry and
// effects. The next pass samples it for bloom and display conversion.
export function createWeather(g) {
  const T = g.TEXTURE_2D;
  let air, glass, copy, oldW, oldH, oldHDR;
  const pos = new Float32Array(16),
    hues = new Float32Array(12);
  return function weather(
    eye,
    view,
    lens,
    time,
    cheap,
    state,
    w,
    h,
    rain,
    frame,
  ) {
    if (!(rain > 0.001)) return;
    rain = Math.min(1, rain);
    const reduced = !!state.reduced;
    const windshield = !!(state.first && state.car && !state.board);
    const speed = reduced ? 0 : state.car?.speed || 0;
    if (!air)
      air = shader(g, dropsVS, dropsFS, [
        "eye",
        "view",
        "lens",
        "lightPos",
        "lightColor",
      ]);
    if (windshield && !glass) glass = shader(g, glassVS, glassFS, ["street"]);
    const activate = (pass) => {
      g.useProgram(pass.p);
      g.uniform4f(pass.meteo, reduced ? 0 : time, rain, speed, reduced ? 1 : 0);
      g.uniform2f(pass.size, w, h);
    };
    activate(air);
    g.uniform3fv(air.eye, eye);
    g.uniform4fv(air.view, view);
    g.uniform2fv(air.lens, lens);
    pos.fill(0);
    const sources = state.sources || [];
    for (let i = 0; i < Math.min(4, sources.length); i++) {
      const [d, b] = sources[i];
      pos.set(
        [b.x, 3.35 * b.s, b.z, Math.min(1, Math.max(0, (22 - d) / 9))],
        4 * i,
      );
      hues.set(b.t, 3 * i);
    }
    g.uniform4fv(air.lightPos, pos);
    g.uniform3fv(air.lightColor, hues);
    g.depthMask(false);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    const amount = rain * (reduced ? 0.52 : 1);
    g.drawArraysInstanced(
      g.TRIANGLE_STRIP,
      0,
      4,
      Math.ceil((cheap ? 2360 : 7680) * amount),
    );
    if (windshield) {
      if (!copy) {
        copy = g.createTexture();
        g.bindTexture(T, copy);
        g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(T, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(T, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      } else g.bindTexture(T, copy);
      // Only a driver's-eye view allocates a color copy. No full-screen blur.
      const hdr = !!frame.hdr;
      if (w !== oldW || h !== oldH || hdr !== oldHDR) {
        g.texImage2D(
          T,
          0,
          hdr ? g.RGBA16F : g.RGBA8,
          w,
          h,
          0,
          g.RGBA,
          hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE,
          null,
        );
        oldW = w;
        oldH = h;
        oldHDR = hdr;
      }
      g.copyTexSubImage2D(T, 0, 0, 0, 0, 0, w, h);
      activate(glass);
      g.uniform1i(glass.street, 0);
      g.disable(g.DEPTH_TEST);
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
      g.drawArraysInstanced(
        g.TRIANGLE_STRIP,
        0,
        4,
        2 + Math.round((((cheap ? 665 : 1240) * w) / h) * amount),
      );
      g.bindTexture(T, null);
      g.enable(g.DEPTH_TEST);
    }
    g.disable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    g.depthMask(true);
  };
}
