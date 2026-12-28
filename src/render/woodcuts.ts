/** Small woodblock shapes for the action's negative space. seed is normalized
 * travel, pW selects the cut. Keep the dark ink in the normal alpha pass. */
export const WOODCUTS = `
  } else if (mode < 50.5) {
    // Mineral pigment in concentric strata. The negative disc can eclipse
    // the moon from either side, or fracture into two moving hemispheres.
    vec2 z=floor(q*77.)/77.;
    float seam=z.x+.32*z.y+.022*sin(z.y*39.)+.012*sin(z.y*83.);
    float split=pW<.5?seed*.18:0.;
    if(abs(seam)<split)discard;
    z.x-=sign(seam)*split;
    float d=length(z);
    if(d>.81)discard;
    float chalk=hash1(dot(floor(z*67.),vec2(17.,91.)));
    float band=floor(8.*(d+.035*sin(z.y*21.+sin(z.x*6.))+.03*chalk))/8.;
    vec3 gold=vec3(1.,.77,.32);
    vec3 dark=vec3(.055,.025,.107);
    vec3 ivory=vec3(1.,.977,.76);
    rgb=mix(ivory,rgb,.31+band*.75);
    if(pW>.5 && length(z-vec2(.85*(1.-seed),-.08))<.71)
      rgb=mix(dark,rgb,.14*band);
    if(pW>1.5)rgb=mix(dark,rgb,.21*band);
    if(d>.741 || abs(seam)<split+.023 && split>0.)rgb=ivory;
    if(d>.78)rgb=gold;
    if(d>.8)rgb=dark;
    a=v_color.a;
  } else if (mode < 51.5) {
    // Folded lotus petal or pennon. Lateral ribs converge at the crown.
    vec2 z=floor(q*55.)/55.;
    float h=(z.y+1.)*.5;
    float rib=z.x-.29*sin(h*3.14159)*pW;
    float w=pow(max(0.,4.*h*(1.-h)),1.17)*(.48+.39*h);
    if(abs(rib)>w)discard;
    float flute=abs(rib)/max(.001,w);
    float vein=fract(flute*5.+h*.92);
    vec3 paper=mix(vec3(1.,.938,.65),rgb,smoothstep(.03,.56,h));
    rgb=mix(paper,vec3(.14,.021,.098),.62*step(.0,rib)*h+.21*flute);
    if(vein<.073 || flute<.044)rgb+=.19;
    if(flute>.87)rgb=mix(paper,vec3(1.,.856,.42),.83);
    if(flute>.968)rgb=vec3(.13,.047,.061);
    a=v_color.a;
  } else if (mode < 52.5) {
    // Staggered alternating chain links.
    vec2 uv=vec2(q.x*pW+seed,q.y);
    float x=fract(uv.x)-.5;
    float edgeOn=mod(floor(uv.x),2.);
    vec2 link=vec2(max(0.,abs(x)-.22)*3.8,uv.y*mix(1.28,3.9,edgeOn));
    float d=length(link);
    if(d>1.||d<.52 && abs(x)<.405)discard;
    rgb=mix(vec3(.059,.034,.089),rgb,step(.72,d)*.63+.12);
    if(d>.82&&q.y<0.)rgb=mix(rgb,vec3(.98,.9,1.),.79);
    a=v_color.a;
  } else if (mode < 53.5) {
    // Lacquered blade with a stepped shoulder, spine and two bevels.
    float h=q.y*.5+.5;
    float x=abs(q.x);
    float w=min(.51,h*3.)+step(.76,h)*.27-step(.81,h)*.61;
    if(x>w)discard;
    if(h>.76)rgb=h<.81?vec3(1.,.76,.29):vec3(.19,.06,.1);
    else {
      rgb=mix(rgb,vec3(.09,.028,.15),q.x<0.?.72:.23);
      if(x<.045||x>w-.108)rgb=vec3(1.,.97,.77);
      if(x>w-.038)rgb=vec3(.14,.046,.122);
    }
    a=v_color.a;
  } else if (mode < 54.5) {
    // Paper-cut cloud, three scallops on a long horizontal foot.
    vec2 z=floor(q*vec2(110.,24.))/vec2(110.,24.);
    float stream=abs(z.y-.36)*5.+z.x*z.x;
    float d=min(length((z-vec2(.21,.21))*vec2(5.,2.1)),
      min(length((z-vec2(-.098,.043))*vec2(4.,1.25)),
      length((z-vec2(-.34,.17))*vec2(7.,2.7))));
    if(d>1.&&stream>1.)discard;
    rgb=mix(rgb,vec3(.032,.057,.129),.51+.34*z.y);
    if(d>.882&&z.y<.28||stream<.22)rgb=vec3(1.,.861,.52);
    a=v_color.a;
  } else if (mode < 55.5) {
    // Chipped basalt spear with a sunlit edge.
    float y=q.y*.5+.5;
    float x=q.x+.27*(1.-y)*pW;
    float slope=.68*y+.043*hash1(floor(y*17.));
    if(abs(x)>slope)discard;
    rgb=mix(vec3(.055,.025,.078),rgb,step(.07,x)*.29+.08);
    if(x>slope-.071||abs(x-.17*y)<.017)rgb=mix(v_color.rgb,vec3(1.,.89,.63),.6);
    a=v_color.a*(1.-smoothstep(.75,1.,y));
  } else if (mode < 56.5) {
    // The eight trigrams, ordered in binary. Lines read inside out.
    if(r>.93||r<.628)discard;
    float lane=theta*1.27323954+4.5;
    float bar=(r-.628)*10.;
    if(fract(bar)>.66 || abs(fract(lane)-.5)>.338)discard;
    if(abs(fract(lane)-.5)<.06 && mod(floor(floor(lane)/exp2(floor(bar))),2.)<1.)discard;
    rgb=mix(rgb,vec3(1.,.94,.67),.54);
    a=v_color.a;
  } else if (mode<57.5) {
    // Roll the coordinate field around a moving break. Three separate
    // bands under the foam curl back towards the hollow of the wave.
    vec2 z=floor(q*vec2(106.,58.))/vec2(106.,58.);
    z.x*=pW;
    vec2 core=vec2(-.27+seed*.41,-.12);
    vec2 uv=(z-core)*vec2(1.93,1.);
    float dist=length(uv);
    float turn=4.96*pow(1.-smoothstep(.0,.96,dist),1.28);
    float c=cos(turn),s=sin(turn);
    vec2 v=mat2(c,-s,s,c)*uv;
    float h=v.y+.16*sin(3.2*v.x-seed*3.)+.07*cos(v.x*6.);
    float froth=.036*sin(uv.x*53.)+.043*cos(uv.y*62.+uv.x*21.);
    float edge=h-froth;
    if(edge<0.)discard;
    float line=fract(h*4.1+.084*sin(v.x*20.));
    vec3 deep=vec3(.026,.055,.164);
    rgb=mix(deep,rgb,.29+.42*step(.53,line)+.14*step(.76,line));
    if(edge<.116 || line>.935)rgb=vec3(.812,1.,.93);
    if(edge<.043)rgb=vec3(1.,.977,.793);
    a=v_color.a*(1.-smoothstep(.21,1.,h))*(1.-smoothstep(.74,1.,abs(z.x)));
  } else if (mode < 58.5) {
    // Tiered eaves. Gold roof tiles curl up at the tips, with lit windows
    // and brass chimes under the corners. The dark core joins the floors.
    vec2 z=floor(q*vec2(86.,28.))/vec2(86.,28.);
    float x=abs(z.x);
    float roof=z.y+.8-1.69*x+1.37*x*x;
    float tile=fract(z.x*27.);
    vec3 ink=vec3(.102,.026,.069);
    vec3 edge=vec3(1.,.926,.619);
    if(roof>=0. && roof<.44){
      rgb=mix(ink,rgb,.32+.57*tile);
      if(roof>.31 || roof<.06)rgb=edge;
    }else if(x<.58 && roof>=.44){
      bool lit=fract(x*8.)>.33 && z.y>.12 && z.y<.83;
      rgb=lit?mix(edge,rgb,z.y):ink;
      if(x>.51||z.y>.86)rgb*=vec3(3.,1.7,.7);
    }else if(abs(x-.93)<.023&&roof>.42&&roof<.87)rgb=edge;
    else discard;
    a=v_color.a;
  } else if (mode < 59.5) {
    // Forged dao. The grip is at 10% and the tip at 93/96, exactly as
    // in meleePose. A molten seam follows the turn of the cutting edge.
    vec2 z=floor(q*vec2(80.,24.))/vec2(80.,24.);
    float x=z.x;
    float y=z.y;
    vec3 iron=vec3(.094,.027,.09);
    vec3 brass=vec3(1.,.62,.16);
    if(x<-.55) {
      if(abs(y)>.69 || abs(x+.62)>.071 && abs(y)>.19) discard;
      rgb=abs(x+.62)<.071?brass:mix(iron,brass,step(.7,fract(x*17.)));
      if(abs(y)>.5 || x<-.945)rgb=brass;
      if(abs(y)<.09)rgb=mix(rgb,vec3(1.,.98,.69),.57);
    } else {
      float u=(x+.55)/1.488;
      float spine=-.33+.33*pow(u,3.);
      float edge=.34+.36*u-.70*pow(u,6.);
      if(x>.938 || y<spine || y>edge)discard;
      float d=(y-spine)/max(edge-spine,.01);
      float fault=abs(fract(x*2.74+.23*abs(y)+.32*y)-.5);
      rgb=mix(iron,vec3(.39,.046,.059),d);
      if(d>.59 || fault<.028 || y-spine<.042)rgb=vec3(1.,.117,.025);
      if(d>.78 || fault<.012)rgb=brass;
      if(edge-y<.067 || x>.878)rgb=vec3(1.,1.,.81);
    }
    a=v_color.a;
  } else if (mode < 60.5) {
    // A black, faceted crystal with a slit of starlight.
    vec2 z=floor(q*vec2(26.,44.))/vec2(26.,44.);
    float d=abs(z.x)+abs(z.y);
    if(d>.98)discard;
    vec3 core=vec3(.036,.004,.092);
    vec3 rim=vec3(.926,.179,1.);
    rgb=mix(core,rim,(z.x*z.y<0.?.29:.061)+.09*floor(4.*d));
    if(d>.73)rgb=mix(rgb,rim,.73);
    if(d>.88 || abs(z.x)<.046 || abs(z.y)<.032 && abs(z.x)<.46)
      rgb=vec3(1.,.78,1.);
    a=v_color.a;
  } else if (mode < 61.5) {
    // A short broken reflection in paving stones. Lightning branches on
    // fixed seams, never on wall time, including during hit stop.
    vec2 z=floor(q*vec2(96.,31.))/vec2(96.,31.);
    float row=hash1(floor(z.y*22.)+17.);
    float reach=.27+.69*(1.-pow(1.-seed,4.));
    float d=length(z);
    float wake=abs(d-reach);
    float strip=abs(z.x+.065*(row-.5))*(4.+row*6.);
    float light=max(0.,1.-strip)*max(0.,1.-abs(z.y)*1.08);
    float wave=(1.-smoothstep(.005,.038,wake))*(.26+.4*row);
    float flash=max(0.,1.-length(z*vec2(1.65,4.3)));
    if(pW>.5 && d<reach+.09) {
      float spoke=theta*3.+.21;
      float zig=abs(fract(d*6.+floor(spoke/3.14159)*.27)-.5);
      float branch=abs(sin(spoke+d*1.26+zig*.91))*d;
      wave=max(wave,1.-smoothstep(.018,.063,branch));
    }
    a=v_color.a*min(1.,wave+light+flash);
    rgb=mix(rgb,vec3(1.,.98,.83),max(flash,wave*.6));
  } else if(mode<62.5) {
    // Each piece is cut from the rim of the same shell. Open the joints
    // first, then tumble away from the number and fall under gravity.
    bool broken=pW>.5;
    float t=broken?seed:0.;
    vec2 z=q-vec2(0.,t*(.42*t-.23));
    float wedge=floor(atan(z.y,z.x+.00001)*1.90986+.5);
    float spin=wedge*.523599;
    float speed=hash1(wedge+20.);
    float outwards=t*(1.75-t)*(.31+.23*speed);
    vec2 tile=vec2(dot(z,vec2(cos(spin),sin(spin))),dot(z,vec2(-sin(spin),cos(spin))));
    tile.x-=outwards+(broken?.46:0.);
    float tilt=t*(speed-.5)*4.;
    tile=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*tile;
    if(broken)tile.x+=.46;
    float rim=broken?.52:.85-.047*sin(seed*3.14159);
    float edge=min(rim-tile.x,.26795*tile.x-abs(tile.y)-.036*t);
    float inner=tile.x-rim+(broken?.13:.067)+tile.y*(speed-.5);
    if(broken) {
      inner+=.048-abs(tile.y+speed*.09-.045)*.74;
      // Shave the struck tile from inside out after contact. The smaller
      // chips take its place instead of a whole plate crossing the striker.
      float gap=abs(abs(spin-(pW-4.))-3.141593);
      inner-=.24*(1.-smoothstep(.29,.75,gap))*smoothstep(.0,.154,t);
      edge-=max(0.,tile.y*(speed-.5)*1.44);
    }
    if(min(edge,inner)<0.)discard;
    float shine=1.-smoothstep(.004,.019,min(edge,inner));
    vec3 facet=tile.x+tile.y*.76>rim-.074?vec3(.61,.96,1.):rgb;
    rgb=mix(facet,vec3(.96,1.,1.),shine);
    a=v_color.a*(.42+.58*shine);
  } else if(mode<63.5) {
    // Two strands of silk. The silver shuttle passes through the crossing
    // before the trailing end lifts. Keep thickness stable on short screens.
    float along=q.x*.5+.5;
    float head=seed*1.73;
    float trail=head-along;
    if(trail<0.||trail>.75)discard;
    float bow=(1.-q.x*q.x)*pW;
    float wave=sin(along*6.2832-seed*3.)*.155;
    float thread=abs(q.y+bow+wave);
    float back=abs(q.y+bow-wave);
    float px=max(.032,2.4/v_size.y);
    float d=min(thread,.03+back);
    float glint=1.-smoothstep(.008,.081,trail);
    float silk=1.-smoothstep(px*.63,px*1.7,d/(1.+glint));
    float halo=1.-smoothstep(0.,.25,d);
    if(halo+silk<=.001)discard;
    rgb=mix(rgb,vec3(1.,.79,.34),step(back,thread)*.77);
    rgb=mix(rgb,vec3(1.,1.,.9),glint*.91+silk*.31);
    a=v_color.a*(.36*halo+.82*silk)*(1.-smoothstep(.22,.74,trail));
  } else if(mode<64.5) {
    // Lozenge cut from a bi-disc. Gilt rim, deep green edge and lit facet.
    vec2 z=abs(q);
    float rim=max(z.x+.63*z.y,.38*z.x+z.y);
    if(rim>.94)discard;
    float edge=step(.73,rim);
    float side=step(.12,q.x*.83+q.y);
    rgb=mix(rgb*(1.-side*.63),vec3(1.,.77,.24),edge);
    if(rim<.32||abs(q.x+q.y+.38)<.082)rgb=vec3(1.,1.,.87);
    if(rim>.86)rgb*=.39;
    a=v_color.a;
  } else if (mode < 65.5) {
    // Dry cinnabar stroke. The two chipped tips go dark before the spine.
    float along=.5+.5*q.x;
    float tip=1.-pow(abs(q.x),1.65);
    float grain=hash1(floor(q.x*35.)+31.*pW);
    float brush=q.y+.31*tip-.11*grain;
    float spine=abs(brush)-tip*(.16+grain*.21)*(1.-seed*.46);
    if(spine>.17 || along>seed*5.+.23)discard;
    rgb=spine>.0?vec3(.21,.03,.07):mix(rgb,vec3(1.,.98,.69),1.-smoothstep(.0,.17,abs(brush)));
    a=v_color.a;
  } else if(mode<66.5) {
    // Adapted from PixelFX water/wave-crash. The face steepens while a
    // narrowing lip throws over the trough. Compute it in the weapon's local
    // coordinates so a change of target, speed or scale needs no new frames.
    float x=q.x*pW, y=q.y;
    float curlTime=clamp(seed,0.,1.);
    float fall=smoothstep(1.,1.45,seed);
    float peak=-.12+.26*curlTime;
    float width=mix(.35,.115,curlTime)+.19*fall;
    float height=(.56+.64*curlTime)*(1.-.85*fall);
    float u=x-peak;
    float rel=u/(u<0.?.48:width);
    float back=height*exp(-rel*rel);
    float floorY=.604+.029*sin(18.*x-8.*seed);
    float field=y+back-floorY;
    // Roll the top of the swell over its face. An overlap behind the peak
    // shares the same surface normal and foam band as the trailing slope.
    float s=u/max(.08,.55*pow(curlTime,.8));
    float sn=clamp(s,0.,1.);
    float join=smoothstep(-.38,.04,s)*(1.-fall);
    float lipY=.604-height-.78*sn*(1.-sn)*curlTime+sn*sn*height*curlTime*curlTime;
    float thickness=(.209-.125*sn)*(.51+.49*curlTime)*join*(1.-smoothstep(.92,1.04,s));
    float roof=mix(floorY-back,lipY,join)-thickness;
    float under=mix(floorY,lipY+thickness,smoothstep(.08,.38,s));
    float spray=hash2(floor(vec2(112.*x,77.*y)+vec2(-56.*seed,4.*seed)));
    float vein=.5+.5*sin(23.*x+17.*y+6.*sin(x*4.+y*2.-seed*8.)-seed*14.);
    float grain=.043*(spray-.5)-.049*vein;
    float crest=y-roof+grain;
    bool curl=s>-.38 && s<1.04 && crest>=0. && y<min(under,floorY) && thickness>.001;
    float rim=curl?crest:field+grain;
    if(!curl && (rim<0. || y>floorY || back<.015))discard;
    float depth=clamp(rim/max(.02,curl?under-roof:back),0.,1.);
    float dye=floor(6.*clamp(1.-depth+.16*vein-.1*spray,0.,1.))/6.;
    rgb=mix(vec3(.026,.08,.22),vec3(.062,.79,.95),dye*dye);
    if(rim<.086+.074*vein)rgb=vec3(.55,.97,1.);
    if(rim<.024+.05*spray)rgb=vec3(.99,1.,.99);
    a=v_color.a*(curl?1.:smoothstep(.02,.19,back))*(.96-.46*depth);
  } else if(mode<67.5) {
    // A fissure has persistent angular joints. Water follows a low swell.
    // Both start and finish on the axis of the quad.
    float u=q.x*.5+.5, at=u*10., joint=floor(at);
    float tail=seed-u;
    if(tail<0.)discard;
    float front=1.-smoothstep(.0,.195,tail);
    float arch=1.-q.x*q.x;
    if(pW<0.) {
      float rim=q.y-arch*(.29+.139*sin(u*10.-seed*5.));
      float d=abs(rim)/(.22+.31*front);
      if(d>1.)discard;
      rgb=mix(vec3(.012,.14,.353),rgb,1.-d*.88);
      if(rim<-.113 || d<.18)rgb=mix(rgb,vec3(.86,1.,1.),.61+.35*front);
      a=v_color.a*(1.-smoothstep(.33,.88,tail))*(.96-.47*d);
    }else{
      float offset=mix(hash1(joint+17.*pW),hash1(joint+1.+17.*pW),fract(at))-.5;
      float d=abs(q.y-offset*1.02*arch)/(.23-.116*u+.169*front);
      if(d>1.39)discard;
      vec3 rock=vec3(.035,.018,.065);
      rgb=d>1.?rgb*.72:d>.51?rock:mix(rgb,vec3(1.,.986,.8),1.-d);
      a=v_color.a;
    }
  } else if(mode<68.5) {
    // The core of a small explosion expands, peels into bright lobes, then
    // burns through the centre, leaving the reward digits unobstructed.
    float t=clamp(seed,0.,1.);
    float lobe=sin(theta*7.+pW)+.47*sin(theta*11.-3.*pW);
    float edge=(.78+.112*lobe+.038*sin(theta*19.+t*5.))*(.14+.86*(1.-pow(1.-t,3.)));
    float hot=r/max(.01,edge);
    if(hot>1. || hot<1.07*smoothstep(.1,.94,t))discard;
    rgb=hot>.91?rgb*.55:hot>.74?rgb:mix(rgb,vec3(1.,.987,.901),hot<.53?1.:.45);
    a=v_color.a*(1.-smoothstep(.38,1.,t));
  } else if(mode<69.5) {
    // A short gold cut or whitecap stops at the foot of the struck card.
    float x=abs(q.x),pulse=1.-smoothstep(0.,.52,seed);
    float chop=hash1(floor(q.x*17.)+pW*12.);
    float slope=pW<0.?.17*sin(7.*q.x+seed*3.):.146*(chop-.5);
    float depth=(1.-x*x)*(.22+.43*pulse)*(.72+.28*chop);
    float d=abs(q.y+slope)/max(.001,depth);
    if(d>1. || x>.97)discard;
    rgb=d>.75?rgb*.42:mix(rgb,vec3(1.,1.,.938),(.6+.4*pulse)*(1.-d));
    a=v_color.a*(1.-smoothstep(.67,.97,x));
  } else if (mode<70.5) {
    // Travelling edge. The thin dark keyline separates pale sea foam
    // and hot axe metal from the struck card's own flash.
    float sweep=1.-q.x*q.x;
    float tooth=hash1(floor(q.x*21.)+pW*5.);
    float curl=(pW<0.?.48:.92)*sweep;
    float ridge=q.y+.12-(1.-sweep)*.8;
    float radial=abs(ridge)/max(.01,(.072+.223*seed)*sweep);
    float wake=abs(ridge-.34*curl)/max(.01,.058*sweep);
    float kick=abs(q.x);
    float ray=abs(q.y+.341)*kick;
    bool chip=q.y<-.098 && q.y>-.83*tooth*seed && kick>.26 && kick<.92 && tooth>.64;
    if(radial>1.24 && wake>1. && !chip && ray>.017*sweep)discard;
    vec3 milk=vec3(1.,.983,.81);
    rgb=radial<.485||ray<.01||chip?milk:radial<1.||wake<1.?rgb:vec3(.135,.056,.088);
    a=v_color.a*(1.-smoothstep(.74,1.,kick));
  } else if (mode < 71.5) {
    // A single expanding front, broken into etched foam or gold leaf.
    // Keep distance in units of lip width as the underlying quad grows.
    float radius=length(q),band=max(.001,1.-seed);
    float u=(radius-seed)/band;
    if(u< -1.2 || u>.67 || radius<.004)discard;
    vec2 n=q/radius;
    float tooth=hash1(dot(floor(n*58.),vec2(1.,39.)));
    float grain=sin(n.x*17.+n.y*23.)*.051+sin(n.y*41.)*.033;
    float edge=u+grain+(tooth-.5)*.079;
    float d=abs(edge);
    float crest=1.-smoothstep(.036,.14,d);
    float wash=1.-smoothstep(.04,.89,abs(edge+.19));
    float ember=1.-smoothstep(.01,.077,abs(edge+.34+grain*1.4));
    float spray=step(.81,tooth)*(1.-smoothstep(.018,.043,abs(edge-.42*tooth)));
    float glint=max(crest,spray);
    rgb=mix(rgb,vec3(1.,.986,.849),glint*.93);
    a=v_color.a*max(glint,max(wash*(pW<0.?.47:.233),ember*(.18+.42*tooth)));
  } else if (mode < 72.5) {
    // Inlaid jade. Each of the two fish curls around an eye of the
    // opposite colour. The openwork brass bezel turns independently.
    if (r>.994) discard;
    float aa=min(.09,2.2/max(1.,v_size.y));
    vec3 gold=mix(vec3(.71,.32,.071),vec3(1.,.96,.64),.5+.5*cos(theta*3.-pW));
    float swash=sin(13.*q.y+sin(10.*q.x+2.*q.y));
    vec3 green=mix(vec3(.005,.127,.143),rgb,.49-.31*q.y+.075*swash);
    vec3 pearl=vec3(.9,1.,.84)+.055*swash;
    if(r<.58) {
      float edge=q.x-sign(q.y)*sqrt(max(0.,.0841-pow(abs(abs(q.y)-.29),2.)));
      float eye=length(vec2(q.x,abs(q.y)-.29));
      float halfSide=smoothstep(-aa,aa,edge);
      halfSide=mix(halfSide,1.-halfSide,1.-smoothstep(.065,.065+aa,eye));
      rgb=mix(pearl,green,halfSide);
      if(abs(eye-.079)<aa*.58 || r>.552)rgb=gold;
      a=v_color.a;
    } else {
      float phi=theta-pW;
      float ray=abs(sin(phi*12.));
      float cusp=abs(sin(phi*4.));
      float rim=min(abs(r-.639),min(abs(r-.89),abs(r-.953)));
      float tick=abs(r-.813)+.116*ray;
      float flower=abs(r-.716-.058*cos(8.*phi));
      float jewel=length(vec2(r-.901,.268*cusp));
      float lattice=min(rim, min(flower, min(jewel*.37,tick*.47)));
      float line=1.-smoothstep(.009,.009+aa,lattice);
      if(line<.005)discard;
      rgb=jewel<.041?pearl:gold;
      a=v_color.a*line;
    }
  } else if(mode<73.5) {
    // Convex polished obsidian and a hand-cut fine gold lip. Local +x
    // points towards the tip, even when the petal leaves the flower.
    float v=clamp(.5+.5*q.x,0.,1.);
    float width=(.95-.34*v)*pow(max(0.,sin(v*3.14159)),.725);
    float bend=.19*sin(v*3.14159)*pW;
    float ridge=(q.y-bend)/max(.001,width);
    if(abs(ridge)>1.)discard;
    float edge=1.-abs(ridge);
    float glint=smoothstep(.53,.97,abs(ridge));
    float seam=1.-smoothstep(.012,.075,abs(ridge+.25*sin(v*3.14)));
    vec3 shade=mix(vec3(.019,.008,.053),rgb,.09+.49*glint+.28*v*v+.36*seam);
    if(ridge<0.)shade+=vec3(.127,.018,.083)*sin(3.14*v);
    if(edge<.074||v>.956)shade=mix(rgb,vec3(1.,.89,.42),.29+.68*v);
    rgb=shade;
    a=v_color.a;
  } else if(mode<74.5) {
    // Spiral arms attached to the palm, with a bright core and a broken outer rim.
    if(r>1.)discard;
    float spin=theta+2.38*log(.136+r)-seed*2.94;
    float arm=pow(.5+.5*cos(3.*spin),8.);
    float grain=.65+.35*sin(89.*r+sin(9.*theta)*2.4);
    float disk=(.14+.54*arm*grain)*(1.-smoothstep(.32,1.,r));
    float fire=exp(-r*7.)+(.5+.5*cos(spin*2.))*exp(-abs(r-.745)*72.)*.625;
    rgb=mix(vec3(.625,.287,1.),vec3(1.,.842,.478),smoothstep(.24,.75,fire+arm*.34));
    a=v_color.a*clamp(disk+fire,0.,1.);
  } else {
    // Celestial warrant. A jade tablet cut to an octagon with a square
    // aperture, chased golden corners and six constellations in the rim.
    vec2 side=abs(q);
    float stone=max(max(side.x,side.y),.7071*(side.x+side.y));
    if(stone>.961||stone<.162)discard;
    float aa=clamp(1.7/max(1.,v_size.y),.009,.073);
    float rim=min(abs(stone-.891),min(abs(stone-.729),abs(stone-.23)));
    float orbit=abs(r-.485+.071*cos(theta*6.));
    float gems=length(vec2(r-.603,.23*sin(theta*3.)));
    float gold=1.-smoothstep(.014,.014+aa,min(min(rim,orbit),gems*.49));
    float vein=.5+.5*sin(dot(q,vec2(15.,7.))+2.*sin(11.*q.y)+seed);
    vec3 ice=mix(vec3(.021,.103,.218),vec3(.119,.78,.91),.42-.271*q.y+.25*vein);
    rgb=mix(ice,mix(vec3(.749,.381,.081),vec3(1.,.984,.7),.61+.39*sin(5.*theta+seed)),gold);
    a=v_color.a;
`;
