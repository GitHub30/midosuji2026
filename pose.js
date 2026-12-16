// Local anatomical flexion only. The caller controls translation and spin.
// A signed micrometre in the otherwise unused sleeve lift channel selects
// left/right arms even when the hand is carrying a bag. The leg channel
// starts at three micrometres, preserving the normal walking stride.
export const poseGLSL = `
vec2 poseHinge(vec2 p, vec2 joint, float theta) {
  vec2 d=p-joint;
  float c=cos(theta), s=sin(theta);
  return joint+vec2(d.x*c-d.y*s,d.y*c+d.x*s);
}

// Rig coordinates are in metres at the bind height. Transform the ankle
// path into thigh and shank orientations without Euler angle extraction.
vec2 limbAxis(vec2 offset,vec2 shaft) {
  vec2 axis=shaft*inversesqrt(max(dot(shaft,shaft),.00001));
  return mat2(-axis.x,-axis.y,axis.y,-axis.x)*offset;
}
vec3 rigReach(vec3 offset,vec3 shaft) {
  vec3 down=normalize(shaft+vec3(.00001,-.00001,0.));
  vec3 side=cross(-down,vec3(0.,0.,1.));
  if(dot(side,side)<.01)side=cross(-down,vec3(0.,1.,0.));
  side=normalize(side);
  return mat3(side,-down,cross(side,-down))*offset;
}
vec3 animateHuman(vec3 pos,vec3 uvk,float phase,float pace,float castWeight,float t,bool isHero,float variant,inout vec3 norm){
  float tag=round(uvk.x);
  float section=floor(tag/128.);
  float scaleY=tag<1.?1.:.95+.001*mod(tag,128.);
  float weight=uvk.x-tag;
  vec3 p=pos;
  p.y/=scaleY;
  float h=p.y,side=sign(uvk.y),marker=abs(uvk.y);
  bool sleeve=marker>.5e-6 && marker<2e-6;
  bool leg=marker>=2e-6;
  float cycle=phase+1.57079633;
  float beat=cos(cycle),pass=sin(cycle);
  float stepSize=clamp(pace,0.,1.);
  float run=smoothstep(1.,1.51,pace);
  // For pedestrians rig.w is signed lateral proximity to a passing car.
  // Look toward it, shift the trunk away, and protect the near shoulder.
  // Airborne bodies continue to use the independent tumble animation.
  float proximity=(isHero||air.w>=0.)?0.:clamp(rig.w,-1.,1.);
  float alert=abs(proximity);
  float recoil=smoothstep(.16,.94,alert);
  float away=sign(proximity)*recoil;
  float fidget=variant*.73;
  float breath=sin(2.19*t+.27*sin(t*.72)+fidget);
  float sway=sin(t*1.02+fidget*.43);
  vec4 boarding=isHero?boardPose:vec4(0.);
  vec4 feet=isHero?boardFeet:vec4(0.);
  float sit=boarding.y, crouch=boarding.x*(1.-sit);
  float crossSill=boarding.w;
  float reach=isHero?boardReach.w:0.;
  float reachSide=sign(boardReach.x);
  float twist=feet.w;
  float pelvisSide=.013*sway*(1.-stepSize)+stepSize*.023*pass;
  pelvisSide-=.039*away;
  float drop=(.16*crouch+.41*sit+.052*recoil);
  float settle=.86*(1.-scaleY)*sit;
  float bob=stepSize*mix(-.014-.044*beat*beat,.018-.097*beat*beat,run);
  float hips=.86+bob+(settle-drop)/scaleY;
  float bend=boarding.x*(.46+.40*sit)+.103*sit+.215*run+.028*stepSize;
  float lean=reach*reachSide*clamp(abs(boardReach.x)-.226,0.,.37)*.33;
  float counter=(.115*beat*stepSize+.015*sway)*(1.-.58*alert)-.168*proximity;
  float brace=away*.137;
  bend-=.095*recoil;

  if(leg){
    // Distance-parametrized contact, followed by a cubic swing that has
    // the same ground-relative velocity at toe-off and heel strike.
    float u=fract(cycle*.1591549431+(side<0.? .5:0.));
    float stance=mix(.52,.309,run);
    float q=clamp((u-stance)/(1.-stance),0.,1.);
    float travel=mix(isHero?.244:.225,.368,run)*6.2831853;
    float sweep=q*q*(3.-2.*q)-q*(1.-q)*(1.-2.*q)*(1.-stance)/stance;
    float z=travel*(u<stance?.5*stance-u:stance*(sweep-.5))*stepSize;
    float clearance=sin(3.14159265*q);
    float toeRise=(1.-smoothstep(.0,.107,u))*.12;
    float pushOff=smoothstep(stance-.145,stance,u)*(1.-smoothstep(.04,.75,q));
    float heelRoll=(.31+.52*run)*pushOff-toeRise-.12*smoothstep(.72,1.,q);
    float tilt=stepSize*heelRoll;
    // Support envelope of the rounded toe, metatarsals and rear heel.
    // The sole pivots through all three without hovering at push-off.
    float rocker=sin(tilt);
    float lift=max(max(.105*rocker,.158*rocker-.011),-.075*rocker)-.093*(1.-cos(tilt));
    lift+=stepSize*clearance*mix(.089,.271,run)*(1.24-.69*q);
    float legIn=side*sign(boarding.z)>0.?feet.x:feet.y;
    float over=sin(legIn*3.14159265);
    lift+=over*(.34+.074*crossSill);
    // The height of the footwell above the shifted root varies by car.
    lift+=max(0.,abs(boarding.z)-1.)*legIn*crossSill/scaleY;
    z+=.082*crouch+.127*over+sit*(.39+.126*legIn);
    float angle=feet.z*legIn;
    vec2 hip=vec2(hips,0.);
    vec2 ankle=vec2(.093+lift,z);
    vec2 shaft=ankle-hip;
    float len=max(.001,length(shaft));
    vec2 front=vec2(shaft.y,-shaft.x)/len;
    float arc=sqrt(max(.00032,.386*.386-.25*len*len));
    vec2 knee=hip+.512*shaft+arc*front;
    // At rest retain the hand-shaped small bend of the knee.
    float action=clamp(stepSize+crouch*3.+sit+legIn*4.+over,0.,1.);
    knee=mix(vec2(.465,.023),knee,action);
    vec2 upper=hip+limbAxis(p.yz-vec2(.86,0.),knee-hip);
    vec2 lower=ankle+limbAxis(p.yz-vec2(.093,0.),ankle-knee);
    vec2 foot=ankle+poseHinge(p.yz-vec2(.093,0.),vec2(0.),tilt);
    vec2 driven=mix(lower,upper,smoothstep(.392,.535,h));
    driven=mix(foot,driven,smoothstep(.103,.195,h));
    p.yz=mix(p.yz,driven,action);
    p.x+=pelvisSide*smoothstep(.051,.87,h);
    p.x+=side*(.019*run*clearance+.074*over+.026*sit)*(1.-smoothstep(.57,.89,h));
    p.xz=poseHinge(p.xz,vec2(side*.086,0.),-angle);
    p.y=max(0.,p.y);
  }else{
    bool head=section==1.||section==2.||section==3.||section==5.||section==6.;
    float upper=(sleeve||head)?1.:smoothstep(.79,1.39,h);
    if(sleeve){
      float bag=section==4.?1.:0.;
      float raised=side<0.?castWeight:0.;
      float swing=(1.-.78*bag)*(1.-raised)*(1.-sit);
      float turn=side*(.925*beat+.24*pass);
      float elbow=stepSize*(.095+.87*run+.138*(1.-turn))*swing+.041*breath+.058;
      float shoulder=(stepSize*(turn*(.36+.48*run)+.092+.23*run)+.023*sway)*swing;
      float nearArm=step(0.,side*proximity);
      float lift=recoil*mix(.39,1.,nearArm)*(1.-.7*bag);
      elbow+=lift*.91;
      shoulder=shoulder*(1.-.79*lift)-.41*lift;
      float arm=1.-smoothstep(1.287,1.434,h);
      p.yz=poseHinge(p.yz,vec2(.844,.065),.086*turn*stepSize*(1.-smoothstep(.816,.889,h)));
      p.yz=poseHinge(p.yz,vec2(1.075,-.02),-elbow*(1.-smoothstep(1.004,1.162,h)));
      p.yz=poseHinge(p.yz,vec2(1.36,.005),arm*(shoulder-1.344*raised));
      float flare=side*arm*(.045+.073*run+.024*breath+.21*lift);
      p.xy=poseHinge(p.xy,vec2(side*.178,1.34),flare);
      p.y+=.032*lift;
      norm.yz=rot(arm*(shoulder-1.344*raised)-elbow*(1.-smoothstep(1.004,1.162,h)))*norm.yz;
      norm.xy=rot(flare)*norm.xy;
    }else if(!head){
      // Coat tails and the loose loops of the scarf have delayed sway.
      float hem=1.-smoothstep(.465,.91,h);
      float fold=clamp(pos.x*5.8,-1.,1.);
      // Coat volume follows the forward knee on the same side. Wrap the
      // placket continuously between both thighs while freeing the rear hem.
      // The seated lap remains under the independent boarding solver below.
      float free=stepSize*(1.-smoothstep(.0,.12,crouch+sit+crossSill));
      if(h<.864 && free>0.){
        float q=clamp(pos.x*7.8,-1.,1.);
        float lead=cos(cycle+.19*(1.-run));
        float front=smoothstep(-.06,.095,pos.z);
        float mixLeg=abs(lead)*.28+lead*q*.72;
        float extent=(1.-smoothstep(.535,.879,h))*free;
        float knee=.069+.135*run+(.30+.125*run)*max(0.,mixLeg);
        float trail=.056+(.101+.11*run)*max(0.,-mixLeg);
        p.z+=extent*mix(-trail,knee,front);
        float guard=recoil*free*front*(1.-smoothstep(.664,.884,h));
        p.z+=guard*(.083+.052*max(0.,mixLeg));
        p.y+=extent*front*(.014+.052*max(0.,mixLeg));
      }
      p.z+=weight*stepSize*sin(phase-.35)*smoothstep(.74,.91,h);
      p.x+=hem*.014*stepSize*pass;
      float legBend=.525*crouch+1.39*sit;
      float lift=sin(3.14159265*mix(feet.y,feet.x,.5+.5*fold*sign(boarding.z)));
      p.yz=poseHinge(p.yz,vec2(.855,0.),-hem*(legBend+.36*lift));
      // Fold the back of a long coat onto the cushion as the knees rise.
      p.y+=hem*clamp(-pos.z*5.,0.,1.)*sit*.173;
      p.xz=poseHinge(p.xz,vec2(0.),-hem*feet.z*.52);
      p.x+=hem*(.038*fold*lift+.018*fold*sit);
      p.z+=hem*run*.025*fold*pass;
      // Wrap Yukino's skirt around the leading thigh as she steps into
      // a high cabin. Interpolate across the lap instead of splitting
      // the front panel into two independently turning legs.
      if(isHero && h<.93 && abs(scaleY-.965)<.001 && (feet.x>0. || sit>0.)){
        float k=smoothstep(-.175,.175,pos.x*sign(boarding.z));
        float s=mix(feet.y,feet.x,k);
        float over=mix(sin(3.14159265*feet.y),sin(3.14159265*feet.x),k);
        float floorOffset=max(0.,abs(boarding.z)-1.)*s*crossSill/scaleY;
        vec2 shaft=vec2(.093+over*(.34+.074*crossSill)+floorOffset-hips,
                        .082*crouch+.127*over+sit*(.39+.126*s));
        vec2 front=normalize(vec2(shaft.y,-shaft.x));
        vec2 thigh=.512*shaft+front*sqrt(max(.00032,.149-.25*dot(shaft,shaft)));
        float u=clamp((.86-h)/.391,0.,1.18);
        float fade=smoothstep(.0,.12,max(feet.x,sit))*(1.-smoothstep(.79,.93,h));
        vec2 across=normalize(vec2(thigh.y,-thigh.x));
        vec2 lap=vec2(.86,0.)+thigh*u+across*pos.z;
        lap.y+=.055*smoothstep(.63,1.06,u);
        lap.x+=.086*max(0.,-pos.z*5.)*u*sit;
        vec3 cloth=vec3(pos.x*(1.+.085*over),lap);
        cloth.xz=poseHinge(cloth.xz,vec2(.086*fold,0.),-feet.z*s);
        p=mix(p,cloth,fade);
      }
      p.z+=.0048*breath*smoothstep(1.,1.25,h);
    }
    if(head){
      // A glance held for part of a breathing cycle, then a short return.
      float glance=sin(.863*t+fidget)+.31*sin(1.58*t+fidget*1.73);
      float turn=smoothstep(.48,1.15,abs(glance))*sign(glance);
      float yaw=turn*(isHero?.164:.36)*(1.-.63*stepSize)-.6*counter;
      // Eye saccades lead the torso. Limit the neck twist to 47 degrees.
      yaw=mix(yaw,.82*sign(proximity),smoothstep(.01,.93,alert));
      if(section==2.){
        float lag=clamp((1.65-h)*5.,0.,1.);
        p.x+=lag*(.006*breath+.017*stepSize*sin(cycle-.57));
        p.z-=lag*stepSize*(.01+.019*run+.011*cos(cycle*2.-.45));
      }
      if(section==3.||section==5.){
        // The eyes acquire a new focus just before the head turns.
        if(section==5.){
          float glanceLead=sin(.863*t+fidget+.165)+.31*sin(1.58*t+fidget*1.73+.275);
          p.x+=.00119*clamp(1.61*glanceLead-.84*turn,-1.,1.)+.00027*sin(3.42*t+fidget);
          p.x+=.0012*proximity;
          p.y+=.00016*sin(2.83*t+fidget)-.0005*alert;
        }
        float blink=fract(t*.247+fidget+.059*sin(.93*t));
        float closed=smoothstep(.622,.646,blink)*(1.-smoothstep(.649,.683,blink));
        // Lid and iris converge along a slightly lowered line.
        p.y-=closed*(.1*weight+.0018);
        p.z-=closed*.0016;
      }
      p.xz=poseHinge(p.xz,vec2(0.,.032),-yaw);
      float nod=.026*sway+.018*stepSize*cos(2.*cycle-.39)-bend*(.59-.58*boarding.x)+.097*recoil;
      p.yz=poseHinge(p.yz,vec2(1.474,.036),nod);
      norm.xz=rot(-yaw)*norm.xz;
      norm.yz=rot(nod)*norm.yz;
    }
    p.xz=poseHinge(p.xz,vec2(0.),upper*(counter-twist));
    p.yz=poseHinge(p.yz,vec2(.94,.008),bend*upper);
    p.xy=poseHinge(p.xy,vec2(0.,.97),brace*upper);
    norm.xz=rot(upper*(counter-twist))*norm.xz;
    norm.yz=rot(bend*upper)*norm.yz;
    norm.xy=rot(brace*upper)*norm.xy;
    p.x+=pelvisSide+lean*upper;
    p.y+=hips-.86+upper*(.0048*breath+.043*side*stepSize*pass*run);
    if(sleeve && isHero){
      float want=reachSide==side?reach:0.;
      float drive=sit*(1.-want);
      float blend=clamp(want+drive,0.,1.);
      if(blend>.0001){
        // Solve in local 3D, using the door latch, then steering rim,
        // as the palm target. The elbow pole is outboard and down.
        vec3 rim=vec3(side*.169,.814,.449);
        vec3 goal=mix(rim,boardReach.xyz,want/blend);
        goal.y/=scaleY;
        vec3 root=vec3(side*.183,1.36,.008);
        root.xz=poseHinge(root.xz,vec2(0.),counter-twist);
        root.yz=poseHinge(root.yz,vec2(.94,.008),bend);
        root+=vec3(pelvisSide+lean,hips-.86,0.);
        vec3 ray=goal-root;
        float len=length(ray);
        vec3 axis=ray/max(.0001,len);
        vec3 pole=vec3(side*.57,-1.,-.44);
        pole=normalize(pole-axis*dot(axis,pole)+vec3(.00002));
        vec3 elbow=root+.495*ray+pole*sqrt(max(.001,.317*.317-.25*len*len));
        vec3 source=vec3(pos.x,h,pos.z);
        vec3 palm=vec3(side*.26,.81,side>0.?.144:.101);
        vec3 high=rigReach(source-vec3(side*.185,1.36,0.),elbow-root)+root;
        vec3 low=rigReach(source-palm,goal-elbow)+goal;
        // The two sleeves share a flexible rounded elbow section.
        vec3 offset=source-vec3(side*.245,1.075,-.015);
        vec3 joint=elbow+rigReach(offset,goal-root);
        vec3 solution=mix(mix(low,joint,smoothstep(.828,1.063,h)),high,smoothstep(1.074,1.343,h));
        p=mix(p,solution,blend*(1.-smoothstep(1.313,1.414,h)));
      }
    }
  }
  p.y*=scaleY;
  return p;
}

vec3 animateHuman(vec3 pos,vec3 uvk,float phase,float pace,float castWeight,float t,bool isHero,float variant){
  vec3 auxiliary=vec3(0.,1.,0.);
  return animateHuman(pos,uvk,phase,pace,castWeight,t,isHero,variant,auxiliary);
}
vec3 tumble(vec3 pos, vec3 uvk, float phase, float strength) {
  if(strength<=0. || uvk.z!=4.)return pos;
  float w=clamp(strength,0.,1.);
  float tick=max(phase,0.);
  float lift=smoothstep(.015,.215,tick);
  float tuck=smoothstep(.11,.4,tick)*(1.-smoothstep(.5,.94,tick));
  float loose=sin(tick*7.4)*exp(-1.85*tick);
  float bind=abs(uvk.y);
  vec3 p=pos;
  float h=pos.y;

  // Flex distal joints before their parents, preserving bone lengths.
  if(bind>0.0000005 && bind<0.000002) {
    float side=sign(uvk.y);
    float reach=side*loose;
    float coat=1.-smoothstep(1.25,1.42,h);
    float flex=w*coat;
    float brace=1.-smoothstep(1.015,1.155,h);
    float elbow=.29+.61*lift+.33*tuck+.25*reach+.12*side;
    p.yz=poseHinge(p.yz,vec2(.855,.09),-.19*flex*loose*(1.-smoothstep(.81,.904,h)));
    p.yz=poseHinge(p.yz,vec2(1.075,-.015),-elbow*brace*flex);
    p.yz=poseHinge(p.yz,vec2(1.365,.012),(.42-.29*lift-.4*reach)*flex);
    p.xy=poseHinge(p.xy,vec2(.182*side,1.358),side*(.18+.72*lift+.23*reach-.39*tuck)*flex);
  }else if(bind>=0.000002){
    float side=sign(uvk.y);
    float hip=w*(1.-smoothstep(.739,.93,h));
    float beat=side*loose;
    float knee=.21+.55*lift+.77*tuck-.35*beat;
    float thigh=.16+.38*lift+.48*tuck+.42*beat;
    p.yz=poseHinge(p.yz,vec2(.095,-.006),(.13+.16*beat)*hip*(1.-smoothstep(.082,.168,h)));
    p.yz=poseHinge(p.yz,vec2(.466,.023),knee*hip*(1.-smoothstep(.399,.542,h)));
    p.yz=poseHinge(p.yz,vec2(.858,-.021),-thigh*hip);
    p.xy=poseHinge(p.xy,vec2(.089*side,.85),(.048+.13*lift+.11*beat)*side*hip);
    // Preserve contact as the ankle rolls over the toe at takeoff.
    p.y=max(0.,p.y+.022*hip*(1.-lift)*(1.-smoothstep(.115,.42,h)));
  }else if(h<.91){
    // Skirt and coat hems follow both thighs continuously across the seam.
    float fall=w*(1.-smoothstep(.515,.905,h));
    float bias=clamp(pos.x*5.,-1.,1.);
    p.yz=poseHinge(p.yz,vec2(.859,-.018),-fall*(.14+.32*lift+.48*tuck+.36*bias*loose));
    p.x+=fall*pos.x*.16*lift;
    p.z+=fall*loose*.025;
  }

  // The chest folds toward the knees. The head follows with a slight lag.
  float nod=smoothstep(1.427,1.56,h)*(.057+.16*tuck+.098*sin(tick*6.-.6)*exp(-1.8*tick));
  p.yz=poseHinge(p.yz,vec2(1.451,.036),w*nod);
  float spine=smoothstep(.864,1.204,h);
  if(bind>.0000005&&bind<.000002)spine=1.;
  p.yz=poseHinge(p.yz,vec2(.989,0.),w*spine*(.08+.245*tuck-.086*loose));
  return p;
}
`;
