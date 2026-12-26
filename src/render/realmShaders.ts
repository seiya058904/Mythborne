/** Moon court: R and G on the sky, B and A on the stone quay.
 * Extra atlas rows hold a separate articulated dragon and drifting cloud. */
export const REALM_HEAD_GLSL = `
const vec2 COURT_SIZE = vec2(1152.,648.);

ivec2 courtPoint(vec2 uv) {
  return ivec2(clamp(floor(uv*COURT_SIZE),vec2(0),COURT_SIZE-1.));
}
`;

export const REALM_DEFS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: `
vec3 tidalSky(vec2 uv) {
  ivec2 pixel = courtPoint(uv);
  pixel.y = min(pixel.y,279);
  vec2 p = vec2(pixel);
  float t = u_dynamic ? u_time : 0.;
  vec3 col = texelFetch(u_farTex, pixel, 0).rgb;
  if (u_dynamic) {
    vec2 mask = texelFetch(u_inkTex, pixel, 0).rg;
    if (mask.r > .5) {
      // Crossfade two advected samples before the flow cycles. The
      // curling crest has inward velocity, the flanks break sideways.
      vec2 q = (p - vec2(580.,174.)) / vec2(148.,35.);
      float mid = 1.-smoothstep(.64,1.63,length(q));
      vec2 current = mix(vec2(4.,1.), vec2(-6.7*q.x+3.4*q.y,1.7-1.3*q.x),mid);
      current *= .54 + mask.x*.58;
      float lane = p.y*.013+sin(p.x*.038)*.046;
      float a = fract(t*.94+lane);
      float b = fract(a+.5);
      ivec2 pa = pixel-ivec2(round(current*(a-.5)*1.8));
      ivec2 pb = pixel-ivec2(round(current*(b-.5)*1.8));
      pa.x=clamp(pa.x,0,1151);
      pb.x=clamp(pb.x,0,1151);
      vec3 sea = mix(texelFetch(u_farTex,pa,0).rgb,texelFetch(u_farTex,pb,0).rgb,abs(a*2.-1.));
      col = mix(col,sea,.78);
      float glint = .5+.5*sin(t*4.8-p.y*.53 + 2.1*cos(p.x*.12+t));
      col += vec3(.24,.31,.31)*smoothstep(.3,.84,col.b)*glint*mask.r;
    } else if (mask.r>.0) {
      float lane = fract(p.x*.619);
      float phase = fract(p.y*.062-t*(1.+lane)+lane*7.);
      col += vec3(.58,.75,.96)*mask.r*max(0.,1.-abs(phase-.5)*4.6);
    }
    if (mask.g>0.) {
      float glow=.5+.3*sin(.097*p.x+t*1.67)+.2*cos(p.y*.12+t*3.63);
      col += (p.y<71. ? vec3(.36,.36,.41) : vec3(.32,.21,.098))*glow*mask.g;
    }
  }
  if (p.x>345. && p.x<915. && p.y<191.) {
    vec2 dragon = p - vec2(444.,13.);
    if (u_dynamic) {
      // Keep the muzzle and both antlers rigid; send a travelling wave
      // from the tail to the neck. The lower coil dives behind the cloud.
      float section = clamp(dragon.x,0.,247.);
      float tail = 1. - smoothstep(155.,247.,section);
      dragon.x -= 7.*sin(t*.48)+tail*3.3*sin(t*1.1-section*.034);
      dragon.y -= 3.*sin(t*.74) + (2.+tail*5.)*sin(t*1.27-section*.026);
    }
    if (all(greaterThanEqual(dragon,vec2(0))) && dragon.x<352. && dragon.y<138.) {
      vec4 beast=texelFetch(u_inkTex,ivec2(dragon)+ivec2(0,540),0);
      col=mix(col,beast.rgb,beast.a);
    }
    vec2 mist = p - vec2(376.,82.);
    if (u_dynamic) mist -= vec2(18.*sin(t*.23),3.6*sin(t*.47+p.x*.013));
    if (all(greaterThanEqual(mist,vec2(0))) && mist.x<512. && mist.y<93.) {
      vec4 fog=texelFetch(u_inkTex,ivec2(mist)+ivec2(352,540),0);
      col=mix(col,fog.rgb,fog.a);
    }
  }
  return col;
}

vec4 tidalStage(vec2 uv) {
  ivec2 pixel=courtPoint(uv);
  vec2 p=vec2(pixel);
  float t=u_time;
  if (u_dynamic && p.y>117. && p.y<183. && abs(abs(p.x-575.5)-354.5)<17.) {
    float drape=clamp((p.y-117.)/57.,0.,1.);
    float wind=1.93*sin(drape*4.7-t*2.31+sign(p.x-576.)) + .55*cos(t*4.6-drape*7.1);
    pixel.x+=int(round(wind*drape));
  }
  vec4 stage=texelFetch(u_midTex,pixel,0);
  if (!u_dynamic || stage.a<=0. || p.y>=540.) return stage;
  vec2 mask=texelFetch(u_inkTex,pixel,0).ba;
  if (mask.x>.75) {
    float pulse=.61+.29*sin(t*3.67+p.x*.021)+.1*cos(t*8.12);
    stage.rgb+=vec3(.26,.21,.098)*pulse;
  } else if (mask.x>0.) {
    float channel=fract(p.x*.618);
    float water=fract(p.y*.029-t*(1.57+channel*.76)+channel*7.);
    float crest=max(0.,1.-abs(water-.5)*4.);
    stage.rgb+=vec3(.55,.83,.92)*mask.x*crest;
  } else if (p.y>187. && p.y<528.) {
    // Animated reflected light follows the roughness of each inlaid tile.
    float z=p.y-187.;
    float dist=abs(p.x-575.5);
    float a=abs(dist-390.-z*.16);
    float b=abs(dist-418.-z*.19);
    float glint=(1.-smoothstep(1.,33.,min(a,b)))*(1.-smoothstep(67.,271.,z));
    float speck=.5+.5*sin(t*1.26+p.y*.075+cos(p.x*.21+t*1.78));
    float sheen=smoothstep(.72,.97,mask.y);
    stage.rgb+=vec3(.19,.134,.049)*speck*glint*sheen;
    float path=1.-smoothstep(17.,129.,abs(78.-(p.x-576.)-z*.121));
    stage.rgb+=vec3(.034,.062,.102)*sheen*speck*path*(1.-smoothstep(0.,325.,z));
  }
  return stage;
}
`,
  2: `
// Furnace Pass. Liquid metal and the fissures locked in basalt share B,
// distinguished by the alpha code. The far face and its hanging chains
// stay rigid. Thermal vibration affects the rising column of ash only.
vec3 furnaceSky(vec2 uv) {
  ivec2 pt=courtPoint(uv);
  pt.y=min(pt.y,252);
  vec2 p=vec2(pt);
  float t=u_dynamic ? u_time : 0.;
  if (u_dynamic && abs(p.x-852.)<73. && p.y<91.) {
    float hot=1.-smoothstep(9.,72.,abs(p.x-852.));
    pt.x+=int(round(1.4*hot*sin(t*3.79+p.y*.22)));
  }
  vec3 col=texelFetch(u_farTex,pt,0).rgb;
  if (u_dynamic) {
    vec2 m=texelFetch(u_inkTex,pt,0).rg;
    if (m.x>0.) {
      float fall=p.y*.29+cos((p.x-.24*p.y)*.68+t*2.2)-t*5.7;
      float run=sin(fall+.8*sin(fall*.57+t));
      col+=vec3(.31,.39,.083)*m.x*smoothstep(-.78,.94,run);
    }
    if (m.y>0.) {
      float pulse=.47+.32*sin(t*2.83)+.19*cos(t*5.67+p.x*.061);
      col+=vec3(.32,.46,.097)*m.y*pulse;
    }
    vec2 brow=abs(vec2(p.x-576.,p.y-105.))-vec2(21.,0.);
    if (abs(brow.x)<22. && brow.y<18.) {
      float eye=1.-smoothstep(1.,18.,length(brow*vec2(.8,1.41)));
      col+=vec3(.28,.076,.016)*eye*(.55+.45*sin(t*2.83));
    }
  }
  // Two curling smoke banks appear between the temple and the rear rail.
  if (p.x<453. || p.x>725.) {
    bool right=p.x>576.;
    vec2 ash=p-(right ? vec2(775.,100.) : vec2(-148.,97.));
    if (u_dynamic) {
      ash.x-=16.*sin(t*.54+(right ? 1.72 : .0)) + 3.7*cos(ash.y*.126-t*.43);
      ash.y+=4.3*sin(t*.83+p.x*.013);
    }
    if (all(greaterThanEqual(ash,vec2(0.))) && ash.x<576. && ash.y<113.) {
      vec4 fog=texelFetch(u_inkTex,ivec2(ash)+ivec2(right ? 576 : 0,536),0);
      float lengthwise=smoothstep(0.,86.,min(ash.x,576.-ash.x));
      col=mix(col,fog.rgb,fog.a*lengthwise);
    }
  }
  return col;
}

vec4 furnaceStage(vec2 uv) {
  ivec2 pt=courtPoint(uv);
  vec4 floorTex=texelFetch(u_midTex,pt,0);
  if (!u_dynamic || floorTex.a==0. || pt.y>=536) return floorTex;
  vec2 p=vec2(pt);
  vec2 m=texelFetch(u_inkTex,pt,0).ba;
  float t=u_time;
  if (m.y>.94) {
    float height=(p.y-185.)*.072;
    float eddy=1.91*cos(t*1.42+p.x*.037+height)-t*1.87;
    float pulse=.5+.39*sin(height+eddy)+.11*cos(p.y*.163+eddy+t*.31);
    ivec2 drift=ivec2(round(vec2(2.*sin(eddy),cos(p.x*.21+t*3.11))));
    ivec2 dst=clamp(pt+drift,ivec2(0),ivec2(1151,535));
    vec3 slag=texelFetch(u_midTex,dst,0).rgb;
    floorTex.rgb=mix(floorTex.rgb,slag,.37)+vec3(.16,.091,.012)*pulse*m.x;
  } else if (m.x>.63) {
    float burst=.49+.21*sin(t*6.2+p.x*.18)+.3*cos(t*8.36+p.y*.21);
    floorTex.rgb+=vec3(.37,.42,.094)*burst;
  } else if (m.x>0.) {
    float glow=.4+.32*cos(length((p-vec2(576.,342.))*vec2(1.,2.))*.076-t*2.3)
                 +.18*sin(t*3.6+p.x*.02);
    floorTex.rgb+=vec3(.43,.28,.068)*glow*m.x;
  }
  return floorTex;
}

vec3 cinders(vec3 col,vec2 uv) {
  vec2 p=vec2(courtPoint(uv));
  // Blowing sparks at three depths. Sparse in the centre of the court.
  if (!u_dynamic || (p.y>214. && abs(p.x-576.)<451.)) return col;
  float t=u_time;
  float lane=p.x+floor(p.y*.33+3.6*sin(t*.94+p.y*.041));
  float rate=19.+26.*fract(floor(lane/42.)*.618);
  vec2 air=vec2(lane,p.y+floor(t*rate));
  vec2 id=floor(air/42.);
  vec2 rnd=fract(id*vec2(.3231,.436)+id.yx*vec2(.4271,.7983));
  vec2 d=mod(air,42.)-floor(4.+rnd*34.);
  float reach=1.-smoothstep(179.,225.,p.y)*(1.-smoothstep(460.,498.,abs(p.x-576.)));
  float spark=max(0.,1.-(abs(d.x)*.8+abs(d.y)*.32));
  return col+vec3(.76,.42,.101)*spark*rnd.y*reach;
}
`,
  3: `
// Southern Gate. The lintel, stairs and balustrade are in the court plane.
// The distant stair continues through the opening beyond a drifting veil.
vec3 heavenlySky(vec2 uv) {
  ivec2 point=courtPoint(uv);
  point.y=min(point.y,392);
  vec2 p=vec2(point);
  vec3 col=texelFetch(u_farTex,point,0).rgb;
  vec2 haze=p-vec2(0.,93.);
  if (u_dynamic) {
    float t=u_time;
    vec2 ink=texelFetch(u_inkTex,point,0).rg;
    if (ink.r>0.) {
      float lane=fract(p.x*.618);
      float flow=fract(p.y*.061-t*(1.39+lane*.7)+lane*7.);
      col+=vec3(.54,.63,.71)*ink.r*max(0.,1.-abs(flow-.5)*4.);
    }
    if (ink.g>0.) {
      float gild=.5+.5*sin(p.x*.036+p.y*.028-t*1.19);
      col+=vec3(.23,.12,.046)*ink.g*gild;
    }
    haze.x=mod(haze.x-floor(t*7.),1152.);
    haze.y+=4.*sin(t*.57+p.x*.013);
  }
  if (haze.y>=0. && haze.y<125.) {
    vec4 fog=texelFetch(u_inkTex,ivec2(haze)+ivec2(0,536),0);
    col=mix(col,fog.rgb,fog.a);
  }
  return col;
}

vec4 heavenlyStage(vec2 uv) {
  ivec2 pixel=courtPoint(uv);
  vec2 p=vec2(pixel);
  float t=u_time;
  if (u_dynamic && p.y>=78. && p.y<176.) {
    float off=abs(p.x-576.);
    bool close=abs(off-317.)<15.;
    if (close || abs(off-159.)<10.) {
      float fall=(p.y-(close ? 78. : 90.))/(close ? 90. : 62.);
      float along=smoothstep(0.,.94,fall)*(1.-smoothstep(.97,1.14,fall));
      float profile=1.-smoothstep(close ? 9. : 6.,close ? 15. : 10.,abs(off-(close ? 317. : 159.)));
      float fold=2.74*sin(fall*4.3-t*2.2+sign(p.x-576.))+.77*sin(fall*7.34-t*3.45);
      pixel.x+=int(round((fold+.5)*along*profile));
    }
  }
  vec4 stage=texelFetch(u_midTex,pixel,0);
  if (!u_dynamic || stage.a==0. || p.y>=536.) return stage;
  vec2 m=texelFetch(u_inkTex,pixel,0).ba;
  if (m.x>0.) {
    float glare=.53+.22*cos(p.x*.04-t*1.76)+.23*sin(t*2.63+p.y*.13);
    stage.rgb+=vec3(.264,.153,.047)*m.x*glare;
  }
  if (p.y>=188.) {
    float caustic=.5+.5*sin(t*1.27+p.y*.077+cos(p.x*.21+t*1.19));
    float pearl=smoothstep(.67,.96,m.y);
    float ray=.38+.34*cos(p.x*.048+p.y*.021+t*.83)+.21*sin((p.x+p.y*.62)*.035-t*.52);
    float path=1.-smoothstep(18.,158.,abs(p.x-576.+(p.y-189.)*.43));
    stage.rgb+=vec3(.157,.142,.074)*path*pearl*(caustic*.39+ray)*(1.-smoothstep(196.,487.,p.y));
    if (abs(p.x-576.)<181. && abs(p.y-340.)<72.) {
      float gold=smoothstep(.066,.211,stage.r-stage.b);
      float sweep=.5+.5*cos(t*1.62-abs(p.x-576.)*.076-abs(p.y-340.)*.023);
      stage.rgb+=vec3(.103,.082,.029)*sweep*gold;
    }
  }
  return stage;
}

vec3 godbeam(vec3 col,vec2 uv) {
  if (!u_dynamic) return col;
  vec2 p=vec2(courtPoint(uv));
  if (p.y>349.) return col;
  float slant=p.x+p.y*.51;
  float soft=cos(slant*.028+u_time*.42)+.46*sin(slant*.069-u_time*.27);
  float streak=sin(slant*.137+u_time*.53);
  float ray=smoothstep(.32,1.84,soft+streak*.5);
  return mix(col,vec3(1.,.953,.742),ray*.213*(1.-smoothstep(102.,347.,p.y)));
}
`,
  4: `
// Sword pool. Behind the veil of rain, two embedded banks travel in
// different directions and forks light only their own part of the sky.
uniform vec4 u_swordLights[4];

vec3 eclipseSky(vec2 uv) {
  ivec2 point=courtPoint(uv);
  point.y=min(249,point.y);
  vec2 p=vec2(point);
  vec3 col=texelFetch(u_farTex,point,0).rgb;
  vec2 cloud=p-vec2(178.,79.);
  vec2 mist=p-vec2(-127.,140.);
  if (u_dynamic) {
    vec2 m=texelFetch(u_inkTex,point,0).rg;
    float t=u_time;
    cloud.x-=37.*sin(t*.36);
    cloud.y+=3.7*cos(t*.62-p.x*.01);
    mist.x+=floor(t*8.);
    mist.y+=3.2*sin(t*.69+p.x*.012);
    if (m.x>0.) col+=vec3(.38,.174,.053)*m.x*(.57+.43*sin(t*1.79+p.x*.28));
    // Long, local, single crest. No simultaneous full-screen flash.
    if (m.y>0.) {
      float front=sin(t*1.48+floor(p.x/205.)*2.7);
      col+=vec3(.48,.56,.72)*m.y*smoothstep(.1,.99,front);
    }
    vec2 v=p-vec2(576.,111.);
    float r=length(v);
    if (r<88.) {
      float phase=sin((v.x+.36*v.y)*.062-t*.93)+cos(v.y*.17+t*1.24);
      float ring=1.-smoothstep(0.,17.,abs(r-67.));
      col+=vec3(.125,.037,.029)*ring*(.5+.25*phase);
    }
  }
  if (all(greaterThanEqual(cloud,vec2(0.))) && cloud.x<464. && cloud.y<69.) {
    vec4 red=texelFetch(u_inkTex,ivec2(cloud)+ivec2(0,536),0);
    col=mix(col,red.rgb,red.a);
  }
  if (mist.y>=0. && mist.y<98.) {
    mist.x=mod(mist.x,688.);
    vec4 shroud=texelFetch(u_inkTex,ivec2(mist)+ivec2(464,536),0);
    col=mix(col,shroud.rgb,shroud.a);
  }
  return col;
}

vec4 swordStone(vec2 uv) {
  ivec2 pt=courtPoint(uv);
  vec2 p=vec2(pt);
  float t=u_time;
  if (u_dynamic && p.y>92. && p.y<190. && abs(abs(p.x-576.)-391.)<19.) {
    float z=(p.y-92.)/91.;
    float drift=(sin(t*2.9-4.6*z+sign(p.x-576.))+cos(t*4.84-6.23*z)*.47);
    pt.x+=int(round(3.*drift*z*(1.-smoothstep(.89,1.12,z))));
  }
  vec4 stone=texelFetch(u_midTex,pt,0);
  if (!u_dynamic || p.y<188. || p.y>=536.) return stone;
  vec2 ink=texelFetch(u_inkTex,pt,0).ba;
  if (ink.x>0.) {
    float align=length((p-vec2(576.,343.))*vec2(1.,1.64));
    float beat=.5+.5*cos(align*.053-t*2.93);
    stone.rgb+=vec3(.41,.072,.087)*ink.x*beat;
  }
  float wet=smoothstep(.63,.96,ink.y);
  if (wet>.01) {
    // Impacts tick at different rates from the falling sheet. Elliptical
    // ripples catch the blood moon's red light and fade at the bank.
    vec2 field=p*vec2(1.,2.21);
    vec2 cell=floor(field/36.);
    vec2 salt=fract(cell*vec2(.758,.413)+cell.yx*vec2(.163,.697));
    float stepTime=fract(t*(.91+salt.y*.47)+salt.x*11.);
    vec2 q=mod(field,36.)-12.-floor(salt*12.);
    float wave=length(q)-stepTime*10.;
    float ring=max(0.,1.-abs(wave)*.93)*(1.-stepTime);
    float glint=.5+.5*cos(t*1.89+p.y*.26+1.5*sin(p.x*.051-t));
    float centre=1.-smoothstep(20.,126.,abs(p.x-576.)-17.*glint);
    vec3 moon=mix(vec3(.082,.095,.163),vec3(.236,.098,.125),centre);
    stone.rgb+=moon*wet*(ring*1.6+glint*.62*(1.-smoothstep(218.,491.,p.y)));
  }
  return stone;
}

vec3 rainAndSwords(vec3 col,vec2 sky,vec2 ground) {
  vec2 p=vec2(courtPoint(sky));
  vec2 q=vec2(courtPoint(ground));
  float t=u_dynamic ? u_time : 0.;
  if (p.y<239.) {
    float left=(u_swordLights[0].x+u_swordLights[1].x)*.5;
    int i=p.x<576. ? (p.x<left ? 0 : 1) : (p.x<1152.-left ? 2 : 3);
    vec4 pose=u_swordLights[i];
    float y=p.y-pose.y;
    float x=p.x-pose.x+pose.w*y;
    float width=pose.z*.29;
    if (abs(x)<width) {
      vec3 tint=i==0 ? vec3(.24,.87,.84) : i==1 ? vec3(1.,.16,.25)
                    : i==2 ? vec3(.59,.77,1.) : vec3(.74,.31,1.);
      float z=y-pose.z*.459;
      float halo=1.-smoothstep(.0,width,abs(x));
      float life=.74+.21*sin(t*1.92+x*.09+float(i))+.05*cos(t*3.38);
      float well=1.-smoothstep(.01,width,length(vec2(x,1.32*z)));
      float stroke=(1.-smoothstep(0.,14.,abs(x)))*(1.-smoothstep(.36,.59,abs(y/pose.z)));
      float spot=1.-smoothstep(.0,width,length(vec2(x,3.*(q.y-187.))));
      col+=tint*(.134*stroke+.28*well+.23*spot)*life;
      if (u_dynamic && z<0. && y>-pose.z*.29 && halo>.35) {
        float lane=fract(p.x*.631);
        float phase=fract(p.y*.021+lane*7.+t*(.41+lane*.18));
        col+=tint*(.51*max(0.,1.-phase*18.)*lane*halo);
      }
    }
  }
  if (u_dynamic && q.y<538.) {
    float lane=q.x+floor(q.y*.27);
    float speed=171.+83.*fract(floor(lane/31.)*.718);
    vec2 air=vec2(lane,q.y-floor(t*speed));
    vec2 cell=floor(air/vec2(31.,62.));
    vec2 rnd=fract(cell*vec2(.141,.739)+cell.yx*vec2(.876,.371));
    vec2 local=mod(air,vec2(31.,62.))-floor(vec2(1.,14.)+rnd*vec2(29.,34.));
    if (abs(local.x)<.5 && abs(local.y)<13.) {
      float alpha=(.24+.67*rnd.y)*(1.-abs(local.y)*.076);
      alpha*=1.-smoothstep(164.,340.,q.y)*.58;
      col+=vec3(.087,.106,.147)*alpha;
    }
  }
  return col;
}
`,
  5: `
// Primordial Chaos. Rounded angular flow in the corona and a linear
// countercurrent crossing the aperture. The rotating brass sight below
// is authored separately from the fixed celestial chart on the floor.
vec3 cosmosSky(vec2 uv) {
  ivec2 pt=courtPoint(uv);
  vec2 p=vec2(pt);
  vec3 col=texelFetch(u_farTex,pt,0).rgb;
  if (!u_dynamic || pt.y>=596) return col;
  vec2 ink=texelFetch(u_inkTex,pt,0).rg;
  float t=u_time;
  if (ink.r>0.) {
    vec2 d=p-vec2(576.,128.);
    float r=length(d);
    float lane=.225*d.x+.974*d.y;
    float crossing=1.-smoothstep(5.,39.,abs(lane-18.*exp(-d.x*d.x*.000133)));
    float roll=atan(d.y,d.x+.0001)*7.+r*.21;
    float arc=sin(roll+t*1.48+1.93*sin(r*.12-t*.62));
    float swirl=.46+.32*sin(t*2.77-d.x*.056+lane*.34)+.22*cos(lane*.81-t*1.79+d.x*.11);
    float stream=mix(.51+.48*arc,swirl,crossing);
    vec3 tint=mix(vec3(.24,.114,.12),vec3(.34,.21,.079),crossing);
    col+=tint*ink.x*stream;
    float drift=1.-smoothstep(3.,12.,abs(r-83.));
    col+=vec3(.104,.048,.081)*drift*smoothstep(.37,.87,arc);
  }
  if (ink.g>0.) {
    float phase=.48+.29*sin(t*1.9+p.x*.451)+.23*cos(t*2.47+p.y*.71);
    col+=vec3(.34,.43,.62)*ink.g*phase;
  }
  return col;
}

vec4 wheelPixel(ivec2 p) {
  // Four strips of a single 256 x 256 image.
  ivec2 uv=ivec2((p.y/64)*256+p.x,596+(p.y%64));
  vec4 pixel=texelFetch(u_inkTex,uv,0);
  return vec4(pixel.rgb*pixel.a,pixel.a);
}

vec4 observatory(vec2 uv) {
  ivec2 pixel=courtPoint(uv);
  vec2 p=vec2(pixel);
  vec4 stage=texelFetch(u_midTex,pixel,0);
  if (stage.a==0. || p.y>=596.) return stage;
  float t=u_dynamic ? u_time : 0.;
  if (u_dynamic) {
    float ink=texelFetch(u_inkTex,pixel,0).b;
    if (ink>0.) {
      float beat=.54+.26*sin(t*2.22+p.x*.08)+.19*cos(t*1.6+p.y*.116);
      stage.rgb+=(p.y<185. ? vec3(.28,.53,.65) : vec3(.24,.152,.079))*ink*beat;
    }
  }
  if (abs(p.x-576.)<174. && abs(p.y-345.)<67.) {
    float depth=p.y-345.;
    vec2 surface=vec2(p.x-576.,depth/.326)*(.79/(1.+depth/966.));
    float distance=length(surface);
    if (distance<122.) {
      float yaw=t*.093;
      vec2 a=vec2(cos(yaw),sin(yaw));
      vec2 b=vec2(-a.y,a.x);
      vec2 pos=vec2(dot(surface,a),dot(surface,b))+128.;
      // Native pixels span several texels in depth on the sloping ledge.
      // Sample either side of the pixel centre to keep the small moving
      // vanes legible at the far rim as well as directly beneath the hub.
      vec2 slope=vec2(a.y,b.y)*.76;
      vec4 wheel=.5*(wheelPixel(ivec2(pos-slope+.5))+wheelPixel(ivec2(pos+slope+.5)));
      stage.rgb=stage.rgb*(1.-wheel.a*.72)+wheel.rgb*.72;
      if (u_dynamic) {
        float dim=1.-smoothstep(92.,124.,distance);
        float shimmer=.53+.27*sin(t*.97+distance*.057)+.19*cos(t*1.19+pos.x*.07);
        stage.rgb+=vec3(.058,.091,.172)*shimmer*dim*(1.-wheel.a*.7);
      }
    }
  }
  return stage;
}
`,
};

export const BATTLE_REALMS_GLSL = `${REALM_HEAD_GLSL}\n${REALM_DEFS[1]}\n${REALM_DEFS[2]}\n${REALM_DEFS[3]}\n${REALM_DEFS[4]}\n${REALM_DEFS[5]}`;
