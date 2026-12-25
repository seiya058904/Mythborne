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
  } else {
    // Dry cinnabar stroke. The two chipped tips go dark before the spine.
    float along=.5+.5*q.x;
    float tip=1.-pow(abs(q.x),1.65);
    float grain=hash1(floor(q.x*35.)+31.*pW);
    float brush=q.y+.31*tip-.11*grain;
    float spine=abs(brush)-tip*(.16+grain*.21)*(1.-seed*.46);
    if(spine>.17 || along>seed*5.+.23)discard;
    rgb=spine>.0?vec3(.21,.03,.07):mix(rgb,vec3(1.,.98,.69),1.-smoothstep(.0,.17,abs(brush)));
    a=v_color.a;
`;
