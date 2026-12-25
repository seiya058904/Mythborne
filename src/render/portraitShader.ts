/** Shared by the stage, card shader and the small portraits in the UI.
 * Work in the native 192 × 224 art plane. The gilded rail and the shadow
 * pass do not inherit a joint transform. */
export const PORTRAIT_GLSL = `
// head / breath / two joints / secondary travel / lamp / tint / brace /
// two eyes / apertures & charge / eyelid colour & effort
uniform vec4 u_pose[12];

float influence(vec2 p,vec4 joint) {
  vec2 v=(p-joint.xy)/joint.zw;
  return 1.-smoothstep(.015,1.13,dot(v,v));
}

vec2 posePoint(vec2 p) {
  vec4 head=u_pose[0],breath=u_pose[1];
  vec2 q=p-head.xy;
  vec2 skull=q/vec2(head.z*1.31,head.z*1.58);
  float neck=smoothstep(.36,1.51,dot(skull,skull));
  vec2 face=breath.xy+vec2(q.y-head.z*.73,-q.x)*breath.z;

  // Pin at the belt, expand the upper ribcage, let cloth settle later.
  float chest=1.-smoothstep(26.,108.,abs(p.y-144.));
  vec2 torso=vec2(.017*(p.x-96.),-1.58)*chest*breath.w;
  vec2 travel=mix(face,torso,neck);
  float fringe=smoothstep(.14,.68,dot(skull,skull));
  travel+=fringe*(u_pose[4].xy*influence(p,u_pose[2])+u_pose[4].zw*influence(p,u_pose[3]));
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
  float top=-.26*aperture*arc-1.;
  float depth=aperture*(.43+.57*arc);
  float k=clamp(u_pose[0].w,0.,1.);
  float curl=mix(top,depth-.72,k);
  float cover=smoothstep(top-1.,top+.69,y)*(1.-smoothstep(curl+.3,curl+1.62,y));
  float lash=(1.-smoothstep(.54,1.52,abs(y-curl)))*(.35+.65*sqrt(arc));
  vec3 skin=u_pose[11].rgb*(.77+.23*arc);
  vec3 stroke=mix(skin,vec3(.078,.033,.105),lash);
  return mix(ink,stroke,cover*smoothstep(.0,.23,k));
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
  vec4 mat=texture(u_maskTex,uv);
  vec3 ink=texture(u_atlasTex,uv).rgb;
  fragColor=vec4(liveInk(ink,p,mat),1.);
}
`;
