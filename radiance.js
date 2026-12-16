// Surface response is evaluated in the object's rest coordinates where possible.
// All lengths below are in metres. Use the same light samples in reflection passes.
export const material = `
uniform vec4 nearLights[6];
uniform vec4 headlamps[3];
uniform vec3 lampColors[6];
float edgeMask(float q,float a,float fw){
  return 1.-smoothstep(max(0.,a-.5*fw),a+.5*fw,q);
}
vec3 spillLight(vec3 world,vec3 N,vec3 R,float k,vec3 base){
  vec3 radiance=vec3(0.);
  for(int i=0;i<6;i++){
    vec4 l=nearLights[i];
    if(l.w==0.) break;
    vec3 q=l.xyz-world;
    float r2=dot(q,q);
    if(r2>109.)continue;
    vec3 L=q*inversesqrt(max(.025,r2));
    float n=max(dot(N,L),0.);
    float a=l.w*(1.-smoothstep(58.,108.,r2))/(1.+.123*r2);
    vec3 tint=mix(lampColors[i],vec3(.99,.91,1.),.116);
    float hot=clamp(dot(R,L),.0,1.);
    float shine=pow(hot,18.);
    bool polished=k>5.5&&k<8.5;
    float f=polished?.22*shine*shine:.038*shine;
    radiance+=a*tint*((.085+.53*n)*(.077+base*.69)+f);
  }
  if(world.y<2.8 && abs(k-2.)>.5) {
    for(int i=0;i<3;i++){
      vec4 h=headlamps[i];
      vec2 axis=h.zw;
      if(dot(axis,axis)<.5)break;
      vec2 q=world.xz-h.xy;
      float d=dot(q,axis);
      if(d<.0||d>9.4)continue;
      vec2 side=vec2(axis.y,-axis.x);
      float a=dot(q,side);
      vec2 edge=vec2(abs(a)-.659,world.y-.61+.031*d)/vec2(.44+.39*d,.37+.14*d);
      float amount=(1.-smoothstep(.14,1.49,dot(edge,edge)))*smoothstep(.0,.36,d)*(1.-smoothstep(5.,9.4,d));
      vec2 dir=side*sign(a)*.659-q;
      vec3 L=normalize(vec3(dir.x,.64-world.y,dir.y)+vec3(.0001));
      float spec=pow(clamp(dot(R,L),.0,1.),24.);
      radiance+=amount*vec3(.80,.91,1.)*((.15+base*.89)*max(dot(N,L),0.)+.23*spec)/(1.+.16*d*d);
    }
  }
  return radiance;
}
// Small areas of skin scatter warm fill, hair has a directional sheen,
// fibres use two scales of thread whose contrast fades below the pixel footprint.
vec3 dressed(vec3 color,vec3 p,vec3 N,vec3 V,vec3 R,float tag){
  float v=clamp(dot(N,V),0.,1.);
  float edge=pow(1.-v,3.);
  float section=floor((tag+.5)/128.);
  vec3 soft=normalize(vec3(-.43,.62,-.67));
  float wi=dot(N,soft);
  float rim=clamp(dot(R,soft),0.,1.);
  if(section>5.5){
    float pores=noise((p.xy+.32*p.z)*347.);
    return color*mix(vec3(.91,.79,.77),vec3(1.10,1.055,.987),smoothstep(-.49,.93,wi))*(.964+.072*pores)+
       vec3(.113,.054,.044)*(.54+.46*wi)+vec3(.142,.097,.079)*pow(rim,23.)+vec3(.079,.045,.038)*edge;
  }
  if(abs(section-5.)<.25||abs(section-3.)<.25){
     return color+vec3(1.,.88,.73)*pow(rim,46.)*.51+edge*.044;
  }
  if(abs(section-2.)<.25){
     float strands=sin(p.x*1359.+p.y*61.+p.z*781.);
     vec3 thread=normalize(vec3(.12*strands,.94,.14));
     float axial=dot(normalize(V+soft),thread);
     return color*(1.+.072*strands)+vec3(.13,.109,.113)*exp(-41.*axial*axial)*(.59+.41*strands)+vec3(.107,.086,.09)*edge;
  }
  vec2 cloth=vec2((p.x+.59*p.z),p.y-.15*p.z);
  vec2 texel=fwidth(cloth);
  float thread=sin(1650.*cloth.x)*cos(1840.*cloth.y);
  float micro=(1.-smoothstep(.0011,.0039,max(texel.x,texel.y)))*thread;
  float weave=noise(cloth*194.);
  return color*(.938+.116*weave+.088*micro)+vec3(.146,.122,.179)*edge*(.86+weave*.36);
}
`;

