import { material, finishFilm } from "./radiance.js?v=8";
import { poseGLSL } from "./pose.js?v=8";
export const vert = `#version 300 es
precision highp float;
layout(location=0)in vec3 pos;
layout(location=1)in vec3 rgb;
layout(location=2)in vec3 uvk;
layout(location=3)in vec4 pose;
layout(location=4)in vec3 tint;
layout(location=5)in vec3 normal;
layout(location=6)in float stretch;
layout(location=7)in vec4 air;
layout(location=8)in vec4 rig;
uniform float flashMode;
flat out float pilot;
uniform vec3 eye;
uniform vec4 view;
uniform vec4 lens;
uniform float clock;
uniform highp int actor;
uniform vec4 motion,wound,gait;
uniform vec4 boardPose,boardReach,boardFeet;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
out vec3 col,coord,rel;
out vec3 restPos;
out vec3 curvedNormal;
out float mist;
${poseGLSL}
void main(){
 float s=sin(pose.w),c=cos(pose.w);
 vec3 local=pos,norm=normal;
 float dim=1.;pilot=rig.z;
 float tumbleAmount=air.w<0.?0.:clamp(length(air.yz)*.85+air.x,0.,1.);
 if(actor==2){
   bool wheel=false;
   #ifndef LIGHT
   wheel=uvk.z!=17.&&uvk.y==1.&&abs(uvk.x)>1.1;
   if(wheel){
      vec3 pivot=vec3(sign(pos.x)*rig.x,rig.y,uvk.x);
      float spin=pilot>.5?motion.x:mod(pose.y/max(.2,rig.y*pose.z),6.283185);
      local-=pivot;
      local.yz=rot(spin)*local.yz;norm.yz=rot(spin)*norm.yz;
      if(pilot>.5&&pivot.z>0.){local.xz=rot(-motion.y)*local.xz;norm.xz=rot(-motion.y)*norm.xz;}
      local+=pivot;
   }else if(pilot>.5&&uvk.z!=17.&&uvk.y==2.)dim+=1.84*max(0.,wound.w);
   #else
   if(pilot>.5&&uvk.z==9.)dim+=3.6*max(0.,wound.w);
   #endif
   float pulse=.5+.5*cos(clock*9.2+pos.x*1.7);
   pulse=rig.w*mix(.28,pulse*pulse,flashMode);
   #ifdef LIGHT
   if(uvk.z==10.)dim*=pulse*1.88;
   #else
   if(uvk.z==18.)dim*=.38+pulse*2.33;
   #endif
   if(!wheel&&pilot>.5){
     vec2 delta=pos.xz-wound.xy;
     float dent=wound.z*(1.-smoothstep(.0,1.56,length(delta)))*(1.-smoothstep(.71,1.4,pos.y));
     float ridge=sin(29.*pos.x+pos.z*9.)*cos(19.*pos.y+6.*pos.z);
     local.xz-=dent*normalize(wound.xy+vec2(.001))*(.43+.085*ridge);
     local.y+=dent*(.09+.093*ridge);
     dim*=1.-dent*(.67-.26*ridge);
     local.yz=rot(-motion.z)*(local.yz-vec2(.46,0.))+vec2(.46,0.);
     local.xy=rot(motion.w)*(local.xy-vec2(0.,.46))+vec2(0.,.46);
     norm.yz=rot(-motion.z)*norm.yz;
     norm.xy=rot(motion.w)*norm.xy;
   }
   if(pilot>.5&&wound.w<0.)dim*=.095;
 }else if(actor==3){
   local.y+=stretch/pose.z;
 }else local.z*=stretch;
 #ifndef LIGHT
 if(uvk.z==4.){
   bool mainActor=actor==1;
   float stepPhase=mainActor?gait.x:clock*5.45+pose.x*.08;
   float amp=(mainActor?gait.y:1.)*(1.-tumbleAmount);
   local=animateHuman(local,uvk,stepPhase,amp,mainActor?gait.z:0.,clock,mainActor,mainActor?0.:pose.x,norm);
 }
 #endif
 if(uvk.z==4.&&air.w>=0.)local=tumble(local,uvk,air.w,tumbleAmount);
 if(air.x!=0.||air.y!=0.||air.z!=0.){
    float center=uvk.z==4.&&rig.x==0.?.89:rig.y>0.?rig.y*2.1:.72;
    local.y-=center;
    local.yz=rot(-air.y)*local.yz;local.xy=rot(air.z)*local.xy;
    norm.yz=rot(-air.y)*norm.yz;norm.xy=rot(air.z)*norm.xy;
    local.y+=center+air.x/pose.z;
 }
 curvedNormal=vec3(c*norm.x+s*norm.z,norm.y,c*norm.z-s*norm.x);
 vec3 p=vec3(c*local.x+s*local.z,local.y,c*local.z-s*local.x)*pose.z+vec3(pose.x,0.,pose.y);
 vec3 r=p-eye;
 r.y=p.y*lens.z-eye.y;
 float horiz=dot(r.xz,view.xy);
 float depth=horiz*view.z+r.y*view.w;
 float height=r.y*view.z-horiz*view.w;
 gl_Position=vec4((r.z*view.x-r.x*view.y)*lens.x,height*lens.y,depth*1.00024-.12,depth);
 rel=p-eye;
 coord=uvk;restPos=pos;
 mist=smoothstep(35.,345.,length(r));
 col=rgb*tint*dim;
 if(actor==2 && stretch<0.){
   col=rgb*dim;
   if(uvk.z==6. && rgb.r>rgb.b*3. && rgb.g>rgb.r*.088 && rgb.r>rgb.g*1.8)col=tint*rgb.r*1.1*dim;
 }
 #ifdef LIGHT
 if(actor==3){}else if(tint.b>.98&&tint.r<.9&&pos.y>2.){
   float cluster=fract(sin(dot(floor(pos*1.78),vec3(9.12,5.1,2.26)))*4815.);
   if(cluster>.862)col=rgb*vec3(.65,.78,1.);
   else if(cluster>.78)col=rgb*vec3(1.,.164,.56);
   else if(cluster>.52)col=rgb*vec3(.067,.175,1.3);
 }else if(tint.r>.96&&tint.b>.55&&tint.g<.55){
   if(fract(uvk.x*66.)>.61)col=rgb*vec3(.32,.43,1.);
 }
 float d=max(.2,depth);
 float size=clamp(lens.w*uvk.y*(actor==3?pose.z:1.)/d,1.85,60.);
 gl_PointSize=size;
 col*=min(1.,lens.w*uvk.y/d*.84+.16)*(.96+.09*sin(clock*1.6+uvk.x*87.));
 #else
 if(uvk.z==5.)col=rgb*(.56+tint*.64);
 if(uvk.z==9.)col=rgb*(.46+tint*.53)+tint*.078;
 #endif
}`;
const fs = `#version 300 es
precision highp float;
in vec3 col,coord,rel;
in vec3 restPos;
in vec3 curvedNormal;
in float mist;
out vec4 frag;
uniform vec3 eye;
uniform sampler2D mirror,atlas,placards,markings;
uniform vec4 responders[3];
flat in float pilot;
uniform vec4 hero,wound;
uniform highp int actor;
uniform sampler2D albedo,normalMap,surface,bark,night;
uniform sampler2D barkN,paving,pavingN;
uniform float wet,rain;
uniform vec4 target;
uniform vec2 viewport;
uniform vec4 view,lens;
uniform float clock;
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 fog(vec3 color){return mix(color,mix(vec3(.107,.083,.122),vec3(.111,.117,.166),rain),smoothstep(49.-rain*28.,298.-rain*139.,length(rel))*.88);}
`;
export const light =
  fs +
  `
void main(){
 vec2 t=gl_PointCoord*2.-1.;float rr=dot(t,t);
 float glow=.162*exp(-4.7*rr)+2.94*exp(-40.*rr)+.112*exp(-9.*rr);
 float fringe=exp(-90.*(length(t)-.36)*(length(t)-.36));
 glow+=fringe*.027;
 float star=coord.z>5.?1.07:.087;
 glow+=star*exp(-155.*abs(t.x*t.y))*max(0.,1.-rr);
 vec3 energy=col*glow+pow(max(glow-.84,0.),2.)*(col*.51+.096);
 frag=vec4(energy*(1.-.87*mist),1);
}`;
export const solid =
  fs +
  material +
  `
void main(){
 vec3 rgb=col;vec2 uv=coord.xy;float k=coord.z;
 vec3 w=rel+eye;
 vec3 N=normalize(cross(dFdx(rel),dFdy(rel))+vec3(.0000000001));
 vec3 V=normalize(-rel);
 N*=dot(N,V)<0.?-1.:1.;
 #ifndef LITE
 if(dot(curvedNormal,curvedNormal)>.12){
   vec3 ns=normalize(curvedNormal);
   if(dot(N,ns)<0.)ns=-ns;
   N=normalize(mix(N,ns,k==4.?.79:.94));
 }
 #endif
 vec3 R=reflect(-V,N);
 float grazing=pow(max(1.-dot(N,V),0.),3.);
 vec2 env=vec2(.5+.465*R.x+.29*R.z,.6-.56*R.y);
 if(k>17.5){
    rgb=col;
 }else if(k>16.5){
    vec3 sign=texture(markings,vec2(uv.x,uv.y/12.)).rgb;
    rgb=sign*(.69+.21*max(.0,N.y)+.1*max(.0,-N.x));
    rgb+=textureLod(night,env,3.).rgb*(.032+.183*grazing);
 }else if(k>15.5){
   rgb=texture(placards,vec2(uv.x,uv.y/32.)).rgb*(.88+.12*abs(N.z));
 }else if(k>11.5&&uv.y>5.46){
   float h=uv.y;
   vec2 q=vec2(uv.x,h);
   if(k<12.5){
     vec2 p=vec2(w.z/4.45,h/3.58),f=fract(p);
     float bay=abs(fract(p.x*2.)-.5);
     float window=step(bay,.346)*step(.28,f.y);
     float lamp=pow(1.-fract((h-8.4)/22.),2.3);
     vec3 masonry=vec3(.27,.194,.124)+vec3(.43,.206,.035)*lamp;
     if(h>27.)masonry=vec3(.56,.55,.49);
     rgb=mix(masonry,vec3(.055,.064,.092)+vec3(.45,.285,.088)*step(.82,hash(floor(p))),window);
     if(h>31.)rgb=vec3(.166,.139,.118)+vec3(.29,.185,.114)*step(.23,f.y)*(.35+.6*hash(floor(p)));
   }else if(k<13.5){
     vec2 p=vec2(uv.x/2.4,h/3.3),f=fract(p);
     float window=step(abs(f.x-.5),h>36.?.18:.43)*step(abs(f.y-.5),h>36.?.24:.32);
     rgb=mix(vec3(.232,.24,.278)*(.85+.15*step(.026,f.y)),vec3(.034,.047,.073)+step(.83,hash(floor(p)))*vec3(.63,.427,.179),window);
   }else if(k<14.5){
     float ribs=sin(q.x*17.95)*.5+.5;
     float band=1.-fract((h-5.6)/4.45);
     rgb=vec3(.28,.176,.093)*(.55+band*band*1.4)*(.73+ribs*.4);
     rgb+=vec3(.31,.174,.08)*max(0.,cos(q.x*.48))*pow(band,3.);
   }else{
     float band=1.-fract((h-6.)/4.95);
     float fins=step(.1,fract(uv.x*2.));
     rgb=vec3(.135,.12,.124)+vec3(.45,.388,.306)*pow(band,3.2)*(.64+.36*fins);
     if(w.z<2879.)rgb+=vec3(.25,.222,.147)*fins*(.6+.4*hash(floor(q*vec2(2.,.21))));
     if(h>43.)rgb*=.43;
   }
   rgb*=.95+.09*noise(q*12.);
 }else if(k>10.5&&k<11.5){
   rgb=col*1.06;
 }else if(k<.5||(k>3.5&&k<10.5)){
   #ifdef LITE
   float sun=dot(N,vec3(.49,.81,.34));
   rgb*=.73+.31*sun;
   if(k>5.5&&k<8.5)rgb+=textureLod(night,env,3.).rgb*(.12+.4*grazing);
   if(k>4.5&&k<5.5)rgb*=.51+textureLod(bark,uv.y>1.5?vec2(uv.x,-(uv.y-2.)*.54):vec2((w.x+w.z)*.42,-w.y*.49),2.).rgb*1.78;
   #else
   float sun=dot(N,normalize(vec3(.49,.81,.34)));
   float room=dot(N,normalize(vec3(-.77,.59,-.22)));
   vec3 key=vec3(.37,.394,.53)+max(.0,sun)*vec3(.64,.54,.42)+max(.0,room)*vec3(.49,.36,.25);
   float aisle=cos(w.z*.59);
   float spill=1.-smoothstep(2.,9.,w.y);
   vec3 bounce=mix(vec3(.148,.089,.72),vec3(.81,.106,.36),.49+.44*aisle);
   if(w.z<1992.)bounce=vec3(.75,.43,.13);
   key+=spill*(bounce*(.11+.57*max(.0,.89*N.x+.22*N.y))+
     vec3(.88,.531,.233)*(.18+.82*max(.0,-N.x))*(.67+.21*cos(w.z*1.09)));
   if(k>5.5&&k<8.5){
     vec3 envLight=textureLod(night,env,k<6.5?2.85:k<7.5?1.8:2.5).rgb;
     envLight=mix(envLight,vec3(.095,.078,.10),smoothstep(.0,.5,-R.y));
     float spec=pow(max(0.,dot(R,vec3(.477,.832,.285))),31.);
     float f=k<6.5?.125:k<7.5?.17:.49;
     rgb=col*key+envLight*(f+.44*grazing)+spec*vec3(1.,.79,.53)*.68;
     rgb*=.34+.66*smoothstep(.04,.58,w.y);
   }else if(k>4.5&&k<5.5){
     vec2 barkUV=uv.y>1.5?vec2(uv.x,-(uv.y-2.)*.54):vec2(w.x*.48+w.z*.39,-w.y*.53);
     vec3 textureBark=texture(bark,barkUV).rgb;
     vec3 furrow=texture(barkN,barkUV).rgb*2.-1.;
     float gnarl=clamp(.89+.61*furrow.x+.26*furrow.y,.34,1.52);
     rgb*=key*(.19+2.19*textureBark)*(.46+.54*smoothstep(.0,.7,w.y))*gnarl;
     float darker=.7+.3*smoothstep(.0,.42,w.y);
     rgb=rgb*1.19+(vec3(.041,.028,.021)+bounce*.055)*gnarl*darker;
     rgb+=grazing*(vec3(.046,.031,.043)+bounce*.066)*gnarl;
   }else{
     float grain=k==4.?noise(restPos.xz*42.+restPos.y*7.):noise(w.xz*42.+w.y*7.);
     rgb*=key*(.79+.32*grain);
     if(k>3.5&&k<4.5){
       rgb*=.64+.36*smoothstep(.04,.66,w.y);
       rgb+=(vec3(.127,.081,.049)+bounce*.157)*grazing;
     }
     if(k>9.5)rgb+=.081*textureLod(night,env,4.).rgb;
     if(k>8.5&&k<9.5)rgb*=.76+.27*max(.0,N.y);
     if(k>8.5&&k<9.5){
       float transmit=max(0.,-N.y);
       rgb+=transmit*(bounce*.068+vec3(.014,.013,.006))*(.37+grain);
     }
   }
   #endif
 }else if(k<1.5||k>11.5){
  // A modular curtain wall. Individual floors and rooms have independent occupancy.
  float seed=floor(col.r*1024.);
  float base=k>11.5?5.47:4.7+mod(seed,3.)*.55;
  vec2 ft=vec2(uv.x/(1.65+mod(seed,4.)*.23),(uv.y-base)/3.55);
  vec2 id=floor(ft),f=fract(ft);
  float n=hash(id+seed),floorR=hash(vec2(seed,id.y));
  float pane=step(.048,f.x)*step(.077,f.y)*step(f.y,.76+.14*mod(seed,2.));
  vec3 glass=mix(vec3(.026,.04,.078),vec3(.09,.118,.17),n*.65+.35*f.y);
  glass+=.02*sin(w.y*.31+w.x*.4+w.z*.3);
  float lit=step(.715,n*.39+floorR*.61);
  vec3 emit=mix(vec3(.57,.74,.93),vec3(1.,.79,.53),hash(vec2(id.y,seed)));
  emit*=.35+.5*floorR+.23*step(.64,f.y)+.18*step(.7,f.y);
  emit*=.82+.19*step(.12,fract(f.y*17.));
  #ifndef LITE
  emit*=1.-.44*step(f.y,.25*noise(vec2(uv.x*2.,id.y)));
  #endif
  float blind=step(.74,hash(id+5.));
  emit*=mix(1.,.55+.4*step(.52,fract(f.y*23.)),blind);
  emit*=.74+.26*step(.026,fract(f.x*2.));
  glass+=textureLod(night,env,3.).rgb*.075;
  rgb=mix(col*(.57+.42*f.y),glass+lit*emit*.51,pane);
  if(uv.y<base){
    float sid=mod(seed+floor(uv.x/11.)*5.,6.);
    vec2 shop=vec2(fract(uv.x/11.),clamp(1.-uv.y/base,.007,.993));
    if(dFdx(uv.x)<0.)shop.x=1.-shop.x;
    #ifdef LITE
    rgb=textureLod(atlas,vec2(shop.x,(sid+shop.y)/12.),clamp(log2(max(1.,length(rel)*.23)),0.,5.)).rgb;
    #else
    float paneX=abs(shop.x-.5);
    float depth=min(min(shop.y,1.-shop.y),abs(paneX-.17));
    vec2 travel=vec2(dot(V,vec3(-N.z,0.,N.x)),-V.y);
    shop+=travel*min(.079,.63*depth);
    shop=clamp(shop,.008,.992);
    rgb=textureGrad(atlas,vec2(shop.x,(sid+shop.y)/12.),dFdx(uv)/vec2(11.,base*12.),dFdy(uv)/vec2(11.,base*12.)).rgb;
    rgb*=mix(vec3(1.05,.92,.796),vec3(.696,.9,1.12),step(.61,hash(vec2(seed,sid))));
    rgb+=vec3(.087,.048,.025)*pow(max(.0,1.-shop.y),5.);
    #endif
    rgb*=.72+.37*hash(vec2(seed,floor(uv.x/11.)));
    vec3 reflectedStreet=textureLod(night,env+vec2(f.x*.007,0.),1.56).rgb;
    rgb+=reflectedStreet*(.078+.27*grazing);
    #ifndef LITE
    float edge=abs(fract(uv.x/1.8333)-.5)*2.;
    float pane=1.-smoothstep(.92,.992,edge);
    vec2 projected=vec2(fract(atan(R.x,R.z)*.159155+.1),.58-.57*R.y);
    vec3 streetLights=textureLod(night,projected,1.28).rgb;
    rgb=mix(rgb,rgb*.92+streetLights*(.18+.21*grazing),pane*.86);
    rgb*=.92+.08*pane;
    #endif
  }
  if(uv.y<.26)rgb*=.25;
 }else if(k<2.5){
  vec2 ndc=gl_FragCoord.xy/viewport;
  if(lens.z>1.5){
    float az=dot(rel.xz,view.xy);
    float rd=az*view.z-rel.y*view.w;
    ndc=.5+.5*lens.xy*vec2(rel.z*view.x-rel.x*view.y,-rel.y*view.z-az*view.w)/max(rd,.01);
  }
  float a=abs(uv.x);
  float street=1.-smoothstep(8.0,8.15,a);
  float side=step(8.2,a)*step(a,13.);
  float curb=step(13.,a);
  float grain=hash(floor(w.xz*180.));
  #ifdef LITE
  float drip=hash(floor(w.xz*vec2(6.,23.)));
  float rough=.5;
  float wetness=.55;
  #else
  float drip=noise(w.xz*vec2(6.,23.));
  float rough=noise(w.xz*2.4);
  float wetness=noise(w.xz*vec2(.8,.4));
  #endif
  vec2 grid=fract(vec2(uv.x*1.58,(w.z+floor(uv.x*1.58)*.3)*1.65));
  float tile=step(.022,min(grid.x,grid.y));
  float walk=curb*smoothstep(.0,1.,coord.y);
  vec2 texPos=w.xz*.327;
  #ifdef LITE
  vec3 detail=vec3(.22,.19,.16);
  vec3 bump=vec3(0.);
  vec2 ar=vec2(1.,.74);
  #else
  vec3 detail=texture(albedo,texPos).rgb;
  vec3 bump=texture(normalMap,texPos).rgb*2.-1.;
  vec2 ar=texture(surface,texPos).rg;
  #endif
  vec3 asphalt=(.29*detail+vec3(.025,.024,.032))*(.58+rough*.33+grain*.21)*ar.x;
  rgb=mix(asphalt,vec3(.216,.197,.211)*(.52+tile*.48)*(.86+.28*hash(floor(vec2(uv.x,w.z)*1.6))),walk);
  #ifndef LITE
  if(walk>0.){
    vec2 stoneUV=vec2(uv.x,w.z)/2.7;
    vec3 stoneCol=texture(paving,stoneUV).rgb;
    vec3 stoneN=texture(pavingN,stoneUV).rgb*2.-1.;
    vec3 tone=mix(vec3(.295,.336,.487),vec3(.867,.644,.449),smoothstep(13.,23.,a));
    tone+=vec3(.14,.048,.16)*(.55+.45*cos(w.z*.65));
    rgb=mix(rgb,stoneCol*tone*(.85+.36*stoneN.x+.27*stoneN.y+.27*rough),walk);
    // Cut granite with eased edges and dark mortar. Compute coverage in
    // physical space, with footprint filtering so distant joints do not shimmer.
    vec2 metres=vec2(a-16.27,w.z+.06);
    vec2 pitch=vec2(.599,.450);
    vec2 cell=floor(metres/pitch);
    vec2 edge=fract(metres/pitch)-.5;
    vec2 joint=(.5-abs(edge))*pitch;
    float fw=max(.00025,min(.071,max(fwidth(w.z),fwidth(uv.x))));
    float cut=min(joint.x,joint.y);
    float mortar=edgeMask(cut,.0027,fw);
    float bevel=max(0.,edgeMask(cut,.0087,fw)-mortar);
    float visible=1.-smoothstep(.013,.087,fw);
    float sideNormal=joint.x<joint.y?sign(edge.x):sign(edge.y);
    vec3 tint=mix(vec3(.94,.925,.95),vec3(1.065,1.05,1.046),hash(cell));
    vec3 aggregate=tint*rgb*(1.-.53*mortar*visible);
    float fleck=noise(metres*vec2(112.,96.));
    vec3 scratch=vec3(1.,.79,.60)*bevel*(.069+.076*sideNormal);
    rgb=mix(rgb,aggregate+scratch*visible+vec3(.024)*(fleck-.44),walk);
    bump=mix(bump,stoneN,walk);
  }
  #endif
  // Contrasting stone inlay on the Shinsaibashi promenade.
  vec2 stone=abs(vec2(a-18.,mod(w.z+3.6,7.2)-3.6));
  float band=max(stone.x,stone.y);
  vec2 accent=abs(floor(stone/.46+.5));
  float motif=max(step(1.56,band)*step(band,1.91),1.-step(.25,abs(accent.x+accent.y-1.)));
  if(w.z>1992.&&w.z<3427.)rgb*=1.-.62*walk*motif;
  if(a>15.935&&a<16.235){
    float t=fract((a-15.935)/.075);
    float f=fract(w.z/.3);
    float ridge=1.-smoothstep(.091,.185,abs(t-.5));
    ridge*=smoothstep(.022,.088,min(f,1.-f));
    float relief=.73+.24*ridge+.12*sign(t-.5)*ridge;
    relief*=1.-.42*(1.-smoothstep(0.,.014,min(f,1.-f)));
    rgb=mix(rgb,vec3(.56,.337,.061)*relief*(.9+.15*grain),walk);
  }
  float lines=max(step(abs(a-7.52),.09),step(abs(a-12.72),.073));
  lines=max(lines,step(abs(fract(uv.x/3.6+.5)-.5),.021)*step(a,6.)*step(.49,fract(w.z/11.)));
  float crosswalk=step(coord.y,-.02);
  float stripes=step(.49,fract(w.z*1.19))*step(a,13.1);
  lines=mix(lines,stripes,crosswalk);
  float facing=1.-max(0.,-normalize(rel).y);
  vec2 jitter=vec2((grain+rough-1.)*.006,(drip-.48)*.13+(grain-.55)*.040+(rough-.5)*.073);
  jitter*=mix(.37,.85,wetness)*(1.-walk*.46)*smoothstep(.0,.24,1.-facing);
  jitter+=bump.xy*vec2(.03,.084)*ar.y;
  #ifndef LITE
  if(rain>.02 && length(rel)<18.){
    // World-locked concentric ripples cross the reflected LEDs at puddle edges.
    vec2 site=w.xz*2.71;
    vec2 cell=floor(site);
    float rnd=hash(cell);
    vec2 diff=fract(site)-.31-.38*vec2(rnd,hash(cell+2.));
    float r=length(diff),age=fract(.83*clock+21.*rnd);
    float band=exp(-1770.*pow(abs(r-.275*age),2.))*(1.-age)*rain;
    jitter+=band*.031*diff;
    rgb+=vec3(.039,.06,.082)*band;
  }
  #endif
  vec3 reflection=texture(mirror,ndc+jitter).rgb;
  reflection+=texture(mirror,ndc+jitter*.45).rgb;
  #ifdef LITE
  reflection*=.5;
  #else
  reflection+=texture(mirror,ndc+jitter*1.34).rgb;
  reflection+=texture(mirror,ndc+jitter*.83).rgb;
  reflection*=.25;
  #endif
  float shiny=(.11+facing*.61)*(.49+.56*wetness+.21*drip)*(1.31-.47*ar.y);
  float film=clamp(wet+(wetness-.5)*.43,0.,1.);
  rgb*=1.-.28*film;
  rgb+=reflection*shiny*(.76+.26*tile)*mix(.118+film*.965,.085+film*.469,walk);
  if(walk>.0)rgb+=vec3(.081,.048,.027)*walk*max(.0,1.-abs(a-21.)*.195);
  rgb+=col*(.006+.078*pow(max(0.,1.-abs(a-14.)*.135),2.))*(.51+.45*drip);
  float wear=smoothstep(.016,.149,rough*.67+grain*.34);
  rgb+=lines*vec3(.62,.615,.65)*(.45+grain*.4)*wear;
  #ifndef LITE
  if(walk<.5){
    float track=abs(abs(fract(a/3.6)*3.6-1.8)-.827);
    float compact=(1.-smoothstep(.067,.34,track))*(1.-crosswalk);
    rgb*=1.-compact*.12;
    rgb+=.076*reflection*compact*film;
    float grainOcc=.55+.45*smoothstep(.18,.36,ar.x+grain*.05);
    rgb*=grainOcc;
  }
  #endif
  rgb*=.87+.24*grain;
  vec2 lampDist=vec2((a-12.9)*.30, (fract((w.z-2.2)/31.95+.5)-.5)*6.1);
  rgb+=vec3(.137,.082,.034)*(.45+grain*.54)*exp(-dot(lampDist,lampDist));
  float dz=abs(fract(w.z/10.65+.5)-.5)*10.65;
  float ao=length(vec2(min(abs(a-14.45),abs(a-8.2)),dz));
  rgb*=.2+.8*smoothstep(.1,1.58,ao);
  rgb*=.82+.18*smoothstep(.0,.25,abs(a-13.25));
  if(a>12.9&&a<17.85){
    float strip=1.-smoothstep(.0,2.48,abs(a-13.58));
    rgb*=1.-.47*strip;
    rgb+=vec3(.089,.089,.066)*strip*(.6+.4*sin(w.z*4.))*(.7+.3*grain);
  }
  if(a>18.8&&((w.z>545.&&w.z<621.)||(w.z>749.&&w.z<803.)||(w.z>3427.&&w.z<3441.))){
    vec2 wave=vec2(0.,.096*(noise(w.xz*vec2(2.,16.)+.6*clock)-.5));
    rgb=vec3(.01,.05,.11)+texture(mirror,ndc+wave).rgb*.69;
  }
   if(target.w>.5){
     vec2 p=w.xz-target.xy;
     vec3 accent=target.w>1.5?vec3(.13,1.32,1.08):vec3(1.42,.796,.13);
     float r=length(p)/target.z;
     float stroke=abs(r-.96);
     float halo=(1.-smoothstep(.02,.085,stroke))+.17*(1.-smoothstep(.0,.32,stroke));
     float ticks=step(.68,fract(atan(p.y,p.x)*1.91+.5));
     rgb+=accent*(.083*(1.-smoothstep(.5,1.,r))+halo*(.45+.43*ticks));
   }
 }else if(k<3.5){
   rgb=texture(atlas,vec2(uv.x,(11.+uv.y)/12.)).rgb;
 }
 if(actor==2){
   vec2 q=mat2(cos(hero.z),sin(hero.z),-sin(hero.z),cos(hero.z))*(w.xz-hero.xy);
   float scorch=pilot*wound.z*(1.-smoothstep(.08,1.59,length(q-wound.xy)));
   float flake=noise(restPos.xz*vec2(65.,9.)+restPos.y*90.);
   if(k>5.5&&k<8.5){
     float glint=pow(max(.0,cos(R.z*13.+w.z*.59)*.5+.5),13.);
     float shine=pow(max(0.,1.-abs(R.y-.19)),4.);
     rgb+=(vec3(.12,.20,.64)+vec3(.98,.18,.07)*max(.0,-R.x))*glint*shine*(.27+.63*grazing);
     rgb+=textureLod(night,env,1.3).rgb*(k<6.5?.1:.22);
   }
   if(k>5.5&&k<6.5){
     float lacquer=.79+.07*clamp(N.y,-1.,1.)+.083*cos(1.88*w.y+R.x);
     vec2 scroll=vec2(.5+atan(R.x,R.z)*.159155,.57-.48*R.y);
     vec3 ref=textureLod(night,scroll,1.02).rgb;
     float line=pow(1.-min(1.,abs(R.y-.28)),41.);
     float fresnel=.034+.36*grazing;
     float micro=noise(restPos.xz*256.+restPos.y*187.);
     rgb=rgb*(lacquer-.016+.033*micro)+ref*(fresnel+.114)+line*(ref+.03)*.21;
     rgb*=.91+.09*smoothstep(.055,.46,w.y);
     #ifndef LITE
     if(rain>.05 && length(rel)<9.){
       vec2 drops=(restPos.xz+restPos.y*vec2(.71,.94))*129.;
       float bead=1.-smoothstep(.055,.18,length(fract(drops)-.5));
       rgb+=bead*rain*step(.64,hash(floor(drops)))*(.04+ref*.32);
     }
     #endif
   }
   if(k>6.5&&k<7.5){
     vec2 glassUV=vec2(.5+atan(R.x,R.z)*.31830989,.487-.87*R.y);
     vec3 skyline=textureLod(night,glassUV,1.05).rgb;
     vec3 interior=.66*col+vec3(.007,.008,.014)+max(0.,N.y)*vec3(.012,.02,.031);
     rgb=mix(interior,rgb,.27+.22*grazing)+skyline*vec3(.25,.31,.44)*(.59+.48*grazing);
   }
   rgb=mix(rgb,vec3(.086,.06,.054)*flake,scorch*smoothstep(.31,.68,flake));
   if(pilot>.5&&wound.w<0.)rgb*=.18+.31*flake;
 }
 #ifndef LITE
 if(k>3.5&&k<4.5){
    rgb=dressed(rgb,restPos,N,V,R,uv.x);
 }
 if(length(rel)<29.&&k<10.5&&k!=3.){
    rgb+=spillLight(w,N,R,k,rgb)*(1.-smoothstep(18.,29.,length(rel)));
 }
 #endif
 if(length(rel)<38.&&k<17.5){
   for(int i=0;i<3;i++){
     vec4 light=responders[i];
     if(light.y<=0.)break;
     vec3 d=light.xyz-w;
     float r2=dot(d,d);
     if(r2<72.){
       float factor=(.29+.71*max(.0,dot(N,normalize(d))))/(1.+r2*.33);
       float power=(1.-smoothstep(18.,72.,r2))*(.054+light.w*.49);
       rgb+=vec3(1.,.041,.013)*power*factor;
     }
   }
 }
 frag=vec4(fog(rgb),1.);
}`;
export const screen = `#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
// Far city glow fills uncovered pixels behind the streamed map. Directions
// stay in world space while rotating the camera and while rendering reflections.
export const skyline = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform vec4 view,lens;
uniform float rain,clock;
float hash(float p){return fract(sin(p*45.249)*13164.785);}
void main(){
 vec2 xy=(uv*2.-1.)/lens.xy;
 float f=view.z-xy.y*view.w;
 vec3 ray=normalize(vec3(f*view.x-xy.x*view.y,(xy.y*view.z+view.w)*lens.z,f*view.y+xy.x*view.x));
 float x=atan(ray.x,ray.z),y=max(.0,ray.y);
 float glow=exp(-8.4*y);
 vec3 c=vec3(.017,.021,.046)+vec3(.132,.101,.14)*glow;
 c+=.016*glow*vec3(1.,.78,.65)*sin(19.*x+18.*y);
 for(int i=0;i<2;i++){
   float u=x*(i==0?12.:18.)+float(i)*27.31;
   float b=floor(u),v=fract(u),n=hash(b+17.);
   float h=.024+.091*n+.118*step(.89,n);
   if(i!=0)h*=.55;
   float mask=step(.051,v)*step(v,.95);
   if(mask>0.&&y<h){
     vec2 w=vec2(u*10.,y*178.);
     vec2 pane=fract(w);
     float lit=step(.71,hash(floor(w.x)+floor(w.y)*.57));
     c=mix(vec3(.048,.053,.088),vec3(.102,.084,.115),glow)*(.71+.28*n);
     c+=vec3(.31,.235,.158)*lit*step(.34,pane.x)*step(.58,pane.y)*(.38+.62*n);
   }else if(n>.88){
     float d=length(vec2(v-.5,(y-h)*14.));
     c+=vec3(.96,.03,.008)*exp(-33.*d);
   }
 }
 c+=exp(-y*84.)*vec3(.175,.072,.039);
 float layers=sin(x*3.+y*12.+.009*clock)*.32+sin(8.*x-6.*y+.028*clock)*.21;
 c+=rain*vec3(.061,.076,.105)*(.83+.34*layers)*(.46+.54*glow);
 frag=vec4(c,1.);
}`;
export const post = finishFilm;
