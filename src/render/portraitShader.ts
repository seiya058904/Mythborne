/** Shared by the stage, card shader and the small portraits in the UI.
 * Work in the native 192 × 224 art plane. The gilded rail and the shadow
 * pass do not inherit a joint transform. */
export const PORTRAIT_GLSL = `
// head / breath / two joints / secondary travel / lamp / tint / brace /
// two eyes / apertures & charge / eyelid colour & effort / trailing
// motion / focus, brow and cheek / independent second head
#ifndef u_pose
uniform vec4 u_pose[15];
#endif

float influence(vec2 p,vec4 joint) {
  vec2 v=(p-joint.xy)/joint.zw;
  return 1.-smoothstep(.015,1.13,dot(v,v));
}

vec2 expression(vec2 p,vec4 lid,float depth) {
  if(depth<=0.||p.x<lid.x-5.||p.x>lid.z+5.) return vec2(0.);
  vec2 axis=lid.zw-lid.xy;
  float x=(p.x-lid.x)/axis.x;
  float y=p.y-lid.y-x*axis.y;
  float border=1.-smoothstep(.34,.78,abs(x-.5));
  float socket=(1.-smoothstep(.2,.57,abs(x-.5)))*
               (1.-smoothstep(.08,.75,abs(y/depth-.45)));
  float brow=(1.-smoothstep(1.,7.,abs(y+5.)))*border;
  float cheek=(1.-smoothstep(1.,7.,abs(y-depth-5.)))*border;
  vec4 focus=u_pose[13];
  return focus.xy*socket+vec2(0.,focus.z*brow-focus.w*cheek);
}

vec2 posePoint(vec2 p) {
  vec4 head=u_pose[0],breath=u_pose[1];
  vec2 q=p-head.xy;
  vec2 skull=q/vec2(head.z*1.31,head.z*1.58);
  float neck=smoothstep(.36,1.51,dot(skull,skull));
  vec2 face=breath.xy+vec2(q.y-head.z*.73,-q.x)*breath.z;

  // Pin at the belt, expand the upper ribcage, let cloth settle later.
  float chest=1.-smoothstep(26.,108.,abs(p.y-144.));
  vec2 torso=vec2(.019*(p.x-96.),-1.86)*chest*breath.w;
  vec2 travel=mix(face,torso,neck);
  float fringe=smoothstep(.14,.68,dot(skull,skull));
  vec4 local=(p.xyxy-u_pose[2].xyxy)/u_pose[2].zwzw;
  local.zw=(p-u_pose[3].xy)/u_pose[3].zw;
  vec2 delay=vec2(dot(local.xy,vec2(sign(96.-u_pose[2].x)*.62,-.57)),
                  dot(local.zw,vec2(sign(96.-u_pose[3].x)*.45,-.85)));
  vec4 drag=u_pose[4]+u_pose[12]*delay.xxyy;
  travel+=fringe*(drag.xy*influence(p,u_pose[2])+drag.zw*influence(p,u_pose[3]));
  vec4 other=u_pose[14];
  if(other.x>0.) {
    vec2 offset=p-other.xy;
    vec2 axis=offset/vec2(49.,63.);
    float partner=1.-smoothstep(.44,1.22,dot(axis,axis));
    vec2 turn=vec2(offset.y-22.,-offset.x)*(.014*other.z);
    travel=mix(travel,other.zw+turn,partner);
  }
  vec4 brace=u_pose[7];
  if(brace.z>0.) {
    vec2 a=p-brace.xy,b=brace.zw-brace.xy;
    vec2 v=a-b*clamp(dot(a,b)/dot(b,b),0.,1.);
    // A single transform along the shaft. Never flex the weapon where
    // it crosses a rising shoulder or a moving lock of hair.
    float free=smoothstep(121.,1369.,dot(v,v));
    if(u_pose[10].z==2.) {
      // Keep both halves of Hou Yi's taut string with the arrow.
      float stringX=62.+abs(p.y-129.)*(p.y<129.?.51:.55);
      free*=smoothstep(1.7,9.,abs(p.x-stringX));
    }
    travel=mix(vec2(.17,-.52)*breath.w,travel,free);
  }
  vec2 localFace=p-travel;
  if(u_pose[10].x>0.&&abs(localFace.y-head.y)<29.) {
    travel+=expression(localFace,u_pose[8],u_pose[10].x);
    travel+=expression(localFace,u_pose[9],u_pose[10].y);
  }
  vec2 rim=min(p,vec2(192.,224.)-p);
  travel*=smoothstep(vec2(0.),vec2(11.,15.),rim);
  return clamp(p-travel,vec2(.5),vec2(191.5,223.5));
}

// Integrate across only the fraction of a pixel that straddles a texel.
// A moving strand stays sharp at 4x, without a full source-pixel pop.
vec2 inkSample(vec2 p,vec2 span) {
  vec2 w=clamp(span,vec2(.28),vec2(1.));
  vec2 q=fract(p)-.5;
  return floor(p)+.5+sign(q)*max(abs(q)-.5+.5*w,vec2(0.))/w;
}

vec3 eyelid(vec3 ink,vec2 p,vec4 lid,float aperture) {
  if(aperture<=0. || p.x<lid.x || p.x>lid.z) return ink;
  float f=(p.x-lid.x)/(lid.z-lid.x);
  float arc=4.*f*(1.-f);
  float y=p.y-mix(lid.y,lid.w,f);
  float top=-.25*aperture*arc-.78;
  float bottom=aperture*(.43+.57*arc)+.52;
  float k=clamp(u_pose[0].w,0.,1.);
  // The top lid travels most of the way. The lower one rises a beat
  // later to meet it on a shallow curved line, never across the brow.
  float meet=mix(top,bottom,.734);
  float upper=mix(top,meet,k);
  float lower=mix(bottom,meet,k*k);
  float skinBand=smoothstep(top-1.,top+.42,y)*(1.-smoothstep(bottom,bottom+1.18,y));
  float cover=max(1.-smoothstep(upper+.08,upper+.99,y),
                  smoothstep(lower-.71,lower+.18,y));
  float lash=(1.-smoothstep(.43,1.31,abs(y-upper)))*(.33+.67*sqrt(max(0.,arc)));
  vec3 skin=u_pose[11].rgb*(.78+.18*arc+.09*smoothstep(upper,upper+1.,y));
  vec3 stroke=mix(skin,vec3(.074,.031,.093),lash);
  float taper=smoothstep(.0,.085,min(f,1.-f));
  return mix(ink,stroke,skinBand*max(cover,lash)*smoothstep(.0,.21,k)*taper);
}

// Two original portraits have scattered foil in the cheek pigment.
// Classify the sampled texel, including after card parallax and before
// a cutout blends its neighbours. Keep depth and the nearby jade intact.
vec4 portraitMaterial(vec4 mat,vec2 cell) {
  if(u_pose[10].z==11. && mat.b>.12 && mat.g<.21) {
    vec2 cheek=cell-u_pose[0].xy-vec2(0.,9.);
    if(dot(cheek,cheek)<1156.)mat.rgb=vec3(0.);
  }
  return mat;
}

vec3 liveInk(vec3 ink,vec2 p,vec4 mat) {
  if(u_pose[0].w>.001 && abs(p.y-u_pose[0].y)<29.) {
    ink=eyelid(ink,p,u_pose[8],u_pose[10].x);
    ink=eyelid(ink,p,u_pose[9],u_pose[10].y);
  }
  vec4 lamp=u_pose[5],dye=u_pose[6];
  vec2 delta=(p-lamp.xy)/lamp.z;
  float range=dot(delta,delta);
  float gleam=max(0.,1.-range);
  float sweep=max(0.,1.-abs(dot(delta,vec2(.79,.41))-dye.w)*8.);
  float value=max(max(ink.r,ink.g),ink.b);
  // The local key follows the stone, lotus, eye or blade. A broad low
  // reflection touches adjacent surfaces before a smaller glint travels.
  float energy=max(0.,lamp.w);
  float key=gleam*(.16+.53*energy)*(.22+mat.b+value*.67+sweep*sweep*.94);
  float rim=mat.r*.24*max(0.,1.-abs(dot(p,vec2(.008,-.006))-dye.w)*4.);
  ink+=(1.-ink)*dye.rgb*(key+rim);
  // After the crown charges, lightning takes the two crossed conductors.
  float accent=u_pose[10].z;
  if(abs(accent)==1. && p.y>112.) {
    float thunder=accent;
    vec2 q=p-vec2(96.,thunder>0.?197.:232.);
    float run=abs(q.x);
    float dart=abs(run-(dye.w+1.15)*38.);
    float n=floor(p.x*.23);
    float kink=fract(n*.317+floor(u_pose[10].w*3.)*.472)*6.-3.;
    float line=q.y+(thunder>0.?.67:1.17)*run+17.+kink;
    float shine=max(0.,1.-dart/41.)*smoothstep(113.,138.,p.y);
    float arc=max(0.,1.-abs(line)/2.15);
    vec3 bolt=thunder>0.?vec3(.35,.83,1.):vec3(.78,.37,1.);
    ink+=(1.-ink)*shine*(bolt*(max(0.,1.-abs(line)/11.)*.71+arc)+vec3(arc*.64));
  } else if(accent==2. && p.x>57.) {
    // The highlight runs from the fingers to the arrowhead, then fades.
    float x=p.x-62.;
    float offset=abs(p.y-128.+x*.163);
    float spark=max(0.,1.-abs(x-(64.+dye.w*72.))/25.);
    float trail=max(0.,1.-offset/6.)*spark*spark*smoothstep(-5.,4.,x);
    ink+=(1.-ink)*vec3(1.,.79,.4)*trail*(.85+.76*u_pose[11].w);
  } else if(accent==3. && p.y>92.) {
    // Carry a pulse up the molten inlay without flashing the black plate.
    float hot=smoothstep(.21,.64,ink.r-ink.b)*smoothstep(.65,.93,ink.r);
    float crest=max(0.,1.-abs(p.x-.42*p.y-(24.+dye.w*120.))/29.);
    float plate=smoothstep(92.,108.,p.y)*smoothstep(63.,100.,p.x);
    ink+=(1.-ink)*vec3(1.,.59,.14)*hot*plate*crest*crest;
  } else if(accent==4.) {
    // The crown answers the crystal in the palm half a beat later.
    vec2 gem=(p-vec2(104.,26.))/vec2(13.,18.);
    float crown=max(0.,1.-dot(gem,gem))*(.44+.32*u_pose[10].w);
    float seam=gleam*max(0.,1.-abs(delta.x)*10.)*energy;
    ink+=(1.-ink)*vec3(.91,.52,1.)*(crown+.61*seam);
  } else if(accent==5. && range<1.) {
    // Stone facets pass a narrow caustic from one hue to the next.
    vec3 spectrum=.63+.35*cos(vec3(.0,2.1,4.2)+delta.x*3.6+u_pose[10].w*2.4);
    float polish=smoothstep(.32,.88,value)*sweep*sweep*gleam;
    ink+=(1.-ink)*spectrum*polish*.83;
  } else if(accent==6.) {
    // Third eye: keep the beam within the painted notch.
    float slit=max(0.,1.-dot(delta*vec2(5.,2.25),delta*vec2(5.,2.25)));
    ink+=(1.-ink)*dye.rgb*slit*min(1.,.18+energy*energy+u_pose[11].w);
  } else if(accent==7. && p.y<104.) {
    float rank=abs(p.x-96.);
    float edge=smoothstep(.131,.39,ink.b-ink.g)*smoothstep(30.,62.,rank);
    float wave=max(0.,1.-abs(p.y-41.+dye.w*97.-.36*rank)/38.);
    ink+=(1.-ink)*vec3(.78,.58,1.)*edge*wave;
  } else if(accent==8. && p.y<84.) {
    vec2 stone=(p-vec2(92.,24.))/vec2(27.,44.);
    ink+=(1.-ink)*vec3(.76,.22,1.)*max(0.,1.-dot(stone,stone))*
         smoothstep(.07,.37,ink.b-ink.g)*energy;
  } else if(accent==9. && range<1.7) {
    float petal=max(0.,1.-abs(delta.y+.34*abs(delta.x)-u_pose[10].w*.78));
    ink+=(1.-ink)*vec3(1.,.48,.43)*petal*petal*smoothstep(.20,.73,ink.r-ink.g)*gleam;
  } else if(accent==10.) {
    float hot=smoothstep(.22,.59,abs(ink.r-ink.b))*smoothstep(.36,.81,value);
    ink+=(1.-ink)*dye.rgb*hot*energy*max(0.,1.-range*.43)*.44;
  }
  vec4 sockets=u_pose[14];
  if(sockets.x<0.&&sockets.w>0.) {
    float dx=abs(p.x+sockets.x)-sockets.z;
    float dy=p.y-sockets.y+dx*.55;
    float gate=smoothstep(.0,.21,sockets.w)*(1.-smoothstep(10.,18.,abs(dx)));
    float radius=12.-11.4*sockets.w;
    float edge=smoothstep(radius,radius+1.2,abs(dy))*(1.-smoothstep(10.,14.,abs(dy)));
    ink*=1.-.84*gate*edge;
  }
  return ink;
}
`;

export const CAMEO_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_atlasTex;
uniform sampler2D u_maskTex;
uniform vec2 u_corner;
out vec4 fragColor;

${PORTRAIT_GLSL}
void main(){
  vec2 p=posePoint(vec2(v_uv.x,1.-v_uv.y)*vec2(192.,224.));
  vec2 uv=(u_corner+p)/vec2(textureSize(u_atlasTex,0));
  vec4 mat=portraitMaterial(texture(u_maskTex,uv),floor(p));
  vec3 ink=texture(u_atlasTex,uv).rgb;
  fragColor=vec4(liveInk(ink,p,mat),1.);
}
`;