// Depth-aware contact shade. Opposite samples cancel gradients on planar floors.
export const finishFilm = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D frame,depthMap;
uniform float strength,mode;
uniform vec2 viewport;
uniform vec4 lens;
out vec4 frag;
float linearZ(vec2 p){
 return .06/max(.00012,1.00012-textureLod(depthMap,p,0.).r);
}
float horizon(float z,float a,float b,float r){
 vec2 dh=z-vec2(a,b);
 vec2 slope=dh*inversesqrt(dh*dh+vec2(r*r));
 vec2 fall=1.-smoothstep(vec2(.09),vec2(.45+r),abs(dh));
 return max(0.,dot(slope,fall)-.095);
}
float shade(float z){
 if(z>35.||z<.21)return 1.;
 float pixel=2.*z/(viewport.y*lens.y);
 vec2 axis=vec2(.962,.273);
 float ao=0.;
 for(int i=0;i<5;i++){
   float r=min(.216,max(1.2*pixel,.029+.024*float(i)));
   vec2 delta=axis*clamp(r/pixel,1.25,38.)/viewport;
   float a=linearZ(uv+delta),b=linearZ(uv-delta);
   ao+=horizon(z,a,b,r);
   axis=mat2(.362,.932,-.932,.362)*axis;
 }
 return 1.-min(.37,ao*.086)*(1.-smoothstep(18.,35.,z));
}
vec3 halo(vec2 p,float radius){
 vec2 a=vec2(.62,-.26)*exp2(radius)/viewport,b=vec2(a.y*viewport.y/viewport.x,-a.x*viewport.x/viewport.y);
 return .25*(textureLod(frame,p+a,radius).rgb+textureLod(frame,p-a,radius).rgb+
   textureLod(frame,p+b,radius).rgb+textureLod(frame,p-b,radius).rgb);
}
void main(){
 vec3 c=max(textureLod(frame,uv,0.).rgb,vec3(0.));
 float occlusion=mode>.5?shade(linearZ(uv)):1.;
 // Filter subpixel light clusters while keeping the emitting core sharp.
 vec3 core=textureLod(frame,uv,1.22).rgb;
 float size=clamp(log2(viewport.y/850.),-.7,1.28);
 vec3 bloom=mode>.5?
    halo(uv,2.34+size)*.40+halo(uv,3.95+size)*.37+halo(uv,5.64+size)*.23:
    textureLod(frame,uv,2.15).rgb*.50+textureLod(frame,uv,4.38).rgb*.5;
 vec3 soft=max(bloom-.149,vec3(0.));
 vec3 shine=max(core-.56,vec3(0.));
 vec3 base=c*occlusion;
 vec2 q=uv-.5;
 base+=strength*(.63*soft+.129*shine+vec3(.09,.034,.028)*max(bloom.r-.39,0.));
 float lum=dot(base,vec3(.2126,.7152,.0722));
 vec3 low=vec3(.009,.010,.016)*(1.-smoothstep(.02,.25,lum));
 vec3 x=max(base+low,vec3(0.))*(1.06-dot(q,q)*.50);
 vec3 col=1.-exp(-x*1.72);
 col=pow(max(col,vec3(0.)),vec3(1.228,1.212,1.166));
 // A very small common shoulder keeps saturated LEDs from posterizing.
 col=mix(col,vec3(1.),.14*smoothstep(.94,3.9,lum));
 float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 frag=vec4(col+.0078*(dither-.5),1.);
}`;
