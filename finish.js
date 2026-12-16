// Vehicle livery artwork is drawn once. Row IDs are shared with the Blender exporter.
export function lettering(maxSize) {
  const a = document.createElement("canvas");
  const unit = Math.min(256, Math.floor(maxSize / 12));
  a.width = unit * 4;
  a.height = unit * 12;
  const g = a.getContext("2d");
  g.scale(unit / 256, unit / 256);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const names = [
    "大阪市消防局",
    "OSAKA CITY FIRE DEPT.",
    "51-91",
    "大阪市消防局",
    "AMBULANCE",
    "71-19",
    "大阪府警察",
    "POLICE",
    "21-05",
    "大阪府警察",
    "救急",
    "消防",
  ];
  for (const [i, name] of names.entries()) {
    let police = i === 7 || i === 9,
      plate = [2, 5, 8].includes(i);
    g.fillStyle = i < 2 ? "#c31810" : police ? "#10121a" : "#ebebed";
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = plate
      ? "#204036"
      : i < 2 || police
        ? "#fff"
        : i === 6
          ? "#111316"
          : "#192332";
    if (plate) {
      g.save();
      g.scale(2, 1);
      g.font = "bold 59px sans-serif";
      g.fillText("なにわ  ８０", 256, 48);
      g.font = "bold 140px sans-serif";
      g.fillText(name, 275, 165, 407);
      g.font = "bold 50px sans-serif";
      g.fillText("み", 42, 171);
      for (let x of [49, 462]) {
        g.beginPath();
        g.arc(x, 33, 10, 0, 6.284);
        g.fill();
      }
      g.restore();
    } else {
      g.font =
        (i === 7 ? "900 " : "bold ") +
        (name.length > 10 ? 177 : 190) +
        "px sans-serif";
      g.fillText(i === 7 ? "P O L I C E" : name, 512, 137, 958);
    }
    g.translate(0, 256);
  }
  return a;
}
// World-space soft contact and pools of light follow the actual simulated bodies,
// including those that have left their usual lanes. One instanced pass per frame.
const vs = `#version 300 es
precision highp float;
layout(location=0)in vec4 place;
layout(location=1)in vec4 spec;
uniform vec3 eye;uniform vec4 view;uniform vec2 lens;
out vec2 q;out vec4 shape;out float focus;
void main(){
 vec2 corner=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);
 vec2 size=vec2(place.w,spec.x)*.5;
 float up=spec.y;
 vec2 spread=spec.z>.5?vec2(4.2,8.6):vec2(1.21,1.39)+.24*up;
 q=corner*spread;
 vec2 r=place.xy+mat2(cos(place.z),-sin(place.z),sin(place.z),cos(place.z))*q-eye.xz;
 float h=.031-eye.y;
 float d=dot(r,view.xy);
 float depth=d*view.z+h*view.w;
 gl_Position=vec4((r.y*view.x-r.x*view.y)*lens.x,(h*view.z-d*view.w)*lens.y,depth*1.00024-.12012,depth);
 shape=vec4(size,spec.z,spec.w);focus=1./(1.+.69*up);
}`;
const fs = `#version 300 es
precision highp float;
in vec2 q;in vec4 shape;in float focus;
uniform float wet;
out vec4 frag;
void main(){
 vec2 d=abs(q);float alpha;vec3 c=vec3(0.);
 if(shape.z>.5){
   vec2 dist=max(vec2(0.),d-shape.xy*.81);
   alpha=.886*focus*(1.-smoothstep(.0,.83/focus,length(dist)));
   float end=d.y-shape.y;
   float lateral=abs(d.x-shape.x*.68);
   float extent=shape.w>0.?1.19:.77;
   float light=1.-smoothstep(.0,.67+.27*d.y,lateral);
   if(shape.w>=0.&&end>-.43){
     float fade=(1.-smoothstep(.07,(q.y>0.?6.:3.6)*extent,end));
     float grain=.74+.26*fract(sin(dot(floor(q*116.),vec2(3.87,91.459)))*37971.);
     float core=1.-smoothstep(.02,.18+.19*max(.0,end),abs(lateral-.04*end));
     float pattern=.86*light*light+core*core*(.12+wet*.36);
     c+=pattern*fade*grain*focus*(.58+wet)*smoothstep(-.43,.28,end)*(q.y<0.?vec3(.76,.018,.007)*(1.+max(0.,shape.w-1.)):vec3(.46,.53,.62));
   }
 }else{
   vec2 u=q/shape.xy;
   alpha=focus*(.6*exp(-dot(u,u)*focus)+.32*exp(-dot(u,u)*.25*focus));
 }
 frag=vec4(c,alpha);
}`;
export function contactPass(g, compile) {
  const prog = compile(vs, fs),
    vao = g.createVertexArray(),
    buf = g.createBuffer();
  g.bindVertexArray(vao);
  g.bindBuffer(g.ARRAY_BUFFER, buf);
  for (let i = 0; i < 2; i++) {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16);
    g.vertexAttribDivisor(i, 1);
  }
  g.bindVertexArray(null);
  return (state, eye, view, lens, wet) => {
    const contacts = state.contacts;
    if (!contacts?.length) return;
    const car = state.car;
    for (const row of contacts)
      if (row[7] && car) row[7] = car.dead ? -1 : car.braking ? 2 : 1;
    g.useProgram(prog.p);
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(
      g.ARRAY_BUFFER,
      new Float32Array(contacts.flat()),
      g.STREAM_DRAW,
    );
    g.uniform3fv(prog.eye, eye);
    g.uniform4fv(prog.view, view);
    g.uniform2fv(prog.lens, lens);
    g.uniform1f(prog.wet, wet);
    g.depthMask(false);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, contacts.length);
    g.depthMask(true);
    g.disable(g.BLEND);
    g.bindVertexArray(null);
  };
}
